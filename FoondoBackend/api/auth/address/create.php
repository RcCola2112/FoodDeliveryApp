<?php
// api/auth/address/create.php
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    header('Content-Type: application/json', true, 500);
    echo json_encode(['error' => 'Server error', 'details' => "$errstr in $errfile:$errline"]);
    exit;
});

require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$user_id = $payload['sub'];

// Parse request body
$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input)) {
    json_error('Invalid JSON payload', 400);
    exit;
}

// Validate required fields
$label = isset($input['label']) ? trim((string)$input['label']) : '';
if (!$label) {
    json_error('Address label is required', 400);
    exit;
}

// Build line1 from houseNumber, buildingName, street
$houseNumber = isset($input['houseNumber']) ? trim((string)$input['houseNumber']) : '';
$buildingName = isset($input['buildingName']) ? trim((string)$input['buildingName']) : '';
$street = isset($input['street']) ? trim((string)$input['street']) : '';

$line1_parts = array_filter([$houseNumber, $buildingName, $street]);
$line1 = implode(' ', $line1_parts) ?: null;

// Build line2 from barangay
$barangay = isset($input['barangay']) ? trim((string)$input['barangay']) : '';
$line2 = $barangay ?: null;

$city = isset($input['city']) ? trim((string)$input['city']) : null;
$province = isset($input['province']) ? trim((string)$input['province']) : null;
$postal_code = isset($input['postalCode']) ? trim((string)$input['postalCode']) : null;
$country = isset($input['country']) ? trim((string)$input['country']) : 'Philippines';
$latitude = isset($input['latitude']) && $input['latitude'] !== null ? floatval($input['latitude']) : null;
$longitude = isset($input['longitude']) && $input['longitude'] !== null ? floatval($input['longitude']) : null;
$recipient_name = isset($input['recipientName']) ? trim((string)$input['recipientName']) : null;
$contact_number = isset($input['contactNumber']) ? trim((string)$input['contactNumber']) : null;

if (!$line1 && !$line2 && !$city && !$province && !$postal_code) {
    json_error('Please provide a complete address (street/barangay/city/province).', 400);
    exit;
}

// Generate UUID for new address
$address_id = sprintf(
  '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
  mt_rand(0, 0xffff), mt_rand(0, 0xffff),
  mt_rand(0, 0xffff),
  mt_rand(0, 0x0fff) | 0x4000,
  mt_rand(0, 0x3fff) | 0x8000,
  mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
);

// Insert into database
$stmt = $conn->prepare('INSERT INTO addresses (id, user_id, label, line1, line2, house_number, building_name, city, state, postal_code, country, latitude, longitude, recipient_name, contact_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
if (!$stmt) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$stmt->bind_param('sssssssssssddss', $address_id, $user_id, $label, $line1, $line2, $houseNumber, $buildingName, $city, $province, $postal_code, $country, $latitude, $longitude, $recipient_name, $contact_number);
if (!$stmt->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $stmt->close();
    exit;
}
$stmt->close();

// Return the created address
json_response(['ok' => true, 'address' => [
    'id' => $address_id,
    'label' => $label,
    'line1' => $line1,
    'line2' => $line2,
    'house_number' => $houseNumber,
    'building_name' => $buildingName,
    'city' => $city,
    'state' => $province,
    'postal_code' => $postal_code,
    'country' => $country,
    'latitude' => $latitude,
    'longitude' => $longitude,
    'recipient_name' => $recipient_name,
    'contact_number' => $contact_number,
]]);

?>
