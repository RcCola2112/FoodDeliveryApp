<?php
// api/auth/login.php

// Best-effort server-side logging for fatal errors (writes to storage/server_error.log)
function log_error_local($msg) {
    $path = __DIR__ . '/../../storage/server_error.log';
    $entry = date('c') . ' | ' . $msg . "\n";
    @file_put_contents($path, $entry, FILE_APPEND);
}

register_shutdown_function(function() {
    $err = error_get_last();
    if ($err) {
        $msg = "FATAL: {$err['message']} in {$err['file']} on line {$err['line']}";
        log_error_local($msg);
    }
});

// load config and helpers
$cfg = include __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/jwt.php';
$conn = $cfg->conn;
$JWT_SECRET = $cfg->jwt_secret;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = isset($data['email']) ? strtolower(trim($data['email'])) : null;
$password = $data['password'] ?? null;
$appType = isset($data['app_type']) ? strtolower(trim($data['app_type'])) : null;  // 'customer', 'admin', 'merchant', 'rider'
$device = isset($data['device']) ? $data['device'] : ($_SERVER['HTTP_USER_AGENT'] ?? 'unknown');

if (!$email || !$password) json_error('email and password required', 400);

$stmt = $conn->prepare('SELECT u.id, u.name, u.email, u.password_hash, u.role_id, r.name as role_name FROM users u LEFT JOIN roles r ON u.role_id = r.id WHERE LOWER(u.email) = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $email);
$stmt->execute();
$res = $stmt->get_result();
if (!$user = $res->fetch_assoc()) {
    $stmt->close();
    json_error('Invalid credentials please try again', 401);
}
$stmt->close();

$storedHash = (string)($user['password_hash'] ?? '');
$isValidPassword = false;

if ($storedHash !== '' && password_verify($password, $storedHash)) {
    $isValidPassword = true;
} elseif ($storedHash !== '' && hash_equals($storedHash, (string)$password)) {
    // Legacy plaintext password support.
    $isValidPassword = true;
} elseif (strlen($storedHash) === 32 && ctype_xdigit($storedHash) && hash_equals(strtolower($storedHash), md5($password))) {
    // Legacy md5 password support.
    $isValidPassword = true;
} elseif (strlen($storedHash) === 40 && ctype_xdigit($storedHash) && hash_equals(strtolower($storedHash), sha1($password))) {
    // Legacy sha1 password support.
    $isValidPassword = true;
}

if (!$isValidPassword) {
    json_error('Invalid credentials please try again', 401);
}

// Check if user role matches the app they're trying to access
$roleName = strtolower((string)($user['role_name'] ?? 'customer'));
if ($appType && $appType !== $roleName) {
    json_error(
        'Wrong account type. Please use the correct app for your account.',
        403,
        ['code' => 'WRONG_APP_FOR_ROLE', 'role' => $roleName]
    );
}

// Merchant accounts can only log in after admin approval of at least one owned restaurant.
$roleName = strtolower((string)($user['role_name'] ?? ''));
if ($roleName === 'merchant') {
    $rst = $conn->prepare('SELECT status FROM restaurants WHERE owner_id = ? ORDER BY created_at DESC LIMIT 1');
    if (!$rst) {
        json_error('DB error', 500, ['details' => $conn->error]);
    }

    $rst->bind_param('s', $user['id']);
    $rst->execute();
    $restaurantRes = $rst->get_result();
    $restaurant = $restaurantRes ? $restaurantRes->fetch_assoc() : null;
    $rst->close();

    if (!$restaurant) {
        json_error('No restaurant found. Would you like to sign up first?', 403, ['code' => 'RESTAURANT_NOT_FOUND']);
    }

    $restaurantStatus = strtolower((string)($restaurant['status'] ?? ''));
    if ($restaurantStatus !== 'approved') {
        json_error('Your application is still being reviewed by the admin', 403, [
            'code' => 'RESTAURANT_NOT_APPROVED',
            'status' => $restaurantStatus,
        ]);
    }
}

// Auto-upgrade legacy password storage to PASSWORD_DEFAULT.
if ($storedHash === '' || substr($storedHash, 0, 2) !== '$2') {
    $newHash = password_hash($password, PASSWORD_DEFAULT);
    $up = $conn->prepare('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ? LIMIT 1');
    if ($up) {
        $up->bind_param('ss', $newHash, $user['id']);
        $up->execute();
        $up->close();
    }
}

// build JWT
$ttl = 60 * 60 * 24 * 30; // 30 days
$now = time();
$payload = [
    'sub' => $user['id'],
    'role' => $user['role_name'] ?? 'customer',
    'iat' => $now,
    'exp' => $now + $ttl,
];
$token = jwt_encode($payload, $JWT_SECRET);

// store session
function uuid_v4() {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$session_id = uuid_v4();
$ip = $_SERVER['REMOTE_ADDR'] ?? null;
$expires_at = date('Y-m-d H:i:s', $now + $ttl);

$stmt = $conn->prepare('INSERT INTO user_sessions (id, user_id, token, device, ip_address, created_at, expires_at) VALUES (?, ?, ?, ?, ?, NOW(), ?)');
if ($stmt) {
    $stmt->bind_param('ssssss', $session_id, $user['id'], $token, $device, $ip, $expires_at);
    $stmt->execute();
    $stmt->close();
}

json_response(['ok' => true, 'token' => $token, 'expires_at' => $expires_at, 'user' => ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role_name'], 'role_id' => $user['role_id']]]);

?>
