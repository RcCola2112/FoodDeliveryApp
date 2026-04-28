<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $payload['sub'];

$stmt = $conn->prepare('SELECT c.restaurant_id, c.created_at AS cart_created_at, ci.menu_item_id, ci.quantity, ci.options, mi.name AS item_name, mi.price_cents, r.name AS restaurant_name, r.logo_url AS restaurant_logo_url, r.preparation_time_minutes, mii.image_url AS item_image_url FROM carts c INNER JOIN cart_items ci ON ci.cart_id = c.id INNER JOIN menu_items mi ON mi.id = ci.menu_item_id LEFT JOIN restaurants r ON r.id = c.restaurant_id LEFT JOIN (SELECT menu_item_id, MIN(image_url) AS image_url FROM menu_item_images GROUP BY menu_item_id) mii ON mii.menu_item_id = mi.id WHERE c.user_id = ? ORDER BY c.created_at DESC, mi.created_at DESC');
if (!$stmt) {
	json_error('DB prepare error', 500, ['details' => $conn->error]);
}

$stmt->bind_param('s', $userId);
if (!$stmt->execute()) {
	$err = $stmt->error;
	$stmt->close();
	json_error('DB execute error', 500, ['details' => $err]);
}

$res = $stmt->get_result();
$items = [];
while ($row = $res->fetch_assoc()) {
	$prepMinutes = isset($row['preparation_time_minutes']) ? intval($row['preparation_time_minutes']) : 0;
	$deliveryTime = $prepMinutes > 0 ? ($prepMinutes . '-' . ($prepMinutes + 10) . ' min') : '20-35 min';

	$items[] = [
		'id' => (string)$row['menu_item_id'],
		'name' => (string)($row['item_name'] ?? 'Item'),
		'price' => round(((int)($row['price_cents'] ?? 0)) / 100, 2),
		'quantity' => max(1, intval($row['quantity'] ?? 1)),
		'restaurantId' => (string)$row['restaurant_id'],
		'restaurantName' => (string)($row['restaurant_name'] ?? 'Restaurant'),
		'restaurantImage' => $row['restaurant_logo_url'] ? ['uri' => (string)$row['restaurant_logo_url']] : null,
		'deliveryTime' => $deliveryTime,
		'image' => $row['item_image_url'] ? ['uri' => (string)$row['item_image_url']] : null,
		'cartCreatedAt' => $row['cart_created_at'] ?? null,
		'options' => $row['options'] ? json_decode((string)$row['options'], true) : null,
	];
}

$stmt->close();

json_response(['ok' => true, 'items' => $items]);
?>
