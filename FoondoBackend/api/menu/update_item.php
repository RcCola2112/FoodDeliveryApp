<?php
register_shutdown_function(function () {
	$err = error_get_last();
	if (!$err) return;
	$fatalTypes = [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR];
	if (!in_array($err['type'], $fatalTypes, true)) return;
	if (!headers_sent()) {
		http_response_code(500);
		header('Content-Type: application/json');
		echo json_encode([
			'error' => 'Fatal server error in update_item.php',
			'details' => $err['message'] . ' in ' . $err['file'] . ':' . $err['line'],
		]);
	}
});

require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../helpers/upload.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_auth();

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$item_id = isset($data['id']) ? trim($data['id']) : null;
$name = isset($data['name']) ? trim($data['name']) : null;
$description = isset($data['description']) ? trim($data['description']) : null;
$price_raw = isset($data['price_cents']) ? (string)$data['price_cents'] : null;

$owner_id = $GLOBALS['current_user_id'] ?? null;
if (!$owner_id) json_error('Unauthorized', 401);

if (!$item_id) json_error('Missing item id', 400);

// Ensure the menu item belongs to the authenticated restaurant owner.
$own = $conn->prepare('SELECT mi.id FROM menu_items mi INNER JOIN restaurants r ON r.id = mi.restaurant_id WHERE mi.id = ? AND r.owner_id = ? LIMIT 1');
if (!$own) json_error('DB error', 500, ['details' => $conn->error]);
$own->bind_param('ss', $item_id, $owner_id);
$own->execute();
$ownRes = $own->get_result();
$owned = $ownRes ? $ownRes->fetch_assoc() : null;
$own->close();
if (!$owned) json_error('Menu item not found', 404);

if ($name !== null || $description !== null || $price_raw !== null) {
	$stmt = $conn->prepare('UPDATE menu_items SET
		name = COALESCE(?, name),
		description = COALESCE(?, description),
		price_cents = COALESCE(CAST(NULLIF(?, "") AS SIGNED), price_cents),
		updated_at = NOW()
		WHERE id = ?');
	if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
	$stmt->bind_param('ssss', $name, $description, $price_raw, $item_id);
	if (!$stmt->execute()) { $err = $conn->error; $stmt->close(); json_error('Failed to update', 500, ['details' => $err]); }
	$stmt->close();
}

// images handling: delete existing and add new ones if provided
if (!empty($_FILES['images']) || !empty($_FILES['image'])) {
	$oldUrls = [];
	$sel = $conn->prepare('SELECT image_url FROM menu_item_images WHERE menu_item_id = ?');
	if ($sel) {
		$sel->bind_param('s', $item_id);
		$sel->execute();
		$sres = $sel->get_result();
		while ($sres && ($row = $sres->fetch_assoc())) {
			if (!empty($row['image_url'])) $oldUrls[] = $row['image_url'];
		}
		$sel->close();
	}

	// remove existing images for this item (admin may want to replace)
	$del = $conn->prepare('DELETE FROM menu_item_images WHERE menu_item_id = ?');
	if ($del) {
		$del->bind_param('s', $item_id);
		$del->execute();
		$del->close();
	}

	// best-effort filesystem cleanup of old image files
	if (function_exists('deleteUploadedFileByUrl')) {
		foreach ($oldUrls as $u) {
			deleteUploadedFileByUrl($u);
		}
	}

	if (!empty($_FILES['images'])) {
		$imgs = $_FILES['images'];
		for ($i = 0; $i < count($imgs['name']); $i++) {
			if ($imgs['error'][$i] !== UPLOAD_ERR_OK) continue;
			$file = [ 'name'=>$imgs['name'][$i], 'tmp_name'=>$imgs['tmp_name'][$i], 'size'=>$imgs['size'][$i], 'error'=>$imgs['error'][$i] ];
			try {
				$url = uploadFile($file, 'menu');
				$mid = uuid_v4_local();
				$iStmt = $conn->prepare('INSERT INTO menu_item_images (id, menu_item_id, image_url) VALUES (?, ?, ?)');
				if ($iStmt) { $iStmt->bind_param('sss', $mid, $item_id, $url); $iStmt->execute(); $iStmt->close(); }
			} catch (Exception $e) { if (function_exists('log_server_error')) log_server_error('menu image upload failed', ['err' => $e->getMessage()]); }
		}
	} elseif (!empty($_FILES['image'])) {
		try {
			$url = uploadFile($_FILES['image'], 'menu');
			$mid = uuid_v4_local();
			$iStmt = $conn->prepare('INSERT INTO menu_item_images (id, menu_item_id, image_url) VALUES (?, ?, ?)');
			if ($iStmt) { $iStmt->bind_param('sss', $mid, $item_id, $url); $iStmt->execute(); $iStmt->close(); }
		} catch (Exception $e) { if (function_exists('log_server_error')) log_server_error('menu image upload failed', ['err' => $e->getMessage()]); }
	}
}

json_response(['ok' => true, 'id' => $item_id]);

function uuid_v4_local() {
	$data = random_bytes(16);
	$data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
	$data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
	return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

?>
