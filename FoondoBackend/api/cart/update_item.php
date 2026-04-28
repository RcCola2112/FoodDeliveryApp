<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $payload['sub'];

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$restaurantId = isset($data['restaurant_id']) ? trim((string)$data['restaurant_id']) : '';
$menuItemId = isset($data['menu_item_id']) ? trim((string)$data['menu_item_id']) : '';
$quantity = intval($data['quantity'] ?? 0);

if ($restaurantId === '' || $menuItemId === '') {
	json_error('Missing restaurant_id or menu_item_id', 400);
}

if ($quantity <= 0) {
	$del = $conn->prepare('DELETE ci FROM cart_items ci INNER JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = ? AND c.restaurant_id = ? AND ci.menu_item_id = ?');
	if (!$del) {
		json_error('DB prepare error', 500, ['details' => $conn->error]);
	}
	$del->bind_param('sss', $userId, $restaurantId, $menuItemId);
	if (!$del->execute()) {
		$err = $del->error;
		$del->close();
		json_error('DB execute error', 500, ['details' => $err]);
	}
	$del->close();
	json_response(['ok' => true]);
}

$up = $conn->prepare('UPDATE cart_items ci INNER JOIN carts c ON c.id = ci.cart_id SET ci.quantity = ? WHERE c.user_id = ? AND c.restaurant_id = ? AND ci.menu_item_id = ?');
if (!$up) {
	json_error('DB prepare error', 500, ['details' => $conn->error]);
}

$safeQty = max(1, $quantity);
$up->bind_param('isss', $safeQty, $userId, $restaurantId, $menuItemId);
if (!$up->execute()) {
	$err = $up->error;
	$up->close();
	json_error('DB execute error', 500, ['details' => $err]);
}

$up->close();
json_response(['ok' => true]);
?>
