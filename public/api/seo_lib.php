<?php

function kr_seo_lower($str)
{
    $s = (string)$str;
    if (function_exists('mb_strtolower')) {
        return mb_strtolower($s, 'UTF-8');
    }
    return strtolower($s);
}

function kr_seo_has($haystack, $needle)
{
    if ($needle === '') {
        return false;
    }
    return strpos((string)$haystack, (string)$needle) !== false;
}

function kr_seo_json_encode($data)
{
    $flags = 0;
    if (defined('JSON_UNESCAPED_UNICODE')) {
        $flags = $flags | JSON_UNESCAPED_UNICODE;
    }
    if (defined('JSON_UNESCAPED_SLASHES')) {
        $flags = $flags | JSON_UNESCAPED_SLASHES;
    }
    $json = json_encode($data, $flags);
    if (!is_string($json)) {
        return '';
    }
    return str_replace(array('<', '>', '&'), array('\u003c', '\u003e', '\u0026'), $json);
}

function kr_seo_load_landings()
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }
    $file = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'seo_landings.json';
    $cached = array();
    if (!is_file($file)) {
        return $cached;
    }
    $raw = @file_get_contents($file);
    if (!is_string($raw) || $raw === '') {
        return $cached;
    }
    $list = json_decode($raw, true);
    if (!is_array($list)) {
        return $cached;
    }
    foreach ($list as $entry) {
        if (is_array($entry) && !empty($entry['path'])) {
            $cached[(string)$entry['path']] = $entry;
        }
    }
    return $cached;
}

function kr_seo_load_catalog_items($deal)
{
    static $cache = array();
    $dealKey = ($deal === 'rent') ? 'rent' : 'sale';
    if (isset($cache[$dealKey])) {
        return $cache[$dealKey];
    }

    $cache[$dealKey] = array();
    $libPath = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'catalog_lib.php';
    if (!is_file($libPath)) {
        return $cache[$dealKey];
    }
    require_once $libPath;
    $dir = kr_get_cache_dir();
    $candidates = array(
        $dir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $dealKey . '.json',
        $dir . DIRECTORY_SEPARATOR . 'catalog_v3_' . $dealKey . '.json',
        $dir . DIRECTORY_SEPARATOR . 'catalog_v2_' . $dealKey . '.json'
    );
    $cacheFile = null;
    foreach ($candidates as $cand) {
        if (is_file($cand) && filesize($cand) > 2) {
            $cacheFile = $cand;
            break;
        }
    }
    if ($cacheFile === null) {
        return $cache[$dealKey];
    }
    $raw = @file_get_contents($cacheFile);
    if (!is_string($raw) || $raw === '') {
        return $cache[$dealKey];
    }
    $items = json_decode($raw, true);
    if (is_array($items)) {
        $cache[$dealKey] = $items;
    }
    return $cache[$dealKey];
}

function kr_seo_match_item($item, $meta)
{
    if (!is_array($item) || empty($item['id']) || !empty($item['is_sold'])) {
        return false;
    }
    $oid = trim((string)$item['id']);
    if (!preg_match('/^[1-9][0-9]{0,9}$/', $oid)) {
        return false;
    }

    $targetType = isset($meta['ssr_type']) ? (string)$meta['ssr_type'] : '';
    if ($targetType !== '' && (!isset($item['type']) || (string)$item['type'] !== $targetType)) {
        return false;
    }

    $m = (isset($meta['match']) && is_array($meta['match'])) ? $meta['match'] : array();
    $reg = isset($item['region']) ? (string)$item['region'] : '';
    $mreg = isset($item['mregion']) ? (string)$item['mregion'] : '';

    if (!empty($m['regions']) && is_array($m['regions'])) {
        if (!in_array($reg, $m['regions'], true) && !in_array($mreg, $m['regions'], true)) {
            return false;
        }
    } else {
        $fallbackDistrict = isset($meta['ssr_district']) ? (string)$meta['ssr_district'] : '';
        if ($fallbackDistrict !== '' && $reg !== $fallbackDistrict && $mreg !== $fallbackDistrict) {
            return false;
        }
    }

    $metroMregions = (!empty($m['metroMregions']) && is_array($m['metroMregions'])) ? $m['metroMregions'] : array();
    $metroPatterns = (!empty($m['metroTextPatterns']) && is_array($m['metroTextPatterns'])) ? $m['metroTextPatterns'] : array();
    if (count($metroMregions) > 0 || count($metroPatterns) > 0) {
        $mregLower = kr_seo_lower(trim($mreg));
        $metroHit = false;
        foreach ($metroMregions as $code) {
            if ($mregLower === kr_seo_lower(trim((string)$code))) {
                $metroHit = true;
                break;
            }
        }
        if (!$metroHit) {
            $metroField = isset($item['metro']) ? (string)$item['metro'] : '';
            $streetField = isset($item['street']) ? (string)$item['street'] : '';
            $titleField = isset($item['title']) ? (string)$item['title'] : '';
            $hay = kr_seo_lower($metroField . ' ' . $mreg . ' ' . $streetField . ' ' . $titleField);
            foreach ($metroPatterns as $pat) {
                if (kr_seo_has($hay, kr_seo_lower($pat))) {
                    $metroHit = true;
                    break;
                }
            }
        }
        if (!$metroHit) {
            return false;
        }
    }

    if (!empty($m['rooms']) && (int)$m['rooms'] > 0) {
        $itemRooms = isset($item['rooms']) ? (int)$item['rooms'] : 0;
        if ($itemRooms !== (int)$m['rooms']) {
            return false;
        }
    }

    if (!empty($m['subType']) && $m['subType'] === 'gostinka') {
        $titleField = isset($item['title']) ? (string)$item['title'] : '';
        $descField = isset($item['description']) ? (string)$item['description'] : '';
        $textHay = kr_seo_lower($titleField . ' ' . $descField);
        if (!kr_seo_has($textHay, 'гостинк') && !kr_seo_has($textHay, 'малогабарит')) {
            return false;
        }
    }

    if (!empty($m['complexPatterns']) && is_array($m['complexPatterns'])) {
        $titleField = isset($item['title']) ? (string)$item['title'] : '';
        $locField = isset($item['location']) ? (string)$item['location'] : '';
        $descField = isset($item['description']) ? (string)$item['description'] : '';
        $textHay = kr_seo_lower($titleField . ' ' . $locField . ' ' . $descField);
        $complexHit = false;
        foreach ($m['complexPatterns'] as $cpat) {
            if (kr_seo_has($textHay, kr_seo_lower($cpat))) {
                $complexHit = true;
                break;
            }
        }
        if (!$complexHit) {
            return false;
        }
    }

    if (!empty($m['eoselia']) && empty($item['eoselia'])) {
        return false;
    }
    if (!empty($m['erecovery']) && empty($item['erecovery'])) {
        return false;
    }

    return true;
}

function kr_seo_is_valid_stat_price($item, $deal, $type)
{
    if (!is_array($item) || !empty($item['is_sold'])) {
        return false;
    }
    $price = isset($item['price']) ? (float)$item['price'] : 0.0;
    if ($price < 1000.0) {
        return false;
    }

    $effectiveType = ($type !== '')
        ? (string)$type
        : (isset($item['type']) ? (string)$item['type'] : 'apartment');

    if ($deal === 'rent') {
        $maxCap = ($effectiveType === 'apartment') ? 150000.0 : 500000.0;
        return $price <= $maxCap;
    }

    if ($effectiveType === 'apartment') {
        $maxCap = 1500000.0;
    } elseif ($effectiveType === 'house') {
        $maxCap = 3000000.0;
    } else {
        $maxCap = 5000000.0;
    }
    if ($price > $maxCap) {
        return false;
    }

    $area = isset($item['area']) ? (float)$item['area'] : 0.0;
    if (($effectiveType === 'apartment' || $effectiveType === 'house') && $area > 0.0 && ($price / $area) > 15000.0) {
        return false;
    }

    return true;
}

function kr_seo_median($arr)
{
    if (!is_array($arr)) {
        return 0;
    }
    $n = count($arr);
    if ($n === 0) {
        return 0;
    }
    sort($arr, SORT_NUMERIC);
    $mid = (int)floor($n / 2);
    if (($n % 2) === 1) {
        return (int)round($arr[$mid]);
    }
    return (int)round(($arr[$mid - 1] + $arr[$mid]) / 2.0);
}

function kr_seo_analyze_route($meta)
{
    $result = array(
        'count' => 0,
        'priceCount' => 0,
        'lowPrice' => 0,
        'highPrice' => 0,
        'avgPrice' => 0,
        'byRooms' => array(),
        'topItems' => array()
    );

    $deal = isset($meta['ssr_deal']) ? (string)$meta['ssr_deal'] : '';
    if ($deal !== 'sale' && $deal !== 'rent') {
        return $result;
    }

    $items = kr_seo_load_catalog_items($deal);
    if (!is_array($items) || count($items) === 0) {
        return $result;
    }

    $targetType = isset($meta['ssr_type']) ? (string)$meta['ssr_type'] : '';
    $validPrices = array();
    $roomPrices = array(1 => array(), 2 => array(), 3 => array());

    foreach ($items as $item) {
        if (!kr_seo_match_item($item, $meta)) {
            continue;
        }
        $result['count']++;
        if (count($result['topItems']) < 24) {
            $result['topItems'][] = $item;
        }
        if (kr_seo_is_valid_stat_price($item, $deal, $targetType)) {
            $price = (float)$item['price'];
            $validPrices[] = $price;
            if ($targetType === 'apartment') {
                $r = isset($item['rooms']) ? (int)$item['rooms'] : 0;
                if ($r === 1 || $r === 2 || $r === 3) {
                    $roomPrices[$r][] = $price;
                }
            }
        }
    }

    $result['priceCount'] = count($validPrices);
    if ($result['priceCount'] > 0) {
        $result['lowPrice'] = (int)round(min($validPrices));
        $result['highPrice'] = (int)round(max($validPrices));
        $result['avgPrice'] = kr_seo_median($validPrices);
    }

    foreach (array(1, 2, 3) as $r) {
        if (count($roomPrices[$r]) > 0) {
            $result['byRooms'][$r] = array(
                'count' => count($roomPrices[$r]),
                'minPrice' => (int)round(min($roomPrices[$r])),
                'avgPrice' => kr_seo_median($roomPrices[$r])
            );
        }
    }

    return $result;
}

function kr_seo_format_money($val, $deal, $lang)
{
    $rounded = (int)round((float)$val);
    if ($rounded <= 0) {
        return '—';
    }
    if ($deal === 'rent') {
        $unit = ($lang === 'ru') ? ' грн/мес' : ' грн/міс';
        return number_format($rounded, 0, '.', ' ') . $unit;
    }
    return '$' . number_format($rounded, 0, '.', ' ');
}

function kr_seo_build_faqs($meta, $stats)
{
    if (!is_array($stats) || empty($stats['priceCount'])) {
        return array();
    }
    $lang = (isset($meta['lang']) && $meta['lang'] === 'ru') ? 'ru' : 'uk';
    $deal = isset($meta['ssr_deal']) ? (string)$meta['ssr_deal'] : 'sale';
    $subject = isset($meta['h1']) ? (string)$meta['h1'] : 'Харків Ріелтер';
    $minLabel = kr_seo_format_money($stats['lowPrice'], $deal, $lang);
    $avgLabel = kr_seo_format_money($stats['avgPrice'], $deal, $lang);
    $maxLabel = kr_seo_format_money($stats['highPrice'], $deal, $lang);

    $roomParts = array();
    foreach (array(1, 2, 3) as $r) {
        if (isset($stats['byRooms'][$r])) {
            $info = $stats['byRooms'][$r];
            $rMin = kr_seo_format_money($info['minPrice'], $deal, $lang);
            $rAvg = kr_seo_format_money($info['avgPrice'], $deal, $lang);
            if ($lang === 'ru') {
                $roomParts[] = $r . '-комн. — от ' . $rMin . ' (в среднем ' . $rAvg . ', ' . $info['count'] . ' предл.)';
            } else {
                $roomParts[] = $r . '-кімн. — від ' . $rMin . ' (у середньому ' . $rAvg . ', ' . $info['count'] . ' проп.)';
            }
        }
    }
    $roomsSuffix = count($roomParts) > 0
        ? (($lang === 'ru' ? ' По комнатности: ' : ' За кількістю кімнат: ') . implode('; ', $roomParts) . '.')
        : '';

    if ($lang === 'ru') {
        return array(
            array(
                'question' => 'Сколько стоят объекты в разделе «' . $subject . '»?',
                'answer' => 'На сегодня в базе представлено ' . $stats['priceCount'] . ' актуальных предложений по цене от ' . $minLabel . ' до ' . $maxLabel . '. Средняя стоимость по текущей выборке составляет ' . $avgLabel . '.' . $roomsSuffix
            ),
            array(
                'question' => 'Можно ли купить квартиру по программам єОселя или єВідновлення?',
                'answer' => 'Да, корпорация «Харків Ріелтер» сопровождает сделки по государственным программам єОселя (ипотека 3% и 7%) и жилищным сертификатам єВідновлення в Дии. Мы проверяем готовность собственника и соответствие объекта требованиям до задатка.'
            ),
            array(
                'question' => 'Как проверяются документы перед сделкой?',
                'answer' => 'Юридический отдел агентства проверяет правоустанавливающие документы, историю перехода прав, отсутствие арестов, долгов по коммунальным услугам и выписанных лиц до подписания предварительного договора.'
            )
        );
    }

    return array(
        array(
            'question' => 'Скільки коштують об\'єкти у розділі «' . $subject . '»?',
            'answer' => 'На сьогодні у базі представлено ' . $stats['priceCount'] . ' актуальних пропозицій за ціною від ' . $minLabel . ' до ' . $maxLabel . '. Середня вартість за поточною вибіркою становить ' . $avgLabel . '.' . $roomsSuffix
        ),
        array(
            'question' => 'Чи можна оформити купівлю за програмою єОселя або сертифікатом єВідновлення?',
            'answer' => 'Так, корпорація «Харків Ріелтер» супроводжує угоди за державною іпотекою єОселя (3% та 7%) та житловими сертифікатами єВідновлення в Дії. Перевіряємо відповідність об\'єкта та готовність власника до безготівкового розрахунку.'
        ),
        array(
            'question' => 'Як агентство перевіряє об\'єкт перед купівлею або орендою?',
            'answer' => 'Перед угодою юристи агентства перевіряють правовстановлюючі документи, відсутність обтяжень чи арештів у реєстрах, заборгованість з комунальних послуг та технічний стан нерухомості.'
        )
    );
}
