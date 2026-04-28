<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? 'customer'));

if (!$userId) {
	json_error('Unauthorized', 401);
}

$sql = '';
if ($role === 'merchant') {
	$sql = 'SELECT o.id, o.customer_id, o.restaurant_id, o.total_cents, o.status, o.created_at, o.updated_at FROM orders o INNER JOIN restaurants r ON r.id = o.restaurant_id WHERE r.owner_id = ? ORDER BY o.created_at DESC LIMIT 200';
} elseif ($role === 'rider') {
	$sql = 'SELECT o.id, o.customer_id, o.restaurant_id, o.total_cents, o.status, o.created_at, o.updated_at FROM orders o INNER JOIN rider_assignments ra ON ra.order_id = o.id WHERE ra.rider_id = ? ORDER BY o.updated_at DESC LIMIT 200';
} else {
	$sql = 'SELECT o.id, o.customer_id, o.restaurant_id, o.total_cents, o.status, o.created_at, o.updated_at FROM orders o WHERE o.customer_id = ? ORDER BY o.created_at DESC LIMIT 200';
}

$stmt = $conn->prepare($sql);
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $userId);
$stmt->execute();
$res = $stmt->get_result();

$orders = [];
while ($row = $res->fetch_assoc()) {
	$orders[] = [
		'id' => $row['id'],
		'customer_id' => $row['customer_id'],
		'restaurant_id' => $row['restaurant_id'],
		'total_cents' => (int)$row['total_cents'],
		'status' => $row['status'],
		'created_at' => $row['created_at'],
		'updated_at' => $row['updated_at'],
	];
}
$stmt->close();

json_response(['ok' => true, 'orders' => $orders]);
?>
