<?php
// api/auth/address/delete.php
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    header('Content-Type: application/json', true, 500);
    echo json_encode(['error' => 'Server error', 'details' => "$errstr in $errfile:$errline"]);
    exit;
});

require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../utils/auth_middleware.php';

$cfg = include __DIR__ . '/../../config/database.php';
$conn = $cfg->conn;

$payload = require_auth();
$user_id = $payload['sub'];

// Parse request body
$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input)) {
    json_error('Invalid JSON payload', 400);
    exit;
}

$address_id = isset($input['id']) ? trim((string)$input['id']) : '';
if (!$address_id) {
    json_error('Address ID is required', 400);
    exit;
}

// Verify ownership first
$verify = $conn->prepare('SELECT id FROM addresses WHERE id = ? AND user_id = ? LIMIT 1');
if (!$verify) {
    json_error('DB prepare error', 500, ['details' => $conn->error]);
    exit;
}

$verify->bind_param('ss', $address_id, $user_id);
if (!$verify->execute()) {
    json_error('DB execute error', 500, ['details' => $conn->error]);
    $verify->close();
    exit;
}

$exists = $verify->get_result()->fetch_assoc();
$verify->close();

if (!$exists) {
    json_error('Address not found or does not belong to you', 404);
    exit;
}

// Remove references from this user's orders so FK constraint does not block deletion.
if (!$conn->begin_transaction()) {
    json_error('DB transaction error', 500, ['details' => $conn->error]);
    exit;
}

try {
    $detach = $conn->prepare('UPDATE orders SET delivery_address_id = NULL WHERE customer_id = ? AND delivery_address_id = ?');
    if (!$detach) {
        throw new Exception('DB prepare error: ' . $conn->error);
    }

    $detach->bind_param('ss', $user_id, $address_id);
    if (!$detach->execute()) {
        $err = $conn->error;
        $detach->close();
        throw new Exception('DB execute error: ' . $err);
    }
    $detach->close();

    $del = $conn->prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?');
    if (!$del) {
        throw new Exception('DB prepare error: ' . $conn->error);
    }

    $del->bind_param('ss', $address_id, $user_id);
    if (!$del->execute()) {
        $err = $conn->error;
        $del->close();
        throw new Exception('DB execute error: ' . $err);
    }

    $affected = $del->affected_rows;
    $del->close();

    if ($affected === 0) {
        throw new Exception('Address not found or does not belong to you');
    }

    $conn->commit();
} catch (Exception $e) {
    $conn->rollback();
    $message = $e->getMessage();
    if (strpos($message, 'Address not found') !== false) {
        json_error('Address not found or does not belong to you', 404);
        exit;
    }
    json_error('Failed to delete address', 500, ['details' => $message]);
    exit;
}

json_response(['ok' => true, 'message' => 'Address deleted']);

?>
