<?php
/**
 * SQL Runtime: player profile sync and server session lifecycle.
 * Included by server/sql_runtime.php; not intended as a direct endpoint.
 */
declare(strict_types=1);



function bc_sql_apply_bound_account_public_flags(array $profile): array
{
    $playerId = (string)($profile['playerId'] ?? '');
    if ($playerId === '') return $profile;
    try {
        $stmt = bc_sql_db()->prepare("SELECT account_public_id FROM accounts WHERE player_public_id = :player_id AND activated = 1 AND account_status = 'active' ORDER BY updated_ms DESC LIMIT 1");
        $stmt->execute([':player_id' => $playerId]);
        $row = $stmt->fetch();
        if ($row) {
            $profile['linked'] = true;
            $profile['guest'] = false;
            $profile['accountId'] = (string)($row['account_public_id'] ?? '');
            $profile['accountPublicId'] = (string)($row['account_public_id'] ?? '');
        }
    } catch (Throwable $e) {
        bc_log_security('sql_bound_account_flag_lookup_failed', ['message' => $e->getMessage()]);
    }
    return $profile;
}

function bc_sql_assert_bound_profile_session(string $playerId, array $context = []): void
{
    if ($playerId === '' || !bc_is_server_player_id($playerId)) return;
    $pdo = bc_sql_db();
    $stmt = $pdo->prepare("SELECT account_public_id FROM accounts WHERE player_public_id = :player_id AND activated = 1 AND account_status = 'active' LIMIT 1");
    $stmt->execute([':player_id' => $playerId]);
    $account = $stmt->fetch();
    if (!$account) return;

    $token = bc_get_session_token($context);
    $verified = bc_sql_verify_server_session($token);
    $session = $verified['ok'] ? ($verified['session'] ?? []) : [];
    $sessionPlayer = (string)($session['playerId'] ?? '');
    $sessionAccount = (string)($session['accountId'] ?? '');
    $sessionGuest = !empty($session['guest']);
    $accountId = (string)($account['account_public_id'] ?? '');

    if (!$verified['ok'] || $sessionGuest || !hash_equals($sessionPlayer, $playerId) || !hash_equals($sessionAccount, $accountId)) {
        bc_log_security('bound_profile_sync_denied', [
            'playerIdHash' => hash('sha256', $playerId),
            'reason' => $verified['error'] ?? 'session_mismatch'
        ]);
        bc_error('Bound profile requires password login', 401, ['code' => 'bound_profile_login_required']);
    }
}

function bc_sql_sync_player_profile(string $playerId, string $playerName, string $playerTag, array $context = []): array
{
    $playerId = bc_clean_string($playerId, 96);
    $playerName = bc_clean_player_name($playerName ?: 'Grower');
    $playerTag = bc_clean_string($playerTag ?: '0000', 16) ?: '0000';
    $sessionId = bc_clean_string($context['sessionId'] ?? $context['sid'] ?? '', 80);
    $ipHash = bc_client_ip_hash();
    $uaHash = bc_user_agent_hash();
    $pdo = bc_sql_db();

    $sessionGuest = '';
    $sessionPlayer = '';
    if ($sessionId !== '') {
        $sessionCols = ['player_public_id'];
        if (bc_sql_table_has_column('sessions', 'guest_player_public_id')) {
            $sessionCols[] = 'guest_player_public_id';
        }
        if (bc_sql_table_has_column('sessions', 'blocked_until')) {
            $sessionCols[] = 'blocked_until';
        }

        $stmt = $pdo->prepare('SELECT ' . implode(', ', $sessionCols) . ' FROM sessions WHERE public_id = :sid LIMIT 1');
        $stmt->execute([':sid' => $sessionId]);
        $session = $stmt->fetch();
        if ($session) {
            if (!empty($session['blocked_until']) && strtotime((string)$session['blocked_until']) > time()) {
                bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $playerId, $playerName, 'blocked', 'session_blocked');
                bc_error('Session temporarily blocked', 429, ['reason' => 'session_blocked']);
            }
            $sessionPlayer = (string)($session['player_public_id'] ?? '');
            $sessionGuest = (string)($session['guest_player_public_id'] ?? '');
        }
    }

    if (!bc_is_server_player_id($playerId)) {
        $playerId = $sessionGuest ?: $sessionPlayer ?: bc_server_player_id();
    }

    $cols = bc_sql_profile_select_columns();
    $stmt = $pdo->prepare('SELECT ' . $cols . ' FROM players WHERE public_id = :public_id AND account_status <> \'deleted\' LIMIT 1');
    $stmt->execute([':public_id' => $playerId]);
    $row = $stmt->fetch();

    if (!$row && $sessionGuest !== '' && $sessionGuest !== $playerId) {
        $stmt = $pdo->prepare('SELECT ' . $cols . ' FROM players WHERE public_id = :public_id AND account_status <> \'deleted\' LIMIT 1');
        $stmt->execute([':public_id' => $sessionGuest]);
        $row = $stmt->fetch();
        if ($row) {
            $playerId = $sessionGuest;
            bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $playerId, $playerName, 'reused', 'session_guest_reused');
        }
    }

    if (!$row) {
        bc_sql_assert_player_create_allowed($sessionId, $playerId, $playerName);
        $profile = bc_default_player_profile($playerId, hash('sha256', $playerId), $playerName, $playerTag);
        $profile['guest'] = true;
        $profile['accountStatus'] = 'active';
        $profile['trustScore'] = 0;
        $profile['isPersistent'] = false;
        bc_sql_upsert_player_profile($profile);
        bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $playerId, $playerName, 'allowed', 'created');
    } else {
        bc_sql_assert_bound_profile_session($playerId, $context);
        $profile = bc_sql_player_profile_from_row($row);
        $profile['playerName'] = $playerName ?: ($profile['playerName'] ?? 'Grower');
        $profile['playerTag'] = $playerTag ?: ($profile['playerTag'] ?? '0000');
        $profile['displayName'] = $profile['playerName'] . '#' . $profile['playerTag'];
        $profile['lastSeenAt'] = bc_now_ms();
        $profile['updatedAt'] = bc_now_ms();
        bc_sql_upsert_player_profile($profile);
    }

    if ($sessionId !== '') {
        $stmt = $pdo->prepare('UPDATE sessions SET player_public_id = COALESCE(player_public_id, :player_id), guest_player_public_id = COALESCE(guest_player_public_id, :guest_player_id), request_count = request_count + 1, last_seen_ms = :now_ms, last_seen_at = NOW() WHERE public_id = :sid');
        $stmt->execute([
            ':player_id' => $playerId,
            ':guest_player_id' => $playerId,
            ':sid' => $sessionId,
            ':now_ms' => bc_now_ms(),
        ]);
    }

    $profile = bc_sql_apply_bound_account_public_flags($profile);
    bc_sql_log_event('profile', 'profile_sync', $playerId, $sessionId, '', ['playerIdHash' => hash('sha256', $playerId)]);
    return bc_public_player_profile($profile);
}
function bc_sql_create_server_session(array $payload): array
{
    $cfg = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int)$cfg['session_ttl_seconds'] * 1000;
    $incomingPlayerId = bc_clean_string($payload['playerId'] ?? '', 96);
    $playerId = bc_is_server_player_id($incomingPlayerId) ? $incomingPlayerId : bc_server_player_id();

    $session = [
        'sid' => 'bcs_' . bc_random_hex(16),
        'jti' => 'jti_' . bc_random_hex(16),
        'playerId' => $playerId,
        'guest' => true,
        'accountId' => '',
        'ipHash' => bc_client_ip_hash(),
        'userAgentHash' => bc_user_agent_hash(),
        'clientVersion' => bc_clean_string($payload['clientVersion'] ?? ($_SERVER['HTTP_X_BCBSDC_CLIENT_VERSION'] ?? 'unknown'), 40),
        'createdAt' => $now,
        'updatedAt' => $now,
        'lastSeenAt' => $now,
        'expiresAt' => $now + $ttlMs,
        'revoked' => false,
    ];

    bc_sql_sync_player_profile(
        $playerId,
        bc_clean_player_name($payload['playerName'] ?? $payload['name'] ?? 'Grower'),
        bc_clean_string($payload['playerTag'] ?? '0000', 8) ?: '0000',
        $payload
    );

    $stmt = bc_sql_db()->prepare(
        'INSERT INTO sessions
         (public_id, player_public_id, jti, ip_hash, user_agent_hash, client_version, build_version, device_type, screen_w, screen_h, created_ms, updated_ms, last_seen_ms, expires_ms, revoked, is_guest, last_seen_at)
         VALUES
         (:sid, :player_id, :jti, :ip_hash, :ua_hash, :client_version, :build_version, :device_type, :screen_w, :screen_h, :created_ms, :updated_ms, :last_seen_ms, :expires_ms, 0, 1, NOW())'
    );
    $viewport = is_array($payload['viewport'] ?? null) ? $payload['viewport'] : [];
    $stmt->execute([
        ':sid' => $session['sid'],
        ':player_id' => $playerId,
        ':jti' => $session['jti'],
        ':ip_hash' => $session['ipHash'],
        ':ua_hash' => $session['userAgentHash'],
        ':client_version' => $session['clientVersion'],
        ':build_version' => $session['clientVersion'],
        ':device_type' => bc_clean_string($payload['deviceType'] ?? '', 32) ?: null,
        ':screen_w' => (int)($viewport['w'] ?? $payload['screenW'] ?? 0) ?: null,
        ':screen_h' => (int)($viewport['h'] ?? $payload['screenH'] ?? 0) ?: null,
        ':created_ms' => $now,
        ':updated_ms' => $now,
        ':last_seen_ms' => $now,
        ':expires_ms' => $session['expiresAt'],
    ]);

    bc_sql_log_event('session', 'session_start', $playerId, $session['sid'], '', ['clientVersion' => $session['clientVersion']]);
    return bc_public_session($session, bc_session_make_jwt($session));
}

function bc_sql_session_from_row(array $row): array
{
    return [
        'sid' => (string)$row['public_id'],
        'jti' => (string)$row['jti'],
        'playerId' => (string)($row['player_public_id'] ?? ''),
        'guest' => ((int)($row['is_guest'] ?? 1)) === 1,
        'accountId' => (string)($row['account_id'] ?? ''),
        'ipHash' => (string)($row['ip_hash'] ?? ''),
        'userAgentHash' => (string)($row['user_agent_hash'] ?? ''),
        'clientVersion' => (string)($row['client_version'] ?? 'unknown'),
        'createdAt' => (int)$row['created_ms'],
        'updatedAt' => (int)$row['updated_ms'],
        'lastSeenAt' => (int)$row['last_seen_ms'],
        'expiresAt' => (int)$row['expires_ms'],
        'revoked' => ((int)$row['revoked']) === 1,
    ];
}

function bc_sql_verify_server_session(string $jwt): array
{
    if ($jwt === '') return ['ok' => false, 'error' => 'missing_session_token'];
    $verified = bc_jwt_verify($jwt, 'session');
    if (!$verified['ok']) return $verified;
    $claims = $verified['claims'];
    $sid = bc_clean_string($claims['sid'] ?? '', 80);
    $jti = bc_clean_string($claims['jti'] ?? '', 80);
    if ($sid === '' || $jti === '') return ['ok' => false, 'error' => 'missing_session_claims', 'claims' => $claims];

    $stmt = bc_sql_db()->prepare(
        'SELECT public_id, player_public_id, jti, ip_hash, user_agent_hash, client_version, created_ms, updated_ms, last_seen_ms, expires_ms, revoked, is_guest, account_id
         FROM sessions WHERE public_id = :sid LIMIT 1'
    );
    $stmt->execute([':sid' => $sid]);
    $row = $stmt->fetch();
    if (!$row) return ['ok' => false, 'error' => 'session_not_found', 'claims' => $claims];
    $session = bc_sql_session_from_row($row);
    if (!empty($session['revoked'])) return ['ok' => false, 'error' => 'session_revoked', 'claims' => $claims];
    if ((int)$session['expiresAt'] < bc_now_ms()) return ['ok' => false, 'error' => 'session_expired', 'claims' => $claims];
    if (!hash_equals((string)$session['jti'], $jti)) return ['ok' => false, 'error' => 'session_jti_rotated', 'claims' => $claims];
    return ['ok' => true, 'session' => $session, 'claims' => $claims];
}

function bc_sql_refresh_server_session(string $jwt): array
{
    $verified = bc_sql_verify_server_session($jwt);
    if (!$verified['ok']) return $verified;
    $cfg = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int)$cfg['session_ttl_seconds'] * 1000;
    $sid = $verified['session']['sid'];
    $newJti = 'jti_' . bc_random_hex(16);
    $expiresAt = $now + $ttlMs;

    $stmt = bc_sql_db()->prepare(
        'UPDATE sessions SET jti = :jti, updated_ms = :updated_ms, last_seen_ms = :last_seen_ms, expires_ms = :expires_ms, ip_hash = :ip_hash, user_agent_hash = :ua_hash, last_seen_at = NOW()
         WHERE public_id = :sid AND revoked = 0'
    );
    $stmt->execute([
        ':jti' => $newJti,
        ':updated_ms' => $now,
        ':last_seen_ms' => $now,
        ':expires_ms' => $expiresAt,
        ':ip_hash' => bc_client_ip_hash(),
        ':ua_hash' => bc_user_agent_hash(),
        ':sid' => $sid,
    ]);

    $session = $verified['session'];
    if (empty($session['guest'])) {
        bc_sql_mark_account_online((string)($session['accountId'] ?? ''), (string)($session['playerId'] ?? ''), (string)($session['sid'] ?? ''), 'heartbeat');
    }
    $session['jti'] = $newJti;
    $session['updatedAt'] = $now;
    $session['lastSeenAt'] = $now;
    $session['expiresAt'] = $expiresAt;
    return bc_public_session($session, bc_session_make_jwt($session));
}
