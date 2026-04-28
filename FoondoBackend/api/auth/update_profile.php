<?php
// api/auth/update_profile.php
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/upload.php';
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_auth();

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

$user_id = $GLOBALS['current_user_id'] ?? null;
if (!$user_id) json_error('Not authenticated', 401);

// handle profile image
if (empty($_FILES['file'])) {
    json_error('No file uploaded', 400);
}

try {
    $url = uploadFile($_FILES['file'], 'profile');
    $stmt = $conn->prepare('UPDATE users SET profile_image = ? WHERE id = ?');
    if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
    $stmt->bind_param('ss', $url, $user_id);
    if (!$stmt->execute()) {
        $err = $conn->error;
        $stmt->close();
        json_error('Failed to update profile', 500, ['details' => $err]);
    }
    $stmt->close();
    successResponse(['url' => $url]);
} catch (Exception $e) {
    errorResponse($e->getMessage(), 400);
}

?>
