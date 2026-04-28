<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

// Require admin role to access admin endpoints
require_admin();

$sql = "
SELECT
  u.id,
  u.name,
  u.email,
  u.phone,
  u.created_at,
  COALESCE(cm.total_orders, 0) AS total_orders,
  COALESCE(cm.total_spent_cents, 0) AS total_spent_cents,
  cm.last_order_date,
  CASE
    WHEN u.deleted_at IS NULL THEN 'active'
    ELSE 'banned'
  END AS status
FROM users u
LEFT JOIN customer_metrics cm ON cm.user_id = u.id
LEFT JOIN roles r ON r.id = u.role_id
WHERE u.deleted_at IS NULL
  AND (
    LOWER(COALESCE(r.name, '')) IN ('customer', 'user')
    OR u.role_id IN (
      SELECT id FROM roles WHERE LOWER(name) IN ('customer', 'user')
    )
  )
ORDER BY u.created_at DESC
";

$res = $conn->query($sql);
if (!$res) {
  json_error('Failed to fetch customers', 500, ['details' => $conn->error]);
}

$rows = [];
while ($row = $res->fetch_assoc()) {
  $rows[] = [
    'id' => $row['id'],
    'name' => $row['name'] ?: 'Customer',
    'email' => $row['email'] ?: '',
    'phone' => $row['phone'] ?: '',
    'total_orders' => (int)$row['total_orders'],
    'total_spent' => round(((int)$row['total_spent_cents']) / 100, 2),
    'joined_date' => $row['created_at'],
    'last_order' => $row['last_order_date'],
    'status' => $row['status'],
  ];
}

json_response([
  'ok' => true,
  'customers' => $rows,
]);

?>
