<?php
/** JSON-Datei-Storage mit Locking. Läuft ohne MySQL/SQLite auf XAMPP/Synology. */
declare(strict_types=1);

function bc_storage_path(string $key): string
{
    $config = $GLOBALS['BC_CONFIG'];
    $file = $config['storage_files'][$key] ?? ($key . '.json');
    return rtrim($config['storage_dir'], '/\\') . DIRECTORY_SEPARATOR . $file;
}

function bc_storage_sql_mode(): bool
{
    return (($GLOBALS['BC_CONFIG']['storage_driver'] ?? 'file') === 'sql');
}

function bc_storage_dir(): string
{
    return rtrim((string)($GLOBALS['BC_CONFIG']['storage_dir'] ?? (__DIR__ . '/data')), '/\\');
}

function bc_storage_ensure_dir(bool $hardFail = true): bool
{
    $dir = bc_storage_dir();
    if (!is_dir($dir)) {
        $ok = @mkdir($dir, 0775, true);
        clearstatcache(true, $dir);
        if (!$ok && !is_dir($dir)) {
            if ($hardFail) bc_error('Server data directory is not writable', 500, ['path' => $dir, 'hint' => 'Create server/data and give the PHP/Web Station user write permission.']);
            return false;
        }
    }
    if (!is_writable($dir)) {
        if ($hardFail) bc_error('Server data directory is not writable', 500, ['path' => $dir, 'hint' => 'Set server/data permissions to 775/755 plus correct owner, or use SQL storage only with writable temp/rate storage disabled.']);
        return false;
    }
    return true;
}

function bc_storage_is_noncritical_sql_key(string $key): bool
{
    return bc_storage_sql_mode() && in_array($key, ['rate', 'logs'], true);
}

function bc_storage_init(): void
{
    $sqlMode = bc_storage_sql_mode();
    $hardFail = !$sqlMode;
    if (!bc_storage_ensure_dir($hardFail)) {
        return;
    }

    $keys = ['scores', 'runs', 'events', 'rate', 'players', 'sessions', 'accounts', 'info'];
    if (!$sqlMode) {
        $keys = array_merge($keys, ['admin_config', 'admin_items', 'admin_backups']);
    }

    foreach ($keys as $key) {
        $path = bc_storage_path($key);
        if (is_file($path)) continue;
        $ok = @file_put_contents($path, json_encode(['updatedAt' => bc_now_ms(), 'items' => []], JSON_PRETTY_PRINT), LOCK_EX);
        if ($ok === false && !$sqlMode) {
            bc_error('Server storage file is not writable', 500, ['path' => $path, 'hint' => 'Fix file/folder permissions for server/data.']);
        }
    }
}

function bc_storage_read(string $key): array
{
    $path = bc_storage_path($key);
    if (!is_file($path) || !is_readable($path)) return ['updatedAt' => bc_now_ms(), 'items' => []];
    $raw = @file_get_contents($path);
    if ($raw === false) return ['updatedAt' => bc_now_ms(), 'items' => []];
    $data = json_decode((string)$raw, true);
    return is_array($data) ? $data : ['updatedAt' => bc_now_ms(), 'items' => []];
}

function bc_storage_write(string $key, array $data): void
{
    $path = bc_storage_path($key);
    $dir = dirname($path);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    if (!is_writable($dir)) {
        if (bc_storage_is_noncritical_sql_key($key)) return;
        bc_error('Server storage file is not writable', 500, ['path' => $path, 'hint' => 'PHP has no write permission. On Synology, grant Web Station/PHP user write access to server/data.']);
    }
    $data['updatedAt'] = bc_now_ms();
    $tmp = $path . '.tmp';
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $ok = @file_put_contents($tmp, $json, LOCK_EX);
    if ($ok === false) {
        if (bc_storage_is_noncritical_sql_key($key)) return;
        bc_error('Server storage temp file is not writable', 500, ['path' => $tmp, 'hint' => 'Fix write permissions for server/data.']);
    }
    if (!@rename($tmp, $path)) {
        @unlink($tmp);
        if (bc_storage_is_noncritical_sql_key($key)) return;
        bc_error('Server storage rename failed', 500, ['path' => $path, 'hint' => 'Fix permissions/ownership for server/data.']);
    }
}

function bc_storage_transaction(string $key, callable $callback): mixed
{
    $path = bc_storage_path($key);
    $dir = dirname($path);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    if (!is_writable($dir)) {
        if (bc_storage_is_noncritical_sql_key($key)) {
            $data = ['updatedAt' => bc_now_ms(), 'items' => []];
            return $callback($data);
        }
        bc_error('Server data directory is not writable', 500, ['path' => $dir, 'hint' => 'Create/fix server/data permissions.']);
    }
    $lock = @fopen($path . '.lock', 'c+');
    if (!$lock) {
        if (bc_storage_is_noncritical_sql_key($key)) {
            $data = ['updatedAt' => bc_now_ms(), 'items' => []];
            return $callback($data);
        }
        bc_error('Storage lock failed', 500, ['path' => $path . '.lock']);
    }
    flock($lock, LOCK_EX);
    try {
        $data = bc_storage_read($key);
        $result = $callback($data);
        if (is_array($result)) {
            bc_storage_write($key, $result);
            return $result;
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function bc_log_security(string $event, array $context = []): void
{
    $line = json_encode([
        'ts' => date('c'),
        'ipHash' => bc_client_ip_hash(),
        'userAgentHash' => bc_user_agent_hash(),
        'event' => $event,
        'context' => $context,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . PHP_EOL;

    $path = bc_storage_path('logs');
    $dir = dirname($path);
    if (!is_dir($dir)) @mkdir($dir, 0775, true);
    if (!is_writable($dir) && bc_storage_sql_mode()) return;
    $ok = @file_put_contents($path, $line, FILE_APPEND | LOCK_EX);
    if ($ok === false && !bc_storage_sql_mode()) {
        bc_error('Security log is not writable', 500, ['path' => $path]);
    }
}


function bc_admin_players_list(int $limit = 200): array
{
    $limit = max(1, min(500, $limit));
    $store = bc_storage_read('players');
    $items = is_array($store['items'] ?? null) ? array_values($store['items']) : [];
    usort($items, static fn(array $a, array $b): int => (int)($b['updatedAt'] ?? 0) <=> (int)($a['updatedAt'] ?? 0));
    return [
        'ok' => true,
        'count' => count($items),
        'players' => array_slice($items, 0, $limit),
    ];
}


function bc_admin_player_update(string $playerId, array $changes): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $pidHash = hash('sha256', $playerId);
    $now = bc_now_ms();
    $updated = null;

    bc_storage_transaction('players', function (array $data) use ($pidHash, $playerId, $changes, $now, &$updated) {
        $items = $data['items'] ?? [];
        if (!isset($items[$pidHash]) || !is_array($items[$pidHash])) bc_error('Player not found', 404);
        $existing = $items[$pidHash];
        $merged = array_replace_recursive($existing, $changes);
        $merged['playerId'] = $playerId;
        $merged['playerIdHash'] = $pidHash;
        $merged['playerName'] = bc_clean_player_name($merged['playerName'] ?? $existing['playerName'] ?? 'Grower');
        $merged['playerTag'] = bc_clean_string((string)($merged['playerTag'] ?? $existing['playerTag'] ?? '0000'), 8) ?: '0000';
        $merged['displayName'] = $merged['playerName'] . '#' . $merged['playerTag'];
        $merged['updatedAt'] = $now;
        $items[$pidHash] = $merged;
        $data['items'] = $items;
        $updated = $merged;
        return $data;
    });

    return ['ok' => true, 'profile' => bc_public_player_profile($updated ?? [])];
}

function bc_admin_player_delete(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $pidHash = hash('sha256', $playerId);
    $deleted = false;
    bc_storage_transaction('players', function (array $data) use ($pidHash, &$deleted) {
        $items = $data['items'] ?? [];
        if (isset($items[$pidHash])) { unset($items[$pidHash]); $deleted = true; }
        $data['items'] = $items;
        return $data;
    });
    if (!$deleted) bc_error('Player not found', 404);

    bc_storage_transaction('accounts', function (array $data) use ($playerId) {
        $items = $data['items'] ?? [];
        foreach ($items as $key => $acc) {
            if (!is_array($acc)) continue;
            if ((string)($acc['playerId'] ?? '') !== $playerId) continue;
            $acc['activated'] = false;
            $acc['onlineStatus'] = 'offline';
            $acc['accountStatus'] = 'deleted';
            $acc['updatedAt'] = bc_now_ms();
            $items[$key] = $acc;
        }
        $data['items'] = $items;
        return $data;
    });

    $revoked = 0;
    bc_storage_transaction('sessions', function (array $data) use ($playerId, &$revoked) {
        $items = $data['items'] ?? [];
        foreach ($items as $sid => $session) {
            if (!is_array($session)) continue;
            if ((string)($session['playerId'] ?? '') !== $playerId) continue;
            if (!empty($session['revoked'])) continue;
            $session['revoked'] = true;
            $session['updatedAt'] = bc_now_ms();
            $items[$sid] = $session;
            $revoked++;
        }
        $data['items'] = $items;
        return $data;
    });

    return ['ok' => true, 'deleted' => true, 'playerId' => $playerId, 'linkedAccountsDeactivated' => true, 'sessionsRevoked' => $revoked];
}


function bc_admin_accounts_list(int $limit = 200): array
{
    $limit = max(1, min(500, $limit));
    $store = bc_storage_read('accounts');
    $items = is_array($store['items'] ?? null) ? array_values($store['items']) : [];
    usort($items, static fn(array $a, array $b): int => (int)($b['updatedAt'] ?? 0) <=> (int)($a['updatedAt'] ?? 0));
    $accounts = array_map(static function(array $a): array {
        return [
            'accountId' => (string)($a['accountId'] ?? ''),
            'email' => (string)($a['email'] ?? ''),
            'playerId' => (string)($a['playerId'] ?? ''),
            'playerName' => (string)($a['playerName'] ?? 'Grower'),
            'playerTag' => (string)($a['playerTag'] ?? '0000'),
            'displayName' => (string)($a['displayName'] ?? 'Grower#0000'),
            'activated' => !empty($a['activated']),
            'accountStatus' => (string)($a['accountStatus'] ?? (!empty($a['activated']) ? 'active' : 'pending')),
            'onlineStatus' => (string)($a['onlineStatus'] ?? 'offline'),
            'updatedAt' => (int)($a['updatedAt'] ?? 0),
        ];
    }, array_slice($items, 0, $limit));
    return ['ok' => true, 'count' => count($accounts), 'accounts' => $accounts];
}

function bc_admin_account_delete(string $emailOrAccountId): array
{
    $needle = trim($emailOrAccountId);
    if ($needle === '') bc_error('account identifier required', 422);
    $deleted = null;
    bc_storage_transaction('accounts', function(array $data) use ($needle, &$deleted) {
        $items = $data['items'] ?? [];
        foreach ($items as $key => $row) {
            if (!is_array($row)) continue;
            if ((string)($row['accountId'] ?? '') === $needle || strtolower((string)($row['email'] ?? '')) === strtolower($needle)) {
                $deleted = ['accountId' => (string)($row['accountId'] ?? ''), 'email' => (string)($row['email'] ?? ''), 'playerId' => (string)($row['playerId'] ?? '')];
                unset($items[$key]);
                break;
            }
        }
        $data['items'] = $items;
        return $data;
    });
    if (!$deleted) bc_error('Account not found', 404);

    $playerId = (string)($deleted['playerId'] ?? '');
    if ($playerId !== '') {
        bc_storage_transaction('sessions', function(array $data) use ($playerId) {
            $items = $data['items'] ?? [];
            foreach ($items as $sid => $session) {
                if (!is_array($session)) continue;
                if ((string)($session['playerId'] ?? '') !== $playerId) continue;
                $session['revoked'] = true;
                $session['updatedAt'] = bc_now_ms();
                $items[$sid] = $session;
            }
            $data['items'] = $items;
            return $data;
        });
    }

    return ['ok' => true, 'deleted' => true, 'sessionsRevoked' => true] + $deleted;
}


function bc_admin_player_detail(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $pidHash = hash('sha256', $playerId);
    $players = bc_storage_read('players');
    $profile = $players['items'][$pidHash] ?? null;
    if (!is_array($profile)) bc_error('Player not found', 404);
    $accountsStore = bc_storage_read('accounts');
    $accounts = [];
    foreach (($accountsStore['items'] ?? []) as $account) {
        if (!is_array($account) || (string)($account['playerId'] ?? '') !== $playerId) continue;
        if ((string)($account['accountStatus'] ?? '') === 'deleted') continue;
        $accounts[] = [
            'accountId' => (string)($account['accountId'] ?? ''),
            'playerId' => (string)($account['playerId'] ?? ''),
            'email' => (string)($account['email'] ?? ''),
            'playerName' => (string)($account['playerName'] ?? ''),
            'playerTag' => (string)($account['playerTag'] ?? ''),
            'displayName' => (string)($account['displayName'] ?? ''),
            'activated' => !empty($account['activated']),
            'accountStatus' => (string)($account['accountStatus'] ?? 'active'),
            'onlineStatus' => (string)($account['onlineStatus'] ?? 'offline'),
            'createdAt' => (int)($account['createdAt'] ?? 0),
            'updatedAt' => (int)($account['updatedAt'] ?? 0),
            'verifiedAt' => (int)($account['verifiedAt'] ?? 0),
            'lastLoginAt' => (int)($account['lastLoginAt'] ?? 0),
            'lastSeenAt' => (int)($account['lastSeenAt'] ?? 0),
        ];
    }
    $sessionsStore = bc_storage_read('sessions');
    $sessions = [];
    foreach (($sessionsStore['items'] ?? []) as $session) {
        if (!is_array($session) || (string)($session['playerId'] ?? '') !== $playerId) continue;
        $sessions[] = [
            'sid' => (string)($session['sid'] ?? ''),
            'accountId' => (string)($session['accountId'] ?? ''),
            'revoked' => !empty($session['revoked']),
            'guest' => !empty($session['guest']),
            'createdAt' => (int)($session['createdAt'] ?? 0),
            'updatedAt' => (int)($session['updatedAt'] ?? 0),
            'lastSeenAt' => (int)($session['lastSeenAt'] ?? 0),
            'expiresAt' => (int)($session['expiresAt'] ?? 0),
        ];
    }
    usort($sessions, static fn(array $a, array $b): int => (int)($b['updatedAt'] ?? 0) <=> (int)($a['updatedAt'] ?? 0));
    return ['ok'=>true, 'player'=>bc_public_player_profile($profile), 'accounts'=>$accounts, 'sessions'=>array_slice($sessions, 0, 20)];
}

function bc_admin_status_value(string $status, string $fallback = 'active'): string
{
    $status = bc_clean_string($status, 24);
    return in_array($status, ['pending', 'active', 'limited', 'blocked', 'deleted'], true) ? $status : $fallback;
}

function bc_admin_player_create(array $payload): array
{
    $name = bc_clean_player_name($payload['playerName'] ?? $payload['name'] ?? '', '');
    if ($name === '') bc_error('playerName required', 422);
    $tag = preg_replace('/\D+/', '', (string)($payload['playerTag'] ?? $payload['tag'] ?? ''));
    if ($tag === '') $tag = str_pad((string)random_int(0, 9999), 4, '0', STR_PAD_LEFT);
    $tag = substr(str_pad($tag, 4, '0', STR_PAD_LEFT), 0, 8);
    $email = bc_account_email((string)($payload['email'] ?? ''));
    $password = (string)($payload['password'] ?? '');
    $makeAccount = $password !== '' || $email !== '' || !empty($payload['createAccount']);
    if ($makeAccount && bc_account_password_error($password) !== '') bc_error('Weak password', 422, ['code' => bc_account_password_error($password)]);
    if ($email !== '' && !bc_account_email_valid($email)) bc_error('Invalid email', 422, ['code' => 'invalid_email']);

    $players = bc_storage_read('players');
    foreach (($players['items'] ?? []) as $profile) {
        if (is_array($profile) && (string)($profile['playerName'] ?? '') === $name && (string)($profile['accountStatus'] ?? 'active') !== 'deleted') {
            bc_error('Name bereits vergeben!', 409, ['code'=>'duplicate_name']);
        }
    }
    $accountsStore = bc_storage_read('accounts');
    foreach (($accountsStore['items'] ?? []) as $account) {
        if (is_array($account) && (string)($account['playerName'] ?? '') === $name && (string)($account['accountStatus'] ?? 'active') !== 'deleted') {
            bc_error('Name bereits vergeben!', 409, ['code'=>'duplicate_name']);
        }
    }

    $playerId = bc_server_player_id();
    $playerIdHash = hash('sha256', $playerId);
    $profile = bc_default_player_profile($playerId, $playerIdHash, $name, $tag);
    $profile['guest'] = !$makeAccount;
    $profile['linked'] = $makeAccount;
    $profile['accountStatus'] = 'active';
    $profile['isPersistent'] = true;
    $profile['level'] = bc_int($payload['level'] ?? 1, 1, 999, 1);
    $profile['xp'] = bc_int($payload['xp'] ?? 0, 0, 999999999, 0);
    $profile['totalXp'] = bc_int($payload['totalXp'] ?? 0, 0, 999999999, 0);
    $profile['seeds'] = bc_int($payload['seeds'] ?? 0, 0, 999999999, 0);
    $profile['terps'] = bc_int($payload['terps'] ?? 0, 0, 999999999, 0);
    $profile['stats']['bestScore'] = bc_int($payload['bestScore'] ?? 0, 0, 999999999, 0);
    bc_storage_transaction('players', function(array $data) use ($playerIdHash, $profile) {
        $items = $data['items'] ?? [];
        $items[$playerIdHash] = $profile;
        $data['items'] = $items;
        return $data;
    });
    $account = null;
    if ($makeAccount) {
        $emailHash = $email !== '' ? hash('sha256', $email) : hash('sha256', 'player-password:' . $playerId);
        $now = bc_now_ms();
        $account = [
            'accountId' => 'bca_' . bc_random_hex(16),
            'email' => $email,
            'emailHash' => $emailHash,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'playerId' => $playerId,
            'playerIdHash' => $playerIdHash,
            'playerName' => $name,
            'playerTag' => $tag,
            'displayName' => $name . '#' . $tag,
            'activated' => true,
            'accountStatus' => 'active',
            'onlineStatus' => 'offline',
            'verifiedAt' => $now,
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        bc_storage_transaction('accounts', function(array $data) use ($emailHash, $account) {
            $items = $data['items'] ?? [];
            $items[$emailHash] = $account;
            $data['items'] = $items;
            return $data;
        });
    }
    bc_admin_audit('player_create', $playerId, ['playerName'=>$name, 'playerTag'=>$tag, 'accountCreated'=>$makeAccount]);
    return ['ok'=>true, 'player'=>bc_public_player_profile($profile), 'account'=>$account];
}

function bc_admin_account_update(string $identifier, array $changes): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $updated = null;
    bc_storage_transaction('accounts', function(array $data) use ($identifier, $changes, &$updated) {
        $items = $data['items'] ?? [];
        foreach ($items as $key => $account) {
            if (!is_array($account)) continue;
            if ((string)($account['accountId'] ?? '') !== $identifier && strtolower((string)($account['email'] ?? '')) !== strtolower($identifier)) continue;
            foreach (['email','playerName','playerTag','displayName'] as $field) if (array_key_exists($field, $changes)) { $account[$field] = $field === 'playerName' ? bc_clean_player_name($changes[$field], '') : bc_clean_string((string)$changes[$field], $field === 'email' ? 190 : 96); }
            if (array_key_exists('activated', $changes)) $account['activated'] = !empty($changes['activated']);
            if (array_key_exists('accountStatus', $changes)) $account['accountStatus'] = bc_admin_status_value((string)$changes['accountStatus']);
            if (!empty($account['email'])) $account['emailHash'] = hash('sha256', bc_account_email((string)$account['email']));
            $account['updatedAt'] = bc_now_ms();
            $items[$key] = $account;
            $updated = $account;
            break;
        }
        $data['items'] = $items;
        return $data;
    });
    if (!$updated) bc_error('Account not found', 404);
    bc_admin_audit('account_update', (string)($updated['accountId'] ?? $identifier), $changes);
    return ['ok'=>true, 'updated'=>true, 'account'=>$updated];
}

function bc_admin_account_reset_password(string $identifier, string $password): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $err = bc_account_password_error($password);
    if ($err !== '') bc_error('Weak password', 422, ['code'=>$err]);
    $candidates = bc_account_find_candidates_by_identifier($identifier);
    $targetIds = [];
    $targetPlayerIds = [];
    foreach ($candidates as $account) {
        $aid = (string)($account['accountId'] ?? '');
        $pid = (string)($account['playerId'] ?? '');
        if ($aid !== '') $targetIds[$aid] = true;
        if ($pid !== '') $targetPlayerIds[$pid] = true;
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $now = bc_now_ms();
    $updated = [];
    bc_storage_transaction('accounts', function(array $data) use ($identifier, $hash, $now, &$updated, &$targetIds, &$targetPlayerIds) {
        $items = $data['items'] ?? [];
        foreach ($items as $account) {
            if (!is_array($account)) continue;
            if ((string)($account['accountStatus'] ?? 'active') === 'deleted') continue;
            if ((string)($account['accountId'] ?? '') === $identifier || strtolower((string)($account['email'] ?? '')) === strtolower($identifier) || (string)($account['playerId'] ?? '') === $identifier) {
                $aid = (string)($account['accountId'] ?? '');
                $pid = (string)($account['playerId'] ?? '');
                if ($aid !== '') $targetIds[$aid] = true;
                if ($pid !== '') $targetPlayerIds[$pid] = true;
            }
        }
        foreach ($items as $key => $account) {
            if (!is_array($account)) continue;
            $aid = (string)($account['accountId'] ?? '');
            $pid = (string)($account['playerId'] ?? '');
            if ($aid === '' || (!isset($targetIds[$aid]) && !isset($targetPlayerIds[$pid]))) continue;
            if ((string)($account['accountStatus'] ?? 'active') === 'deleted') continue;
            $account['passwordHash'] = $hash;
            $account['activated'] = true;
            $account['accountStatus'] = 'active';
            $account['onlineStatus'] = 'offline';
            $account['pendingCodeHash'] = null;
            $account['pendingExpiresAt'] = null;
            $account['verifiedAt'] = $account['verifiedAt'] ?? $now;
            $account['updatedAt'] = $now;
            $items[$key] = $account;
            $updated[] = $account;
        }
        $data['items'] = $items;
        return $data;
    });
    if (!$updated) bc_error('Account not found', 404);
    bc_admin_audit('account_password_reset', (string)($updated[0]['accountId'] ?? $identifier), ['reset'=>true, 'accounts'=>count($updated)]);
    return ['ok'=>true, 'passwordReset'=>true, 'accountId'=>(string)($updated[0]['accountId'] ?? $identifier), 'accountsUpdated'=>count($updated), 'accounts'=>$updated];
}

function bc_admin_account_ban(string $identifier, bool $blocked = true): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $target = null;
    $status = $blocked ? 'blocked' : 'active';
    bc_storage_transaction('accounts', function(array $data) use ($identifier, $blocked, $status, &$target) {
        $items = $data['items'] ?? [];
        foreach ($items as $key => $account) {
            if (!is_array($account)) continue;
            if ((string)($account['accountId'] ?? '') !== $identifier && strtolower((string)($account['email'] ?? '')) !== strtolower($identifier)) continue;
            $account['accountStatus'] = $status;
            $account['activated'] = !$blocked;
            $account['onlineStatus'] = 'offline';
            $account['updatedAt'] = bc_now_ms();
            $items[$key] = $account;
            $target = $account;
            break;
        }
        $data['items'] = $items;
        return $data;
    });
    if (!$target) bc_error('Account not found', 404);
    $playerId = (string)($target['playerId'] ?? '');
    if ($playerId !== '') {
        $pidHash = hash('sha256', $playerId);
        bc_storage_transaction('players', function(array $data) use ($pidHash, $status) {
            $items = $data['items'] ?? [];
            if (isset($items[$pidHash]) && is_array($items[$pidHash])) {
                $items[$pidHash]['accountStatus'] = $status;
                $items[$pidHash]['updatedAt'] = bc_now_ms();
            }
            $data['items'] = $items;
            return $data;
        });
        bc_storage_transaction('sessions', function(array $data) use ($playerId) {
            $items = $data['items'] ?? [];
            foreach ($items as $sid => $session) {
                if (is_array($session) && (string)($session['playerId'] ?? '') === $playerId) { $session['revoked'] = true; $session['updatedAt'] = bc_now_ms(); $items[$sid] = $session; }
            }
            $data['items'] = $items;
            return $data;
        });
    }
    bc_admin_audit($blocked ? 'account_ban' : 'account_unban', (string)($target['accountId'] ?? $identifier), []);
    return ['ok'=>true, 'accountId'=>(string)($target['accountId'] ?? $identifier), 'accountStatus'=>$status];
}

function bc_admin_security_logs(int $limit = 200): array
{
    $limit = max(1, min(500, $limit));
    $path = bc_storage_path('logs');
    if (!is_file($path)) {
        return ['ok' => true, 'count' => 0, 'logs' => []];
    }

    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    $lines = array_slice($lines, -$limit);
    $logs = [];
    foreach (array_reverse($lines) as $line) {
        $row = json_decode((string)$line, true);
        if (is_array($row)) $logs[] = $row;
    }

    return [
        'ok' => true,
        'count' => count($logs),
        'logs' => $logs,
    ];
}

/**
 * Erstellt den Default-Serverstand eines Spielers.
 *
 * Lokale Werte wie XP/Seeds vom Browser werden NICHT übernommen.
 * Nur Name/Tag dienen als Anzeige.
 */
function bc_default_player_profile(string $playerId, string $playerIdHash, string $playerName, string $playerTag): array
{
    $now = bc_now_ms();

    return [
        'playerId' => $playerId,
        'playerIdHash' => $playerIdHash,

        'playerName' => $playerName,
        'playerTag' => $playerTag,
        'displayName' => $playerName . '#' . $playerTag,

        'guest' => true,
        'linked' => false,

        'level' => 1,
        'xp' => 0,
        'xpNext' => bc_account_xp_for_level(1),
        'totalXp' => 0,

        'seeds' => 0,
        'terps' => 0,

        'skills' => [],

        'loadout' => [
            'primary' => 'basic',
            'passive' => '',
            'active' => '',
        ],

        'loadouts' => [
            [
                'name' => 'Default',
                'primary' => 'basic',
                'passive' => '',
                'active' => '',
            ],
        ],

        'activeLoadoutIndex' => 0,

        'unlocks' => [
            'weapons' => ['basic'],
            'passives' => [],
            'actives' => [],
            'drones' => [],
            'events' => ['budstorm'],
            'skins' => ['default'],
            'uiThemes' => ['dark_lab'],
        ],

        'stats' => [
            'totalRuns' => 0,
            'totalScore' => 0,
            'bestScore' => 0,
            'totalKills' => 0,
            'totalBuds' => 0,
            'bestCombo' => 0,
            'bossesKilled' => 0,
            'eventsCompleted' => 0,
            'playtimeMs' => 0,
            'lifetimeXp' => 0,
            'highestLevel' => 1,
        ],

        'cosmetics' => [
            'podSkin' => 'default',
            'laserColor' => 'green',
            'droneSkin' => 'default',
            'uiTheme' => 'dark_lab',
        ],

        'progress' => [
            'campaignLevel' => 1,
            'campaignCompleted' => false,
            'infernoUnlocked' => false,
            'lastEventPlayed' => '',
        ],

        'premium' => [
            'infernoCores' => 0,
            'ownedPacks' => [],
            'battlePassLevel' => 0,
        ],

        'daily' => [
            'lastLoginDay' => 0,
            'streak' => 0,
            'completedTasks' => [],
        ],

        'badges' => [
            'unlocked' => [],
            'badgeRewards' => [
                'xp' => 0,
                'seeds' => 0,
                'terps' => 0,
            ],
            'lastUnlocks' => [],
        ],

        'createdAt' => $now,
        'updatedAt' => $now,
        'lastSeenAt' => $now,
    ];
}

/**
 * Account-XP-Kurve.
 * Muss zur JS-Progression passen.
 */
function bc_account_xp_for_level(int $level): int
{
    $level = max(1, $level);

    return (int) round(
        500 + $level * 220 + pow($level, 1.85) * 95
    );
}

/**
 * Normalisiert Level/XP gegen die Account-Kurve.
 * xp ist der Fortschritt innerhalb des aktuellen Levels; totalXp bleibt
 * kumuliert für Badges, Analytics und langfristige Meilensteine.
 */
function bc_normalize_account_progress(int $level, int $xp): array
{
    $maxLevel = 100;
    $level = max(1, min($maxLevel, $level));
    $xp = max(0, $xp);

    while ($level < $maxLevel) {
        $need = bc_account_xp_for_level($level);
        if ($xp < $need) break;
        $xp -= $need;
        $level++;
    }

    if ($level >= $maxLevel) {
        $level = $maxLevel;
        $xp = min($xp, bc_account_xp_for_level($level));
    }

    return [
        'level' => $level,
        'xp' => $xp,
        'xpNext' => bc_account_xp_for_level($level),
    ];
}

/**
 * Run-Reward-Kurve für die dauerhafte Account-Progression.
 * Score bleibt Ranking-Metrik; XP/Seeds/Terps werden daraus serverseitig
 * kontrolliert abgeleitet.
 */
function bc_run_progression_rewards(array $score, int $serverScore): array
{
    $buds = (int) ($score['buds'] ?? 0);
    $kills = (int) ($score['kills'] ?? 0);
    $level = (int) ($score['level'] ?? 1);
    $combo = (int) ($score['combo'] ?? 0);
    $timeMs = (int) ($score['timeMs'] ?? 0);
    $damageTaken = (int) ($score['damageTaken'] ?? 0);

    $xp = (int) round(
        max(25, $serverScore / 120)
        + ($buds * 3)
        + ($kills * 18)
        + (max(1, $level) * 35)
        + ($combo * 4)
        + min(180, floor($timeMs / 10000))
    );

    $xp = max(25, min(4500, $xp));

    $seeds =
        1
        + (int) floor(max(1, $level) / 5)
        + (int) floor($serverScore / 25000)
        + (int) floor($combo / 75);

    $terps =
        (int) floor($kills / 25)
        + (int) floor($combo / 60)
        + ($damageTaken === 0 && $serverScore > 0 ? 1 : 0);

    return [
        'xp' => max(0, min(4500, $xp)),
        'seeds' => max(0, min(50, $seeds)),
        'terps' => max(0, min(12, $terps)),
    ];
}

/**
 * Leitet Level-Unlocks ab, ohne bestehende Shop-/Event-Unlocks zu verlieren.
 */
function bc_merge_progression_unlocks(array $unlocks, int $level): array
{
    $weaponByLevel = [
        1 => 'basic',
        3 => 'machinegun',
        5 => 'laser',
        8 => 'rockets',
        12 => 'cluster',
        16 => 'fireblaster',
        22 => 'plasmathrower',
        30 => 'singularity',
    ];

    $droneByLevel = [
        6 => 'attack_drone',
        10 => 'shield_drone',
        18 => 'drone_pair',
        28 => 'signal_swarm',
    ];

    $passiveByLevel = [
        4 => 'bud_magnet',
        9 => 'combo_stabilizer',
        14 => 'seed_boost',
        24 => 'terp_resonance',
    ];

    $unlocks['weapons'] = is_array($unlocks['weapons'] ?? null) ? $unlocks['weapons'] : ['basic'];
    $unlocks['drones'] = is_array($unlocks['drones'] ?? null) ? $unlocks['drones'] : [];
    $unlocks['passives'] = is_array($unlocks['passives'] ?? null) ? $unlocks['passives'] : [];
    $unlocks['actives'] = is_array($unlocks['actives'] ?? null) ? $unlocks['actives'] : [];
    $unlocks['events'] = is_array($unlocks['events'] ?? null) ? $unlocks['events'] : ['budstorm'];
    $unlocks['skins'] = is_array($unlocks['skins'] ?? null) ? $unlocks['skins'] : ['default'];
    $unlocks['uiThemes'] = is_array($unlocks['uiThemes'] ?? null) ? $unlocks['uiThemes'] : ['dark_lab'];

    foreach ($weaponByLevel as $need => $id) {
        if ($level >= $need && !in_array($id, $unlocks['weapons'], true)) {
            $unlocks['weapons'][] = $id;
        }
    }

    foreach ($droneByLevel as $need => $id) {
        if ($level >= $need && !in_array($id, $unlocks['drones'], true)) {
            $unlocks['drones'][] = $id;
        }
    }

    foreach ($passiveByLevel as $need => $id) {
        if ($level >= $need && !in_array($id, $unlocks['passives'], true)) {
            $unlocks['passives'][] = $id;
        }
    }

    if ($level >= 15 && !in_array('inferno_event', $unlocks['events'], true)) {
        $unlocks['events'][] = 'inferno_event';
    }

    return $unlocks;
}

/**
 * Verbucht einen akzeptierten Run auf dem serverseitigen Spielerprofil.
 */
function bc_apply_run_progression(string $playerId, array $score, int $serverScore): array
{
    if (!bc_is_server_player_id($playerId)) {
        return [
            'ok' => false,
            'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0],
            'profile' => null,
        ];
    }

    $playerIdHash = hash('sha256', $playerId);
    $now = bc_now_ms();
    $rewards = bc_run_progression_rewards($score, $serverScore);
    $profile = null;

    bc_storage_transaction('players', function (array $data) use (
        $playerId,
        $playerIdHash,
        $score,
        $serverScore,
        $rewards,
        $now,
        &$profile
    ) {
        $items = $data['items'] ?? [];

        if (!isset($items[$playerIdHash]) || !is_array($items[$playerIdHash])) {
            $items[$playerIdHash] = bc_default_player_profile(
                $playerId,
                $playerIdHash,
                (string) ($score['playerName'] ?? 'Grower'),
                '0000'
            );
        }

        $defaults = bc_default_player_profile(
            $playerId,
            $playerIdHash,
            (string) ($items[$playerIdHash]['playerName'] ?? $score['playerName'] ?? 'Grower'),
            (string) ($items[$playerIdHash]['playerTag'] ?? '0000')
        );

        $item = array_replace_recursive($defaults, $items[$playerIdHash]);

        $oldLevel = (int) ($item['level'] ?? 1);
        $oldXp = (int) ($item['xp'] ?? 0);
        $totalXp = (int) ($item['totalXp'] ?? ($item['stats']['lifetimeXp'] ?? 0));

        $progress = bc_normalize_account_progress($oldLevel, $oldXp + $rewards['xp']);

        $item['level'] = $progress['level'];
        $item['xp'] = $progress['xp'];
        $item['xpNext'] = $progress['xpNext'];
        $item['totalXp'] = $totalXp + $rewards['xp'];

        $item['seeds'] = max(0, (int) ($item['seeds'] ?? 0) + $rewards['seeds']);
        $item['terps'] = max(0, (int) ($item['terps'] ?? 0) + $rewards['terps']);

        $item['stats'] = is_array($item['stats'] ?? null) ? $item['stats'] : [];
        $item['stats']['totalRuns'] = (int) ($item['stats']['totalRuns'] ?? 0) + 1;
        $item['stats']['totalScore'] = (int) ($item['stats']['totalScore'] ?? 0) + $serverScore;
        $item['stats']['bestScore'] = max((int) ($item['stats']['bestScore'] ?? 0), $serverScore);
        $item['stats']['totalKills'] = (int) ($item['stats']['totalKills'] ?? 0) + (int) ($score['kills'] ?? 0);
        $item['stats']['totalBuds'] = (int) ($item['stats']['totalBuds'] ?? 0) + (int) ($score['buds'] ?? 0);
        $item['stats']['bestCombo'] = max((int) ($item['stats']['bestCombo'] ?? 0), (int) ($score['combo'] ?? 0));
        $item['stats']['playtimeMs'] = (int) ($item['stats']['playtimeMs'] ?? 0) + (int) ($score['timeMs'] ?? 0);
        $item['stats']['lifetimeXp'] = (int) $item['totalXp'];
        $item['stats']['highestLevel'] = max((int) ($item['stats']['highestLevel'] ?? 1), (int) $item['level']);

        $item['unlocks'] = bc_merge_progression_unlocks(
            is_array($item['unlocks'] ?? null) ? $item['unlocks'] : [],
            (int) $item['level']
        );

        $item['progress'] = is_array($item['progress'] ?? null) ? $item['progress'] : [];
        $item['progress']['lastRunRewards'] = $rewards;
        $item['progress']['lastRunScore'] = $serverScore;
        $item['progress']['lastRunAt'] = $now;
        $item['progress']['levelUpsLastRun'] = max(0, (int) $item['level'] - $oldLevel);
        $item['progress']['infernoUnlocked'] = !empty($item['progress']['infernoUnlocked']) || (int) $item['level'] >= 15;

        if (($score['mode'] ?? '') === 'campaign') {
            $serverMission = function_exists('bc_campaign_mission_result') ? bc_campaign_mission_result($score) : ['success' => !empty($score['missionSuccess']), 'stars' => (int) ($score['missionStars'] ?? 0)];
            $score['missionSuccess'] = !empty($serverMission['success']);
            $score['missionStars'] = max(0, min(3, (int) ($serverMission['stars'] ?? 0)));
            $currentCampaign = max(1, min(130, (int) ($item['progress']['campaignLevel'] ?? 1)));
            $submittedCampaign = max(1, min(130, (int) ($score['campaignLevel'] ?? $currentCampaign)));
            $stars = max(0, min(3, (int) ($score['missionStars'] ?? 0)));
            $campaignStars = is_array($item['progress']['campaignStars'] ?? null) ? $item['progress']['campaignStars'] : [];
            $campaignStars[(string) $submittedCampaign] = max((int) ($campaignStars[(string) $submittedCampaign] ?? 0), $stars);
            $item['progress']['campaignStars'] = $campaignStars;
            $item['progress']['lastCampaignLevel'] = $submittedCampaign;
            $item['progress']['lastCampaignStars'] = $stars;

            if (!empty($score['missionSuccess']) && $submittedCampaign >= $currentCampaign) {
                $item['progress']['campaignLevel'] = min(130, $submittedCampaign + 1);
                $item['progress']['campaignCompleted'] = $submittedCampaign >= 130;
            }

            if (($item['progress']['campaignLevel'] ?? 1) >= 10 && !in_array('storm_control_protocol', $item['unlocks']['events'], true)) {
                $item['unlocks']['events'][] = 'storm_control_protocol';
            }
            if (($item['progress']['campaignLevel'] ?? 1) >= 25 && !in_array('storm_lattice', $item['unlocks']['passives'], true)) {
                $item['unlocks']['passives'][] = 'storm_lattice';
            }
            if (($item['progress']['campaignLevel'] ?? 1) >= 50 && !in_array('protocol_drone', $item['unlocks']['drones'], true)) {
                $item['unlocks']['drones'][] = 'protocol_drone';
            }
            if (($item['progress']['campaignLevel'] ?? 1) >= 75 && !in_array('tempest_skin', $item['unlocks']['skins'], true)) {
                $item['unlocks']['skins'][] = 'tempest_skin';
            }
        }

        $item['updatedAt'] = $now;
        $item['lastSeenAt'] = $now;

        $items[$playerIdHash] = $item;
        $data['items'] = $items;
        $profile = $item;

        return $data;
    });

    return [
        'ok' => true,
        'rewards' => $rewards,
        'profile' => bc_public_player_profile($profile ?? []),
    ];
}

/**
 * Synchronisiert ein Profil:
 * - existiert Profil: laden und Name/Tag aktualisieren
 * - existiert nicht: serverseitig neu erstellen
 *
 * Wichtig:
 * Der Server übernimmt KEINE XP/Seeds/Skills aus dem Client.
 */
function bc_sync_player_profile(string $playerId, string $playerName, string $playerTag): array
{
    /**
     * Guest-Profile bekommen eine serverseitige Player-ID.
     * Alte/lokale IDs wie UUIDs oder pending_guest_* werden nicht als Wahrheit übernommen,
     * sondern beim ersten Sync auf bcg_<32hex> migriert.
     */
    if (!bc_is_server_player_id($playerId)) {
        $playerId = bc_server_player_id();
    }

    $playerIdHash = hash('sha256', $playerId);
    $now = bc_now_ms();

    $profile = null;

    bc_storage_transaction('players', function (array $data) use (
        $playerId,
        $playerIdHash,
        $playerName,
        $playerTag,
        $now,
        &$profile
    ) {
        $items = $data['items'] ?? [];

        if (!isset($items[$playerIdHash]) || !is_array($items[$playerIdHash])) {
            $items[$playerIdHash] = bc_default_player_profile(
                $playerId,
                $playerIdHash,
                $playerName,
                $playerTag
            );
        }

        $defaults = bc_default_player_profile(
            $playerId,
            $playerIdHash,
            $playerName,
            $playerTag
        );

        $items[$playerIdHash] = array_replace_recursive(
            $defaults,
            $items[$playerIdHash]
        );

        $items[$playerIdHash]['playerId'] = $playerId;
        $items[$playerIdHash]['playerIdHash'] = $playerIdHash;
        $items[$playerIdHash]['playerName'] = $playerName;
        $items[$playerIdHash]['playerTag'] = $playerTag;
        $items[$playerIdHash]['displayName'] = $playerName . '#' . $playerTag;
        $items[$playerIdHash]['lastSeenAt'] = $now;
        $items[$playerIdHash]['updatedAt'] = $now;

        $profile = $items[$playerIdHash];

        $data['items'] = $items;

        return $data;
    });

    bc_info_record('profile_sync', [
        'playerIdHash' => $playerIdHash,
        'guest' => true,
    ]);

    return bc_public_player_profile($profile ?? []);
}


function bc_public_player_profile_lookup(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') return ['ok' => false, 'error' => 'missing_player_id'];
    $players = bc_storage_read('players');
    $hash = hash('sha256', $playerId);
    $profile = null;
    if (isset($players['items'][$hash]) && is_array($players['items'][$hash])) {
        $profile = $players['items'][$hash];
    } else {
        foreach (($players['items'] ?? []) as $candidate) {
            if (is_array($candidate) && ($candidate['playerId'] ?? '') === $playerId) { $profile = $candidate; break; }
        }
    }
    if (!$profile) return ['ok' => false, 'error' => 'profile_not_found'];
    $public = bc_public_player_profile($profile);
    $scores = bc_storage_read('scores');
    $rows = array_values(array_filter($scores['items'] ?? [], fn($s) => is_array($s) && (($s['playerId'] ?? '') === $playerId)));
    usort($rows, fn($a, $b) => (($b['score'] ?? 0) <=> ($a['score'] ?? 0)) ?: (($a['createdAt'] ?? 0) <=> ($b['createdAt'] ?? 0)));
    $public['publicScores'] = array_slice(array_map(fn($s) => [
        'mode' => (string)($s['mode'] ?? ''),
        'score' => (int)($s['score'] ?? 0),
        'level' => (int)($s['level'] ?? 0),
        'timeMs' => (int)($s['timeMs'] ?? 0),
        'buds' => (int)($s['buds'] ?? 0),
        'kills' => (int)($s['kills'] ?? 0),
        'combo' => (int)($s['combo'] ?? 0),
        'createdAt' => (int)($s['createdAt'] ?? 0),
    ], $rows), 0, 8);
    $public['publicView'] = true;
    return ['ok' => true, 'profile' => $public];
}

function bc_public_player_profile_search(string $query, int $limit = 12): array
{
    $query = trim(bc_clean_string($query, 40));
    $limit = max(1, min(25, $limit));
    if ($query === '' || (function_exists('mb_strlen') ? mb_strlen($query, 'UTF-8') : strlen($query)) < 2) {
        return ['ok' => true, 'query' => $query, 'results' => []];
    }
    $compact = strtolower(preg_replace('/\s+/', '', $query) ?? $query);
    $nameOnly = str_contains($compact, '#') ? explode('#', $compact, 2)[0] : $compact;
    $players = bc_storage_read('players');
    $rows = [];
    foreach (($players['items'] ?? []) as $profile) {
        if (!is_array($profile)) continue;
        $playerId = (string)($profile['playerId'] ?? '');
        if ($playerId === '') continue;
        $playerName = strtolower((string)($profile['playerName'] ?? preg_replace('/\s*#\s*\d{4,8}\s*$/', '', (string)($profile['displayName'] ?? ''))));
        $tag = strtolower((string)($profile['playerTag'] ?? '0000'));
        $display = strtolower((string)($profile['displayName'] ?? ($playerName . '#' . $tag)));
        $profileCompact = strtolower(preg_replace('/\s+/', '', $playerName . '#' . $tag) ?? ($playerName . '#' . $tag));
        $displayCompact = strtolower(preg_replace('/\s+/', '', $display) ?? $display);
        $hit = str_contains($playerName, $nameOnly)
            || str_contains($display, $query)
            || str_contains($profileCompact, $compact)
            || str_contains($displayCompact, $compact)
            || hash_equals(strtolower($playerId), strtolower($query));
        if (!$hit) continue;
        $public = bc_public_player_profile($profile);
        $public['scoreRankHint'] = (int)($profile['stats']['bestScore'] ?? $profile['bestScore'] ?? 0);
        $rows[] = $public;
    }
    usort($rows, fn($a, $b) => ((int)($b['stats']['bestScore'] ?? 0) <=> (int)($a['stats']['bestScore'] ?? 0)) ?: strcmp((string)($a['displayName'] ?? ''), (string)($b['displayName'] ?? '')));
    return ['ok' => true, 'query' => $query, 'results' => array_slice($rows, 0, $limit)];
}

/**
 * Gibt nur sichere Profilfelder an den Client zurück.
 */
function bc_public_player_profile(array $profile): array
{
    $playerName = bc_clean_player_name($profile['playerName'] ?? preg_replace('/\s*#\s*\d{4,8}\s*$/', '', (string)($profile['displayName'] ?? 'Grower')));
    $playerTag = bc_clean_string((string)($profile['playerTag'] ?? '0000'), 8) ?: '0000';
    $playerTag = preg_replace('/\D+/', '', $playerTag) ?: '0000';
    $playerTag = str_pad(substr($playerTag, 0, 4), 4, '0', STR_PAD_LEFT);

    return [
        'playerId' => $profile['playerId'] ?? '',
        'playerName' => $playerName,
        'playerTag' => $playerTag,
        'displayName' => $playerName,
        'nameDetail' => '#' . $playerTag,

        'guest' => !empty($profile['guest']),
        'linked' => !empty($profile['linked']),

        'level' => (int) ($profile['level'] ?? 1),
        'xp' => (int) ($profile['xp'] ?? 0),
        'xpNext' => (int) ($profile['xpNext'] ?? bc_account_xp_for_level(1)),
        'totalXp' => (int) ($profile['totalXp'] ?? ($profile['stats']['lifetimeXp'] ?? 0)),

        'seeds' => (int) ($profile['seeds'] ?? 0),
        'terps' => (int) ($profile['terps'] ?? 0),

        // =============================
        // CORE SYSTEMS
        // =============================

        'skills' => is_array($profile['skills'] ?? null) ? $profile['skills'] : [],

        'loadout' => is_array($profile['loadout'] ?? null)
            ? $profile['loadout']
            : [
                'primary' => 'basic',
                'passive' => '',
                'active' => '',
            ],

        'loadouts' => is_array($profile['loadouts'] ?? null)
            ? $profile['loadouts']
            : [],

        'activeLoadoutIndex' => (int) ($profile['activeLoadoutIndex'] ?? 0),

        'unlocks' => is_array($profile['unlocks'] ?? null)
            ? $profile['unlocks']
            : [
                'weapons' => ['basic'],
                'passives' => [],
                'actives' => [],
                'drones' => [],
                'events' => [],
                'skins' => ['default'],
                'uiThemes' => ['dark_lab'],
            ],

        // =============================
        // META / PROGRESSION
        // =============================

        'stats' => is_array($profile['stats'] ?? null)
            ? $profile['stats']
            : [
                'totalRuns' => 0,
                'totalScore' => 0,
                'bestScore' => 0,
                'totalKills' => 0,
                'totalBuds' => 0,
                'bestCombo' => 0,
                'bossesKilled' => 0,
                'eventsCompleted' => 0,
                'playtimeMs' => 0,
                'lifetimeXp' => 0,
                'highestLevel' => 1,
            ],

        'progress' => is_array($profile['progress'] ?? null)
            ? $profile['progress']
            : [
                'campaignLevel' => 1,
                'campaignCompleted' => false,
                'infernoUnlocked' => false,
                'lastEventPlayed' => '',
            ],

        // =============================
        // COSMETICS / MONETIZATION
        // =============================

        'cosmetics' => is_array($profile['cosmetics'] ?? null)
            ? $profile['cosmetics']
            : [
                'podSkin' => 'default',
                'laserColor' => 'green',
                'droneSkin' => 'default',
                'uiTheme' => 'dark_lab',
            ],

        'premium' => is_array($profile['premium'] ?? null)
            ? $profile['premium']
            : [
                'infernoCores' => 0,
                'ownedPacks' => [],
                'battlePassLevel' => 0,
            ],

        // =============================
        // RETENTION SYSTEM
        // =============================

        'daily' => is_array($profile['daily'] ?? null)
            ? $profile['daily']
            : [
                'lastLoginDay' => 0,
                'streak' => 0,
                'completedTasks' => [],
            ],

        'badges' => is_array($profile['badges'] ?? null)
            ? $profile['badges']
            : [
                'unlocked' => [],
                'badgeRewards' => [
                    'xp' => 0,
                    'seeds' => 0,
                    'terps' => 0,
                ],
                'lastUnlocks' => [],
            ],

        // =============================
        // TIMESTAMPS
        // =============================

        'createdAt' => (int) ($profile['createdAt'] ?? 0),
        'updatedAt' => (int) ($profile['updatedAt'] ?? 0),
        'lastSeenAt' => (int) ($profile['lastSeenAt'] ?? 0),
    ];
}
function bc_account_email(string $email): string
{
    return strtolower(trim($email));
}

function bc_account_email_valid(string $email): bool
{
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

function bc_account_password_error(string $password): string
{
    if (strlen($password) < 8) return 'password_min_length';
    if (!preg_match('/[A-ZÄÖÜ]/u', $password)) return 'password_missing_uppercase';
    if (!preg_match('/[a-zäöüß]/u', $password)) return 'password_missing_lowercase';
    if (!preg_match('/\d/', $password)) return 'password_missing_number';
    if (!preg_match('/[^A-Za-z0-9ÄÖÜäöüß]/u', $password)) return 'password_missing_special';
    return '';
}

function bc_account_code_hash(string $email, string $code): string
{
    return bc_activation_code_hash($email, $code);
}

function bc_account_identifier_parts(string $identifier): array
{
    $needle = strtolower(trim($identifier));
    $compact = preg_replace('/\s+/', '', $needle) ?? $needle;
    $nickOnly = $needle;
    $tag = '';
    if (str_contains($compact, '#')) {
        [$nickOnly, $tag] = array_pad(explode('#', $compact, 2), 2, '');
        $nickOnly = trim($nickOnly);
        $tag = trim($tag);
    }
    return ['needle' => $needle, 'compact' => $compact, 'nickOnly' => $nickOnly, 'tag' => $tag, 'hasTag' => $tag !== ''];
}

function bc_account_find_candidates_by_identifier(string $identifier): array
{
    $parts = bc_account_identifier_parts($identifier);
    if ($parts['needle'] === '') return [];
    $store = bc_storage_read('accounts');
    $players = bc_storage_read('players');
    $matches = [];
    $seen = [];
    foreach (($store['items'] ?? []) as $account) {
        if (!is_array($account)) continue;
        if ((string)($account['accountStatus'] ?? 'active') === 'deleted') continue;
        $accountId = (string)($account['accountId'] ?? '');
        $playerId = (string)($account['playerId'] ?? '');
        $email = strtolower((string) ($account['email'] ?? ''));
        $playerName = strtolower((string) ($account['playerName'] ?? ''));
        $playerTag = strtolower((string) ($account['playerTag'] ?? '0000'));
        $displayName = strtolower((string) ($account['displayName'] ?? ''));
        $playerProfile = null;
        foreach (($players['items'] ?? []) as $profile) {
            if (is_array($profile) && (string)($profile['playerId'] ?? '') === $playerId) { $playerProfile = $profile; break; }
        }
        $profileName = strtolower((string)($playerProfile['playerName'] ?? ''));
        $profileTag = strtolower((string)($playerProfile['playerTag'] ?? '0000'));
        $profileDisplay = strtolower((string)($playerProfile['displayName'] ?? ''));
        $tagIdentifier = preg_replace('/\s+/', '', $playerName . '#' . $playerTag) ?? ($playerName . '#' . $playerTag);
        $displayCompact = preg_replace('/\s+/', '', $displayName) ?? $displayName;
        $profileTagIdentifier = preg_replace('/\s+/', '', $profileName . '#' . $profileTag) ?? ($profileName . '#' . $profileTag);
        $profileDisplayCompact = preg_replace('/\s+/', '', $profileDisplay) ?? $profileDisplay;
        $nameNeedle = $parts['hasTag'] ? $parts['nickOnly'] : $parts['needle'];
        $hit = $parts['needle'] === strtolower($accountId)
            || $parts['needle'] === strtolower($playerId)
            || $parts['needle'] === $email
            || $nameNeedle === $playerName
            || $parts['needle'] === $displayName
            || $parts['compact'] === $tagIdentifier
            || $parts['compact'] === $displayCompact
            || ($profileName !== '' && $nameNeedle === $profileName)
            || ($profileDisplay !== '' && $parts['needle'] === $profileDisplay)
            || ($profileName !== '' && $parts['compact'] === $profileTagIdentifier)
            || ($profileDisplay !== '' && $parts['compact'] === $profileDisplayCompact);
        if ($hit && $accountId !== '' && !isset($seen[$accountId])) {
            $seen[$accountId] = true;
            $matches[] = $account;
        }
    }
    usort($matches, fn($a, $b) => (int)($b['updatedAt'] ?? 0) <=> (int)($a['updatedAt'] ?? 0));
    return $matches;
}

function bc_account_find_by_identifier(string $identifier): ?array
{
    $matches = bc_account_find_candidates_by_identifier($identifier);
    return is_array($matches[0] ?? null) ? $matches[0] : null;
}

function bc_account_is_player_password_bind(array $account): bool
{
    $playerId = (string)($account['playerId'] ?? '');
    if ($playerId === '') return false;
    $expectedHash = hash('sha256', 'player-password:' . $playerId);
    return hash_equals($expectedHash, (string)($account['emailHash'] ?? ''));
}

function bc_account_repair_password_only_activation(array $account): array
{
    if (!bc_account_is_player_password_bind($account)) return $account;
    if (!empty($account['activated'])) return $account;
    $emailHash = (string)($account['emailHash'] ?? '');
    if ($emailHash === '') return $account;
    $now = bc_now_ms();
    bc_storage_transaction('accounts', function (array $data) use ($emailHash, $now, &$account) {
        $items = $data['items'] ?? [];
        if (!isset($items[$emailHash]) || !is_array($items[$emailHash])) return $data;
        $items[$emailHash]['activated'] = true;
        $items[$emailHash]['pendingCodeHash'] = null;
        $items[$emailHash]['pendingExpiresAt'] = null;
        $items[$emailHash]['verifiedAt'] = $items[$emailHash]['verifiedAt'] ?? $now;
        $items[$emailHash]['updatedAt'] = $now;
        $account = $items[$emailHash];
        $data['items'] = $items;
        return $data;
    });
    bc_info_record('account_password_only_activation_repaired', ['playerIdHash' => hash('sha256', (string)($account['playerId'] ?? ''))]);
    return $account;
}


function bc_account_password_matches_and_migrate(array $account, string $password): bool
{
    $stored = (string)($account['passwordHash'] ?? '');
    if ($stored === '') return false;
    if (password_verify($password, $stored)) return true;

    // Legacy compatibility for JSON/fallback storage. Upgrade immediately after
    // a successful legacy match; never activates e-mail accounts by itself.
    $info = password_get_info($stored);
    if ((int)($info['algo'] ?? 0) !== 0) return false;
    $legacyMatch = hash_equals($stored, $password)
        || hash_equals($stored, hash('sha256', $password))
        || hash_equals($stored, hash('md5', $password));
    if (!$legacyMatch) return false;

    $emailHash = (string)($account['emailHash'] ?? '');
    if ($emailHash !== '') {
        $now = bc_now_ms();
        bc_storage_transaction('accounts', function (array $data) use ($emailHash, $password, $now) {
            $items = $data['items'] ?? [];
            if (isset($items[$emailHash]) && is_array($items[$emailHash])) {
                $items[$emailHash]['passwordHash'] = password_hash($password, PASSWORD_DEFAULT);
                $items[$emailHash]['updatedAt'] = $now;
                $data['items'] = $items;
            }
            return $data;
        });
        bc_info_record('account_password_hash_legacy_migrated', ['emailHash' => $emailHash]);
    }
    return true;
}

function bc_account_find_by_identifier_and_password(string $identifier, string $password): ?array
{
    foreach (bc_account_find_candidates_by_identifier($identifier) as $account) {
        if (!bc_account_password_matches_and_migrate($account, $password)) continue;
        if (!empty($account['activated'])) {
            return $account;
        }
        if (bc_account_is_player_password_bind($account)) {
            return bc_account_repair_password_only_activation($account);
        }
    }
    return null;
}

function bc_account_send_activation_code(string $email, string $code, string $displayName): bool
{
    // Display name is intentionally not injected into headers. SMTP body stays generic
    // to avoid header/body injection risks from player-controlled names.
    return sendActivationMail($email, $code);
}

function bc_account_bind_start(array $payload): array
{
    if (function_exists('bc_require_captcha_payload')) bc_require_captcha_payload($payload, 'account_auth');

    $bindMethod = (string) ($payload['bindMethod'] ?? $payload['method'] ?? '');
    $email = bc_account_email((string) ($payload['email'] ?? ''));
    $password = (string) ($payload['password'] ?? '');
    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);
    $playerName = bc_clean_player_name($payload['playerName'] ?? 'Grower');
    $playerTag = bc_clean_string($payload['playerTag'] ?? '0000', 8) ?: '0000';
    $playerBind = $bindMethod === 'player_password' || $email === '';

    if (!$playerBind && !bc_account_email_valid($email)) bc_error('Invalid email', 422, ['code' => 'invalid_email']);
    $passwordError = bc_account_password_error($password);
    if ($passwordError !== '') bc_error('Weak password', 422, ['code' => $passwordError]);

    $profile = bc_sync_player_profile($playerId, $playerName, $playerTag);
    $playerId = (string) ($profile['playerId'] ?? $playerId);
    if ($playerId === '') bc_error('Invalid player profile', 422, ['code' => 'invalid_player']);
    $playerIdHash = hash('sha256', $playerId);
    $emailHash = $playerBind ? hash('sha256', 'player-password:' . $playerId) : hash('sha256', $email);
    $activation = null;
    $code = '';
    $expiresAt = null;
    if (!$playerBind) {
        bc_account_activation_rate_limit($email);
        $activation = requestActivation($email);
        if (empty($activation['ok'])) bc_error('Activation request failed', 500, ['code' => 'activation_request_failed']);
        $code = (string) $activation['code'];
        $expiresAt = (int) $activation['expiresAt'];
    }
    $now = bc_now_ms();
    $account = null;

    bc_storage_transaction('accounts', function (array $data) use ($playerBind, $email, $emailHash, $password, $code, $expiresAt, $now, $playerId, $playerIdHash, $profile, &$account) {
        $items = $data['items'] ?? [];
        $existing = $items[$emailHash] ?? null;
        $existingKey = $emailHash;
        foreach ($items as $key => $candidate) {
            if (is_array($candidate) && hash_equals((string) ($candidate['playerId'] ?? ''), $playerId)) {
                $existing = $candidate;
                $existingKey = (string) $key;
                break;
            }
        }
        if (is_array($existing) && !hash_equals((string) ($existing['playerId'] ?? ''), $playerId)) {
            bc_error('Account already bound', 409, ['code' => $playerBind ? 'player_tag_already_bound' : 'email_already_bound']);
        }
        $account = array_replace_recursive(is_array($existing) ? $existing : [], [
            'accountId' => $existing['accountId'] ?? ('bca_' . bc_random_hex(16)),
            'email' => $playerBind ? '' : $email,
            'emailHash' => $emailHash,
            'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
            'playerId' => $playerId,
            'playerIdHash' => $playerIdHash,
            'playerName' => $profile['playerName'] ?? 'Grower',
            'playerTag' => $profile['playerTag'] ?? '0000',
            'displayName' => $profile['displayName'] ?? 'Grower#0000',
            'activated' => $playerBind ? true : false,
            'onlineStatus' => $playerBind ? 'online' : (string)($existing['onlineStatus'] ?? 'offline'),
            'pendingCodeHash' => $playerBind ? null : bc_account_code_hash($email, $code),
            'pendingExpiresAt' => $playerBind ? null : $expiresAt,
            'verifiedAt' => $playerBind ? $now : ($existing['verifiedAt'] ?? null),
            'lastLoginAt' => $playerBind ? $now : ($existing['lastLoginAt'] ?? null),
            'lastSeenAt' => $playerBind ? $now : ($existing['lastSeenAt'] ?? null),
            'createdAt' => $existing['createdAt'] ?? $now,
            'updatedAt' => $now,
        ]);
        if ($existingKey !== $emailHash) unset($items[$existingKey]);
        $items[$emailHash] = $account;
        $data['items'] = $items;
        return $data;
    });

    if ($playerBind) {
        $profile = bc_account_set_player_linked($playerId);
        $session = bc_create_linked_session((string) ($profile['playerId'] ?? $playerId));
        bc_info_record('account_bind_password_only', ['playerIdHash' => $playerIdHash]);
        return ['ok' => true, 'profile' => $profile, 'passwordOnly' => true, 'bindMethod' => 'player_password', 'message' => 'Playername#Tag bound with password.'] + $session;
    }

    if (!bc_account_send_activation_code($email, $code, (string) ($profile['displayName'] ?? 'Grower'))) {
        bc_log_security('account_activation_send_failed', ['emailHash' => $emailHash, 'playerIdHash' => $playerIdHash]);
        bc_error('Activation request failed', 500, ['code' => 'activation_request_failed']);
    }
    bc_info_record('account_bind_start', ['emailHash' => $emailHash, 'playerIdHash' => $playerIdHash]);

    return ['ok' => true, 'profile' => $profile, 'bindMethod' => 'email_password', 'resendAfterSeconds' => 60, 'expiresAt' => $expiresAt];
}

function bc_account_set_player_linked(string $playerId): array
{
    $playerIdHash = hash('sha256', $playerId);
    $profile = null;
    bc_storage_transaction('players', function (array $data) use ($playerIdHash, &$profile) {
        $items = $data['items'] ?? [];
        if (!isset($items[$playerIdHash]) || !is_array($items[$playerIdHash])) {
            bc_error('Player profile not found', 404, ['code' => 'player_not_found']);
        }
        $items[$playerIdHash]['guest'] = false;
        $items[$playerIdHash]['linked'] = true;
        $items[$playerIdHash]['updatedAt'] = bc_now_ms();
        $items[$playerIdHash]['lastSeenAt'] = bc_now_ms();
        $profile = $items[$playerIdHash];
        $data['items'] = $items;
        return $data;
    });
    return bc_public_player_profile($profile ?? []);
}

function bc_create_linked_session(string $playerId): array
{
    $config = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $ttlMs = (int) $config['session_ttl_seconds'] * 1000;
    $session = [
        'sid' => 'bcs_' . bc_random_hex(16),
        'jti' => 'jti_' . bc_random_hex(16),
        'playerId' => $playerId,
        'guest' => false,
        'ipHash' => bc_client_ip_hash(),
        'userAgentHash' => bc_user_agent_hash(),
        'clientVersion' => bc_clean_string($_SERVER['HTTP_X_BCBSDC_CLIENT_VERSION'] ?? 'unknown', 40),
        'createdAt' => $now,
        'updatedAt' => $now,
        'lastSeenAt' => $now,
        'expiresAt' => $now + $ttlMs,
        'revoked' => false,
    ];
    bc_storage_transaction('sessions', function (array $data) use ($session, $now) {
        $items = $data['items'] ?? [];
        $items = array_filter($items, fn($s) => is_array($s) && empty($s['revoked']) && (($s['expiresAt'] ?? 0) > $now));
        $items[$session['sid']] = $session;
        $data['items'] = $items;
        return $data;
    });
    return bc_public_session($session, bc_session_make_jwt($session));
}

function bc_account_bind_verify(array $payload): array
{
    $email = bc_account_email((string) ($payload['email'] ?? ''));
    $code = preg_replace('/\D/', '', (string) ($payload['code'] ?? '')) ?? '';
    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);
    if (!bc_account_email_valid($email) || strlen($code) !== 7) bc_error('Invalid activation code', 422, ['code' => 'invalid_activation_code']);
    $emailHash = hash('sha256', $email);
    $now = bc_now_ms();
    $account = null;

    bc_storage_transaction('accounts', function (array $data) use ($emailHash, $email, $code, $playerId, $now, &$account) {
        $items = $data['items'] ?? [];
        $account = $items[$emailHash] ?? null;
        if (!is_array($account)) bc_error('Activation not found', 404, ['code' => 'activation_not_found']);
        if ($playerId !== '' && !hash_equals((string) ($account['playerId'] ?? ''), $playerId)) bc_error('Activation/player mismatch', 403, ['code' => 'activation_player_mismatch']);
        if (($account['pendingExpiresAt'] ?? 0) < $now) bc_error('Activation code expired', 410, ['code' => 'activation_code_expired']);
        $expected = (string) ($account['pendingCodeHash'] ?? '');
        if (!verifyActivationCode($email, $code, $expected, (int)($account['pendingExpiresAt'] ?? 0))) bc_error('Activation code invalid', 403, ['code' => 'activation_code_invalid']);
        $account['activated'] = true;
        $account['onlineStatus'] = 'online';
        $account['verifiedAt'] = $now;
        $account['lastLoginAt'] = $now;
        $account['lastSeenAt'] = $now;
        $account['updatedAt'] = $now;
        unset($account['pendingCodeHash'], $account['pendingExpiresAt']);
        $items[$emailHash] = $account;
        $data['items'] = $items;
        return $data;
    });

    $profile = bc_account_set_player_linked((string) ($account['playerId'] ?? ''));
    $session = bc_create_linked_session((string) ($profile['playerId'] ?? ''));
    bc_info_record('account_bind_verify', ['emailHash' => $emailHash, 'playerIdHash' => hash('sha256', (string) ($profile['playerId'] ?? ''))]);
    return ['ok' => true, 'profile' => $profile, 'resident' => true] + $session;
}

function bc_account_login(array $payload): array
{
    $identifier = bc_clean_string($payload['identifier'] ?? $payload['email'] ?? $payload['name'] ?? '', 120);
    $password = (string) ($payload['password'] ?? '');
    $account = bc_account_find_by_identifier_and_password($identifier, $password);
    if (!is_array($account)) bc_error('Invalid login', 401, ['code' => 'invalid_login']);
    $emailHash = (string)($account['emailHash'] ?? hash('sha256', bc_account_email((string)($account['email'] ?? ''))));
    $now = bc_now_ms();
    bc_storage_transaction('accounts', function (array $data) use ($emailHash, $now) {
        $items = $data['items'] ?? [];
        if (isset($items[$emailHash]) && is_array($items[$emailHash])) {
            $items[$emailHash]['onlineStatus'] = 'online';
            $items[$emailHash]['lastLoginAt'] = $now;
            $items[$emailHash]['lastSeenAt'] = $now;
            $items[$emailHash]['updatedAt'] = $now;
        }
        $data['items'] = $items;
        return $data;
    });
    $profile = bc_account_set_player_linked((string) ($account['playerId'] ?? ''));
    $session = bc_create_linked_session((string) ($profile['playerId'] ?? ''));
    bc_info_record('account_login', ['accountId' => $account['accountId'] ?? '', 'playerIdHash' => hash('sha256', (string) ($profile['playerId'] ?? ''))]);
    return ['ok' => true, 'profile' => $profile, 'remoteOnly' => true, 'onlineStatus' => 'online'] + $session;
}

function bc_account_logout(array $payload): array
{
    $result = bc_verify_server_session(bc_get_session_token($payload));
    if (!$result['ok']) return ['ok' => true, 'offline' => false, 'reason' => $result['error'] ?? 'invalid_session'];
    $session = $result['session'];
    $playerId = (string)($session['playerId'] ?? '');
    $now = bc_now_ms();
    bc_storage_transaction('sessions', function (array $data) use ($session, $now) {
        $items = $data['items'] ?? [];
        $sid = (string)($session['sid'] ?? '');
        if (isset($items[$sid]) && is_array($items[$sid])) {
            $items[$sid]['revoked'] = true;
            $items[$sid]['logoutAt'] = $now;
            $items[$sid]['updatedAt'] = $now;
        }
        $data['items'] = $items;
        return $data;
    });
    bc_storage_transaction('accounts', function (array $data) use ($playerId, $now) {
        $items = $data['items'] ?? [];
        foreach ($items as &$account) {
            if (is_array($account) && hash_equals((string)($account['playerId'] ?? ''), $playerId)) {
                $account['onlineStatus'] = 'offline';
                $account['lastLogoutAt'] = $now;
                $account['updatedAt'] = $now;
            }
        }
        unset($account);
        $data['items'] = $items;
        return $data;
    });
    bc_info_record('account_logout', ['playerIdHash' => hash('sha256', $playerId)]);
    return ['ok' => true, 'offline' => true];
}

function bc_info_record(string $event, array $context = []): void
{
    $nowMs = bc_now_ms();
    $day = gmdate('Y-m-d');
    $endpoint = (string) ($_SERVER['REQUEST_URI'] ?? 'cli');
    $method = bc_method();

    bc_storage_transaction('info', function (array $data) use ($event, $context, $nowMs, $day, $endpoint, $method) {
        $data['createdAt'] = $data['createdAt'] ?? $nowMs;
        $data['lastEventAt'] = $nowMs;
        $data['lastEventIso'] = date('c');

        $data['counters'] = is_array($data['counters'] ?? null) ? $data['counters'] : [];
        $data['counters'][$event] = (int) ($data['counters'][$event] ?? 0) + 1;
        $data['counters']['requests_total'] = (int) ($data['counters']['requests_total'] ?? 0) + 1;

        $data['daily'] = is_array($data['daily'] ?? null) ? $data['daily'] : [];
        $data['daily'][$day] = is_array($data['daily'][$day] ?? null) ? $data['daily'][$day] : [];
        $data['daily'][$day][$event] = (int) ($data['daily'][$day][$event] ?? 0) + 1;
        $data['daily'][$day]['requests_total'] = (int) ($data['daily'][$day]['requests_total'] ?? 0) + 1;

        $data['endpoints'] = is_array($data['endpoints'] ?? null) ? $data['endpoints'] : [];
        $endpointKey = $method . ' ' . parse_url($endpoint, PHP_URL_PATH);
        $data['endpoints'][$endpointKey] = (int) ($data['endpoints'][$endpointKey] ?? 0) + 1;

        $data['recent'] = is_array($data['recent'] ?? null) ? $data['recent'] : [];
        $data['recent'][] = [
            'ts' => date('c'),
            'event' => $event,
            'endpoint' => $endpointKey,
            'ipHash' => bc_client_ip_hash(),
            'context' => $context,
        ];
        $data['recent'] = array_slice($data['recent'], -80);

        return $data;
    });
}

function bc_info_report(): array
{
    $info = bc_storage_read('info');
    $runs = bc_storage_read('runs');
    $scores = bc_storage_read('scores');
    $players = bc_storage_read('players');
    $sessions = bc_storage_read('sessions');

    $runItems = array_filter($runs['items'] ?? [], 'is_array');
    $scoreItems = array_filter($scores['items'] ?? [], 'is_array');
    $playerItems = array_filter($players['items'] ?? [], 'is_array');
    $sessionItems = array_filter($sessions['items'] ?? [], 'is_array');

    $now = bc_now_ms();
    $openRuns = 0;
    $usedRuns = 0;
    $uniqueRunPlayers = [];
    foreach ($runItems as $run) {
        if (!empty($run['used'])) $usedRuns++;
        if (empty($run['used']) && (($run['expiresAt'] ?? 0) > $now)) $openRuns++;
        $pid = (string)($run['playerId'] ?? '');
        if ($pid !== '') $uniqueRunPlayers[$pid] = true;
    }

    $activeSessions = 0;
    foreach ($sessionItems as $session) {
        if (empty($session['revoked']) && (($session['expiresAt'] ?? 0) > $now)) $activeSessions++;
    }

    $bestScore = 0;
    foreach ($scoreItems as $score) {
        $bestScore = max($bestScore, (int) ($score['score'] ?? 0));
    }

    return [
        'ok' => true,
        'generatedAt' => date('c'),
        'summary' => [
            'requestsTotal' => (int) (($info['counters']['requests_total'] ?? 0)),
            'sessionsTotal' => count($sessionItems),
            'sessionsActive' => $activeSessions,
            'playersTotal' => count($playerItems),
            'runsTotal' => count($runItems),
            'runsUniquePlayers' => count($uniqueRunPlayers),
            'runsOpen' => $openRuns,
            'runsSubmitted' => $usedRuns,
            'scoresTotal' => count($scoreItems),
            'bestScore' => $bestScore,
        ],
        'counters' => $info['counters'] ?? [],
        'daily' => $info['daily'] ?? [],
        'endpoints' => $info['endpoints'] ?? [],
        'recent' => $info['recent'] ?? [],
    ];
}
/**
 * Verbucht einen serverseitig persistierten Daily-Reward idempotent auf dem Profil.
 * rewardKey muss pro Tag/Event eindeutig sein; doppelte Claims liefern das Profil ohne erneute Auszahlung.
 */
function bc_apply_daily_reward(string $playerId, array $reward, string $rewardKey, string $source = 'daily', string $day = ''): array
{
    if (!bc_is_server_player_id($playerId)) {
        return ['ok' => false, 'error' => 'invalid_player_id', 'profile' => null];
    }

    $rewardKey = bc_clean_string($rewardKey, 160);
    if ($rewardKey === '') {
        return ['ok' => false, 'error' => 'missing_reward_key', 'profile' => null];
    }

    $source = bc_clean_string($source, 48) ?: 'daily';
    $day = bc_clean_string($day, 16) ?: gmdate('Y-m-d');
    $playerIdHash = hash('sha256', $playerId);
    $now = bc_now_ms();

    $profile = null;
    $applied = false;
    $appliedReward = ['xp' => 0, 'seeds' => 0, 'terps' => 0];
    $canonicalKey = $rewardKey;
    $canonicalSource = $source;

    bc_storage_transaction('players', function (array $data) use ($playerId, $playerIdHash, $reward, $rewardKey, $source, $day, $now, &$profile, &$applied, &$appliedReward, &$canonicalKey, &$canonicalSource) {
        $items = $data['items'] ?? [];

        if (!isset($items[$playerIdHash]) || !is_array($items[$playerIdHash])) {
            $items[$playerIdHash] = bc_default_player_profile($playerId, $playerIdHash, 'Grower', '0000');
        }

        $defaults = bc_default_player_profile(
            $playerId,
            $playerIdHash,
            (string)($items[$playerIdHash]['playerName'] ?? 'Grower'),
            (string)($items[$playerIdHash]['playerTag'] ?? '0000')
        );

        $item = array_replace_recursive($defaults, $items[$playerIdHash]);
        $item['daily'] = is_array($item['daily'] ?? null) ? $item['daily'] : [];
        $item['daily']['rewardClaims'] = is_array($item['daily']['rewardClaims'] ?? null) ? $item['daily']['rewardClaims'] : [];

        $normalized = function_exists('bc_daily_normalize_reward_for_profile')
            ? bc_daily_normalize_reward_for_profile($playerId, $item, $reward, $rewardKey, $source, $day)
            : [
                'rewardKey' => $rewardKey,
                'source' => $source,
                'day' => $day,
                'label' => bc_clean_string($reward['label'] ?? 'Daily Reward', 80) ?: 'Daily Reward',
                'xp' => max(0, min(5000, (int)($reward['xp'] ?? 0))),
                'seeds' => max(0, min(250, (int)($reward['seeds'] ?? 0))),
                'terps' => max(0, min(100, (int)($reward['terps'] ?? 0))),
                'buff' => bc_clean_string($reward['buff'] ?? '', 48),
                'mode' => preg_replace('/^daily_/', '', $source),
                'rewardId' => bc_clean_string($reward['rewardId'] ?? $reward['id'] ?? '', 80),
                'tier' => bc_clean_string($reward['tier'] ?? '', 16),
                'fromTier' => bc_clean_string($reward['fromTier'] ?? '', 16),
                'balanceVersion' => 'legacy',
                'already' => false,
            ];

        $canonicalKey = bc_clean_string($normalized['rewardKey'] ?? $rewardKey, 160) ?: $rewardKey;
        $canonicalSource = bc_clean_string($normalized['source'] ?? $source, 48) ?: $source;
        $claimDay = bc_clean_string($normalized['day'] ?? $day, 16) ?: $day;
        $xp = max(0, min(5000, (int)($normalized['xp'] ?? 0)));
        $seeds = max(0, min(250, (int)($normalized['seeds'] ?? 0)));
        $terps = max(0, min(100, (int)($normalized['terps'] ?? 0)));
        $label = bc_clean_string($normalized['label'] ?? 'Daily Reward', 80) ?: 'Daily Reward';
        $buff = bc_clean_string($normalized['buff'] ?? '', 48);

        if (!empty($normalized['already']) || isset($item['daily']['rewardClaims'][$canonicalKey])) {
            $profile = $item;
            $items[$playerIdHash] = $item;
            $data['items'] = $items;
            return $data;
        }

        $progress = bc_normalize_account_progress((int)($item['level'] ?? 1), (int)($item['xp'] ?? 0) + $xp);
        $item['level'] = $progress['level'];
        $item['xp'] = $progress['xp'];
        $item['xpNext'] = $progress['xpNext'];
        $item['totalXp'] = max(0, (int)($item['totalXp'] ?? ($item['stats']['lifetimeXp'] ?? 0)) + $xp);
        $item['seeds'] = max(0, (int)($item['seeds'] ?? 0) + $seeds);
        $item['terps'] = max(0, (int)($item['terps'] ?? 0) + $terps);

        $item['stats'] = is_array($item['stats'] ?? null) ? $item['stats'] : [];
        $item['stats']['lifetimeXp'] = (int)$item['totalXp'];
        $item['stats']['highestLevel'] = max((int)($item['stats']['highestLevel'] ?? 1), (int)$item['level']);
        $item['stats']['eventsCompleted'] = (int)($item['stats']['eventsCompleted'] ?? 0) + 1;

        $item['daily']['lastLoginDay'] = $claimDay;
        $item['daily']['completedTasks'] = is_array($item['daily']['completedTasks'] ?? null) ? $item['daily']['completedTasks'] : [];
        if (!in_array($canonicalSource, $item['daily']['completedTasks'], true)) $item['daily']['completedTasks'][] = $canonicalSource;
        if ($buff !== '') {
            $item['daily']['startBuffs'] = is_array($item['daily']['startBuffs'] ?? null) ? $item['daily']['startBuffs'] : [];
            $item['daily']['startBuffs'][$buff] = max((int)($item['daily']['startBuffs'][$buff] ?? 0), 1);
        }
        $item['daily']['rewardClaims'][$canonicalKey] = [
            'source' => $canonicalSource,
            'mode' => bc_clean_string($normalized['mode'] ?? '', 32),
            'day' => $claimDay,
            'label' => $label,
            'rewardId' => bc_clean_string($normalized['rewardId'] ?? '', 80),
            'tier' => bc_clean_string($normalized['tier'] ?? '', 16),
            'fromTier' => bc_clean_string($normalized['fromTier'] ?? '', 16),
            'balanceVersion' => bc_clean_string($normalized['balanceVersion'] ?? '', 48),
            'xp' => $xp,
            'seeds' => $seeds,
            'terps' => $terps,
            'claimedAt' => $now,
        ];

        $item['unlocks'] = bc_merge_progression_unlocks(is_array($item['unlocks'] ?? null) ? $item['unlocks'] : [], (int)$item['level']);
        $item['updatedAt'] = $now;
        $item['lastSeenAt'] = $now;
        $item['isPersistent'] = true;

        $items[$playerIdHash] = $item;
        $data['items'] = $items;
        $profile = $item;
        $applied = true;
        $appliedReward = ['xp' => $xp, 'seeds' => $seeds, 'terps' => $terps];
        return $data;
    });

    bc_info_record('daily_reward_apply', [
        'playerIdHash' => $playerIdHash,
        'rewardKey' => $canonicalKey,
        'source' => $canonicalSource,
        'applied' => $applied,
    ]);

    return ['ok' => true, 'applied' => $applied, 'rewards' => $appliedReward, 'profile' => bc_public_player_profile($profile ?? [])];
}

function bc_admin_dashboard(): array
{
    $countStore = static function(string $key): int {
        $store = bc_storage_read($key);
        return is_array($store['items'] ?? null) ? count($store['items']) : 0;
    };
    $accountsStore = bc_storage_read('accounts');
    $accountsTotal = 0;
    $accountsOnline = 0;
    $accountsActivated = 0;
    $accountsBound = 0;
    foreach (($accountsStore['items'] ?? []) as $account) {
        if (!is_array($account)) continue;
        if ((string)($account['accountStatus'] ?? 'active') === 'deleted') continue;
        $accountsTotal++;
        if (!empty($account['activated']) || in_array((string)($account['accountStatus'] ?? ''), ['active', 'verified', 'activated'], true)) $accountsActivated++;
        if ((string)($account['onlineStatus'] ?? 'offline') === 'online') $accountsOnline++;
        if ((string)($account['playerId'] ?? '') !== '' || (string)($account['player_public_id'] ?? '') !== '') $accountsBound++;
    }
    return [
        'ok' => true,
        'version' => (string)($GLOBALS['BC_CONFIG']['api_version'] ?? ''),
        'generatedAt' => bc_now_ms(),
        'players' => $countStore('players'),
        'accounts' => $accountsTotal,
        'onlineAccounts' => $accountsOnline,
        'activatedAccounts' => $accountsActivated,
        'boundAccounts' => $accountsBound,
        'highscores' => $countStore('scores'),
        'runs' => $countStore('runs'),
        'items' => $countStore('admin_items'),
        'backups' => $countStore('admin_backups'),
        'events' => $countStore('events'),
        'storage' => 'file',
    ];
}

function bc_admin_audit(string $action, string $target = '', array $payload = []): void
{
    bc_log_security('admin_' . bc_clean_string($action, 60), ['target' => $target, 'payload' => $payload]);
}

function bc_admin_config_get(): array
{
    $store = bc_storage_read('admin_config');
    $items = [];
    foreach (($store['items'] ?? []) as $key => $entry) {
        if (!is_array($entry)) continue;
        $items[] = ['key' => (string)$key, 'value' => is_array($entry['value'] ?? null) ? $entry['value'] : [], 'updatedAt' => (int)($entry['updatedAt'] ?? 0)];
    }
    usort($items, static fn($a,$b) => strcmp((string)$a['key'], (string)$b['key']));
    return ['ok'=>true,'items'=>$items,'retentionDays'=>30];
}

function bc_admin_config_save(array $payload): array
{
    $key = bc_clean_string($payload['key'] ?? 'gameplay', 96) ?: 'gameplay';
    $value = is_array($payload['value'] ?? null) ? $payload['value'] : [];
    bc_admin_backup_create(['kind'=>'auto-config','label'=>'Autosave vor Config ' . $key], false);
    $now = bc_now_ms();
    bc_storage_transaction('admin_config', function(array $data) use ($key, $value, $now) {
        $items = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items[$key] = ['key'=>$key,'value'=>$value,'updatedAt'=>$now];
        $data['items'] = $items;
        return $data;
    });
    bc_admin_audit('config_save', $key, $value);
    return ['ok'=>true,'key'=>$key,'value'=>$value,'updatedAt'=>$now];
}

function bc_admin_items_list(int $limit = 500): array
{
    $store = bc_storage_read('admin_items');
    $items = array_values(array_filter($store['items'] ?? [], 'is_array'));
    usort($items, static fn($a,$b) => strcmp((string)($a['itemType'] ?? ''), (string)($b['itemType'] ?? '')) ?: strcmp((string)($a['itemKey'] ?? ''), (string)($b['itemKey'] ?? '')));
    $items = array_slice($items, 0, max(1, min(1000, $limit)));
    return ['ok'=>true,'count'=>count($items),'items'=>$items];
}

function bc_admin_item_upsert(array $payload): array
{
    $key = bc_clean_string($payload['itemKey'] ?? $payload['key'] ?? '', 96);
    if ($key === '') bc_error('itemKey required', 422);
    bc_admin_backup_create(['kind'=>'auto-item','label'=>'Autosave vor Item ' . $key], false);
    $item = [
        'itemKey'=>$key,
        'itemName'=>bc_clean_string($payload['itemName'] ?? $payload['name'] ?? $key, 120) ?: $key,
        'itemType'=>bc_clean_string($payload['itemType'] ?? $payload['type'] ?? 'cosmetic', 48) ?: 'cosmetic',
        'rarity'=>bc_clean_string($payload['rarity'] ?? 'Common', 32) ?: 'Common',
        'priceSeeds'=>bc_int($payload['priceSeeds'] ?? 0, 0, 999999999, 0),
        'priceTerps'=>bc_int($payload['priceTerps'] ?? 0, 0, 999999999, 0),
        'active'=>!empty($payload['active']),
        'data'=>is_array($payload['data'] ?? null) ? $payload['data'] : [],
        'updatedAt'=>bc_now_ms(),
    ];
    bc_storage_transaction('admin_items', function(array $data) use ($key, $item) {
        $items = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items[$key] = $item;
        $data['items'] = $items;
        return $data;
    });
    bc_admin_audit('item_upsert', $key, $item);
    return ['ok'=>true,'item'=>$item];
}

function bc_admin_item_delete(string $itemKey): array
{
    $key = bc_clean_string($itemKey, 96);
    if ($key === '') bc_error('itemKey required', 422);
    bc_admin_backup_create(['kind'=>'auto-item','label'=>'Autosave vor Item-Löschung ' . $key], false);
    $deleted = false;
    bc_storage_transaction('admin_items', function(array $data) use ($key, &$deleted) {
        $items = is_array($data['items'] ?? null) ? $data['items'] : [];
        if (isset($items[$key])) { unset($items[$key]); $deleted = true; }
        $data['items'] = $items;
        return $data;
    });
    bc_admin_audit('item_delete', $key, []);
    return ['ok'=>true,'deleted'=>$deleted,'itemKey'=>$key];
}

function bc_admin_badges_list(): array
{
    return ['ok'=>true,'items'=>[],'note'=>'Badge editing is fully available with SQL storage; file storage keeps runtime badge registry client-side.'];
}

function bc_admin_badge_update(array $payload): array
{
    return ['ok'=>true,'updated'=>false,'note'=>'Badge editing requires SQL storage.'];
}

function bc_admin_backup_prune(): void
{
    $cutoff = bc_now_ms() - (30 * 24 * 60 * 60 * 1000);
    bc_storage_transaction('admin_backups', function(array $data) use ($cutoff) {
        $items = is_array($data['items'] ?? null) ? $data['items'] : [];
        foreach ($items as $id => $row) {
            if ((int)($row['createdAt'] ?? 0) < $cutoff) unset($items[$id]);
        }
        $data['items'] = $items;
        return $data;
    });
}

function bc_admin_backup_payload(): array
{
    return [
        'version'=>(string)($GLOBALS['BC_CONFIG']['api_version'] ?? ''),
        'createdAt'=>bc_now_ms(),
        'config'=>bc_admin_config_get()['items'] ?? [],
        'items'=>bc_admin_items_list(1000)['items'] ?? [],
    ];
}

function bc_admin_backup_create(array $payload = [], bool $audit = true): array
{
    bc_admin_backup_prune();
    $id = 'ab_' . bc_random_hex(12);
    $kind = bc_clean_string($payload['kind'] ?? 'manual', 48) ?: 'manual';
    $label = bc_clean_string($payload['label'] ?? ($kind . ' backup'), 160);
    $backup = ['backupId'=>$id,'kind'=>$kind,'label'=>$label,'payload'=>bc_admin_backup_payload(),'createdAt'=>bc_now_ms()];
    bc_storage_transaction('admin_backups', function(array $data) use ($id, $backup) {
        $items = is_array($data['items'] ?? null) ? $data['items'] : [];
        $items[$id] = $backup;
        $data['items'] = $items;
        return $data;
    });
    if ($audit) bc_admin_audit('backup_create', $id, ['kind'=>$kind,'label'=>$label]);
    return ['ok'=>true,'backup'=>array_diff_key($backup, ['payload'=>true])];
}

function bc_admin_backups_list(int $limit = 100): array
{
    bc_admin_backup_prune();
    $store = bc_storage_read('admin_backups');
    $items = array_values(array_filter($store['items'] ?? [], 'is_array'));
    usort($items, static fn($a,$b) => (int)($b['createdAt'] ?? 0) <=> (int)($a['createdAt'] ?? 0));
    $items = array_map(static fn($b) => ['backupId'=>(string)($b['backupId'] ?? ''),'kind'=>(string)($b['kind'] ?? ''),'label'=>(string)($b['label'] ?? ''),'createdAt'=>(int)($b['createdAt'] ?? 0)], array_slice($items, 0, max(1, min(200, $limit))));
    return ['ok'=>true,'count'=>count($items),'items'=>$items,'retentionDays'=>30];
}

function bc_admin_backup_restore(string $backupId): array
{
    $id = bc_clean_string($backupId, 64);
    if ($id === '') bc_error('backupId required', 422);
    $store = bc_storage_read('admin_backups');
    $backup = $store['items'][$id] ?? null;
    if (!is_array($backup)) bc_error('Backup not found', 404);
    bc_admin_backup_create(['kind'=>'auto-restore','label'=>'Autosave vor Restore ' . $id], false);
    $payload = is_array($backup['payload'] ?? null) ? $backup['payload'] : [];
    bc_storage_transaction('admin_config', function(array $data) use ($payload) {
        $items = [];
        foreach (($payload['config'] ?? []) as $entry) if (is_array($entry) && !empty($entry['key'])) $items[(string)$entry['key']] = $entry;
        $data['items'] = $items;
        return $data;
    });
    bc_storage_transaction('admin_items', function(array $data) use ($payload) {
        $items = [];
        foreach (($payload['items'] ?? []) as $item) if (is_array($item) && !empty($item['itemKey'])) $items[(string)$item['itemKey']] = $item;
        $data['items'] = $items;
        return $data;
    });
    bc_admin_audit('backup_restore', $id, []);
    return ['ok'=>true,'restored'=>true,'backupId'=>$id];
}
