<?php
@ini_set('display_errors', '0');
@ini_set('memory_limit', '256M');
@set_time_limit(90);

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';

function kr_send_json_status($code, $payload)
{
    if (function_exists('http_response_code')) {
        http_response_code($code);
    } else {
        header('HTTP/1.1 ' . (int)$code);
    }
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload);
    exit;
}

try {
    $rawId = isset($_GET['id']) ? trim((string)$_GET['id']) : '';

    if ($rawId !== '') {
        if (!preg_match('/^[1-9][0-9]{0,9}$/', $rawId)) {
            kr_send_json_status(400, array('error' => 'Invalid id'));
        }
        $found = kr_find_object_by_id($rawId);
        if (is_array($found)) {
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: public, max-age=300, stale-while-revalidate=3600');
            $flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
            echo json_encode($found, $flags);
            exit;
        }

        kr_send_json_status(404, array('error' => 'Not found'));
    }

    $dealParam = isset($_GET['deal']) ? (string)$_GET['deal'] : 'sale';
    $deal = in_array($dealParam, array('sale', 'rent', 'all'), true) ? $dealParam : 'sale';
    $isLiteView = isset($_GET['view']) && (string)$_GET['view'] === 'lite';
    $jsonFile = $isLiteView ? kr_get_catalog_lite_file($deal) : kr_get_catalog_file($deal);

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=300, stale-while-revalidate=3600');
    readfile($jsonFile);
} catch (Exception $e) {
    @error_log('[catalog.php] ' . $e->getMessage());
    kr_send_json_status(500, array('error' => 'Internal server error'));
}
