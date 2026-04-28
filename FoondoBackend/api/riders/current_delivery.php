<?php
require_once __DIR__ . '/../../utils/response.php';
require_once __DIR__ . '/../../utils/auth_middleware.php';
require_auth();
json_response(['ok' => true, 'endpoint' => 'riders/current_delivery', 'note' => 'stub']);
?>
