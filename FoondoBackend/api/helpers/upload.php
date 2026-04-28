<?php
// api/helpers/upload.php
// uploadFile($file, $type): handles file validation, storage and returns public URL (or throws Exception)

function uploadFile($file, $type = 'menu') {
    // mapping types to subfolders
    $map = [
        'logo' => 'logos',
        'menu' => 'menus',
        'document' => 'documents',
        'profile' => 'profiles',
        'proof' => 'proofs',
    ];

    if (!isset($map[$type])) {
        throw new Exception('Invalid upload type');
    }

    if (!isset($file) || !is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        throw new Exception('No file uploaded or upload error');
    }

    $maxSize = 2 * 1024 * 1024; // 2MB
    if ($file['size'] > $maxSize) {
        throw new Exception('File too large (max 2MB)');
    }

    // validate extension and mime
    $origName = $file['name'];
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    $allowedExt = ['jpg','jpeg','png'];
    if (!in_array($ext, $allowedExt)) {
        throw new Exception('Invalid file type (only jpg/jpeg/png allowed)');
    }

    // MIME type check (with safe fallback when fileinfo extension is unavailable)
    $mime = null;
    if (function_exists('finfo_open') && function_exists('finfo_file')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $mime = finfo_file($finfo, $file['tmp_name']);
            finfo_close($finfo);
        }
    } elseif (function_exists('mime_content_type')) {
        $mime = @mime_content_type($file['tmp_name']);
    }

    // If MIME cannot be determined, rely on extension allow-list only.
    $allowedMimes = ['image/jpeg', 'image/png'];
    if ($mime !== null && !in_array($mime, $allowedMimes)) {
        throw new Exception('Invalid MIME type');
    }

    // sanitize original name for logging (not used in storage name)
    $safeOrig = preg_replace('/[^a-zA-Z0-9_\-\.]/', '_', $origName);

    // prepare directories
    $sub = $map[$type];
    $baseDir = realpath(__DIR__ . '/../../');
    if ($baseDir === false) {
        $baseDir = dirname(__DIR__, 2);
    }
    $uploadDir = $baseDir . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $sub;
    if (!is_dir($uploadDir)) {
        if (!mkdir($uploadDir, 0755, true)) {
            throw new Exception('Failed to create upload directory');
        }
    }

    // create .htaccess to prevent script execution
    $ht = $uploadDir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!file_exists($ht)) {
        @file_put_contents($ht, "Options -Indexes\n<FilesMatch \"\\.(php|phtml|phar)\$\">\n  Deny from all\n</FilesMatch>\n");
    }

    $newName = uniqid('', true) . '_' . time() . '.' . $ext;
    $dest = $uploadDir . DIRECTORY_SEPARATOR . $newName;

    if (!move_uploaded_file($file['tmp_name'], $dest)) {
        throw new Exception('Failed to move uploaded file');
    }

    // compute public URL. Prefer using DOCUMENT_ROOT mapping if available
    $publicPath = null;
    if (!empty($_SERVER['DOCUMENT_ROOT'])) {
        $realUploads = realpath(__DIR__ . '/../../uploads');
        $docRoot = realpath($_SERVER['DOCUMENT_ROOT']);
        if ($realUploads !== false && $docRoot !== false && strpos($realUploads, $docRoot) === 0) {
            $rel = str_replace('\\', '/', substr($realUploads, strlen($docRoot)));
            $rel = rtrim($rel, '/') . '/' . $sub . '/' . $newName;
            $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
            $host = $_SERVER['HTTP_HOST'] ?? '';
            $publicPath = $scheme . '://' . $host . $rel;
        }
    }

    // fallback: return path starting with /uploads/... so callers can prefix if needed
    if (!$publicPath) {
        $publicPath = '/uploads/' . $sub . '/' . $newName;
    }

    return $publicPath;
}

// deleteUploadedFileByUrl($url): best-effort removal of a previously uploaded file from /uploads/*
function deleteUploadedFileByUrl($url) {
    if (!is_string($url) || trim($url) === '') {
        return false;
    }

    $value = trim($url);

    // Normalize to path. Handles absolute URLs and relative /uploads/... values.
    $path = parse_url($value, PHP_URL_PATH);
    if (!$path) {
        $path = $value;
    }

    $path = str_replace('\\', '/', $path);
    if (strpos($path, '/uploads/') === false) {
        return false;
    }

    $relative = substr($path, strpos($path, '/uploads/') + 1); // "uploads/..."
    if ($relative === false || $relative === '') {
        return false;
    }

    $baseDir = realpath(__DIR__ . '/../../');
    if ($baseDir === false) {
        $baseDir = dirname(__DIR__, 2);
    }

    $target = $baseDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);
    $realTarget = realpath($target);

    // Only allow deletion inside project uploads directory.
    $uploadsRoot = realpath($baseDir . DIRECTORY_SEPARATOR . 'uploads');
    if ($uploadsRoot === false || $realTarget === false || strpos($realTarget, $uploadsRoot) !== 0) {
        return false;
    }

    if (!is_file($realTarget)) {
        return false;
    }

    return @unlink($realTarget);
}

?>
