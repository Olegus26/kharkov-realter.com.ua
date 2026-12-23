<?php
@ini_set('display_errors', '0');

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';

function kr_views_reply($code, $payload)
{
    if (function_exists('http_response_code')) {
        http_response_code($code);
    } else {
        header('HTTP/1.1 ' . (int)$code);
    }
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload);
    exit;
}

$method = isset($_SERVER['REQUEST_METHOD']) ? strtoupper((string)$_SERVER['REQUEST_METHOD']) : 'GET';

if ($method === 'OPTIONS') {
    kr_views_reply(200, array('ok' => true));
}

if ($method === 'GET') {
    $rawId = isset($_GET['id']) ? trim((string)$_GET['id']) : '';
    if (!preg_match('/^[1-9][0-9]{0,9}$/', $rawId)) {
        kr_views_reply(400, array('error' => 'Invalid id'));
    }
    kr_views_reply(200, array(
        'id' => $rawId,
        'views' => kr_get_object_views($rawId)
    ));
}

if ($method === 'POST') {
    if (!kr_is_allowed_origin()) {
        kr_views_reply(403, array('error' => 'Forbidden origin'));
    }
    $rawBody = @file_get_contents('php://input');
    $decoded = is_string($rawBody) ? json_decode($rawBody, true) : null;
    $rawId = '';
    if (is_array($decoded) && isset($decoded['id'])) {
        $rawId = trim((string)$decoded['id']);
    } elseif (isset($_POST['id'])) {
        $rawId = trim((string)$_POST['id']);
    } elseif (isset($_GET['id'])) {
        $rawId = trim((string)$_GET['id']);
    }

    if (!preg_match('/^[1-9][0-9]{0,9}$/', $rawId)) {
        kr_views_reply(400, array('error' => 'Invalid id'));
    }

    $updated = kr_increment_object_view($rawId);
    kr_views_reply(200, array(
        'id' => $rawId,
        'views' => $updated
    ));
}

kr_views_reply(405, array('error' => 'Method not allowed'));
