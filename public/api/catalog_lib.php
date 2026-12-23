<?php

function kr_get_secrets()
{
    static $cachedSecrets = null;
    if ($cachedSecrets !== null) {
        return $cachedSecrets;
    }
    $secretsFile = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'secrets.php';
    $secrets = is_file($secretsFile) ? require $secretsFile : array();
    $cachedSecrets = is_array($secrets) ? $secrets : array();
    return $cachedSecrets;
}

function kr_get_api_key()
{
    static $cachedKey = null;
    if ($cachedKey !== null) {
        return $cachedKey;
    }
    $secrets = kr_get_secrets();
    $val = '';
    if (isset($secrets['novostoy_api_key'])) {
        $val = (string)$secrets['novostoy_api_key'];
    } elseif (getenv('NOVOSTOY_API_KEY') !== false) {
        $val = (string)getenv('NOVOSTOY_API_KEY');
    }
    $cachedKey = trim($val);
    return $cachedKey;
}

function kr_find_ca_bundle()
{
    static $cachedBundle = null;
    if ($cachedBundle !== null) {
        return $cachedBundle;
    }
    $candidates = array(
        '/etc/ssl/certs/ca-certificates.crt',
        '/etc/pki/tls/certs/ca-bundle.crt',
        '/etc/ssl/ca-bundle.pem',
        '/etc/ssl/cert.pem'
    );
    foreach ($candidates as $path) {
        if (@is_file($path) && @is_readable($path)) {
            $cachedBundle = $path;
            return $cachedBundle;
        }
    }
    $cachedBundle = '';
    return $cachedBundle;
}

function kr_allow_insecure_ssl_fallback($secrets = null)
{
    $cfg = is_array($secrets) ? $secrets : kr_get_secrets();
    return !empty($cfg['allow_insecure_ssl_fallback']);
}

function kr_apply_curl_ssl($ch, $verifySsl)
{
    $shouldVerify = (bool)$verifySsl;
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, $shouldVerify);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, $shouldVerify ? 2 : 0);
    if ($shouldVerify) {
        $caPath = kr_find_ca_bundle();
        if ($caPath !== '') {
            curl_setopt($ch, CURLOPT_CAINFO, $caPath);
        }
    }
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

function kr_rent_price_edges()
{
    return array(6000, 10000, 15000, 25000);
}

function kr_room_subfilters()
{
    return array(
        array('rooms' => '0'),
        array('rooms' => '1'),
        array('rooms' => '2'),
        array('rooms' => '3'),
        array('rooms' => '4'),
        array('rooms' => '5'),
        array('rooms' => '6'),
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

    if ($min >= $max) {
        return array(
            array('min' => $min, 'max' => $max, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
        );
    }

    $prices = array();
    foreach ($items as $item) {
        $p = isset($item['price']) ? (float)$item['price'] : -1.0;
        if ($p >= $min && $p <= $max) {
            $prices[] = $p;
        }
    }
    sort($prices, SORT_NUMERIC);

    $pCount = count($prices);
    $maxLow = round($max - 0.01, 2);
    $split = null;

    if ($pCount > 0) {
        $median = (float)$prices[(int)floor($pCount / 2)];
        if ($median >= $min && $median < $max) {
            $split = $median;
        } elseif ($median >= $max) {
            $firstPrice = (float)$prices[0];
            if ($firstPrice > $min && $firstPrice < $max) {
                $split = round($firstPrice - 0.01, 2);
            } else {
                $split = $maxLow;
            }
        }
    }

    if ($split === null || $split < $min || $split >= $max) {
        $split = floor((($min + $max) / 2.0) * 100) / 100.0;
    }
    if ($split < $min) {
        $split = $min;
    }
    if ($split > $maxLow) {
        $split = $maxLow;
    }

    $nextMin = round($split + 0.01, 2);
    if ($nextMin > $max) {
        $nextMin = $max;
    }

    return array(
        array('min' => $min, 'max' => $split, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure),
        array('min' => $nextMin, 'max' => $max, 'extra' => array(), 'hasSubdivided' => false, 'retries' => 0, 'insecureRetry' => $insecure)
    );
}

function kr_post_stream($url, $body, $verifySsl)
{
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
    $raw = @file_get_contents($url, false, $ctx);
    return is_string($raw) ? $raw : null;
}

function kr_fetch_all_objects($sellType)
{
    $apiKey = kr_get_api_key();
    if ($apiKey === '') {
        throw new Exception('API key is not configured');
    }

    $secrets = kr_get_secrets();
    $allowInsecureFallback = kr_allow_insecure_ssl_fallback($secrets);
    $apiUrl = 'https://novostoy.com.ua/api/json/getObjects';
    $edges = ($sellType === '1') ? kr_rent_price_edges() : kr_sale_price_edges();
    $queue = kr_build_price_ranges($edges);
    $subfilters = kr_room_subfilters();
    $results = array();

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
            if ($rawBody === null && $allowInsecureFallback) {
                $rawBody = kr_post_stream($apiUrl, $body, false);
            } elseif ($rawBody === null) {
                @error_log('[catalog_lib.php] TLS stream request failed without insecure fallback');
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
                CURLOPT_HTTPHEADER => array(
                    'Content-Type: application/json',
                    'Accept: application/json'
                ),
                CURLOPT_TIMEOUT => 20,
                CURLOPT_CONNECTTIMEOUT => 8
            ));
            kr_apply_curl_ssl($ch, $verifySsl);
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

            if ($curlErr === 60 || $curlErr === 77) {
                if ($allowInsecureFallback && empty($range['insecureRetry'])) {
                    $disableSslVerify = true;
                    $range['insecureRetry'] = true;
                    $queue[] = $range;
                    continue;
                }
                @error_log('[catalog_lib.php] TLS verification failed (cURL errno ' . $curlErr . ')');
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
    $isHouse = ($type === 'house');
    $safeBuilding = (!$isHouse && !empty($obj['building'])) ? trim((string)$obj['building']) : '';
    $buildingPart = ($safeBuilding !== '') ? (', ' . $safeBuilding) : '';
    $regionPart = !empty($obj['region']) ? (' (' . $obj['region'] . ')') : '';
    $title = preg_replace('/^, /', '', $label . ', ' . $street . $buildingPart . $regionPart);

    $locationParts = array();
    foreach (array('region', 'mregion', 'street') as $locKey) {
        if (isset($obj[$locKey]) && $obj[$locKey] !== '' && $obj[$locKey] !== null) {
            $locationParts[] = (string)$obj[$locKey];
        }
    }
    if ($safeBuilding !== '') {
        $locationParts[] = $safeBuilding;
    }

    $geoParts = array();
    if ($street !== '') {
        $geoParts[] = $street;
    }
    if ($safeBuilding !== '') {
        $geoParts[] = $safeBuilding;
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
        'building' => $safeBuilding,
        'source_url' => null,
        'views' => 0,
        'date_edit' => isset($obj['date_edit']) ? (int)$obj['date_edit'] : 0,
        'eoselia' => (isset($obj['eoselia']) && ($obj['eoselia'] === '1' || $obj['eoselia'] === true)),
        'erecovery' => (isset($obj['erecovery']) && ($obj['erecovery'] === '1' || $obj['erecovery'] === true)),
        'tender' => (isset($obj['tender']) && ($obj['tender'] === '1' || $obj['tender'] === true)),
        'deposit' => (isset($obj['deposit']) && ($obj['deposit'] === '1' || $obj['deposit'] === true)),
        'is_sold' => (isset($obj['is_sold']) && ($obj['is_sold'] === '1' || $obj['is_sold'] === true)),
        'metro' => isset($obj['metro']) ? $obj['metro'] : null
    );
}

function kr_get_data_dir()
{
    $dataDir = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'data';
    if (!is_dir($dataDir)) {
        @mkdir($dataDir, 0755, true);
    }
    if (is_dir($dataDir) && is_writable($dataDir)) {
        return $dataDir;
    }
    return kr_get_cache_dir();
}

function kr_load_views_map()
{
    $storeFile = kr_get_data_dir() . DIRECTORY_SEPARATOR . 'views_store.json';
    if (!is_file($storeFile)) {
        return array();
    }
    $raw = @file_get_contents($storeFile);
    if (!is_string($raw) || $raw === '') {
        return array();
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : array();
}

function kr_get_object_views($rawId)
{
    $idParam = trim((string)$rawId);
    if (!preg_match('/^[1-9][0-9]{0,9}$/', $idParam)) {
        return 0;
    }
    $map = kr_load_views_map();
    return isset($map[$idParam]) ? (int)$map[$idParam] : 0;
}

function kr_is_trusted_proxy_ip($ip)
{
    if ($ip === '127.0.0.1' || $ip === '::1') {
        return true;
    }
    if (function_exists('filter_var')) {
        return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false
            && filter_var($ip, FILTER_VALIDATE_IP) !== false;
    }
    return false;
}

function kr_get_client_ip()
{
    $remoteIp = isset($_SERVER['REMOTE_ADDR']) ? trim((string)$_SERVER['REMOTE_ADDR']) : '0.0.0.0';
    if (kr_is_trusted_proxy_ip($remoteIp)) {
        if (!empty($_SERVER['HTTP_X_REAL_IP'])) {
            $realIp = trim((string)$_SERVER['HTTP_X_REAL_IP']);
            if (function_exists('filter_var') && filter_var($realIp, FILTER_VALIDATE_IP) !== false) {
                return $realIp;
            }
        }
        if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
            $parts = explode(',', (string)$_SERVER['HTTP_X_FORWARDED_FOR']);
            $first = trim($parts[0]);
            if (function_exists('filter_var') && filter_var($first, FILTER_VALIDATE_IP) !== false) {
                return $first;
            }
        }
    }
    return $remoteIp;
}

function kr_is_allowed_origin()
{
    if (empty($_SERVER['HTTP_ORIGIN'])) {
        return true;
    }
    $originHost = parse_url((string)$_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $originHost = is_string($originHost) ? strtolower($originHost) : '';
    $allowedOrigins = array('kharkov-realter.com.ua', 'www.kharkov-realter.com.ua', 'localhost', '127.0.0.1');
    return in_array($originHost, $allowedOrigins, true);
}

function kr_increment_object_view($rawId)
{
    $idParam = trim((string)$rawId);
    if (!preg_match('/^[1-9][0-9]{0,9}$/', $idParam)) {
        return 0;
    }

    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? (string)$_SERVER['HTTP_USER_AGENT'] : '';
    if ($ua === '' || preg_match('/bot|crawl|spider|slurp|telegram|whatsapp|viber|facebookexternalhit|preview|headless|curl|wget|python/i', $ua)) {
        return kr_get_object_views($idParam);
    }

    $dataDir = kr_get_data_dir();
    $storeFile = $dataDir . DIRECTORY_SEPARATOR . 'views_store.json';
    $dedupFile = $dataDir . DIRECTORY_SEPARATOR . 'views_dedup.json';
    $lockFile = $dataDir . DIRECTORY_SEPARATOR . 'views_store.lock';

    $lockFp = @fopen($lockFile, 'c+');
    if ($lockFp !== false) {
        @flock($lockFp, LOCK_EX);
    }

    $viewsMap = array();
    if (is_file($storeFile)) {
        $rawViews = @file_get_contents($storeFile);
        $parsedViews = is_string($rawViews) ? json_decode($rawViews, true) : null;
        if (is_array($parsedViews)) {
            $viewsMap = $parsedViews;
        }
    }

    $dedupMap = array();
    if (is_file($dedupFile)) {
        $rawDedup = @file_get_contents($dedupFile);
        $parsedDedup = is_string($rawDedup) ? json_decode($rawDedup, true) : null;
        if (is_array($parsedDedup)) {
            $dedupMap = $parsedDedup;
        }
    }

    $now = time();
    $ttlWindow = 21600; // 6 hours deduplication per unique visitor per object
    $cleanDedup = array();
    foreach ($dedupMap as $dk => $ts) {
        if (($now - (int)$ts) < $ttlWindow) {
            $cleanDedup[$dk] = (int)$ts;
        }
    }

    $visitorHash = substr(sha1(kr_get_client_ip() . '|' . $ua), 0, 16);
    $dedupKey = $idParam . ':' . $visitorHash;

    $currentCount = isset($viewsMap[$idParam]) ? (int)$viewsMap[$idParam] : 0;
    if (!isset($cleanDedup[$dedupKey])) {
        $currentCount++;
        $viewsMap[$idParam] = $currentCount;
        $cleanDedup[$dedupKey] = $now;

        $tmpStore = $storeFile . '.' . uniqid('', true);
        if (@file_put_contents($tmpStore, json_encode($viewsMap), LOCK_EX) !== false) {
            @rename($tmpStore, $storeFile);
        }

        $tmpDedup = $dedupFile . '.' . uniqid('', true);
        if (@file_put_contents($tmpDedup, json_encode($cleanDedup), LOCK_EX) !== false) {
            @rename($tmpDedup, $dedupFile);
        }
    }

    if ($lockFp !== false) {
        @flock($lockFp, LOCK_UN);
        fclose($lockFp);
    }

    return $currentCount;
}

function kr_sort_objects($a, $b)
{
    $dateA = isset($a['date_edit']) ? (int)$a['date_edit'] : 0;
    $dateB = isset($b['date_edit']) ? (int)$b['date_edit'] : 0;
    if ($dateB !== $dateA) {
        return ($dateB > $dateA) ? 1 : -1;
    }
    $idA = (int)$a['id'];
    $idB = (int)$b['id'];
    if ($idB === $idA) {
        return 0;
    }
    return ($idB > $idA) ? 1 : -1;
}

function kr_get_catalog_file($deal, $ttlSeconds = 300)
{
    $cacheDir = kr_get_cache_dir();
    $jsonFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $deal . '.json';
    $lockFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $deal . '.lock';
    $ttl = (int)$ttlSeconds;

    $hasCache = is_file($jsonFile) && filesize($jsonFile) > 2;
    if ($hasCache && (time() - filemtime($jsonFile)) < $ttl) {
        return $jsonFile;
    }

    $lockFp = @fopen($lockFile, 'c+');
    if ($lockFp !== false) {
        if ($hasCache && $ttl >= 300) {
            if (!@flock($lockFp, LOCK_EX | LOCK_NB)) {
                fclose($lockFp);
                return $jsonFile;
            }
        } else {
            @flock($lockFp, LOCK_EX);
            clearstatcache(true, $jsonFile);
            if (is_file($jsonFile) && filesize($jsonFile) > 2 && (time() - filemtime($jsonFile)) < $ttl) {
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
            $viewsMap = kr_load_views_map();
            if (count($viewsMap) > 0) {
                $mCount = count($mapped);
                for ($mi = 0; $mi < $mCount; $mi++) {
                    $oid = $mapped[$mi]['id'];
                    if (isset($viewsMap[$oid])) {
                        $mapped[$mi]['views'] = (int)$viewsMap[$oid];
                    }
                }
            }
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

function kr_load_subtype_keywords()
{
    static $cachedKeywords = null;
    if ($cachedKeywords !== null) {
        return $cachedKeywords;
    }
    $cachedKeywords = array();
    $file = dirname(__FILE__) . DIRECTORY_SEPARATOR . 'subtype_keywords.json';
    if (!is_file($file)) {
        return $cachedKeywords;
    }
    $list = json_decode((string)@file_get_contents($file), true);
    if (!is_array($list)) {
        return $cachedKeywords;
    }
    $seen = array();
    foreach ($list as $keyword) {
        if (is_string($keyword)) {
            $kwLower = trim(kr_lower_text($keyword));
            if ($kwLower !== '' && !isset($seen[$kwLower])) {
                $seen[$kwLower] = true;
                $cachedKeywords[] = $kwLower;
            }
        }
    }
    return $cachedKeywords;
}

function kr_lower_text($text)
{
    if (function_exists('mb_strtolower')) {
        return mb_strtolower((string)$text, 'UTF-8');
    }
    return strtolower((string)$text);
}

function kr_plain_snippet($html, $maxChars)
{
    $text = preg_replace('/<(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/i', ' ', (string)$html);
    $text = strip_tags((string)$text);
    $text = html_entity_decode($text, ENT_QUOTES, 'UTF-8');
    $text = preg_replace('/\s+/u', ' ', $text);
    if (!is_string($text)) {
        return '';
    }
    $text = trim($text);
    if ($text === '') {
        return '';
    }
    // UTF-8 safe cut without relying on mbstring
    if (preg_match('/^.{0,' . (int)$maxChars . '}/us', $text, $match)) {
        return $match[0];
    }
    return '';
}

// List-view item: short plain description, first photo only, precomputed subtype keyword hits
function kr_build_lite_item($item, $keywords)
{
    $images = (isset($item['images']) && is_array($item['images'])) ? array_values($item['images']) : array();
    $rawDescription = isset($item['description']) ? (string)$item['description'] : '';
    $title = isset($item['title']) ? (string)$item['title'] : '';
    $haystack = kr_lower_text($title . ' ' . $rawDescription);

    $matched = array();
    foreach ($keywords as $keyword) {
        if (strpos($haystack, $keyword) !== false) {
            $matched[] = $keyword;
        }
    }

    $item['description'] = kr_plain_snippet($rawDescription, 240);
    $item['images'] = count($images) > 0 ? array($images[0]) : array();
    $item['images_count'] = count($images);
    $item['kw'] = implode('|', $matched);
    $item['_lite'] = true;
    return $item;
}

function kr_get_catalog_lite_file($deal)
{
    $fullFile = kr_get_catalog_file($deal);
    $cacheDir = kr_get_cache_dir();
    $liteFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $deal . '_lite.json';

    clearstatcache(true, $liteFile);
    $fullMtime = (int)@filemtime($fullFile);
    if (is_file($liteFile) && filesize($liteFile) > 2 && (int)@filemtime($liteFile) >= $fullMtime) {
        return $liteFile;
    }

    $lockFile = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $deal . '_lite.lock';
    $lockFp = @fopen($lockFile, 'c+');
    if ($lockFp !== false && !@flock($lockFp, LOCK_EX | LOCK_NB)) {
        fclose($lockFp);
        return (is_file($liteFile) && filesize($liteFile) > 2) ? $liteFile : $fullFile;
    }

    $result = $fullFile;
    $raw = @file_get_contents($fullFile);
    $items = is_string($raw) ? json_decode($raw, true) : null;
    unset($raw);

    if (is_array($items)) {
        $keywords = kr_load_subtype_keywords();
        $count = count($items);
        for ($i = 0; $i < $count; $i++) {
            if (is_array($items[$i])) {
                $items[$i] = kr_build_lite_item($items[$i], $keywords);
            }
        }
        $flags = defined('JSON_UNESCAPED_UNICODE') ? JSON_UNESCAPED_UNICODE : 0;
        $json = json_encode($items, $flags);
        unset($items);
        if (is_string($json) && $json !== '') {
            $tmpLite = $liteFile . '.' . uniqid('', true);
            if (@file_put_contents($tmpLite, $json, LOCK_EX) !== false && @rename($tmpLite, $liteFile)) {
                @touch($liteFile, max(time(), $fullMtime));
                $result = $liteFile;
            } else {
                @unlink($tmpLite);
            }
        }
    }

    if ($lockFp !== false) {
        @flock($lockFp, LOCK_UN);
        fclose($lockFp);
    }

    return $result;
}

function kr_search_json_file_for_id($jsonFile, $idParam)
{
    if (!is_file($jsonFile)) {
        return null;
    }
    $raw = @file_get_contents($jsonFile);
    $needle = '"id":"' . $idParam . '"';
    if (!is_string($raw) || strpos($raw, $needle) === false) {
        return null;
    }
    $items = json_decode($raw, true);
    if (!is_array($items)) {
        return null;
    }
    foreach ($items as $item) {
        if (isset($item['id']) && (string)$item['id'] === $idParam) {
            if (isset($item['type']) && $item['type'] === 'house' && !empty($item['building'])) {
                $oldB = (string)$item['building'];
                $item['building'] = '';
                if (!empty($item['street']) && !empty($item['title'])) {
                    $item['title'] = str_replace($item['street'] . ', ' . $oldB, $item['street'], (string)$item['title']);
                }
                if (!empty($item['street']) && !empty($item['location'])) {
                    $item['location'] = str_replace($item['street'] . ', ' . $oldB, $item['street'], (string)$item['location']);
                }
            }
            $item['source_url'] = null;
            $item['views'] = kr_get_object_views($idParam);
            return $item;
        }
    }
    return null;
}

function kr_find_object_by_id($rawId)
{
    $idParam = preg_replace('/[^0-9A-Za-z_-]/', '', trim((string)$rawId));
    if ($idParam === '') {
        return null;
    }

    $cacheDir = kr_get_cache_dir();
    $deals = array('sale', 'rent');

    // Fast path: check existing cached JSON files on disk immediately (0 network calls)
    foreach ($deals as $dealKey) {
        $v4File = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v4_' . $dealKey . '.json';
        $hitV4 = kr_search_json_file_for_id($v4File, $idParam);
        if (is_array($hitV4)) {
            return $hitV4;
        }
        $v3File = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v3_' . $dealKey . '.json';
        $hitV3 = kr_search_json_file_for_id($v3File, $idParam);
        if (is_array($hitV3)) {
            return $hitV3;
        }
        $v2File = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_v2_' . $dealKey . '.json';
        $hit = kr_search_json_file_for_id($v2File, $idParam);
        if (is_array($hit)) {
            return $hit;
        }
        $v1File = $cacheDir . DIRECTORY_SEPARATOR . 'catalog_' . $dealKey . '.json';
        $hitLegacy = kr_search_json_file_for_id($v1File, $idParam);
        if (is_array($hitLegacy)) {
            return $hitLegacy;
        }
    }

    // Slow path: warm or refresh cache (if older than 45s) for newly added objects
    foreach ($deals as $dealKey) {
        try {
            $freshFile = kr_get_catalog_file($dealKey, 45);
            $hit = kr_search_json_file_for_id($freshFile, $idParam);
            if (is_array($hit)) {
                return $hit;
            }
        } catch (Exception $e) {
            continue;
        }
    }

    return null;
}
