<?php
/**
 * BudCatcher BudStorm - Publish Patcher
 * ------------------------------------------------------------
 * Interaktives CLI-Tool zum Umschalten zwischen lokaler XAMPP-
 * Umgebung und Live-Publish-Umgebung.
 *
 * Start:
 *   php tools/publish-patcher.php
 *
 * Optional non-interaktiv:
 *   php tools/publish-patcher.php --env=live-root --origin=https://domain.de --db-host=localhost --db-name=xxx --db-user=xxx --db-pass=xxx
 */

declare(strict_types=1);

const PATCHER_VERSION = '1.0.0';

$root = dirname(__DIR__);
$backupStamp = date('Ymd_His');

function out(string $msg = ''): void { fwrite(STDOUT, $msg . PHP_EOL); }
function err(string $msg = ''): void { fwrite(STDERR, $msg . PHP_EOL); }

function cli_args(array $argv): array {
    $out = [];
    foreach (array_slice($argv, 1) as $arg) {
        if (str_starts_with($arg, '--')) {
            $arg = substr($arg, 2);
            if (str_contains($arg, '=')) {
                [$k, $v] = explode('=', $arg, 2);
                $out[$k] = $v;
            } else {
                $out[$arg] = true;
            }
        }
    }
    return $out;
}

$args = cli_args($argv);
$nonInteractive = isset($args['no-interactive']) || isset($args['yes']);

function ask(string $label, ?string $default = null, bool $secret = false): string {
    if ($secret && strtoupper(substr(PHP_OS, 0, 3)) !== 'WIN') {
        $prompt = $default !== null && $default !== '' ? "$label [gesetzt, Enter = behalten]: " : "$label: ";
        fwrite(STDOUT, $prompt);
        shell_exec('stty -echo');
        $value = trim((string)fgets(STDIN));
        shell_exec('stty echo');
        fwrite(STDOUT, PHP_EOL);
        return $value === '' && $default !== null ? $default : $value;
    }
    $prompt = $default !== null ? "$label [$default]: " : "$label: ";
    fwrite(STDOUT, $prompt);
    $value = trim((string)fgets(STDIN));
    return $value === '' && $default !== null ? $default : $value;
}

function yes_no(string $label, bool $default = false): bool {
    $d = $default ? 'j' : 'n';
    $v = strtolower(ask($label . ' (j/n)', $d));
    return in_array($v, ['j', 'ja', 'y', 'yes', '1', 'true'], true);
}

function get_arg(array $args, string $key, ?string $default = null): ?string {
    return isset($args[$key]) && is_scalar($args[$key]) ? (string)$args[$key] : $default;
}

function normalize_base_path(string $base): string {
    $base = trim($base);
    if ($base === '' || $base === '/') return '';
    $base = '/' . trim($base, '/');
    return $base;
}

function normalize_backend_url(string $url): string {
    $url = trim($url);
    $url = preg_replace('~\\\\+~', '/', $url) ?? $url;
    $url = preg_replace('~/+api/sessions/start$~', '', $url) ?? $url;
    $url = preg_replace('~/+api/.+$~', '', $url) ?? $url;
    $url = rtrim($url, '/');
    if ($url === '') return '/server/api.php';
    if (!preg_match('~^https?://~i', $url) && !str_starts_with($url, '/')) {
        $url = '/' . $url;
    }
    return $url;
}

function php_sq(string $value): string {
    return "'" . str_replace(["\\", "'"], ["\\\\", "\\'"], $value) . "'";
}

function js_dq(string $value): string {
    return json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

function read_file_str(string $file): string {
    if (!is_file($file)) throw new RuntimeException("Datei nicht gefunden: $file");
    $s = file_get_contents($file);
    if ($s === false) throw new RuntimeException("Datei nicht lesbar: $file");
    return $s;
}

function write_file_backup(string $file, string $content, string $stamp): void {
    if (is_file($file)) {
        $backup = $file . '.bak.' . $stamp;
        if (!copy($file, $backup)) throw new RuntimeException("Backup fehlgeschlagen: $backup");
    }
    if (file_put_contents($file, $content) === false) {
        throw new RuntimeException("Schreiben fehlgeschlagen: $file");
    }
}

function replace_or_fail(string $content, string $pattern, string $replacement, string $label): string {
    $new = preg_replace($pattern, $replacement, $content, 1, $count);
    if ($new === null || $count < 1) throw new RuntimeException("Patch fehlgeschlagen: $label");
    return $new;
}

function patch_js_config(string $root, array $cfg, string $stamp): void {
    $file = $root . '/js/config/config.js';
    $s = read_file_str($file);
    $s = replace_or_fail($s, '~BACKEND_URL\s*:\s*["\'][^"\']*["\']~', 'BACKEND_URL: ' . js_dq($cfg['backend_url']), 'js/config/config.js BACKEND_URL');
    // Campaign-Pfade absichtlich relativ halten, damit Root und Unterordner funktionieren.
    $s = preg_replace('~["\']/?(?:BCBSDC/BCBSDC2FAR/)?img/campaign/~', '"assets/img/campaign/', $s) ?? $s;
    $s = preg_replace('~["\']/?(?:BCBSDC/BCBSDC2FAR/)?assets/img/campaign/~', '"assets/img/campaign/', $s) ?? $s;
    $distDir = $root . '/js/dist';
    if (!is_dir($distDir) && !mkdir($distDir, 0775, true) && !is_dir($distDir)) {
        throw new RuntimeException("Dist-Ordner konnte nicht erstellt werden: $distDir");
    }
    $distFile = $distDir . '/config.js';
    write_file_backup($distFile, $s, $stamp);
}

function patch_index(string $root, array $cfg, string $stamp): void {
    $file = $root . '/index.php';
    $s = read_file_str($file);
    $script = '<script>window.BCBSDC_BACKEND_URL = ' . js_dq($cfg['backend_url']) . ';</script>';
    if (preg_match('~<script>\s*window\.BCBSDC_BACKEND_URL\s*=.*?</script>~s', $s)) {
        $s = preg_replace('~<script>\s*window\.BCBSDC_BACKEND_URL\s*=.*?</script>~s', $script, $s, 1) ?? $s;
    } else {
        $s = str_replace('<canvas id="gameCanvas"></canvas>', $script . PHP_EOL . '  <canvas id="gameCanvas"></canvas>', $s);
    }
    $s = preg_replace('~<link\s+rel=["\']icon["\']\s+href=["\'][^"\']*["\']\s+type=["\']image/x-icon["\']\s*>~i', '<link rel="icon" href="favicon.ico?v=<?= bcbsdc_h($cacheBust) ?>" type="image/x-icon">', $s) ?? $s;
    write_file_backup($file, $s, $stamp);
}

function patch_project_config(string $root, array $cfg, string $stamp): void {
    $dir = $root . '/config';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $file = $dir . '/project-config.json';
    $data = [];
    if (is_file($file)) {
        $decoded = json_decode(read_file_str($file), true);
        if (is_array($decoded)) $data = $decoded;
    }
    $data['publish'] = [
        'patchedAt' => date('c'),
        'patcherVersion' => PATCHER_VERSION,
        'environment' => $cfg['environment'],
        'production' => $cfg['production'],
        'publicBasePath' => $cfg['public_base_path'],
        'backendUrl' => $cfg['backend_url'],
        'allowedOrigins' => $cfg['allowed_origins'],
    ];
    $data['paths'] = array_replace($data['paths'] ?? [], [
        'favicon' => 'favicon.ico',
        'campaignBase' => 'assets/img/campaign/',
        'config' => 'config/project-config.json',
    ]);
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    if ($json === false) throw new RuntimeException('project-config.json konnte nicht serialisiert werden.');
    write_file_backup($file, $json . PHP_EOL, $stamp);
}

function patch_server_config(string $root, array $cfg, string $stamp): void {
    $file = $root . '/server/config.php';
    $s = read_file_str($file);
    $s = replace_or_fail($s, "~'production'\s*=>\s*(true|false)~", "'production' => " . ($cfg['production'] ? 'true' : 'false'), 'server/config.php production');
    $s = replace_or_fail($s, "~'storage_driver'\s*=>\s*getenv\('BCBSDC_STORAGE_DRIVER'\)\s*\?:\s*'[^']*'~", "'storage_driver' => getenv('BCBSDC_STORAGE_DRIVER') ?: " . php_sq($cfg['storage_driver']), 'server/config.php storage_driver');
    $s = replace_or_fail($s, "~'host'\s*=>\s*getenv\('BCBSDC_DB_HOST'\)\s*\?:\s*'[^']*'~", "'host' => getenv('BCBSDC_DB_HOST') ?: " . php_sq($cfg['db_host']), 'server/config.php db host');
    $s = replace_or_fail($s, "~'name'\s*=>\s*getenv\('BCBSDC_DB_NAME'\)\s*\?:\s*'[^']*'~", "'name' => getenv('BCBSDC_DB_NAME') ?: " . php_sq($cfg['db_name']), 'server/config.php db name');
    $s = replace_or_fail($s, "~'user'\s*=>\s*getenv\('BCBSDC_DB_USER'\)\s*\?:\s*'[^']*'~", "'user' => getenv('BCBSDC_DB_USER') ?: " . php_sq($cfg['db_user']), 'server/config.php db user');
    $s = replace_or_fail($s, "~'pass'\s*=>\s*getenv\('BCBSDC_DB_PASS'\)\s*\?:\s*'[^']*'~", "'pass' => getenv('BCBSDC_DB_PASS') ?: " . php_sq($cfg['db_pass']), 'server/config.php db pass');
    $s = replace_or_fail($s, "~'charset'\s*=>\s*'[^']*'~", "'charset' => " . php_sq($cfg['db_charset']), 'server/config.php db charset');
    $s = replace_or_fail($s, "~'secret'\s*=>\s*getenv\('BCBSDC_SERVER_SECRET'\)\s*\?:\s*'[^']*'~", "'secret' => getenv('BCBSDC_SERVER_SECRET') ?: " . php_sq($cfg['server_secret']), 'server/config.php secret');

    $origins = array_values(array_filter(array_map('trim', $cfg['allowed_origins']), fn($v) => $v !== ''));
    $originCode = "'allowed_origins' => [\n";
    foreach ($origins as $origin) {
        $originCode .= '        ' . php_sq($origin) . ",\n";
    }
    $originCode .= '    ]';
    $s = replace_or_fail($s, "~'allowed_origins'\s*=>\s*\[(?:[^\[\]]|\n)*?\]~", $originCode, 'server/config.php allowed_origins');
    write_file_backup($file, $s, $stamp);
}

function generate_secret(): string {
    return bin2hex(random_bytes(48));
}

function detect_current_backend(string $root): string {
    $file = $root . '/js/config/config.js';
    if (!is_file($file)) return '/server/api.php';
    $s = read_file_str($file);
    if (preg_match('~BACKEND_URL\s*:\s*["\']([^"\']+)["\']~', $s, $m)) return $m[1];
    return '/server/api.php';
}

function assert_project_root(string $root): void {
    foreach (['index.php', 'js/config/config.js', 'server/config.php'] as $rel) {
        if (!is_file($root . '/' . $rel)) {
            throw new RuntimeException("Kein gültiger Projektstand: $rel fehlt in $root");
        }
    }
}

try {
    assert_project_root($root);

    out('BudCatcher Publish Patcher v' . PATCHER_VERSION);
    out('Projekt: ' . $root);
    out('');

    $currentBackend = detect_current_backend($root);
    $env = get_arg($args, 'env');
    if ($env === null && !$nonInteractive) {
        out('Umgebung wählen:');
        out('  1 = lokal XAMPP: /BCBSDC/BCBSDC2FAR/');
        out('  2 = live im Domain-Root: https://domain.de/');
        out('  3 = live im Unterordner: https://domain.de/BCBSDC2FAR/');
        out('  4 = custom/manuell');
        $choice = ask('Auswahl', '1');
        $env = match ($choice) {
            '2' => 'live-root',
            '3' => 'live-subfolder',
            '4' => 'custom',
            default => 'local',
        };
    }
    $env = $env ?: 'local';

    $defaultProduction = in_array($env, ['live-root', 'live-subfolder'], true);
    $defaultBase = match ($env) {
        'local' => '/BCBSDC/BCBSDC2FAR',
        'live-root' => '',
        'live-subfolder' => '/BCBSDC2FAR',
        default => normalize_base_path(dirname($currentBackend)),
    };

    $publicBase = normalize_base_path(get_arg($args, 'base', $nonInteractive ? $defaultBase : ask('Public Base Path ohne Slash am Ende, leer = Domain-Root', $defaultBase)) ?? '');
    $computedBackend = ($publicBase === '' ? '' : $publicBase) . '/server/api.php';
    $backendUrl = normalize_backend_url(get_arg($args, 'backend', $nonInteractive ? $computedBackend : ask('Backend URL bis server/api.php', $computedBackend)) ?? $computedBackend);
    $production = isset($args['production']) ? filter_var($args['production'], FILTER_VALIDATE_BOOL) : ($nonInteractive ? $defaultProduction : yes_no('Production-Modus aktivieren', $defaultProduction));

    $defaultOrigin = match ($env) {
        'local' => 'http://localhost,http://localhost:80,http://localhost:3000,http://localhost:8080,http://127.0.0.1,http://127.0.0.1:80,http://127.0.0.1:3000,http://127.0.0.1:8080',
        default => get_arg($args, 'origin', 'https://deine-domain.de') ?? 'https://deine-domain.de',
    };
    $originsRaw = get_arg($args, 'origins', get_arg($args, 'origin', null));
    if ($originsRaw === null) {
        $originsRaw = $nonInteractive ? $defaultOrigin : ask('Allowed Origins, kommasepariert', $defaultOrigin);
    }
    $allowedOrigins = array_values(array_filter(array_map('trim', explode(',', $originsRaw)), fn($v) => $v !== ''));

    $storageDriver = get_arg($args, 'storage', $nonInteractive ? 'sql' : ask('Storage Driver: sql oder json', 'sql')) ?? 'sql';
    if (!in_array($storageDriver, ['sql', 'json'], true)) throw new RuntimeException('Storage Driver muss sql oder json sein.');

    $dbHost = get_arg($args, 'db-host', $nonInteractive ? 'localhost' : ask('DB Host', $production ? 'localhost' : '127.0.0.1')) ?? 'localhost';
    $dbName = get_arg($args, 'db-name', $nonInteractive ? 'bcdropcontrol' : ask('DB Name', 'bcdropcontrol')) ?? 'bcdropcontrol';
    $dbUser = get_arg($args, 'db-user', $nonInteractive ? 'budstorm_user' : ask('DB User', 'budstorm_user')) ?? 'budstorm_user';
    $dbPass = get_arg($args, 'db-pass', null);
    if ($dbPass === null) {
        $dbPass = $nonInteractive ? '' : ask('DB Passwort', '', true);
    }
    $dbCharset = get_arg($args, 'db-charset', 'utf8mb4') ?? 'utf8mb4';

    $secret = get_arg($args, 'secret', null);
    if ($secret === null) {
        $secretDefault = $production ? generate_secret() : 'CHANGE_ME_BCBSDC_LOCAL_DEV_SECRET_64_CHARS_MINIMUM';
        $secret = $nonInteractive ? $secretDefault : ask('Server Secret/JWT Secret', $secretDefault, true);
    }
    if ($production && strlen($secret) < 48) {
        throw new RuntimeException('Production Secret ist zu kurz. Mindestens 48 Zeichen verwenden.');
    }

    $cfg = [
        'environment' => $env,
        'public_base_path' => $publicBase,
        'backend_url' => $backendUrl,
        'production' => $production,
        'allowed_origins' => $allowedOrigins,
        'storage_driver' => $storageDriver,
        'db_host' => $dbHost,
        'db_name' => $dbName,
        'db_user' => $dbUser,
        'db_pass' => $dbPass,
        'db_charset' => $dbCharset,
        'server_secret' => $secret,
    ];

    out('');
    out('Patch-Zusammenfassung:');
    out('  Environment:    ' . $cfg['environment']);
    out('  Public Base:    ' . ($cfg['public_base_path'] === '' ? '/' : $cfg['public_base_path']));
    out('  Backend URL:    ' . $cfg['backend_url']);
    out('  Production:     ' . ($cfg['production'] ? 'true' : 'false'));
    out('  Storage:        ' . $cfg['storage_driver']);
    out('  DB:             ' . $cfg['db_user'] . '@' . $cfg['db_host'] . '/' . $cfg['db_name']);
    out('  Origins:        ' . implode(', ', $cfg['allowed_origins']));
    out('');

    if (!$nonInteractive && !yes_no('Diese Dateien jetzt patchen', false)) {
        out('Abgebrochen. Keine Dateien geändert.');
        exit(0);
    }

    patch_js_config($root, $cfg, $GLOBALS['backupStamp']);
    patch_index($root, $cfg, $GLOBALS['backupStamp']);
    patch_project_config($root, $cfg, $GLOBALS['backupStamp']);
    patch_server_config($root, $cfg, $GLOBALS['backupStamp']);

    out('OK: Patch abgeschlossen. Backups: *.bak.' . $GLOBALS['backupStamp']);
    out('Nächster Test im Browser: ' . $cfg['backend_url'] . '/api/sessions/start');
    out('Hinweis: /api/sessions/start wird vom Spiel automatisch an BACKEND_URL angehängt.');
} catch (Throwable $e) {
    err('FEHLER: ' . $e->getMessage());
    exit(1);
}
