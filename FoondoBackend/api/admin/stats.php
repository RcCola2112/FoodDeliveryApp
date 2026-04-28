<?php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/auth_middleware.php';
require_admin();
json_response(['ok' => true, 'endpoint' => 'admin/stats', 'stats' => []]);
?>
