<?php
// api/auth/address/update.php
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

$address_id = isset($input['id']) ? trim((string)$input['id']) : '';
if (!$address_id) {
    json_error('Address ID is required', 400);
    exit;
}

// Verify the address belongs to this user
$verify_stmt = $conn->prepare('SELECT id FROM addresses WHERE id = ? AND user_id = ? LIMIT 1');
if (!$verify_stmt) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$verify_stmt->bind_param('ss', $address_id, $user_id);
if (!$verify_stmt->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $verify_stmt->close();
    exit;
}

$verify_res = $verify_stmt->get_result();
if (!$verify_res->fetch_assoc()) {
    $verify_stmt->close();
    json_error('Address not found or does not belong to you', 404);
    exit;
}
$verify_stmt->close();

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

// Update in database
$stmt = $conn->prepare('UPDATE addresses SET label = ?, line1 = ?, line2 = ?, house_number = ?, building_name = ?, city = ?, state = ?, postal_code = ?, country = ?, latitude = ?, longitude = ?, recipient_name = ?, contact_number = ? WHERE id = ? AND user_id = ?');
if (!$stmt) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$stmt->bind_param('ssssssssssddsss', $label, $line1, $line2, $houseNumber, $buildingName, $city, $province, $postal_code, $country, $latitude, $longitude, $recipient_name, $contact_number, $address_id, $user_id);
if (!$stmt->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $stmt->close();
    exit;
}

$stmt->close();

// Return the updated address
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
