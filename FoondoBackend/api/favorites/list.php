<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$userId = $GLOBALS['current_user_id'] ?? null;
if (!$userId) {
	json_error('Unauthorized', 401);
}

$sql = "SELECT f.id, f.restaurant_id, f.created_at,
							 r.name AS restaurant_name,
							 r.description AS restaurant_description,
							 r.logo_url,
							 r.cover_image_url,
							 IFNULL(r.rating_avg, 0) AS rating_avg
				FROM favorites f
				INNER JOIN restaurants r ON r.id = f.restaurant_id
				WHERE f.user_id = ? AND r.status IN ('active','approved')
				ORDER BY f.created_at DESC";

$stmt = $conn->prepare($sql);
if (!$stmt) {
	json_error('DB error', 500, ['details' => $conn->error]);
}
$stmt->bind_param('s', $userId);
$stmt->execute();
$res = $stmt->get_result();

$favorites = [];
while ($row = $res->fetch_assoc()) {
	$favorites[] = [
		'id' => $row['id'],
		'restaurant_id' => $row['restaurant_id'],
		'created_at' => $row['created_at'],
		'restaurant_name' => $row['restaurant_name'],
		'restaurant_description' => $row['restaurant_description'],
		'logo_url' => $row['logo_url'],
		'cover_image_url' => $row['cover_image_url'],
		'rating_avg' => (float)$row['rating_avg'],
	];
}
$stmt->close();

json_response(['ok' => true, 'favorites' => $favorites]);
?>
