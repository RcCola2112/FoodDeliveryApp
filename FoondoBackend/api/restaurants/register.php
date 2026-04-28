<?php
// restaurants/register.php
require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../helpers/upload.php';

$cfg = include __DIR__ . '/../config/database.php';
$conn = $cfg->conn;

// basic fields - support multipart form with a 'payload' JSON field
$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$payload = null;
if (!empty($data['payload'])) {
	$payload = is_array($data['payload']) ? $data['payload'] : json_decode($data['payload'], true);
}

// debug: write minimal request debug info to temp file (avoid logging raw passwords)
try {
	$dbg = [
		'time' => date('c'),
		'remote' => $_SERVER['REMOTE_ADDR'] ?? null,
		'post_keys' => array_keys($_POST),
		'has_files' => !empty($_FILES),
		'payload_present' => $payload ? true : false,
	];
	if ($payload && isset($payload['account'])) {
		$dbg['payload_account_keys'] = array_keys($payload['account']);
	}
	@file_put_contents(sys_get_temp_dir() . '/signup_debug.log', json_encode($dbg) . PHP_EOL, FILE_APPEND);
} catch (Exception $e) {
	// ignore logging failures
}

$name = null;
$description = null;
$cuisine_type = null;
$delivery_mode = 'platform';
$preparation_time_minutes = null;
$delivery_fee_cents = null;
$minimum_order_cents = null;
$phone = null;
$addressLine1 = null;
$addressCity = null;
$addressState = null;
$addressPostal = null;
$addressLat = null;
$addressLng = null;
if ($payload) {
	$name = isset($payload['restaurant']['name']) ? trim($payload['restaurant']['name']) : null;
	$description = isset($payload['restaurant']['description']) ? trim($payload['restaurant']['description']) : null;
	$cuisine_type = isset($payload['restaurant']['cuisine']) ? trim($payload['restaurant']['cuisine']) : null;
	$delivery_mode = isset($payload['delivery']['delivery_mode']) && trim((string)$payload['delivery']['delivery_mode']) !== ''
		? trim((string)$payload['delivery']['delivery_mode'])
		: 'platform';
	$preparation_time_minutes = isset($payload['delivery']['preparation_time_minutes']) && $payload['delivery']['preparation_time_minutes'] !== ''
		? (int)$payload['delivery']['preparation_time_minutes']
		: null;
	$delivery_fee_cents = isset($payload['delivery']['delivery_fee_cents']) && $payload['delivery']['delivery_fee_cents'] !== ''
		? (int)$payload['delivery']['delivery_fee_cents']
		: null;
	$minimum_order_cents = isset($payload['delivery']['minimum_order_cents']) && $payload['delivery']['minimum_order_cents'] !== ''
		? (int)$payload['delivery']['minimum_order_cents']
		: null;
	$phone = isset($payload['account']['phone']) ? trim((string)$payload['account']['phone']) : null;
	$street = isset($payload['address']['street']) ? trim((string)$payload['address']['street']) : '';
	$barangay = isset($payload['address']['barangay']) ? trim((string)$payload['address']['barangay']) : '';
	$addressLine1 = trim($street . ($barangay !== '' ? ', ' . $barangay : ''));
	$addressCity = isset($payload['address']['city']) ? trim((string)$payload['address']['city']) : null;
	$addressState = isset($payload['address']['province']) ? trim((string)$payload['address']['province']) : null;
	$addressPostal = isset($payload['address']['zip']) ? trim((string)$payload['address']['zip']) : null;
	$addressLat = isset($payload['address']['lat']) && $payload['address']['lat'] !== '' ? (float)$payload['address']['lat'] : null;
	$addressLng = isset($payload['address']['lng']) && $payload['address']['lng'] !== '' ? (float)$payload['address']['lng'] : null;
} else {
	$name = isset($data['name']) ? trim($data['name']) : null;
	$description = isset($data['description']) ? trim($data['description']) : null;
	$cuisine_type = isset($data['cuisine']) ? trim((string)$data['cuisine']) : null;
	$delivery_mode = isset($data['delivery_mode']) && trim((string)$data['delivery_mode']) !== '' ? trim((string)$data['delivery_mode']) : 'platform';
	$preparation_time_minutes = isset($data['preparation_time_minutes']) && $data['preparation_time_minutes'] !== '' ? (int)$data['preparation_time_minutes'] : null;
	$delivery_fee_cents = isset($data['delivery_fee_cents']) && $data['delivery_fee_cents'] !== '' ? (int)$data['delivery_fee_cents'] : null;
	$minimum_order_cents = isset($data['minimum_order_cents']) && $data['minimum_order_cents'] !== '' ? (int)$data['minimum_order_cents'] : null;
	$phone = isset($data['phone']) ? trim((string)$data['phone']) : null;
	$street = isset($data['street']) ? trim((string)$data['street']) : '';
	$barangay = isset($data['barangay']) ? trim((string)$data['barangay']) : '';
	$addressLine1 = trim($street . ($barangay !== '' ? ', ' . $barangay : ''));
	$addressCity = isset($data['city']) ? trim((string)$data['city']) : null;
	$addressState = isset($data['province']) ? trim((string)$data['province']) : null;
	$addressPostal = isset($data['zip']) ? trim((string)$data['zip']) : null;
	$addressLat = isset($data['lat']) && $data['lat'] !== '' ? (float)$data['lat'] : null;
	$addressLng = isset($data['lng']) && $data['lng'] !== '' ? (float)$data['lng'] : null;
}

if (!$name) json_error('Missing restaurant name', 400);

// generate id using existing helper pattern from auth register
function uuid_v4_local() {
	if (function_exists('random_bytes')) {
		$data = random_bytes(16);
	} elseif (function_exists('openssl_random_pseudo_bytes')) {
		$data = openssl_random_pseudo_bytes(16);
	} else {
		// Last-resort fallback for very old environments
		$data = md5(uniqid((string)mt_rand(), true), true);
	}
	$data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
	$data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
	return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

$restaurant_id = uuid_v4_local();

// attempt to upload logo if present
$logoUrl = null;
$coverUrl = null;
if (!empty($_FILES['logo'])) {
	try {
		$logoUrl = uploadFile($_FILES['logo'], 'logo');
	} catch (Exception $e) {
		json_error('Logo upload failed: ' . $e->getMessage(), 400);
	}
}
if (!empty($_FILES['cover'])) {
	try {
		$coverUrl = uploadFile($_FILES['cover'], 'logo');
	} catch (Exception $e) {
		json_error('Cover upload failed: ' . $e->getMessage(), 400);
	}
}

// create owner user if account details provided in payload
$owner_id = null;
if ($payload && !empty($payload['account'])) {
	$account = $payload['account'];
	$ownerName = isset($account['name']) ? trim($account['name']) : (isset($account['ownerName']) ? trim($account['ownerName']) : null);
	$ownerEmail = isset($account['email']) ? trim($account['email']) : null;
	$ownerPassword = $account['password'] ?? null;

	if ($ownerEmail && $ownerPassword) {
		// check duplicate
		$chk = $conn->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
		if ($chk) {
			$chk->bind_param('s', $ownerEmail);
			$chk->execute();
			$chk->store_result();
			if ($chk->num_rows > 0) {
				$chk->close();
				json_error('Email already exists', 409);
			}
			$chk->close();
		}

		// lookup role id - prefer merchant or restaurant_owner
		$role_id = null;
		$rolesToTry = ['merchant', 'restaurant_owner', 'merchant_owner', 'owner'];
		foreach ($rolesToTry as $rnm) {
			$rstmt = $conn->prepare('SELECT id, name FROM roles WHERE name = ? LIMIT 1');
			if ($rstmt) {
				$rstmt->bind_param('s', $rnm);
				$rstmt->execute();
				$res = $rstmt->get_result();
				if ($row = $res->fetch_assoc()) {
					$role_id = $row['id'];
					$rstmt->close();
					break;
				}
				$rstmt->close();
			}
		}

		// fallback to merchant or customer
		if (!$role_id) {
			$default = 'merchant';
			$rstmt = $conn->prepare('SELECT id, name FROM roles WHERE name = ? LIMIT 1');
			if ($rstmt) {
				$rstmt->bind_param('s', $default);
				$rstmt->execute();
				$res = $rstmt->get_result();
				if ($row = $res->fetch_assoc()) {
					$role_id = $row['id'];
				}
				$rstmt->close();
			}
		}

		// create user
		$user_id = uuid_v4_local();
		$hashed = password_hash($ownerPassword, PASSWORD_DEFAULT);
		$ust = $conn->prepare('INSERT INTO users (id, name, email, phone, password_hash, role_id, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())');
		if (!$ust) {
			json_error('DB error creating user', 500, ['details' => $conn->error]);
		}
		$ownerPhone = isset($account['phone']) ? trim((string)$account['phone']) : null;
		$ust->bind_param('ssssss', $user_id, $ownerName, $ownerEmail, $ownerPhone, $hashed, $role_id);
		if (!$ust->execute()) {
			$err = $conn->error;
			$ust->close();
			json_error('Failed to create owner user', 500, ['details' => $err]);
		}
		$ust->close();
		$owner_id = $user_id;
	}
}

// create address row and attach to restaurant when address data is present
$address_id = null;
if ($owner_id && (
	($addressLine1 !== null && $addressLine1 !== '') ||
	($addressCity !== null && $addressCity !== '') ||
	($addressState !== null && $addressState !== '') ||
	($addressPostal !== null && $addressPostal !== '') ||
	($addressLat !== null) ||
	($addressLng !== null)
)) {
	$address_id = uuid_v4_local();
	$aStmt = $conn->prepare('INSERT INTO addresses (id, user_id, line1, city, state, postal_code, latitude, longitude, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())');
	if ($aStmt) {
		$aStmt->bind_param('ssssssdd', $address_id, $owner_id, $addressLine1, $addressCity, $addressState, $addressPostal, $addressLat, $addressLng);
		if (!$aStmt->execute()) {
			$err = $conn->error;
			$aStmt->close();
			json_error('Failed to create address', 500, ['details' => $err]);
		}
		$aStmt->close();
	}
}

// insert restaurant
$stmt = $conn->prepare('INSERT INTO restaurants (id, owner_id, name, description, cuisine_type, delivery_fee_cents, minimum_order_cents, preparation_time_minutes, delivery_mode, phone, address_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())');
if (!$stmt) json_error('DB error', 500, ['details' => $conn->error]);
$stmt->bind_param('sssssiiisss', $restaurant_id, $owner_id, $name, $description, $cuisine_type, $delivery_fee_cents, $minimum_order_cents, $preparation_time_minutes, $delivery_mode, $phone, $address_id);
if (!$stmt->execute()) {
	$err = $conn->error;
	$stmt->close();
	json_error('Failed to create restaurant', 500, ['details' => $err]);
}
$stmt->close();

// insert restaurant operating hours from signup payload
if ($payload && !empty($payload['hours']) && is_array($payload['hours'])) {
	$hours = $payload['hours'];
	$days = isset($hours['days']) && is_array($hours['days']) ? $hours['days'] : [];
	$openTime = isset($hours['opening']) && trim((string)$hours['opening']) !== '' ? trim((string)$hours['opening']) : null;
	$closeTime = isset($hours['closing']) && trim((string)$hours['closing']) !== '' ? trim((string)$hours['closing']) : null;

	// optional breaks array; use the first valid break window if present
	$breakStart = null;
	$breakEnd = null;
	if (!empty($hours['breaks']) && is_array($hours['breaks'])) {
		foreach ($hours['breaks'] as $br) {
			if (!is_array($br)) continue;
			$bs = isset($br['start']) ? trim((string)$br['start']) : '';
			$be = isset($br['end']) ? trim((string)$br['end']) : '';
			if ($bs !== '' && $be !== '') {
				$breakStart = $bs;
				$breakEnd = $be;
				break;
			}
		}
	}

	if (!empty($days) && $openTime && $closeTime) {
		$dayMap = [
			'Mon' => 1,
			'Tue' => 2,
			'Wed' => 3,
			'Thu' => 4,
			'Fri' => 5,
			'Sat' => 6,
			'Sun' => 7,
		];
		$hstmt = $conn->prepare('INSERT INTO restaurant_hours (id, restaurant_id, day_of_week, open_time, close_time, is_closed, break_start, break_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
		if ($hstmt) {
			foreach ($days as $day) {
				$dayNorm = trim((string)$day);
				if (!isset($dayMap[$dayNorm])) continue;
				$dayOfWeek = $dayMap[$dayNorm];
				$hourId = uuid_v4_local();
				$isClosed = 0;
				$hstmt->bind_param('ssississ', $hourId, $restaurant_id, $dayOfWeek, $openTime, $closeTime, $isClosed, $breakStart, $breakEnd);
				$hstmt->execute();
			}
			$hstmt->close();
		}
	}
}

// update logo_url if uploaded
if ($logoUrl) {
	$ust = $conn->prepare('UPDATE restaurants SET logo_url = ? WHERE id = ?');
	if ($ust) {
		$ust->bind_param('ss', $logoUrl, $restaurant_id);
		$ust->execute();
		$ust->close();
	}
}
if ($coverUrl) {
	$cst = $conn->prepare('UPDATE restaurants SET cover_image_url = ? WHERE id = ?');
	if ($cst) {
		$cst->bind_param('ss', $coverUrl, $restaurant_id);
		$cst->execute();
		$cst->close();
	}
}

// handle optional documents (multiple)
if (!empty($_FILES['documents'])) {
	// support multiple files in documents[]
	$docs = $_FILES['documents'];
	for ($i = 0; $i < count($docs['name']); $i++) {
		if ($docs['error'][$i] !== UPLOAD_ERR_OK) continue;
		$file = [
			'name' => $docs['name'][$i],
			'tmp_name' => $docs['tmp_name'][$i],
			'size' => $docs['size'][$i],
			'error' => $docs['error'][$i]
		];
		try {
			$fileUrl = uploadFile($file, 'document');
			$dstmt = $conn->prepare('INSERT INTO restaurant_documents (id, restaurant_id, document_type, file_url, created_at) VALUES (?, ?, ?, ?, NOW())');
			if ($dstmt) {
				$docId = uuid_v4_local();
				$docType = 'business_permit';
				$dstmt->bind_param('ssss', $docId, $restaurant_id, $docType, $fileUrl);
				$dstmt->execute();
				$dstmt->close();
			}
		} catch (Exception $e) {
			// continue but log
			if (function_exists('log_server_error')) log_server_error('document upload failed', ['err' => $e->getMessage()]);
		}
	}
}

// handle explicit document fields from frontend form-data
$docFieldMap = [
	'business_permit' => 'business_permit',
	'government_id' => 'government_id',
	'sanitary_permit' => 'sanitary_permit',
];
foreach ($docFieldMap as $field => $docType) {
	if (empty($_FILES[$field])) continue;
	try {
		$fileUrl = uploadFile($_FILES[$field], 'document');
		$dstmt = $conn->prepare('INSERT INTO restaurant_documents (id, restaurant_id, document_type, file_url, created_at) VALUES (?, ?, ?, ?, NOW())');
		if ($dstmt) {
			$docId = uuid_v4_local();
			$dstmt->bind_param('ssss', $docId, $restaurant_id, $docType, $fileUrl);
			$dstmt->execute();
			$dstmt->close();
		}
	} catch (Exception $e) {
		if (function_exists('log_server_error')) log_server_error('document upload failed', ['field' => $field, 'err' => $e->getMessage()]);
	}
}

json_response(['ok' => true, 'id' => $restaurant_id, 'name' => $name, 'logo_url' => $logoUrl]);

?>
