<?php
// api/auth/register.php
require_once __DIR__ . '/../utils/response.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

// helper to log server-side errors
function log_local($msg, $extra = []) {
    if (function_exists('log_server_error')) {
        log_server_error($msg, $extra);
    } else {
        @file_put_contents(__DIR__ . '/../../storage/server_error.log', date('c') . ' | ' . $msg . ' | ' . json_encode($extra, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND);
    }
}

function uuid_v4() {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = isset($data['email']) ? strtolower(trim($data['email'])) : null;
$password = $data['password'] ?? null;
$name = isset($data['name']) ? trim($data['name']) : null;
$phone = isset($data['phone']) ? trim($data['phone']) : null;
$profile_picture = isset($data['profile_picture']) ? trim($data['profile_picture']) : null;
$role_name = isset($data['role']) ? trim($data['role']) : 'customer';

if (!$email || !$password || !$name) json_error('Missing fields', 400);

// check duplicate
$stmt = $conn->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $email);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows > 0) {
    $stmt->close();
    json_error('Email already exists', 409);
}
$stmt->close();

// lookup role id
$role_id = null;
$stmt = $conn->prepare('SELECT id, name FROM roles WHERE name = ? LIMIT 1');
if ($stmt) {
    $stmt->bind_param('s', $role_name);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($row = $res->fetch_assoc()) {
        $role_id = $row['id'];
        $role_name = $row['name'];
    }
    $stmt->close();
}

// fallback to customer role
if (!$role_id) {
    $default = 'customer';
    $stmt = $conn->prepare('SELECT id, name FROM roles WHERE name = ? LIMIT 1');
    if ($stmt) {
        $stmt->bind_param('s', $default);
        $stmt->execute();
        $res = $stmt->get_result();
        if ($row = $res->fetch_assoc()) {
            $role_id = $row['id'];
            $role_name = $row['name'];
        }
        $stmt->close();
    }
}

if (!$role_id) json_error('Server misconfiguration: roles missing', 500);

$hashed = password_hash($password, PASSWORD_DEFAULT);
$user_id = uuid_v4();

try {
    $conn->begin_transaction();

    $stmt = $conn->prepare('INSERT INTO users (id, name, email, phone, profile_image, password_hash, role_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())');
    if (!$stmt) {
        log_local('prepare insert user failed', ['error' => $conn->error]);
        $conn->rollback();
        json_error('DB error', 500, ['details' => $conn->error]);
    }
    $stmt->bind_param('sssssss', $user_id, $name, $email, $phone, $profile_picture, $hashed, $role_id);
    if (!$stmt->execute()) {
        $err = $conn->error;
        $stmt->close();
        $conn->rollback();
        log_local('execute insert user failed', ['error' => $err]);
        json_error('Failed to create user', 500, ['details' => $err]);
    }
    $stmt->close();

    // create verification code
    $code = str_pad((string)rand(0, 999999), 6, '0', STR_PAD_LEFT);
    $expires_at = (new DateTime('+15 minutes'))->format('Y-m-d H:i:s');

    $vstmt = $conn->prepare('INSERT INTO email_verifications (user_id, code, expires_at, created_at) VALUES (?, ?, ?, NOW())');
    if ($vstmt) {
        $vstmt->bind_param('sss', $user_id, $code, $expires_at);
        if (!$vstmt->execute()) {
            $verr = $conn->error;
            $vstmt->close();
            $conn->rollback();
            log_local('execute insert email_verifications failed', ['error' => $verr]);
            json_error('Failed to save verification', 500, ['details' => $verr]);
        }
        $vstmt->close();
    }

    // try to send email (best-effort). Also write to a local log for dev environments
    $subject = 'Your Foondo verification code';
    $message = "Hello $name,\n\nYour verification code is: $code\nIt expires in 15 minutes.\n\nThanks,\nFoondo Team";
    $headers = 'From: no-reply@foondo.local' . "\r\n";

    @$mailSent = false;
    if (function_exists('mail')) {
        @$mailSent = mail($email, $subject, $message, $headers);
    }

    // append to a local log for debugging
    @file_put_contents(__DIR__ . '/../../storage/email_log.txt', date('c') . " | register:$email | code:$code | mail:" . ($mailSent ? 'ok' : 'no') . "\n", FILE_APPEND);

    // If role is 'rider', create an initial rider_profiles row
    try {
        if (strtolower($role_name) === 'rider') {
            $rider_id = uuid_v4();
            $vehicle_json = json_encode(new stdClass());
            $status_default = 'available';
            $rating_default = 0.0;
            $on_shift_default = 0;
            $rp = $conn->prepare('INSERT INTO rider_profiles (id, user_id, vehicle, profile_picture, status, rating_avg, on_shift, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())');
            if ($rp) {
                $rp->bind_param('sssssdi', $rider_id, $user_id, $vehicle_json, $profile_picture, $status_default, $rating_default, $on_shift_default);
                if (!$rp->execute()) {
                    $err = $conn->error;
                    $rp->close();
                    $conn->rollback();
                    log_local('execute insert rider_profiles failed', ['error' => $err]);
                    json_error('Failed to create rider profile', 500, ['details' => $err]);
                }
                $rp->close();
            }
        }
    } catch (Exception $e) {
        $conn->rollback();
        log_local('exception creating rider_profiles', ['exception' => $e->getMessage()]);
        json_error('Server error', 500, ['details' => $e->getMessage()]);
    }

    $conn->commit();

    json_response(['ok' => true, 'user' => ['id' => $user_id, 'name' => $name, 'email' => $email, 'role' => $role_name], 'needVerification' => true], 201);

} catch (Exception $e) {
    $conn->rollback();
    log_local('exception during register', ['exception' => $e->getMessage()]);
    json_error('Server error', 500, ['details' => $e->getMessage()]);
}

?>
