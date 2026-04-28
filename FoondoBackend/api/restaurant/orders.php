<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;

if (!$ownerId) json_error('Unauthorized', 401);

// find restaurant id for owner
$rst = $conn->prepare('SELECT id FROM restaurants WHERE owner_id = ? LIMIT 1');
if (!$rst) json_error('DB error', 500, ['details' => $conn->error]);
$rst->bind_param('s', $ownerId);
$rst->execute();
$rres = $rst->get_result();
$rrow = $rres ? $rres->fetch_assoc() : null;
$rst->close();

if (!$rrow) json_error('Restaurant not found for current user', 404);
$restaurantId = $rrow['id'];

$sql = 'SELECT o.id, o.customer_id, u.name AS customer_name, o.total_cents, o.status, o.created_at FROM orders o LEFT JOIN users u ON u.id = o.customer_id WHERE o.restaurant_id = ? ORDER BY o.created_at DESC LIMIT 200';
$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $restaurantId);
$stmt->execute();
$res = $stmt->get_result();
$orders = [];
while ($row = $res->fetch_assoc()) {
  $orders[] = [
    'id' => $row['id'],
    'customer_id' => $row['customer_id'],
    'name' => $row['customer_name'] ?: 'Customer',
    'total_cents' => (int)$row['total_cents'],
    'total' => round(((int)$row['total_cents']) / 100, 2),
    'status' => $row['status'],
    'time' => $row['created_at'],
    'created_at' => $row['created_at'],
  ];
}
$stmt->close();

json_response(['ok' => true, 'orders' => $orders]);

?>
