<?php
require_once __DIR__ . '/utils/cors.php';

api_send_cors_headers();
api_handle_options_request();

header('Content-Type: application/json; charset=utf-8');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$route = $_GET['route'] ?? parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
$route = preg_replace('#^/[^/]+/api#', '', (string)$route);
$route = '/' . ltrim((string)$route, '/');

$cfg = include __DIR__ . '/config/database.php';
$conn = $cfg->conn;

function json_error($msg, $code = 400, $extra = []) {
    http_response_code($code);
    echo json_encode(array_merge(['error' => $msg], $extra), JSON_UNESCAPED_UNICODE);
    exit;
}

function json_success($data = null, $code = 200) {
    http_response_code($code);
    echo json_encode($data ?? ['ok' => true], JSON_UNESCAPED_UNICODE);
    exit;
}

function request_headers() {
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        return is_array($headers) ? $headers : [];
    }

    $headers = [];
    foreach ($_SERVER as $key => $value) {
        if (strpos($key, 'HTTP_') === 0) {
            $name = str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($key, 5)))));
            $headers[$name] = $value;
        }
    }
    return $headers;
}

function verifyToken() {
    $headers = request_headers();
    $auth = $headers['Authorization'] ?? ($headers['authorization'] ?? '');

    if (stripos($auth, 'Bearer ') === 0) {
        $auth = substr($auth, 7);
    }

    if (!$auth) {
        json_error('Missing authentication token', 401);
    }

    return $auth;
}

function request_json_body() {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $json = json_decode($raw, true);
    return is_array($json) ? $json : [];
}

function uuid_v4_router() {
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

function coord_from_row($lat, $lng) {
    if ($lat === null || $lng === null || $lat === '' || $lng === '') {
        return null;
    }

    return [
        'latitude' => (float)$lat,
        'longitude' => (float)$lng,
    ];
}

function append_order_status_history($conn, $orderId, $status, $changedByUserId = null, $notes = null) {
    $historyId = uuid_v4_router();
    $stmt = $conn->prepare('INSERT INTO order_status_history (id, order_id, status, changed_by_user_id, notes, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
    if (!$stmt) return;
    $stmt->bind_param('sssss', $historyId, $orderId, $status, $changedByUserId, $notes);
    $stmt->execute();
    $stmt->close();
}

function fetch_order_payload($conn, $orderId) {
    $stmt = $conn->prepare('SELECT o.id, o.status, o.subtotal_cents, o.delivery_fee_cents, o.total_cents, o.currency, o.created_at, o.restaurant_id, o.customer_id, o.delivery_address_id, r.name AS restaurant_name, r.delivery_fee_cents AS restaurant_delivery_fee_cents, CONCAT_WS(", ", ar.line1, ar.line2, ar.city, ar.state, ar.postal_code, ar.country) AS restaurant_address, ar.latitude AS restaurant_latitude, ar.longitude AS restaurant_longitude, c.name AS customer_name, c.phone AS customer_phone, CONCAT_WS(", ", a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS customer_address, a.latitude AS customer_latitude, a.longitude AS customer_longitude, ra.status AS assignment_status, ra.accepted_at, ra.picked_up_at, ra.delivered_at, ru.name AS rider_name, ru.phone AS rider_phone, ra.rider_id, r.preparation_time_minutes AS preparation_time_minutes, (SELECT dp.image_url FROM delivery_proofs dp WHERE dp.order_id = o.id ORDER BY dp.uploaded_at DESC LIMIT 1) AS proof_image_url, (SELECT dp.notes FROM delivery_proofs dp WHERE dp.order_id = o.id ORDER BY dp.uploaded_at DESC LIMIT 1) AS proof_notes, (SELECT dp.latitude FROM delivery_proofs dp WHERE dp.order_id = o.id ORDER BY dp.uploaded_at DESC LIMIT 1) AS proof_latitude, (SELECT dp.longitude FROM delivery_proofs dp WHERE dp.order_id = o.id ORDER BY dp.uploaded_at DESC LIMIT 1) AS proof_longitude, (SELECT dp.uploaded_at FROM delivery_proofs dp WHERE dp.order_id = o.id ORDER BY dp.uploaded_at DESC LIMIT 1) AS proof_uploaded_at FROM orders o LEFT JOIN restaurants r ON r.id = o.restaurant_id LEFT JOIN addresses ar ON ar.id = r.address_id LEFT JOIN users c ON c.id = o.customer_id LEFT JOIN addresses a ON a.id = o.delivery_address_id LEFT JOIN rider_assignments ra ON ra.order_id = o.id LEFT JOIN users ru ON ru.id = ra.rider_id WHERE o.id = ? LIMIT 1');
    if (!$stmt) {
        json_error('Prepare failed', 500, ['details' => $conn->error]);
    }

    $stmt->bind_param('s', $orderId);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        json_error('Execute failed', 500, ['details' => $err]);
    }

    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    if (!$row) {
        return null;
    }

    $itemStmt = $conn->prepare('SELECT oi.id, oi.menu_item_id, COALESCE(NULLIF(NULLIF(NULLIF(TRIM(CAST(oi.name_snapshot AS CHAR)), ""), "0"), "null"), mi.name, "Item") AS item_name, oi.name_snapshot, oi.unit_price_cents, oi.quantity, oi.total_price_cents, mi.price_cents AS menu_price_cents, oi.options, oi.created_at, mii.image_url FROM order_items oi LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id LEFT JOIN (SELECT menu_item_id, MIN(image_url) AS image_url FROM menu_item_images GROUP BY menu_item_id) mii ON mii.menu_item_id = oi.menu_item_id WHERE oi.order_id = ? ORDER BY oi.created_at ASC');
    $items = [];
    if ($itemStmt) {
        $itemStmt->bind_param('s', $orderId);
        if ($itemStmt->execute()) {
            $itemRes = $itemStmt->get_result();
            while ($itemRow = $itemRes->fetch_assoc()) {
                $quantity = (int)($itemRow['quantity'] ?? 0);
                $unitPriceCents = (int)($itemRow['unit_price_cents'] ?? 0);
                if ($unitPriceCents <= 0 && isset($itemRow['menu_price_cents'])) {
                    $unitPriceCents = (int)$itemRow['menu_price_cents'];
                }
                $totalPriceCents = (int)($itemRow['total_price_cents'] ?? 0);
                if ($totalPriceCents <= 0 && $unitPriceCents > 0) {
                    $totalPriceCents = $unitPriceCents * max(1, $quantity);
                }

                $items[] = [
                    'id' => $itemRow['id'],
                    'menu_item_id' => $itemRow['menu_item_id'],
                    'name' => $itemRow['item_name'],
                    'name_snapshot' => $itemRow['name_snapshot'],
                    'unit_price_cents' => $unitPriceCents,
                    'quantity' => $quantity,
                    'total_price_cents' => $totalPriceCents,
                    'options' => $itemRow['options'] ? json_decode($itemRow['options'], true) : null,
                    'image_url' => $itemRow['image_url'],
                    'created_at' => $itemRow['created_at'],
                ];
            }
        }
        $itemStmt->close();
    }

    $computedSubtotalCents = array_reduce($items, function ($carry, $item) {
        return $carry + (int)($item['total_price_cents'] ?? 0);
    }, 0);
    $subtotalCents = (int)($row['subtotal_cents'] ?? 0);
    if ($subtotalCents <= 0 && $computedSubtotalCents > 0) {
        $subtotalCents = $computedSubtotalCents;
    }
    $deliveryFeeCents = (int)($row['delivery_fee_cents'] ?? 0);
    if ($deliveryFeeCents <= 0 && isset($row['restaurant_delivery_fee_cents'])) {
        $deliveryFeeCents = (int)$row['restaurant_delivery_fee_cents'];
    }
    $row['items'] = $items;
    $row['subtotal_cents'] = $subtotalCents;
    $row['delivery_fee_cents'] = $deliveryFeeCents;

    $historyStmt = $conn->prepare('SELECT changed_by_user_id, status FROM order_status_history WHERE order_id = ? AND status IN ("assigned", "picked_up", "delivered") ORDER BY created_at DESC LIMIT 1');
    if ($historyStmt) {
        $historyStmt->bind_param('s', $orderId);
        if ($historyStmt->execute()) {
            $historyRow = $historyStmt->get_result()->fetch_assoc();
            if ($historyRow) {
                $row['assignment_status'] = $row['assignment_status'] ?: $historyRow['status'];
                if (!$row['rider_id'] || !$row['rider_name'] || !$row['rider_phone']) {
                    $riderId = $row['rider_id'] ?: $historyRow['changed_by_user_id'];
                    if ($riderId) {
                        $riderStmt = $conn->prepare('SELECT name, phone FROM users WHERE id = ? LIMIT 1');
                        if ($riderStmt) {
                            $riderStmt->bind_param('s', $riderId);
                            if ($riderStmt->execute()) {
                                $riderRow = $riderStmt->get_result()->fetch_assoc();
                                if ($riderRow) {
                                    $row['rider_id'] = $riderId;
                                    $row['rider_name'] = $row['rider_name'] ?: $riderRow['name'];
                                    $row['rider_phone'] = $row['rider_phone'] ?: $riderRow['phone'];
                                }
                            }
                            $riderStmt->close();
                        }
                    }
                }
            }
        }
        $historyStmt->close();
    }

    return $row;
}

if ($route === '/test') {
    json_success(['message' => 'API is working', 'route' => $route, 'method' => $method]);
}

if (preg_match('#^/riders/([^/]+)/home$#', $route, $m) && $method === 'GET') {
    $userId = $m[1];
    verifyToken();

    $orders = [];
        $stmt = $conn->prepare('SELECT o.id, o.status, o.total_cents, o.delivery_fee_cents, r.id AS restaurant_id, r.name AS restaurant_name, CONCAT_WS(", ", ar.line1, ar.line2, ar.city, ar.state, ar.postal_code, ar.country) AS restaurant_address, ar.latitude AS restaurant_latitude, ar.longitude AS restaurant_longitude, c.id AS customer_id, c.name AS customer_name, CONCAT_WS(", ", a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS customer_address, a.latitude AS customer_latitude, a.longitude AS customer_longitude FROM orders o INNER JOIN restaurants r ON r.id = o.restaurant_id LEFT JOIN addresses ar ON ar.id = r.address_id INNER JOIN users c ON c.id = o.customer_id LEFT JOIN addresses a ON a.id = o.delivery_address_id LEFT JOIN rider_assignments ra ON ra.order_id = o.id WHERE o.status IN ("pending", "confirmed", "preparing", "ready_for_pickup") AND ra.id IS NULL ORDER BY CASE o.status WHEN "ready_for_pickup" THEN 0 WHEN "preparing" THEN 1 WHEN "confirmed" THEN 2 ELSE 3 END, o.created_at ASC LIMIT 25');
    if ($stmt) {
        if ($stmt->execute()) {
            $result = $stmt->get_result();
            while ($row = $result->fetch_assoc()) {
                $orders[] = [
                    'id' => $row['id'],
                    'status' => $row['status'],
                    'earnings' => round(((int)($row['delivery_fee_cents'] ?? 0)) / 100, 2),
                    'pickupDistance' => '2.0 km',
                    'customerDistance' => '3.5 km',
                    'restaurant' => [
                        'id' => $row['restaurant_id'],
                        'name' => $row['restaurant_name'] ?: 'Restaurant',
                        'address' => $row['restaurant_address'] ?: 'Restaurant pickup point',
                        'coords' => coord_from_row($row['restaurant_latitude'] ?? null, $row['restaurant_longitude'] ?? null),
                    ],
                    'customer' => [
                        'id' => $row['customer_id'],
                        'name' => $row['customer_name'] ?: 'Customer',
                        'address' => $row['customer_address'] ?: 'Customer address',
                        'coords' => coord_from_row($row['customer_latitude'] ?? null, $row['customer_longitude'] ?? null),
                    ],
                ];
            }
        }
        $stmt->close();
    }

    $ordersToday = 0;
    $earningsToday = 0;
    $earningsMonth = 0;
    $activityMonth = 0;
    $rating = 0;

    $availableOrdersCount = count($orders);
    $availableEarnings = array_reduce($orders, function ($carry, $order) {
        return $carry + (float)($order['earnings'] ?? 0);
    }, 0.0);

    $ordersTodayStmt = $conn->prepare('SELECT COUNT(DISTINCT ra.order_id) AS orders_today FROM rider_assignments ra WHERE ra.rider_id = ? AND DATE(COALESCE(ra.delivered_at, ra.picked_up_at, ra.accepted_at, ra.assigned_at)) = CURDATE()');
    if ($ordersTodayStmt) {
        $ordersTodayStmt->bind_param('s', $userId);
        if ($ordersTodayStmt->execute()) {
            $ordersTodayRow = $ordersTodayStmt->get_result()->fetch_assoc();
            $ordersToday = (int)($ordersTodayRow['orders_today'] ?? 0);
        }
        $ordersTodayStmt->close();
    }

    $earningsTodayStmt = $conn->prepare('SELECT COALESCE(SUM(o.delivery_fee_cents), 0) AS earnings_today_cents FROM rider_assignments ra INNER JOIN orders o ON o.id = ra.order_id WHERE ra.rider_id = ? AND DATE(ra.delivered_at) = CURDATE()');
    if ($earningsTodayStmt) {
        $earningsTodayStmt->bind_param('s', $userId);
        if ($earningsTodayStmt->execute()) {
            $earningsTodayRow = $earningsTodayStmt->get_result()->fetch_assoc();
            $earningsToday = round(((int)($earningsTodayRow['earnings_today_cents'] ?? 0)) / 100, 2);
        }
        $earningsTodayStmt->close();
    }

    $earningsMonthStmt = $conn->prepare('SELECT COALESCE(SUM(o.delivery_fee_cents), 0) AS earnings_month_cents FROM rider_assignments ra INNER JOIN orders o ON o.id = ra.order_id WHERE ra.rider_id = ? AND ra.delivered_at IS NOT NULL AND DATE(ra.delivered_at) >= (CASE WHEN DAYOFMONTH(CURDATE()) >= 15 THEN STR_TO_DATE(CONCAT(YEAR(CURDATE()), "-", LPAD(MONTH(CURDATE()), 2, "0"), "-15"), "%Y-%m-%d") ELSE STR_TO_DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), "-", LPAD(MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), 2, "0"), "-15"), "%Y-%m-%d") END) AND DATE(ra.delivered_at) < DATE_ADD((CASE WHEN DAYOFMONTH(CURDATE()) >= 15 THEN STR_TO_DATE(CONCAT(YEAR(CURDATE()), "-", LPAD(MONTH(CURDATE()), 2, "0"), "-15"), "%Y-%m-%d") ELSE STR_TO_DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), "-", LPAD(MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), 2, "0"), "-15"), "%Y-%m-%d") END), INTERVAL 1 MONTH)');
    if ($earningsMonthStmt) {
        $earningsMonthStmt->bind_param('s', $userId);
        if ($earningsMonthStmt->execute()) {
            $earningsMonthRow = $earningsMonthStmt->get_result()->fetch_assoc();
            $earningsMonth = round(((int)($earningsMonthRow['earnings_month_cents'] ?? 0)) / 100, 2);
        }
        $earningsMonthStmt->close();
    }

    $activityMonthStmt = $conn->prepare('SELECT COUNT(DISTINCT ra.order_id) AS activity_month_count FROM rider_assignments ra WHERE ra.rider_id = ? AND ra.delivered_at IS NOT NULL AND DATE(ra.delivered_at) >= (CASE WHEN DAYOFMONTH(CURDATE()) >= 15 THEN STR_TO_DATE(CONCAT(YEAR(CURDATE()), "-", LPAD(MONTH(CURDATE()), 2, "0"), "-15"), "%Y-%m-%d") ELSE STR_TO_DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), "-", LPAD(MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), 2, "0"), "-15"), "%Y-%m-%d") END) AND DATE(ra.delivered_at) < DATE_ADD((CASE WHEN DAYOFMONTH(CURDATE()) >= 15 THEN STR_TO_DATE(CONCAT(YEAR(CURDATE()), "-", LPAD(MONTH(CURDATE()), 2, "0"), "-15"), "%Y-%m-%d") ELSE STR_TO_DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), "-", LPAD(MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)), 2, "0"), "-15"), "%Y-%m-%d") END), INTERVAL 1 MONTH)');
    if ($activityMonthStmt) {
        $activityMonthStmt->bind_param('s', $userId);
        if ($activityMonthStmt->execute()) {
            $activityMonthRow = $activityMonthStmt->get_result()->fetch_assoc();
            $activityMonth = (int)($activityMonthRow['activity_month_count'] ?? 0);
        }
        $activityMonthStmt->close();
    }

    $ratingStmt = $conn->prepare('SELECT COALESCE(rating_avg, 0) AS rating_avg FROM rider_profiles WHERE user_id = ? LIMIT 1');
    if ($ratingStmt) {
        $ratingStmt->bind_param('s', $userId);
        if ($ratingStmt->execute()) {
            $ratingRow = $ratingStmt->get_result()->fetch_assoc();
            $rating = round((float)($ratingRow['rating_avg'] ?? 0), 2);
        }
        $ratingStmt->close();
    }

    if ($ordersToday <= 0 && $availableOrdersCount > 0) {
        $ordersToday = $availableOrdersCount;
    }
    if ($earningsToday <= 0 && $availableEarnings > 0) {
        $earningsToday = round($availableEarnings, 2);
    }
    json_success([
        'online' => true,
        'stats' => [
            'ordersToday' => $ordersToday,
            'earningsToday' => $earningsToday,
            'earningsMonth' => $earningsMonth,
            'earningsWeek' => $earningsMonth,
            'activityMonth' => $activityMonth,
            'rating' => $rating,
        ],
        'availableOrders' => $orders,
        'mapRestaurants' => [],
        'userId' => $userId,
    ]);
}

if (preg_match('#^/riders/([^/]+)/profile$#', $route, $m) && $method === 'GET') {
    $userId = $m[1];
    verifyToken();

    $stmt = $conn->prepare('SELECT u.id, u.name, u.email, u.phone, u.created_at, u.profile_image, rp.profile_picture FROM users u LEFT JOIN rider_profiles rp ON rp.user_id = u.id WHERE u.id = ? LIMIT 1');
    if (!$stmt) {
        json_error('Prepare failed', 500, ['details' => $conn->error]);
    }

    $stmt->bind_param('s', $userId);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        json_error('Execute failed', 500, ['details' => $err]);
    }

    $result = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$result) {
        json_error('User not found', 404);
    }

    json_success([
        'id' => $result['id'],
        'name' => $result['name'] ?: 'Rider',
        'email' => $result['email'],
        'phone' => $result['phone'],
        'profilePicture' => $result['profile_image'] ?: ($result['profile_picture'] ?? null),
        'vehicle' => ['type' => 'Bike', 'plate' => 'Not set'],
        'rating' => 0,
        'status' => 'available',
        'totalDeliveries' => 0,
        'joinedDate' => $result['created_at'],
    ]);
}

if (preg_match('#^/riders/([^/]+)/shift$#', $route, $m) && $method === 'PATCH') {
    $userId = $m[1];
    verifyToken();

    $data = json_decode(file_get_contents('php://input'), true) ?: [];
    $onShift = !empty($data['onShift']) ? 1 : 0;

    $stmt = $conn->prepare('UPDATE users SET profile = JSON_SET(COALESCE(profile, JSON_OBJECT()), "$.onShift", ?) WHERE id = ?');
    if (!$stmt) {
        json_error('Prepare failed', 500, ['details' => $conn->error]);
    }

    $stmt->bind_param('is', $onShift, $userId);
    if (!$stmt->execute()) {
        $err = $stmt->error;
        $stmt->close();
        json_error('Execute failed', 500, ['details' => $err]);
    }
    $stmt->close();

    json_success(['onShift' => (bool)$onShift]);
}

if (preg_match('#^/riders/([^/]+)/orders$#', $route, $m) && $method === 'GET') {
    verifyToken();

    $userId = $m[1];
    $active = [];
    $history = [];

    $stmt = $conn->prepare('SELECT o.id, o.status, o.total_cents, o.delivery_fee_cents, r.id AS restaurant_id, r.name AS restaurant_name, CONCAT_WS(", ", ar.line1, ar.line2, ar.city, ar.state, ar.postal_code, ar.country) AS restaurant_address, ar.latitude AS restaurant_latitude, ar.longitude AS restaurant_longitude, c.id AS customer_id, c.name AS customer_name, CONCAT_WS(", ", a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS customer_address, a.latitude AS customer_latitude, a.longitude AS customer_longitude, ra.status AS assignment_status, ra.accepted_at, ra.picked_up_at, ra.delivered_at FROM orders o INNER JOIN rider_assignments ra ON ra.order_id = o.id INNER JOIN restaurants r ON r.id = o.restaurant_id LEFT JOIN addresses ar ON ar.id = r.address_id INNER JOIN users c ON c.id = o.customer_id LEFT JOIN addresses a ON a.id = o.delivery_address_id WHERE ra.rider_id = ? ORDER BY o.updated_at DESC LIMIT 100');
    if ($stmt) {
        $stmt->bind_param('s', $userId);
        if ($stmt->execute()) {
            $res = $stmt->get_result();
            while ($row = $res->fetch_assoc()) {
                $mapped = [
                    'id' => $row['id'],
                    'status' => $row['status'],
                    'earnings' => round(((int)($row['delivery_fee_cents'] ?? 0)) / 100, 2),
                    'total' => round(((int)$row['total_cents']) / 100, 2),
                    'pickupDistance' => '2.0 km',
                    'customerDistance' => '3.5 km',
                    'restaurant' => [
                        'id' => $row['restaurant_id'],
                        'name' => $row['restaurant_name'] ?: 'Restaurant',
                        'address' => $row['restaurant_address'] ?: 'Restaurant pickup point',
                        'coords' => coord_from_row($row['restaurant_latitude'] ?? null, $row['restaurant_longitude'] ?? null),
                    ],
                    'customer' => [
                        'id' => $row['customer_id'],
                        'name' => $row['customer_name'] ?: 'Customer',
                        'address' => $row['customer_address'] ?: 'Customer address',
                        'coords' => coord_from_row($row['customer_latitude'] ?? null, $row['customer_longitude'] ?? null),
                    ],
                    'assignmentStatus' => $row['assignment_status'],
                    'acceptedAt' => $row['accepted_at'],
                    'pickedUpAt' => $row['picked_up_at'],
                    'deliveredAt' => $row['delivered_at'],
                ];

                if (($row['status'] ?? '') === 'delivered') {
                    $history[] = $mapped;
                } else {
                    $active[] = $mapped;
                }
            }
        }
        $stmt->close();
    }

    json_success(['active' => $active, 'history' => $history]);
}

if (preg_match('#^/riders/([^/]+)/earnings$#', $route, $m) && $method === 'GET') {
    verifyToken();
    json_success([
        'today' => 0,
        'week' => 0,
        'month' => 0,
        'availableBalance' => 0,
    ]);
}

if (preg_match('#^/riders/([^/]+)/notifications$#', $route, $m) && $method === 'GET') {
    verifyToken();
    json_success(['notifications' => []]);
}

if (preg_match('#^/orders/([^/]+)$#', $route, $m) && $method === 'GET') {
    verifyToken();
    $orderId = $m[1];

    $order = fetch_order_payload($conn, $orderId);
    if (!$order) {
        json_error('Order not found', 404);
    }

    json_success([
        'id' => $order['id'],
        'status' => $order['status'],
        'earnings' => round(((int)($order['delivery_fee_cents'] ?? 0)) / 100, 2),
        'pickupDistance' => '2.0 km',
        'customerDistance' => '3.5 km',
        'restaurant' => [
            'id' => $order['restaurant_id'],
            'name' => $order['restaurant_name'] ?: 'Restaurant',
            'address' => $order['restaurant_address'] ?: 'Restaurant pickup point',
            'coords' => coord_from_row($order['restaurant_latitude'] ?? null, $order['restaurant_longitude'] ?? null),
        ],
        'customer' => [
            'id' => $order['customer_id'],
            'name' => $order['customer_name'] ?: 'Customer',
            'address' => $order['customer_address'] ?: 'Customer address',
            'coords' => coord_from_row($order['customer_latitude'] ?? null, $order['customer_longitude'] ?? null),
        ],
        'assignmentStatus' => $order['assignment_status'],
        'acceptedAt' => $order['accepted_at'],
        'pickedUpAt' => $order['picked_up_at'],
        'deliveredAt' => $order['delivered_at'],
        'created_at' => $order['created_at'] ?? null,
        'currency' => $order['currency'] ?? 'USD',
        'customer_phone' => $order['customer_phone'] ?? null,
        'proofImageUrl' => $order['proof_image_url'] ?? null,
        'proof' => [
            'imageUrl' => $order['proof_image_url'] ?? null,
            'notes' => $order['proof_notes'] ?? null,
            'latitude' => isset($order['proof_latitude']) ? (float)$order['proof_latitude'] : null,
            'longitude' => isset($order['proof_longitude']) ? (float)$order['proof_longitude'] : null,
            'uploadedAt' => $order['proof_uploaded_at'] ?? null,
        ],
        'items' => $order['items'] ?? [],
        'instructions' => 'Handle with care',
        'subtotal_cents' => (int)($order['subtotal_cents'] ?? 0),
        'delivery_fee_cents' => (int)($order['delivery_fee_cents'] ?? 0),
        'subtotal' => round(((int)($order['subtotal_cents'] ?? 0)) / 100, 2),
        'deliveryFee' => round(((int)($order['delivery_fee_cents'] ?? 0)) / 100, 2),
        'total' => round(((int)$order['total_cents']) / 100, 2),
    ]);
}

if (preg_match('#^/orders/([^/]+)/(accept|pickup|deliver)$#', $route, $m) && $method === 'POST') {
    verifyToken();
    $orderId = $m[1];
    $action = $m[2];
    $body = request_json_body();
    $riderId = trim((string)($body['riderId'] ?? ''));
    $proofPayload = isset($body['proof']) && is_array($body['proof']) ? $body['proof'] : [];
    $proofImageUrl = trim((string)($proofPayload['imageUrl'] ?? $proofPayload['image_url'] ?? $body['proofImageUrl'] ?? $body['proof_image_url'] ?? ''));
    $proofNotes = trim((string)($proofPayload['notes'] ?? $body['proofNotes'] ?? ''));
    if ($proofNotes === '') {
        $proofNotes = null;
    }

    if ($riderId === '') {
        json_error('riderId is required', 400);
    }

    $order = fetch_order_payload($conn, $orderId);
    if (!$order) {
        json_error('Order not found', 404);
    }

    if ($action === 'accept') {
        $acceptAllowedStatuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup'];
        if (!in_array((string)($order['status'] ?? ''), $acceptAllowedStatuses, true)) {
            json_error('Order cannot be accepted in its current status', 409, ['status' => $order['status'] ?? null]);
        }

        $existing = $conn->prepare('SELECT id FROM rider_assignments WHERE order_id = ? LIMIT 1');
        if (!$existing) {
            json_error('Prepare failed', 500, ['details' => $conn->error]);
        }
        $existing->bind_param('s', $orderId);
        $existing->execute();
        $existingRow = $existing->get_result()->fetch_assoc();
        $existing->close();

        if ($existingRow) {
            json_error('This order is already assigned', 409);
        }

        $conn->begin_transaction();
        try {
            $assignId = uuid_v4_router();
            $ins = $conn->prepare('INSERT INTO rider_assignments (id, order_id, rider_id, assigned_at, accepted_at, status) VALUES (?, ?, ?, NOW(), NOW(), "assigned")');
            if (!$ins) {
                throw new Exception($conn->error);
            }
            $ins->bind_param('sss', $assignId, $orderId, $riderId);
            $ins->execute();
            $ins->close();

            $up = $conn->prepare('UPDATE orders SET status = "assigned", updated_at = NOW() WHERE id = ? LIMIT 1');
            if (!$up) {
                throw new Exception($conn->error);
            }
            $up->bind_param('s', $orderId);
            $up->execute();
            $up->close();

            append_order_status_history($conn, $orderId, 'assigned', $riderId, 'Rider accepted order');
            $conn->commit();
            json_success(['ok' => true, 'status' => 'assigned']);
        } catch (Exception $e) {
            $conn->rollback();
            json_error('Unable to accept order', 500, ['details' => $e->getMessage()]);
        }
    }

    if ($action === 'pickup') {
        $pickupAllowedStatuses = ['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'assigned'];
        if (!in_array((string)($order['status'] ?? ''), $pickupAllowedStatuses, true)) {
            json_error('Order cannot be picked up in its current status', 409, ['status' => $order['status'] ?? null]);
        }

        $assignAny = $conn->prepare('SELECT id, rider_id FROM rider_assignments WHERE order_id = ? LIMIT 1');
        if (!$assignAny) {
            json_error('Prepare failed', 500, ['details' => $conn->error]);
        }
        $assignAny->bind_param('s', $orderId);
        $assignAny->execute();
        $assignRow = $assignAny->get_result()->fetch_assoc();
        $assignAny->close();

        if ($assignRow && ($assignRow['rider_id'] ?? '') !== $riderId) {
            json_error('This order is already taken by another rider', 409);
        }

        $conn->begin_transaction();
        try {
            if (!$assignRow) {
                $assignId = uuid_v4_router();
                $ins = $conn->prepare('INSERT INTO rider_assignments (id, order_id, rider_id, assigned_at, accepted_at, picked_up_at, status) VALUES (?, ?, ?, NOW(), NOW(), NOW(), "picked_up")');
                if (!$ins) {
                    throw new Exception($conn->error);
                }
                $ins->bind_param('sss', $assignId, $orderId, $riderId);
                $ins->execute();
                $ins->close();
            }

            $ua = $conn->prepare('UPDATE rider_assignments SET picked_up_at = NOW(), status = "picked_up" WHERE order_id = ? AND rider_id = ? LIMIT 1');
            if (!$ua) {
                throw new Exception($conn->error);
            }
            $ua->bind_param('ss', $orderId, $riderId);
            $ua->execute();
            $ua->close();

            $uo = $conn->prepare('UPDATE orders SET status = "picked_up", updated_at = NOW() WHERE id = ? LIMIT 1');
            if (!$uo) {
                throw new Exception($conn->error);
            }
            $uo->bind_param('s', $orderId);
            $uo->execute();
            $uo->close();

            append_order_status_history($conn, $orderId, 'picked_up', $riderId, 'Rider picked up order');
            $conn->commit();
            json_success(['ok' => true, 'status' => 'picked_up']);
        } catch (Exception $e) {
            $conn->rollback();
            json_error('Unable to mark order as picked up', 500, ['details' => $e->getMessage()]);
        }
    }

    if ($action === 'deliver') {
        if (($order['status'] ?? '') !== 'picked_up') {
            json_error('Order must be picked up before delivery', 409);
        }

        $assign = $conn->prepare('SELECT id FROM rider_assignments WHERE order_id = ? AND rider_id = ? LIMIT 1');
        if (!$assign) {
            json_error('Prepare failed', 500, ['details' => $conn->error]);
        }
        $assign->bind_param('ss', $orderId, $riderId);
        $assign->execute();
        $assignRow = $assign->get_result()->fetch_assoc();
        $assign->close();
        if (!$assignRow) {
            json_error('Only the assigned rider can complete this order', 403);
        }

        $conn->begin_transaction();
        try {
            if ($proofImageUrl !== '') {
                $proofId = uuid_v4_router();
                $proofInsert = $conn->prepare('INSERT INTO delivery_proofs (id, order_id, rider_id, image_url, notes, uploaded_at) VALUES (?, ?, ?, ?, ?, NOW())');
                if (!$proofInsert) {
                    throw new Exception($conn->error);
                }
                $proofInsert->bind_param('sssss', $proofId, $orderId, $riderId, $proofImageUrl, $proofNotes);
                $proofInsert->execute();
                $proofInsert->close();
            }

            $ua = $conn->prepare('UPDATE rider_assignments SET delivered_at = NOW(), status = "delivered" WHERE order_id = ? AND rider_id = ? LIMIT 1');
            if (!$ua) {
                throw new Exception($conn->error);
            }
            $ua->bind_param('ss', $orderId, $riderId);
            $ua->execute();
            $ua->close();

            $uo = $conn->prepare('UPDATE orders SET status = "delivered", updated_at = NOW() WHERE id = ? LIMIT 1');
            if (!$uo) {
                throw new Exception($conn->error);
            }
            $uo->bind_param('s', $orderId);
            $uo->execute();
            $uo->close();

            append_order_status_history($conn, $orderId, 'delivered', $riderId, 'Rider marked delivered');
            $conn->commit();
            json_success(['ok' => true, 'status' => 'delivered']);
        } catch (Exception $e) {
            $conn->rollback();
            json_error('Unable to mark order as delivered', 500, ['details' => $e->getMessage()]);
        }
    }

    json_error('Unsupported action', 400);
}

json_error('Not found', 404, ['route' => $route, 'method' => $method]);
