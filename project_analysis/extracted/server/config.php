<?php

/**
 * config.php
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control / PHP Server Config
 * -----------------------------------------------------------------------------
 * Zentrale Konfiguration für API, Storage, Security, Anti-Cheat und Debug.
 */

declare(strict_types=1);

require_once __DIR__ . '/version.php';
require_once __DIR__ . '/modes.php';

$config = [
    'app_name' => 'BudCatcher BudStorm - Drop Control',
    'app_key' => 'bcbsdc',
    'api_version' => function_exists('bcbsdc_patch_version') ? bcbsdc_patch_version() : bcbsdc_app_version(),

    // Basis bleibt Dev-freundlich. Live-Werte kommen aus config.local.php.
    'production' => false,

    'secret' => getenv('BCBSDC_SERVER_SECRET') ?: 'CHANGE_ME_BCBSDC_LOCAL_DEV_SECRET_64_CHARS_MINIMUM',

    // Adminpanel: Live-Werte in server/config.local.php setzen.
    'admin_token' => getenv('BCBSDC_ADMIN_TOKEN') ?: '',
    'admin_password' => getenv('BCBSDC_ADMIN_PASSWORD') ?: '',
    'admin_password_hash' => getenv('BCBSDC_ADMIN_PASSWORD_HASH') ?: '',
    'admin_moderator_token' => getenv('BCBSDC_MODERATOR_TOKEN') ?: '',
    'admin_moderator_password' => getenv('BCBSDC_MODERATOR_PASSWORD') ?: '',
    'admin_moderator_password_hash' => getenv('BCBSDC_MODERATOR_PASSWORD_HASH') ?: '',

    // Standard: Datei-Storage. Live überschreibt das mit "sql".
    'storage_driver' => getenv('BCBSDC_STORAGE_DRIVER') ?: 'file',

    // SQL-Defaults. Live kann alles über config.local.php oder ENV überschreiben.
    'db' => [
        'host' => getenv('BCBSDC_DB_HOST') ?: '127.0.0.1',
        'port' => getenv('BCBSDC_DB_PORT') ?: '3306',
        'socket' => getenv('BCBSDC_DB_SOCKET') ?: '',
        'name' => getenv('BCBSDC_DB_NAME') ?: 'bcdropcontrol',
        'user' => getenv('BCBSDC_DB_USER') ?: 'budstorm_user',
        'pass' => getenv('BCBSDC_DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],

    'storage_dir' => __DIR__ . '/data',

    'storage_files' => [
        'scores' => 'scores.json',
        'runs' => 'runs.json',
        'events' => 'events.json',
        'rate' => 'rate.json',
        'logs' => 'security.log',
        'accounts' => 'accounts.json',
        'players' => 'players.json',
        'admin_config' => 'admin_config.json',
        'admin_items' => 'admin_items.json',
        'admin_backups' => 'admin_backups.json',
    ],

    'allowed_origins' => [
        'http://localhost',
        'http://localhost:80',
        'http://localhost:3000',
        'http://localhost:8080',
        'http://127.0.0.1',
        'http://127.0.0.1:80',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:8080',
    ],

    'public_base_path' => '',
    'public_base_url' => '',

    'session_ttl_seconds' => max(60, (int)(getenv('SESSION_TTL_SECONDS') ?: 3600)),

    'activation_code_ttl_minutes' => max(1, (int)(getenv('ACTIVATION_CODE_TTL_MINUTES') ?: 15)),
    'account_activation_ttl_seconds' => max(60, ((int)(getenv('ACTIVATION_CODE_TTL_MINUTES') ?: 15)) * 60),

    'run_ttl_seconds' => 60 * 60 * 3,

    'client_version_min_submit' => bcbsdc_client_version(),
    'allow_dev_score_submit' => false,
    'max_open_runs_per_ip' => 30,

    // Global leaderboard publication is account-bound. Guests/unbound profiles may
    // play locally, but they do not receive publishable server run tokens.
    'require_bound_account_for_global_submit' => true,

    'rate_limits' => [
        'health' => ['window' => 60, 'max' => 120],
        'top' => ['window' => 60, 'max' => 120],
        'events' => ['window' => 60, 'max' => 120],
        'start' => ['window' => 60, 'max' => 40],
        'submit' => ['window' => 60, 'max' => 25],
        'account' => ['window' => 60, 'max' => 20],
        'activation' => ['window' => 60, 'max' => 6],
        'social' => ['window' => 60, 'max' => 60],
        'message_send' => ['window' => 60, 'max' => 12],
        'admin_config' => ['window' => 60, 'max' => 30],
        'captcha' => ['window' => 60, 'max' => 40],
    ],

    'captcha' => [
        'enabled' => true,
        'ttl_seconds' => 300,
        'admin_ok_seconds' => 900,
        'mobile_render_width' => 360,
        'mobile_render_height' => 160,
    ],

    'highscores' => [
        'max_entries_per_mode' => 500,
        'default_limit' => 20,
        'max_limit' => 100,
        'allowed_modes' => bc_score_mode_allowed_modes(),
    ],

    'anticheat' => [
        'enabled' => true,
        'debug_mode_allowed_local' => true,
        'min_run_ms' => 3000,
        'max_run_ms' => 60 * 60 * 1000,
        'max_score_per_second' => 900,
        'max_kills_per_second' => 8,
        'max_buds_per_second' => 10,
        'max_level' => 99,
        'max_level_per_minute' => 8,
        'max_combo' => 999,
        'max_combo_per_second' => 10,
        'max_shots_per_second' => 18,
        'max_abs_score' => 999999999,
        'max_soft_risk_accept' => 2,
        'daily_min_duration_ms' => 800,
        'daily_max_attempts_per_submit' => 3,
        'daily_max_score_per_second' => 2500,
        'daily_max_actions_per_second' => 20,
        'soft_fail_accept_but_flag' => true,
    ],
];

/**
 * Private lokale Server-Konfiguration laden.
 *
 * Diese Datei liegt neben config.php:
 * server/config.local.php
 *
 * Sie überschreibt nur die Werte, die dort definiert sind.
 */
 $localConfigFile = __DIR__ . '/config.local.php';

if (is_file($localConfigFile)) {
    $localConfig = require $localConfigFile;

    if (!is_array($localConfig)) {
        throw new RuntimeException('config.local.php must return an array.');
    }

    $config = array_replace_recursive($config, $localConfig);

    /**
     * Wichtig:
     * array_replace_recursive() merged nummerierte Arrays indexweise.
     * Listen wie allowed_origins müssen deshalb vollständig ersetzt werden.
     */
    if (array_key_exists('allowed_origins', $localConfig)) {
        $config['allowed_origins'] = $localConfig['allowed_origins'];
    }

    if (isset($localConfig['highscores']['allowed_modes'])) {
        $config['highscores']['allowed_modes'] = array_values(array_unique(array_merge(
            $localConfig['highscores']['allowed_modes'],
            bc_score_mode_allowed_modes()
        )));
    }
}

$config['highscores']['allowed_modes'] = array_values(array_unique(array_merge(
    is_array($config['highscores']['allowed_modes'] ?? null) ? $config['highscores']['allowed_modes'] : [],
    bc_score_mode_allowed_modes()
)));


return $config;