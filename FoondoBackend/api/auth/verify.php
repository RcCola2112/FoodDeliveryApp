<?php
require_once __DIR__ . '/../utils/response.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = isset($data['email']) ? strtolower(trim($data['email'])) : null;
$code = isset($data['code']) ? trim($data['code']) : null;

if (!$email || !$code) json_error('Missing fields', 400);

// find user
$stmt = $conn->prepare('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $email);
$stmt->execute();
$res = $stmt->get_result();
if (!($row = $res->fetch_assoc())) {
    $stmt->close();
    json_error('User not found', 404);
}
$user_id = $row['id'];
$stmt->close();

// find verification code
$vstmt = $conn->prepare('SELECT id, code, expires_at FROM email_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1');
if (!$vstmt) json_error('DB error', 500, ['details' => $conn->error]);
$vstmt->bind_param('s', $user_id);
$vstmt->execute();
$vres = $vstmt->get_result();
if (!($vrow = $vres->fetch_assoc())) {
    $vstmt->close();
    json_error('No verification code found', 404);
}
$vstmt->close();

if ($vrow['code'] !== $code) json_error('Invalid code', 400);

$expires = new DateTime($vrow['expires_at']);
$now = new DateTime();
if ($now > $expires) json_error('Code expired', 400);

// mark user verified if column exists
@$conn->query("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified TINYINT(1) DEFAULT 0");
$ustmt = $conn->prepare('UPDATE users SET is_verified = 1 WHERE id = ?');
if ($ustmt) {
    $ustmt->bind_param('s', $user_id);
    $ustmt->execute();
    $ustmt->close();
}

// remove used verification entries
$dstmt = $conn->prepare('DELETE FROM email_verifications WHERE user_id = ?');
if ($dstmt) {
    $dstmt->bind_param('s', $user_id);
    $dstmt->execute();
    $dstmt->close();
}

json_response(['ok' => true, 'message' => 'Email verified']);

?>
