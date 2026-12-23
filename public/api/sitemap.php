<?php
@ini_set('display_errors', '0');

require_once dirname(__FILE__) . DIRECTORY_SEPARATOR . 'seo_lib.php';

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=1800');

function kr_xml_esc($str)
{
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}

$today = date('Y-m-d');
$base = 'https://kharkov-realter.com.ua';

$staticUrls = array(
    array('loc' => $base . '/', 'changefreq' => 'daily', 'priority' => '1.0'),
    array('loc' => $base . '/novobudovy', 'changefreq' => 'weekly', 'priority' => '0.90'),
    array('loc' => $base . '/eoselia', 'changefreq' => 'weekly', 'priority' => '0.85'),
    array('loc' => $base . '/evidnovlennya', 'changefreq' => 'weekly', 'priority' => '0.85'),
    array('loc' => $base . '/kontakty', 'changefreq' => 'monthly', 'priority' => '0.85'),
    array('loc' => $base . '/o-korporatcii', 'changefreq' => 'monthly', 'priority' => '0.80'),
    array('loc' => $base . '/agents', 'changefreq' => 'weekly', 'priority' => '0.75'),
    array('loc' => $base . '/vakansii', 'changefreq' => 'monthly', 'priority' => '0.70'),
    array('loc' => $base . '/utilities', 'changefreq' => 'monthly', 'priority' => '0.60')
);

$landings = kr_seo_load_landings();
$saleItems = kr_seo_load_catalog_items('sale');
$rentItems = kr_seo_load_catalog_items('rent');

$landingLiveCounts = array();
$landingMetaMap = array();

foreach ($landings as $path => $entry) {
    if (isset($entry['lang']) && $entry['lang'] === 'ru') {
        continue;
    }
    $landingLiveCounts[$path] = 0;
    $landingMetaMap[$path] = array(
        'ssr_deal' => isset($entry['deal']) ? (string)$entry['deal'] : 'sale',
        'ssr_type' => isset($entry['category']) ? (string)$entry['category'] : 'apartment',
        'match' => (isset($entry['match']) && is_array($entry['match'])) ? $entry['match'] : array()
    );
}

$saleLandings = array();
$rentLandings = array();
foreach ($landingMetaMap as $path => $lmeta) {
    if ($lmeta['ssr_deal'] === 'rent') {
        $rentLandings[$path] = $lmeta;
    } else {
        $saleLandings[$path] = $lmeta;
    }
}

foreach ($saleItems as $item) {
    foreach ($saleLandings as $path => $lmeta) {
        if (kr_seo_match_item($item, $lmeta)) {
            $landingLiveCounts[$path]++;
        }
    }
}

foreach ($rentItems as $item) {
    foreach ($rentLandings as $path => $lmeta) {
        if (kr_seo_match_item($item, $lmeta)) {
            $landingLiveCounts[$path]++;
        }
    }
}

$activeLandings = array();
foreach ($landings as $path => $entry) {
    if (isset($entry['lang']) && $entry['lang'] === 'ru') {
        continue;
    }
    $isCore = !empty($entry['isCore']);
    $cnt = isset($landingLiveCounts[$path]) ? (int)$landingLiveCounts[$path] : 0;
    if ($isCore || $cnt >= 1) {
        $activeLandings[$path] = $entry;
    }
}

$seenIds = array();
$objectUrls = array();
$maxObjects = 45000;

foreach (array($saleItems, $rentItems) as $items) {
    foreach ($items as $item) {
        if (!is_array($item) || !empty($item['is_sold'])) {
            continue;
        }
        $oid = isset($item['id']) ? trim((string)$item['id']) : '';
        if (!preg_match('/^[1-9][0-9]{0,9}$/', $oid) || isset($seenIds[$oid])) {
            continue;
        }
        $seenIds[$oid] = true;
        $ts = isset($item['date_edit']) ? (int)$item['date_edit'] : 0;
        $lastmod = ($ts > 1500000000 && $ts < 2200000000) ? date('Y-m-d', $ts) : $today;
        $objectUrls[] = array(
            'loc' => $base . '/obekti/' . $oid,
            'lastmod' => $lastmod
        );
        if (count($objectUrls) >= $maxObjects) {
            break 2;
        }
    }
}

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

foreach ($staticUrls as $u) {
    echo "  <url>\n";
    echo '    <loc>' . kr_xml_esc($u['loc']) . "</loc>\n";
    echo '    <lastmod>' . $today . "</lastmod>\n";
    echo '    <changefreq>' . kr_xml_esc($u['changefreq']) . "</changefreq>\n";
    echo '    <priority>' . kr_xml_esc($u['priority']) . "</priority>\n";
    echo "  </url>\n";
}

$nbFile = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'new_buildings.json';
if (is_file($nbFile)) {
    $nbRaw = @file_get_contents($nbFile);
    $nbMap = is_string($nbRaw) ? json_decode($nbRaw, true) : null;
    if (is_array($nbMap)) {
        foreach ($nbMap as $slug => $nb) {
            if (!preg_match('/^[a-z0-9-]+$/', (string)$slug)) {
                continue;
            }
            $hasLayouts = is_array($nb) && !empty($nb['layoutsCount']);
            echo "  <url>\n";
            echo '    <loc>' . kr_xml_esc($base . '/novobudovy/' . $slug) . "</loc>\n";
            echo '    <lastmod>' . $today . "</lastmod>\n";
            echo "    <changefreq>weekly</changefreq>\n";
            echo '    <priority>' . ($hasLayouts ? '0.80' : '0.70') . "</priority>\n";
            echo "  </url>\n";
        }
    }
}

foreach ($activeLandings as $path => $entry) {
    $isCore = !empty($entry['isCore']);
    $group = isset($entry['group']) ? (string)$entry['group'] : '';
    $priority = $isCore ? ($path === '/flats' || $path === '/ru/flats' ? '0.95' : '0.90') : ($group === 'sale_district' || $group === 'rent_district' ? '0.85' : '0.80');
    echo "  <url>\n";
    echo '    <loc>' . kr_xml_esc($base . $path) . "</loc>\n";
    echo '    <lastmod>' . $today . "</lastmod>\n";
    echo "    <changefreq>daily</changefreq>\n";
    echo '    <priority>' . $priority . "</priority>\n";
    echo "  </url>\n";
}

foreach ($objectUrls as $o) {
    echo "  <url>\n";
    echo '    <loc>' . kr_xml_esc($o['loc']) . "</loc>\n";
    echo '    <lastmod>' . kr_xml_esc($o['lastmod']) . "</lastmod>\n";
    echo "    <changefreq>weekly</changefreq>\n";
    echo "    <priority>0.70</priority>\n";
    echo "  </url>\n";
}

echo "</urlset>\n";
