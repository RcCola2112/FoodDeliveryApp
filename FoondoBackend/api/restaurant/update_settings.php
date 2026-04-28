<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_once __DIR__ . '/../helpers/upload.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;
if (!$ownerId) json_error('Unauthorized', 401);

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;

$rst = $conn->prepare('SELECT id, address_id FROM restaurants WHERE owner_id = ? LIMIT 1');
if (!$rst) json_error('DB error', 500, ['details' => $conn->error]);
$rst->bind_param('s', $ownerId);
$rst->execute();
$rres = $rst->get_result();
$row = $rres ? $rres->fetch_assoc() : null;
$rst->close();
if (!$row) json_error('Restaurant not found for current user', 404);
$restaurantId = $row['id'];
$addressId = $row['address_id'] ?? null;

$name = isset($data['name']) ? trim((string)$data['name']) : null;
$description = isset($data['description']) ? trim((string)$data['description']) : null;
$phone = isset($data['phone']) ? trim((string)$data['phone']) : null;
$cuisineType = isset($data['cuisine_type']) ? trim((string)$data['cuisine_type']) : null;
$addressLine1 = isset($data['address_line1']) ? trim((string)$data['address_line1']) : null;
$addressCity = isset($data['address_city']) ? trim((string)$data['address_city']) : null;
$addressState = isset($data['address_state']) ? trim((string)$data['address_state']) : null;
$addressPostalCode = isset($data['address_postal_code']) ? trim((string)$data['address_postal_code']) : null;
$addressCountry = isset($data['address_country']) ? trim((string)$data['address_country']) : null;
$addressLatitude = isset($data['address_latitude']) ? trim((string)$data['address_latitude']) : null;
$addressLongitude = isset($data['address_longitude']) ? trim((string)$data['address_longitude']) : null;

if ($name !== null && $name === '') {
    json_error('Restaurant name is required', 400);
}

$logoUrl = null;
$coverUrl = null;
if (!empty($_FILES['logo'])) {
    try {
        $logoUrl = uploadFile($_FILES['logo'], 'logo');
    } catch (Exception $e) {
        json_error('Logo upload failed: ' . $e->getMessage(), 400);
    }
}
if (!empty($_FILES['cover'])) {
    try {
        $coverUrl = uploadFile($_FILES['cover'], 'logo');
    } catch (Exception $e) {
        json_error('Cover upload failed: ' . $e->getMessage(), 400);
    }
}

function uuid_v4_local_update_settings() {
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

$hasAddressPayload = ($addressLine1 !== null || $addressCity !== null || $addressState !== null || $addressPostalCode !== null || $addressCountry !== null || $addressLatitude !== null || $addressLongitude !== null);
if ($hasAddressPayload) {
    if ($addressId) {
        $au = $conn->prepare('UPDATE addresses SET
            line1 = COALESCE(NULLIF(?, ""), line1),
            city = COALESCE(NULLIF(?, ""), city),
            state = COALESCE(NULLIF(?, ""), state),
            postal_code = COALESCE(NULLIF(?, ""), postal_code),
            country = COALESCE(NULLIF(?, ""), country),
            latitude = COALESCE(CAST(NULLIF(?, "") AS DECIMAL(10,7)), latitude),
            longitude = COALESCE(CAST(NULLIF(?, "") AS DECIMAL(10,7)), longitude)
            WHERE id = ?');
        if (!$au) json_error('DB error', 500, ['details' => $conn->error]);
        $au->bind_param('ssssssss', $addressLine1, $addressCity, $addressState, $addressPostalCode, $addressCountry, $addressLatitude, $addressLongitude, $addressId);
        if (!$au->execute()) {
            $err = $conn->error;
            $au->close();
            json_error('Failed to update address', 500, ['details' => $err]);
        }
        $au->close();
    } else {
        $newAddressId = uuid_v4_local_update_settings();
        $ai = $conn->prepare('INSERT INTO addresses (id, user_id, line1, city, state, postal_code, country, latitude, longitude, created_at) VALUES (?, ?, NULLIF(?, ""), NULLIF(?, ""), NULLIF(?, ""), NULLIF(?, ""), NULLIF(?, ""), CAST(NULLIF(?, "") AS DECIMAL(10,7)), CAST(NULLIF(?, "") AS DECIMAL(10,7)), NOW())');
        if (!$ai) json_error('DB error', 500, ['details' => $conn->error]);
        $ai->bind_param('sssssssss', $newAddressId, $ownerId, $addressLine1, $addressCity, $addressState, $addressPostalCode, $addressCountry, $addressLatitude, $addressLongitude);
        if (!$ai->execute()) {
            $err = $conn->error;
            $ai->close();
            json_error('Failed to create address', 500, ['details' => $err]);
        }
        $ai->close();

        $ru = $conn->prepare('UPDATE restaurants SET address_id = ? WHERE id = ?');
        if (!$ru) json_error('DB error', 500, ['details' => $conn->error]);
        $ru->bind_param('ss', $newAddressId, $restaurantId);
        if (!$ru->execute()) {
            $err = $conn->error;
            $ru->close();
            json_error('Failed to link address', 500, ['details' => $err]);
        }
        $ru->close();
        $addressId = $newAddressId;
    }
}

$stmt = $conn->prepare('UPDATE restaurants SET
    name = COALESCE(?, name),
    description = COALESCE(?, description),
    phone = COALESCE(?, phone),
    cuisine_type = COALESCE(?, cuisine_type),
    logo_url = COALESCE(?, logo_url),
    cover_image_url = COALESCE(?, cover_image_url),
    updated_at = NOW()
    WHERE id = ?');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);

$stmt->bind_param('sssssss', $name, $description, $phone, $cuisineType, $logoUrl, $coverUrl, $restaurantId);
if (!$stmt->execute()) {
    $err = $conn->error;
    $stmt->close();
    json_error('Failed to update restaurant profile', 500, ['details' => $err]);
}
$stmt->close();

$out = $conn->prepare('SELECT r.id, r.name, r.description, r.cuisine_type, r.phone, r.logo_url, r.cover_image_url, a.id AS address_id, a.line1 AS address_line1, a.city AS address_city, a.state AS address_state, a.postal_code AS address_postal_code, a.country AS address_country, a.latitude AS address_latitude, a.longitude AS address_longitude FROM restaurants r LEFT JOIN addresses a ON a.id = r.address_id WHERE r.id = ? LIMIT 1');
if (!$out) json_error('DB error', 500, ['details' => $conn->error]);
$out->bind_param('s', $restaurantId);
$out->execute();
$ores = $out->get_result();
$settings = $ores ? $ores->fetch_assoc() : null;
$out->close();

if ($settings) {
    $settings['address'] = [
        'id' => $settings['address_id'] ?? null,
        'line1' => $settings['address_line1'] ?? null,
        'city' => $settings['address_city'] ?? null,
        'state' => $settings['address_state'] ?? null,
        'postal_code' => $settings['address_postal_code'] ?? null,
        'country' => $settings['address_country'] ?? null,
        'latitude' => isset($settings['address_latitude']) ? (float)$settings['address_latitude'] : null,
        'longitude' => isset($settings['address_longitude']) ? (float)$settings['address_longitude'] : null,
    ];
}

json_response(['ok' => true, 'settings' => $settings]);

?>