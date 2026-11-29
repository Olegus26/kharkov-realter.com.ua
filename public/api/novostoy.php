<?php
@ini_set('display_errors', '0');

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

$secretsFile = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'secrets.php';
$secrets = is_file($secretsFile) ? require $secretsFile : array();
$apiKey = '';
if (is_array($secrets) && isset($secrets['novostoy_api_key'])) {
    $apiKey = trim((string)$secrets['novostoy_api_key']);
} elseif (getenv('NOVOSTOY_API_KEY') !== false) {
    $apiKey = trim((string)getenv('NOVOSTOY_API_KEY'));
}

if ($apiKey === '') {
    if (function_exists('http_response_code')) {
        http_response_code(503);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('API key is not configured')));
    exit;
}

$rawInput = (string)file_get_contents('php://input');
$payload = json_decode($rawInput, true);
$method = (is_array($payload) && isset($payload['method'])) ? trim((string)$payload['method']) : '';
$data = (is_array($payload) && isset($payload['data'])) ? $payload['data'] : array();

if (!in_array($method, array('getObjects', 'getConfig'), true)) {
    if (function_exists('http_response_code')) {
        http_response_code(400);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Unsupported method')));
    exit;
}

$upstreamUrl = 'https://novostoy.com.ua/api/json/' . $method;
$flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
$upstreamBody = json_encode(array('key' => $apiKey, 'data' => $data), $flags);

function kr_proxy_upstream($url, $body, $verifySsl)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_ENCODING => '',
            CURLOPT_SSL_VERIFYPEER => (bool)$verifySsl,
            CURLOPT_HTTPHEADER => array(
                'Content-Type: application/json',
                'Accept: application/json'
            ),
            CURLOPT_TIMEOUT => 20,
            CURLOPT_CONNECTTIMEOUT => 8
        ));
        $resp = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $errNo = curl_errno($ch);
        curl_close($ch);
        return array('resp' => $resp, 'code' => $code, 'errNo' => $errNo);
    }

    $ctx = stream_context_create(array(
        'http' => array(
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\nAccept: application/json\r\n",
            'content' => $body,
            'timeout' => 20,
            'ignore_errors' => true
        ),
        'ssl' => array(
            'verify_peer' => (bool)$verifySsl,
            'verify_peer_name' => (bool)$verifySsl
        )
    ));
    $resp = @file_get_contents($url, false, $ctx);
    return array('resp' => $resp, 'code' => is_string($resp) ? 200 : 0, 'errNo' => is_string($resp) ? 0 : 60);
}

$res = kr_proxy_upstream($upstreamUrl, $upstreamBody, true);
if ($res['errNo'] === 60 || $res['errNo'] === 77 || $res['resp'] === false) {
    $res = kr_proxy_upstream($upstreamUrl, $upstreamBody, false);
}

if ($res['code'] < 200 || $res['code'] >= 300 || !is_string($res['resp'])) {
    if (function_exists('http_response_code')) {
        http_response_code(502);
    }
    echo json_encode(array('status' => 'false', 'errors' => array('Upstream API error')));
    exit;
}

echo $res['resp'];
