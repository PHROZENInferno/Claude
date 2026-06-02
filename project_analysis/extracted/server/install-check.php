<?php
/**
 * install-check.php
 * -----------------------------------------------------------------------------
 * CLI/Browser-fähiger Installationscheck für BudCatcher BudStorm.
 *
 * Der Check lädt absichtlich NICHT server/bootstrap.php, weil bootstrap.php CORS,
 * Sessions und Request-Gates aktiviert. Hier werden nur Konfiguration, PHP-
 * Laufzeit, Storage-Pfad und optional SQL-Erreichbarkeit geprüft.
 */

declare(strict_types=1);

$config = require __DIR__ . '/config.php';
$GLOBALS['BC_CONFIG'] = $config;
require_once __DIR__ . '/utils.php';
require_once __DIR__ . '/storage.php';
require_once __DIR__ . '/sql_runtime.php';

$checks = [];

function bc_install_add(array &$checks, string $name, bool $ok, string $detail = ''): void
{
    $checks[] = [
        'name' => $name,
        'ok' => $ok,
        'detail' => $detail,
    ];
}

bc_install_add($checks, 'php_version', version_compare(PHP_VERSION, '8.0.0', '>='), PHP_VERSION);
bc_install_add($checks, 'json_extension', extension_loaded('json'), extension_loaded('json') ? 'loaded' : 'missing');
bc_install_add($checks, 'openssl_extension', extension_loaded('openssl'), extension_loaded('openssl') ? 'loaded' : 'missing');
bc_install_add($checks, 'mbstring_extension_optional', true, extension_loaded('mbstring') ? 'loaded' : 'missing; UTF-8 truncation falls back to substr');

$secret = (string)($config['secret'] ?? '');
$production = (bool)($config['production'] ?? false);
bc_install_add(
    $checks,
    'server_secret',
    !$production || (strlen($secret) >= 64 && !str_contains($secret, 'CHANGE_ME')),
    $production ? 'production secret must be 64+ chars and not CHANGE_ME' : 'development mode'
);

$origins = $config['allowed_origins'] ?? [];
bc_install_add($checks, 'allowed_origins', is_array($origins) && count($origins) > 0, is_array($origins) ? implode(', ', $origins) : 'invalid');

$driver = (string)($config['storage_driver'] ?? 'file');
bc_install_add($checks, 'storage_driver', in_array($driver, ['file', 'sql'], true), $driver);

if ($driver === 'file') {
    $dir = (string)($config['storage_dir'] ?? (__DIR__ . '/data'));
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    bc_install_add($checks, 'storage_dir_exists', is_dir($dir), $dir);
    bc_install_add($checks, 'storage_dir_writable', is_writable($dir), $dir);
}

if ($driver === 'sql') {
    bc_install_add($checks, 'pdo_extension', class_exists('PDO'), class_exists('PDO') ? 'available' : 'missing');
    bc_install_add($checks, 'pdo_mysql_driver', class_exists('PDO') && in_array('mysql', PDO::getAvailableDrivers(), true), 'mysql');

    $sqlInfo = function_exists('bc_sql_connection_info') ? bc_sql_connection_info() : [];
    $dsnDetail = (string)($sqlInfo['dsn'] ?? 'unavailable');
    bc_install_add($checks, 'sql_dsn', $dsnDetail !== 'unavailable', (string)($sqlInfo['mode'] ?? 'unknown') . ' - ' . $dsnDetail);

    try {
        $pdo = bc_sql_db();
        $stmt = $pdo->query("SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()");
        $tables = $stmt ? $stmt->fetchAll(PDO::FETCH_COLUMN) : [];
        $required = ['players', 'sessions', 'game_runs', 'highscores', 'badges', 'api_logs', 'player_messages', 'player_friends', 'schema_migrations'];
        $missing = array_values(array_diff($required, $tables));
        bc_install_add($checks, 'sql_connection', true, 'connected');
        bc_install_add($checks, 'sql_required_tables', count($missing) === 0, count($missing) ? 'missing: ' . implode(', ', $missing) : 'all required tables present');

        $stmt = $pdo->query("SELECT table_name FROM information_schema.views WHERE table_schema = DATABASE()");
        $views = $stmt ? $stmt->fetchAll(PDO::FETCH_COLUMN) : [];
        $requiredViews = ['v_game_overview', 'v_daily_runs', 'v_top_highscores_arcade', 'v_top_highscores_arcade_buckets', 'v_backend_route_mode_health'];
        $missingViews = array_values(array_diff($requiredViews, $views));
        bc_install_add($checks, 'sql_required_views', count($missingViews) === 0, count($missingViews) ? 'missing: ' . implode(', ', $missingViews) : 'all required views present');

        $stmt = $pdo->prepare("SELECT COUNT(*) FROM schema_migrations WHERE migration_key = '016_backend_sql_integrity_1395'");
        $stmt->execute();
        bc_install_add($checks, 'sql_schema_1395', ((int)$stmt->fetchColumn()) > 0, '016_backend_sql_integrity_1395');
    } catch (Throwable $e) {
        bc_install_add($checks, 'sql_connection', false, $e->getMessage());
    }
}

$ok = !array_filter($checks, static fn(array $row): bool => !$row['ok']);

if (PHP_SAPI === 'cli') {
    foreach ($checks as $row) {
        echo sprintf("[%s] %s%s\n", $row['ok'] ? 'OK' : 'FAIL', $row['name'], $row['detail'] !== '' ? ' - ' . $row['detail'] : '');
    }
    exit($ok ? 0 : 1);
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode(['ok' => $ok, 'checks' => $checks], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
