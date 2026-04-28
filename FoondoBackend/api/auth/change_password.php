<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
if (!$userId) json_error('Unauthorized', 401);

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$currentPassword = $data['current_password'] ?? null;
$newPassword = $data['new_password'] ?? null;

if (!$currentPassword || !$newPassword) json_error('Current and new password are required', 400);
if (strlen((string)$newPassword) < 6) json_error('New password must be at least 6 characters', 400);

$stmt = $conn->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $userId);
$stmt->execute();
$res = $stmt->get_result();
$user = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$user) json_error('User not found', 404);

$storedHash = (string)($user['password_hash'] ?? '');
$isValidCurrent = false;

if ($storedHash !== '' && password_verify($currentPassword, $storedHash)) {
    $isValidCurrent = true;
} elseif ($storedHash !== '' && hash_equals($storedHash, (string)$currentPassword)) {
    $isValidCurrent = true;
} elseif (strlen($storedHash) === 32 && ctype_xdigit($storedHash) && hash_equals(strtolower($storedHash), md5($currentPassword))) {
    $isValidCurrent = true;
} elseif (strlen($storedHash) === 40 && ctype_xdigit($storedHash) && hash_equals(strtolower($storedHash), sha1($currentPassword))) {
    $isValidCurrent = true;
}

if (!$isValidCurrent) json_error('Current password is incorrect', 401);

$newHash = password_hash($newPassword, PASSWORD_DEFAULT);
$upd = $conn->prepare('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?');
if (!$upd) json_error('DB error', 500, ['details' => $conn->error]);
$upd->bind_param('ss', $newHash, $userId);
if (!$upd->execute()) {
    $err = $conn->error;
    $upd->close();
    json_error('Failed to change password', 500, ['details' => $err]);
}
$upd->close();

json_response(['ok' => true, 'message' => 'Password changed successfully']);

?>