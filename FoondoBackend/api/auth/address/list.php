<?php
// api/auth/address/list.php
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

$stmt = $conn->prepare('SELECT id, label, line1, line2, house_number, building_name, city, state, postal_code, country, latitude, longitude, recipient_name, contact_number, created_at FROM addresses WHERE user_id = ? ORDER BY created_at DESC');
if (!$stmt) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$stmt->bind_param('s', $user_id);
if (!$stmt->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $stmt->close();
    exit;
}

$res = $stmt->get_result();
$addresses = [];

while ($row = $res->fetch_assoc()) {
    $addresses[] = [
        'id' => $row['id'],
        'label' => $row['label'],
        'line1' => $row['line1'],
        'line2' => $row['line2'],
        'house_number' => $row['house_number'],
        'building_name' => $row['building_name'],
        'city' => $row['city'],
        'state' => $row['state'],
        'postal_code' => $row['postal_code'],
        'country' => $row['country'],
        'latitude' => $row['latitude'] ? floatval($row['latitude']) : null,
        'longitude' => $row['longitude'] ? floatval($row['longitude']) : null,
        'recipient_name' => $row['recipient_name'],
        'contact_number' => $row['contact_number'],
        'created_at' => $row['created_at'],
    ];
}

$stmt->close();

json_response(['ok' => true, 'addresses' => $addresses]);

?>
