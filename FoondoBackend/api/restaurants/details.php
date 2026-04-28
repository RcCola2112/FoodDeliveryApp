<?php
// api/restaurants/details.php
require_once __DIR__ . '/../utils/response.php';
$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$id = isset($_GET['id']) ? trim($_GET['id']) : null;
if (!$id) json_error('Missing restaurant id', 400);

$sql = "SELECT r.id, r.name, r.description, IFNULL(r.rating_avg, 0) AS rating, r.status,
	r.logo_url,
	r.cover_image_url,
	CONCAT_WS(', ', a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS address
	FROM restaurants r
	LEFT JOIN addresses a ON r.address_id = a.id
	WHERE r.id = ? AND r.status IN ('active', 'approved') LIMIT 1";

$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('s', $id);
$stmt->execute();
$res = $stmt->get_result();
if (!$row = $res->fetch_assoc()) {
	$stmt->close();
	json_error('Restaurant not found', 404);
}
$stmt->close();

json_response([
	'status' => 'success',
	'restaurant' => [
		'id' => $row['id'],
		'name' => $row['name'],
		'description' => $row['description'],
		'rating' => $row['rating'] !== null ? (float)$row['rating'] : 0,
		'logo_url' => $row['logo_url'] ?? null,
		'cover_image_url' => $row['cover_image_url'] ?? null,
		'address' => $row['address'] ?? null,
		'status' => $row['status']
	]
]);

?>
