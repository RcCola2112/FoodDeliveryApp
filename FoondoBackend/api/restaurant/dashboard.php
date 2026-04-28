<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

// Owner dashboard - returns the restaurant owned by the current user
$payload = require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;

if (!$ownerId) json_error('Unauthorized', 401);

$sql = "
SELECT
  r.id,
  r.owner_id,
  r.name,
  r.description,
  r.cuisine_type,
  r.delivery_fee_cents,
  r.minimum_order_cents,
  r.preparation_time_minutes,
  r.delivery_mode,
  r.phone,
  IFNULL(r.rating_avg,0) as rating_avg,
  r.status,
  r.logo_url,
  r.cover_image_url,
  r.created_at,
  (SELECT COUNT(*) FROM orders o WHERE o.restaurant_id = r.id) AS total_orders,
  (SELECT COALESCE(SUM(o.total_cents),0) FROM orders o WHERE o.restaurant_id = r.id) AS total_revenue_cents
FROM restaurants r
WHERE r.owner_id = ?
LIMIT 1
";

$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $ownerId);
$stmt->execute();
$res = $stmt->get_result();
$row = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$row) json_error('Restaurant not found for the current user', 404);

json_response(['ok' => true, 'dashboard' => [
  'restaurant' => [
    'id' => $row['id'],
    'name' => $row['name'],
    'description' => $row['description'],
    'cuisine_type' => $row['cuisine_type'],
    'delivery_mode' => $row['delivery_mode'],
    'phone' => $row['phone'],
    'rating_avg' => (float)$row['rating_avg'],
    'status' => $row['status'],
    'logo_url' => $row['logo_url'],
    'cover_image_url' => $row['cover_image_url'],
    'created_at' => $row['created_at'],
  ],
  'total_orders' => (int)$row['total_orders'],
  'total_revenue_cents' => (int)$row['total_revenue_cents'],
]]);

?>
