<?php
/**
 * session.php
 * -----------------------------------------------------------------------------
 * PHP-Cookie-Session + serverseitige JWT-Session für BudCatcher BudStorm.
 *
 * PHP-Session:
 * - bleibt für lokale Debug-Gates erhalten.
 *
 * JWT-Session:
 * - /api/sessions/start erzeugt sid + jti + sessionJwt.
 * - /api/sessions/refresh rotiert jti und verlängert die Session.
 * - /api/sessions/verify prüft Bearer-Token oder Body-token.
 */
declare(strict_types=1);

function bc_session_start(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
    session_name('BCBSDCSESSID');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);
    session_start();
    if (empty($_SESSION['bc_created'])) {
        $_SESSION['bc_created'] = time();
        $_SESSION['bc_debug_allowed'] = bc_is_local_request();
    }
}

function bc_session_debug_allowed(): bool
{
    return !empty($_SESSION['bc_debug_allowed']) || bc_is_local_request();
}

function bc_server_player_id(): string
{
    return 'bcg_' . bc_random_hex(16);
}

function bc_is_server_player_id(string $playerId): bool
{
    return (bool) preg_match('/^bcg_[a-f0-9]{32}$/', $playerId);
}

function bc_session_make_jwt(array $session): string
{
    $config = $GLOBALS['BC_CONFIG'];
    $now = time();

    return bc_jwt_sign([
        'iss' => $config['app_key'],
        'aud' => 'budcatcher-client',
        'typ' => 'session',
        'sid' => $session['sid'],
        'jti' => $session['jti'],
        'sub' => $session['playerId'] ?? '',
        'guest' => !empty($session['guest']),
        'iat' => $now,
        'nbf' => $now - 5,
        'exp' => (int) floor(($session['expiresAt'] ?? bc_now_ms()) / 1000),
    ]);
}

function bc_public_session(array $session, string $jwt = ''): array
{
    return [
        'ok' => true,
        'session' => [
            'sid' => $session['sid'] ?? '',
            'jti' => $session['jti'] ?? '',
            'playerId' => $session['playerId'] ?? '',
            'guest' => !empty($session['guest']),
            'createdAt' => (int) ($session['createdAt'] ?? 0),
            'updatedAt' => (int) ($session['updatedAt'] ?? 0),
            'expiresAt' => (int) ($session['expiresAt'] ?? 0),
        ],
        'sessionJwt' => $jwt,
    ];
}

function bc_create_server_session(array $payload): array
{
    $config = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int) $config['session_ttl_seconds'] * 1000;

    $incomingPlayerId = bc_clean_string($payload['playerId'] ?? '', 96);
    $playerId = bc_is_server_player_id($incomingPlayerId) ? $incomingPlayerId : bc_server_player_id();

    $session = [
        'sid' => 'bcs_' . bc_random_hex(16),
        'jti' => 'jti_' . bc_random_hex(16),
        'playerId' => $playerId,
        'guest' => true,
        'ipHash' => bc_client_ip_hash(),
        'userAgentHash' => bc_user_agent_hash(),
        'clientVersion' => bc_clean_string($payload['clientVersion'] ?? ($_SERVER['HTTP_X_BCBSDC_CLIENT_VERSION'] ?? 'unknown'), 40),
        'createdAt' => $now,
        'updatedAt' => $now,
        'lastSeenAt' => $now,
        'expiresAt' => $now + $ttlMs,
        'revoked' => false,
    ];

    bc_storage_transaction('sessions', function (array $data) use ($session, $now) {
        $items = $data['items'] ?? [];
        $items = array_filter(
            $items,
            fn($s) => is_array($s) && empty($s['revoked']) && (($s['expiresAt'] ?? 0) > $now)
        );
        $items[$session['sid']] = $session;
        $data['items'] = $items;
        return $data;
    });

    bc_info_record('session_start', [
        'sid' => $session['sid'],
        'playerIdHash' => hash('sha256', $playerId),
        'clientVersion' => $session['clientVersion'],
    ]);

    bc_log_security('session_start', ['sid' => $session['sid'], 'playerIdHash' => hash('sha256', $playerId)]);

    return bc_public_session($session, bc_session_make_jwt($session));
}

function bc_get_session_token(array $payload = []): string
{
    return bc_bearer_token() ?: bc_clean_string($payload['sessionJwt'] ?? $payload['token'] ?? '', 4096);
}

function bc_verify_server_session(string $jwt): array
{
    if ($jwt === '') return ['ok' => false, 'error' => 'missing_session_token'];

    $verified = bc_jwt_verify($jwt, 'session');
    if (!$verified['ok']) return $verified;

    $claims = $verified['claims'];
    $sid = bc_clean_string($claims['sid'] ?? '', 80);
    $jti = bc_clean_string($claims['jti'] ?? '', 80);

    if ($sid === '' || $jti === '') {
        return ['ok' => false, 'error' => 'missing_session_claims', 'claims' => $claims];
    }

    $store = bc_storage_read('sessions');
    $session = $store['items'][$sid] ?? null;

    if (!is_array($session)) return ['ok' => false, 'error' => 'session_not_found', 'claims' => $claims];
    if (!empty($session['revoked'])) return ['ok' => false, 'error' => 'session_revoked', 'claims' => $claims];
    if (($session['expiresAt'] ?? 0) < bc_now_ms()) return ['ok' => false, 'error' => 'session_expired', 'claims' => $claims];
    if (!hash_equals((string) ($session['jti'] ?? ''), $jti)) return ['ok' => false, 'error' => 'session_jti_rotated', 'claims' => $claims];

    return ['ok' => true, 'session' => $session, 'claims' => $claims];
}

function bc_refresh_server_session(string $jwt): array
{
    $verified = bc_verify_server_session($jwt);
    if (!$verified['ok']) return $verified;

    $config = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int) $config['session_ttl_seconds'] * 1000;
    $sid = $verified['session']['sid'];
    $updated = null;

    bc_storage_transaction('sessions', function (array $data) use ($sid, $now, $ttlMs, &$updated) {
        $items = $data['items'] ?? [];
        if (!isset($items[$sid]) || !is_array($items[$sid])) {
            bc_error('Session not found', 404);
        }

        $items[$sid]['jti'] = 'jti_' . bc_random_hex(16);
        $items[$sid]['updatedAt'] = $now;
        $items[$sid]['lastSeenAt'] = $now;
        $items[$sid]['expiresAt'] = $now + $ttlMs;
        $items[$sid]['ipHash'] = bc_client_ip_hash();
        $items[$sid]['userAgentHash'] = bc_user_agent_hash();

        $updated = $items[$sid];
        $data['items'] = $items;
        return $data;
    });

    bc_info_record('session_refresh', ['sid' => $sid]);

    return bc_public_session($updated ?? [], bc_session_make_jwt($updated ?? []));
}
