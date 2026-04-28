<?php
require_once __DIR__ . '/cors.php';

api_send_cors_headers();
api_handle_options_request();

// utils/response.php
function json_response($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function log_server_error($message, $extra = []) {
    $logPath = __DIR__ . '/../../storage/server_error.log';
    $entry = date('c') . ' | ' . $message . ' | ' . json_encode($extra, JSON_UNESCAPED_UNICODE) . "\n";
    @file_put_contents($logPath, $entry, FILE_APPEND);
}

function json_error($message, $status = 400, $extra = []) {
    // Log the error server-side for diagnostics (best-effort)
    try {
        log_server_error($message, $extra);
    } catch (Exception $e) {
        // ignore logging failures
    }

    $payload = array_merge(['error' => $message], $extra);
    json_response($payload, $status);
}

?>
