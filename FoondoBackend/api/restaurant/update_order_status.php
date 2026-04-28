<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? ''));

if (!$ownerId) json_error('Unauthorized', 401);
if ($role !== 'merchant' && $role !== 'admin') json_error('Forbidden', 403);

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$orderId = trim((string)($data['order_id'] ?? ''));
$status = strtolower(trim((string)($data['status'] ?? '')));
$notes = isset($data['notes']) ? trim((string)$data['notes']) : null;

if ($orderId === '' || $status === '') {
  json_error('order_id and status are required', 400);
}

$allowedTargets = ['confirmed', 'preparing', 'ready_for_pickup', 'cancelled'];
if (!in_array($status, $allowedTargets, true)) {
  json_error('Invalid status value', 400, ['allowed' => $allowedTargets]);
}

$stmt = $conn->prepare('SELECT o.id, o.status, r.owner_id FROM orders o INNER JOIN restaurants r ON r.id = o.restaurant_id WHERE o.id = ? LIMIT 1');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $orderId);
$stmt->execute();
$res = $stmt->get_result();
$order = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$order) json_error('Order not found', 404);
if ($role !== 'admin' && $order['owner_id'] !== $ownerId) json_error('Forbidden', 403);

$current = strtolower((string)$order['status']);
$transitions = [
  'pending' => ['confirmed', 'cancelled'],
  'confirmed' => ['preparing', 'cancelled'],
  'preparing' => ['ready_for_pickup', 'cancelled'],
  'ready_for_pickup' => [],
  'assigned' => [],
  'picked_up' => [],
  'delivered' => [],
  'cancelled' => [],
];
$nextAllowed = $transitions[$current] ?? [];
if (!in_array($status, $nextAllowed, true)) {
  json_error('Invalid status transition', 409, ['from' => $current, 'to' => $status, 'allowed_next' => $nextAllowed]);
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
$historyId = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));

$conn->begin_transaction();
try {
  $up = $conn->prepare('UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ? LIMIT 1');
  if (!$up) throw new Exception($conn->error);
  $up->bind_param('ss', $status, $orderId);
  $up->execute();
  $up->close();

  $hstmt = $conn->prepare('INSERT INTO order_status_history (id, order_id, status, changed_by_user_id, notes, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
  if ($hstmt) {
    $noteText = $notes ?: 'Status updated by restaurant';
    $hstmt->bind_param('sssss', $historyId, $orderId, $status, $ownerId, $noteText);
    $hstmt->execute();
    $hstmt->close();
  }

  $conn->commit();
} catch (Exception $e) {
  $conn->rollback();
  json_error('Failed to update order status', 500, ['details' => $e->getMessage()]);
}

json_response(['ok' => true, 'order_id' => $orderId, 'status' => $status]);
?>