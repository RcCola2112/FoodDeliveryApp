<?php
require_once __DIR__ . '/utils/cors.php';

api_send_cors_headers();
api_handle_options_request();

// Main API Router - handles all requests via query parameters
header('Content-Type: application/json; charset=utf-8');

// Get the request path and method
$method = $_SERVER['REQUEST_METHOD'];

// Try to get route from:
// 1. Query parameter: ?route=/auth/register
// 2. Request URI path: /Foondo/api/auth/register
$route = $_GET['route'] ?? '';

if (!$route) {
    // Parse from URI
    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $route = preg_replace('#^/[^/]+/[^/]+#', '', $path); // Remove /Foondo/api
    $route = preg_replace('#^/api#', '', $route); // Remove /api if exists
}

$route = '/' . ltrim($route, '/');

// Log for debugging
error_log("Route: $route, Method: $method");

// Handle root/health
if ($route === '/' || $route === '' || $route === '/health') {
    http_response_code(200);
    echo json_encode(['ok' => true, 'message' => 'FoodDelivery API is online']);
    exit;
}

// Route auth endpoints
if (strpos($route, '/auth/') === 0) {
    $action = str_replace('/auth/', '', $route);
    
    if ($action === 'register' && $method === 'POST') {
        require __DIR__ . '/auth/register.php';
        exit;
    }
    if ($action === 'login' && $method === 'POST') {
        require __DIR__ . '/auth/login.php';
        exit;
    }
    if ($action === 'logout' && $method === 'POST') {
        require __DIR__ . '/auth/logout.php';
        exit;
    }
    if ($action === 'verify' && $method === 'POST') {
        require __DIR__ . '/auth/verify.php';
        exit;
    }
    if ($action === 'me' && $method === 'GET') {
        require __DIR__ . '/auth/me.php';
        exit;
    }
}

// Route riders endpoints
if (strpos($route, '/riders/') === 0) {
    require __DIR__ . '/router.php';
    exit;
}

// Route other endpoints
require __DIR__ . '/router.php';
exit;
?>
