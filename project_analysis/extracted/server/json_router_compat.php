<?php
/**
 * json_router_compat.php
 * -----------------------------------------------------------------------------
 * Compatibility handlers for JSON storage mode.
 *
 * Keeps the JSON router surface aligned with the SQL router for endpoints that
 * are otherwise implemented only in sql_runtime.php.
 */
declare(strict_types=1);

if (basename((string) ($_SERVER['SCRIPT_NAME'] ?? '')) !== 'api.php') {
    return;
}

$bcJsonCompatPath = rtrim(bc_route_path(), '/') ?: '/';
$bcJsonCompatHandledPaths = [
    '/api/runs/end', '/runs/end',
    '/api/runs/ping', '/runs/ping',
    '/api/runs/abort', '/runs/abort',
    '/api/events/log', '/events/log', '/api/log/event',
    '/api/badges/list', '/badges/list',
];

if (!in_array($bcJsonCompatPath, $bcJsonCompatHandledPaths, true)) {
    return;
}

if (bc_sql_enabled()) {
    try {
        bc_sql_db()->query('SELECT 1');
        return;
    } catch (Throwable $e) {
        bc_log_security('sql_runtime_fallback_json_compat', [
            'path' => $bcJsonCompatPath,
            'message' => $e->getMessage(),
        ]);
    }
}

function bc_json_compat_path_is(string $path, array $candidates): bool
{
    return in_array($path, $candidates, true);
}

function bc_json_compat_rewrite_route(string $target): void
{
    $uri = (string) ($_SERVER['REQUEST_URI'] ?? '');
    $script = (string) ($_SERVER['SCRIPT_NAME'] ?? '');
    $query = '';

    if (str_contains($uri, '?')) {
        [$uri, $query] = explode('?', $uri, 2);
        $query = '?' . $query;
    }

    $_SERVER['REQUEST_URI'] = rtrim($script, '/') . $target . $query;
}

function bc_json_compat_load_run(array $payload): array
{
    $runId = bc_clean_string($payload['runId'] ?? $payload['serverRunId'] ?? '', 64);
    $nonce = bc_clean_string($payload['nonce'] ?? $payload['serverNonce'] ?? '', 96);

    if ($runId === '' || $nonce === '') {
        bc_error('Missing run token', 403);
    }

    $runs = bc_storage_read('runs');
    $run = $runs['items'][$runId] ?? null;

    if (!is_array($run)) {
        bc_log_security('json_compat_missing_run', ['runIdHash' => hash('sha256', $runId)]);
        bc_error('Invalid run', 403);
    }

    if (!hash_equals((string) ($run['nonce'] ?? ''), $nonce)) {
        bc_log_security('json_compat_bad_nonce', ['runIdHash' => hash('sha256', $runId)]);
        bc_error('Invalid run nonce', 403);
    }

    if (($run['expiresAt'] ?? 0) < bc_now_ms()) {
        bc_log_security('json_compat_expired_run', ['runIdHash' => hash('sha256', $runId)]);
        bc_error('Run expired', 403);
    }

    return [$runId, $nonce, $run];
}

function bc_json_compat_run_ping(array $payload): array
{
    [$runId, $nonce, $run] = bc_json_compat_load_run($payload);
    $now = bc_now_ms();

    bc_storage_transaction('runs', function (array $data) use ($runId, $nonce, $payload, $now, &$run) {
        $items = $data['items'] ?? [];
        if (!isset($items[$runId]) || !is_array($items[$runId])) {
            bc_error('Invalid run', 403);
        }
        if (!hash_equals((string) ($items[$runId]['nonce'] ?? ''), $nonce)) {
            bc_error('Invalid run nonce', 403);
        }
        if (!empty($items[$runId]['used']) || !empty($items[$runId]['aborted'])) {
            bc_error('Run already closed', 409);
        }

        $items[$runId]['lastPingAt'] = $now;
        $items[$runId]['pingCount'] = (int) ($items[$runId]['pingCount'] ?? 0) + 1;
        $items[$runId]['clientElapsedMs'] = bc_int($payload['elapsedMs'] ?? $payload['timeMs'] ?? 0, 0, 60 * 60 * 1000, 0);
        $items[$runId]['clientLevel'] = bc_int($payload['level'] ?? 0, 0, 999, 0);
        $items[$runId]['clientScore'] = bc_int($payload['score'] ?? 0, 0, 999999999, 0);
        $run = $items[$runId];
        $data['items'] = $items;
        return $data;
    });

    if (function_exists('bc_info_record')) {
        bc_info_record('run_ping', ['runIdHash' => hash('sha256', $runId), 'mode' => $run['mode'] ?? '']);
    }

    return [
        'ok' => true,
        'runId' => $runId,
        'nowMs' => $now,
        'expiresAt' => (int) ($run['expiresAt'] ?? 0),
        'pingCount' => (int) ($run['pingCount'] ?? 0),
    ];
}

function bc_json_compat_run_abort(array $payload): array
{
    [$runId, $nonce, $run] = bc_json_compat_load_run($payload);
    $now = bc_now_ms();
    $reason = bc_clean_string($payload['reason'] ?? 'client_abort', 64) ?: 'client_abort';

    bc_storage_transaction('runs', function (array $data) use ($runId, $nonce, $reason, $now, &$run) {
        $items = $data['items'] ?? [];
        if (!isset($items[$runId]) || !is_array($items[$runId])) {
            bc_error('Invalid run', 403);
        }
        if (!hash_equals((string) ($items[$runId]['nonce'] ?? ''), $nonce)) {
            bc_error('Invalid run nonce', 403);
        }

        $items[$runId]['used'] = true;
        $items[$runId]['aborted'] = true;
        $items[$runId]['abortedAt'] = $now;
        $items[$runId]['abortReason'] = $reason;
        $run = $items[$runId];
        $data['items'] = $items;
        return $data;
    });

    if (function_exists('bc_info_record')) {
        bc_info_record('run_abort', ['runIdHash' => hash('sha256', $runId), 'reason' => $reason]);
    }

    return [
        'ok' => true,
        'aborted' => true,
        'runId' => $runId,
        'abortedAt' => $now,
        'reason' => $reason,
    ];
}

function bc_json_compat_event_log(array $payload): array
{
    $now = bc_now_ms();
    $event = bc_clean_string($payload['event'] ?? $payload['type'] ?? 'client_event', 80) ?: 'client_event';
    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);

    $entry = [
        'id' => bc_random_hex(10),
        'event' => $event,
        'mode' => function_exists('bc_canonical_score_mode') ? bc_canonical_score_mode((string)($payload['mode'] ?? 'arcade')) : bc_clean_string($payload['mode'] ?? '', 32),
        'playerIdHash' => $playerId !== '' ? hash('sha256', $playerId) : '',
        'payloadHash' => hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: ''),
        'ipHash' => bc_client_ip_hash(),
        'createdAt' => $now,
        'createdIso' => date('c'),
    ];

    bc_storage_transaction('event_logs', function (array $data) use ($entry) {
        $items = $data['items'] ?? [];
        $items[] = $entry;
        $data['items'] = array_slice(array_values(array_filter($items, 'is_array')), -1000);
        return $data;
    });

    if (function_exists('bc_info_record')) {
        bc_info_record('event_log', ['event' => $event, 'id' => $entry['id']]);
    }

    return ['ok' => true, 'accepted' => true, 'entry' => $entry];
}

function bc_json_compat_badges_list(): array
{
    $store = bc_storage_read('badges');
    $items = array_values(array_filter($store['items'] ?? [], 'is_array'));

    return [
        'ok' => true,
        'items' => $items,
        'source' => 'json',
        'note' => empty($items) ? 'No server-side JSON badge catalog stored; client badge catalog remains authoritative in offline mode.' : '',
    ];
}

if (bc_json_compat_path_is($bcJsonCompatPath, ['/api/runs/end', '/runs/end'])) {
    bc_json_compat_rewrite_route('/api/highscores/submit');
    return;
}

if (bc_json_compat_path_is($bcJsonCompatPath, ['/api/runs/ping', '/runs/ping'])) {
    bc_rate_limit('start');
    bc_require_method('POST');
    bc_response(bc_json_compat_run_ping(bc_json_input()));
}

if (bc_json_compat_path_is($bcJsonCompatPath, ['/api/runs/abort', '/runs/abort'])) {
    bc_rate_limit('submit');
    bc_require_method('POST');
    bc_response(bc_json_compat_run_abort(bc_json_input()));
}

if (bc_json_compat_path_is($bcJsonCompatPath, ['/api/events/log', '/events/log', '/api/log/event'])) {
    bc_rate_limit('events');
    bc_require_method('POST');
    bc_response(bc_json_compat_event_log(bc_json_input()));
}

if (bc_json_compat_path_is($bcJsonCompatPath, ['/api/badges/list', '/badges/list'])) {
    bc_rate_limit('events');
    bc_require_method('GET');
    bc_response(bc_json_compat_badges_list());
}
