<?php
/** Header, Origin-Prüfung, Request-Limits und Basis-Hardening. */
declare(strict_types=1);

function bc_apply_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
}

function bc_normalize_origin(string $origin): string
{
    $parts = parse_url(trim($origin));
    if (!is_array($parts) || empty($parts['scheme']) || empty($parts['host'])) return '';
    $scheme = strtolower((string)$parts['scheme']);
    if ($scheme !== 'http' && $scheme !== 'https') return '';
    $host = strtolower((string)$parts['host']);
    $port = isset($parts['port']) ? ':' . (int)$parts['port'] : '';
    return $scheme . '://' . $host . $port;
}

function bc_request_origin_candidates(): array
{
    $host = strtolower(trim((string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? '')));
    if ($host === '') return [];

    $https = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || strtolower((string)($_SERVER['REQUEST_SCHEME'] ?? '')) === 'https';

    $scheme = $https ? 'https' : 'http';
    $candidates = [$scheme . '://' . $host];

    // Reverse proxies sometimes do not pass HTTPS metadata to PHP. Allow the
    // same host on the alternate scheme as same-origin, but never a different host.
    $candidates[] = ($scheme === 'https' ? 'http' : 'https') . '://' . $host;

    return array_values(array_unique(array_map('bc_normalize_origin', $candidates)));
}

function bc_is_same_origin_request(string $origin): bool
{
    $normalized = bc_normalize_origin($origin);
    if ($normalized === '') return false;
    return in_array($normalized, bc_request_origin_candidates(), true);
}

function bc_origin_allowed(string $origin, array $config): bool
{
    if ($origin === '') return false;
    if (bc_is_same_origin_request($origin)) return true;

    $normalized = bc_normalize_origin($origin);
    $allowed = array_map(static fn($item) => bc_normalize_origin((string)$item), is_array($config['allowed_origins'] ?? null) ? $config['allowed_origins'] : []);
    if ($normalized !== '' && in_array($normalized, $allowed, true)) return true;

    return empty($config['production']) && bc_is_local_request();
}

function bc_apply_cors(): void
{
    $config = $GLOBALS['BC_CONFIG'];
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && bc_origin_allowed($origin, $config)) {
        header('Access-Control-Allow-Origin: ' . bc_normalize_origin($origin));
        header('Vary: Origin');
        header('Access-Control-Allow-Credentials: true');
    }
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Admin-Token, X-Admin-Password, X-Requested-With, X-BCBSDC-Client, X-BCBSDC-Client-Version, X-BCBSDC-Client-Time');
    if (bc_method() === 'OPTIONS') { http_response_code(204); exit; }
}

function bc_require_origin(): void
{
    $config = $GLOBALS['BC_CONFIG'];
    if (!$config['production'] && bc_is_local_request()) return;
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin === '') return;
    if (!bc_origin_allowed($origin, $config)) {
        bc_log_security('blocked_origin', ['origin' => $origin, 'host' => ($_SERVER['HTTP_HOST'] ?? '')]);
        bc_error('Origin not allowed', 403);
    }
}

function bc_rate_limit_sql(string $bucket, array $limit): bool
{
    if (!function_exists('bc_storage_sql_mode') || !bc_storage_sql_mode()) return false;
    if (!function_exists('bc_sql_db')) {
        $core = __DIR__ . '/sql_runtime/core.php';
        if (is_file($core)) require_once $core;
    }
    if (!function_exists('bc_sql_enabled') || !bc_sql_enabled() || !function_exists('bc_sql_db')) return false;

    $window = max(1, (int)($limit['window'] ?? 60));
    $max = max(1, (int)($limit['max'] ?? 60));
    $nowMs = function_exists('bc_now_ms') ? bc_now_ms() : (int)floor(microtime(true) * 1000);
    $windowMs = $window * 1000;
    $windowStartMs = $nowMs - ($nowMs % $windowMs);
    $bucketKey = hash('sha256', $bucket . '|' . bc_client_ip_hash() . '|' . bc_user_agent_hash());

    $pdo = bc_sql_db();
    $stmt = $pdo->prepare(
        "INSERT INTO rate_limits (bucket_key, endpoint, hits, window_start_ms, last_hit_ms)
         VALUES (:bucket_key, :endpoint, 1, :window_start_ms, :last_hit_ms)
         ON DUPLICATE KEY UPDATE
           hits = IF(window_start_ms = :same_window_start_ms, hits + 1, 1),
           window_start_ms = :new_window_start_ms,
           last_hit_ms = :new_last_hit_ms"
    );
    $stmt->execute([
        ':bucket_key' => $bucketKey,
        ':endpoint' => $bucket,
        ':window_start_ms' => $windowStartMs,
        ':last_hit_ms' => $nowMs,
        ':same_window_start_ms' => $windowStartMs,
        ':new_window_start_ms' => $windowStartMs,
        ':new_last_hit_ms' => $nowMs,
    ]);

    $stmt = $pdo->prepare('SELECT hits, window_start_ms FROM rate_limits WHERE bucket_key = :bucket_key AND endpoint = :endpoint LIMIT 1');
    $stmt->execute([':bucket_key' => $bucketKey, ':endpoint' => $bucket]);
    $row = $stmt->fetch();
    $hits = (int)($row['hits'] ?? 0);
    if ($hits > $max) {
        bc_log_security('rate_limited_sql', ['bucket' => $bucket, 'hits' => $hits]);
        $retryAfter = max(1, (int)ceil((($windowStartMs + $windowMs) - $nowMs) / 1000));
        bc_error('Rate limit exceeded', 429, ['retryAfter' => $retryAfter]);
    }
    return true;
}

function bc_rate_limit(string $bucket): void
{
    $config = $GLOBALS['BC_CONFIG'];
    $limit = $config['rate_limits'][$bucket] ?? ['window' => 60, 'max' => 60];

    if (function_exists('bc_storage_sql_mode') && bc_storage_sql_mode()) {
        try {
            if (bc_rate_limit_sql($bucket, $limit)) return;
        } catch (Throwable $e) {
            bc_log_security('rate_limit_sql_error', ['bucket' => $bucket, 'error' => $e->getMessage()]);
            // r22: SQL-Ausfall darf die oeffentliche Highscore-Anzeige nicht hart
            // mit HTTP 500 brechen. Wenn server/data schreibbar ist, faellt der
            // Limiter auch in Production auf denselben JSON-Limiter zurueck.
            // Ungeschuetzt laeuft der Endpoint damit weiterhin nicht.
            if (!empty($config['production']) && (!function_exists('bc_storage_ensure_dir') || !bc_storage_ensure_dir(false))) {
                bc_error('Rate limit unavailable', 500, ['code' => 'rate_limit_sql_unavailable']);
            }
        }
        // SQL deployments without a writable JSON cache must not silently run
        // unprotected in production. In non-production, fall through to JSON if available.
        if (function_exists('bc_storage_ensure_dir') && !bc_storage_ensure_dir(false)) return;
    }

    $ipHash = bc_client_ip_hash();
    $now = time();
    $window = (int) $limit['window'];
    $max = (int) $limit['max'];
    $key = hash('sha256', $bucket . '|' . $ipHash);
    bc_storage_transaction('rate', function (array $data) use ($key, $now, $window, $max, $bucket) {
        $items = $data['items'] ?? [];
        $items = array_filter($items, fn($row) => is_array($row) && (($row['resetAt'] ?? 0) > $now));
        $row = $items[$key] ?? ['count' => 0, 'resetAt' => $now + $window, 'bucket' => $bucket];
        if (($row['resetAt'] ?? 0) <= $now) $row = ['count' => 0, 'resetAt' => $now + $window, 'bucket' => $bucket];
        $row['count'] = (int) ($row['count'] ?? 0) + 1;
        $items[$key] = $row;
        $data['items'] = $items;
        if ($row['count'] > $max) {
            bc_log_security('rate_limited', ['bucket' => $bucket]);
            bc_storage_write('rate', $data);
            bc_error('Rate limit exceeded', 429, ['retryAfter' => max(1, ($row['resetAt'] ?? $now + $window) - $now)]);
        }
        return $data;
    });
}

function bc_require_method(string $method): void
{
    if (bc_method() !== strtoupper($method)) bc_error('Method not allowed', 405);
}
