<?php
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/upload.php';

try {
    if (empty($_FILES['file'])) {
        errorResponse('No file uploaded', 400);
    }
    $url = uploadFile($_FILES['file'], 'document');
    successResponse(['url' => $url], 201);
} catch (Exception $e) {
    errorResponse($e->getMessage(), 400);
}

?>
