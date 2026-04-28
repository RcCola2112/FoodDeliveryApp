<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? ''));

if ($role !== 'merchant' && $role !== 'admin') {
	json_error('Only restaurant accounts can update order status here', 403);
}

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$orderId = trim((string)($data['order_id'] ?? ''));
$newStatus = strtolower(trim((string)($data['status'] ?? '')));
$notes = isset($data['notes']) ? trim((string)$data['notes']) : null;

if ($orderId === '' || $newStatus === '') {
	json_error('order_id and status are required', 400);
}

$allowedTargets = ['confirmed', 'preparing', 'ready_for_pickup', 'cancelled'];
if (!in_array($newStatus, $allowedTargets, true)) {
	json_error('Invalid target status', 400, ['allowed' => $allowedTargets]);
}

$stmt = $conn->prepare('SELECT o.id, o.status, o.restaurant_id, r.owner_id FROM orders o INNER JOIN restaurants r ON r.id = o.restaurant_id WHERE o.id = ? LIMIT 1');
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $orderId);
$stmt->execute();
$res = $stmt->get_result();
$order = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$order) {
	json_error('Order not found', 404);
}

if ($role !== 'admin' && $order['owner_id'] !== $userId) {
	json_error('Forbidden', 403);
}

$current = strtolower((string)$order['status']);
$validTransitions = [
	'pending' => ['confirmed', 'cancelled'],
	'confirmed' => ['preparing', 'cancelled'],
	'preparing' => ['ready_for_pickup', 'cancelled'],
	'ready_for_pickup' => [],
	'assigned' => [],
	'picked_up' => [],
	'delivered' => [],
	'cancelled' => [],
];

$allowedNext = $validTransitions[$current] ?? [];
if (!in_array($newStatus, $allowedNext, true)) {
	json_error('Invalid status transition', 409, ['from' => $current, 'to' => $newStatus, 'allowed_next' => $allowedNext]);
}

$conn->begin_transaction();
try {
	$up = $conn->prepare('UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ? LIMIT 1');
	if (!$up) {
		throw new Exception($conn->error);
	}
	$up->bind_param('ss', $newStatus, $orderId);
	$up->execute();
	$up->close();

	if (function_exists('random_bytes')) {
		$bytes = random_bytes(16);
	} elseif (function_exists('openssl_random_pseudo_bytes')) {
		$bytes = openssl_random_pseudo_bytes(16);
	} else {
		$bytes = md5(uniqid((string)mt_rand(), true), true);
	}
	$bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
	$bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
	$histId = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
	$hs = $conn->prepare('INSERT INTO order_status_history (id, order_id, status, changed_by_user_id, notes, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
	if ($hs) {
		$noteText = $notes ?: 'Status updated by restaurant';
		$hs->bind_param('sssss', $histId, $orderId, $newStatus, $userId, $noteText);
		$hs->execute();
		$hs->close();
	}

	$conn->commit();
} catch (Exception $e) {
	$conn->rollback();
	json_error('Failed to update order status', 500, ['details' => $e->getMessage()]);
}

json_response(['ok' => true, 'order_id' => $orderId, 'status' => $newStatus]);
?>
