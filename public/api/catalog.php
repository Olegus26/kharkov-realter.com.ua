<?php
@ini_set('display_errors', '0');
@ini_set('memory_limit', '256M');
@set_time_limit(90);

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

function kr_get_api_key()
{
    static $cachedKey = null;
    if ($cachedKey !== null) {
        return $cachedKey;
    }
    $secretsFile = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'secrets.php';
    $secrets = is_file($secretsFile) ? require $secretsFile : array();
    $val = '';
    if (is_array($secrets) && isset($secrets['novostoy_api_key'])) {
        $val = (string)$secrets['novostoy_api_key'];
    } elseif (getenv('NOVOSTOY_API_KEY') !== false) {
        $val = (string)getenv('NOVOSTOY_API_KEY');
    }
    $cachedKey = trim($val);
    return $cachedKey;
}

function kr_handle_id($ch)
{
    if (is_object($ch) && function_exists('spl_object_id')) {
        return spl_object_id($ch);
    }
    return (int)$ch;
}

function kr_get_cache_dir()
{
    $localDir = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'cache';
    if (!is_dir($localDir)) {
        @mkdir($localDir, 0755, true);
    }
    if (is_dir($localDir) && is_writable($localDir)) {
        return $localDir;
    }

    $tmpDir = @sys_get_temp_dir();
    if (is_string($tmpDir) && $tmpDir !== '') {
        $fallback = rtrim($tmpDir, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'kharkov_realter_cache';
        if (!is_dir($fallback)) {
            @mkdir($fallback, 0755, true);
        }
        if (is_dir($fallback) && is_writable($fallback)) {
            return $fallback;
        }
    }

    return dirname(__FILE__);
}

function kr_sale_price_edges()
{
    return array(
        5500, 7500, 10000, 12000, 13900, 15000, 16000, 17300, 18000, 19000, 20000, 20700, 22000, 23000, 23500,
        24000, 25000, 25500, 26500, 27000, 28000, 28500, 29900, 30000, 31500, 32000, 33000, 34000, 35000, 36000,
        37000, 38000, 39000, 40000, 42000, 43000, 44500, 45000, 46500, 48000, 50000, 52500, 55000, 56000, 58000,
        60000, 62000, 65000, 67500, 71000, 75000, 80000, 85000, 95000, 110000, 120000, 150000, 180000, 350000
    );
}

function kr_room_subfilters()
{
    return array(
        array('rooms' => '1'),
        array('rooms' => '2'),
        array('rooms' => '3'),
        array('rooms' => '4'),
        array('rooms' => '5'),
        array('parent_id' => '4'),
        array('parent_id' => '6')
    );
}

function kr_build_price_ranges($edges)
{
    $bounds = array_merge(array(0), $edges, array(100000000));
    $ranges = array();
    $count = count($bounds) - 1;
    for ($i = 0; $i < $count; $i++) {
        $ranges[] = array(
            'min' => ($i === 0) ? (float)$bounds[$i] : round((float)$bounds[$i] + 0.01, 2),
            'max' => (float)$bounds[$i + 1],
            'extra' => array(),
            'hasSubdivided' => false,
            'retries' => 0,
            'insecureRetry' => false
        );
    }
    return $ranges;
}

function kr_split_range($range, $items)
{
    $min = (float)$range['min'];
    $max = (float)$range['max'];
    $insecure = !empty($range['insecureRetry']);
    $prices = array();

    foreach ($items as $item) {
        $p = isset($item['price']) ? (float)$item['price'] : -1.0;
        if ($p >= $min && $p <= $max) {
            $prices[] = $p;
        }
    }
    sort($prices, SORT_NUMERIC);

    $pCount = count($prices);
    $minP = ($pCount > 0) ? $prices[0] : $min;
    $maxP = ($pCount > 0) ? $prices[$pCount - 1] : $max;

    if ($minP >= $maxP) {
        return array(
            array('min' => $minP, 'max' => $maxP, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
        );
    }

    $median = $prices[(int)floor($pCount / 2)];
    if ($median <= $minP) {
        return array(
            array('min' => $minP, 'max' => $minP, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure),
            array('min' => round($minP + 0.01, 2), 'max' => $maxP, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
        );
    }
    if ($median >= $maxP) {
        return array(
            array('min' => $minP, 'max' => round($maxP - 0.01, 2), 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure),
            array('min' => $maxP, 'max' => $maxP, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
        );
    }
    return array(
        array('min' => $minP, 'max' => $median, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure),
        array('min' => round($median + 0.01, 2), 'max' => $maxP, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
    );
}

function kr_post_stream($url, $body, $verifySsl)
{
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
    $raw = @file_get_contents($url, false, $ctx);
    return is_string($raw) ? $raw : null;
}

function kr_fetch_all_objects($sellType)
{
    $apiKey = kr_get_api_key();
    if ($apiKey === '') {
        throw new Exception('API key is not configured');
    }

    $apiUrl = 'https://novostoy.com.ua/api/json/getObjects';
    $queue = kr_build_price_ranges(kr_sale_price_edges());
    $subfilters = kr_room_subfilters();
    $results = array();

    // Fallback sequential mode if curl_multi is disabled on server
    if (!function_exists('curl_multi_init')) {
        while (count($queue) > 0) {
            $range = array_shift($queue);
            $payloadData = array(
                'limit' => 100,
                'price_from' => $range['min'],
                'price_to' => $range['max']
            );
            if ($sellType !== null) {
                $payloadData['sell_type'] = $sellType;
            }
            foreach ($range['extra'] as $ek => $ev) {
                $payloadData[$ek] = $ev;
            }
            $body = json_encode(array('key' => $apiKey, 'data' => $payloadData));
            $rawBody = kr_post_stream($apiUrl, $body, true);
            if ($rawBody === null) {
                $rawBody = kr_post_stream($apiUrl, $body, false);
            }
            $decoded = is_string($rawBody) ? json_decode($rawBody, true) : null;
            if (!is_array($decoded) || (isset($decoded['status']) && $decoded['status'] === 'false')) {
                if ($range['retries'] < 2) {
                    $range['retries']++;
                    $queue[] = $range;
                }
                continue;
            }
            $items = (isset($decoded['data']) && is_array($decoded['data'])) ? $decoded['data'] : array();
            if (count($items) >= 100) {
                if ($range['min'] < $range['max']) {
                    foreach (kr_split_range($range, $items) as $sub) {
                        $queue[] = $sub;
                    }
                    continue;
                }
                if (empty($range['hasSubdivided'])) {
                    foreach ($subfilters as $sf) {
                        $queue[] = array(
                            'min' => $range['min'],
                            'max' => $range['max'],
                            'extra' => $sf,
                            'hasSubdivided' => true,
                            'retries' => 0,
                            'insecureRetry' => false
                        );
                    }
                    continue;
                }
            }
            foreach ($items as $item) {
                if (isset($item['id'])) {
                    $results[(string)$item['id']] = $item;
                }
            }
        }
        return array_values($results);
    }

    $mh = curl_multi_init();
    $activeHandles = array();
    $disableSslVerify = false;

    while (count($queue) > 0 || count($activeHandles) > 0) {
        while (count($queue) > 0 && count($activeHandles) < 8) {
            $nextRange = array_shift($queue);
            $payloadData = array(
                'limit' => 100,
                'price_from' => $nextRange['min'],
                'price_to' => $nextRange['max']
            );
            if ($sellType !== null) {
                $payloadData['sell_type'] = $sellType;
            }
            foreach ($nextRange['extra'] as $ek => $ev) {
                $payloadData[$ek] = $ev;
            }

            $body = json_encode(array('key' => $apiKey, 'data' => $payloadData));
            $ch = curl_init($apiUrl);
            $verifySsl = !$disableSslVerify && empty($nextRange['insecureRetry']);
            curl_setopt_array($ch, array(
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => $body,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_ENCODING => '',
                CURLOPT_SSL_VERIFYPEER => $verifySsl,
                CURLOPT_HTTPHEADER => array(
                    'Content-Type: application/json',
                    'Accept: application/json'
                ),
                CURLOPT_TIMEOUT => 20,
                CURLOPT_CONNECTTIMEOUT => 8
            ));
            curl_multi_add_handle($mh, $ch);
            $activeHandles[kr_handle_id($ch)] = array('handle' => $ch, 'range' => $nextRange);
        }

        do {
            $status = curl_multi_exec($mh, $running);
        } while ($status === CURLM_CALL_MULTI_PERFORM);

        while ($done = curl_multi_info_read($mh)) {
            $ch = $done['handle'];
            $key = kr_handle_id($ch);
            if (!isset($activeHandles[$key])) {
                curl_multi_remove_handle($mh, $ch);
                curl_close($ch);
                continue;
            }
            $range = $activeHandles[$key]['range'];
            unset($activeHandles[$key]);

            $rawBody = curl_multi_getcontent($ch);
            $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlErr = curl_errno($ch);
            curl_multi_remove_handle($mh, $ch);
            curl_close($ch);

            if (($curlErr === 60 || $curlErr === 77) && empty($range['insecureRetry'])) {
                $disableSslVerify = true;
                $range['insecureRetry'] = true;
                $queue[] = $range;
                continue;
            }

            $decoded = ($httpCode >= 200 && $httpCode < 300 && is_string($rawBody))
                ? json_decode($rawBody, true)
                : null;

            if (!is_array($decoded) || (isset($decoded['status']) && $decoded['status'] === 'false')) {
                if ($range['retries'] < 3) {
                    $range['retries']++;
                    $queue[] = $range;
                }
                continue;
            }

            $items = (isset($decoded['data']) && is_array($decoded['data'])) ? $decoded['data'] : array();
            if (count($items) >= 100) {
                if ($range['min'] < $range['max']) {
                    foreach (kr_split_range($range, $items) as $sub) {
                        $queue[] = $sub;
                    }
                    continue;
                }
                if (empty($range['hasSubdivided'])) {
                    foreach ($subfilters as $sf) {
                        $queue[] = array(
                            'min' => $range['min'],
                            'max' => $range['max'],
                            'extra' => $sf,
                            'hasSubdivided' => true,
                            'retries' => 0,
                            'insecureRetry' => !empty($range['insecureRetry'])
                        );
                    }
                    continue;
                }
            }

            foreach ($items as $item) {
                if (isset($item['id'])) {
                    $results[(string)$item['id']] = $item;
                }
            }
        }

        if ($running > 0) {
            curl_multi_select($mh, 0.2);
        }
    }

    curl_multi_close($mh);
    return array_values($results);
}

function kr_map_object($obj)
{
    $parentMap = array(
        '2' => 'apartment',
        '4' => 'commercial',
        '6' => 'house'
    );
    $parentId = isset($obj['parent_id']) ? (string)$obj['parent_id'] : '2';
    $type = isset($parentMap[$parentId]) ? $parentMap[$parentId] : 'apartment';
    $rooms = !empty($obj['rooms']) ? (int)$obj['rooms'] : null;

    if ($type === 'apartment') {
        $label = $rooms ? ($rooms . '-кімн. квартира') : 'Квартира';
    } elseif ($type === 'house') {
        $label = $rooms ? ($rooms . '-кімн. будинок') : 'Будинок';
    } elseif ($type === 'commercial') {
        $label = $rooms ? ($rooms . '-кімн. приміщення') : 'Комерційне приміщення';
    } else {
        $label = "Об'єкт";
    }

    $street = isset($obj['street']) ? (string)$obj['street'] : '';
    $buildingPart = !empty($obj['building']) ? (', ' . $obj['building']) : '';
    $regionPart = !empty($obj['region']) ? (' (' . $obj['region'] . ')') : '';
    $title = preg_replace('/^, /', '', $label . ', ' . $street . $buildingPart . $regionPart);

    $locationParts = array();
    foreach (array('region', 'mregion', 'street', 'building') as $locKey) {
        if (isset($obj[$locKey]) && $obj[$locKey] !== '' && $obj[$locKey] !== null) {
            $locationParts[] = (string)$obj[$locKey];
        }
    }

    $geoParts = array();
    if ($street !== '') {
        $geoParts[] = $street;
    }
    if (!empty($obj['building'])) {
        $geoParts[] = (string)$obj['building'];
    }
    $geoParts[] = 'Харків';
    $geoParts[] = 'Україна';

    $images = (isset($obj['images']) && is_array($obj['images'])) ? array_values($obj['images']) : array();
    $agentPhones = (isset($obj['agent_phones']) && is_array($obj['agent_phones'])) ? array_values($obj['agent_phones']) : array();
    $sellType = isset($obj['sell_type']) ? (string)$obj['sell_type'] : '2';

    return array(
        'id' => isset($obj['id']) ? (string)$obj['id'] : '',
        'title' => $title,
        'price' => isset($obj['price']) ? (float)$obj['price'] : 0,
        'location' => implode(', ', $locationParts),
        'address_full' => implode(', ', $geoParts),
        'type' => $type,
        'deal' => ($sellType === '1') ? 'rent' : 'sale',
        'area' => !empty($obj['area']) ? (float)$obj['area'] : null,
        'area_live' => !empty($obj['area_live']) ? (float)$obj['area_live'] : null,
        'area_kitchen' => !empty($obj['area_kitchen']) ? (float)$obj['area_kitchen'] : null,
        'rooms' => $rooms,
        'floor' => !empty($obj['stage']) ? (int)$obj['stage'] : null,
        'floors_total' => !empty($obj['stages']) ? (int)$obj['stages'] : null,
        'description' => isset($obj['info']) ? (string)$obj['info'] : '',
        'image_url' => isset($images[0]) ? $images[0] : null,
        'images' => $images,
        'agent_phones' => $agentPhones,
        'featured' => false,
        'new_building' => false,
        'year_built' => !empty($obj['building_year']) ? (int)$obj['building_year'] : null,
        'state' => isset($obj['state']) ? $obj['state'] : null,
        'region' => isset($obj['region']) ? (string)$obj['region'] : '',
        'mregion' => isset($obj['mregion']) ? (string)$obj['mregion'] : '',
        'street' => $street,
        'building' => isset($obj['building']) ? (string)$obj['building'] : '',
        'source_url' => isset($obj['url']) ? $obj['url'] : null,
        'views' => isset($obj['views']) ? (int)$obj['views'] : 0,
        'date_edit' => isset($obj['date_edit']) ? (int)$obj['date_edit'] : 0,
        'eoselia' => (isset($obj['eoselia']) && ($obj['eoselia'] === '1' || $obj['eoselia'] === true)),
        'erecovery' => (isset($obj['erecovery']) && ($obj['erecovery'] === '1' || $obj['erecovery'] === true)),
        'tender' => (isset($obj['tender']) && ($obj['tender'] === '1' || $obj['tender'] === true)),
        'deposit' => (isset($obj['deposit']) && ($obj['deposit'] === '1' || $obj['deposit'] === true)),
        'is_sold' => (isset($obj['is_sold']) && ($obj['is_sold'] === '1' || $obj['is_sold'] === true)),
        'metro' => isset($obj['metro']) ? $obj['metro'] : null
    );
}

function kr_sort_objects($a, $b)
{
    if ($b['date_edit'] != $a['date_edit']) {
        return ($b['date_edit'] > $a['date_edit']) ? 1 : -1;
    }
    $idA = (int)$a['id'];
    $idB = (int)$b['id'];
    if ($idB === $idA) {
        return 0;
    }
    return ($idB > $idA) ? 1 : -1;
}

function kr_get_catalog_file($deal)
{
    $cacheDir = kr_get_cache_dir();
    $jsonFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_' . $deal . '.json';
    $lockFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_' . $deal . '.lock';

    $hasCache = is_file($jsonFile) && filesize($jsonFile) > 2;
    if ($hasCache && (time() - filemtime($jsonFile)) < 300) {
        return $jsonFile;
    }

    $lockFp = @fopen($lockFile, 'c+');
    if ($lockFp !== false) {
        if ($hasCache) {
            if (!@flock($lockFp, LOCK_EX | LOCK_NB)) {
                fclose($lockFp);
                return $jsonFile;
            }
        } else {
            @flock($lockFp, LOCK_EX);
            clearstatcache(true, $jsonFile);
            if (is_file($jsonFile) && filesize($jsonFile) > 2 && (time() - filemtime($jsonFile)) < 300) {
                @flock($lockFp, LOCK_UN);
                fclose($lockFp);
                return $jsonFile;
            }
        }
    }

    $sellType = ($deal === 'rent') ? '1' : (($deal === 'sale') ? '2' : null);

    try {
        $rawItems = kr_fetch_all_objects($sellType);
        if (count($rawItems) > 0) {
            $mapped = array_map('kr_map_object', $rawItems);
            usort($mapped, 'kr_sort_objects');

            $flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
            $json = json_encode($mapped, $flags);
            if (is_string($json)) {
                $tmpJson = $jsonFile . '.' . uniqid('', true);
                if (@file_put_contents($tmpJson, $json, LOCK_EX) !== false) {
                    @rename($tmpJson, $jsonFile);
                }
            }
        }
    } catch (Exception $e) {
        // Serve stale cache if available
    }

    if ($lockFp !== false) {
        @flock($lockFp, LOCK_UN);
        fclose($lockFp);
    }

    clearstatcache(true, $jsonFile);
    if (is_file($jsonFile) && filesize($jsonFile) > 2) {
        return $jsonFile;
    }

    throw new Exception('Failed to fetch catalog from upstream');
}

try {
    $idParam = isset($_GET['id']) ? preg_replace('/[^0-9A-Za-z_-]/', '', trim((string)$_GET['id'])) : '';

    if ($idParam !== '') {
        $needle = '"id":"' . $idParam . '"';
        $dealsToCheck = array('sale', 'rent');

        foreach ($dealsToCheck as $dealKey) {
            $candidate = kr_get_catalog_file($dealKey);
            $raw = @file_get_contents($candidate);
            if (!is_string($raw) || strpos($raw, $needle) === false) {
                continue;
            }
            $items = json_decode($raw, true);
            if (!is_array($items)) {
                continue;
            }
            foreach ($items as $item) {
                if (isset($item['id']) && (string)$item['id'] === $idParam) {
                    header('Content-Type: application/json; charset=utf-8');
                    header('Cache-Control: public, max-age=300, stale-while-revalidate=3600');
                    $flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
                    echo json_encode($item, $flags);
                    exit;
                }
            }
        }

        kr_send_json_status(404, array('error' => 'Not found'));
    }

    $dealParam = isset($_GET['deal']) ? (string)$_GET['deal'] : 'sale';
    $deal = in_array($dealParam, array('sale', 'rent', 'all'), true) ? $dealParam : 'sale';
    $jsonFile = kr_get_catalog_file($deal);

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=300, stale-while-revalidate=3600');
    readfile($jsonFile);
} catch (Exception $e) {
    kr_send_json_status(500, array('error' => $e->getMessage()));
}
