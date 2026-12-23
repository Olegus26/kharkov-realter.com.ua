<?php
@ini_set('display_errors', '0');

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'seo_lib.php';

function kr_seo_esc($str)
{
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}

function kr_strip_brand_suffix($title)
{
    $cleaned = preg_replace('/\s*\|\s*Харків\s+Рі[еє]лтер\s*$/ui', '', (string)$title);
    if (!is_string($cleaned) || trim($cleaned) === '') {
        return (string)$title;
    }
    return trim($cleaned);
}

function kr_find_first_object_image($ids)
{
    if (!is_array($ids) || count($ids) === 0) {
        return '';
    }
    $libPath = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';
    if (!is_file($libPath)) {
        return '';
    }
    require_once $libPath;
    $dir = kr_get_cache_dir();
    $deals = array('sale', 'rent');
    $prefixes = array('catalog_v4_', 'catalog_v3_', 'catalog_v2_');
    foreach ($ids as $id) {
        foreach ($prefixes as $prefix) {
            foreach ($deals as $dealKey) {
                $file = $dir . DIRECTORY_SEPARATOR . $prefix . $dealKey . '.json';
                $hit = kr_search_json_file_for_id($file, $id);
                if (is_array($hit)) {
                    $img = '';
                    if (!empty($hit['images']) && is_array($hit['images']) && !empty($hit['images'][0])) {
                        $img = trim((string)$hit['images'][0]);
                    } elseif (!empty($hit['image_url'])) {
                        $img = trim((string)$hit['image_url']);
                    }
                    if ($img !== '') {
                        if (strpos($img, 'http://novostoy.com.ua/') === 0) {
                            return 'https://novostoy.com.ua/' . substr($img, strlen('http://novostoy.com.ua/'));
                        }
                        return $img;
                    }
                }
            }
        }
    }
    return '';
}

function kr_seo_load_new_buildings()
{
    $file = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'new_buildings.json';
    if (!is_file($file)) {
        return array();
    }
    $raw = @file_get_contents($file);
    if (!is_string($raw) || $raw === '') {
        return array();
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : array();
}

function kr_seo_routes()
{
    $routes = array(
        '/' => array(
            'title' => 'Харків Ріелтер — Агентство нерухомості у Харкові',
            'h1' => 'Агентство нерухомості Харків Ріелтер',
            'desc' => 'Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false,
            'ssr_deal' => '',
            'ssr_type' => '',
            'match' => array(),
            'relatedPaths' => array()
        ),
        '/novobudovy' => array(
            'title' => 'Новобудови Харкова — ЖК, характеристики та планування квартир | Харків Ріелтер',
            'h1' => 'Новобудови Харкова: житлові комплекси та планування',
            'desc' => 'Каталог новобудов та житлових комплексів Харкова: технічні характеристики, планування 1-, 2-, 3-кімнатних квартир та актуальні пропозиції продажу.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/eoselia' => array(
            'title' => 'Іпотека єОселя у Харкові під 3% та 7% | Харків Ріелтер',
            'h1' => 'Державна програма іпотеки єОселя у Харкові',
            'desc' => 'Купівля квартири в Харкові за державною програмою єОселя під 3% та 7% річних. Калькулятор платежів, підбір акредитованих квартир та повний супровід угоди.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/evidnovlennya' => array(
            'title' => 'Житло за сертифікатом єВідновлення у Харкові | Харків Ріелтер',
            'h1' => 'Купівля житла за сертифікатом єВідновлення у Харкові',
            'desc' => 'Обмін житлового сертифіката єВідновлення на нову квартиру або будинок у Харкові. Понад 200 успішних угод, бронювання коштів у Дії та нотаріальний супровід.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/kontakty' => array(
            'title' => 'Контакти та адреси 13 філій у Харкові | Харків Ріелтер',
            'h1' => 'Контакти агентства нерухомості Харків Ріелтер',
            'desc' => 'Адреси, графік роботи та телефони 13 офісів агентства нерухомості «Харків Ріелтер» поруч зі станціями метро Харкова. Безкоштовна консультація експерта.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/o-korporatcii' => array(
            'title' => 'Про агентство нерухомості | Харків Ріелтер',
            'h1' => 'Про корпорацію нерухомості Харків Ріелтер',
            'desc' => 'Корпорація нерухомості «Харків Ріелтер» — 30 років досвіду на ринку Харкова, 13 офісів біля метро, перевірка документів та юридична безпека кожної угоди.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/agents' => array(
            'title' => 'Рієлтори та експерти з нерухомості | Харків Ріелтер',
            'h1' => 'Команда експертів Харків Ріелтер',
            'desc' => 'Команда сертифікованих фахівців та керівників філій агентства нерухомості «Харків Ріелтер». Професійний підбір житла та безпечне оформлення угод.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/vakansii' => array(
            'title' => 'Вакансії рієлтора в Харкові — Робота з навчанням | Харків Ріелтер',
            'h1' => 'Вакансії рієлтора в Харкові',
            'desc' => 'Робота рієлтором у Харкові з безкоштовним навчанням та високим доходом. 13 офісів поруч з метро, власна CRM-база та підтримка наставника.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/utilities' => array(
            'title' => 'Комунальні служби Харкова — Контакти та телефони | Харків Ріелтер',
            'h1' => 'Контакти комунальних та аварійних служб Харкова',
            'desc' => 'Актуальний довідник телефонів та контактів комунальних, аварійних і адміністративних служб Харкова: світло, вода, газ, тепломережі, ЦНАП.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false
        ),
        '/favorites' => array(
            'title' => 'Збережені об\'єкти | Харків Ріелтер',
            'h1' => 'Збережені об\'єкти нерухомості',
            'desc' => 'Ваш персональний список обраних об\'єктів нерухомості у Харкові.',
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => true
        )
    );

    $landings = kr_seo_load_landings();
    foreach ($landings as $path => $item) {
        $routes[$path] = array(
            'path' => $path,
            'label' => isset($item['label']) ? (string)$item['label'] : '',
            'title' => isset($item['title']) ? (string)$item['title'] : '',
            'h1' => isset($item['h1']) ? (string)$item['h1'] : '',
            'desc' => isset($item['description']) ? (string)$item['description'] : '',
            'intro' => isset($item['intro']) ? (string)$item['intro'] : '',
            'lang' => (isset($item['lang']) && $item['lang'] === 'ru') ? 'ru' : 'uk',
            'alternatePath' => isset($item['alternatePath']) ? (string)$item['alternatePath'] : '',
            'isCore' => !empty($item['isCore']),
            'noindex' => false,
            'ssr_deal' => isset($item['deal']) ? (string)$item['deal'] : 'sale',
            'ssr_type' => isset($item['category']) ? (string)$item['category'] : 'apartment',
            'match' => (isset($item['match']) && is_array($item['match'])) ? $item['match'] : array(),
            'relatedPaths' => (isset($item['relatedPaths']) && is_array($item['relatedPaths'])) ? $item['relatedPaths'] : array()
        );
    }

    $newBuildings = kr_seo_load_new_buildings();
    foreach ($newBuildings as $slug => $nb) {
        if (!is_array($nb) || !preg_match('/^[a-z0-9-]+$/', (string)$slug)) {
            continue;
        }
        $nbName = isset($nb['name']) ? trim((string)$nb['name']) : '';
        if ($nbName === '') {
            continue;
        }
        $nbAddr = isset($nb['address']) ? trim((string)$nb['address']) : '';
        $nbDev = isset($nb['developer']) ? trim((string)$nb['developer']) : '';
        $nbLayouts = isset($nb['layoutsCount']) ? (int)$nb['layoutsCount'] : 0;
        $nbCover = isset($nb['cover']) ? trim((string)$nb['cover']) : '';
        $nbDesc = $nbName
            . ($nbAddr !== '' ? (' (' . $nbAddr . ')') : '')
            . ($nbDev !== '' ? (' від ' . $nbDev) : '')
            . ': технічні характеристики будинку'
            . ($nbLayouts > 0 ? (', ' . $nbLayouts . ' планувань квартир') : '')
            . ' та актуальні пропозиції продажу в Харкові.';
        $routes['/novobudovy/' . $slug] = array(
            'title' => $nbName . ', Харків — характеристики та планування квартир | Харків Ріелтер',
            'h1' => $nbName . ' — характеристики та планування',
            'desc' => $nbDesc,
            'intro' => '',
            'lang' => 'uk',
            'alternatePath' => '',
            'noindex' => false,
            'ogImage' => $nbCover
        );
    }

    return $routes;
}

function kr_seo_render_stats_and_listings($meta, $stats)
{
    $deal = isset($meta['ssr_deal']) ? (string)$meta['ssr_deal'] : '';
    if ($deal !== 'sale' && $deal !== 'rent') {
        return '';
    }
    $out = '';

    if (!empty($stats['topItems']) && is_array($stats['topItems'])) {
        $links = array();
        foreach ($stats['topItems'] as $item) {
            $oid = trim((string)$item['id']);
            $title = isset($item['title']) ? trim((string)$item['title']) : ("Об'єкт #" . $oid);
            if (isset($item['type']) && $item['type'] === 'house' && !empty($item['building']) && !empty($item['street'])) {
                $title = str_replace($item['street'] . ', ' . $item['building'], $item['street'], $title);
            }
            $price = isset($item['price']) ? (float)$item['price'] : 0;
            $priceLabel = $price > 0
                ? ($deal === 'rent' ? (number_format($price, 0, '.', ' ') . ' грн') : ('$' . number_format($price, 0, '.', ' ')))
                : '';
            $linkText = $priceLabel !== '' ? ($title . ' — ' . $priceLabel) : $title;
            $links[] = '<li><a href="https://kharkov-realter.com.ua/obekti/' . kr_seo_esc($oid) . '">' . kr_seo_esc($linkText) . '</a></li>';
        }
        if (count($links) > 0) {
            $listTitle = 'Актуальні пропозиції';
            $out .= '<section aria-label="' . kr_seo_esc($listTitle) . '"><h2>' . kr_seo_esc($listTitle) . '</h2><ul>' . implode('', $links) . '</ul></section>';
        }
    }

    return $out;
}

$indexFile = dirname(dirname(__FILE__)) . DIRECTORY_SEPARATOR . 'index.html';
$html = is_file($indexFile) ? @file_get_contents($indexFile) : false;

if (!is_string($html) || $html === '') {
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="uk"><head><meta charset="UTF-8"><title>Харків Ріелтер</title></head><body><div id="root"></div></body></html>';
    exit;
}

$rawRoute = isset($_GET['route']) ? (string)$_GET['route'] : '';
if ($rawRoute === '' && isset($_SERVER['REQUEST_URI'])) {
    $uriPath = parse_url((string)$_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $rawRoute = is_string($uriPath) ? $uriPath : '/';
}
$normRoute = '/' . trim($rawRoute, '/');
if ($normRoute === '//') {
    $normRoute = '/';
}

$routes = kr_seo_routes();

if ($normRoute === '/ru' || strpos($normRoute, '/ru/') === 0) {
    $ruTarget = '/flats';
    if (isset($routes[$normRoute]) && !empty($routes[$normRoute]['alternatePath'])) {
        $ruTarget = (string)$routes[$normRoute]['alternatePath'];
    }
    header('HTTP/1.1 301 Moved Permanently');
    header('Location: https://kharkov-realter.com.ua' . $ruTarget);
    exit;
}

$isKnown = isset($routes[$normRoute]);

if (!$isKnown) {
    if (function_exists('http_response_code')) {
        http_response_code(404);
    } else {
        header('HTTP/1.1 404 Not Found');
    }
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store, must-revalidate');

    $notFoundTitle = 'Сторінку не знайдено';
    $notFoundDesc = 'Запитана сторінка не знайдена. Перейдіть до каталогу нерухомості Харків Ріелтер.';
    $html = str_replace(
        '<title>Харків Ріелтер — Агентство нерухомості у Харкові</title>',
        '<title>Сторінку не знайдено (404) | Харків Ріелтер</title>' . "\n  " . '<meta name="robots" content="noindex, nofollow" />',
        $html
    );
    $html = str_replace(
        '<meta name="description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta name="description" content="' . kr_seo_esc($notFoundDesc) . '" />',
        $html
    );
    $html = str_replace(
        '<meta property="og:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
        '<meta property="og:title" content="' . kr_seo_esc($notFoundTitle) . '" />',
        $html
    );
    $html = str_replace(
        '<meta property="og:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta property="og:description" content="' . kr_seo_esc($notFoundDesc) . '" />',
        $html
    );
    $html = str_replace(
        '<meta name="twitter:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
        '<meta name="twitter:title" content="' . kr_seo_esc($notFoundTitle) . '" />',
        $html
    );
    $html = str_replace(
        '<link rel="canonical" href="https://kharkov-realter.com.ua/" />',
        '',
        $html
    );
    $html = str_replace(
        '<meta name="twitter:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
        '<meta name="twitter:description" content="' . kr_seo_esc($notFoundDesc) . '" />',
        $html
    );
    echo $html;
    exit;
}

$meta = $routes[$normRoute];
$lang = (isset($meta['lang']) && $meta['lang'] === 'ru') ? 'ru' : 'uk';
$customOgImage = isset($meta['ogImage']) ? trim((string)$meta['ogImage']) : '';
if ($normRoute === '/favorites' && isset($_GET['ids'])) {
    $rawIds = explode(',', (string)$_GET['ids']);
    $seenIds = array();
    $validIds = array();
    foreach ($rawIds as $tok) {
        $cleanTok = trim($tok);
        if (preg_match('/^[1-9][0-9]*$/', $cleanTok) && !isset($seenIds[$cleanTok])) {
            $seenIds[$cleanTok] = true;
            $validIds[] = $cleanTok;
            if (count($validIds) >= 100) {
                break;
            }
        }
    }
    $sharedCount = count($validIds);
    if ($sharedCount > 0) {
        $meta['title'] = 'Підбірка об\'єктів (' . $sharedCount . ') | Харків Ріелтер';
        $meta['h1'] = 'Збережена підбірка об\'єктів (' . $sharedCount . ')';
        $meta['desc'] = 'Подивіться збережену підбірку нерухомості у Харкові (' . $sharedCount . ' об\'єктів) на сайті Харків Ріелтер.';
        $customOgImage = kr_find_first_object_image($validIds);
    }
}

$base = 'https://kharkov-realter.com.ua';
$canonicalUrl = $base . ($normRoute === '/' ? '/' : $normRoute);
$stats = kr_seo_analyze_route($meta);

$escTitle = kr_seo_esc($meta['title']);
$escOgTitle = kr_seo_esc(kr_strip_brand_suffix($meta['title']));
$escH1 = kr_seo_esc($meta['h1']);
$escDesc = kr_seo_esc($meta['desc']);
$escCanonical = kr_seo_esc($canonicalUrl);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=0, must-revalidate');

if ($lang === 'ru') {
    $html = str_replace('<html lang="uk">', '<html lang="ru">', $html);
    $html = str_replace('<meta property="og:locale" content="uk_UA" />', '<meta property="og:locale" content="ru_RU" />', $html);
}

$titleReplacement = '<title>' . $escTitle . '</title>';
if (!empty($meta['noindex'])) {
    $titleReplacement .= "\n  " . '<meta name="robots" content="noindex, follow" />';
}

$html = str_replace(
    '<title>Харків Ріелтер — Агентство нерухомості у Харкові</title>',
    $titleReplacement,
    $html
);

$html = str_replace(
    '<meta name="description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta name="description" content="' . $escDesc . '" />',
    $html
);

$canonicalReplacement = !empty($meta['noindex']) ? '' : '<link rel="canonical" href="' . $escCanonical . '" />';

$html = str_replace(
    '<link rel="canonical" href="https://kharkov-realter.com.ua/" />',
    $canonicalReplacement,
    $html
);

$html = str_replace(
    '<meta property="og:type" content="website" />',
    '<meta property="og:type" content="website" />' . "\n  " . '<meta property="og:url" content="' . $escCanonical . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
    '<meta property="og:title" content="' . $escOgTitle . '" />',
    $html
);

$html = str_replace(
    '<meta property="og:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta property="og:description" content="' . $escDesc . '" />',
    $html
);

$html = str_replace(
    '<meta name="twitter:title" content="Харків Ріелтер — Агентство нерухомості у Харкові" />',
    '<meta name="twitter:title" content="' . $escOgTitle . '" />',
    $html
);

$html = str_replace(
    '<meta name="twitter:description" content="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об\'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року." />',
    '<meta name="twitter:description" content="' . $escDesc . '" />',
    $html
);

if ($customOgImage !== '') {
    $escCustomImg = kr_seo_esc($customOgImage);
    $html = str_replace(
        '<meta property="og:image" content="https://kharkov-realter.com.ua/images/brand/og-image.jpg" />',
        '<meta property="og:image" content="' . $escCustomImg . '" />',
        $html
    );
    $html = str_replace(
        '<meta name="twitter:image" content="https://kharkov-realter.com.ua/images/brand/og-image.jpg" />',
        '<meta name="twitter:image" content="' . $escCustomImg . '" />',
        $html
    );
    $html = str_replace("  <meta property=\"og:image:type\" content=\"image/jpeg\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:type\" content=\"image/jpeg\" />\r\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:width\" content=\"1200\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:width\" content=\"1200\" />\r\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:height\" content=\"630\" />\n", '', $html);
    $html = str_replace("  <meta property=\"og:image:height\" content=\"630\" />\r\n", '', $html);
}

$schemaScripts = '';
if (!empty($stats['priceCount']) && !empty($stats['lowPrice'])) {
    $aggSchema = array(
        '@context' => 'https://schema.org',
        '@type' => 'Product',
        'name' => (string)$meta['h1'],
        'description' => (string)$meta['desc'],
        'url' => $canonicalUrl,
        'offers' => array(
            '@type' => 'AggregateOffer',
            'priceCurrency' => (isset($meta['ssr_deal']) && $meta['ssr_deal'] === 'rent') ? 'UAH' : 'USD',
            'lowPrice' => (int)$stats['lowPrice'],
            'highPrice' => (int)$stats['highPrice'],
            'offerCount' => (int)$stats['priceCount'],
            'availability' => 'https://schema.org/InStock'
        )
    );
    $aggJson = kr_seo_json_encode($aggSchema);
    if ($aggJson !== '') {
        $schemaScripts .= '  <script type="application/ld+json">' . $aggJson . '</script>' . "\n";
    }
}

if ($schemaScripts !== '') {
    $html = str_replace('</head>', $schemaScripts . '</head>', $html);
}

$ssrBodyHtml = kr_seo_render_stats_and_listings($meta, $stats);
$introHtml = !empty($meta['intro']) ? '<p>' . kr_seo_esc($meta['intro']) . '</p>' : '';

$footerLinks = '';
$relPaths = (!empty($meta['relatedPaths']) && is_array($meta['relatedPaths'])) ? $meta['relatedPaths'] : array();
$defaultFooterPaths = array('/evidnovlennya', '/orenda-budynkiv', '/orenda-komertsii', '/kvartyry-saltivka', '/orenda-kvartyr-saltivka', '/kvartyry-oleksiivka', '/kvartyry-pavlovo-pole', '/kvartyry-centr', '/kvartyry-holodna-gora', '/kvartyry-novi-doma', '/o-korporatcii', '/agents', '/vakansii', '/utilities');

$seenRel = array($normRoute => true);
foreach (array_merge($relPaths, $defaultFooterPaths) as $rp) {
    if (isset($seenRel[$rp]) || !isset($routes[$rp])) {
        continue;
    }
    $seenRel[$rp] = true;
    $rLabel = !empty($routes[$rp]['label']) ? $routes[$rp]['label'] : kr_strip_brand_suffix($routes[$rp]['title']);
    $footerLinks .= '<li><a href="' . kr_seo_esc($base . $rp) . '">' . kr_seo_esc($rLabel) . '</a></li>';
}

$ssrNav = '<div id="ssr-seo-wrap">'
    . '<header data-nosnippet><nav aria-label="Основні розділи сайту"><ul>'
    . '<li><a href="https://kharkov-realter.com.ua/flats">Квартири в Харкові</a></li>'
    . '<li><a href="https://kharkov-realter.com.ua/orenda-kvartyr">Оренда квартир у Харкові</a></li>'
    . '<li><a href="https://kharkov-realter.com.ua/houses">Будинки та ділянки в Харкові</a></li>'
    . '<li><a href="https://kharkov-realter.com.ua/realtys">Комерційна нерухомість у Харкові</a></li>'
    . '<li><a href="https://kharkov-realter.com.ua/eoselia">Іпотека єОселя 3% і 7%</a></li>'
    . '<li><a href="https://kharkov-realter.com.ua/kontakty">Контакти та 13 філій</a></li>'
    . '</ul></nav></header>'
    . '<main><h1>' . $escH1 . '</h1><p>' . $escDesc . '</p>' . $introHtml . $ssrBodyHtml . '</main>'
    . '<footer data-nosnippet><nav aria-label="Додаткові розділи"><ul>' . $footerLinks . '</ul></nav></footer>'
    . '</div>';

$html = str_replace(
    '<div id="root"></div>',
    '<div id="root">' . $ssrNav . '</div>',
    $html
);

echo $html;
