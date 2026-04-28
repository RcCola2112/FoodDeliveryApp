<?php
// api/restaurants/menu.php
require_once __DIR__ . '/../utils/response.php';
$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$restaurant_id = isset($_GET['restaurant_id']) ? trim($_GET['restaurant_id']) : null;
if (!$restaurant_id) json_error('restaurant_id is required', 400);

// fetch categories for the restaurant
$catStmt = $conn->prepare('SELECT id, name FROM menu_categories WHERE restaurant_id = ? ORDER BY id');
if (!$catStmt) json_error('DB error', 500, ['details' => $conn->error]);
$catStmt->bind_param('s', $restaurant_id);
$catStmt->execute();
$catRes = $catStmt->get_result();
$categories = [];
while ($cat = $catRes->fetch_assoc()) {
	$categories[$cat['id']] = ['id' => $cat['id'], 'name' => $cat['name'], 'items' => []];
}
$catStmt->close();

// fetch active menu items and their first image
$sql = "SELECT m.id, m.name, m.description, m.price_cents, m.currency, m.category_id,
	(SELECT image_url FROM menu_item_images mi WHERE mi.menu_item_id = m.id LIMIT 1) AS image
	FROM menu_items m
	WHERE m.restaurant_id = ? AND m.active = 1
	ORDER BY m.updated_at DESC";

$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $restaurant_id);
$stmt->execute();
$res = $stmt->get_result();
while ($row = $res->fetch_assoc()) {
	$item = [
		'id' => $row['id'],
		'name' => $row['name'],
		'description' => $row['description'],
		'price_cents' => isset($row['price_cents']) ? (int)$row['price_cents'] : null,
		'currency' => $row['currency'] ?? null,
		'image' => $row['image'] ?? null,
	];
	$catId = $row['category_id'] ?? null;
	if ($catId && isset($categories[$catId])) {
		$categories[$catId]['items'][] = $item;
	} else {
		// uncategorized items go into a default category bucket
		if (!isset($categories['uncategorized'])) $categories['uncategorized'] = ['id' => null, 'name' => 'Uncategorized', 'items' => []];
		$categories['uncategorized']['items'][] = $item;
	}
}
$stmt->close();

// reindex categories sequentially
$out = array_values($categories);

json_response(['status' => 'success', 'categories' => $out]);

?>
