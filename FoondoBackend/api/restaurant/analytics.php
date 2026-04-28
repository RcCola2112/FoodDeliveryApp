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

$sql = "SELECT 
  COUNT(*) AS total_orders, 
  COALESCE(SUM(total_cents),0) AS total_revenue_cents,
  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders
FROM orders WHERE restaurant_id = ?";

$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $restaurantId);
$stmt->execute();
$res = $stmt->get_result();
$row = $res ? $res->fetch_assoc() : null;
$stmt->close();

json_response(['ok' => true, 'analytics' => [
  'total_orders' => (int)($row['total_orders'] ?? 0),
  'total_revenue_cents' => (int)($row['total_revenue_cents'] ?? 0),
  'completed_orders' => (int)($row['completed_orders'] ?? 0),
]]);

?>
