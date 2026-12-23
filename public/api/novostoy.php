<?php
@ini_set('display_errors', '0');

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';

header('Content-Type: application/json; charset=utf-8');

$reqMethod = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
if ($reqMethod !== 'POST') {
    if (function_exists('http_response_code')) {
        http_response_code(405);
    } else {
        header('HTTP/1.1 405 Method Not Allowed');
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Method not allowed')));
    exit;
}

if (!kr_is_allowed_origin()) {
    if (function_exists('http_response_code')) {
        http_response_code(403);
    } else {
        header('HTTP/1.1 403 Forbidden');
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Forbidden origin')));
    exit;
}

$secrets = kr_get_secrets();
$apiKey = kr_get_api_key();
$allowInsecureFallback = kr_allow_insecure_ssl_fallback($secrets);

if ($apiKey === '') {
    if (function_exists('http_response_code')) {
        http_response_code(503);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('API key is not configured')));
    exit;
}

// Per-client rate limit: max 300 proxy calls per 60 seconds (catalog fallback paginates the CRM in many requests)
$cacheDir = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'cache';
if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}
if (is_dir($cacheDir) && is_writable($cacheDir)) {
    $clientIp = kr_get_client_ip();
    $rateFile = $cacheDir . DIRECTORY_SEPARATOR . 'novostoy_rate_' . md5($clientIp) . '.json';
    $now = time();
    $timestamps = array();
    if (is_file($rateFile)) {
        $decodedRate = json_decode((string)@file_get_contents($rateFile), true);
        if (is_array($decodedRate)) {
            foreach ($decodedRate as $ts) {
                if (is_int($ts) && ($now - $ts) < 60) {
                    $timestamps[] = $ts;
                }
            }
        }
    }
    if (count($timestamps) >= 300) {
        if (function_exists('http_response_code')) {
            http_response_code(429);
        } else {
            header('HTTP/1.1 429 Too Many Requests');
        }
        echo json_encode(array('status' => 'false', 'errors' => array('Too many requests')));
        exit;
    }
    $timestamps[] = $now;
    @file_put_contents($rateFile, json_encode($timestamps), LOCK_EX);
}

$rawInput = (string)file_get_contents('php://input');
$payload = json_decode($rawInput, true);
$method = (is_array($payload) && isset($payload['method'])) ? trim((string)$payload['method']) : '';
$data = (is_array($payload) && isset($payload['data']) && is_array($payload['data'])) ? $payload['data'] : array();

if (!in_array($method, array('getObjects', 'getConfig'), true)) {
    if (function_exists('http_response_code')) {
        http_response_code(400);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Unsupported method')));
    exit;
}

if ($method === 'getObjects' && isset($data['limit'])) {
    $limitVal = (int)$data['limit'];
    if ($limitVal < 1) {
        $limitVal = 1;
    } elseif ($limitVal > 100) {
        $limitVal = 100;
    }
    $data['limit'] = $limitVal;
}

$upstreamUrl = 'https://novostoy.com.ua/api/json/' . $method;
$flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
$upstreamBody = json_encode(array('key' => $apiKey, 'data' => $data), $flags);

function kr_sanitize_novostoy_object($obj)
{
    if (!is_array($obj)) {
        return array();
    }

    $allowedKeys = array(
        'id', 'parent_id', 'sell_type', 'price', 'area', 'area_live', 'area_kitchen',
        'rooms', 'stage', 'stages', 'info', 'images', 'building_year', 'state',
        'agent_phones', 'region', 'mregion', 'street', 'date_edit',
        'eoselia', 'erecovery', 'tender', 'deposit', 'is_sold', 'metro'
    );

    $clean = array();
    foreach ($allowedKeys as $key) {
        if (array_key_exists($key, $obj)) {
            $clean[$key] = $obj[$key];
        }
    }

    $parentId = isset($obj['parent_id']) ? (string)$obj['parent_id'] : '';
    if ($parentId !== '6' && isset($obj['building'])) {
        $clean['building'] = $obj['building'];
    }

    return $clean;
}

function kr_proxy_upstream($url, $body, $verifySsl)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_ENCODING => '',
            CURLOPT_HTTPHEADER => array(
                'Content-Type: application/json',
                'Accept: application/json'
            ),
            CURLOPT_TIMEOUT => 20,
            CURLOPT_CONNECTTIMEOUT => 8
        ));
        kr_apply_curl_ssl($ch, $verifySsl);
        $resp = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $errNo = curl_errno($ch);
        curl_close($ch);
        return array('resp' => $resp, 'code' => $code, 'errNo' => $errNo);
    }

    $sslOptions = array(
        'verify_peer' => (bool)$verifySsl,
        'verify_peer_name' => (bool)$verifySsl
    );
    if ($verifySsl) {
        $caPath = kr_find_ca_bundle();
        if ($caPath !== '') {
            $sslOptions['cafile'] = $caPath;
        }
    }
    $ctx = stream_context_create(array(
        'http' => array(
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\nAccept: application/json\r\n",
            'content' => $body,
            'timeout' => 20,
            'ignore_errors' => true
        ),
        'ssl' => $sslOptions
    ));
    $resp = @file_get_contents($url, false, $ctx);
    return array('resp' => $resp, 'code' => is_string($resp) ? 200 : 0, 'errNo' => is_string($resp) ? 0 : 60);
}

$res = kr_proxy_upstream($upstreamUrl, $upstreamBody, true);
if (($res['errNo'] === 60 || $res['errNo'] === 77 || $res['resp'] === false)) {
    if ($allowInsecureFallback) {
        $res = kr_proxy_upstream($upstreamUrl, $upstreamBody, false);
    } else {
        @error_log('[novostoy.php] Upstream TLS verification failed (errNo ' . $res['errNo'] . ')');
    }
}

if ($res['code'] < 200 || $res['code'] >= 300 || !is_string($res['resp'])) {
    if (function_exists('http_response_code')) {
        http_response_code(502);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Upstream API error')));
    exit;
}

if ($method === 'getObjects') {
    $decoded = json_decode($res['resp'], true);
    if (is_array($decoded)) {
        if (isset($decoded['data']) && is_array($decoded['data'])) {
            $decoded['data'] = array_map('kr_sanitize_novostoy_object', $decoded['data']);
        }
        echo json_encode($decoded, $flags);
        exit;
    }
}

echo $res['resp'];
