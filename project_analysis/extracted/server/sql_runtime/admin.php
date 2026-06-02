<?php
/**
 * SQL Runtime: admin listings, info report and badge catalogue.
 * Included by server/sql_runtime.php; not intended as a direct endpoint.
 */
declare(strict_types=1);

function bc_sql_admin_players_list(int $limit = 200): array
{
    $limit = max(1, min(500, $limit));
    $cols = bc_sql_profile_select_columns();
    $stmt = bc_sql_db()->prepare('SELECT ' . $cols . " FROM players WHERE account_status <> 'deleted' ORDER BY last_seen_at DESC LIMIT :limit");
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll();
    $players = array_map(static fn(array $row): array => bc_sql_player_profile_from_row($row), $rows ?: []);
    return ['ok' => true, 'count' => count($players), 'players' => $players];
}


function bc_sql_admin_player_update(string $playerId, array $changes): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $cols = bc_sql_profile_select_columns();
    $stmt = bc_sql_db()->prepare('SELECT ' . $cols . ' FROM players WHERE public_id = :id LIMIT 1');
    $stmt->execute([':id' => $playerId]);
    $row = $stmt->fetch();
    if (!$row) bc_error('Player not found', 404);
    $profile = bc_sql_player_profile_from_row($row);
    $profile = array_replace_recursive($profile, $changes);
    $profile['playerId'] = $playerId;
    bc_sql_upsert_player_profile($profile);

    $stmt = bc_sql_db()->prepare('SELECT ' . $cols . ' FROM players WHERE public_id = :id LIMIT 1');
    $stmt->execute([':id' => $playerId]);
    return ['ok' => true, 'profile' => bc_sql_player_profile_from_row((array)$stmt->fetch())];
}

function bc_sql_admin_player_delete(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $pdo = bc_sql_db();
    $stmt = $pdo->prepare("UPDATE players SET account_status='deleted', deleted_at = NOW() WHERE public_id = :id AND account_status <> 'deleted'");
    $stmt->execute([':id' => $playerId]);
    if ($stmt->rowCount() < 1) bc_error('Player not found', 404);

    $acc = $pdo->prepare("UPDATE accounts SET account_status='deleted', online_status='offline', activated=0, updated_ms=:now WHERE player_public_id=:pid AND account_status <> 'deleted'");
    $acc->execute([':pid' => $playerId, ':now' => bc_now_ms()]);

    $rev = $pdo->prepare('UPDATE sessions SET revoked = 1, updated_ms = :now WHERE player_public_id = :pid AND revoked = 0');
    $rev->execute([':pid' => $playerId, ':now' => bc_now_ms()]);

    return ['ok' => true, 'deleted' => true, 'playerId' => $playerId, 'linkedAccountsDeactivated' => (int)$acc->rowCount(), 'sessionsRevoked' => (int)$rev->rowCount()];
}


function bc_sql_admin_accounts_list(int $limit = 200): array
{
    $limit = max(1, min(500, $limit));
    $stmt = bc_sql_db()->prepare("SELECT account_public_id, player_public_id, email_plain, player_name, player_tag, display_name, activated, account_status, online_status, updated_ms FROM accounts WHERE account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT :limit");
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll() ?: [];
    $accounts = array_map(static fn(array $r): array => [
        'accountId' => (string)($r['account_public_id'] ?? ''),
        'email' => (string)($r['email_plain'] ?? ''),
        'playerId' => (string)($r['player_public_id'] ?? ''),
        'playerName' => (string)($r['player_name'] ?? 'Grower'),
        'playerTag' => (string)($r['player_tag'] ?? '0000'),
        'displayName' => (string)($r['display_name'] ?? 'Grower'),
        'activated' => ((int)($r['activated'] ?? 0)) === 1,
        'accountStatus' => (string)($r['account_status'] ?? 'pending'),
        'onlineStatus' => (string)($r['online_status'] ?? 'offline'),
        'updatedAt' => (int)($r['updated_ms'] ?? 0),
    ], $rows);
    return ['ok'=>true,'count'=>count($accounts),'accounts'=>$accounts];
}

function bc_sql_admin_account_delete(string $emailOrAccountId): array
{
    $needle = trim($emailOrAccountId);
    if ($needle === '') bc_error('account identifier required', 422);
    $pdo = bc_sql_db();
    $isEmail = bc_account_email_valid(bc_account_email($needle));
    $select = $isEmail
        ? "SELECT account_public_id, player_public_id FROM accounts WHERE email_hash = :id AND account_status <> 'deleted' LIMIT 1"
        : "SELECT account_public_id, player_public_id FROM accounts WHERE account_public_id = :id AND account_status <> 'deleted' LIMIT 1";
    $stmtSel = $pdo->prepare($select);
    $stmtSel->execute([':id' => $isEmail ? hash('sha256', bc_account_email($needle)) : $needle]);
    $row = $stmtSel->fetch();
    if (!$row) bc_error('Account not found', 404);

    $now = bc_now_ms();
    $stmt = $pdo->prepare("UPDATE accounts SET account_status='deleted', online_status='offline', updated_ms=:now WHERE account_public_id=:id AND account_status <> 'deleted'");
    $stmt->execute([':id' => (string)$row['account_public_id'], ':now' => $now]);

    $revoke = $pdo->prepare('UPDATE sessions SET revoked = 1, updated_ms = :now WHERE (account_id = :account_id OR player_public_id = :player_id) AND revoked = 0');
    $revoke->execute([':now' => $now, ':account_id' => (string)$row['account_public_id'], ':player_id' => (string)$row['player_public_id']]);

    return ['ok'=>true,'deleted'=>true,'identifier'=>$needle,'sessionsRevoked'=>(int)$revoke->rowCount()];
}


function bc_sql_admin_status_value(string $status, string $fallback = 'active'): string
{
    $status = bc_clean_string($status, 24);
    return in_array($status, ['pending', 'active', 'limited', 'blocked', 'deleted'], true) ? $status : $fallback;
}


function bc_sql_admin_resolve_account_ids(string $identifier, bool $includeLinkedPlayerAccounts = true): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') return [];
    $pdo = bc_sql_db();
    $ids = [];
    $playerIds = [];
    $add = static function(array $rows) use (&$ids, &$playerIds): void {
        foreach ($rows as $row) {
            if (!is_array($row)) continue;
            $aid = (string)($row['account_public_id'] ?? '');
            $pid = (string)($row['player_public_id'] ?? '');
            if ($aid !== '') $ids[$aid] = true;
            if ($pid !== '') $playerIds[$pid] = true;
        }
    };

    $stmt = $pdo->prepare("SELECT account_public_id, player_public_id FROM accounts WHERE account_public_id = :id AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':id' => $identifier]);
    $add($stmt->fetchAll() ?: []);

    $stmt = $pdo->prepare("SELECT account_public_id, player_public_id FROM accounts WHERE player_public_id = :id AND account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT 50");
    $stmt->execute([':id' => $identifier]);
    $add($stmt->fetchAll() ?: []);

    $email = bc_account_email($identifier);
    if (bc_account_email_valid($email)) {
        $stmt = $pdo->prepare("SELECT account_public_id, player_public_id FROM accounts WHERE email_hash = :email_hash AND account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT 50");
        $stmt->execute([':email_hash' => hash('sha256', $email)]);
        $add($stmt->fetchAll() ?: []);
    }

    foreach (bc_sql_account_find_candidates_by_identifier($identifier) as $row) {
        $add([$row]);
    }

    if ($includeLinkedPlayerAccounts && $playerIds) {
        foreach (array_keys($playerIds) as $pid) {
            $stmt = $pdo->prepare("SELECT account_public_id, player_public_id FROM accounts WHERE player_public_id = :pid AND account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT 50");
            $stmt->execute([':pid' => $pid]);
            $add($stmt->fetchAll() ?: []);
        }
    }

    return array_keys($ids);
}

function bc_sql_admin_player_detail(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') bc_error('playerId required', 422);
    $cols = bc_sql_profile_select_columns();
    $pdo = bc_sql_db();
    $stmt = $pdo->prepare('SELECT ' . $cols . ' FROM players WHERE public_id = :id LIMIT 1');
    $stmt->execute([':id' => $playerId]);
    $row = $stmt->fetch();
    if (!$row) bc_error('Player not found', 404);
    $player = bc_sql_player_profile_from_row($row);

    $acc = $pdo->prepare("SELECT account_public_id, player_public_id, email_plain, player_name, player_tag, display_name, activated, account_status, online_status, created_ms, updated_ms, verified_ms, last_login_ms, last_seen_ms, last_logout_ms FROM accounts WHERE player_public_id = :pid AND account_status <> 'deleted' ORDER BY updated_ms DESC");
    $acc->execute([':pid' => $playerId]);
    $accounts = array_map(static fn(array $r): array => [
        'accountId' => (string)($r['account_public_id'] ?? ''),
        'playerId' => (string)($r['player_public_id'] ?? ''),
        'email' => (string)($r['email_plain'] ?? ''),
        'playerName' => (string)($r['player_name'] ?? ''),
        'playerTag' => (string)($r['player_tag'] ?? ''),
        'displayName' => (string)($r['display_name'] ?? ''),
        'activated' => ((int)($r['activated'] ?? 0)) === 1,
        'accountStatus' => (string)($r['account_status'] ?? 'pending'),
        'onlineStatus' => (string)($r['online_status'] ?? 'offline'),
        'createdAt' => (int)($r['created_ms'] ?? 0),
        'updatedAt' => (int)($r['updated_ms'] ?? 0),
        'verifiedAt' => (int)($r['verified_ms'] ?? 0),
        'lastLoginAt' => (int)($r['last_login_ms'] ?? 0),
        'lastSeenAt' => (int)($r['last_seen_ms'] ?? 0),
        'lastLogoutAt' => (int)($r['last_logout_ms'] ?? 0),
    ], $acc->fetchAll() ?: []);

    $ses = $pdo->prepare('SELECT public_id, account_id, revoked, is_guest, created_ms, updated_ms, last_seen_ms, expires_ms, logout_ms FROM sessions WHERE player_public_id = :pid ORDER BY updated_ms DESC LIMIT 20');
    $ses->execute([':pid' => $playerId]);
    $sessions = array_map(static fn(array $r): array => [
        'sid' => (string)($r['public_id'] ?? ''),
        'accountId' => (string)($r['account_id'] ?? ''),
        'revoked' => ((int)($r['revoked'] ?? 0)) === 1,
        'guest' => ((int)($r['is_guest'] ?? 0)) === 1,
        'createdAt' => (int)($r['created_ms'] ?? 0),
        'updatedAt' => (int)($r['updated_ms'] ?? 0),
        'lastSeenAt' => (int)($r['last_seen_ms'] ?? 0),
        'expiresAt' => (int)($r['expires_ms'] ?? 0),
        'logoutAt' => (int)($r['logout_ms'] ?? 0),
    ], $ses->fetchAll() ?: []);

    return ['ok' => true, 'player' => $player, 'accounts' => $accounts, 'sessions' => $sessions];
}

function bc_sql_admin_player_create(array $payload): array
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

    $pdo = bc_sql_db();
    $stmt = $pdo->prepare("SELECT public_id FROM players WHERE BINARY player_name = :name AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':name' => $name]);
    if ($stmt->fetchColumn()) bc_error('Name bereits vergeben!', 409, ['code' => 'duplicate_name']);
    $stmt = $pdo->prepare("SELECT player_public_id FROM accounts WHERE BINARY player_name = :name AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':name' => $name]);
    if ($stmt->fetchColumn()) bc_error('Name bereits vergeben!', 409, ['code' => 'duplicate_name']);

    $playerId = 'bcg_' . bc_random_hex(16);
    $profile = [
        'playerId' => $playerId,
        'playerName' => $name,
        'playerTag' => $tag,
        'displayName' => $name . '#' . $tag,
        'guest' => !$makeAccount,
        'isPersistent' => true,
        'accountStatus' => 'active',
        'level' => bc_int($payload['level'] ?? 1, 1, 999, 1),
        'xp' => bc_int($payload['xp'] ?? 0, 0, 999999999, 0),
        'totalXp' => bc_int($payload['totalXp'] ?? 0, 0, 999999999, 0),
        'seeds' => bc_int($payload['seeds'] ?? 0, 0, 999999999, 0),
        'terps' => bc_int($payload['terps'] ?? 0, 0, 999999999, 0),
        'stats' => ['bestScore' => bc_int($payload['bestScore'] ?? 0, 0, 999999999, 0), 'totalRuns' => 0, 'playtimeMs' => 0, 'totalBuds' => 0, 'totalKills' => 0],
    ];
    bc_sql_upsert_player_profile($profile);

    $account = null;
    if ($makeAccount) {
        $now = bc_now_ms();
        $emailHash = $email !== '' ? hash('sha256', $email) : hash('sha256', 'player-password:' . $playerId);
        $accountId = 'bca_' . bc_random_hex(16);
        $stmt = $pdo->prepare('INSERT INTO accounts (account_public_id, player_public_id, email_hash, email_plain, password_hash, player_name, player_tag, display_name, activated, account_status, online_status, pending_code_hash, pending_expires_ms, created_ms, updated_ms, verified_ms, last_login_ms, last_seen_ms, last_ip_hash, last_user_agent_hash) VALUES (:aid,:pid,:eh,:ep,:ph,:pn,:pt,:dn,1,\'active\',\'offline\',NULL,NULL,:created,:updated,:verified,NULL,NULL,:ip,:ua)');
        $stmt->execute([':aid'=>$accountId, ':pid'=>$playerId, ':eh'=>$emailHash, ':ep'=>$email !== '' ? $email : null, ':ph'=>password_hash($password, PASSWORD_DEFAULT), ':pn'=>$name, ':pt'=>$tag, ':dn'=>$name . '#' . $tag, ':created'=>$now, ':updated'=>$now, ':verified'=>$now, ':ip'=>bc_client_ip_hash(), ':ua'=>bc_user_agent_hash()]);
        bc_sql_set_player_linked($playerId);
        $account = ['accountId'=>$accountId, 'playerId'=>$playerId, 'email'=>$email, 'playerName'=>$name, 'playerTag'=>$tag, 'displayName'=>$name . '#' . $tag, 'activated'=>true, 'accountStatus'=>'active', 'onlineStatus'=>'offline'];
    }
    bc_sql_admin_audit('player_create', $playerId, ['playerName'=>$name, 'playerTag'=>$tag, 'accountCreated'=>$makeAccount]);
    return ['ok'=>true, 'player'=>bc_sql_admin_player_detail($playerId)['player'], 'account'=>$account];
}

function bc_sql_admin_account_update(string $identifier, array $changes): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $allowed = [];
    $params = [':id' => $identifier, ':now' => bc_now_ms()];
    if (array_key_exists('email', $changes)) {
        $email = bc_account_email((string)$changes['email']);
        if ($email !== '' && !bc_account_email_valid($email)) bc_error('Invalid email', 422, ['code'=>'invalid_email']);
        $allowed[] = 'email_plain = :email';
        $allowed[] = 'email_hash = :email_hash';
        $params[':email'] = $email !== '' ? $email : null;
        $params[':email_hash'] = $email !== '' ? hash('sha256', $email) : hash('sha256', 'player-password:' . $identifier . ':' . bc_random_hex(4));
    }
    if (array_key_exists('playerName', $changes)) { $allowed[] = 'player_name = :player_name'; $params[':player_name'] = bc_clean_player_name($changes['playerName'], ''); }
    if (array_key_exists('playerTag', $changes)) { $allowed[] = 'player_tag = :player_tag'; $params[':player_tag'] = bc_clean_string((string)$changes['playerTag'], 16); }
    if (array_key_exists('displayName', $changes)) { $allowed[] = 'display_name = :display_name'; $params[':display_name'] = bc_clean_string((string)$changes['displayName'], 96); }
    if (array_key_exists('activated', $changes)) { $allowed[] = 'activated = :activated'; $params[':activated'] = !empty($changes['activated']) ? 1 : 0; }
    if (array_key_exists('accountStatus', $changes)) { $allowed[] = 'account_status = :status'; $params[':status'] = bc_sql_admin_status_value((string)$changes['accountStatus']); }
    if (!$allowed) bc_error('No supported account changes', 422);
    $allowed[] = 'updated_ms = :now';
    $stmt = bc_sql_db()->prepare('UPDATE accounts SET ' . implode(', ', $allowed) . ' WHERE account_public_id = :id AND account_status <> \'deleted\'');
    $stmt->execute($params);
    if ($stmt->rowCount() < 1) bc_error('Account not found or unchanged', 404);
    bc_sql_admin_audit('account_update', $identifier, $changes);
    return ['ok'=>true, 'updated'=>true, 'accountId'=>$identifier];
}

function bc_sql_admin_account_reset_password(string $identifier, string $password): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $err = bc_account_password_error($password);
    if ($err !== '') bc_error('Weak password', 422, ['code'=>$err]);

    $accountIds = bc_sql_admin_resolve_account_ids($identifier, true);
    if (!$accountIds) bc_error('Account not found', 404);

    $now = bc_now_ms();
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $pdo = bc_sql_db();
    $updated = 0;
    foreach ($accountIds as $accountId) {
        // 1.5.8: reset the exact account and same-player account rows that the
        // game login resolver may later examine. This prevents a successful
        // admin reset from writing one row while nickname login verifies another.
        $stmt = $pdo->prepare("UPDATE accounts SET password_hash = :hash, activated = 1, account_status = 'active', online_status = 'offline', pending_code_hash = NULL, pending_expires_ms = NULL, verified_ms = COALESCE(verified_ms, :verified_now), updated_ms = :updated_now WHERE account_public_id = :id AND account_status <> 'deleted'");
        $stmt->execute([':hash'=>$hash, ':verified_now'=>$now, ':updated_now'=>$now, ':id'=>$accountId]);
        $updated += (int)$stmt->rowCount();
    }
    if ($updated < 1) bc_error('Account not found', 404);

    $in = implode(',', array_fill(0, count($accountIds), '?'));
    $stmt = $pdo->prepare("SELECT account_public_id, player_public_id, player_name, player_tag, display_name, email_plain, activated, account_status FROM accounts WHERE account_public_id IN ($in)");
    $stmt->execute($accountIds);
    $accounts = array_map(static fn(array $r): array => [
        'accountId' => (string)($r['account_public_id'] ?? ''),
        'playerId' => (string)($r['player_public_id'] ?? ''),
        'playerName' => (string)($r['player_name'] ?? ''),
        'playerTag' => (string)($r['player_tag'] ?? ''),
        'displayName' => (string)($r['display_name'] ?? ''),
        'email' => (string)($r['email_plain'] ?? ''),
        'activated' => ((int)($r['activated'] ?? 0)) === 1,
        'accountStatus' => (string)($r['account_status'] ?? ''),
    ], $stmt->fetchAll() ?: []);

    bc_sql_admin_audit('account_password_reset', $identifier, ['reset'=>true, 'accounts'=>count($accountIds)]);
    return ['ok'=>true, 'passwordReset'=>true, 'accountId'=>$accountIds[0], 'accountsUpdated'=>count($accountIds), 'accounts'=>$accounts];
}
function bc_sql_admin_account_ban(string $identifier, bool $blocked = true): array
{
    $identifier = bc_clean_string($identifier, 190);
    if ($identifier === '') bc_error('account identifier required', 422);
    $status = $blocked ? 'blocked' : 'active';
    $pdo = bc_sql_db();
    $stmt = $pdo->prepare('SELECT account_public_id, player_public_id FROM accounts WHERE account_public_id = :id AND account_status <> \'deleted\' LIMIT 1');
    $stmt->execute([':id'=>$identifier]);
    $row = $stmt->fetch();
    if (!$row) bc_error('Account not found', 404);
    $now = bc_now_ms();
    $upd = $pdo->prepare('UPDATE accounts SET account_status = :status, activated = :activated, online_status = \'offline\', updated_ms = :now WHERE account_public_id = :id');
    $upd->execute([':status'=>$status, ':activated'=>$blocked ? 0 : 1, ':now'=>$now, ':id'=>(string)$row['account_public_id']]);
    $pupd = $pdo->prepare('UPDATE players SET account_status = :status WHERE public_id = :pid');
    $pupd->execute([':status'=>$status, ':pid'=>(string)$row['player_public_id']]);
    $rev = $pdo->prepare('UPDATE sessions SET revoked = 1, updated_ms = :now WHERE (account_id = :aid OR player_public_id = :pid) AND revoked = 0');
    $rev->execute([':now'=>$now, ':aid'=>(string)$row['account_public_id'], ':pid'=>(string)$row['player_public_id']]);
    bc_sql_admin_audit($blocked ? 'account_ban' : 'account_unban', $identifier, ['sessionsRevoked'=>(int)$rev->rowCount()]);
    return ['ok'=>true, 'accountId'=>$identifier, 'accountStatus'=>$status, 'sessionsRevoked'=>(int)$rev->rowCount()];
}

function bc_sql_admin_security_logs(int $limit = 200): array
{
    return bc_admin_security_logs($limit);
}

function bc_sql_info_report(): array
{
    $pdo = bc_sql_db();
    $single = static function(string $sql) use ($pdo): int {
        return (int)($pdo->query($sql)->fetchColumn() ?: 0);
    };
    $schemaVersion = '';
    try {
        $schemaVersion = (string)($pdo->query("SELECT app_version FROM schema_migrations WHERE migration_key = '016_backend_sql_integrity_1395' LIMIT 1")->fetchColumn() ?: '');
    } catch (Throwable $e) {
        $schemaVersion = '';
    }
    return [
        'ok' => true,
        'storage' => 'sql',
        'schemaVersion' => $schemaVersion,
        'generatedAt' => bc_now_ms(),
        'players' => $single('SELECT COUNT(*) FROM players'),
        'guestPlayers' => $single('SELECT COUNT(*) FROM players WHERE is_guest = 1 AND account_status <> \'deleted\''),
        'deletedGuestPlayers' => $single('SELECT COUNT(*) FROM players WHERE is_guest = 1 AND account_status = \'deleted\''),
        'persistentPlayers' => $single('SELECT COUNT(*) FROM players WHERE is_persistent = 1'),
        'sessions' => $single('SELECT COUNT(*) FROM sessions'),
        'accounts' => $single('SELECT COUNT(*) FROM accounts'),
        'onlineAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE online_status = 'online' AND account_status <> 'deleted'"),
        'activatedAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE activated = 1 AND account_status <> 'deleted'"),
        'boundAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE player_public_id IS NOT NULL AND player_public_id <> '' AND account_status <> 'deleted'"),
        'runs' => $single('SELECT COUNT(*) FROM game_runs'),
        'runsUniquePlayers' => $single("SELECT COUNT(DISTINCT player_public_id) FROM game_runs WHERE player_public_id IS NOT NULL AND player_public_id <> ''"),
        'highscores' => $single('SELECT COUNT(*) FROM highscores'),
        'events' => $single('SELECT COUNT(*) FROM game_events'),
        'pageViews' => $single('SELECT COUNT(*) FROM page_views'),
    ];
}

function bc_sql_badges_list(): array
{
    $stmt = bc_sql_db()->query(
        'SELECT badge_key, badge_name, description, category, rarity, xp_reward, seeds_reward, terps_reward, icon_path
         FROM badges WHERE is_active = 1 ORDER BY category ASC, badge_key ASC LIMIT 500'
    );
    return ['ok' => true, 'items' => $stmt->fetchAll()];
}

function bc_sql_admin_json_encode(array $payload): string
{
    return json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function bc_sql_admin_audit(string $action, string $target = '', array $payload = []): void
{
    try {
        $stmt = bc_sql_db()->prepare('INSERT INTO admin_audit_log (action_key, target_key, ip_hash, user_agent_hash, payload_json, created_ms) VALUES (:action, :target, :ip, :ua, :payload, :ms)');
        $stmt->execute([
            ':action' => bc_clean_string($action, 80),
            ':target' => bc_clean_string($target, 160),
            ':ip' => bc_client_ip_hash(),
            ':ua' => bc_user_agent_hash(),
            ':payload' => bc_sql_admin_json_encode($payload),
            ':ms' => bc_now_ms(),
        ]);
    } catch (Throwable $e) {
        bc_log_security('admin_audit_failed', ['action' => $action, 'message' => $e->getMessage()]);
    }
}

function bc_sql_admin_dashboard(): array
{
    $pdo = bc_sql_db();
    $single = static function(string $sql) use ($pdo): int { return (int)($pdo->query($sql)->fetchColumn() ?: 0); };
    return [
        'ok' => true,
        'version' => (string)($GLOBALS['BC_CONFIG']['api_version'] ?? ''),
        'generatedAt' => bc_now_ms(),
        'players' => $single("SELECT COUNT(*) FROM players WHERE account_status <> 'deleted'"),
        'accounts' => $single("SELECT COUNT(*) FROM accounts WHERE account_status <> 'deleted'"),
        'onlineAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE online_status = 'online' AND account_status <> 'deleted'"),
        'activatedAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE activated = 1 AND account_status <> 'deleted'"),
        'boundAccounts' => $single("SELECT COUNT(*) FROM accounts WHERE player_public_id IS NOT NULL AND player_public_id <> '' AND account_status <> 'deleted'"),
        'highscores' => $single('SELECT COUNT(*) FROM highscores'),
        'runs' => $single('SELECT COUNT(*) FROM game_runs'),
        'messages' => $single("SELECT COUNT(*) FROM player_messages WHERE deleted_by_sender = 0 OR deleted_by_receiver = 0"),
        'friendships' => $single("SELECT COUNT(*) FROM player_friends WHERE status = 'accepted'"),
        'items' => $single('SELECT COUNT(*) FROM admin_items'),
        'badges' => $single('SELECT COUNT(*) FROM badges'),
        'backups' => $single('SELECT COUNT(*) FROM admin_backups'),
        'activeEvents' => $single('SELECT COUNT(*) FROM active_events WHERE is_active = 1'),
    ];
}

function bc_sql_admin_config_get(): array
{
    $stmt = bc_sql_db()->query('SELECT config_key, config_json, updated_ms FROM admin_config ORDER BY config_key ASC');
    $items = [];
    foreach (($stmt->fetchAll() ?: []) as $row) {
        $items[] = [
            'key' => (string)$row['config_key'],
            'value' => json_decode((string)$row['config_json'], true) ?: [],
            'updatedAt' => (int)$row['updated_ms'],
        ];
    }
    return ['ok' => true, 'items' => $items, 'retentionDays' => 30];
}

function bc_sql_admin_config_save(array $payload): array
{
    $key = bc_clean_string($payload['key'] ?? 'gameplay', 96) ?: 'gameplay';
    $value = is_array($payload['value'] ?? null) ? $payload['value'] : [];
    $now = bc_now_ms();
    bc_sql_admin_backup_create(['kind' => 'auto-config', 'label' => 'Autosave vor Config ' . $key], false);
    $stmt = bc_sql_db()->prepare('INSERT INTO admin_config (config_key, config_json, updated_ms) VALUES (:k, :j, :ms) ON DUPLICATE KEY UPDATE config_json=VALUES(config_json), updated_ms=VALUES(updated_ms)');
    $stmt->execute([':k' => $key, ':j' => bc_sql_admin_json_encode($value), ':ms' => $now]);
    bc_sql_admin_audit('config_save', $key, $value);
    return ['ok' => true, 'key' => $key, 'value' => $value, 'updatedAt' => $now];
}

function bc_sql_admin_items_list(int $limit = 500): array
{
    $limit = max(1, min(1000, $limit));
    $stmt = bc_sql_db()->prepare('SELECT item_key, item_name, item_type, rarity, price_seeds, price_terps, is_active, item_json, updated_ms FROM admin_items ORDER BY item_type ASC, item_key ASC LIMIT :limit');
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $items = array_map(static fn(array $r): array => [
        'itemKey' => (string)$r['item_key'],
        'itemName' => (string)$r['item_name'],
        'itemType' => (string)$r['item_type'],
        'rarity' => (string)$r['rarity'],
        'priceSeeds' => (int)$r['price_seeds'],
        'priceTerps' => (int)$r['price_terps'],
        'active' => ((int)$r['is_active']) === 1,
        'data' => json_decode((string)($r['item_json'] ?? '{}'), true) ?: [],
        'updatedAt' => (int)$r['updated_ms'],
    ], $stmt->fetchAll() ?: []);
    return ['ok'=>true,'count'=>count($items),'items'=>$items];
}

function bc_sql_admin_item_upsert(array $payload): array
{
    $key = bc_clean_string($payload['itemKey'] ?? $payload['key'] ?? '', 96);
    if ($key === '') bc_error('itemKey required', 422);
    $item = [
        'itemName' => bc_clean_string($payload['itemName'] ?? $payload['name'] ?? $key, 120) ?: $key,
        'itemType' => bc_clean_string($payload['itemType'] ?? $payload['type'] ?? 'cosmetic', 48) ?: 'cosmetic',
        'rarity' => bc_clean_string($payload['rarity'] ?? 'Common', 32) ?: 'Common',
        'priceSeeds' => bc_int($payload['priceSeeds'] ?? 0, 0, 999999999, 0),
        'priceTerps' => bc_int($payload['priceTerps'] ?? 0, 0, 999999999, 0),
        'active' => !empty($payload['active']),
        'data' => is_array($payload['data'] ?? null) ? $payload['data'] : [],
    ];
    $now = bc_now_ms();
    bc_sql_admin_backup_create(['kind'=>'auto-item','label'=>'Autosave vor Item ' . $key], false);
    $stmt = bc_sql_db()->prepare('INSERT INTO admin_items (item_key,item_name,item_type,rarity,price_seeds,price_terps,is_active,item_json,updated_ms) VALUES (:k,:n,:t,:r,:s,:p,:a,:j,:ms) ON DUPLICATE KEY UPDATE item_name=VALUES(item_name), item_type=VALUES(item_type), rarity=VALUES(rarity), price_seeds=VALUES(price_seeds), price_terps=VALUES(price_terps), is_active=VALUES(is_active), item_json=VALUES(item_json), updated_ms=VALUES(updated_ms)');
    $stmt->execute([':k'=>$key, ':n'=>$item['itemName'], ':t'=>$item['itemType'], ':r'=>$item['rarity'], ':s'=>$item['priceSeeds'], ':p'=>$item['priceTerps'], ':a'=>$item['active'] ? 1 : 0, ':j'=>bc_sql_admin_json_encode($item['data']), ':ms'=>$now]);
    bc_sql_admin_audit('item_upsert', $key, $item);
    return ['ok'=>true,'item'=>['itemKey'=>$key] + $item + ['updatedAt'=>$now]];
}

function bc_sql_admin_item_delete(string $itemKey): array
{
    $key = bc_clean_string($itemKey, 96);
    if ($key === '') bc_error('itemKey required', 422);
    bc_sql_admin_backup_create(['kind'=>'auto-item','label'=>'Autosave vor Item-Löschung ' . $key], false);
    $stmt = bc_sql_db()->prepare('DELETE FROM admin_items WHERE item_key = :k LIMIT 1');
    $stmt->execute([':k'=>$key]);
    bc_sql_admin_audit('item_delete', $key, []);
    return ['ok'=>true,'deleted'=>$stmt->rowCount() > 0,'itemKey'=>$key];
}

function bc_sql_admin_badge_update(array $payload): array
{
    $key = bc_clean_string($payload['badgeKey'] ?? $payload['badge_key'] ?? '', 64);
    if ($key === '') bc_error('badgeKey required', 422);
    $fields = [
        'badge_name' => bc_clean_string($payload['badgeName'] ?? $payload['badge_name'] ?? '', 96),
        'description' => bc_clean_string($payload['description'] ?? '', 255),
        'category' => bc_clean_string($payload['category'] ?? '', 32),
        'rarity' => bc_clean_string($payload['rarity'] ?? '', 32),
        'xp_reward' => bc_int($payload['xpReward'] ?? $payload['xp_reward'] ?? 0, 0, 999999, 0),
        'seeds_reward' => bc_int($payload['seedsReward'] ?? $payload['seeds_reward'] ?? 0, 0, 999999, 0),
        'terps_reward' => bc_int($payload['terpsReward'] ?? $payload['terps_reward'] ?? 0, 0, 999999, 0),
        'is_active' => !empty($payload['active'] ?? $payload['is_active'] ?? true) ? 1 : 0,
    ];
    $sets=[]; $params=[':k'=>$key];
    foreach ($fields as $col=>$value) {
        if (in_array($col, ['badge_name','description','category','rarity'], true) && $value === '') continue;
        $sets[] = $col . '=:' . $col;
        $params[':' . $col] = $value;
    }
    if (!$sets) bc_error('No badge changes', 422);
    $stmt = bc_sql_db()->prepare('UPDATE badges SET ' . implode(',', $sets) . ' WHERE badge_key=:k LIMIT 1');
    $stmt->execute($params);
    bc_sql_admin_audit('badge_update', $key, $payload);
    return ['ok'=>true,'badgeKey'=>$key,'updated'=>$stmt->rowCount() > 0];
}

function bc_sql_admin_backup_payload(): array
{
    return [
        'version' => (string)($GLOBALS['BC_CONFIG']['api_version'] ?? ''),
        'createdAt' => bc_now_ms(),
        'config' => bc_sql_admin_config_get()['items'] ?? [],
        'items' => bc_sql_admin_items_list(1000)['items'] ?? [],
        'badges' => bc_sql_badges_list()['items'] ?? [],
    ];
}

function bc_sql_admin_backup_prune(): void
{
    try { bc_sql_db()->exec("DELETE FROM admin_backups WHERE created_at < (NOW() - INTERVAL 30 DAY)"); } catch (Throwable $e) {}
}

function bc_sql_admin_backup_create(array $payload = [], bool $audit = true): array
{
    bc_sql_admin_backup_prune();
    $id = 'ab_' . bc_random_hex(12);
    $kind = bc_clean_string($payload['kind'] ?? 'manual', 48) ?: 'manual';
    $label = bc_clean_string($payload['label'] ?? ($kind . ' backup'), 160);
    $snapshot = bc_sql_admin_backup_payload();
    $stmt = bc_sql_db()->prepare('INSERT INTO admin_backups (backup_public_id, backup_kind, label, payload_json, created_ms) VALUES (:id,:kind,:label,:payload,:ms)');
    $stmt->execute([':id'=>$id, ':kind'=>$kind, ':label'=>$label, ':payload'=>bc_sql_admin_json_encode($snapshot), ':ms'=>bc_now_ms()]);
    if ($audit) bc_sql_admin_audit('backup_create', $id, ['kind'=>$kind,'label'=>$label]);
    return ['ok'=>true,'backup'=>['backupId'=>$id,'kind'=>$kind,'label'=>$label,'createdAt'=>bc_now_ms()]];
}

function bc_sql_admin_backups_list(int $limit = 100): array
{
    bc_sql_admin_backup_prune();
    $limit = max(1, min(200, $limit));
    $stmt = bc_sql_db()->prepare('SELECT backup_public_id, backup_kind, label, created_ms, created_at FROM admin_backups ORDER BY created_at DESC LIMIT :limit');
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $items = array_map(static fn(array $r): array => [
        'backupId' => (string)$r['backup_public_id'],
        'kind' => (string)$r['backup_kind'],
        'label' => (string)($r['label'] ?? ''),
        'createdAt' => (int)$r['created_ms'],
        'createdAtSql' => (string)$r['created_at'],
    ], $stmt->fetchAll() ?: []);
    return ['ok'=>true,'count'=>count($items),'items'=>$items,'retentionDays'=>30];
}

function bc_sql_admin_backup_restore(string $backupId): array
{
    $id = bc_clean_string($backupId, 64);
    if ($id === '') bc_error('backupId required', 422);
    $stmt = bc_sql_db()->prepare('SELECT payload_json FROM admin_backups WHERE backup_public_id=:id LIMIT 1');
    $stmt->execute([':id'=>$id]);
    $row = $stmt->fetch();
    if (!$row) bc_error('Backup not found', 404);
    $payload = json_decode((string)$row['payload_json'], true) ?: [];
    bc_sql_admin_backup_create(['kind'=>'auto-restore','label'=>'Autosave vor Restore ' . $id], false);
    $pdo = bc_sql_db();
    $pdo->beginTransaction();
    try {
        if (is_array($payload['config'] ?? null)) {
            $up = $pdo->prepare('INSERT INTO admin_config (config_key, config_json, updated_ms) VALUES (:k,:j,:ms) ON DUPLICATE KEY UPDATE config_json=VALUES(config_json), updated_ms=VALUES(updated_ms)');
            foreach ($payload['config'] as $entry) {
                if (!is_array($entry)) continue;
                $up->execute([':k'=>bc_clean_string($entry['key'] ?? '', 96), ':j'=>bc_sql_admin_json_encode(is_array($entry['value'] ?? null)?$entry['value']:[]), ':ms'=>bc_now_ms()]);
            }
        }
        if (is_array($payload['items'] ?? null)) {
            $pdo->exec('DELETE FROM admin_items');
            foreach ($payload['items'] as $item) if (is_array($item)) bc_sql_admin_item_upsert($item);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
    bc_sql_admin_audit('backup_restore', $id, []);
    return ['ok'=>true,'restored'=>true,'backupId'=>$id];
}

if (!function_exists('bc_sql_admin_clean_system_message_body')) {
function bc_sql_admin_clean_system_message_body(string $body): string
{
    $body = trim(str_replace(["\0", "\r"], ['', ''], $body));
    $body = preg_replace('/\n{4,}/', "\n\n\n", $body) ?? $body;
    $body = function_exists('mb_substr') ? mb_substr($body, 0, 1000, 'UTF-8') : substr($body, 0, 1000);
    if (preg_match('/\[(img|attach|file|video|audio|url)\b/i', $body)) {
        bc_error('Attachments and links are not allowed in admin messages.', 400, ['reason' => 'bbcode_not_allowed']);
    }
    if ($body === '') bc_error('Message body is empty', 400);
    return $body;
}}

if (!function_exists('bc_sql_admin_system_messages_list')) {
function bc_sql_admin_system_messages_list(int $limit = 80): array
{
    $limit = max(1, min(200, $limit));
    $pdo = bc_sql_db();
    try {
        $stmt = $pdo->query('SELECT id, message_type, target_type, target_player_id, priority, title, body_bbcode, created_by, delivered_count, created_ms, created_at FROM admin_system_messages ORDER BY created_ms DESC LIMIT ' . $limit);
        $items = [];
        foreach (($stmt->fetchAll() ?: []) as $r) {
            $items[] = [
                'id' => (int)$r['id'],
                'messageType' => (string)$r['message_type'],
                'targetType' => (string)$r['target_type'],
                'targetPlayerId' => (string)$r['target_player_id'],
                'priority' => (string)$r['priority'],
                'title' => (string)$r['title'],
                'body' => (string)$r['body_bbcode'],
                'createdBy' => (string)$r['created_by'],
                'deliveredCount' => (int)$r['delivered_count'],
                'createdAt' => (int)$r['created_ms'],
                'createdAtSql' => (string)$r['created_at'],
            ];
        }
        return ['ok' => true, 'items' => $items];
    } catch (Throwable $e) {
        return ['ok' => true, 'items' => [], 'warning' => 'admin_system_messages table missing; run sql/015_admin_messaging_moderator.sql'];
    }
}}

if (!function_exists('bc_sql_admin_system_message_send')) {
function bc_sql_admin_system_message_send(array $payload): array
{
    $type = strtolower(bc_clean_string($payload['messageType'] ?? $payload['type'] ?? 'admin', 16));
    if (!in_array($type, ['admin','mod','support','system'], true)) $type = 'admin';
    $targetType = strtolower(bc_clean_string($payload['targetType'] ?? 'all', 16));
    if (!in_array($targetType, ['all','active','player'], true)) $targetType = 'all';
    $targetPlayerId = bc_clean_string($payload['targetPlayerId'] ?? $payload['playerId'] ?? '', 64);
    $priority = strtolower(bc_clean_string($payload['priority'] ?? 'normal', 16));
    if (!in_array($priority, ['normal','high','critical'], true)) $priority = 'normal';
    $title = bc_clean_string($payload['title'] ?? '', 160);
    if ($title === '') bc_error('Message title is empty', 400);
    $body = bc_sql_admin_clean_system_message_body((string)($payload['body'] ?? $payload['message'] ?? ''));
    if ($targetType === 'player' && $targetPlayerId === '') bc_error('Target player missing', 400);

    $pdo = bc_sql_db();
    $now = bc_now_ms();
    $sender = $type === 'mod' ? 'system:mod' : ($type === 'support' ? 'system:support' : ($type === 'system' ? 'system' : 'system:admin'));
    $fullBody = '[b]' . $title . "[/b]\n" . $body;

    if ($targetType === 'player') {
        $stmt = $pdo->prepare("SELECT public_id FROM players WHERE public_id = :pid AND account_status <> 'deleted' LIMIT 1");
        $stmt->execute([':pid' => $targetPlayerId]);
    } elseif ($targetType === 'active') {
        $stmt = $pdo->query("SELECT public_id FROM players WHERE account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT 500");
    } else {
        $stmt = $pdo->query("SELECT public_id FROM players WHERE account_status <> 'deleted' ORDER BY updated_ms DESC LIMIT 5000");
    }
    $targets = array_values(array_filter(array_map(fn($r) => (string)($r['public_id'] ?? ''), $stmt->fetchAll() ?: [])));
    if (!$targets) bc_error('No target players found', 404);

    $pdo->beginTransaction();
    try {
        $ins = $pdo->prepare('INSERT INTO player_messages (sender_public_id, receiver_public_id, body_bbcode, created_ms) VALUES (:sender, :receiver, :body, :now)');
        $delivered = 0;
        foreach ($targets as $pid) {
            $ins->execute([':sender' => $sender, ':receiver' => $pid, ':body' => $fullBody, ':now' => $now]);
            $delivered++;
        }
        $audit = $pdo->prepare('INSERT INTO admin_system_messages (message_type, target_type, target_player_id, priority, title, body_bbcode, created_by, delivered_count, created_ms) VALUES (:type,:targetType,:targetPlayerId,:priority,:title,:body,:createdBy,:delivered,:now)');
        $role = function_exists('bc_admin_current_role') ? bc_admin_current_role() : 'admin';
        $audit->execute([':type'=>$type, ':targetType'=>$targetType, ':targetPlayerId'=>$targetPlayerId, ':priority'=>$priority, ':title'=>$title, ':body'=>$body, ':createdBy'=>$role, ':delivered'=>$delivered, ':now'=>$now]);
        $id = (int)$pdo->lastInsertId();
        $pdo->commit();
        bc_sql_admin_audit('system_message_send', $targetType, ['messageId'=>$id, 'type'=>$type, 'delivered'=>$delivered]);
        return ['ok' => true, 'id' => $id, 'delivered' => $delivered];
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}}
