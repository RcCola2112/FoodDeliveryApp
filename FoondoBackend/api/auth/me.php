<?php
// api/auth/me.php
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    header('Content-Type: application/json', true, 500);
    echo json_encode(['error' => 'Server error', 'details' => "$errstr in $errfile:$errline"]);
    exit;
});

require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$user_id = $payload['sub'];

$stmt = $conn->prepare('SELECT u.id, u.name, u.email, u.role_id FROM users u WHERE u.id = ? LIMIT 1');
if (!$stmt) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$stmt->bind_param('s', $user_id);
if (!$stmt->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $stmt->close();
    exit;
}

$res = $stmt->get_result();
if (!$user = $res->fetch_assoc()) {
    $stmt->close();
    json_error('User not found', 404);
    exit;
}
$stmt->close();

json_response(['ok' => true, 'user' => [
    'id' => $user['id'],
    'name' => $user['name'],
    'email' => $user['email'],
    'role_id' => $user['role_id']
]]);

?>
 
