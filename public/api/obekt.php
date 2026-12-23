<?php
@ini_set('display_errors', '0');
@ini_set('memory_limit', '256M');
@set_time_limit(60);

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';

function kr_esc_html($str)
{
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}

function kr_get_request_origin()
{
    $host = isset($_SERVER['HTTP_HOST']) ? strtolower(trim((string)$_SERVER['HTTP_HOST'])) : '';
    $allowedExact = array('kharkov-realter.com.ua', 'www.kharkov-realter.com.ua');
    if (in_array($host, $allowedExact, true)) {
        return 'https://kharkov-realter.com.ua';
    }
    if (preg_match('/^(localhost|127\.0\.0\.1)(:[0-9]{1,5})?$/', $host)) {
        return 'http://' . $host;
    }
    return 'https://kharkov-realter.com.ua';
}

function kr_normalize_image_url($url, $origin)
{
    $u = trim((string)$url);
    if ($u === '') {
        return '';
    }
    if (strpos($u, '//') === 0) {
        return 'https:' . $u;
    }
    if (strpos($u, '/') === 0) {
        return $origin . $u;
    }
    if (strpos($u, 'http://novostoy.com.ua/') === 0) {
        return 'https://novostoy.com.ua/' . substr($u, strlen('http://novostoy.com.ua/'));
    }
    return $u;
}

function kr_clean_plain_text($rawHtml, $maxChars)
{
    $text = (string)$rawHtml;
    if ($text === '') {
        return '';
    }
    $text = preg_replace('/<(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/i', ' ', $text);
    $text = strip_tags($text);
    $text = html_entity_decode($text, ENT_QUOTES, 'UTF-8');
    $text = preg_replace('/\s+/u', ' ', $text);
    if (!is_string($text)) {
        $text = '';
    }
    $text = trim($text);
    if ($text === '') {
        return '';
    }

    if (function_exists('mb_strlen') && function_exists('mb_substr')) {
        if (mb_strlen($text, 'UTF-8') > $maxChars) {
            return rtrim(mb_substr($text, 0, $maxChars - 1, 'UTF-8')) . '…';
        }
        return $text;
    }

    $byteLimit = $maxChars * 2;
    if (strlen($text) > $byteLimit) {
        return rtrim(substr($text, 0, $byteLimit)) . '...';
    }
    return $text;
}

function kr_build_obekt_title($item)
{
    $type = isset($item['type']) ? (string)$item['type'] : 'apartment';
    $rooms = !empty($item['rooms']) ? (int)$item['rooms'] : 0;
    $deal = isset($item['deal']) ? (string)$item['deal'] : 'sale';
    $price = isset($item['price']) ? (float)$item['price'] : 0.0;
    $region = isset($item['region']) ? trim((string)$item['region']) : '';
    $street = isset($item['street']) ? trim((string)$item['street']) : '';

    if ($type === 'apartment') {
        $label = ($rooms > 0) ? ($rooms . '-кімнатна квартира') : 'Квартира';
    } elseif ($type === 'house') {
        $label = ($rooms > 0) ? ($rooms . '-кімнатний будинок') : 'Будинок';
    } elseif ($type === 'commercial') {
        $label = 'Комерційне приміщення';
    } else {
        $label = "Об'єкт нерухомості";
    }

    $loc = ($region !== '') ? $region : $street;
    $core = ($loc !== '') ? ($label . ', ' . $loc) : $label;

    if ($price > 0) {
        $formattedPrice = number_format($price, 0, '.', ' ') . (($deal === 'rent') ? ' грн' : '$');
        return $core . ' - ціна ' . $formattedPrice;
    }

    return $core;
}

function kr_build_obekt_og_description($item)
{
    $parts = array();
    if (!empty($item['id'])) {
        $parts[] = 'Код #' . $item['id'];
    }
    if (!empty($item['area'])) {
        $parts[] = $item['area'] . ' м²';
    }
    if (!empty($item['floor'])) {
        $floorText = (string)$item['floor'];
        if (!empty($item['floors_total'])) {
            $floorText .= '/' . $item['floors_total'];
        }
        $parts[] = $floorText . ' пов.';
    }
    $addr = '';
    if (!empty($item['street'])) {
        $addr = (string)$item['street'];
        $isHouseItem = isset($item['type']) && (string)$item['type'] === 'house';
        if (!$isHouseItem && !empty($item['building'])) {
            $addr .= ', ' . $item['building'];
        }
    } elseif (!empty($item['region'])) {
        $addr = (string)$item['region'];
    }
    if ($addr !== '') {
        $parts[] = $addr;
    }

    $summary = implode(' • ', $parts);
    if ($summary === '') {
        return 'Перевірений об\'єкт нерухомості у Харкові — Харків Ріелтер.';
    }
    return kr_clean_plain_text($summary, 200);
}

function kr_build_obekt_seo_description($item)
{
    $parts = array();
    if (!empty($item['id'])) {
        $parts[] = 'Код: ' . $item['id'];
    }
    if (!empty($item['area'])) {
        $parts[] = 'Площа: ' . $item['area'] . ' м²';
    }
    if (!empty($item['floor'])) {
        $floorText = (string)$item['floor'];
        if (!empty($item['floors_total'])) {
            $floorText .= '/' . $item['floors_total'];
        }
        $parts[] = 'Поверх: ' . $floorText;
    }
    if (!empty($item['street'])) {
        $addr = (string)$item['street'];
        $isHouseItem = isset($item['type']) && (string)$item['type'] === 'house';
        if (!$isHouseItem && !empty($item['building'])) {
            $addr .= ', ' . $item['building'];
        }
        $parts[] = $addr;
    }

    $prefix = count($parts) > 0 ? (implode(' • ', $parts) . '. ') : '';
    $bodyText = isset($item['description']) ? kr_clean_plain_text($item['description'], 180) : '';
    $combined = trim($prefix . $bodyText);

    if ($combined === '') {
        return 'Агентство нерухомості Харків Ріелтер — перевірені об\'єкти нерухомості в Харкові.';
    }

    return kr_clean_plain_text($combined, 230);
}

$indexFile = dirname(dirname(__FILE__)) . DIRECTORY_SEPARATOR . 'index.html';
$html = is_file($indexFile) ? @file_get_contents($indexFile) : false;

if (!is_string($html) || $html === '') {
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="uk"><head><meta charset="UTF-8"><title>Харків Ріелтер</title></head><body><div id="root"></div></body></html>';
    exit;
}

$idParam = isset($_GET['id']) ? trim((string)$_GET['id']) : '';
$item = (preg_match('/^[1-9][0-9]{0,9}$/', $idParam)) ? kr_find_object_by_id($idParam) : null;

header('Content-Type: text/html; charset=utf-8');

if (!is_array($item)) {
    if (function_exists('http_response_code')) {
        http_response_code(404);
    } else {
        header('HTTP/1.1 404 Not Found');
    }
    header('Cache-Control: no-store, must-revalidate');
    $notFoundTitle = 'Об\'єкт вже не актуальний';
    $notFoundDesc = 'Цей об\'єкт вже продано або знято з публікації. Перегляньте актуальні квартири та будинки у каталозі Харків Ріелтер.';
    $html = str_replace(
        '<title>Харків Ріелтер — Агентство нерухомості у Харкові</title>',
        '<title>Об\'єкт вже не актуальний (404) | Харків Ріелтер</title>' . "\n  " . '<meta name="robots" content="noindex, follow" />',
        $html
    );
    $html = str_replace(
        '<meta name="description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta name="description" content="' . kr_esc_html($notFoundDesc) . '" />',
        $html
    );
    $html = str_replace(
        '<meta property="og:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
        '<meta property="og:title" content="' . kr_esc_html($notFoundTitle) . '" />',
        $html
    );
    $html = str_replace(
        '<meta property="og:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta property="og:description" content="' . kr_esc_html($notFoundDesc) . '" />',
        $html
    );
    $html = str_replace(
        '<meta name="twitter:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
        '<meta name="twitter:title" content="' . kr_esc_html($notFoundTitle) . '" />',
        $html
    );
    $html = str_replace(
        '<link rel="canonical" href="https://kharkov-realter.com.ua/" />',
        '',
        $html
    );
    $html = str_replace(
        '<meta name="twitter:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta name="twitter:description" content="' . kr_esc_html($notFoundDesc) . '" />',
        $html
    );
    echo $html;
    exit;
}

header('Cache-Control: public, max-age=60, must-revalidate');

$origin = kr_get_request_origin();
$displayTitle = kr_build_obekt_title($item);
$seoDesc = kr_build_obekt_seo_description($item);
$pageUrl = $origin . '/obekti/' . rawurlencode((string)$item['id']);
$canonicalUrl = 'https://kharkov-realter.com.ua/obekti/' . rawurlencode((string)$item['id']);

$cleanImages = array();
if (isset($item['images']) && is_array($item['images'])) {
    foreach ($item['images'] as $rawImg) {
        $norm = kr_normalize_image_url($rawImg, $origin);
        if ($norm !== '') {
            $cleanImages[] = $norm;
        }
    }
}
if (count($cleanImages) === 0 && !empty($item['image_url'])) {
    $normSingle = kr_normalize_image_url($item['image_url'], $origin);
    if ($normSingle !== '') {
        $cleanImages[] = $normSingle;
    }
}

$defaultOgImage = $origin . '/images/brand/og-image.jpg';
$hasPropertyPhotos = count($cleanImages) > 0;
$ogImage = $hasPropertyPhotos ? $cleanImages[0] : $defaultOgImage;
$ivImages = $hasPropertyPhotos ? $cleanImages : array($defaultOgImage);
$ogDesc = kr_build_obekt_og_description($item);

$escTitle = kr_esc_html($displayTitle);
$escSeoDesc = kr_esc_html($seoDesc);
$escOgDesc = kr_esc_html($ogDesc);
$escPageUrl = kr_esc_html($pageUrl);
$escCanonicalUrl = kr_esc_html($canonicalUrl);
$escOgImg = kr_esc_html($ogImage);

$html = str_replace(
    '<title>Харків Ріелтер — Агентство нерухомості у Харкові</title>',
    '<title>' . $escTitle . '</title>',
    $html
);

$html = str_replace(
    '<meta name="description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta name="description" content="' . $escSeoDesc . '" />',
    $html
);

$html = str_replace(
    '<link rel="canonical" href="https://kharkov-realter.com.ua/" />',
    '<link rel="canonical" href="' . $escCanonicalUrl . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:type" content="website" />',
    '<meta property="og:type" content="website" />' . "\n  " . '<meta property="og:url" content="' . $escPageUrl . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
    '<meta property="og:title" content="' . $escTitle . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta property="og:description" content="' . $escOgDesc . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:image" content="https://kharkov-realter.com.ua/images/brand/og-image.jpg" />',
    '<meta property="og:image" content="' . $escOgImg . '" />',
    $html
);

if ($hasPropertyPhotos) {
    $html = str_replace("  <meta property=\"og:image:type\" content=\"image/jpeg\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:type\" content=\"image/jpeg\" />\r\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:width\" content=\"1200\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:width\" content=\"1200\" />\r\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:height\" content=\"630\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:height\" content=\"630\" />\r\n", '', $html);
}

$html = str_replace(
    '<meta name="twitter:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
    '<meta name="twitter:title" content="' . $escTitle . '" />',
    $html
);

$html = str_replace(
    '<meta name="twitter:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta name="twitter:description" content="' . $escOgDesc . '" />',
    $html
);

$html = str_replace(
    '<meta name="twitter:image" content="https://kharkov-realter.com.ua/images/brand/og-image.jpg" />',
    '<meta name="twitter:image" content="' . $escOgImg . '" />',
    $html
);

// Server-side RealEstateListing + BreadcrumbList JSON-LD for immediate bot indexing
$objType = isset($item['type']) ? (string)$item['type'] : 'apartment';
$catSlug = ($objType === 'house') ? '/houses' : (($objType === 'commercial') ? '/realtys' : '/flats');
$catName = ($objType === 'house') ? 'Будинки та ділянки' : (($objType === 'commercial') ? 'Комерційна нерухомість' : 'Квартири в Харкові');
$objPrice = isset($item['price']) ? (float)$item['price'] : 0;
$objDeal = (isset($item['deal']) && (string)$item['deal'] === 'rent') ? 'rent' : 'sale';
$objIsSold = !empty($item['is_sold']);
$objStreet = isset($item['street']) ? trim((string)$item['street']) : '';
$objBuilding = ($objType !== 'house' && !empty($item['building'])) ? trim((string)$item['building']) : '';
$streetAddr = trim($objStreet . ($objBuilding !== '' ? ', ' . $objBuilding : ''));
if ($streetAddr === '') {
    $streetAddr = 'Харків';
}

$listingLd = array(
    '@type' => 'RealEstateListing',
    'name' => $displayTitle,
    'description' => $seoDesc,
    'url' => $canonicalUrl,
    'image' => $hasPropertyPhotos ? $cleanImages : $defaultOgImage,
    'offers' => array(
        '@type' => 'Offer',
        'price' => $objPrice,
        'priceCurrency' => ($objDeal === 'rent') ? 'UAH' : 'USD',
        'availability' => $objIsSold ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
        'seller' => array('@id' => 'https://kharkov-realter.com.ua/#organization')
    ),
    'address' => array(
        '@type' => 'PostalAddress',
        'addressLocality' => 'Харків',
        'addressRegion' => 'Харківська область',
        'addressCountry' => 'UA',
        'streetAddress' => $streetAddr
    ),
    'accommodationCategory' => ($objType === 'house') ? 'House' : (($objType === 'commercial') ? 'Commercial' : 'Apartment')
);
if (!empty($item['area'])) {
    $listingLd['floorSize'] = array(
        '@type' => 'QuantitativeValue',
        'value' => (float)$item['area'],
        'unitCode' => 'MTK'
    );
}
if (!empty($item['rooms'])) {
    $listingLd['numberOfRooms'] = (int)$item['rooms'];
}

$breadcrumbLd = array(
    '@type' => 'BreadcrumbList',
    'itemListElement' => array(
        array('@type' => 'ListItem', 'position' => 1, 'name' => 'Головна', 'item' => 'https://kharkov-realter.com.ua/'),
        array('@type' => 'ListItem', 'position' => 2, 'name' => $catName, 'item' => 'https://kharkov-realter.com.ua' . $catSlug),
        array('@type' => 'ListItem', 'position' => 3, 'name' => $displayTitle, 'item' => $canonicalUrl)
    )
);

$ssrSchemaGraph = array(
    '@context' => 'https://schema.org',
    '@graph' => array($listingLd, $breadcrumbLd)
);
$jsonFlagsPre = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
$ssrSchemaJson = json_encode($ssrSchemaGraph, $jsonFlagsPre);
if (is_string($ssrSchemaJson) && $ssrSchemaJson !== '') {
    $safeSchemaJson = str_replace(array('<', '>', '&'), array('\u003c', '\u003e', '\u0026'), $ssrSchemaJson);
    $html = str_replace('</head>', '  <script type="application/ld+json">' . $safeSchemaJson . '</script>' . "\n</head>", $html);
}

// Build Instant View v2.1 DOM matching legacy kharkov-realter.com.ua /obekti/:id structure 1-to-1
$photosHtml = '';
$imgIdx = 1;
foreach ($ivImages as $imgUrl) {
    $escPhoto = kr_esc_html($imgUrl);
    $lazyAttr = ($imgIdx > 1) ? ' loading="lazy" decoding="async"' : ' decoding="async"';
    $photosHtml .= '<img class="object-photo__img" src="' . $escPhoto . '" alt="' . $escTitle . ' - Image' . $imgIdx . '"' . $lazyAttr . ' style="display:block;max-width:100%;height:auto;margin:12px 0;border-radius:8px" />';
    $imgIdx++;
}

$ssrMarkup = '<div id="ssr-obekt-wrap" style="max-width:880px;margin:24px auto;padding:16px;font-family:sans-serif;color:#1b2a4a">'
    . '<div class="page-content">'
    . '<div class="gallery__slider"><div class="gallery__slides">' . $photosHtml . '</div></div>'
    . '<div class="object">'
    . '<div class="object__wrap">'
    . '<div class="object__header"><h1 class="object__title" style="font-size:24px;font-weight:700;margin:16px 0 8px">' . $escTitle . '</h1></div>'
    . '<div class="object__aside"></div>'
    . '<div class="object__main"><p style="font-size:15px;line-height:1.5">' . $escSeoDesc . '</p></div>'
    . '</div>'
    . '</div>'
    . '</div>'
    . '</div>';

$jsonFlags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
$rawItemJson = json_encode($item, $jsonFlags);
$inlineScript = '';
if (is_string($rawItemJson) && $rawItemJson !== '') {
    $safeItemJson = str_replace(
        array('<', '>', '&', "\xe2\x80\xa8", "\xe2\x80\xa9"),
        array('\u003c', '\u003e', '\u0026', '\u2028', '\u2029'),
        $rawItemJson
    );
    $inlineScript = '<script>window.__INITIAL_OBEKT__=' . $safeItemJson . ';</script>';
}

$html = str_replace(
    '<div id="root"></div>',
    $inlineScript . '<div id="root">' . $ssrMarkup . '</div>',
    $html
);

echo $html;
