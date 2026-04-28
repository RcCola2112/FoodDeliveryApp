<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../helpers/upload.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_auth();

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$name = isset($data['name']) ? trim($data['name']) : null;
$price_cents = isset($data['price_cents']) ? intval($data['price_cents']) : 0;
$description = isset($data['description']) ? trim($data['description']) : null;
$restaurant_id = isset($data['restaurant_id']) ? trim($data['restaurant_id']) : null;

$owner_id = $GLOBALS['current_user_id'] ?? null;
if (!$owner_id) json_error('Unauthorized', 401);

// Resolve or validate restaurant under the authenticated owner.
if (!$restaurant_id) {
	$ridStmt = $conn->prepare('SELECT id FROM restaurants WHERE owner_id = ? LIMIT 1');
	if (!$ridStmt) json_error('DB error', 500, ['details' => $conn->error]);
	$ridStmt->bind_param('s', $owner_id);
	$ridStmt->execute();
	$ridRes = $ridStmt->get_result();
	$ridRow = $ridRes ? $ridRes->fetch_assoc() : null;
	$ridStmt->close();
	$restaurant_id = $ridRow['id'] ?? null;
} else {
	$ridStmt = $conn->prepare('SELECT id FROM restaurants WHERE id = ? AND owner_id = ? LIMIT 1');
	if (!$ridStmt) json_error('DB error', 500, ['details' => $conn->error]);
	$ridStmt->bind_param('ss', $restaurant_id, $owner_id);
	$ridStmt->execute();
	$ridRes = $ridStmt->get_result();
	$ridRow = $ridRes ? $ridRes->fetch_assoc() : null;
	$ridStmt->close();
	if (!$ridRow) json_error('Invalid restaurant for this account', 403);
}

if (!$name || !$restaurant_id) json_error('Missing fields', 400);

// generate id
function uuid_v4_local() {
	$data = random_bytes(16);
	$data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
	$data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
	return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$item_id = uuid_v4_local();

$stmt = $conn->prepare('INSERT INTO menu_items (id, restaurant_id, name, description, price_cents, created_at) VALUES (?, ?, ?, ?, ?, NOW())');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('ssssi', $item_id, $restaurant_id, $name, $description, $price_cents);
if (!$stmt->execute()) {
	$err = $conn->error;
	$stmt->close();
	json_error('Failed to create menu item', 500, ['details' => $err]);
}
$stmt->close();

// handle uploaded images (documents in field 'images' or single file 'image')
if (!empty($_FILES['images'])) {
	$imgs = $_FILES['images'];
	for ($i = 0; $i < count($imgs['name']); $i++) {
		if ($imgs['error'][$i] !== UPLOAD_ERR_OK) continue;
		$file = [
			'name' => $imgs['name'][$i],
			'tmp_name' => $imgs['tmp_name'][$i],
			'size' => $imgs['size'][$i],
			'error' => $imgs['error'][$i]
		];
		try {
			$url = uploadFile($file, 'menu');
			$mid = uuid_v4_local();
			$iStmt = $conn->prepare('INSERT INTO menu_item_images (id, menu_item_id, image_url) VALUES (?, ?, ?)');
			if ($iStmt) {
				$iStmt->bind_param('sss', $mid, $item_id, $url);
				$iStmt->execute();
				$iStmt->close();
			}
		} catch (Exception $e) {
			if (function_exists('log_server_error')) log_server_error('menu image upload failed', ['err' => $e->getMessage()]);
		}
	}
} elseif (!empty($_FILES['image'])) {
	try {
		$url = uploadFile($_FILES['image'], 'menu');
		$mid = uuid_v4_local();
		$iStmt = $conn->prepare('INSERT INTO menu_item_images (id, menu_item_id, image_url) VALUES (?, ?, ?)');
		if ($iStmt) {
			$iStmt->bind_param('sss', $mid, $item_id, $url);
			$iStmt->execute();
			$iStmt->close();
		}
	} catch (Exception $e) {
		// ignore but log
		if (function_exists('log_server_error')) log_server_error('menu image upload failed', ['err' => $e->getMessage()]);
	}
}

json_response(['ok' => true, 'id' => $item_id, 'name' => $name]);

?>
