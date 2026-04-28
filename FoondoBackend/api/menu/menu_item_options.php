<?php
require_once __DIR__ . '/../utils/response.php';
$item = $_GET['menu_item_id'] ?? null;
json_response(['ok' => true, 'endpoint' => 'menu/menu_item_options', 'menu_item_id' => $item, 'note' => 'stub']);
?>
