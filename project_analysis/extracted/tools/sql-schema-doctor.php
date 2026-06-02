<?php
declare(strict_types=1);
require_once __DIR__ . '/../server/bootstrap.php';

if (($GLOBALS['BC_CONFIG']['storage_driver'] ?? 'json') !== 'sql') {
    fwrite(STDERR, "BCBSDC_STORAGE_DRIVER is not sql.\n");
    exit(2);
}
if (!function_exists('bc_sql_enabled') || !bc_sql_enabled()) {
    fwrite(STDERR, "SQL runtime unavailable (PDO MySQL missing or driver disabled).\n");
    exit(2);
}
$pdo = bc_sql_db();
$checks = [
    'sessions' => ['public_id','player_public_id','guest_player_public_id','blocked_until'],
    'players' => ['public_id','player_name','account_status'],
    'player_create_attempts' => ['id','session_public_id','result','created_at'],
    'accounts' => ['account_public_id','player_public_id','email_plain','account_status','pending_expires_ms'],
    'account_status_events' => ['event_type','created_at'],
    'game_runs' => ['run_public_id','nonce','server_proof','run_seed','seed_hash','start_chain_hash','submit_chain_hash','client_started_ms','submit_metrics_json','daily_metrics_json'],
    'rate_limits' => ['endpoint','window_start_ms'],
    'cleanup_jobs' => ['processed_at','created_at'],
    'schema_migrations' => ['migration_key','app_version','applied_at'],
];
$indexChecks = [
    'game_runs' => ['idx_runs_public_nonce_state','idx_runs_ac_status_created','idx_runs_cleanup_used_expires'],
    'rate_limits' => ['idx_rate_endpoint_window'],
    'accounts' => ['idx_accounts_pending_expires'],
    'account_status_events' => ['idx_account_status_created'],
    'player_create_attempts' => ['idx_player_create_attempts_created'],
    'cleanup_jobs' => ['idx_cleanup_jobs_processed_created'],
];
$viewChecks = ['v_game_overview','v_daily_runs','v_top_highscores_arcade','v_top_highscores_arcade_buckets','v_backend_route_mode_health'];
$routineChecks = ['bc_security_cleanup_once','bc_monitor_security_indexes'];
$missing = [];
foreach ($checks as $table => $columns) {
    $stmt = $pdo->prepare('SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :t');
    $stmt->execute([':t' => $table]);
    $found = array_map('strval', array_column($stmt->fetchAll(PDO::FETCH_ASSOC), 'COLUMN_NAME'));
    if (!$found) {
        $missing[] = "table:$table";
        continue;
    }
    foreach ($columns as $col) {
        if (!in_array($col, $found, true)) $missing[] = "column:$table.$col";
    }
}
foreach ($indexChecks as $table => $indexes) {
    $stmt = $pdo->prepare('SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :t');
    $stmt->execute([':t' => $table]);
    $found = array_map('strval', array_column($stmt->fetchAll(PDO::FETCH_ASSOC), 'INDEX_NAME'));
    foreach ($indexes as $idx) {
        if (!in_array($idx, $found, true)) $missing[] = "index:$table.$idx";
    }
}
$stmt = $pdo->prepare("SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA = DATABASE()");
$stmt->execute();
$foundViews = array_map('strval', array_column($stmt->fetchAll(PDO::FETCH_ASSOC), 'TABLE_NAME'));
foreach ($viewChecks as $view) {
    if (!in_array($view, $foundViews, true)) $missing[] = "view:$view";
}

$stmt = $pdo->prepare("SELECT ROUTINE_NAME FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_TYPE = 'PROCEDURE'");
$stmt->execute();
$foundRoutines = array_map('strval', array_column($stmt->fetchAll(PDO::FETCH_ASSOC), 'ROUTINE_NAME'));
foreach ($routineChecks as $routine) {
    if (!in_array($routine, $foundRoutines, true)) $missing[] = "procedure:$routine";
}
if ($missing) {
    echo "SQL schema check FAILED\n";
    foreach ($missing as $m) echo " - $m\n";
    echo "Run migrations in order via sql/000_install_all.sql or apply 016_backend_sql_integrity_1395.sql followed by 005_views.sql\n";
    exit(1);
}
echo "SQL schema check OK\n";
