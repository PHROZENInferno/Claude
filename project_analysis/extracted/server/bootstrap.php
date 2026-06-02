<?php
/** Ein Einstieg für alle Server-Dateien. */
declare(strict_types=1);

$GLOBALS['BC_CONFIG'] = require __DIR__ . '/config.php';
require_once __DIR__ . '/utils.php';
require_once __DIR__ . '/modes.php';
require_once __DIR__ . '/daily_balance.php';
require_once __DIR__ . '/smtp_mailer.php';
require_once __DIR__ . '/storage.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/captcha.php';
require_once __DIR__ . '/jwt.php';
require_once __DIR__ . '/anticheat.php';
require_once __DIR__ . '/sql_runtime.php';
require_once __DIR__ . '/social_fallback.php';

function bc_validate_runtime_config(): void
{
    $config = $GLOBALS['BC_CONFIG'];
    if (!($config['production'] ?? false)) {
        return;
    }

    $secret = (string) ($config['secret'] ?? '');
    if (strlen($secret) < 64 || str_contains($secret, 'CHANGE_ME')) {
        bc_error('Server secret not hardened for production', 500);
    }

    if (($config['production'] ?? false) === true) {
    $envSecret = getenv('BCBSDC_SERVER_SECRET') ?: '';
    $configSecret = (string)($config['secret'] ?? '');

    $secret = $envSecret !== '' ? $envSecret : $configSecret;

    if ($secret === '' || substr($secret, 0, 9) === 'CHANGE_ME' || strlen($secret) < 64) {
        bc_error('Production secret is missing or invalid', 500);
    }

    $config['secret'] = $secret;
}

    $allowed = $config['allowed_origins'] ?? [];
    if (!is_array($allowed) || count($allowed) < 1) {
        bc_error('Production allowed_origins missing', 500);
    }

    foreach ($allowed as $origin) {
        $origin = (string) $origin;
        if ($origin === '' || preg_match('/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i', $origin)) {
            bc_error('Production allowed_origins contains non-production origin', 500);
        }
    }
}

bc_validate_runtime_config();
bc_storage_init();
bc_apply_security_headers();
bc_apply_cors();
bc_require_origin();
bc_session_start();
require_once __DIR__ . '/json_router_compat.php';
