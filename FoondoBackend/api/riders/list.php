<?php
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../../config/database.php';
$conn = $cfg->conn;

require_admin();

$sql = "
SELECT
  u.id,
  u.name,
  u.phone,
  u.created_at,
  COALESCE(rp.vehicle, '') AS vehicle,
  COALESCE(rp.status, 'available') AS rider_status,
  COALESCE(rp.rating_avg, 0) AS rating_avg,
  COALESCE(rp.on_shift, 0) AS on_shift,
  COALESCE(role.name, '') AS role_name,
  COALESCE((SELECT COUNT(*) FROM orders o WHERE o.rider_id = u.id AND o.status = 'delivered'), 0) AS completed_orders,
  COALESCE((SELECT SUM(o.total_cents) FROM orders o WHERE o.rider_id = u.id AND o.status = 'delivered'), 0) AS earnings_cents
FROM users u
LEFT JOIN roles role ON role.id = u.role_id
LEFT JOIN rider_profiles rp ON rp.user_id = u.id
WHERE LOWER(COALESCE(role.name, '')) IN ('rider', 'driver', 'delivery_rider', 'courier')
	OR rp.user_id IS NOT NULL
	OR u.id IN (SELECT DISTINCT user_id FROM rider_profiles)
	OR u.id IN (SELECT DISTINCT rider_id FROM rider_locations)
	OR u.id IN (SELECT DISTINCT rider_id FROM rider_metrics)
	OR u.id IN (SELECT DISTINCT rider_id FROM rider_assignments)
ORDER BY u.created_at DESC
";

$res = $conn->query($sql);
if (!$res) {
	json_error('Failed to fetch riders', 500, ['details' => $conn->error]);
}

$rows = [];
while ($row = $res->fetch_assoc()) {
	$status = strtolower((string)($row['rider_status'] ?? 'available'));
	$isOnline = (int)($row['on_shift'] ?? 0) === 1 || in_array($status, ['online', 'available', 'active'], true);
	$rows[] = [
		'id' => $row['id'],
		'name' => $row['name'] ?: 'Rider',
		'phone' => $row['phone'] ?: 'N/A',
		'vehicle' => $row['vehicle'] ?: 'Motorcycle',
		'completed_orders' => (int)($row['completed_orders'] ?? 0),
		'rating' => (float)($row['rating_avg'] ?? 0),
		'status' => $isOnline ? 'online' : 'offline',
		'current_location' => 'N/A',
		'joined_date' => $row['created_at'],
		'earnings' => ((int)($row['earnings_cents'] ?? 0)) / 100,
	];
}

json_response(['ok' => true, 'riders' => $rows]);
?>
