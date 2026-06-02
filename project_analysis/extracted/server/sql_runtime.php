<?php
/**
 * sql_runtime.php
 * -----------------------------------------------------------------------------
 * SQL Runtime Facade
 * -----------------------------------------------------------------------------
 * Haelt die alte Include-/Funktions-API stabil, laedt die fachlich getrennten
 * Runtime-Module und verhindert damit, dass ein einzelner 1.800+ Zeilen-Monolith
 * weiter anwächst.
 */
declare(strict_types=1);

// sql_runtime.php kann ueber bootstrap.php, install-check.php oder Diagnose-
// Scripte direkt geladen werden. Die SQL-Module erwarten $GLOBALS['BC_CONFIG'];
// deshalb laden wir die Runtime-Config hier nach, falls bootstrap.php sie noch
// nicht gesetzt hat. Ohne diesen Fallback faellt die DB-Verbindung auf TCP-
// Defaults zurueck und ignoriert lokale Socket-Konfigurationen.
if (!isset($GLOBALS['BC_CONFIG']) || !is_array($GLOBALS['BC_CONFIG'])) {
    $GLOBALS['BC_CONFIG'] = require __DIR__ . '/config.php';
}

require_once __DIR__ . '/sql_runtime/core.php';
require_once __DIR__ . '/sql_runtime/profiles_sessions.php';
require_once __DIR__ . '/sql_runtime/rewards_runs.php';
require_once __DIR__ . '/sql_runtime/accounts.php';
require_once __DIR__ . '/sql_runtime/admin.php';
require_once __DIR__ . '/sql_runtime/social.php';


/**
 * Liefert einen leichten Paritaets-/Load-Check der modularen SQL-Runtime.
 * Wird bewusst nicht automatisch als Endpoint exponiert, hilft aber Diagnose-
 * Tools und Admin-Smokes, fehlende Includes/Funktionspfade frueh zu erkennen.
 */
function bc_sql_runtime_module_status(): array
{
    $required = [
        'core' => ['bc_sql_enabled', 'bc_sql_db', 'bc_sql_player_profile_from_row', 'bc_sql_upsert_player_profile'],
        'profiles_sessions' => ['bc_sql_sync_player_profile', 'bc_sql_create_server_session', 'bc_sql_verify_server_session'],
        'rewards_runs' => ['bc_sql_create_run', 'bc_sql_submit_highscore', 'bc_sql_highscore_top'],
        'accounts' => ['bc_sql_account_bind_start', 'bc_sql_account_login'],
        'admin' => ['bc_sql_admin_config_get', 'bc_sql_admin_config_save'],
        'social' => ['bc_sql_social_player_search', 'bc_sql_social_messages_list', 'bc_sql_social_friend_request'],
    ];
    $missing = [];
    foreach ($required as $module => $functions) {
        foreach ($functions as $fn) {
            if (!function_exists($fn)) $missing[] = $module . ':' . $fn;
        }
    }
    return [
        'ok' => count($missing) === 0,
        'storageDriver' => (string)($GLOBALS['BC_CONFIG']['storage_driver'] ?? 'json'),
        'pdoMysql' => class_exists('PDO') && in_array('mysql', PDO::getAvailableDrivers(), true),
        'modules' => array_keys($required),
        'missing' => $missing,
    ];
}
