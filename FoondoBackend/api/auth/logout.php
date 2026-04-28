<?php
// api/auth/logout.php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

// require token and decode
$payload = require_auth();
$token = get_bearer_token();
if (!$token) json_error('Missing token', 401);

$stmt = $conn->prepare('DELETE FROM user_sessions WHERE token = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $token);
$stmt->execute();
$affected = $stmt->affected_rows;
$stmt->close();

json_response(['ok' => true, 'logged_out' => $affected > 0]);

?>
