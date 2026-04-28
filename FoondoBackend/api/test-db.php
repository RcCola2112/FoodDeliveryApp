<?php
// Lightweight DB connectivity test for debug — returns JSON, no auth.

// Note: this script intentionally mirrors how other API files include config/database.php
// Place this file on the server and request it via HTTP to verify PHP can connect to MySQL.

require_once __DIR__ . '/config/database.php';

$db = get_defined_vars(); // avoid unused warnings

// The included file returns an object with ->conn and ->jwt_secret when required directly,
// but in some setups it may echo JSON and exit. We'll attempt to call it as a function if available,
// otherwise we try to reuse the $conn variable if present.

// Try to obtain connection from returned value (if include returned it)
if (is_object($db)) {
    // nothing
}

// Attempt a connection object from the included file's return
try {
    $maybe = include __DIR__ . '/config/database.php';
    if (is_object($maybe) && isset($maybe->conn)) {
        $conn = $maybe->conn;
    }
} catch (Throwable $e) {
    // ignore
}

if (!isset($conn) || !$conn) {
    // Try to create a direct connection fallback using same credentials (best-effort)
    // Read the file to extract credentials as a last resort.
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Could not obtain $conn. Please verify config/database.php is loadable.']);
    exit;
}

$res = $conn->query('SELECT COUNT(*) as c FROM roles');
if ($res) {
    $row = $res->fetch_assoc();
    echo json_encode(['ok' => true, 'roles_count' => intval($row['c'])]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Query failed', 'details' => $conn->error]);
}

?>
