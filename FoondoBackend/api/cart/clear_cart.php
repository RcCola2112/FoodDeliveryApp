<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $payload['sub'];

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$restaurantId = isset($data['restaurant_id']) ? trim((string)$data['restaurant_id']) : '';

if ($restaurantId !== '') {
	$delItems = $conn->prepare('DELETE ci FROM cart_items ci INNER JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = ? AND c.restaurant_id = ?');
	if (!$delItems) {
		json_error('DB prepare error', 500, ['details' => $conn->error]);
	}
	$delItems->bind_param('ss', $userId, $restaurantId);
	if (!$delItems->execute()) {
		$err = $delItems->error;
		$delItems->close();
		json_error('DB execute error', 500, ['details' => $err]);
	}
	$delItems->close();

	$cleanup = $conn->prepare('DELETE c FROM carts c LEFT JOIN cart_items ci ON ci.cart_id = c.id WHERE c.user_id = ? AND c.restaurant_id = ? AND ci.id IS NULL');
	if ($cleanup) {
		$cleanup->bind_param('ss', $userId, $restaurantId);
		$cleanup->execute();
		$cleanup->close();
	}

	json_response(['ok' => true]);
}

$delAllItems = $conn->prepare('DELETE ci FROM cart_items ci INNER JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = ?');
if (!$delAllItems) {
	json_error('DB prepare error', 500, ['details' => $conn->error]);
}

$delAllItems->bind_param('s', $userId);
if (!$delAllItems->execute()) {
	$err = $delAllItems->error;
	$delAllItems->close();
	json_error('DB execute error', 500, ['details' => $err]);
}
$delAllItems->close();

$delCarts = $conn->prepare('DELETE FROM carts WHERE user_id = ?');
if ($delCarts) {
	$delCarts->bind_param('s', $userId);
	$delCarts->execute();
	$delCarts->close();
}

json_response(['ok' => true]);
?>
