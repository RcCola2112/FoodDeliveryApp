<?php
// api/menu/menu_items.php
require_once __DIR__ . '/../utils/response.php';
$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$categoryId = isset($_GET['category_id']) ? trim($_GET['category_id']) : null;
$restaurantId = isset($_GET['restaurant_id']) ? trim($_GET['restaurant_id']) : null;

if (!$categoryId && !$restaurantId) json_error('category_id or restaurant_id required', 400);

$page = max(1, intval($_GET['page'] ?? 1));
$perPage = min(100, max(5, intval($_GET['per_page'] ?? 20)));
$offset = ($page - 1) * $perPage;

if ($categoryId) {
	$sql = "SELECT m.id, m.name, m.description, m.price_cents, m.currency,
		(SELECT image_url FROM menu_item_images mi WHERE mi.menu_item_id = m.id LIMIT 1) AS image
		FROM menu_items m
		WHERE m.category_id = ? AND m.active = 1
		ORDER BY m.updated_at DESC
		LIMIT ? OFFSET ?";
	$stmt = $conn->prepare($sql);
	if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
	$stmt->bind_param('sii', $categoryId, $perPage, $offset);
} else {
	$sql = "SELECT m.id, m.name, m.description, m.price_cents, m.currency,
		(SELECT image_url FROM menu_item_images mi WHERE mi.menu_item_id = m.id LIMIT 1) AS image
		FROM menu_items m
		WHERE m.restaurant_id = ? AND m.active = 1
		ORDER BY m.updated_at DESC
		LIMIT ? OFFSET ?";
	$stmt = $conn->prepare($sql);
	if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
	$stmt->bind_param('sii', $restaurantId, $perPage, $offset);
}

$stmt->execute();
$res = $stmt->get_result();
$items = [];
while ($row = $res->fetch_assoc()) {
	$items[] = [
		'id' => $row['id'],
		'name' => $row['name'],
		'description' => $row['description'],
		'price_cents' => isset($row['price_cents']) ? (int)$row['price_cents'] : null,
		'currency' => $row['currency'] ?? null,
		'image' => $row['image'] ?? null,
	];
}
$stmt->close();

json_response(['items' => $items, 'page' => $page, 'per_page' => $perPage]);

?>
