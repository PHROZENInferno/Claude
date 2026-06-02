<?php
/**
 * SQL Runtime: account binding, activation, login and online status.
 * Included by server/sql_runtime.php; not intended as a direct endpoint.
 */
declare(strict_types=1);

function bc_sql_account_row_to_public(array $row): array
{
    return [
        'accountId' => (string)($row['account_public_id'] ?? ''),
        'playerId' => (string)($row['player_public_id'] ?? ''),
        'playerName' => (string)($row['player_name'] ?? 'Grower'),
        'playerTag' => (string)($row['player_tag'] ?? '0000'),
        'displayName' => (string)($row['display_name'] ?? 'Grower'),
        'activated' => ((int)($row['activated'] ?? 0)) === 1,
        'accountStatus' => (string)($row['account_status'] ?? 'pending'),
        'onlineStatus' => (string)($row['online_status'] ?? 'offline'),
        'lastSeenAt' => (int)($row['last_seen_ms'] ?? 0),
    ];
}

function bc_sql_mark_account_online(string $accountId, string $playerId, string $sessionId = '', string $eventType = 'heartbeat'): void
{
    if ($accountId === '' && $playerId === '') return;
    $now = bc_now_ms();
    $pdo = bc_sql_db();
    $where = $accountId !== '' ? 'account_public_id = :id' : 'player_public_id = :player_id';
    $stmt = $pdo->prepare("UPDATE accounts SET online_status = 'online', last_seen_ms = :last_seen_ms, last_seen_at = NOW(), updated_ms = :updated_ms, last_ip_hash = :ip_hash, last_user_agent_hash = :ua_hash WHERE {$where} AND account_status <> 'deleted'");
    $params = [
        ':last_seen_ms' => $now,
        ':updated_ms' => $now,
        ':ip_hash' => bc_client_ip_hash(),
        ':ua_hash' => bc_user_agent_hash(),
    ];
    if ($accountId !== '') $params[':id'] = $accountId; else $params[':player_id'] = $playerId;
    $stmt->execute($params);
    bc_sql_log_account_status($accountId, $playerId, $sessionId, $eventType, 'online');
}

function bc_sql_mark_account_offline(string $accountId, string $playerId, string $sessionId = '', string $eventType = 'logout'): void
{
    if ($accountId === '' && $playerId === '') return;
    $now = bc_now_ms();
    $pdo = bc_sql_db();
    $where = $accountId !== '' ? 'account_public_id = :id' : 'player_public_id = :player_id';
    $stmt = $pdo->prepare("UPDATE accounts SET online_status = 'offline', last_logout_ms = :last_logout_ms, last_logout_at = NOW(), updated_ms = :updated_ms, last_ip_hash = :ip_hash, last_user_agent_hash = :ua_hash WHERE {$where} AND account_status <> 'deleted'");
    $params = [
        ':last_logout_ms' => $now,
        ':updated_ms' => $now,
        ':ip_hash' => bc_client_ip_hash(),
        ':ua_hash' => bc_user_agent_hash(),
    ];
    if ($accountId !== '') $params[':id'] = $accountId; else $params[':player_id'] = $playerId;
    $stmt->execute($params);
    bc_sql_log_account_status($accountId, $playerId, $sessionId, $eventType, 'offline');
}

function bc_sql_log_account_status(string $accountId, string $playerId, string $sessionId, string $eventType, string $status): void
{
    try {
        $eventType = in_array($eventType, ['bind_start','bind_verify','login','logout','heartbeat','expire','status'], true) ? $eventType : 'status';
        $status = $status === 'online' ? 'online' : 'offline';
        $stmt = bc_sql_db()->prepare('INSERT INTO account_status_events (account_public_id, player_public_id, session_public_id, event_type, online_status, ip_hash, user_agent_hash, created_ms) VALUES (:account_id, :player_id, :session_id, :event_type, :online_status, :ip_hash, :ua_hash, :created_ms)');
        $stmt->execute([
            ':account_id' => $accountId ?: null,
            ':player_id' => $playerId ?: null,
            ':session_id' => $sessionId ?: null,
            ':event_type' => $eventType,
            ':online_status' => $status,
            ':ip_hash' => bc_client_ip_hash(),
            ':ua_hash' => bc_user_agent_hash(),
            ':created_ms' => bc_now_ms(),
        ]);
    } catch (Throwable $e) {
        bc_log_security('sql_account_status_log_failed', ['message' => $e->getMessage()]);
    }
}

function bc_sql_account_identifier_parts(string $identifier): array
{
    $raw = trim($identifier);
    $clean = bc_clean_string($raw, 120);
    $lower = strtolower($clean);
    $compact = preg_replace('/\s+/', '', $lower) ?? $lower;
    $nickOnly = $lower;
    $tag = '';
    if (str_contains($compact, '#')) {
        [$nickOnly, $tag] = array_pad(explode('#', $compact, 2), 2, '');
        $nickOnly = trim($nickOnly);
        $tag = trim($tag);
    }
    return [
        'raw' => $raw,
        'clean' => $clean,
        'lower' => $lower,
        'compact' => $compact,
        'nickOnly' => $nickOnly,
        'tag' => $tag,
        'hasTag' => $tag !== '',
        'email' => bc_account_email($raw),
    ];
}

function bc_sql_account_find_candidates_by_identifier(string $identifier): array
{
    $parts = bc_sql_account_identifier_parts($identifier);
    if ($parts['raw'] === '') return [];
    $pdo = bc_sql_db();
    $rows = [];
    $seen = [];
    $addRows = static function(array $batch) use (&$rows, &$seen): void {
        foreach ($batch as $row) {
            if (!is_array($row)) continue;
            $id = (string)($row['account_public_id'] ?? '');
            if ($id === '' || isset($seen[$id])) continue;
            $seen[$id] = true;
            $rows[] = $row;
        }
    };

    // Exact immutable identifiers first. Admin password reset works on
    // account_public_id, so login must be able to verify that exact account too.
    $stmt = $pdo->prepare("SELECT * FROM accounts WHERE account_public_id = :id AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':id' => $parts['clean']]);
    $addRows($stmt->fetchAll() ?: []);

    $stmt = $pdo->prepare("SELECT * FROM accounts WHERE player_public_id = :id AND account_status <> 'deleted' ORDER BY activated DESC, updated_ms DESC LIMIT 25");
    $stmt->execute([':id' => $parts['clean']]);
    $addRows($stmt->fetchAll() ?: []);

    if (bc_account_email_valid($parts['email'])) {
        $stmt = $pdo->prepare("SELECT * FROM accounts WHERE email_hash = :email_hash AND account_status <> 'deleted' ORDER BY activated DESC, updated_ms DESC LIMIT 25");
        $stmt->execute([':email_hash' => hash('sha256', $parts['email'])]);
        $addRows($stmt->fetchAll() ?: []);
        return $rows;
    }

    // Compatibility smoke marker: LOWER(CONCAT(player_name, '#', COALESCE(player_tag, '0000')))
    // Nick-only login must not depend on the internal #tag. Resolve all matching
    // account/player rows, then password verification selects the real account.
    // Do not cap too aggressively: admin-created/reset accounts and stale rows
    // with the same nickname must not hide the correct password candidate.
    $sql = "SELECT a.*
        FROM accounts a
        LEFT JOIN players p ON p.public_id = a.player_public_id
        WHERE a.account_status <> 'deleted'
          AND (
            LOWER(a.player_name) = :needle_name_account
            OR LOWER(a.display_name) = :needle_display
            OR LOWER(CONCAT(a.player_name, '#', COALESCE(a.player_tag, '0000'))) = :needle_compact_account
            OR LOWER(REPLACE(a.display_name, ' ', '')) = :needle_compact_display
            OR LOWER(p.player_name) = :needle_name_player
            OR LOWER(CONCAT(p.player_name, '#', COALESCE(p.player_tag, '0000'))) = :needle_compact_player
          )
        ORDER BY a.activated DESC, a.updated_ms DESC
        LIMIT 250";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':needle_name_account' => $parts['hasTag'] ? $parts['nickOnly'] : $parts['lower'],
        ':needle_display' => $parts['lower'],
        ':needle_compact_account' => $parts['compact'],
        ':needle_compact_display' => $parts['compact'],
        ':needle_name_player' => $parts['hasTag'] ? $parts['nickOnly'] : $parts['lower'],
        ':needle_compact_player' => $parts['compact'],
    ]);
    $addRows($stmt->fetchAll() ?: []);
    return $rows;
}

function bc_sql_account_find_by_identifier(string $identifier): ?array
{
    $rows = bc_sql_account_find_candidates_by_identifier($identifier);
    return is_array($rows[0] ?? null) ? $rows[0] : null;
}

function bc_sql_account_is_player_password_bind(array $account): bool
{
    $playerId = (string)($account['player_public_id'] ?? '');
    if ($playerId === '') return false;
    $expectedHash = hash('sha256', 'player-password:' . $playerId);
    $emailHash = (string)($account['email_hash'] ?? '');
    return hash_equals($expectedHash, $emailHash);
}


function bc_sql_account_password_matches_and_migrate(array $account, string $password): bool
{
    $stored = (string)($account['password_hash'] ?? '');
    if ($stored === '') return false;
    if (password_verify($password, $stored)) return true;

    // Legacy compatibility: some pre-repair/fallback states may contain a raw
    // or simple digest password value instead of a PHP password_hash() string.
    // Accept it once, then immediately upgrade the stored value to PASSWORD_DEFAULT.
    $info = password_get_info($stored);
    if ((int)($info['algo'] ?? 0) !== 0) return false;
    $legacyMatch = hash_equals($stored, $password)
        || hash_equals($stored, hash('sha256', $password))
        || hash_equals($stored, hash('md5', $password));
    if (!$legacyMatch) return false;

    $accountId = (string)($account['account_public_id'] ?? '');
    if ($accountId !== '') {
        $now = bc_now_ms();
        $stmt = bc_sql_db()->prepare('UPDATE accounts SET password_hash = :password_hash, updated_ms = :updated_ms WHERE account_public_id = :account_id');
        $stmt->execute([
            ':password_hash' => password_hash($password, PASSWORD_DEFAULT),
            ':updated_ms' => $now,
            ':account_id' => $accountId,
        ]);
        bc_log_security('sql_account_password_hash_legacy_migrated', ['accountIdHash' => hash('sha256', $accountId)]);
    }
    return true;
}

function bc_sql_account_repair_password_only_activation(array $account): array
{
    if (!bc_sql_account_is_player_password_bind($account)) return $account;
    if (!empty($account['activated']) && (string)($account['account_status'] ?? '') === 'active') return $account;
    $now = bc_now_ms();
    $accountId = (string)($account['account_public_id'] ?? '');
    if ($accountId === '') return $account;
    $stmt = bc_sql_db()->prepare("UPDATE accounts SET activated = 1, account_status = 'active', pending_code_hash = NULL, pending_expires_ms = NULL, verified_ms = COALESCE(verified_ms, :verified_ms), updated_ms = :updated_ms, verified_at = COALESCE(verified_at, NOW()) WHERE account_public_id = :account_id AND email_hash = :email_hash");
    $stmt->execute([
        ':verified_ms' => $now,
        ':updated_ms' => $now,
        ':account_id' => $accountId,
        ':email_hash' => (string)($account['email_hash'] ?? ''),
    ]);
    $account['activated'] = 1;
    $account['account_status'] = 'active';
    $account['pending_code_hash'] = null;
    $account['pending_expires_ms'] = null;
    $account['verified_ms'] = $account['verified_ms'] ?: $now;
    $account['updated_ms'] = $now;
    bc_log_security('sql_account_password_only_activation_repaired', ['accountIdHash' => hash('sha256', $accountId), 'playerIdHash' => hash('sha256', (string)($account['player_public_id'] ?? ''))]);
    return $account;
}

function bc_sql_account_find_by_identifier_and_password(string $identifier, string $password): ?array
{
    foreach (bc_sql_account_find_candidates_by_identifier($identifier) as $account) {
        if (!bc_sql_account_password_matches_and_migrate($account, $password)) continue;
        if (!empty($account['activated']) && (string)($account['account_status'] ?? '') !== 'pending') {
            return $account;
        }
        if (bc_sql_account_is_player_password_bind($account)) {
            return bc_sql_account_repair_password_only_activation($account);
        }
    }
    return null;
}

function bc_sql_set_player_linked(string $playerId): array
{
    $cols = bc_sql_profile_select_columns();
    $pdo = bc_sql_db();
    $lockClause = $pdo->inTransaction() ? ' FOR UPDATE' : '';
    $stmt = $pdo->prepare("SELECT {$cols} FROM players WHERE public_id = :player_id AND account_status <> 'deleted' LIMIT 1" . $lockClause);
    $stmt->execute([':player_id' => $playerId]);
    $row = $stmt->fetch();
    if (!$row) bc_error('Player profile not found', 404, ['code' => 'player_not_found']);
    $profile = bc_sql_player_profile_from_row($row);
    $profile['guest'] = false;
    $profile['linked'] = true;
    $profile['accountStatus'] = 'active';
    $profile['isPersistent'] = true;
    $profile['trustScore'] = max(1, (int)($profile['trustScore'] ?? 0));
    $profile['updatedAt'] = bc_now_ms();
    $profile['lastSeenAt'] = bc_now_ms();
    bc_sql_upsert_player_profile($profile);
    $stmt = $pdo->prepare("UPDATE players SET is_guest = 0, profile_source = 'registered', is_persistent = 1, trust_score = GREATEST(trust_score, 1), account_status = 'active', last_seen_at = NOW() WHERE public_id = :player_id");
    $stmt->execute([':player_id' => $playerId]);
    return bc_public_player_profile($profile);
}

function bc_sql_create_linked_session(string $playerId, string $accountId): array
{
    $cfg = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int)$cfg['session_ttl_seconds'] * 1000;
    $session = [
        'sid' => 'bcs_' . bc_random_hex(16),
        'jti' => 'jti_' . bc_random_hex(16),
        'playerId' => $playerId,
        'guest' => false,
        'accountId' => $accountId,
        'ipHash' => bc_client_ip_hash(),
        'userAgentHash' => bc_user_agent_hash(),
        'clientVersion' => bc_clean_string($_SERVER['HTTP_X_BCBSDC_CLIENT_VERSION'] ?? 'unknown', 40),
        'createdAt' => $now,
        'updatedAt' => $now,
        'lastSeenAt' => $now,
        'expiresAt' => $now + $ttlMs,
        'revoked' => false,
    ];
    $stmt = bc_sql_db()->prepare('INSERT INTO sessions (public_id, player_public_id, jti, ip_hash, user_agent_hash, client_version, build_version, created_ms, updated_ms, last_seen_ms, expires_ms, revoked, is_guest, account_id, last_seen_at) VALUES (:sid, :player_id, :jti, :ip_hash, :ua_hash, :client_version, :build_version, :created_ms, :updated_ms, :last_seen_ms, :expires_ms, 0, 0, :account_id, NOW())');
    $stmt->execute([
        ':sid' => $session['sid'],
        ':player_id' => $playerId,
        ':jti' => $session['jti'],
        ':ip_hash' => $session['ipHash'],
        ':ua_hash' => $session['userAgentHash'],
        ':client_version' => $session['clientVersion'],
        ':build_version' => $session['clientVersion'],
        ':created_ms' => $now,
        ':updated_ms' => $now,
        ':last_seen_ms' => $now,
        ':expires_ms' => $session['expiresAt'],
        ':account_id' => $accountId,
    ]);
    bc_sql_mark_account_online($accountId, $playerId, $session['sid'], 'login');
    return bc_public_session($session, bc_session_make_jwt($session));
}

function bc_sql_account_bind_start(array $payload): array
{
    if (function_exists('bc_require_captcha_payload')) bc_require_captcha_payload($payload, 'account_auth');

    $bindMethod = (string)($payload['bindMethod'] ?? $payload['method'] ?? '');
    $email = bc_account_email((string)($payload['email'] ?? ''));
    $password = (string)($payload['password'] ?? '');
    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);
    $playerName = bc_clean_player_name($payload['playerName'] ?? 'Grower');
    $playerTag = bc_clean_string($payload['playerTag'] ?? '0000', 8) ?: '0000';
    $playerBind = $bindMethod === 'player_password' || $email === '';

    if (!$playerBind && !bc_account_email_valid($email)) bc_error('Invalid email', 422, ['code' => 'invalid_email']);
    $passwordError = bc_account_password_error($password);
    if ($passwordError !== '') bc_error('Weak password', 422, ['code' => $passwordError]);

    $profile = bc_sql_sync_player_profile($playerId, $playerName, $playerTag, $payload);
    $playerId = (string)($profile['playerId'] ?? $playerId);
    if ($playerId === '') bc_error('Invalid player profile', 422, ['code' => 'invalid_player']);

    $emailHash = $playerBind ? hash('sha256', 'player-password:' . $playerId) : hash('sha256', $email);
    $activation = null;
    $code = '';
    if (!$playerBind) {
        bc_account_activation_rate_limit($email);
        $activation = requestActivation($email);
        if (empty($activation['ok'])) bc_error('Activation request failed', 500, ['code' => 'activation_request_failed']);
        $code = (string)$activation['code'];
    }

    $now = bc_now_ms();
    $accountId = 'bca_' . bc_random_hex(16);
    $pdo = bc_sql_db();
    $profileOut = null;
    $session = null;
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT account_public_id, player_public_id, email_hash, activated FROM accounts WHERE player_public_id = :player_id OR email_hash = :email_hash LIMIT 1 FOR UPDATE');
        $stmt->execute([':player_id' => $playerId, ':email_hash' => $emailHash]);
        $existing = $stmt->fetch();
        if ($existing && (string)$existing['player_public_id'] !== $playerId) {
            $pdo->rollBack();
            bc_error('Account already bound', 409, ['code' => $playerBind ? 'player_tag_already_bound' : 'email_already_bound']);
        }
        if ($existing) $accountId = (string)$existing['account_public_id'];

        $activated = $playerBind ? 1 : 0;
        $status = $playerBind ? 'active' : 'pending';
        $online = $playerBind ? 'online' : 'offline';
        $pendingCodeHash = $playerBind ? null : (string)$activation['codeHash'];
        $pendingExpires = $playerBind ? null : (int)$activation['expiresAt'];
        $verifiedMs = $playerBind ? $now : null;
        $lastLoginMs = $playerBind ? $now : null;
        $lastSeenMs = $playerBind ? $now : null;

        $stmt = $pdo->prepare('INSERT INTO accounts (account_public_id, player_public_id, email_hash, email_plain, password_hash, player_name, player_tag, display_name, activated, account_status, online_status, pending_code_hash, pending_expires_ms, created_ms, updated_ms, verified_ms, last_login_ms, last_seen_ms, last_ip_hash, last_user_agent_hash) VALUES (:account_id, :player_id, :email_hash, :email_plain, :password_hash, :player_name, :player_tag, :display_name, :activated, :account_status, :online_status, :code_hash, :expires_ms, :created_ms, :updated_ms, :verified_ms, :last_login_ms, :last_seen_ms, :ip_hash, :ua_hash) ON DUPLICATE KEY UPDATE player_public_id = VALUES(player_public_id), email_hash = VALUES(email_hash), email_plain = VALUES(email_plain), password_hash = VALUES(password_hash), player_name = VALUES(player_name), player_tag = VALUES(player_tag), display_name = VALUES(display_name), activated = VALUES(activated), account_status = VALUES(account_status), online_status = VALUES(online_status), pending_code_hash = VALUES(pending_code_hash), pending_expires_ms = VALUES(pending_expires_ms), verified_ms = COALESCE(VALUES(verified_ms), verified_ms), last_login_ms = COALESCE(VALUES(last_login_ms), last_login_ms), last_seen_ms = COALESCE(VALUES(last_seen_ms), last_seen_ms), updated_ms = VALUES(updated_ms), last_ip_hash = VALUES(last_ip_hash), last_user_agent_hash = VALUES(last_user_agent_hash)');
        $stmt->execute([
            ':account_id' => $accountId,
            ':player_id' => $playerId,
            ':email_hash' => $emailHash,
            ':email_plain' => $playerBind ? null : $email,
            ':password_hash' => password_hash($password, PASSWORD_DEFAULT),
            ':player_name' => (string)($profile['playerName'] ?? 'Grower'),
            ':player_tag' => (string)($profile['playerTag'] ?? '0000'),
            ':display_name' => (string)($profile['displayName'] ?? 'Grower'),
            ':activated' => $activated,
            ':account_status' => $status,
            ':online_status' => $online,
            ':code_hash' => $pendingCodeHash,
            ':expires_ms' => $pendingExpires,
            ':created_ms' => $now,
            ':updated_ms' => $now,
            ':verified_ms' => $verifiedMs,
            ':last_login_ms' => $lastLoginMs,
            ':last_seen_ms' => $lastSeenMs,
            ':ip_hash' => bc_client_ip_hash(),
            ':ua_hash' => bc_user_agent_hash(),
        ]);

        if ($playerBind) {
            $profileOut = bc_sql_set_player_linked($playerId);
            $session = bc_sql_create_linked_session($playerId, $accountId);
            bc_sql_log_account_status($accountId, $playerId, (string)($session['session']['sid'] ?? ''), 'bind_verify', 'online');
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }

    if ($playerBind) {
        return ['ok' => true, 'profile' => ($profileOut ?: $profile), 'passwordOnly' => true, 'bindMethod' => 'player_password', 'session' => $session['session'] ?? null, 'sessionJwt' => $session['sessionJwt'] ?? null, 'message' => 'Playername#Tag bound with password.'];
    }

    if (!sendActivationMail($email, $code)) {
        bc_log_security('sql_account_activation_send_failed', ['emailHash' => $emailHash, 'playerIdHash' => hash('sha256', $playerId)]);
        bc_error('Activation request failed', 500, ['code' => 'activation_request_failed']);
    }
    bc_sql_log_account_status($accountId, $playerId, '', 'bind_start', 'offline');
    return ['ok' => true, 'profile' => $profile, 'bindMethod' => 'email_password', 'resendAfterSeconds' => 60, 'expiresAt' => (int)$activation['expiresAt']];
}

function bc_sql_account_bind_verify(array $payload): array
{
    $email = bc_account_email((string)($payload['email'] ?? ''));
    $code = preg_replace('/\D/', '', (string)($payload['code'] ?? '')) ?? '';
    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);
    if (!bc_account_email_valid($email) || strlen($code) !== 7) bc_error('Invalid activation code', 422, ['code' => 'invalid_activation_code']);
    $emailHash = hash('sha256', $email);
    $pdo = bc_sql_db();
    $profile = null;
    $session = null;
    $accountId = '';
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM accounts WHERE email_hash = :email_hash LIMIT 1 FOR UPDATE');
        $stmt->execute([':email_hash' => $emailHash]);
        $account = $stmt->fetch();
        if (!$account) { $pdo->rollBack(); bc_error('Activation not found', 404, ['code' => 'activation_not_found']); }
        if ($playerId !== '' && !hash_equals((string)$account['player_public_id'], $playerId)) { $pdo->rollBack(); bc_error('Activation/player mismatch', 403, ['code' => 'activation_player_mismatch']); }
        if (!verifyActivationCode($email, $code, (string)($account['pending_code_hash'] ?? ''), (int)($account['pending_expires_ms'] ?? 0))) { $pdo->rollBack(); bc_error('Activation code invalid', 403, ['code' => 'activation_code_invalid']); }
        $now = bc_now_ms();
        $accountId = (string)$account['account_public_id'];
        $playerId = (string)$account['player_public_id'];
        $stmt = $pdo->prepare("UPDATE accounts SET activated = 1, account_status = 'active', online_status = 'online', pending_code_hash = NULL, pending_expires_ms = NULL, verified_ms = :verified_ms, last_login_ms = :last_login_ms, last_seen_ms = :last_seen_ms, updated_ms = :updated_ms, verified_at = NOW(), last_login_at = NOW(), last_seen_at = NOW(), last_ip_hash = :ip_hash, last_user_agent_hash = :ua_hash WHERE account_public_id = :account_id");
        $stmt->execute([
            ':verified_ms' => $now,
            ':last_login_ms' => $now,
            ':last_seen_ms' => $now,
            ':updated_ms' => $now,
            ':ip_hash' => bc_client_ip_hash(),
            ':ua_hash' => bc_user_agent_hash(),
            ':account_id' => $accountId,
        ]);
        $profile = bc_sql_set_player_linked($playerId);
        $session = bc_sql_create_linked_session($playerId, $accountId);
        bc_sql_log_account_status($accountId, $playerId, (string)($session['session']['sid'] ?? ''), 'bind_verify', 'online');
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    return ['ok' => true, 'profile' => $profile, 'session' => $session['session'], 'sessionJwt' => $session['sessionJwt'], 'message' => 'Welcome, Resident Player.'];
}

function bc_sql_account_login(array $payload): array
{
    $identifier = bc_clean_string($payload['identifier'] ?? $payload['email'] ?? $payload['name'] ?? '', 120);
    $password = (string)($payload['password'] ?? '');
    if ($identifier === '' || $password === '') bc_error('Invalid login', 401, ['code' => 'invalid_login']);
    $account = bc_sql_account_find_by_identifier_and_password($identifier, $password);
    if (!$account) {
        bc_log_security('sql_account_login_failed', ['identifierHash' => hash('sha256', strtolower($identifier))]);
        bc_error('Invalid login', 401, ['code' => 'invalid_login']);
    }
    if (($account['account_status'] ?? '') === 'blocked') bc_error('Invalid login', 403, ['code' => 'invalid_login']);
    $playerId = (string)$account['player_public_id'];
    $profile = bc_sql_set_player_linked($playerId);
    $session = bc_sql_create_linked_session($playerId, (string)$account['account_public_id']);
    $now = bc_now_ms();
    $stmt = bc_sql_db()->prepare("UPDATE accounts SET online_status = 'online', last_login_ms = :last_login_ms, last_seen_ms = :last_seen_ms, updated_ms = :updated_ms, last_login_at = NOW(), last_seen_at = NOW(), last_ip_hash = :ip_hash, last_user_agent_hash = :ua_hash WHERE account_public_id = :account_id");
    $stmt->execute([
        ':last_login_ms' => $now,
        ':last_seen_ms' => $now,
        ':updated_ms' => $now,
        ':ip_hash' => bc_client_ip_hash(),
        ':ua_hash' => bc_user_agent_hash(),
        ':account_id' => (string)$account['account_public_id'],
    ]);
    bc_sql_log_account_status((string)$account['account_public_id'], $playerId, (string)($session['session']['sid'] ?? ''), 'login', 'online');
    return ['ok' => true, 'profile' => $profile, 'session' => $session['session'], 'sessionJwt' => $session['sessionJwt']];
}

function bc_sql_account_logout(array $payload): array
{
    $token = bc_get_session_token($payload);
    $verified = bc_sql_verify_server_session($token);
    $session = $verified['ok'] ? $verified['session'] : [];
    $sid = bc_clean_string($payload['sid'] ?? ($session['sid'] ?? ''), 80);
    $playerId = bc_clean_string($payload['playerId'] ?? ($session['playerId'] ?? ''), 96);
    $accountId = bc_clean_string($payload['accountId'] ?? ($session['accountId'] ?? ''), 80);
    $now = bc_now_ms();
    if ($sid !== '') {
        $stmt = bc_sql_db()->prepare('UPDATE sessions SET revoked = 1, logout_ms = :logout_ms, updated_ms = :updated_ms WHERE public_id = :sid');
        $stmt->execute([':logout_ms' => $now, ':updated_ms' => $now, ':sid' => $sid]);
    }
    bc_sql_mark_account_offline($accountId, $playerId, $sid, 'logout');
    return ['ok' => true];
}
