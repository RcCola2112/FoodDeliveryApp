<?php
// config/database.php
// Returns a mysqli connection and config array

header('Content-Type: application/json');

$dbHost = 'localhost';
$dbUser = 'u549992181_FD_Admin';
$dbPass = 'BalmariSince_2017';
$dbName = 'u549992181_FD_DB_01';

$jwtSecret = getenv('JWT_SECRET') ?: 'change-me-please-set-env';

$conn = new mysqli($dbHost, $dbUser, $dbPass, $dbName);
if ($conn->connect_errno) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed", "details" => $conn->connect_error]);
    exit;
}

// set charset
$conn->set_charset('utf8mb4');

return (object)[
    'conn' => $conn,
    'jwt_secret' => $jwtSecret,
];

?>
