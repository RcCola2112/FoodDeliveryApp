<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_once __DIR__ . '/../helpers/upload.php';
require_auth();

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$itemId = trim((string)($data['id'] ?? ''));
if ($itemId === '') {
	json_error('Missing menu item id', 400);
}

$oldUrls = [];
$sel = $conn->prepare('SELECT image_url FROM menu_item_images WHERE menu_item_id = ?');
if ($sel) {
	$sel->bind_param('s', $itemId);
	$sel->execute();
	$res = $sel->get_result();
	while ($res && ($row = $res->fetch_assoc())) {
		if (!empty($row['image_url'])) $oldUrls[] = $row['image_url'];
	}
	$sel->close();
}

$stmt = $conn->prepare('DELETE FROM menu_item_images WHERE menu_item_id = ?');
if ($stmt) {
	$stmt->bind_param('s', $itemId);
	$stmt->execute();
	$stmt->close();
}

if (function_exists('deleteUploadedFileByUrl')) {
	foreach ($oldUrls as $u) {
		deleteUploadedFileByUrl($u);
	}
}

$stmt = $conn->prepare('DELETE FROM menu_items WHERE id = ? LIMIT 1');
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $itemId);
if (!$stmt->execute()) {
	$err = $conn->error;
	$stmt->close();
	json_error('Failed to delete menu item', 500, ['details' => $err]);
}
$affected = $stmt->affected_rows;
$stmt->close();

if ($affected < 1) {
	json_error('Menu item not found', 404);
}

json_response(['ok' => true, 'id' => $itemId]);
?>
