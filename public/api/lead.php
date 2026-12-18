<?php
@ini_set('display_errors', '0');
if (!@date_default_timezone_set('Europe/Kyiv')) {
    @date_default_timezone_set('Europe/Kiev');
}

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';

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

function kr_str_len($val)
{
    $str = (string)$val;
    if (function_exists('mb_strlen')) {
        return mb_strlen($str, 'UTF-8');
    }
    return strlen($str);
}

$reqMethod = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
if ($reqMethod !== 'POST') {
    kr_lead_reply(405, array('ok' => false, 'error' => 'Method not allowed'));
}

// Reject cross-origin form spam when Origin header is present
if (!empty($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url((string)$_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $originHost = is_string($originHost) ? strtolower($originHost) : '';
    $allowedOrigins = array('kharkov-realter.com.ua', 'www.kharkov-realter.com.ua', 'localhost', '127.0.0.1');
    if (!in_array($originHost, $allowedOrigins, true)) {
        kr_lead_reply(403, array('ok' => false, 'error' => 'Forbidden origin'));
    }
}

$secrets = kr_get_secrets();
$allowInsecureFallback = kr_allow_insecure_ssl_fallback($secrets);

$botToken = '';
if (isset($secrets['telegram_bot_token'])) {
    $botToken = trim((string)$secrets['telegram_bot_token']);
} elseif (getenv('TELEGRAM_BOT_TOKEN') !== false) {
    $botToken = trim((string)getenv('TELEGRAM_BOT_TOKEN'));
}

$chatId = '';
if (isset($secrets['telegram_chat_id'])) {
    $chatId = trim((string)$secrets['telegram_chat_id']);
} elseif (getenv('TELEGRAM_CHAT_ID') !== false) {
    $chatId = trim((string)getenv('TELEGRAM_CHAT_ID'));
}

if ($botToken === '' || $chatId === '') {
    kr_lead_reply(503, array('ok' => false, 'error' => 'Сервіс заявок тимчасово недоступний'));
}

// Per-client rate limit: max 5 leads per 60 seconds (proxy-aware client IP)
$cacheDir = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'cache';
if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
}
if (is_dir($cacheDir) && is_writable($cacheDir)) {
    $clientIp = kr_get_client_ip();
    $ipKey = md5($clientIp);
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

// Silent honeypot drop for bots filling hidden fields
if (!empty($payload['website']) || !empty($payload['hp_field'])) {
    kr_lead_reply(200, array('ok' => true));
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

$rawType = isset($payload['type']) ? trim((string)$payload['type']) : 'consult';
$type = array_key_exists($rawType, $topicLabels) ? $rawType : 'consult';
$name = isset($payload['name']) ? trim((string)$payload['name']) : '';
$phone = isset($payload['phone']) ? trim((string)$payload['phone']) : '';
$email = isset($payload['email']) ? trim((string)$payload['email']) : '';
$message = isset($payload['message']) ? trim((string)$payload['message']) : '';
$propertyId = isset($payload['propertyId']) ? trim((string)$payload['propertyId']) : '';
$propertyTitle = isset($payload['propertyTitle']) ? trim((string)$payload['propertyTitle']) : '';

if ($name === '' || kr_str_len($name) > 120) {
    kr_lead_reply(400, array('ok' => false, 'error' => "Будь ласка, перевірте ім'я (до 120 символів)"));
}

function kr_valid_ua_codes()
{
    return array(
        '31', '32', '33', '34', '35', '36', '37', '39',
        '41', '43', '44', '45', '46', '47', '48',
        '50', '51', '52', '53', '54', '55', '56', '57',
        '61', '62', '63', '64', '65', '66', '67', '68', '69',
        '73', '75', '77',
        '89',
        '91', '92', '93', '94', '95', '96', '97', '98', '99'
    );
}

function kr_normalize_ua_phone($raw)
{
    $digits = (string)preg_replace('/\D+/', '', (string)$raw);
    if ($digits === '') {
        return '';
    }
    while (strpos($digits, '380') === 0 && strlen($digits) > 3) {
        $digits = substr($digits, 3);
    }
    if (strpos($digits, '80') === 0 && strlen($digits) >= 10) {
        $digits = substr($digits, 2);
    }
    while (strpos($digits, '0') === 0 && strlen($digits) > 1) {
        $digits = substr($digits, 1);
    }
    if (strpos($digits, '38') === 0 && strlen($digits) >= 11) {
        $digits = substr($digits, 2);
    }
    if (strlen($digits) > 9) {
        if (preg_match('/380(\d{9})$/', $digits, $m)) {
            $digits = $m[1];
        } elseif (preg_match('/0([1-9]\d{8})$/', $digits, $m)) {
            $digits = $m[1];
        }
    }
    if (strlen($digits) !== 9) {
        return '';
    }
    if (!in_array(substr($digits, 0, 2), kr_valid_ua_codes(), true)) {
        return '';
    }
    if (preg_match('/^(\d)\1{8}$/', $digits) || preg_match('/^(\d)\1{6}$/', substr($digits, 2))) {
        return '';
    }
    return '+380' . $digits;
}

function kr_format_tg_phone($e164)
{
    $safe = kr_esc_html($e164);
    return $safe . ' · <a href="https://t.me/' . $safe . '">Чат у Telegram</a>';
}

function kr_find_cached_object_fast($propertyId)
{
    $idParam = preg_replace('/[^0-9A-Za-z_-]/', '', trim((string)$propertyId));
    if ($idParam === '') {
        return null;
    }
    $dir = kr_get_cache_dir();
    $deals = array('sale', 'rent');
    $prefixes = array('catalog_v4_', 'catalog_v3_', 'catalog_v2_');
    foreach ($prefixes as $prefix) {
        foreach ($deals as $dealKey) {
            $file = $dir . DIRECTORY_SEPARATOR . $prefix . $dealKey . '.json';
            $hit = kr_search_json_file_for_id($file, $idParam);
            if (is_array($hit)) {
                return $hit;
            }
        }
    }
    return null;
}

$normalizedPhone = kr_normalize_ua_phone($phone);
if ($phone === '' || kr_str_len($phone) > 32 || $normalizedPhone === '') {
    kr_lead_reply(400, array('ok' => false, 'error' => 'Будь ласка, перевірте номер телефону (потрібен повний український номер +380...)'));
}

if ($email !== '' && (kr_str_len($email) > 160 || filter_var($email, FILTER_VALIDATE_EMAIL) === false)) {
    kr_lead_reply(400, array('ok' => false, 'error' => 'Будь ласка, введіть коректний email'));
}

if ($propertyId !== '' && !preg_match('/^[0-9]{1,12}$/', $propertyId)) {
    kr_lead_reply(400, array('ok' => false, 'error' => "Некоректний ідентифікатор об'єкта"));
}

if (kr_str_len($propertyTitle) > 200) {
    kr_lead_reply(400, array('ok' => false, 'error' => "Назва об'єкта занадто довга (до 200 символів)"));
}

if (kr_str_len($message) > 1500) {
    kr_lead_reply(400, array('ok' => false, 'error' => 'Повідомлення занадто довге (до 1500 символів)'));
}

function kr_esc_html($val)
{
    $flags = ENT_QUOTES;
    if (defined('ENT_SUBSTITUTE')) {
        $flags = $flags | ENT_SUBSTITUTE;
    }
    return htmlspecialchars((string)$val, $flags, 'UTF-8');
}

$agentPhones = array();
if ($propertyId !== '') {
    $cachedObj = kr_find_cached_object_fast($propertyId);
    if (is_array($cachedObj) && !empty($cachedObj['agent_phones']) && is_array($cachedObj['agent_phones'])) {
        foreach ($cachedObj['agent_phones'] as $ap) {
            $normAp = kr_normalize_ua_phone($ap);
            if ($normAp !== '' && !in_array($normAp, $agentPhones, true)) {
                $agentPhones[] = $normAp;
                if (count($agentPhones) >= 3) {
                    break;
                }
            }
        }
    }
    if (count($agentPhones) === 0 && isset($payload['agentPhones']) && is_array($payload['agentPhones'])) {
        foreach ($payload['agentPhones'] as $ap) {
            $normAp = kr_normalize_ua_phone($ap);
            if ($normAp !== '' && !in_array($normAp, $agentPhones, true)) {
                $agentPhones[] = $normAp;
                if (count($agentPhones) >= 3) {
                    break;
                }
            }
        }
    }
}

$topic = $topicLabels[$type];
$lines = array(
    '🏢 <b>Нова заявка з сайту kharkov-realter.com.ua</b>',
    '📌 <b>Тема:</b> ' . $topic,
    "👤 <b>Ім'я:</b> " . kr_esc_html($name),
    '📞 <b>Телефон:</b> ' . kr_format_tg_phone($normalizedPhone)
);

if ($email !== '') {
    $lines[] = '✉️ <b>Email:</b> ' . kr_esc_html($email);
}
if ($propertyId !== '') {
    $objectUrl = 'https://kharkov-realter.com.ua/obekti/' . $propertyId;
    $lines[] = "🔑 <b>ID об'єкта:</b> <a href=\"" . kr_esc_html($objectUrl) . '">#' . kr_esc_html($propertyId) . '</a>';
}
if ($propertyTitle !== '') {
    if ($propertyId !== '') {
        $objectUrl = 'https://kharkov-realter.com.ua/obekti/' . $propertyId;
        $lines[] = "🏠 <b>Об'єкт:</b> <a href=\"" . kr_esc_html($objectUrl) . '">' . kr_esc_html($propertyTitle) . '</a>';
    } else {
        $lines[] = "🏠 <b>Об'єкт:</b> " . kr_esc_html($propertyTitle);
    }
}
if (count($agentPhones) > 0) {
    if (count($agentPhones) === 1) {
        $lines[] = "🧑‍💼 <b>Агент об'єкта:</b> " . kr_format_tg_phone($agentPhones[0]);
    } else {
        $lines[] = "🧑‍💼 <b>Агенти об'єкта:</b>";
        foreach ($agentPhones as $ap) {
            $lines[] = '• ' . kr_format_tg_phone($ap);
        }
    }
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
    'parse_mode' => 'HTML',
    'disable_web_page_preview' => true
), $flags);

function kr_send_tg($url, $body, $verifySsl)
{
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => array('Content-Type: application/json'),
            CURLOPT_TIMEOUT => 15,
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
            'header' => "Content-Type: application/json\r\n",
            'content' => $body,
            'timeout' => 15,
            'ignore_errors' => true
        ),
        'ssl' => $sslOptions
    ));
    $resp = @file_get_contents($url, false, $ctx);
    return array('resp' => $resp, 'code' => is_string($resp) ? 200 : 0, 'errNo' => is_string($resp) ? 0 : 60);
}

$attempt = kr_send_tg($tgUrl, $tgBody, true);
if ($attempt['errNo'] === 60 || $attempt['errNo'] === 77 || $attempt['resp'] === false) {
    if ($allowInsecureFallback) {
        $attempt = kr_send_tg($tgUrl, $tgBody, false);
    } else {
        @error_log('[lead.php] Telegram TLS verification failed (errNo ' . $attempt['errNo'] . ')');
    }
}

$decodedResp = is_string($attempt['resp']) ? json_decode($attempt['resp'], true) : null;
if ($attempt['code'] < 200 || $attempt['code'] >= 300 || !is_array($decodedResp) || empty($decodedResp['ok'])) {
    kr_lead_reply(502, array('ok' => false, 'error' => 'Не вдалося надіслати заявку онлайн'));
}

kr_lead_reply(200, array('ok' => true));
