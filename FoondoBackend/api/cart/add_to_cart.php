<?php
// api/cart/add_to_cart.php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $payload['sub'];

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$restaurantId = isset($data['restaurant_id']) ? trim((string)$data['restaurant_id']) : '';
$menuItemId = isset($data['menu_item_id']) ? trim((string)$data['menu_item_id']) : '';
$quantity = max(1, intval($data['quantity'] ?? 1));
$options = isset($data['options']) ? json_encode($data['options']) : null;

if ($restaurantId === '' || $menuItemId === '') {
    json_error('Missing restaurant_id or menu_item_id', 400);
}

$stmt = $conn->prepare('SELECT id FROM carts WHERE user_id = ? AND restaurant_id = ? LIMIT 1');
$stmt->bind_param('ss', $userId, $restaurantId);
if (!$stmt->execute()) {
    $err = $stmt->error;
    $stmt->close();
    json_error('Failed to load cart', 500, ['details' => $err]);
}
$res = $stmt->get_result();
$row = $res ? $res->fetch_assoc() : null;
$stmt->close();

if ($row && isset($row['id'])) {
    $cartId = $row['id'];
} else {
    $createCart = $conn->prepare('INSERT INTO carts (user_id, restaurant_id, created_at) VALUES (?, ?, NOW())');
    $createCart->bind_param('ss', $userId, $restaurantId);
    if (!$createCart->execute()) {
        $err = $createCart->error;
        $createCart->close();
        json_error('Failed to create cart', 500, ['details' => $err]);
    }
    $createCart->close();

    $lookupCart = $conn->prepare('SELECT id FROM carts WHERE user_id = ? AND restaurant_id = ? ORDER BY created_at DESC LIMIT 1');
    $lookupCart->bind_param('ss', $userId, $restaurantId);
    if (!$lookupCart->execute()) {
        $err = $lookupCart->error;
        $lookupCart->close();
        json_error('Failed to resolve cart id', 500, ['details' => $err]);
    }
    $cartRes = $lookupCart->get_result();
    $cartRow = $cartRes ? $cartRes->fetch_assoc() : null;
    $lookupCart->close();

    if (!$cartRow || !isset($cartRow['id'])) {
        json_error('Failed to resolve cart id', 500);
    }
    $cartId = $cartRow['id'];
}

$existing = $conn->prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND menu_item_id = ? LIMIT 1');
$existing->bind_param('ss', $cartId, $menuItemId);
if (!$existing->execute()) {
    $err = $existing->error;
    $existing->close();
    json_error('Failed to check cart item', 500, ['details' => $err]);
}
$existingRes = $existing->get_result();
$existingRow = $existingRes ? $existingRes->fetch_assoc() : null;
$existing->close();

if ($existingRow && isset($existingRow['id'])) {
    $itemId = $existingRow['id'];
    $nextQty = max(1, intval($existingRow['quantity']) + $quantity);
    $updateItem = $conn->prepare('UPDATE cart_items SET quantity = ?, options = ? WHERE id = ? LIMIT 1');
    $updateItem->bind_param('iss', $nextQty, $options, $itemId);
    if (!$updateItem->execute()) {
        $err = $updateItem->error;
        $updateItem->close();
        json_error('Failed to update cart item', 500, ['details' => $err]);
    }
    $updateItem->close();
} else {
    $insertItem = $conn->prepare('INSERT INTO cart_items (cart_id, menu_item_id, quantity, options) VALUES (?, ?, ?, ?)');
    $insertItem->bind_param('ssis', $cartId, $menuItemId, $quantity, $options);
    if (!$insertItem->execute()) {
        $err = $insertItem->error;
        $insertItem->close();
        json_error('Failed to insert cart item', 500, ['details' => $err]);
    }
    $insertItem->close();

    $lookupItem = $conn->prepare('SELECT id FROM cart_items WHERE cart_id = ? AND menu_item_id = ? ORDER BY id DESC LIMIT 1');
    $lookupItem->bind_param('ss', $cartId, $menuItemId);
    if (!$lookupItem->execute()) {
        $err = $lookupItem->error;
        $lookupItem->close();
        json_error('Failed to resolve cart item id', 500, ['details' => $err]);
    }
    $itemRes = $lookupItem->get_result();
    $itemRow = $itemRes ? $itemRes->fetch_assoc() : null;
    $lookupItem->close();
    $itemId = $itemRow['id'] ?? null;
}

json_response(['ok' => true, 'cart_id' => $cartId, 'item_id' => $itemId], 201);

?>
