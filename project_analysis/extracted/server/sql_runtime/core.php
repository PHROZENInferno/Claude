<?php
/**
 * SQL Runtime: Connection, JSON helpers, player profile base helpers.
 * Included by server/sql_runtime.php; not intended as a direct endpoint.
 */
declare(strict_types=1);

function bc_sql_runtime_config(): array
{
    if (!isset($GLOBALS['BC_CONFIG']) || !is_array($GLOBALS['BC_CONFIG'])) {
        $configFile = dirname(__DIR__) . '/config.php';
        $GLOBALS['BC_CONFIG'] = is_file($configFile) ? require $configFile : [];
    }

    return is_array($GLOBALS['BC_CONFIG']) ? $GLOBALS['BC_CONFIG'] : [];
}

function bc_sql_config_string(array $cfg, string $key, string $envKey, string $fallback = ''): string
{
    if (array_key_exists($key, $cfg) && (string)$cfg[$key] !== '') {
        return (string)$cfg[$key];
    }

    $envValue = getenv($envKey);
    if ($envValue !== false && (string)$envValue !== '') {
        return (string)$envValue;
    }

    return $fallback;
}

function bc_sql_connection_config(): array
{
    $config = bc_sql_runtime_config();
    $cfg = is_array($config['db'] ?? null) ? $config['db'] : [];

    $socket = bc_sql_config_string($cfg, 'socket', 'BCBSDC_DB_SOCKET', '');
    $port = bc_sql_config_string($cfg, 'port', 'BCBSDC_DB_PORT', '');
    $charset = bc_sql_config_string($cfg, 'charset', 'BCBSDC_DB_CHARSET', 'utf8mb4');

    return [
        'host' => bc_sql_config_string($cfg, 'host', 'BCBSDC_DB_HOST', '127.0.0.1'),
        'port' => $port,
        'socket' => $socket,
        'name' => bc_sql_config_string($cfg, 'name', 'BCBSDC_DB_NAME', 'bcdropcontrol'),
        'user' => bc_sql_config_string($cfg, 'user', 'BCBSDC_DB_USER', 'budstorm_user'),
        'pass' => array_key_exists('pass', $cfg) && (string)$cfg['pass'] !== ''
            ? (string)$cfg['pass']
            : (string)(getenv('BCBSDC_DB_PASS') ?: ''),
        'charset' => $charset !== '' ? $charset : 'utf8mb4',
        'mode' => $socket !== '' ? 'socket' : 'tcp',
    ];
}

function bc_sql_dsn(?array $connection = null): string
{
    $db = $connection ?? bc_sql_connection_config();

    if ((string)($db['socket'] ?? '') !== '') {
        return 'mysql:unix_socket=' . (string)$db['socket'] . ';dbname=' . (string)$db['name'] . ';charset=' . (string)$db['charset'];
    }

    return 'mysql:host=' . (string)$db['host']
        . ((string)($db['port'] ?? '') !== '' ? ';port=' . (string)$db['port'] : '')
        . ';dbname=' . (string)$db['name']
        . ';charset=' . (string)$db['charset'];
}

function bc_sql_connection_info(): array
{
    $db = bc_sql_connection_config();
    return [
        'mode' => $db['mode'],
        'dsn' => bc_sql_dsn($db),
        'host' => $db['host'],
        'port' => $db['port'],
        'socket' => $db['socket'],
        'name' => $db['name'],
        'user' => $db['user'],
        'charset' => $db['charset'],
    ];
}

function bc_sql_enabled(): bool
{
    $config = bc_sql_runtime_config();
    if (($config['storage_driver'] ?? 'json') !== 'sql') return false;
    if (!class_exists('PDO')) return false;
    return in_array('mysql', PDO::getAvailableDrivers(), true);
}

function bc_sql_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $db = bc_sql_connection_config();
    $pdo = new PDO(bc_sql_dsn($db), (string)$db['user'], (string)$db['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_PERSISTENT => false,
    ]);

    return $pdo;
}

function bc_sql_json(mixed $value): string
{
    return json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: 'null';
}

function bc_sql_decode(?string $json, mixed $fallback = []): mixed
{
    if ($json === null || $json === '') return $fallback;
    $data = json_decode($json, true);
    return $data === null && json_last_error() !== JSON_ERROR_NONE ? $fallback : $data;
}

function bc_sql_ms_to_datetime(int $ms): string
{
    return date('Y-m-d H:i:s', (int)floor($ms / 1000));
}

function bc_sql_clean_mode(string $mode): string
{
    if (function_exists('bc_canonical_score_mode')) {
        return bc_canonical_score_mode($mode ?: 'arcade');
    }
    $cfg = bc_sql_runtime_config();
    $mode = bc_clean_string($mode ?: 'arcade', 32);
    return in_array($mode, $cfg['highscores']['allowed_modes'] ?? ['arcade'], true) ? $mode : 'arcade';
}

function bc_sql_player_profile_from_row(array $row): array
{
    $profile = bc_sql_decode($row['profile_json'] ?? null, []);
    if (!is_array($profile) || !$profile) {
        $profile = bc_default_player_profile(
            (string)$row['public_id'],
            hash('sha256', (string)$row['public_id']),
            (string)$row['player_name'],
            (string)($row['player_tag'] ?? '0000')
        );
    }

    $profile['playerId'] = (string)$row['public_id'];
    $profile['playerIdHash'] = hash('sha256', (string)$row['public_id']);
    $profile['playerName'] = bc_clean_player_name((string)$row['player_name']);
    $profile['playerTag'] = (string)($row['player_tag'] ?? ($profile['playerTag'] ?? '0000'));
    $profile['displayName'] = $profile['playerName'] . '#' . $profile['playerTag'];
    $profile['level'] = (int)$row['level'];
    $profile['xp'] = (int)$row['xp'];
    $profile['totalXp'] = (int)$row['total_xp'];
    $profile['seeds'] = (int)$row['seeds'];
    $profile['terps'] = (int)$row['terps'];
    $profile['guest'] = ((int)$row['is_guest']) === 1;

    $profile['stats'] = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];
    $profile['stats']['totalRuns'] = (int)$row['total_runs'];
    $profile['stats']['abortedRuns'] = (int)($row['aborted_runs'] ?? 0);
    $profile['stats']['bestScore'] = (int)$row['best_score'];
    $profile['stats']['playtimeMs'] = (int)$row['total_play_ms'];
    $profile['stats']['totalBuds'] = (int)$row['total_buds'];
    $profile['stats']['totalKills'] = (int)$row['total_kills'];
    $profile['stats']['lifetimeXp'] = (int)$row['total_xp'];
    $profile['stats']['highestLevel'] = max((int)($profile['stats']['highestLevel'] ?? 1), (int)$row['level']);
    $profile['accountStatus'] = (string)($row['account_status'] ?? 'active');
    $profile['trustScore'] = (int)($row['trust_score'] ?? 0);
    $profile['isPersistent'] = ((int)($row['is_persistent'] ?? 0)) === 1;

    return $profile;
}

function bc_sql_upsert_player_profile(array $profile): void
{
    $pdo = bc_sql_db();
    $playerId = (string)($profile['playerId'] ?? '');
    if ($playerId === '') return;
    $stats = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];

    $isGuest = !empty($profile['guest']) ? 1 : 0;
    $isPersistent = !empty($profile['isPersistent']) || (int)($profile['totalXp'] ?? 0) > 0 || (int)($stats['totalRuns'] ?? 0) > 0 || (int)($stats['bestScore'] ?? 0) > 0 ? 1 : 0;
    $profileSource = $isGuest ? 'guest' : 'registered';

    $stmt = $pdo->prepare(
        'INSERT INTO players
         (public_id, player_name, player_tag, is_guest, account_status, trust_score, profile_source, is_persistent, created_ip_hash, created_user_agent_hash,
          level, xp, total_xp, seeds, terps, best_score, total_runs, aborted_runs, total_play_ms, total_buds, total_kills, profile_json, last_seen_at)
         VALUES
         (:public_id, :player_name, :player_tag, :is_guest, :account_status, :trust_score, :profile_source, :is_persistent, :created_ip_hash, :created_ua_hash,
          :level, :xp, :total_xp, :seeds, :terps, :best_score, :total_runs, :aborted_runs, :total_play_ms, :total_buds, :total_kills, :profile_json, NOW())
         ON DUPLICATE KEY UPDATE
           player_name = VALUES(player_name),
           player_tag = VALUES(player_tag),
           is_guest = VALUES(is_guest),
           account_status = IF(account_status = \'blocked\', account_status, VALUES(account_status)),
           trust_score = GREATEST(trust_score, VALUES(trust_score)),
           is_persistent = GREATEST(is_persistent, VALUES(is_persistent)),
           level = VALUES(level),
           xp = VALUES(xp),
           total_xp = VALUES(total_xp),
           seeds = VALUES(seeds),
           terps = VALUES(terps),
           best_score = VALUES(best_score),
           total_runs = VALUES(total_runs),
           aborted_runs = VALUES(aborted_runs),
           total_play_ms = VALUES(total_play_ms),
           total_buds = VALUES(total_buds),
           total_kills = VALUES(total_kills),
           profile_json = VALUES(profile_json),
           deleted_at = NULL,
           last_seen_at = NOW()'
    );

    $stmt->execute([
        ':public_id' => $playerId,
        ':player_name' => bc_clean_player_name($profile['playerName'] ?? 'Grower'),
        ':player_tag' => bc_clean_string($profile['playerTag'] ?? '0000', 16) ?: '0000',
        ':is_guest' => $isGuest,
        ':account_status' => bc_clean_string($profile['accountStatus'] ?? 'active', 16) ?: 'active',
        ':trust_score' => (int)($profile['trustScore'] ?? ($isPersistent ? 1 : 0)),
        ':profile_source' => $profileSource,
        ':is_persistent' => $isPersistent,
        ':created_ip_hash' => bc_client_ip_hash(),
        ':created_ua_hash' => bc_user_agent_hash(),
        ':level' => (int)($profile['level'] ?? 1),
        ':xp' => (int)($profile['xp'] ?? 0),
        ':total_xp' => (int)($profile['totalXp'] ?? ($stats['lifetimeXp'] ?? 0)),
        ':seeds' => (int)($profile['seeds'] ?? 0),
        ':terps' => (int)($profile['terps'] ?? 0),
        ':best_score' => (int)($stats['bestScore'] ?? 0),
        ':total_runs' => (int)($stats['totalRuns'] ?? 0),
        ':aborted_runs' => (int)($stats['abortedRuns'] ?? 0),
        ':total_play_ms' => (int)($stats['playtimeMs'] ?? 0),
        ':total_buds' => (int)($stats['totalBuds'] ?? ($stats['totalBudsCollected'] ?? 0)),
        ':total_kills' => (int)($stats['totalKills'] ?? 0),
        ':profile_json' => bc_sql_json($profile),
    ]);
}


function bc_sql_table_has_column(string $table, string $column): bool
{
    static $cache = [];
    $key = strtolower($table . '.' . $column);
    if (array_key_exists($key, $cache)) return $cache[$key];

    try {
        $stmt = bc_sql_db()->prepare('SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :table_name AND COLUMN_NAME = :column_name LIMIT 1');
        $stmt->execute([':table_name' => $table, ':column_name' => $column]);
        $cache[$key] = (bool)$stmt->fetchColumn();
    } catch (Throwable $e) {
        $cache[$key] = false;
    }

    return $cache[$key];
}

function bc_sql_profile_select_columns(): string
{
    return 'public_id, player_name, player_tag, is_guest, account_status, trust_score, is_persistent, level, xp, total_xp, seeds, terps, best_score, total_runs, aborted_runs, total_play_ms, total_buds, total_kills, profile_json';
}

function bc_sql_log_player_create_attempt(?string $ipHash, ?string $uaHash, string $sessionId, string $requestedPlayerId, string $requestedName, string $result, string $reason): void
{
    try {
        $stmt = bc_sql_db()->prepare(
            'INSERT INTO player_create_attempts
             (ip_hash, user_agent_hash, session_public_id, requested_player_id, requested_name, result, reason, created_ms)
             VALUES (:ip_hash, :ua_hash, :session_id, :requested_player_id, :requested_name, :result, :reason, :created_ms)'
        );
        $stmt->execute([
            ':ip_hash' => $ipHash,
            ':ua_hash' => $uaHash,
            ':session_id' => $sessionId ?: null,
            ':requested_player_id' => $requestedPlayerId ?: null,
            ':requested_name' => $requestedName ?: null,
            ':result' => $result,
            ':reason' => $reason ?: null,
            ':created_ms' => bc_now_ms(),
        ]);
    } catch (Throwable $e) {
        bc_log_security('player_create_attempt_log_failed', ['message' => $e->getMessage()]);
    }
}

function bc_sql_assert_player_create_allowed(string $sessionId, string $requestedPlayerId, string $requestedName): void
{
    $cfg = $GLOBALS['BC_CONFIG']['player_create_limits'] ?? [];
    $perIpHour = (int)($cfg['per_ip_hour'] ?? 3);
    $perIpDay = (int)($cfg['per_ip_day'] ?? 10);
    $perSessionDay = (int)($cfg['per_session_day'] ?? 2);
    $ipHash = bc_client_ip_hash();
    $uaHash = bc_user_agent_hash();
    $pdo = bc_sql_db();

    $checks = [
        ['sql' => 'SELECT COUNT(*) FROM player_create_attempts WHERE ip_hash = :ip_hash AND result = \'allowed\' AND created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)', 'params' => [':ip_hash' => $ipHash], 'limit' => $perIpHour, 'reason' => 'ip_hour_limit'],
        ['sql' => 'SELECT COUNT(*) FROM player_create_attempts WHERE ip_hash = :ip_hash AND result = \'allowed\' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)', 'params' => [':ip_hash' => $ipHash], 'limit' => $perIpDay, 'reason' => 'ip_day_limit'],
    ];
    if ($sessionId !== '') {
        $checks[] = ['sql' => 'SELECT COUNT(*) FROM player_create_attempts WHERE session_public_id = :session_id AND result = \'allowed\' AND created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)', 'params' => [':session_id' => $sessionId], 'limit' => $perSessionDay, 'reason' => 'session_day_limit'];
    }

    foreach ($checks as $check) {
        $stmt = $pdo->prepare($check['sql']);
        $stmt->execute($check['params']);
        if ((int)$stmt->fetchColumn() >= (int)$check['limit']) {
            bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $requestedPlayerId, $requestedName, 'limited', $check['reason']);
            bc_error('Player creation rate limited', 429, ['reason' => $check['reason']]);
        }
    }

    $exactName = bc_clean_string($requestedName, 64);
    if ($exactName !== '') {
        $stmt = $pdo->prepare("SELECT public_id FROM players WHERE BINARY player_name = :player_name AND account_status <> 'deleted' LIMIT 1");
        $stmt->execute([':player_name' => $exactName]);
        $existingPlayerId = (string)($stmt->fetchColumn() ?: '');
        if ($existingPlayerId !== '' && $existingPlayerId !== $requestedPlayerId) {
            bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $requestedPlayerId, $requestedName, 'blocked', 'duplicate_exact_name');
            bc_error('Name already taken', 409, ['code' => 'duplicate_name', 'message' => 'Name bereits vergeben!']);
        }

        $stmt = $pdo->prepare("SELECT player_public_id FROM accounts WHERE BINARY player_name = :player_name AND account_status <> 'deleted' LIMIT 1");
        $stmt->execute([':player_name' => $exactName]);
        $existingAccountPlayerId = (string)($stmt->fetchColumn() ?: '');
        if ($existingAccountPlayerId !== '' && $existingAccountPlayerId !== $requestedPlayerId) {
            bc_sql_log_player_create_attempt($ipHash, $uaHash, $sessionId, $requestedPlayerId, $requestedName, 'blocked', 'duplicate_exact_account_name');
            bc_error('Name already taken', 409, ['code' => 'duplicate_name', 'message' => 'Name bereits vergeben!']);
        }
    }
}
