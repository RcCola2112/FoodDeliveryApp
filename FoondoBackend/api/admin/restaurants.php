<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

require_admin();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
  $input = json_decode(file_get_contents('php://input'), true) ?: [];
  $restaurantId = trim((string)($input['restaurant_id'] ?? $input['id'] ?? ''));
  $requestedAction = strtolower(trim((string)($input['action'] ?? '')));
  $requestedStatus = strtolower(trim((string)($input['status'] ?? '')));

  if ($restaurantId === '') {
    json_error('restaurant_id is required', 400);
  }

  // Accept either action-based or direct status updates.
  $nextStatus = '';
  if ($requestedAction === 'approve') $nextStatus = 'approved';
  if ($requestedAction === 'suspend') $nextStatus = 'suspended';
  if ($requestedAction === 'reject') $nextStatus = 'rejected';
  if ($requestedStatus !== '') $nextStatus = $requestedStatus;

  $allowed = ['pending', 'under_review', 'approved', 'rejected', 'suspended'];
  if (!in_array($nextStatus, $allowed, true)) {
    json_error('Invalid status value', 400, ['allowed' => $allowed]);
  }

  $adminUserId = $GLOBALS['current_user_id'] ?? null;
  $approvedAt = null;
  $approvedBy = null;
  if ($nextStatus === 'approved') {
    $approvedAt = date('Y-m-d H:i:s');
    $approvedBy = $adminUserId;
  }

  $stmt = $conn->prepare('UPDATE restaurants SET status = ?, approved_at = ?, approved_by = ?, updated_at = NOW() WHERE id = ? LIMIT 1');
  if (!$stmt) {
    json_error('Failed to prepare update query', 500, ['details' => $conn->error]);
  }
  $stmt->bind_param('ssss', $nextStatus, $approvedAt, $approvedBy, $restaurantId);
  if (!$stmt->execute()) {
    $err = $conn->error;
    $stmt->close();
    json_error('Failed to update restaurant status', 500, ['details' => $err]);
  }
  $affected = $stmt->affected_rows;
  $stmt->close();

  if ($affected < 1) {
    json_error('Restaurant not found or unchanged', 404);
  }

  json_response([
    'ok' => true,
    'restaurant_id' => $restaurantId,
    'status' => $nextStatus,
  ]);
}

$restaurantId = trim((string)($_GET['id'] ?? ''));
if ($restaurantId !== '') {
  $sqlDetail = "
  SELECT
    r.id,
    r.owner_id,
    r.name,
    r.description,
    r.cuisine_type,
    r.delivery_fee_cents,
    r.minimum_order_cents,
    r.preparation_time_minutes,
    r.delivery_mode,
    r.phone,
    r.rating_avg,
    r.status,
    r.logo_url,
    r.cover_image_url,
    r.rejection_reason,
    r.approved_at,
    r.approved_by,
    r.is_menu_ready,
    r.commission_rate,
    r.vat_enabled,
    r.tax_rate,
    r.created_at,
    r.updated_at,
    owner.name AS owner_name,
    owner.email AS owner_email,
    owner.phone AS owner_phone,
    approver.name AS approved_by_name,
    CONCAT_WS(', ', a.line1, a.line2, a.city, a.state, a.postal_code, a.country) AS full_address,
    (SELECT COUNT(*) FROM orders o WHERE o.restaurant_id = r.id) AS total_orders,
    (SELECT COALESCE(SUM(o.total_cents), 0) FROM orders o WHERE o.restaurant_id = r.id) AS total_revenue_cents,
    (SELECT COUNT(*) FROM restaurant_documents d WHERE d.restaurant_id = r.id) AS total_documents,
    (SELECT COUNT(*) FROM restaurant_documents d WHERE d.restaurant_id = r.id AND d.status = 'approved') AS approved_documents,
    (SELECT COUNT(*) FROM restaurant_documents d WHERE d.restaurant_id = r.id AND d.status = 'pending') AS pending_documents,
    (SELECT COUNT(*) FROM restaurant_documents d WHERE d.restaurant_id = r.id AND d.status = 'rejected') AS rejected_documents
  FROM restaurants r
  LEFT JOIN users owner ON owner.id = r.owner_id
  LEFT JOIN users approver ON approver.id = r.approved_by
  LEFT JOIN addresses a ON a.id = r.address_id
  WHERE r.id = ?
  LIMIT 1
  ";

  $stmt = $conn->prepare($sqlDetail);
  if (!$stmt) {
    json_error('Failed to prepare restaurant detail query', 500, ['details' => $conn->error]);
  }
  $stmt->bind_param('s', $restaurantId);
  $stmt->execute();
  $res = $stmt->get_result();
  $row = $res ? $res->fetch_assoc() : null;
  $stmt->close();

  if (!$row) {
    json_error('Restaurant not found', 404);
  }

  $documents = [];
  $docSql = '
    SELECT d.id, d.document_type, d.file_url, d.status, d.reviewed_at, reviewer.name AS reviewed_by_name
    FROM restaurant_documents d
    LEFT JOIN users reviewer ON reviewer.id = d.reviewed_by
    WHERE d.restaurant_id = ?
    ORDER BY d.created_at DESC
  ';
  $docStmt = $conn->prepare($docSql);
  if ($docStmt) {
    $docStmt->bind_param('s', $restaurantId);
    $docStmt->execute();
    $docRes = $docStmt->get_result();
    while ($docRes && ($docRow = $docRes->fetch_assoc())) {
      $documents[] = [
        'id' => $docRow['id'],
        'document_type' => $docRow['document_type'] ?: '',
        'file_url' => $docRow['file_url'] ?: '',
        'status' => $docRow['status'] ?: 'pending',
        'reviewed_at' => $docRow['reviewed_at'],
        'reviewed_by_name' => $docRow['reviewed_by_name'] ?: '',
      ];
    }
    $docStmt->close();
  }

  json_response([
    'ok' => true,
    'restaurant' => [
      'id' => $row['id'],
      'owner_id' => $row['owner_id'],
      'owner_name' => $row['owner_name'] ?: 'N/A',
      'owner_email' => $row['owner_email'] ?: '',
      'owner_phone' => $row['owner_phone'] ?: '',
      'name' => $row['name'] ?: 'Restaurant',
      'description' => $row['description'] ?: '',
      'cuisine_type' => $row['cuisine_type'] ?: '',
      'delivery_mode' => $row['delivery_mode'] ?: 'platform',
      'phone' => $row['phone'] ?: '',
      'address' => $row['full_address'] ?: '',
      'rating_avg' => (float)($row['rating_avg'] ?? 0),
      'status' => $row['status'] ?: 'pending',
      'logo_url' => $row['logo_url'] ?: '',
      'cover_image_url' => $row['cover_image_url'] ?: '',
      'rejection_reason' => $row['rejection_reason'] ?: '',
      'approved_at' => $row['approved_at'],
      'approved_by' => $row['approved_by'],
      'approved_by_name' => $row['approved_by_name'] ?: '',
      'is_menu_ready' => (int)($row['is_menu_ready'] ?? 0),
      'commission_rate' => $row['commission_rate'] !== null ? (float)$row['commission_rate'] : null,
      'vat_enabled' => (int)($row['vat_enabled'] ?? 0),
      'tax_rate' => $row['tax_rate'] !== null ? (float)$row['tax_rate'] : 0,
      'minimum_order_cents' => (int)($row['minimum_order_cents'] ?? 0),
      'delivery_fee_cents' => (int)($row['delivery_fee_cents'] ?? 0),
      'preparation_time_minutes' => (int)($row['preparation_time_minutes'] ?? 0),
      'total_orders' => (int)($row['total_orders'] ?? 0),
      'total_revenue_cents' => (int)($row['total_revenue_cents'] ?? 0),
      'total_documents' => (int)($row['total_documents'] ?? 0),
      'approved_documents' => (int)($row['approved_documents'] ?? 0),
      'pending_documents' => (int)($row['pending_documents'] ?? 0),
      'rejected_documents' => (int)($row['rejected_documents'] ?? 0),
      'documents' => $documents,
      'created_at' => $row['created_at'],
      'updated_at' => $row['updated_at'],
    ],
  ]);
}

$sql = "
SELECT
  r.id,
  r.name,
  r.status,
  r.description,
  IFNULL(r.rating_avg, 0) AS rating_avg,
  r.created_at,
  COALESCE(u.name, '') AS owner_name,
  COALESCE(u.phone, '') AS owner_phone,
  COALESCE(COUNT(o.id), 0) AS total_orders
FROM restaurants r
LEFT JOIN users u ON u.id = r.owner_id
LEFT JOIN orders o ON o.restaurant_id = r.id
GROUP BY r.id, r.name, r.status, r.description, r.rating_avg, r.created_at, u.name, u.phone
ORDER BY r.created_at DESC
";

$res = $conn->query($sql);
if (!$res) {
  json_error('Failed to fetch restaurants', 500, ['details' => $conn->error]);
}

$rows = [];
while ($row = $res->fetch_assoc()) {
  $rows[] = [
    'id' => $row['id'],
    'name' => $row['name'] ?: 'Restaurant',
    'owner' => $row['owner_name'] ?: 'N/A',
    'phone' => $row['owner_phone'] ?: '',
    'cuisine' => 'Restaurant',
    'rating' => (float)$row['rating_avg'],
    'total_orders' => (int)$row['total_orders'],
    'status' => $row['status'] ?: 'pending',
    'created_at' => $row['created_at'],
    'joined_date' => $row['created_at'],
  ];
}

json_response([
  'ok' => true,
  'restaurants' => $rows,
]);

?>
