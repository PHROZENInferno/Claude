<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    echo "CLI only\n";
    exit(1);
}
$config = require dirname(__DIR__) . '/config.php';
if (($config['storage_driver'] ?? 'file') !== 'sql') {
    echo "storage_driver=file; SQL retention cleanup skipped.\n";
    exit(0);
}
$db = is_array($config['db'] ?? null) ? $config['db'] : [];
$charset = (string)($db['charset'] ?? 'utf8mb4');
$name = (string)($db['name'] ?? '');
$user = (string)($db['user'] ?? '');
$pass = (string)($db['pass'] ?? '');
$socket = (string)($db['socket'] ?? '');
if ($name === '' || $user === '') {
    fwrite(STDERR, "Missing SQL db.name or db.user in server config.\n");
    exit(2);
}
if ($socket !== '') {
    $dsn = 'mysql:unix_socket=' . $socket . ';dbname=' . $name . ';charset=' . $charset;
} else {
    $host = (string)($db['host'] ?? '127.0.0.1');
    $port = (string)($db['port'] ?? '3306');
    $dsn = 'mysql:host=' . $host . ';port=' . $port . ';dbname=' . $name . ';charset=' . $charset;
}
$pdo = new PDO($dsn, $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);
$check = $pdo->prepare("SELECT COUNT(*) AS c FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'bc_cleanup_retention_until_done' AND ROUTINE_TYPE = 'PROCEDURE'");
$check->execute();
if ((int)($check->fetch()['c'] ?? 0) < 1) {
    fwrite(STDERR, "Retention procedure missing. Run sql/007_retention_cleanup.sql once or let ds220_daily_maintenance.sh install it via mysql client.\n");
    exit(3);
}
$stmt = $pdo->query('CALL bc_cleanup_retention_until_done(1000, 20)');
$row = $stmt ? $stmt->fetch() : null;
$deleted = is_array($row) ? (int)($row['deleted_rows'] ?? 0) : 0;
$loops = is_array($row) ? (int)($row['loops_run'] ?? 0) : 0;
echo "SQL retention cleanup ok: deleted_rows={$deleted}, loops_run={$loops}\n";
