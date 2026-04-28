<?php
// api/auth/forgot.php
require_once __DIR__ . '/../utils/response.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = isset($data['email']) ? trim($data['email']) : null;

if (!$email) json_error('Missing email', 400);

// find user
$stmt = $conn->prepare('SELECT id, name FROM users WHERE email = ? LIMIT 1');
$userId = null;
$userName = null;
if ($stmt) {
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($row = $res->fetch_assoc()) {
        $userId = $row['id'];
        $userName = $row['name'];
    }
    $stmt->close();
}

// generate a token
$token = bin2hex(random_bytes(16));
$expires_at = (new DateTime('+1 hour'))->format('Y-m-d H:i:s');

// try to persist to password_resets if table exists (best-effort)
$okPersist = false;
$prstmt = $conn->prepare('INSERT INTO password_resets (user_id, token, expires_at, created_at) VALUES (?, ?, ?, NOW())');
if ($prstmt) {
    $uid = $userId ?: 'unknown';
    $prstmt->bind_param('sss', $uid, $token, $expires_at);
    @$prstmt->execute();
    $prstmt->close();
    $okPersist = true;
}

// send email (best-effort) and always log to storage for dev
$subject = 'Password reset for Foondo';
$message = "Hello " . ($userName ?: 'user') . ",\n\n" .
    "Use this token to reset your password: $token\n" .
    "It expires at $expires_at\n\n" .
    "If you did not request this, ignore this email.\n\nThanks,\nFoondo Team";
$headers = 'From: no-reply@foondo.local' . "\r\n";

@$mailSent = false;
if (function_exists('mail')) {
    @$mailSent = mail($email, $subject, $message, $headers);
}

@file_put_contents(__DIR__ . '/../../storage/email_log.txt', date('c') . " | forgot:$email | token:$token | mail:" . ($mailSent ? 'ok' : 'no') . "\n", FILE_APPEND);

json_response(['ok' => true, 'message' => 'If that email exists we have sent a reset token (check logs during dev).'], 200);

?>
