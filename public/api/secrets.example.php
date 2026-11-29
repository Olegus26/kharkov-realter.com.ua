<?php
if (isset($_SERVER['SCRIPT_FILENAME']) && basename($_SERVER['SCRIPT_FILENAME']) === basename(__FILE__)) {
    if (function_exists('http_response_code')) {
        http_response_code(403);
    } else {
        header('HTTP/1.1 403 Forbidden');
    }
    exit;
}

return array(
    'novostoy_api_key' => 'YOUR_NOVOSTOY_API_KEY',
    'telegram_bot_token' => 'YOUR_TELEGRAM_BOT_TOKEN',
    'telegram_chat_id' => 'YOUR_TELEGRAM_CHAT_ID'
);
