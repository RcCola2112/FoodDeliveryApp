<?php
// api/restaurants/list_restaurants.php
require_once __DIR__ . '/../utils/response.php';
$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$page = max(1, intval($_GET['page'] ?? 1));
$perPage = min(100, max(5, intval($_GET['per_page'] ?? 20)));
$offset = ($page - 1) * $perPage;

// total count for pagination (customer-visible restaurants)
$countStmt = $conn->prepare("SELECT COUNT(*) AS total FROM restaurants WHERE status IN ('active', 'approved')");
if (!$countStmt) json_error('DB error', 500, ['details' => $conn->error]);
$countStmt->execute();
$countRes = $countStmt->get_result();
$total = 0;
if ($r = $countRes->fetch_assoc()) $total = (int)$r['total'];
$countStmt->close();

// fetch paginated customer-visible restaurants with address
$sql = "SELECT r.id, r.name, r.description, IFNULL(r.rating_avg, 0) AS rating, r.status,
	r.logo_url,
	r.cover_image_url,
	CONCAT_WS(', ', a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS address
	FROM restaurants r
	LEFT JOIN addresses a ON r.address_id = a.id
	WHERE r.status IN ('active', 'approved')
	ORDER BY r.created_at DESC
	LIMIT ? OFFSET ?";

$stmt = $conn->prepare($sql);
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('ii', $perPage, $offset);
$stmt->execute();
$res = $stmt->get_result();
$rows = [];
while ($r = $res->fetch_assoc()) {
	$rows[] = [
		'id' => $r['id'],
		'name' => $r['name'],
		'description' => $r['description'],
		'rating' => $r['rating'] !== null ? (float)$r['rating'] : 0,
		'logo_url' => $r['logo_url'] ?? null,
		'cover_image_url' => $r['cover_image_url'] ?? null,
		'address' => $r['address'] ?? null,
		'status' => $r['status']
	];
}
$stmt->close();

json_response(['status' => 'success', 'restaurants' => $rows, 'page' => $page, 'per_page' => $perPage, 'total' => $total]);

?>
