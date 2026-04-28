<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
$role = strtolower((string)($payload['role'] ?? 'customer'));
$id = trim((string)($_GET['id'] ?? ''));

if ($id === '') {
	json_error('id is required', 400);
}

$stmt = $conn->prepare('SELECT o.id, o.customer_id, o.restaurant_id, o.delivery_address_id, o.subtotal_cents, o.delivery_fee_cents, 0 AS service_fee_cents, o.tax_cents, o.discount_cents, o.total_cents, o.currency, o.status, o.created_at, o.updated_at, o.metadata, r.owner_id, r.name AS restaurant_name, r.phone AS restaurant_phone, r.preparation_time_minutes AS preparation_time_minutes, r.delivery_fee_cents AS restaurant_delivery_fee_cents, CONCAT_WS(", ", ar.line1, ar.line2, ar.city, ar.state, ar.postal_code, ar.country) AS restaurant_address, ar.latitude AS restaurant_latitude, ar.longitude AS restaurant_longitude, c.name AS customer_name, c.phone AS customer_phone, CONCAT_WS(", ", a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS delivery_address, a.line1 AS delivery_line1, a.line2 AS delivery_line2, a.city AS delivery_city, a.state AS delivery_state, a.postal_code AS delivery_postal_code, a.country AS delivery_country, a.latitude AS customer_latitude, a.longitude AS customer_longitude, ra.rider_id, ra.status AS assignment_status, ra.accepted_at, ra.picked_up_at, ra.delivered_at, ru.name AS rider_name, ru.phone AS rider_phone FROM orders o LEFT JOIN restaurants r ON r.id = o.restaurant_id LEFT JOIN addresses ar ON ar.id = r.address_id LEFT JOIN users c ON c.id = o.customer_id LEFT JOIN addresses a ON a.id = o.delivery_address_id LEFT JOIN rider_assignments ra ON ra.order_id = o.id LEFT JOIN users ru ON ru.id = ra.rider_id WHERE o.id = ? LIMIT 1');
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $id);
$stmt->execute();
$res = $stmt->get_result();
$order = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$order) {
	json_error('Order not found', 404);
}

function is_incomplete_delivery_address($value) {
	$normalized = strtolower(trim((string)$value));
	if ($normalized === '') return true;
	if ($normalized === 'philippines') return true;
	if ($normalized === 'ph') return true;
	return false;
}

$deliveryAddress = trim((string)($order['delivery_address'] ?? ''));
if (!isset($order['service_fee_cents']) || $order['service_fee_cents'] === null) {
	$order['service_fee_cents'] = 0;
}
if (is_incomplete_delivery_address($deliveryAddress)) {
	$metaRaw = $order['metadata'] ?? null;
	$meta = is_string($metaRaw) ? json_decode($metaRaw, true) : null;
	if (is_array($meta)) {
		if (isset($meta['service_fee_cents'])) {
			$order['service_fee_cents'] = (int)$meta['service_fee_cents'];
		} elseif (isset($meta['service_fee'])) {
			$order['service_fee_cents'] = (int)round(floatval($meta['service_fee']) * 100);
		}
		$metaAddress = trim((string)(
			$meta['delivery_address']
			?? $meta['deliveryAddress']
			?? $meta['address']
			?? $meta['customer_address']
			?? $meta['shipping_address']
			?? ($meta['customer']['address'] ?? '')
		));
		if (!is_incomplete_delivery_address($metaAddress)) {
			$deliveryAddress = $metaAddress;
		}
	}
}

if ((int)$order['service_fee_cents'] === 0) {
	$metaRaw = $order['metadata'] ?? null;
	$meta = is_string($metaRaw) ? json_decode($metaRaw, true) : null;
	if (is_array($meta)) {
		if (isset($meta['service_fee_cents'])) {
			$order['service_fee_cents'] = (int)$meta['service_fee_cents'];
		} elseif (isset($meta['service_fee'])) {
			$order['service_fee_cents'] = (int)round(floatval($meta['service_fee']) * 100);
		}
	}
}

if (is_incomplete_delivery_address($deliveryAddress) && !empty($order['delivery_address_id'])) {
	$addrStmt = $conn->prepare('SELECT CONCAT_WS(", ", line1, line2, city, state, postal_code, country) AS delivery_address FROM addresses WHERE id = ? LIMIT 1');
	if ($addrStmt) {
		$addrId = (string)$order['delivery_address_id'];
		$addrStmt->bind_param('s', $addrId);
		if ($addrStmt->execute()) {
			$addrRow = $addrStmt->get_result()->fetch_assoc();
			$fallbackAddress = trim((string)($addrRow['delivery_address'] ?? ''));
			if (!is_incomplete_delivery_address($fallbackAddress)) {
				$deliveryAddress = $fallbackAddress;
			}
		}
		$addrStmt->close();
	}
}

if (is_incomplete_delivery_address($deliveryAddress) && !empty($order['customer_id'])) {
	$latestAddrStmt = $conn->prepare('SELECT CONCAT_WS(", ", line1, line2, city, state, postal_code, country) AS delivery_address FROM addresses WHERE user_id = ? ORDER BY created_at DESC LIMIT 1');
	if ($latestAddrStmt) {
		$customerId = (string)$order['customer_id'];
		$latestAddrStmt->bind_param('s', $customerId);
		if ($latestAddrStmt->execute()) {
			$addrRow = $latestAddrStmt->get_result()->fetch_assoc();
			$fallbackAddress = trim((string)($addrRow['delivery_address'] ?? ''));
			if (!is_incomplete_delivery_address($fallbackAddress)) {
				$deliveryAddress = $fallbackAddress;
			}
		}
		$latestAddrStmt->close();
	}
}

if (!is_incomplete_delivery_address($deliveryAddress)) {
	$order['delivery_address'] = $deliveryAddress;
} else {
	$order['delivery_address'] = null;
}

$historyRiderId = null;
$historyStatus = null;
$historyStmt = $conn->prepare('SELECT changed_by_user_id, status FROM order_status_history WHERE order_id = ? AND status IN ("assigned", "picked_up", "delivered") ORDER BY created_at DESC LIMIT 1');
if ($historyStmt) {
	$historyStmt->bind_param('s', $id);
	if ($historyStmt->execute()) {
		$historyRow = $historyStmt->get_result()->fetch_assoc();
		if ($historyRow) {
			$historyRiderId = $historyRow['changed_by_user_id'] ?: null;
			$historyStatus = $historyRow['status'] ?: null;
		}
	}
	$historyStmt->close();
}

if (!$order['assignment_status'] && $historyStatus) {
	$order['assignment_status'] = $historyStatus;
}

if ((!$order['rider_id'] || !$order['rider_name'] || !$order['rider_phone']) && $historyRiderId) {
	$riderStmt = $conn->prepare('SELECT name, phone FROM users WHERE id = ? LIMIT 1');
	if ($riderStmt) {
		$riderStmt->bind_param('s', $historyRiderId);
		if ($riderStmt->execute()) {
			$rider = $riderStmt->get_result()->fetch_assoc();
			if ($rider) {
				$order['rider_id'] = $order['rider_id'] ?: $historyRiderId;
				$order['rider_name'] = $order['rider_name'] ?: $rider['name'];
				$order['rider_phone'] = $order['rider_phone'] ?: $rider['phone'];
			}
		}
		$riderStmt->close();
	}
}

if ($role === 'customer' && $order['customer_id'] !== $userId) {
	json_error('Forbidden', 403);
}

if ($role === 'merchant' && $order['owner_id'] !== $userId) {
	json_error('Forbidden', 403);
}

if ($role === 'rider') {
	$chk = $conn->prepare('SELECT id FROM rider_assignments WHERE order_id = ? AND rider_id = ? LIMIT 1');
	if (!$chk) {
		json_error('DB error', 500, ['details' => $conn->error]);
	}
	$chk->bind_param('ss', $id, $userId);
	$chk->execute();
	$allowed = $chk->get_result()->fetch_assoc();
	$chk->close();
	if (!$allowed) {
		json_error('Forbidden', 403);
	}
}

$items = [];
$it = $conn->prepare('SELECT oi.id, oi.menu_item_id, COALESCE(NULLIF(NULLIF(NULLIF(TRIM(CAST(oi.name_snapshot AS CHAR)), ""), "0"), "null"), mi.name, "Item") AS item_name, oi.name_snapshot, oi.unit_price_cents, oi.quantity, oi.total_price_cents, mi.price_cents AS menu_price_cents, oi.options, oi.created_at, mii.image_url FROM order_items oi LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id LEFT JOIN (SELECT menu_item_id, MIN(image_url) AS image_url FROM menu_item_images GROUP BY menu_item_id) mii ON mii.menu_item_id = oi.menu_item_id WHERE oi.order_id = ? ORDER BY oi.created_at ASC');
if ($it) {
	$it->bind_param('s', $id);
	$it->execute();
	$ires = $it->get_result();
	while ($row = $ires->fetch_assoc()) {
		$quantity = (int)$row['quantity'];
		$unitPriceCents = (int)$row['unit_price_cents'];
		if ($unitPriceCents <= 0 && isset($row['menu_price_cents'])) {
			$unitPriceCents = (int)$row['menu_price_cents'];
		}
		$totalPriceCents = (int)$row['total_price_cents'];
		if ($totalPriceCents <= 0 && $unitPriceCents > 0) {
			$totalPriceCents = $unitPriceCents * max(1, $quantity);
		}
		$items[] = [
			'id' => $row['id'],
			'menu_item_id' => $row['menu_item_id'],
			'name' => $row['item_name'],
			'name_snapshot' => $row['name_snapshot'],
			'unit_price_cents' => $unitPriceCents,
			'quantity' => $quantity,
			'total_price_cents' => $totalPriceCents,
			'options' => $row['options'] ? json_decode($row['options'], true) : null,
			'image_url' => $row['image_url'],
			'created_at' => $row['created_at'],
		];
	}
	$it->close();
}

$history = [];
$hs = $conn->prepare('SELECT h.id, h.status, h.changed_by_user_id, u.name AS changed_by_name, h.notes, h.created_at FROM order_status_history h LEFT JOIN users u ON u.id = h.changed_by_user_id WHERE h.order_id = ? ORDER BY h.created_at ASC');
if ($hs) {
	$hs->bind_param('s', $id);
	$hs->execute();
	$hres = $hs->get_result();
	while ($row = $hres->fetch_assoc()) {
		$history[] = [
			'id' => $row['id'],
			'status' => $row['status'],
			'changed_by_user_id' => $row['changed_by_user_id'],
			'changed_by_name' => $row['changed_by_name'],
			'notes' => $row['notes'],
			'created_at' => $row['created_at'],
		];
	}
	$hs->close();
}

unset($order['owner_id']);
$computedSubtotalCents = array_reduce($items, function ($carry, $item) {
	return $carry + (int)($item['total_price_cents'] ?? 0);
}, 0);
$subtotalCents = (int)($order['subtotal_cents'] ?? 0);
if ($subtotalCents <= 0 && $computedSubtotalCents > 0) {
	$subtotalCents = $computedSubtotalCents;
}
$deliveryFeeCents = (int)($order['delivery_fee_cents'] ?? 0);
if ($deliveryFeeCents <= 0 && isset($order['restaurant_delivery_fee_cents'])) {
	$deliveryFeeCents = (int)$order['restaurant_delivery_fee_cents'];
}
json_response([
	'ok' => true,
	'order' => $order,
	'items' => $items,
	'history' => $history,
	'summary' => [
		'item_count' => array_reduce($items, function ($carry, $item) {
			return $carry + (int)($item['quantity'] ?? 0);
		}, 0),
		'subtotal' => round($subtotalCents / 100, 2),
		'delivery_fee' => round($deliveryFeeCents / 100, 2),
		'service_fee' => round(((int)($order['service_fee_cents'] ?? 0)) / 100, 2),
		'tax' => round(((int)($order['tax_cents'] ?? 0)) / 100, 2),
		'discount' => round(((int)($order['discount_cents'] ?? 0)) / 100, 2),
		'total' => round(((int)($order['total_cents'] ?? 0)) / 100, 2),
		'currency' => $order['currency'] ?? 'USD',
	],
]);
?>
