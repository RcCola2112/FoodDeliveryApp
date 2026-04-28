<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;
if (!$ownerId) json_error('Unauthorized', 401);

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$deliveryMode = isset($data['delivery_mode']) ? trim((string)$data['delivery_mode']) : null;
$prepMinutes = isset($data['preparation_time_minutes']) && $data['preparation_time_minutes'] !== '' ? (int)$data['preparation_time_minutes'] : null;
$deliveryFee = isset($data['delivery_fee_cents']) && $data['delivery_fee_cents'] !== '' ? (int)$data['delivery_fee_cents'] : null;
$minimumOrder = isset($data['minimum_order_cents']) && $data['minimum_order_cents'] !== '' ? (int)$data['minimum_order_cents'] : null;

$allowedModes = ['platform', 'restaurant', 'both'];
if ($deliveryMode !== null && !in_array($deliveryMode, $allowedModes)) {
    json_error('Invalid delivery mode', 400);
}

$rst = $conn->prepare('SELECT id FROM restaurants WHERE owner_id = ? LIMIT 1');
if (!$rst) json_error('DB error', 500, ['details' => $conn->error]);
$rst->bind_param('s', $ownerId);
$rst->execute();
$rres = $rst->get_result();
$row = $rres ? $rres->fetch_assoc() : null;
$rst->close();
if (!$row) json_error('Restaurant not found for current user', 404);
$restaurantId = $row['id'];

$stmt = $conn->prepare('UPDATE restaurants SET
    delivery_mode = COALESCE(?, delivery_mode),
    preparation_time_minutes = COALESCE(?, preparation_time_minutes),
    delivery_fee_cents = COALESCE(?, delivery_fee_cents),
    minimum_order_cents = COALESCE(?, minimum_order_cents),
    updated_at = NOW()
    WHERE id = ?');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);

$stmt->bind_param('siiis', $deliveryMode, $prepMinutes, $deliveryFee, $minimumOrder, $restaurantId);
if (!$stmt->execute()) {
    $err = $conn->error;
    $stmt->close();
    json_error('Failed to update delivery settings', 500, ['details' => $err]);
}
$stmt->close();

json_response(['ok' => true]);

?>