<?php header('Content-Type: application/json');
echo json_encode([
    'server_time' => date('Y-m-d H:i:s'),
    'current_path' => __DIR__,
    'api_root_accessible' => true,
    'files_in_auth' => @scandir(__DIR__ . '/auth') ?: 'ERROR',
    'register_ph_exists' => file_exists(__DIR__ . '/auth/register.php'),
    'login_php_exists' => file_exists(__DIR__ . '/auth/login.php'),
    'config_exists' => file_exists(__DIR__ . '/config/database.php'),
], JSON_PRETTY_PRINT);
?>