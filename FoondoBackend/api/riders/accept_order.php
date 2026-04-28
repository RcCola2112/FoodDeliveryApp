<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$riderId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? ''));

if (!$riderId || $role !== 'rider') {
    json_error('Unauthorized', 401);
}

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$orderId = trim((string)($data['orderId'] ?? $data['order_id'] ?? ''));

if ($orderId === '') {
    json_error('orderId is required', 400);
}

$orderStmt = $conn->prepare('SELECT id, status FROM orders WHERE id = ? LIMIT 1');
if (!$orderStmt) {
    json_error('DB error', 500, ['details' => $conn->error]);
}
$orderStmt->bind_param('s', $orderId);
$orderStmt->execute();
$order = $orderStmt->get_result()->fetch_assoc();
$orderStmt->close();

if (!$order) {
    json_error('Order not found', 404);
}

$acceptAllowedStatuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup'];
if (!in_array((string)($order['status'] ?? ''), $acceptAllowedStatuses, true)) {
    json_error('Order cannot be accepted in its current status', 409, ['status' => $order['status'] ?? null]);
}

$check = $conn->prepare('SELECT id FROM rider_assignments WHERE order_id = ? LIMIT 1');
if (!$check) {
    json_error('DB error', 500, ['details' => $conn->error]);
}
$check->bind_param('s', $orderId);
$check->execute();
$existing = $check->get_result()->fetch_assoc();
$check->close();

if ($existing) {
    json_error('This order is already assigned', 409);
}

if (function_exists('random_bytes')) {
    $bytes = random_bytes(16);
} elseif (function_exists('openssl_random_pseudo_bytes')) {
    $bytes = openssl_random_pseudo_bytes(16);
} else {
    $bytes = md5(uniqid((string)mt_rand(), true), true);
}
$bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
$bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
$assignmentId = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));

$conn->begin_transaction();
try {
    $insert = $conn->prepare('INSERT INTO rider_assignments (id, order_id, rider_id, assigned_at, accepted_at, status) VALUES (?, ?, ?, NOW(), NOW(), "assigned")');
    if (!$insert) {
        throw new Exception($conn->error);
    }
    $insert->bind_param('sss', $assignmentId, $orderId, $riderId);
    $insert->execute();
    $insert->close();

    $updateOrder = $conn->prepare('UPDATE orders SET status = "assigned", updated_at = NOW() WHERE id = ? LIMIT 1');
    if (!$updateOrder) {
        throw new Exception($conn->error);
    }
    $updateOrder->bind_param('s', $orderId);
    $updateOrder->execute();
    $updateOrder->close();

    $historyIdBytes = function_exists('random_bytes') ? random_bytes(16) : openssl_random_pseudo_bytes(16);
    $historyIdBytes[6] = chr((ord($historyIdBytes[6]) & 0x0f) | 0x40);
    $historyIdBytes[8] = chr((ord($historyIdBytes[8]) & 0x3f) | 0x80);
    $historyId = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($historyIdBytes), 4));

    $history = $conn->prepare('INSERT INTO order_status_history (id, order_id, status, changed_by_user_id, notes, created_at) VALUES (?, ?, "assigned", ?, "Rider accepted order", NOW())');
    if ($history) {
        $history->bind_param('sss', $historyId, $orderId, $riderId);
        $history->execute();
        $history->close();
    }

    $conn->commit();
    json_response(['ok' => true, 'status' => 'assigned', 'order_id' => $orderId]);
} catch (Exception $e) {
    $conn->rollback();
    json_error('Unable to accept order', 500, ['details' => $e->getMessage()]);
}
?><?php
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../utils/auth_middleware.php';
require_auth();
json_response(['ok' => true, 'endpoint' => 'riders/accept_order', 'note' => 'stub']);
?>
