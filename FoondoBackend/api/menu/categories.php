<?php
// api/menu/categories.php
require_once __DIR__ . '/../../utils/response.php';
$cfg = include __DIR__ . '/../../config/database.php';
$conn = $cfg->conn;

$restaurant_id = isset($_GET['restaurant_id']) ? trim($_GET['restaurant_id']) : null;
if (!$restaurant_id) json_error('restaurant_id is required', 400);

$stmt = $conn->prepare('SELECT id, name FROM menu_categories WHERE restaurant_id = ? ORDER BY id');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $restaurant_id);
$stmt->execute();
$res = $stmt->get_result();
$cats = [];
while ($row = $res->fetch_assoc()) {
	$cats[] = ['id' => $row['id'], 'name' => $row['name']];
}
$stmt->close();

json_response(['categories' => $cats]);

?>
