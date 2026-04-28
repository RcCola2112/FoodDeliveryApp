<?php
// api/orders/create_order.php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_auth();
$userId = $GLOBALS['current_user_id'];

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$restaurantId = $data['restaurant_id'] ?? null;
$items = $data['items'] ?? null; // array of {menu_item_id, quantity, price}
$total = $data['total'] ?? null;
$subtotal = $data['subtotal'] ?? null;
$deliveryFee = $data['delivery_fee'] ?? null;
$serviceFee = $data['service_fee'] ?? null;
$tax = $data['tax'] ?? null;
$discount = $data['discount'] ?? null;
$currencyInput = trim((string)($data['currency'] ?? ''));
$deliveryAddressId = $data['delivery_address_id'] ?? null;
$deliveryAddressInput = trim((string)($data['delivery_address'] ?? ''));

if (!$restaurantId || !$items || !$total) json_error('Missing order fields', 400);

function uuid_v4_local() {
    if (function_exists('random_bytes')) {
        $data = random_bytes(16);
    } elseif (function_exists('openssl_random_pseudo_bytes')) {
        $data = openssl_random_pseudo_bytes(16);
    } else {
        $data = md5(uniqid((string)mt_rand(), true), true);
    }
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$orderId = uuid_v4_local();
$conn->begin_transaction();
try {
    $deliveryAddressText = null;
    $resolvedAddressId = false;
    if ($deliveryAddressId) {
        $addr = $conn->prepare('SELECT id, line1, line2, city, state, postal_code, country FROM addresses WHERE id = ? AND user_id = ? LIMIT 1');
        if ($addr) {
            $addr->bind_param('ss', $deliveryAddressId, $userId);
            if ($addr->execute()) {
                $addrRow = $addr->get_result()->fetch_assoc();
                if ($addrRow) {
                    $resolvedAddressId = true;
                    $deliveryAddressId = $addrRow['id'];
                    $deliveryAddressText = trim((string)implode(', ', array_values(array_filter([
                        trim((string)($addrRow['line1'] ?? '')),
                        trim((string)($addrRow['line2'] ?? '')),
                        trim((string)($addrRow['city'] ?? '')),
                        trim((string)($addrRow['state'] ?? '')),
                        trim((string)($addrRow['postal_code'] ?? '')),
                        trim((string)($addrRow['country'] ?? '')),
                    ], function ($v) {
                        return $v !== '';
                    }))));
                }
            }
            $addr->close();
        }
    }
    if (!$deliveryAddressText) {
        $deliveryAddressText = $deliveryAddressInput !== '' ? $deliveryAddressInput : null;
    }

    if (!$deliveryAddressText) {
        throw new Exception('Delivery address is required');
    }

    if ($deliveryAddressId && !$resolvedAddressId) {
        $deliveryAddressId = null;
    }

    $itemSubtotalCents = 0;
    foreach ($items as $it) {
        $qty = intval($it['quantity'] ?? 1);
        $unitPriceCents = intval(round(floatval($it['price'] ?? 0) * 100));
        $itemSubtotalCents += ($unitPriceCents * max(1, $qty));
    }

    $subtotalCents = intval(round(($subtotal !== null ? floatval($subtotal) : ($itemSubtotalCents / 100)) * 100));
    if ($subtotalCents <= 0) {
        $subtotalCents = $itemSubtotalCents;
    }
    $deliveryFeeCents = intval(round(floatval($deliveryFee ?? 0) * 100));
    $serviceFeeCents = intval(round(floatval($serviceFee ?? 0) * 100));
    $taxCents = intval(round(floatval($tax ?? 0) * 100));
    $discountCents = intval(round(floatval($discount ?? 0) * 100));
    $totalCents = intval(round(floatval($total ?? 0) * 100));
    if ($totalCents <= 0) {
        $totalCents = max(0, $subtotalCents + $deliveryFeeCents + $serviceFeeCents + $taxCents - $discountCents);
    }

    $orderMetadata = [
        'delivery_address_id' => $deliveryAddressId,
        'delivery_address' => $deliveryAddressText,
        'service_fee_cents' => $serviceFeeCents,
    ];
    $orderMetadataJson = json_encode($orderMetadata);
    if ($orderMetadataJson === false) {
        $orderMetadataJson = null;
    }

    $stmt = $conn->prepare('INSERT INTO orders (id, customer_id, restaurant_id, delivery_address_id, subtotal_cents, delivery_fee_cents, tax_cents, discount_cents, total_cents, currency, status, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())');
    $status = 'pending';
    $currency = $currencyInput !== '' ? strtoupper($currencyInput) : 'PHP';
    $stmt->bind_param('ssssiiiiisss', $orderId, $userId, $restaurantId, $deliveryAddressId, $subtotalCents, $deliveryFeeCents, $taxCents, $discountCents, $totalCents, $currency, $status, $orderMetadataJson);
    if (!$stmt->execute()) {
        $err = $conn->error;
        $stmt->close();
        throw new Exception('Failed to create order header: ' . $err);
    }
    $stmt->close();

    foreach ($items as $it) {
        $oi = uuid_v4_local();
        $menuItemId = $it['menu_item_id'] ?? null;
        $qty = intval($it['quantity'] ?? 1);
        $unitPriceCents = intval(round(floatval($it['price'] ?? 0) * 100));
        $totalPriceCents = $unitPriceCents * $qty;
        $options = isset($it['options']) ? json_encode($it['options']) : null;
        $nameSnapshot = trim((string)($it['name'] ?? ''));
        $nameLower = strtolower($nameSnapshot);
        if ($nameSnapshot === '' || $nameSnapshot === '0' || $nameLower === 'null' || $nameLower === 'undefined') {
            $nameSnapshot = '';
        }
        if ($nameSnapshot === '' && $menuItemId) {
            $nm = $conn->prepare('SELECT name FROM menu_items WHERE id = ? LIMIT 1');
            if ($nm) {
                $nm->bind_param('s', $menuItemId);
                $nm->execute();
                $nrow = $nm->get_result()->fetch_assoc();
                $nm->close();
                $nameSnapshot = trim((string)($nrow['name'] ?? ''));
            }
        }
        if ($nameSnapshot === '') {
            $nameSnapshot = 'Item';
        }
        $stmt = $conn->prepare('INSERT INTO order_items (id, order_id, menu_item_id, name_snapshot, unit_price_cents, quantity, total_price_cents, options, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())');
        if (!$stmt) {
            throw new Exception('Failed to prepare order item insert: ' . $conn->error);
        }
        // id, order_id, menu_item_id, name_snapshot, unit_price_cents, quantity, total_price_cents, options
        $stmt->bind_param('ssssiiis', $oi, $orderId, $menuItemId, $nameSnapshot, $unitPriceCents, $qty, $totalPriceCents, $options);
        if (!$stmt->execute()) {
            $err = $conn->error;
            $stmt->close();
            throw new Exception('Failed to insert order item: ' . $err);
        }
        $stmt->close();
    }

    $histId = uuid_v4_local();
    $hstmt = $conn->prepare('INSERT INTO order_status_history (id, order_id, status, changed_by_user_id, notes, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
    if ($hstmt) {
        $notes = 'Order created by customer';
        $hstmt->bind_param('sssss', $histId, $orderId, $status, $userId, $notes);
        $hstmt->execute();
        $hstmt->close();
    }

    $conn->commit();
    json_response(['order_id' => $orderId, 'status' => $status], 201);
} catch (Exception $e) {
    $conn->rollback();
    json_error('Unable to create order', 500, ['details' => $e->getMessage()]);
}

?>
