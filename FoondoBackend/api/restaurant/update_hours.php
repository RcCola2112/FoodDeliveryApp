<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_auth();
$ownerId = $GLOBALS['current_user_id'] ?? null;
if (!$ownerId) json_error('Unauthorized', 401);

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$days = isset($data['days']) && is_array($data['days']) ? $data['days'] : [];
$openTime = isset($data['open_time']) ? trim((string)$data['open_time']) : '';
$closeTime = isset($data['close_time']) ? trim((string)$data['close_time']) : '';
$breakStart = isset($data['break_start']) ? trim((string)$data['break_start']) : null;
$breakEnd = isset($data['break_end']) ? trim((string)$data['break_end']) : null;

if (empty($days)) json_error('Select at least one operating day', 400);
if ($openTime === '' || $closeTime === '') json_error('Open and close time are required', 400);

$rst = $conn->prepare('SELECT id FROM restaurants WHERE owner_id = ? LIMIT 1');
if (!$rst) json_error('DB error', 500, ['details' => $conn->error]);
$rst->bind_param('s', $ownerId);
$rst->execute();
$rres = $rst->get_result();
$row = $rres ? $rres->fetch_assoc() : null;
$rst->close();
if (!$row) json_error('Restaurant not found for current user', 404);
$restaurantId = $row['id'];

$dayMap = [
    'Mon' => 1,
    'Tue' => 2,
    'Wed' => 3,
    'Thu' => 4,
    'Fri' => 5,
    'Sat' => 6,
    'Sun' => 7,
];

$normalizedDays = [];
foreach ($days as $d) {
    $key = trim((string)$d);
    if (isset($dayMap[$key])) {
        $normalizedDays[] = $dayMap[$key];
    }
}

if (empty($normalizedDays)) json_error('Invalid operating days', 400);

function uuid_v4_hours() {
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$conn->begin_transaction();
try {
    $del = $conn->prepare('DELETE FROM restaurant_hours WHERE restaurant_id = ?');
    if (!$del) throw new Exception($conn->error);
    $del->bind_param('s', $restaurantId);
    if (!$del->execute()) {
        $err = $conn->error;
        $del->close();
        throw new Exception($err);
    }
    $del->close();

    $ins = $conn->prepare('INSERT INTO restaurant_hours (id, restaurant_id, day_of_week, open_time, close_time, is_closed, break_start, break_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    if (!$ins) throw new Exception($conn->error);

    foreach ($normalizedDays as $dayNum) {
        $id = uuid_v4_hours();
        $isClosed = 0;
        $bs = $breakStart !== '' ? $breakStart : null;
        $be = $breakEnd !== '' ? $breakEnd : null;
        $ins->bind_param('ssississ', $id, $restaurantId, $dayNum, $openTime, $closeTime, $isClosed, $bs, $be);
        if (!$ins->execute()) {
            $err = $conn->error;
            $ins->close();
            throw new Exception($err);
        }
    }
    $ins->close();

    $conn->commit();
} catch (Exception $e) {
    $conn->rollback();
    json_error('Failed to update operating hours', 500, ['details' => $e->getMessage()]);
}

json_response(['ok' => true]);

?>