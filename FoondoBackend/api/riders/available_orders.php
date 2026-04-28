<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? ''));

if (!$userId || $role !== 'rider') {
	json_error('Unauthorized', 401);
}

$sql = 'SELECT
			o.id,
			o.status,
			o.total_cents,
			o.customer_id,
			o.restaurant_id,
			r.name AS restaurant_name,
			CONCAT_WS(", ", ar.line1, ar.line2, ar.city, ar.state, ar.postal_code, ar.country) AS restaurant_address,
			ar.latitude AS restaurant_latitude,
			ar.longitude AS restaurant_longitude,
			c.name AS customer_name,
			CONCAT_WS(", ", a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS customer_address,
			a.latitude AS customer_latitude,
			a.longitude AS customer_longitude
		FROM orders o
		INNER JOIN restaurants r ON r.id = o.restaurant_id
		INNER JOIN users c ON c.id = o.customer_id
		LEFT JOIN addresses ar ON ar.id = r.address_id
		LEFT JOIN addresses a ON a.id = o.delivery_address_id
		LEFT JOIN rider_assignments ra ON ra.order_id = o.id
		WHERE o.status IN ("pending", "confirmed", "preparing", "ready_for_pickup")
		  AND ra.id IS NULL
		ORDER BY
			CASE o.status
				WHEN "ready_for_pickup" THEN 0
				WHEN "preparing" THEN 1
				WHEN "confirmed" THEN 2
				ELSE 3
			END,
			o.created_at ASC
		LIMIT 100';

$stmt = $conn->prepare($sql);
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}

if (!$stmt->execute()) {
	$err = $stmt->error;
	$stmt->close();
	json_error('Query failed', 500, ['details' => $err]);
}

$res = $stmt->get_result();
$orders = [];

while ($row = $res->fetch_assoc()) {
	$orders[] = [
		'id' => $row['id'],
		'status' => $row['status'],
		'earnings' => round(((int)$row['total_cents']) / 100 * 0.12, 2),
		'pickupDistance' => '2.0 km',
		'customerDistance' => '3.5 km',
		'restaurant' => [
			'id' => $row['restaurant_id'],
			'name' => $row['restaurant_name'] ?: 'Restaurant',
			'address' => $row['restaurant_address'] ?: 'Restaurant pickup point',
			'coords' => ($row['restaurant_latitude'] !== null && $row['restaurant_longitude'] !== null)
				? [
					'latitude' => (float)$row['restaurant_latitude'],
					'longitude' => (float)$row['restaurant_longitude'],
				  ]
				: null,
		],
		'customer' => [
			'id' => $row['customer_id'],
			'name' => $row['customer_name'] ?: 'Customer',
			'address' => $row['customer_address'] ?: 'Customer address',
			'coords' => ($row['customer_latitude'] !== null && $row['customer_longitude'] !== null)
				? [
					'latitude' => (float)$row['customer_latitude'],
					'longitude' => (float)$row['customer_longitude'],
				  ]
				: null,
		],
	];
}

$stmt->close();

json_response([
	'ok' => true,
	'availableOrders' => $orders,
]);
?>
