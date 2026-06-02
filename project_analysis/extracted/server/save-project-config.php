<?php
/**
 * save-project-config.php
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm Drop Control
 * -----------------------------------------------------------------------------
 *
 * Aufgabe:
 * - nimmt vollständige ProjectConfig per POST entgegen
 * - validiert grob den JSON-Typ
 * - legt genau 1 Backup der alten Config an
 * - ersetzt die aktive /config/project-config.json
 * - erzeugt zusätzlich /js/config.generated.js
 *
 * Backup-Regel:
 * - Wenn project-config.json existiert:
 *   -> wird sie nach project-config.backup.json kopiert
 * - existierendes Backup wird ersetzt
 *
 * Sicherheit:
 * - für lokale Entwicklung / LAN gedacht
 * - online später mit Admin-Session + CSRF schützen
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'ok' => false,
        'error' => 'METHOD_NOT_ALLOWED'
    ]);
    exit;
}

$remote = $_SERVER['REMOTE_ADDR'] ?? '';

$isLocal =
    $remote === '127.0.0.1' ||
    $remote === '::1' ||
    str_starts_with($remote, '192.168.') ||
    str_starts_with($remote, '10.') ||
    preg_match('/^172\.(1[6-9]|2[0-9]|3[0-1])\./', $remote);

if (!$isLocal) {
    http_response_code(403);
    echo json_encode([
        'ok' => false,
        'error' => 'FORBIDDEN'
    ]);
    exit;
}

$raw = file_get_contents('php://input');

if (!$raw || strlen($raw) > 1024 * 1024) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'INVALID_SIZE'
    ]);
    exit;
}

$data = json_decode($raw, true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'INVALID_JSON'
    ]);
    exit;
}

if (($data['type'] ?? '') !== 'BudCatcherBudStormDropControl.ProjectConfig') {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'INVALID_CONFIG_TYPE'
    ]);
    exit;
}

if (!isset($data['uiElements']) || !is_array($data['uiElements'])) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'MISSING_UI_ELEMENTS'
    ]);
    exit;
}

if (!isset($data['layout']) || !is_array($data['layout'])) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => 'MISSING_LAYOUT'
    ]);
    exit;
}

$root = dirname(__DIR__);
$configDir = $root . DIRECTORY_SEPARATOR . 'config';
$jsDir = $root . DIRECTORY_SEPARATOR . 'js';

if (!is_dir($configDir)) {
    mkdir($configDir, 0775, true);
}

if (!is_dir($jsDir)) {
    mkdir($jsDir, 0775, true);
}

$configFile = $configDir . DIRECTORY_SEPARATOR . 'project-config.json';
$backupFile = $configDir . DIRECTORY_SEPARATOR . 'project-config.backup.json';
$generatedJsFile = $jsDir . DIRECTORY_SEPARATOR . 'config.generated.js';

$data['updatedAt'] = gmdate('c');

$json = json_encode(
    $data,
    JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
);

if ($json === false) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'JSON_ENCODE_FAILED'
    ]);
    exit;
}

/**
 * Genau 1 Backup.
 * Das alte Backup wird ersetzt.
 */
if (file_exists($configFile)) {
    if (!copy($configFile, $backupFile)) {
        http_response_code(500);
        echo json_encode([
            'ok' => false,
            'error' => 'BACKUP_FAILED'
        ]);
        exit;
    }
}

/**
 * Aktive Config atomar schreiben.
 */
$tmpConfig = $configFile . '.tmp';

if (file_put_contents($tmpConfig, $json, LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'WRITE_CONFIG_TMP_FAILED'
    ]);
    exit;
}

if (!rename($tmpConfig, $configFile)) {
    @unlink($tmpConfig);

    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'RENAME_CONFIG_FAILED'
    ]);
    exit;
}

/**
 * Zusätzlich eine JS-Datei erzeugen.
 * Diese kann beim Game-Start direkt geladen werden.
 */
$js =
"/**\n" .
" * config.generated.js\n" .
" * -----------------------------------------------------------------------------\n" .
" * AUTO-GENERATED FILE. Nicht manuell bearbeiten.\n" .
" * Quelle: /config/project-config.json\n" .
" */\n\n" .
"window.BCBSDC_PROJECT_CONFIG = " . $json . ";\n";

$tmpJs = $generatedJsFile . '.tmp';

if (file_put_contents($tmpJs, $js, LOCK_EX) === false) {
    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'WRITE_JS_TMP_FAILED'
    ]);
    exit;
}

if (!rename($tmpJs, $generatedJsFile)) {
    @unlink($tmpJs);

    http_response_code(500);
    echo json_encode([
        'ok' => false,
        'error' => 'RENAME_JS_FAILED'
    ]);
    exit;
}

echo json_encode([
    'ok' => true,
    'config' => 'config/project-config.json',
    'backup' => file_exists($backupFile),
    'generated' => 'js/config.generated.js',
    'uiElementCount' => count($data['uiElements']),
    'layoutCount' => count($data['layout'])
]);