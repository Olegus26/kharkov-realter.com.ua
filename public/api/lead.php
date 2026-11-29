<?php
@ini_set('display_errors', '0');

header('Content-Type: application/json; charset=utf-8');

function kr_lead_reply($code, $payload)
{
    if (function_exists('http_response_code')) {
        http_response_code($code);
    } else {
        header('HTTP/1.1 ' . (int)$code);
    }
    $flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
    echo json_encode($payload, $flags);
    exit;
}

$reqMethod = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
if ($reqMethod !== 'POST') {
    kr_lead_reply(405, array('ok' => false, 'error' => 'Method not allowed'));
}

$secretsFile = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'secrets.php';
$secrets = is_file($secretsFile) ? require $secretsFile : array();

$botToken = '';
if (is_array($secrets) && isset($secrets['telegram_bot_token'])) {
    $botToken = trim((string)$secrets['telegram_bot_token']);
} elseif (getenv('TELEGRAM_BOT_TOKEN') !== false) {
    $botToken = trim((string)getenv('TELEGRAM_BOT_TOKEN'));
}

$chatId = '';
if (is_array($secrets) && isset($secrets['telegram_chat_id'])) {
    $chatId = trim((string)$secrets['telegram_chat_id']);
} elseif (getenv('TELEGRAM_CHAT_ID') !== false) {
    $chatId = trim((string)getenv('TELEGRAM_CHAT_ID'));
}

if ($botToken === '' || $chatId === '') {
    kr_lead_reply(503, array('ok' => false, 'error' => 'Сервіс заявок тимчасово недоступний'));
}

// Per-IP rate limit: max 5 leads per 60 seconds
$cacheDir = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'cache';
if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}
if (is_dir($cacheDir) && is_writable($cacheDir)) {
    $clientIp = 'unknown';
    if (isset($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $clientIp = (string)$_SERVER['HTTP_X_FORWARDED_FOR'];
    } elseif (isset($_SERVER['REMOTE_ADDR'])) {
        $clientIp = (string)$_SERVER['REMOTE_ADDR'];
    }
    $partsIp = explode(',', $clientIp);
    $ipKey = md5(trim($partsIp[0]));
    $rateFile = $cacheDir . DIRECTORY_SEPARATOR . 'rate_' . $ipKey . '.json';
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
    if (count($timestamps) >= 5) {
        kr_lead_reply(429, array('ok' => false, 'error' => 'Забагато запитів. Спробуйте через хвилину.'));
    }
    $timestamps[] = $now;
    @file_put_contents($rateFile, json_encode($timestamps), LOCK_EX);
}

$rawInput = (string)file_get_contents('php://input');
$payload = json_decode($rawInput, true);
if (!is_array($payload)) {
    kr_lead_reply(400, array('ok' => false, 'error' => 'Некоректні дані форми'));
}

$type = isset($payload['type']) ? trim((string)$payload['type']) : 'consult';
$name = isset($payload['name']) ? trim((string)$payload['name']) : '';
$phone = isset($payload['phone']) ? trim((string)$payload['phone']) : '';
$email = isset($payload['email']) ? trim((string)$payload['email']) : '';
$message = isset($payload['message']) ? trim((string)$payload['message']) : '';
$propertyId = isset($payload['propertyId']) ? trim((string)$payload['propertyId']) : '';
$propertyTitle = isset($payload['propertyTitle']) ? trim((string)$payload['propertyTitle']) : '';

$phoneDigits = preg_replace('/\D+/', '', $phone);
if ($name === '' || $phone === '' || strlen((string)$phoneDigits) < 10) {
    kr_lead_reply(400, array('ok' => false, 'error' => "Будь ласка, перевірте ім'я та номер телефону"));
}

function kr_esc_html($val)
{
    $flags = ENT_QUOTES;
    if (defined('ENT_SUBSTITUTE')) {
        $flags = $flags | ENT_SUBSTITUTE;
    }
    return htmlspecialchars((string)$val, $flags, 'UTF-8');
}

$topicLabels = array(
    'buy' => 'Купівля нерухомості',
    'rent' => 'Оренда житла',
    'sell' => 'Продаж нерухомості',
    'consult' => 'Загальна консультація',
    'viewing' => "Запис на перегляд об'єкта",
    'vacancy' => 'Відгук на вакансію',
    'eoselia_consultation' => 'Консультація по програмі «єОселя»',
    'evidnovlennya_consultation' => 'Консультація по програмі «єВідновлення»'
);

$topic = isset($topicLabels[$type]) ? $topicLabels[$type] : kr_esc_html($type);
$lines = array(
    '🏢 <b>Нова заявка з сайту kharkov-realter.com.ua</b>',
    '📌 <b>Тема:</b> ' . $topic,
    "👤 <b>Ім'я:</b> " . kr_esc_html($name),
    '📞 <b>Телефон:</b> ' . kr_esc_html($phone)
);

if ($email !== '') {
    $lines[] = '✉️ <b>Email:</b> ' . kr_esc_html($email);
}
if ($propertyId !== '') {
    $lines[] = "🔑 <b>ID об'єкта:</b> #" . kr_esc_html($propertyId);
}
if ($propertyTitle !== '') {
    $lines[] = "🏠 <b>Об'єкт:</b> " . kr_esc_html($propertyTitle);
}
if ($message !== '') {
    $lines[] = "💬 <b>Повідомлення:</b>\n" . kr_esc_html($message);
}
$lines[] = '⏰ <i>' . date('d.m.Y H:i:s') . '</i>';

$tgUrl = 'https://api.telegram.org/bot' . $botToken . '/sendMessage';
$flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
$tgBody = json_encode(array(
    'chat_id' => $chatId,
    'text' => implode("\n", $lines),
    'parse_mode' => 'HTML'
), $flags);

function kr_send_tg($url, $body, $verifySsl)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_SSL_VERIFYPEER => (bool)$verifySsl,
            CURLOPT_HTTPHEADER => array('Content-Type: application/json'),
            CURLOPT_TIMEOUT => 15,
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
            'header' => "Content-Type: application/json\r\n",
            'content' => $body,
            'timeout' => 15,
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

$attempt = kr_send_tg($tgUrl, $tgBody, true);
if ($attempt['errNo'] === 60 || $attempt['errNo'] === 77 || $attempt['resp'] === false) {
    $attempt = kr_send_tg($tgUrl, $tgBody, false);
}

$decodedResp = is_string($attempt['resp']) ? json_decode($attempt['resp'], true) : null;
if ($attempt['code'] < 200 || $attempt['code'] >= 300 || !is_array($decodedResp) || empty($decodedResp['ok'])) {
    kr_lead_reply(502, array('ok' => false, 'error' => 'Не вдалося надіслати заявку онлайн'));
}

kr_lead_reply(200, array('ok' => true));
