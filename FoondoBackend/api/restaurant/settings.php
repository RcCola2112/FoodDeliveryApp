<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;

if (!$ownerId) json_error('Unauthorized', 401);

$rst = $conn->prepare('SELECT r.id, r.name, r.description, r.cuisine_type, r.delivery_fee_cents, r.minimum_order_cents, r.preparation_time_minutes, r.delivery_mode, r.phone, r.logo_url, r.cover_image_url, r.status, a.id AS address_id, a.line1 AS address_line1, a.city AS address_city, a.state AS address_state, a.postal_code AS address_postal_code, a.country AS address_country, a.latitude AS address_latitude, a.longitude AS address_longitude FROM restaurants r LEFT JOIN addresses a ON a.id = r.address_id WHERE r.owner_id = ? LIMIT 1');
if (!$rst) json_error('DB error', 500, ['details' => $conn->error]);
$rst->bind_param('s', $ownerId);
$rst->execute();
$rres = $rst->get_result();
$rrow = $rres ? $rres->fetch_assoc() : null;
$rst->close();

if (!$rrow) json_error('Restaurant not found for current user', 404);

$hours = [];
$hstmt = $conn->prepare('SELECT day_of_week, open_time, close_time, is_closed, break_start, break_end FROM restaurant_hours WHERE restaurant_id = ? ORDER BY day_of_week ASC');
if ($hstmt) {
  $hstmt->bind_param('s', $rrow['id']);
  $hstmt->execute();
  $hres = $hstmt->get_result();
  while ($hres && ($hrow = $hres->fetch_assoc())) {
    $hours[] = [
      'day_of_week' => (int)$hrow['day_of_week'],
      'open_time' => $hrow['open_time'],
      'close_time' => $hrow['close_time'],
      'is_closed' => (int)$hrow['is_closed'],
      'break_start' => $hrow['break_start'],
      'break_end' => $hrow['break_end'],
    ];
  }
  $hstmt->close();
}

json_response(['ok' => true, 'settings' => [
  'id' => $rrow['id'],
  'name' => $rrow['name'],
  'description' => $rrow['description'],
  'cuisine_type' => $rrow['cuisine_type'],
  'status' => $rrow['status'],
  'delivery_fee_cents' => (int)$rrow['delivery_fee_cents'],
  'minimum_order_cents' => (int)$rrow['minimum_order_cents'],
  'preparation_time_minutes' => (int)$rrow['preparation_time_minutes'],
  'delivery_mode' => $rrow['delivery_mode'],
  'phone' => $rrow['phone'],
  'logo_url' => $rrow['logo_url'],
  'cover_image_url' => $rrow['cover_image_url'],
  'address' => [
    'id' => $rrow['address_id'],
    'line1' => $rrow['address_line1'],
    'city' => $rrow['address_city'],
    'state' => $rrow['address_state'],
    'postal_code' => $rrow['address_postal_code'],
    'country' => $rrow['address_country'],
    'latitude' => $rrow['address_latitude'] !== null ? (float)$rrow['address_latitude'] : null,
    'longitude' => $rrow['address_longitude'] !== null ? (float)$rrow['address_longitude'] : null,
  ],
  'hours' => $hours,
]]);

?>
