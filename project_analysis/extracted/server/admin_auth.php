<?php
/**
 * Shared Admin Auth Helper for BudCatcher.
 * Used by api.php and admin-config-check.php so both report the same state.
 */
declare(strict_types=1);

if (!function_exists('bc_admin_value')) {
    function bc_admin_value($value): string
    {
        return is_string($value) ? trim($value) : '';
    }
}

if (!function_exists('bc_admin_auth_looks_placeholder')) {
    function bc_admin_auth_looks_placeholder(string $value): bool
    {
        if ($value === '') return false;
        return stripos($value, 'CHANGE_ME') !== false
            || stripos($value, 'DEIN_') !== false
            || stripos($value, 'ADMIN_KENNWORT') !== false
            || stripos($value, 'PASSWORD_HERE') !== false
            || stripos($value, 'TOKEN_HERE') !== false;
    }
}

if (!function_exists('bc_admin_flatten_auth_config')) {
    function bc_admin_flatten_auth_config(array $config): array
    {
        $admin = is_array($config['admin'] ?? null) ? $config['admin'] : [];
        return [
            'admin_token' => bc_admin_value(($config['admin_token'] ?? '') ?: ($admin['token'] ?? '')),
            'admin_password' => bc_admin_value(($config['admin_password'] ?? '') ?: ($admin['password'] ?? '')),
            'admin_password_hash' => bc_admin_value(($config['admin_password_hash'] ?? '') ?: ($admin['password_hash'] ?? '')),
            'admin_moderator_token' => bc_admin_value(($config['admin_moderator_token'] ?? '') ?: ($admin['moderator_token'] ?? '')),
            'admin_moderator_password' => bc_admin_value(($config['admin_moderator_password'] ?? '') ?: ($admin['moderator_password'] ?? '')),
            'admin_moderator_password_hash' => bc_admin_value(($config['admin_moderator_password_hash'] ?? '') ?: ($admin['moderator_password_hash'] ?? '')),
        ];
    }
}

if (!function_exists('bc_admin_auth_source_files')) {
    function bc_admin_auth_source_files(string $serverDir): array
    {
        return [
            $serverDir . '/config.php',
            $serverDir . '/config.local.php',
            dirname($serverDir) . '/config.local.php',
            $serverDir . '/admin.local.php',
        ];
    }
}

if (!function_exists('bc_admin_auth_merge')) {
    function bc_admin_auth_merge(array $base, array $next, string $source, array &$sources): array
    {
        $flat = bc_admin_flatten_auth_config($next);
        foreach ($flat as $key => $value) {
            if ($value !== '' && !bc_admin_auth_looks_placeholder($value)) {
                $base[$key] = $value; // last explicit source wins; config.local.php overrides config.php
                $sources[$key] = $source;
            }
        }
        return $base;
    }
}

if (!function_exists('bc_admin_effective_auth_config')) {
    function bc_admin_effective_auth_config(?array $alreadyLoadedConfig = null, ?string $serverDir = null): array
    {
        $serverDir = $serverDir ?: __DIR__;
        $auth = ['admin_token' => '', 'admin_password' => '', 'admin_password_hash' => '', 'admin_moderator_token' => '', 'admin_moderator_password' => '', 'admin_moderator_password_hash' => ''];
        $sources = ['admin_token' => '', 'admin_password' => '', 'admin_password_hash' => '', 'admin_moderator_token' => '', 'admin_moderator_password' => '', 'admin_moderator_password_hash' => ''];

        if (is_array($alreadyLoadedConfig)) {
            $auth = bc_admin_auth_merge($auth, $alreadyLoadedConfig, 'loaded_config', $sources);
        }

        foreach (bc_admin_auth_source_files($serverDir) as $file) {
            if (!is_file($file) || !is_readable($file)) continue;
            try {
                $loaded = require $file;
                if (is_array($loaded)) {
                    $auth = bc_admin_auth_merge($auth, $loaded, basename($file), $sources);
                }
            } catch (Throwable $e) {
                // Keep auth robust. admin-config-check.php exposes file errors separately.
            }
        }

        $envMap = [
            'admin_token' => 'BCBSDC_ADMIN_TOKEN',
            'admin_password' => 'BCBSDC_ADMIN_PASSWORD',
            'admin_password_hash' => 'BCBSDC_ADMIN_PASSWORD_HASH',
            'admin_moderator_token' => 'BCBSDC_MODERATOR_TOKEN',
            'admin_moderator_password' => 'BCBSDC_MODERATOR_PASSWORD',
            'admin_moderator_password_hash' => 'BCBSDC_MODERATOR_PASSWORD_HASH',
        ];
        foreach ($envMap as $key => $envKey) {
            $value = bc_admin_value(getenv($envKey) ?: '');
            if ($value !== '' && !bc_admin_auth_looks_placeholder($value)) {
                $auth[$key] = $value;
                $sources[$key] = 'env:' . $envKey;
            }
        }

        $auth['_sources'] = $sources;
        return $auth;
    }
}

if (!function_exists('bc_admin_auth_configured')) {
    function bc_admin_auth_configured(array $auth): bool
    {
        return bc_admin_value($auth['admin_token'] ?? '') !== ''
            || bc_admin_value($auth['admin_password'] ?? '') !== ''
            || bc_admin_value($auth['admin_password_hash'] ?? '') !== ''
            || bc_admin_value($auth['admin_moderator_token'] ?? '') !== ''
            || bc_admin_value($auth['admin_moderator_password'] ?? '') !== ''
            || bc_admin_value($auth['admin_moderator_password_hash'] ?? '') !== '';
    }
}

if (!function_exists('bc_admin_auth_mask_state')) {
    function bc_admin_auth_mask_state($value): array
    {
        $value = is_string($value) ? $value : '';
        return [
            'set' => $value !== '',
            'length' => $value === '' ? 0 : strlen($value),
            'looks_placeholder' => bc_admin_auth_looks_placeholder($value),
        ];
    }
}

if (!function_exists('bc_admin_public_config_report')) {
    function bc_admin_public_config_report(?string $serverDir = null): array
    {
        $serverDir = $serverDir ?: __DIR__;
        $files = [];
        foreach (bc_admin_auth_source_files($serverDir) as $file) {
            $entry = [
                'path' => $file,
                'exists' => is_file($file),
                'readable' => is_readable($file),
                'returns_array' => false,
                'admin_keys' => null,
            ];
            if ($entry['exists'] && $entry['readable']) {
                try {
                    $loaded = require $file;
                    $entry['returns_array'] = is_array($loaded);
                    if (is_array($loaded)) {
                        $flat = bc_admin_flatten_auth_config($loaded);
                        $entry['admin_keys'] = [
                            'admin_token' => bc_admin_auth_mask_state($flat['admin_token'] ?? ''),
                            'admin_password' => bc_admin_auth_mask_state($flat['admin_password'] ?? ''),
                            'admin_password_hash' => bc_admin_auth_mask_state($flat['admin_password_hash'] ?? ''),
                            'admin_moderator_token' => bc_admin_auth_mask_state($flat['admin_moderator_token'] ?? ''),
                            'admin_moderator_password' => bc_admin_auth_mask_state($flat['admin_moderator_password'] ?? ''),
                            'admin_moderator_password_hash' => bc_admin_auth_mask_state($flat['admin_moderator_password_hash'] ?? ''),
                        ];
                    }
                } catch (Throwable $e) {
                    $entry['error'] = $e->getMessage();
                }
            }
            $files[] = $entry;
        }

        $env = [
            'BCBSDC_ADMIN_TOKEN' => bc_admin_auth_mask_state(getenv('BCBSDC_ADMIN_TOKEN') ?: ''),
            'BCBSDC_ADMIN_PASSWORD' => bc_admin_auth_mask_state(getenv('BCBSDC_ADMIN_PASSWORD') ?: ''),
            'BCBSDC_ADMIN_PASSWORD_HASH' => bc_admin_auth_mask_state(getenv('BCBSDC_ADMIN_PASSWORD_HASH') ?: ''),
            'BCBSDC_MODERATOR_TOKEN' => bc_admin_auth_mask_state(getenv('BCBSDC_MODERATOR_TOKEN') ?: ''),
            'BCBSDC_MODERATOR_PASSWORD' => bc_admin_auth_mask_state(getenv('BCBSDC_MODERATOR_PASSWORD') ?: ''),
            'BCBSDC_MODERATOR_PASSWORD_HASH' => bc_admin_auth_mask_state(getenv('BCBSDC_MODERATOR_PASSWORD_HASH') ?: ''),
        ];
        $auth = bc_admin_effective_auth_config(null, $serverDir);
        $configured = bc_admin_auth_configured($auth);
        $sourceHint = [];
        foreach (($auth['_sources'] ?? []) as $key => $source) {
            if ($source !== '') $sourceHint[] = $source . ':' . $key;
        }
        $dataDir = $serverDir . '/data';
        $storage = [
            'path' => $dataDir,
            'exists' => is_dir($dataDir),
            'readable' => is_readable($dataDir),
            'writable' => is_writable($dataDir),
            'admin_config_path' => $dataDir . '/admin_config.json',
            'admin_config_exists' => is_file($dataDir . '/admin_config.json'),
            'admin_config_writable' => is_file($dataDir . '/admin_config.json') ? is_writable($dataDir . '/admin_config.json') : is_writable($dataDir),
        ];

        return [
            'ok' => true,
            'php_version' => PHP_VERSION,
            'script_dir' => $serverDir,
            'effective' => [
                'configured' => $configured,
                'source_hint' => $sourceHint,
            ],
            'storage' => $storage,
            'files' => $files,
            'env' => $env,
            'next_expected_api_result' => $configured ? 'Unauthorized admin access when called without password' : 'Admin API not configured',
        ];
    }
}

if (!function_exists('bc_is_admin_route')) {
    function bc_is_admin_route(string $path): bool
    {
        return str_starts_with($path, '/api/admin') || str_starts_with($path, '/admin');
    }
}

if (!function_exists('bc_require_admin_auth')) {
    function bc_require_admin_auth(): void
    {
        if (function_exists('bc_rate_limit')) bc_rate_limit('admin_auth');
        $routePath = function_exists('bc_route_path') ? (rtrim(bc_route_path(), '/') ?: '/') : '';
        if (($routePath === '/api/admin/session' || $routePath === '/admin/session') && function_exists('bc_require_admin_captcha')) {
            bc_require_admin_captcha('admin_login');
        }
        $loadedConfig = is_array($GLOBALS['BC_CONFIG'] ?? null) ? $GLOBALS['BC_CONFIG'] : null;
        $adminAuth = bc_admin_effective_auth_config($loadedConfig, __DIR__);
        $token = bc_admin_value($adminAuth['admin_token'] ?? '');
        $password = bc_admin_value($adminAuth['admin_password'] ?? '');
        $passwordHash = bc_admin_value($adminAuth['admin_password_hash'] ?? '');
        $modToken = bc_admin_value($adminAuth['admin_moderator_token'] ?? '');
        $modPassword = bc_admin_value($adminAuth['admin_moderator_password'] ?? '');
        $modPasswordHash = bc_admin_value($adminAuth['admin_moderator_password_hash'] ?? '');
        if ($token === '' && $password === '' && $passwordHash === '' && $modToken === '' && $modPassword === '' && $modPasswordHash === '') {
            if (function_exists('bc_error')) bc_error('Admin API not configured', 503);
            http_response_code(503);
            echo json_encode(['ok' => false, 'error' => 'Admin API not configured']);
            exit;
        }

        $headers = function_exists('getallheaders') ? (getallheaders() ?: []) : [];
        $requestedRole = strtolower(bc_admin_value($_SERVER['HTTP_X_ADMIN_ROLE'] ?? $headers['X-Admin-Role'] ?? $headers['x-admin-role'] ?? ($_GET['adminRole'] ?? '')));
        $providedToken = bc_admin_value($_SERVER['HTTP_X_ADMIN_TOKEN'] ?? $headers['X-Admin-Token'] ?? $headers['x-admin-token'] ?? '');
        $providedPassword = bc_admin_value($_SERVER['HTTP_X_ADMIN_PASSWORD'] ?? $headers['X-Admin-Password'] ?? $headers['x-admin-password'] ?? '');
        $providedModeratorToken = bc_admin_value($_SERVER['HTTP_X_MODERATOR_TOKEN'] ?? $headers['X-Moderator-Token'] ?? $headers['x-moderator-token'] ?? '');
        $providedModeratorPassword = bc_admin_value($_SERVER['HTTP_X_MODERATOR_PASSWORD'] ?? $headers['X-Moderator-Password'] ?? $headers['x-moderator-password'] ?? '');
        if ($requestedRole === 'moderator') {
            if ($providedModeratorToken === '') $providedModeratorToken = $providedToken;
            if ($providedModeratorPassword === '') $providedModeratorPassword = $providedPassword;
        }
        if ($providedToken === '') {
            $authHeader = bc_admin_value($_SERVER['HTTP_AUTHORIZATION'] ?? $headers['Authorization'] ?? $headers['authorization'] ?? '');
            if (stripos($authHeader, 'Bearer ') === 0) $providedToken = trim(substr($authHeader, 7));
        }
        if ($providedModeratorToken === '') {
            $modAuthHeader = bc_admin_value($_SERVER['HTTP_X_MODERATOR_AUTHORIZATION'] ?? $headers['X-Moderator-Authorization'] ?? $headers['x-moderator-authorization'] ?? '');
            if (stripos($modAuthHeader, 'Bearer ') === 0) $providedModeratorToken = trim(substr($modAuthHeader, 7));
        }
        // Synology / CGI fallback: some setups drop custom headers. Allow JSON/body for admin POST diagnostics/actions.
        if ($providedPassword === '' && isset($_GET['adminPassword'])) $providedPassword = bc_admin_value($_GET['adminPassword']);
        if ($providedToken === '' && isset($_GET['adminToken'])) $providedToken = bc_admin_value($_GET['adminToken']);
        if ($providedModeratorPassword === '' && isset($_GET['moderatorPassword'])) $providedModeratorPassword = bc_admin_value($_GET['moderatorPassword']);
        if ($providedModeratorToken === '' && isset($_GET['moderatorToken'])) $providedModeratorToken = bc_admin_value($_GET['moderatorToken']);
        if ($requestedRole === 'moderator') {
            if ($providedModeratorPassword === '') $providedModeratorPassword = $providedPassword;
            if ($providedModeratorToken === '') $providedModeratorToken = $providedToken;
        }

        $ok = false;
        $role = '';
        if ($requestedRole !== 'moderator') {
            if ($token !== '' && $providedToken !== '' && hash_equals($token, $providedToken)) { $ok = true; $role = 'admin'; }
            if (!$ok && $password !== '' && $providedPassword !== '' && hash_equals($password, $providedPassword)) { $ok = true; $role = 'admin'; }
            if (!$ok && $passwordHash !== '' && $providedPassword !== '' && password_verify($providedPassword, $passwordHash)) { $ok = true; $role = 'admin'; }
        }
        if (!$ok && $modToken !== '' && $providedModeratorToken !== '' && hash_equals($modToken, $providedModeratorToken)) { $ok = true; $role = 'moderator'; }
        if (!$ok && $modPassword !== '' && $providedModeratorPassword !== '' && hash_equals($modPassword, $providedModeratorPassword)) { $ok = true; $role = 'moderator'; }
        if (!$ok && $modPasswordHash !== '' && $providedModeratorPassword !== '' && password_verify($providedModeratorPassword, $modPasswordHash)) { $ok = true; $role = 'moderator'; }
        // Backward compatibility: a moderator password/token may still be sent in Admin fields.
        if (!$ok && $modToken !== '' && $providedToken !== '' && hash_equals($modToken, $providedToken)) { $ok = true; $role = 'moderator'; }
        if (!$ok && $modPassword !== '' && $providedPassword !== '' && hash_equals($modPassword, $providedPassword)) { $ok = true; $role = 'moderator'; }
        if (!$ok && $modPasswordHash !== '' && $providedPassword !== '' && password_verify($providedPassword, $modPasswordHash)) { $ok = true; $role = 'moderator'; }
        if (!$ok) {
            if (function_exists('bc_log_security')) bc_log_security('admin_auth_failed', ['path' => function_exists('bc_route_path') ? bc_route_path() : '']);
            if (function_exists('bc_error')) bc_error('Unauthorized admin access', 401);
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'Unauthorized admin access']);
            exit;
        }
        $GLOBALS['BC_ADMIN_ROLE'] = $role ?: 'admin';
    }
}

if (!function_exists('bc_admin_current_role')) {
    function bc_admin_current_role(): string { return (string)($GLOBALS['BC_ADMIN_ROLE'] ?? 'admin'); }
}

if (!function_exists('bc_require_admin_role')) {
    function bc_require_admin_role(string $minimum = 'admin'): void
    {
        $role = bc_admin_current_role();
        if ($minimum === 'moderator') return;
        if ($role !== 'admin') {
            if (function_exists('bc_error')) bc_error('Admin role required', 403);
            http_response_code(403); echo json_encode(['ok'=>false,'error'=>'Admin role required']); exit;
        }
    }
}


if (!function_exists('bc_admin_permissions')) {
    function bc_admin_permissions(?string $role = null): array
    {
        $role = $role ?: bc_admin_current_role();
        $isAdmin = $role === 'admin';
        return [
            'role' => $role,
            'canViewDashboard' => true,
            'canViewPlayers' => true,
            'canViewLogs' => true,
            'canViewAssets' => true,
            'canSendSystemMessages' => true,
            'canModerateSocial' => true,
            'canEditConfig' => $isAdmin,
            'canEditItems' => $isAdmin,
            'canEditBadges' => $isAdmin,
            'canEditGameEditor' => $isAdmin,
            'canCreateBackups' => $isAdmin,
            'canRestoreBackups' => $isAdmin,
            'canDeleteAccounts' => $isAdmin,
            'canDeletePlayers' => $isAdmin,
        ];
    }
}
