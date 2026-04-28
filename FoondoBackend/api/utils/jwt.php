<?php
// utils/jwt.php - minimal JWT encode/verify without external libs

function base64url_encode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode($data) {
    $remainder = strlen($data) % 4;
    if ($remainder) $data .= str_repeat('=', 4 - $remainder);
    return base64_decode(strtr($data, '-_', '+/'));
}

function jwt_encode($payload, $secret, $algo = 'HS256') {
    $header = ['typ' => 'JWT', 'alg' => $algo];
    $segments = [];
    $segments[] = base64url_encode(json_encode($header));
    $segments[] = base64url_encode(json_encode($payload));
    $signing_input = implode('.', $segments);
    $sig = hash_hmac('sha256', $signing_input, $secret, true);
    $segments[] = base64url_encode($sig);
    return implode('.', $segments);
}

function jwt_decode($jwt, $secret) {
    $parts = explode('.', $jwt);
    if (count($parts) !== 3) return null;
    list($bh, $bp, $bs) = $parts;
    $header = json_decode(base64url_decode($bh), true);
    $payload = json_decode(base64url_decode($bp), true);
    $sig = base64url_decode($bs);
    $valid = hash_hmac('sha256', "$bh.$bp", $secret, true);
    if (!hash_equals($valid, $sig)) return null;
    return $payload;
}

?>
