<?php
// api/helpers/response.php
// Standardized JSON responses for new endpoints (non-destructive).

function successResponse($data = [], $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode(array_merge(['success' => true], $data), JSON_UNESCAPED_UNICODE);
    exit;
}

function errorResponse($message = 'Error', $status = 400, $extra = []) {
    http_response_code($status);
    header('Content-Type: application/json');
    $payload = array_merge(['success' => false, 'error' => $message], $extra);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

?>
