<?php
declare(strict_types=1);
$config = require dirname(__DIR__) . '/config.php';
$db = is_array($config['db'] ?? null) ? $config['db'] : [];
$driver = (string)($config['storage_driver'] ?? 'file');
function sh_export(string $key, string $value): void {
    echo 'export ' . $key . '=' . escapeshellarg($value) . "\n";
}
sh_export('BCBSDC_STORAGE_DRIVER', $driver);
sh_export('BCBSDC_DB_HOST', (string)($db['host'] ?? '127.0.0.1'));
sh_export('BCBSDC_DB_PORT', (string)($db['port'] ?? '3306'));
sh_export('BCBSDC_DB_SOCKET', (string)($db['socket'] ?? ''));
sh_export('BCBSDC_DB_NAME', (string)($db['name'] ?? 'bcdropcontrol'));
sh_export('BCBSDC_DB_USER', (string)($db['user'] ?? ''));
sh_export('BCBSDC_DB_PASS', (string)($db['pass'] ?? ''));
sh_export('BCBSDC_DB_CHARSET', (string)($db['charset'] ?? 'utf8mb4'));
