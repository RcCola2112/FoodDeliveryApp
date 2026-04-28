<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
if (!$userId) {
	json_error('Unauthorized', 401);
}

$sql = "SELECT id, title, body, channel, payload, status, created_at
				FROM notifications
				WHERE user_id = ?
				ORDER BY created_at DESC
				LIMIT 100";

$stmt = $conn->prepare($sql);
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $userId);
$stmt->execute();
$res = $stmt->get_result();

$notifications = [];
while ($row = $res->fetch_assoc()) {
	$notifications[] = [
		'id' => $row['id'],
		'title' => $row['title'] ?: 'Notification',
		'body' => $row['body'] ?: '',
		'channel' => $row['channel'] ?: '',
		'payload' => $row['payload'],
		'status' => $row['status'] ?: 'pending',
		'created_at' => $row['created_at'],
	];
}
$stmt->close();

json_response(['ok' => true, 'notifications' => $notifications]);
?>
