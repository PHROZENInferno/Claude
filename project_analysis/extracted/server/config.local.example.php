<?php
/**
 * config.local.php
 * -----------------------------------------------------------------------------
 * Private Server-Konfiguration.
 *
 * Installation:
 * 1) Diese Datei nach server/config.local.php kopieren.
 * 2) production, allowed_origins, secret und ggf. SQL-Zugangsdaten setzen.
 * 3) config.local.php niemals veröffentlichen oder ins Repository aufnehmen.
 */

declare(strict_types=1);

return [
    'production' => true,
    'storage_driver' => getenv('BCBSDC_STORAGE_DRIVER') ?: 'file',

    'secret' => getenv('BCBSDC_SERVER_SECRET') ?: 'CHANGE_ME_RANDOM_64_PLUS_CHARS_SERVER_SECRET',
    'admin_token' => getenv('BCBSDC_ADMIN_TOKEN') ?: '',
    // Adminpanel-Kennwort: im Livebetrieb hier setzen. Alternativ sicherer: 'admin_password_hash' => password_hash('DEIN_KENNWORT', PASSWORD_DEFAULT)
    'admin_password' => getenv('BCBSDC_ADMIN_PASSWORD') ?: 'CHANGE_ME_ADMIN_PASSWORD',
    'admin_password_hash' => getenv('BCBSDC_ADMIN_PASSWORD_HASH') ?: '',

    'allowed_origins' => [
        'https://DEINE-DOMAIN.TLD',
        'http://DEINE-DOMAIN.TLD',
        'https://www.DEINE-DOMAIN.TLD',
        'http://www.DEINE-DOMAIN.TLD',
    ],

    'public_base_path' => '',
    'public_base_url' => 'https://DEINE-DOMAIN.TLD',

    'db' => [
        'host' => getenv('BCBSDC_DB_HOST') ?: '127.0.0.1',
        'port' => getenv('BCBSDC_DB_PORT') ?: '3306',
        'socket' => getenv('BCBSDC_DB_SOCKET') ?: '',
        'name' => getenv('BCBSDC_DB_NAME') ?: 'bcdropcontrol',
        'user' => getenv('BCBSDC_DB_USER') ?: 'budstorm_user',
        'pass' => getenv('BCBSDC_DB_PASS') ?: 'CHANGE_ME_DB_PASSWORD',
        'charset' => 'utf8mb4',
    ],


    // Optional: SMTP direkt in config.local.php setzen. ENV-Variablen haben Vorrang.
    // Port 465 => secure = 'ssl'; Port 587 => secure = 'tls'.
    'smtp' => [
        'host' => getenv('SMTP_HOST') ?: 'smtp.strato.de',
        'port' => (int)(getenv('SMTP_PORT') ?: 465),
        'secure' => getenv('SMTP_SECURE') ?: 'ssl',
        'username' => getenv('SMTP_USERNAME') ?: 'info@example.com',
        'password' => getenv('SMTP_PASSWORD') ?: 'CHANGE_ME_MAILBOX_PASSWORD',
        'from_address' => getenv('SMTP_FROM_ADDRESS') ?: 'info@example.com',
        'from_name' => getenv('SMTP_FROM_NAME') ?: 'Inferno Harvest ARCADE',
        'timeout_seconds' => (int)(getenv('SMTP_TIMEOUT_SECONDS') ?: 12),
        'mock_mailer' => false,
        'allow_php_mail_fallback' => false,
    ],

    'rate_limits' => [
        'health' => ['window' => 60, 'max' => 120],
        'top' => ['window' => 60, 'max' => 120],
        'events' => ['window' => 60, 'max' => 90],
        'start' => ['window' => 60, 'max' => 30],
        'submit' => ['window' => 60, 'max' => 18],
        'account' => ['window' => 60, 'max' => 12],
        'activation' => ['window' => 60, 'max' => 4],
    ],
];

// SMTP mailer supports SMTP_SECURE=tls|ssl|none and SMTP_ALLOW_MAIL_FALLBACK=true via environment variables.
