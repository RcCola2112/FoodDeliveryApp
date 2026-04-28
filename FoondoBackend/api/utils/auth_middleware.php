<?php
// utils/auth_middleware.php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/jwt.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;
$JWT_SECRET = $cfg->jwt_secret;

function get_bearer_token() {
    $hdr = null;
    if (isset($_SERVER['HTTP_AUTHORIZATION'])) $hdr = $_SERVER['HTTP_AUTHORIZATION'];
    elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) $hdr = $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    if (!$hdr) return null;
    if (strpos($hdr, 'Bearer ') === 0) return substr($hdr, 7);
    return null;
}

function require_auth() {
    global $JWT_SECRET;
    $token = get_bearer_token();
    if (!$token) json_error('Missing authentication token', 401);
    $payload = jwt_decode($token, $JWT_SECRET);
    if (!$payload || !isset($payload['sub'])) json_error('Invalid or expired token', 401);
    // attach to global
    $GLOBALS['current_user_id'] = $payload['sub'];
    return $payload;
}

function require_role(array $allowedRoles) {
    $payload = require_auth();
    $role = isset($payload['role']) ? strtolower((string)$payload['role']) : '';
    $normalized = array_map('strtolower', $allowedRoles);
    if (!in_array($role, $normalized, true)) {
        json_error('Forbidden: insufficient permissions', 403);
    }
    return $payload;
}

function require_admin() {
    // default to strict admin role; adjust allowed roles here if needed
    return require_role(['admin']);
}

?>
