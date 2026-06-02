<?php
/**
 * utils.php
 * -----------------------------------------------------------------------------
 * Kleine, harte Helper ohne Framework-Abhängigkeit.
 */

declare(strict_types=1);

function bc_now_ms(): int { return (int) floor(microtime(true) * 1000); }

function bc_client_ip(): string
{
    $candidates = [$_SERVER['HTTP_CF_CONNECTING_IP'] ?? '', $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '', $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'];
    foreach ($candidates as $raw) {
        $ip = trim(explode(',', (string) $raw)[0]);
        if (filter_var($ip, FILTER_VALIDATE_IP)) return $ip;
    }
    return '0.0.0.0';
}

function bc_is_local_request(): bool
{
    $ip = bc_client_ip();
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    return in_array($ip, ['127.0.0.1', '::1'], true) || str_starts_with($host, 'localhost') || str_starts_with($host, '127.0.0.1');
}

function bc_json_input(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}


function bc_player_name_max_len(): int { return 12; }

function bc_clean_player_name(mixed $value, string $fallback = 'Grower'): string
{
    $max = bc_player_name_max_len();
    $name = bc_clean_string($value, $max + 8);
    $name = preg_replace('/\s*#\s*\d{4,8}\s*$/u', '', $name) ?? '';
    $name = trim(preg_replace('/\s+/u', ' ', $name) ?? $name);
    if (function_exists('mb_substr')) {
        $name = mb_substr($name, 0, $max, 'UTF-8');
    } else {
        $name = substr($name, 0, $max);
    }
    return $name !== '' ? $name : $fallback;
}

function bc_clean_string(mixed $value, int $max = 80): string
{
    $value = trim((string) $value);
    $value = preg_replace('/[^\pL\pN _\-.#@()+]/u', '', $value) ?? '';
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max, 'UTF-8');
    }
    return substr($value, 0, $max);
}

function bc_int(mixed $value, int $min, int $max, int $default = 0): int
{
    if (!is_numeric($value)) return $default;
    $n = (int) $value;
    return max($min, min($max, $n));
}

function bc_random_hex(int $bytes = 16): string { return bin2hex(random_bytes($bytes)); }

function bc_hmac(array|string $payload, string $secret): string
{
    $data = is_array($payload) ? json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) : $payload;
    return hash_hmac('sha256', (string) $data, $secret);
}


function bc_client_version_value(array $payload = []): string
{
    $header = $_SERVER['HTTP_X_BCBSDC_CLIENT_VERSION'] ?? '';
    return bc_clean_string($payload['clientVersion'] ?? $header ?? 'unknown', 40);
}

function bc_version_number(string $version): int
{
    /**
     * Accepts values such as "1.3.10", "BCBSDC2-1.3.10", "1.3", and
     * old integer-like build suffixes. Patch digits matter for submit gating;
     * 1.3.8 must no longer pass a 1.3.10 minimum.
     */
    if (preg_match('/(\d+)\.(\d+)(?:\.(\d+))?/', $version, $m)) {
        $major = (int)$m[1];
        $minor = (int)$m[2];
        $patch = isset($m[3]) ? (int)$m[3] : 0;
        return ($major * 1000000) + ($minor * 1000) + $patch;
    }
    if (preg_match('/(\d+)$/', $version, $m)) return (int)$m[1];
    return 0;
}

function bc_require_submit_client_version(array $payload = []): void
{
    $cfg = $GLOBALS['BC_CONFIG'] ?? [];
    $client = bc_client_version_value($payload);
    $min = (string)($cfg['client_version_min_submit'] ?? '0.0000');
    $isDev = stripos($client, 'dev') !== false || stripos($client, 'debug') !== false;

    if ($isDev && empty($cfg['allow_dev_score_submit']) && !bc_is_local_request()) {
        bc_log_security('version_gate_dev_rejected', ['clientVersion' => $client, 'min' => $min]);
        bc_error('Client version not allowed for score submit', 426, [
            'code' => 'client_version_rejected',
            'clientVersion' => $client,
            'minClientVersion' => $min,
        ]);
    }

    if (bc_version_number($client) < bc_version_number($min)) {
        bc_log_security('version_gate_old_rejected', ['clientVersion' => $client, 'min' => $min]);
        bc_error('Client version too old for score submit', 426, [
            'code' => 'client_version_too_old',
            'clientVersion' => $client,
            'minClientVersion' => $min,
        ]);
    }
}

function bc_highscore_soft_reject_payload(string $message, string $code = 'score_not_publishable', array $extra = []): array
{
    return array_merge([
        'ok' => true,
        'accepted' => false,
        'published' => false,
        'global' => false,
        'localOnly' => true,
        'verified' => false,
        'queued' => false,
        'code' => $code,
        'error' => $message,
        'message' => $message,
        'createdAt' => bc_now_ms(),
    ], $extra);
}


function bc_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function bc_error(string $message, int $status = 400, array $extra = []): never
{
    bc_response(['ok' => false, 'error' => $message] + $extra, $status);
}

function bc_route_path(): string
{
    $uri = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';
    $script = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? ''));
    if ($script !== '' && str_starts_with($uri, $script)) {
        $path = substr($uri, strlen($script));
        return $path === '' ? '/' : $path;
    }
    return $uri;
}

function bc_method(): string { return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')); }

function bc_hash_value(string $value, string $scope = 'general'): string
{
    $secret = (string) (($GLOBALS['BC_CONFIG']['secret'] ?? '') ?: 'local-dev-secret');
    return hash_hmac('sha256', $scope . '|' . $value, $secret);
}

function bc_client_ip_hash(): string
{
    return bc_hash_value(bc_client_ip(), 'ip');
}

function bc_user_agent_hash(): string
{
    return bc_hash_value((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 'ua');
}

function bc_bearer_token(): string
{
    $header = (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $header = (string) ($headers['Authorization'] ?? $headers['authorization'] ?? '');
    }

    if (preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) {
        return trim($m[1]);
    }

    return '';
}
