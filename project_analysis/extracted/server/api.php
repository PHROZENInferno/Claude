<?php
/**
 * api.php
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control / PHP API Router
 * -----------------------------------------------------------------------------
 *
 * Zweck:
 * - Zentrale HTTP-Schnittstelle für das Canvas-Spiel.
 * - Startet Anti-Cheat-Runs.
 * - Nimmt Highscores entgegen.
 * - Liefert Highscore-Listen.
 * - Liefert aktive Events.
 *
 * Unterstützte URLs:
 * - /server/api.php/api/health
 * - /server/api.php/api/runs/start
 * - /server/api.php/api/highscores/top?mode=arcade&limit=20
 * - /server/api.php/api/highscores/submit
 * - /server/api.php/api/events/active
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

$path = rtrim(bc_route_path(), '/') ?: '/';
$config = $GLOBALS['BC_CONFIG'];



require_once __DIR__ . '/admin_auth.php';
require_once __DIR__ . '/project_stats.php';

function bc_public_config_from_admin_items(array $items): array
{
    $byKey = [];
    foreach ($items as $item) {
        if (!is_array($item)) continue;
        $key = (string)($item['key'] ?? '');
        if ($key === '') continue;
        $value = is_array($item['value'] ?? null) ? $item['value'] : [];
        $byKey[$key] = $value;
    }

    $featureDefaults = [
        'mainMenu' => true,
        'arcade' => true,
        'classic' => true,
        'timeAttack' => true,
        'survival' => true,
        'budStorm' => true,
        'dailyChallenge' => true,
        'dailySpin' => true,
        'dailyQuests' => true,
        'dailyDropControl' => true,
        'dailyBudSorter' => true,
        'dailyTerpMatch' => true,
        'dailyPestTrapper' => true,
        'profile' => true,
        'leaderboard' => true,
        'shop' => true,
        'settings' => true,
        'campaign' => false,
        'socialMessaging' => true,
        'friends' => true,
        'adminEditor' => true,
        'debugMenu' => false,
    ];
    $rawFlags = is_array($byKey['featureFlags'] ?? null) ? $byKey['featureFlags'] : [];
    $featureFlags = $featureDefaults;
    foreach ($featureDefaults as $key => $fallback) {
        if (array_key_exists($key, $rawFlags)) {
            $featureFlags[$key] = filter_var($rawFlags[$key], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? (bool)$fallback;
        }
    }

    $dailyDefaults = [
        'disableBudSorterButton' => false,
        'disableTerpMatchButton' => false,
        'disablePestTrapperButton' => false,
        'disableDailyDropControlButton' => false,
    ];
    $rawDaily = is_array($byKey['dailyUi'] ?? null) ? $byKey['dailyUi'] : (is_array($byKey['DAILY_UI'] ?? null) ? $byKey['DAILY_UI'] : []);
    $dailyUi = $dailyDefaults;
    foreach ($dailyDefaults as $key => $fallback) {
        if (array_key_exists($key, $rawDaily)) {
            $dailyUi[$key] = filter_var($rawDaily[$key], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? (bool)$fallback;
        }
    }
    // Feature flags intentionally override legacy disable switches for Daily games.
    if (isset($featureFlags['dailyBudSorter'])) $dailyUi['disableBudSorterButton'] = !$featureFlags['dailyBudSorter'];
    if (isset($featureFlags['dailyTerpMatch'])) $dailyUi['disableTerpMatchButton'] = !$featureFlags['dailyTerpMatch'];
    if (isset($featureFlags['dailyPestTrapper'])) $dailyUi['disablePestTrapperButton'] = !$featureFlags['dailyPestTrapper'];
    if (isset($featureFlags['dailyDropControl'])) $dailyUi['disableDailyDropControlButton'] = !$featureFlags['dailyDropControl'];

    return [
        'featureFlags' => $featureFlags,
        'dailyUi' => $dailyUi,
        'version' => $GLOBALS['BC_CONFIG']['api_version'] ?? '',
    ];
}

function bc_public_config_response_from_admin_config(array $adminConfig): array
{
    $items = is_array($adminConfig['items'] ?? null) ? $adminConfig['items'] : [];
    return [
        'ok' => true,
        'config' => bc_public_config_from_admin_items($items),
        'source' => 'admin_config_public_whitelist',
        'time' => date('c'),
    ];
}

if ($path === '/api/captcha/new' || $path === '/captcha/new') {
    bc_rate_limit('captcha');
    bc_require_method('GET');
    bc_response(bc_captcha_new(['purpose' => $_GET['purpose'] ?? 'auth']));
}
if ($path === '/api/captcha/render' || $path === '/captcha/render') {
    bc_rate_limit('captcha');
    bc_require_method('GET');
    bc_captcha_render((string)($_GET['id'] ?? ''));
}
if ($path === '/api/captcha/verify' || $path === '/captcha/verify') {
    bc_rate_limit('captcha');
    bc_require_method('POST');
    bc_response(bc_captcha_verify_payload(bc_json_input(), true));
}

// Admin routes must have their SQL helper module available even when an older
// sql_runtime.php is still cached or was not overwritten by the hoster.
// This keeps admin-config-check.php and api.php on the same auth/config path
// and prevents undefined bc_sql_admin_* calls.
if (bc_is_admin_route($path)) {
    bc_require_admin_auth();
    $adminSqlRuntime = __DIR__ . '/sql_runtime/admin.php';
    if (is_file($adminSqlRuntime)) {
        require_once $adminSqlRuntime;
    }
    $adminAssetRuntime = __DIR__ . '/admin_assets.php';
    if (is_file($adminAssetRuntime)) {
        require_once $adminAssetRuntime;
    }
}


if ($path === '/api/project/stats' || $path === '/project/stats' || $path === '/api/info/project-stats' || $path === '/info/project-stats') {
    bc_rate_limit('info');
    bc_require_method('GET');
    bc_project_stats_send_no_store_headers();
    bc_response(bc_project_stats_snapshot());
}

if ($path === '/api/admin/project-stats' || $path === '/admin/project-stats') {
    bc_rate_limit('info');
    bc_require_method('GET');
    bc_project_stats_send_no_store_headers();
    bc_response(bc_project_stats_snapshot());
}

if ($path === '/api/admin/session' || $path === '/admin/session') {
    bc_rate_limit('info');
    bc_require_method('GET');
    bc_response([
        'ok' => true,
        'role' => function_exists('bc_admin_current_role') ? bc_admin_current_role() : 'admin',
        'permissions' => function_exists('bc_admin_permissions') ? bc_admin_permissions() : ['role' => 'admin'],
        'version' => $config['api_version'] ?? '',
    ]);
}


if (bc_sql_enabled()) {
    try {
        if ($path === '/api/config/public' || $path === '/api/public/config' || $path === '/config/public') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $adminSqlRuntime = __DIR__ . '/sql_runtime/admin.php';
            if (is_file($adminSqlRuntime)) require_once $adminSqlRuntime;
            $cfg = function_exists('bc_sql_admin_config_get') ? bc_sql_admin_config_get() : ['items' => []];
            bc_response(bc_public_config_response_from_admin_config($cfg));
        }

        if ($path === '/api/health' || $path === '/health') {
            bc_rate_limit('health');
            bc_require_method('GET');
            $sqlOk = true;
            $sqlError = '';
            try {
                bc_sql_db()->query('SELECT 1');
            } catch (Throwable $e) {
                $sqlOk = false;
                $sqlError = $config['production'] ? 'sql_unavailable' : $e->getMessage();
            }
            $schemaVersion = '';
            $schemaOk = false;
            if ($sqlOk) {
                try {
                    $schemaVersion = (string)(bc_sql_db()->query("SELECT app_version FROM schema_migrations WHERE migration_key = '016_backend_sql_integrity_1395' LIMIT 1")->fetchColumn() ?: '');
                    $schemaOk = $schemaVersion !== '';
                } catch (Throwable $e) {
                    $schemaVersion = '';
                    $schemaOk = false;
                }
            }
            bc_response([
                'ok' => $sqlOk,
                'app' => $config['app_name'],
                'version' => $config['api_version'],
                'time' => date('c'),
                'nowMs' => bc_now_ms(),
                'local' => bc_is_local_request(),
                'debugAllowed' => bc_session_debug_allowed(),
                'storage' => 'sql',
                'sql' => $sqlOk ? 'connected' : 'error',
                'schemaVersion' => $schemaVersion,
                'schema1395' => $schemaOk,
                'error' => $sqlError,
            ], $sqlOk ? 200 : 500);
        }

        if ($path === '/api/sessions/start' || $path === '/sessions/start') {
            bc_rate_limit('session_start');
            bc_require_method('POST');
            bc_response(bc_sql_create_server_session(bc_json_input()));
        }

        if ($path === '/api/sessions/refresh' || $path === '/sessions/refresh') {
            bc_rate_limit('session_refresh');
            bc_require_method('POST');
            $payload = bc_json_input();
            $result = bc_sql_refresh_server_session(bc_get_session_token($payload));
            if (!$result['ok']) bc_error('Invalid session', 401, ['reason' => $result['error'] ?? 'unknown']);
            bc_response($result);
        }

        if ($path === '/api/sessions/verify' || $path === '/sessions/verify') {
            bc_rate_limit('session_verify');
            bc_require_method('POST');
            $payload = bc_json_input();
            $result = bc_sql_verify_server_session(bc_get_session_token($payload));
            if (!$result['ok']) bc_error('Invalid session', 401, ['reason' => $result['error'] ?? 'unknown']);
            bc_response(bc_public_session($result['session']));
        }

        if ($path === '/api/info' || $path === '/api/info/stats' || $path === '/info') {
            bc_rate_limit('info');
            bc_require_method('GET');
            bc_response(bc_sql_info_report());
        }

        if ($path === '/api/profiles/public' || $path === '/profiles/public') {
            bc_rate_limit('profile_sync');
            bc_require_method('GET');
            bc_response(bc_sql_public_player_profile_lookup(bc_clean_string($_GET['playerId'] ?? '', 96)));
        }

        if ($path === '/api/profiles/search' || $path === '/profiles/search') {
            bc_rate_limit('social');
            bc_require_method('GET');
            bc_response(bc_sql_social_player_search(bc_get_session_token(), bc_clean_string($_GET['q'] ?? $_GET['query'] ?? '', 40), bc_int($_GET['limit'] ?? 12, 1, 25, 12)));
        }

        if ($path === '/api/profiles/sync' || $path === '/profiles/sync' || $path === '/api/player/save' || $path === '/api/player/get') {
            bc_rate_limit('profile_sync');
            bc_require_method('POST');
            $payload = bc_json_input();
            $profile = bc_sql_sync_player_profile(
                bc_clean_string($payload['playerId'] ?? '', 96),
                bc_clean_player_name($payload['playerName'] ?? $payload['name'] ?? 'Grower'),
                bc_clean_string($payload['playerTag'] ?? '0000', 8) ?: '0000',
                $payload
            );
            bc_response(['ok' => true, 'profile' => $profile]);
        }

        if ($path === '/api/rewards/daily/apply' || $path === '/rewards/daily/apply') {
            bc_rate_limit('events');
            bc_require_method('POST');
            $payload = bc_json_input();
            bc_response(bc_sql_apply_daily_reward(
                bc_clean_string($payload['playerId'] ?? '', 96),
                is_array($payload['reward'] ?? null) ? $payload['reward'] : [],
                bc_clean_string($payload['rewardKey'] ?? '', 160),
                bc_clean_string($payload['source'] ?? 'daily', 48),
                bc_clean_string($payload['day'] ?? '', 16)
            ));
        }

        if ($path === '/api/runs/start' || $path === '/runs/start') {
            bc_rate_limit('start');
            bc_require_method('POST');
            $runPayload = bc_json_input();
            if (function_exists('bc_normalize_score_mode_in_payload')) {
                $runPayload = bc_normalize_score_mode_in_payload($runPayload);
            }
            bc_response(bc_sql_create_run($runPayload));
        }

        if ($path === '/api/runs/ping' || $path === '/runs/ping') {
            bc_rate_limit('start');
            bc_require_method('POST');
            bc_response(bc_sql_run_ping(bc_json_input()));
        }

        if ($path === '/api/runs/abort' || $path === '/runs/abort') {
            bc_rate_limit('submit');
            bc_require_method('POST');
            bc_response(bc_sql_abort_run(bc_json_input()));
        }

        if ($path === '/api/runs/end' || $path === '/runs/end' || $path === '/api/highscores/submit' || $path === '/highscores/submit') {
            bc_rate_limit('submit');
            bc_require_method('POST');
            bc_response(bc_sql_submit_highscore(bc_json_input()));
        }

        if ($path === '/api/highscores/top' || $path === '/highscores/top') {
            bc_rate_limit('top');
            bc_require_method('GET');
            $mode = function_exists('bc_canonical_score_mode') ? bc_canonical_score_mode((string)($_GET['mode'] ?? 'arcade')) : bc_clean_string($_GET['mode'] ?? 'arcade', 32);
            $limit = bc_int($_GET['limit'] ?? $config['highscores']['default_limit'], 1, (int)$config['highscores']['max_limit'], (int)$config['highscores']['default_limit']);
            $period = function_exists('bc_score_period') ? bc_score_period((string)($_GET['period'] ?? 'all')) : 'all';
            bc_response(bc_sql_highscore_top($mode, $limit, $period));
        }

        if ($path === '/api/accounts/bind/start' || $path === '/accounts/bind/start') {
            bc_rate_limit('account');
            bc_require_method('POST');
            bc_response(bc_sql_account_bind_start(bc_json_input()));
        }

        if ($path === '/api/accounts/bind/verify' || $path === '/accounts/bind/verify') {
            bc_rate_limit('account');
            bc_require_method('POST');
            bc_response(bc_sql_account_bind_verify(bc_json_input()));
        }

        if ($path === '/api/accounts/login' || $path === '/accounts/login') {
            bc_rate_limit('account');
            bc_require_method('POST');
            bc_response(bc_sql_account_login(bc_json_input()));
        }

        if ($path === '/api/accounts/logout' || $path === '/accounts/logout') {
            bc_rate_limit('account');
            bc_require_method('POST');
            bc_response(bc_sql_account_logout(bc_json_input()));
        }

        if ($path === '/api/messages/inbox' || $path === '/messages/inbox') {
            bc_rate_limit('social');
            bc_require_method('GET');
            bc_response(bc_sql_social_messages_list('inbox', bc_get_session_token(), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
        }

        if ($path === '/api/messages/outbox' || $path === '/messages/outbox') {
            bc_rate_limit('social');
            bc_require_method('GET');
            bc_response(bc_sql_social_messages_list('outbox', bc_get_session_token(), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
        }

        if ($path === '/api/messages/thread' || $path === '/messages/thread') {
            bc_rate_limit('social');
            bc_require_method('GET');
            bc_response(bc_sql_social_thread(bc_get_session_token(), bc_clean_string($_GET['playerId'] ?? '', 96), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
        }

        if ($path === '/api/messages/send' || $path === '/messages/send') {
            bc_rate_limit('message_send');
            bc_require_method('POST');
            $payload = bc_json_input();
            bc_response(bc_sql_social_send_message(bc_get_session_token($payload), $payload));
        }

        if ($path === '/api/messages/read' || $path === '/messages/read') {
            bc_rate_limit('social');
            bc_require_method('POST');
            $payload = bc_json_input();
            bc_response(bc_sql_social_mark_read(bc_get_session_token($payload), $payload));
        }

        if ($path === '/api/friends/list' || $path === '/friends/list') {
            bc_rate_limit('social');
            bc_require_method('GET');
            bc_response(bc_sql_social_friends_list(bc_get_session_token()));
        }

        if ($path === '/api/friends/request' || $path === '/friends/request') {
            bc_rate_limit('social');
            bc_require_method('POST');
            $payload = bc_json_input();
            bc_response(bc_sql_social_friend_request(bc_get_session_token($payload), $payload));
        }

        if ($path === '/api/friends/respond' || $path === '/friends/respond') {
            bc_rate_limit('social');
            bc_require_method('POST');
            $payload = bc_json_input();
            bc_response(bc_sql_social_friend_respond(bc_get_session_token($payload), $payload));
        }

        if ($path === '/api/events/active' || $path === '/events/active') {
            bc_rate_limit('events');
            bc_require_method('GET');
            bc_response(bc_sql_active_events());
        }

        if ($path === '/api/events/log' || $path === '/events/log' || $path === '/api/log/event') {
            bc_rate_limit('events');
            bc_require_method('POST');
            bc_response(bc_sql_handle_event_log(bc_json_input()));
        }



        if ($path === '/api/admin/dashboard' || $path === '/admin/dashboard') {
            bc_rate_limit('info');
            bc_require_method('GET');
            bc_response(bc_sql_admin_dashboard());
        }

        if ($path === '/api/admin/assets' || $path === '/admin/assets') {
            bc_rate_limit('info');
            bc_require_method('GET');
            bc_response(function_exists('bc_admin_assets_list') ? bc_admin_assets_list() : ['ok'=>true,'items'=>[],'directories'=>[]]);
        }

        if ($path === '/api/admin/config' || $path === '/admin/config') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') bc_response(bc_sql_admin_config_get());
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_config_save(bc_json_input()));
        }

        if ($path === '/api/admin/items' || $path === '/admin/items') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') {
                $limit = bc_int($_GET['limit'] ?? 500, 1, 1000, 500);
                bc_response(bc_sql_admin_items_list($limit));
            }
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_item_upsert(bc_json_input()));
        }

        if ($path === '/api/admin/item/delete' || $path === '/admin/item/delete') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_item_delete((string)($payload['itemKey'] ?? '')));
        }

        if ($path === '/api/admin/badges/update' || $path === '/admin/badges/update') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_badge_update(bc_json_input()));
        }



        if ($path === '/api/admin/system-messages' || $path === '/admin/system-messages') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 80, 1, 200, 80);
            bc_response(function_exists('bc_sql_admin_system_messages_list') ? bc_sql_admin_system_messages_list($limit) : ['ok'=>true,'items'=>[]]);
        }

        if ($path === '/api/admin/system-messages/send' || $path === '/admin/system-messages/send') {
            bc_rate_limit('admin_config');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('moderator');
            bc_require_method('POST');
            bc_response(bc_sql_admin_system_message_send(bc_json_input()));
        }

        if ($path === '/api/admin/backups' || $path === '/admin/backups') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') {
                $limit = bc_int($_GET['limit'] ?? 100, 1, 200, 100);
                bc_response(bc_sql_admin_backups_list($limit));
            }
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_backup_create(bc_json_input()));
        }

        if ($path === '/api/admin/backup/restore' || $path === '/admin/backup/restore') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_backup_restore((string)($payload['backupId'] ?? '')));
        }

        if ($path === '/api/admin/players' || $path === '/admin/players') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
            bc_response(bc_sql_admin_players_list($limit));
        }

        if ($path === '/api/admin/player/detail' || $path === '/admin/player/detail') {
            bc_rate_limit('info');
            bc_require_method('GET');
            bc_response(bc_sql_admin_player_detail((string)($_GET['playerId'] ?? '')));
        }

        if ($path === '/api/admin/player/create' || $path === '/admin/player/create') {
            bc_rate_limit('account');
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_player_create(bc_json_input()));
        }

        if ($path === '/api/admin/account/update' || $path === '/admin/account/update') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_account_update((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), is_array($payload['changes'] ?? null) ? $payload['changes'] : []));
        }

        if ($path === '/api/admin/account/reset-password' || $path === '/admin/account/reset-password') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_account_reset_password((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), (string)($payload['password'] ?? '')));
        }

        if ($path === '/api/admin/account/ban' || $path === '/admin/account/ban') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_account_ban((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), !empty($payload['blocked'])));
        }

        if ($path === '/api/admin/logs/security' || $path === '/admin/logs/security') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
            bc_response(bc_sql_admin_security_logs($limit));
        }


        if ($path === '/api/admin/player/update' || $path === '/admin/player/update') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_player_update((string)($payload['playerId'] ?? ''), is_array($payload['changes'] ?? null) ? $payload['changes'] : []));
        }

        if ($path === '/api/admin/player/delete' || $path === '/admin/player/delete') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_player_delete((string)($payload['playerId'] ?? '')));
        }


        if ($path === '/api/admin/accounts' || $path === '/admin/accounts') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
            bc_response(bc_sql_admin_accounts_list($limit));
        }

        if ($path === '/api/admin/account/delete' || $path === '/admin/account/delete') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_sql_admin_account_delete((string)($payload['identifier'] ?? '')));
        }

        if ($path === '/api/badges/list' || $path === '/badges/list') {
            bc_rate_limit('events');
            bc_require_method('GET');
            bc_response(bc_sql_badges_list());
        }
    } catch (Throwable $e) {
        bc_log_security('sql_runtime_exception', ['message' => $e->getMessage(), 'path' => $path]);

        // Lokale/XAMPP- und Staging-Sicherheit:
        // Wenn SQL falsch konfiguriert oder temporär nicht erreichbar ist, dürfen
        // Kern-Endpunkte nicht mit 500 abbrechen. Sie fallen auf den vorhandenen
        // JSON-Storage zurück. Dadurch bleiben Profile, Runs, Scores und Events
        // während Entwicklung/Resize-Tests funktionsfähig.
        $jsonFallbackPaths = [
            '/api/sessions/start', '/sessions/start',
            '/api/sessions/refresh', '/sessions/refresh',
            '/api/sessions/verify', '/sessions/verify',
            '/api/info', '/api/info/stats', '/info',
            '/api/profiles/sync', '/profiles/sync', '/api/profiles/public', '/profiles/public', '/api/profiles/search', '/profiles/search', '/api/player/save', '/api/player/get',
            '/api/rewards/daily/apply', '/rewards/daily/apply',
            '/api/runs/start', '/runs/start',
            '/api/runs/end', '/runs/end', '/api/highscores/submit', '/highscores/submit',
            '/api/highscores/top', '/highscores/top',
            '/api/events/active', '/events/active',
            '/api/accounts/bind/start', '/accounts/bind/start',
            '/api/accounts/bind/verify', '/accounts/bind/verify',
            '/api/accounts/login', '/accounts/login',
            '/api/accounts/logout', '/accounts/logout',
            '/api/messages/inbox', '/messages/inbox',
            '/api/messages/outbox', '/messages/outbox',
            '/api/messages/thread', '/messages/thread',
            '/api/friends/list', '/friends/list',
            '/api/profiles/search', '/profiles/search'
        ];

        $safeSocialFallbackPaths = [
            '/api/messages/inbox', '/messages/inbox',
            '/api/messages/outbox', '/messages/outbox',
            '/api/messages/thread', '/messages/thread',
            '/api/friends/list', '/friends/list',
            '/api/profiles/search', '/profiles/search'
        ];

        // Social GET endpoints are optional/profile-polling features. Even in
        // production they must degrade to an empty, explicit fallback payload
        // instead of producing HTTP 500 console noise when the social SQL schema
        // is missing, partially uploaded or temporarily unavailable.
        if (in_array($path, $safeSocialFallbackPaths, true)) {
            bc_log_security('sql_runtime_social_fallback_json', ['path' => $path, 'message' => $e->getMessage()]);
            if ($path === '/api/profiles/search' || $path === '/profiles/search') {
                bc_response(bc_public_player_profile_search(bc_clean_string($_GET['q'] ?? $_GET['query'] ?? '', 40), bc_int($_GET['limit'] ?? 12, 1, 25, 12)));
            }
            if ($path === '/api/friends/list' || $path === '/friends/list') {
                bc_response(bc_social_fallback_friends_list(bc_get_session_token()));
            }
            if ($path === '/api/messages/thread' || $path === '/messages/thread') {
                bc_response(bc_social_fallback_thread(bc_get_session_token(), bc_clean_string($_GET['playerId'] ?? '', 96), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
            }
            bc_response(bc_social_fallback_messages_list(($path === '/api/messages/outbox' || $path === '/messages/outbox') ? 'outbox' : 'inbox', bc_get_session_token(), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
        }

        if (($path === '/api/highscores/top' || $path === '/highscores/top') && in_array($path, $jsonFallbackPaths, true)) {
            // r22: Hall of Flame is a public read endpoint. If SQL is temporarily
            // unavailable, continue into the JSON top-list handler below instead
            // of blanking the whole Hall with a 500 response. Submit/write paths
            // remain account-bound and token protected above.
            bc_log_security('sql_runtime_top_fallback_json', ['path' => $path]);
        } elseif (empty($config['production']) && in_array($path, $jsonFallbackPaths, true)) {
            bc_log_security('sql_runtime_fallback_json', ['path' => $path]);
        } else {
            bc_error('SQL runtime error', 500, ['detail' => $config['production'] ? null : $e->getMessage()]);
        }
    }
}
try {


        if ($path === '/api/config/public' || $path === '/api/public/config' || $path === '/config/public') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $cfg = function_exists('bc_admin_config_get') ? bc_admin_config_get() : ['items' => []];
            bc_response(bc_public_config_response_from_admin_config($cfg));
        }

        if ($path === '/api/admin/dashboard' || $path === '/admin/dashboard') {
            bc_rate_limit('info');
            bc_require_method('GET');
            bc_response(bc_admin_dashboard());
        }

        if ($path === '/api/admin/assets' || $path === '/admin/assets') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $adminAssetRuntime = __DIR__ . '/admin_assets.php';
            if (is_file($adminAssetRuntime)) require_once $adminAssetRuntime;
            bc_response(function_exists('bc_admin_assets_list') ? bc_admin_assets_list() : ['ok'=>true,'items'=>[],'directories'=>[]]);
        }

        if ($path === '/api/admin/config' || $path === '/admin/config') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') bc_response(bc_admin_config_get());
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_config_save(bc_json_input()));
        }

        if ($path === '/api/admin/items' || $path === '/admin/items') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') {
                $limit = bc_int($_GET['limit'] ?? 500, 1, 1000, 500);
                bc_response(bc_admin_items_list($limit));
            }
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_item_upsert(bc_json_input()));
        }

        if ($path === '/api/admin/item/delete' || $path === '/admin/item/delete') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_item_delete((string)($payload['itemKey'] ?? '')));
        }

        if ($path === '/api/admin/badges/update' || $path === '/admin/badges/update') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_badge_update(bc_json_input()));
        }



        if ($path === '/api/admin/system-messages' || $path === '/admin/system-messages') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 80, 1, 200, 80);
            bc_response(function_exists('bc_sql_admin_system_messages_list') ? bc_sql_admin_system_messages_list($limit) : ['ok'=>true,'items'=>[]]);
        }

        if ($path === '/api/admin/system-messages/send' || $path === '/admin/system-messages/send') {
            bc_rate_limit('admin_config');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('moderator');
            bc_require_method('POST');
            bc_response(bc_sql_admin_system_message_send(bc_json_input()));
        }

        if ($path === '/api/admin/backups' || $path === '/admin/backups') {
            bc_rate_limit('admin_config');
            if (bc_method() === 'GET') {
                $limit = bc_int($_GET['limit'] ?? 100, 1, 200, 100);
                bc_response(bc_admin_backups_list($limit));
            }
            bc_require_method('POST');
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_backup_create(bc_json_input()));
        }

        if ($path === '/api/admin/backup/restore' || $path === '/admin/backup/restore') {
            bc_rate_limit('admin_config');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_backup_restore((string)($payload['backupId'] ?? '')));
        }

    if ($path === '/api/admin/players' || $path === '/admin/players') {
        bc_rate_limit('info');
        bc_require_method('GET');
        $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
        bc_response(bc_admin_players_list($limit));
    }

    if ($path === '/api/admin/player/detail' || $path === '/admin/player/detail') {
        bc_rate_limit('info');
        bc_require_method('GET');
        bc_response(bc_admin_player_detail((string)($_GET['playerId'] ?? '')));
    }

    if ($path === '/api/admin/player/create' || $path === '/admin/player/create') {
        bc_rate_limit('account');
        bc_require_method('POST');
        if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
        bc_response(bc_admin_player_create(bc_json_input()));
    }

    if ($path === '/api/admin/account/update' || $path === '/admin/account/update') {
        bc_rate_limit('account');
        bc_require_method('POST');
        $payload = bc_json_input();
        if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
        bc_response(bc_admin_account_update((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), is_array($payload['changes'] ?? null) ? $payload['changes'] : []));
    }

    if ($path === '/api/admin/account/reset-password' || $path === '/admin/account/reset-password') {
        bc_rate_limit('account');
        bc_require_method('POST');
        $payload = bc_json_input();
        if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
        bc_response(bc_admin_account_reset_password((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), (string)($payload['password'] ?? '')));
    }

    if ($path === '/api/admin/account/ban' || $path === '/admin/account/ban') {
        bc_rate_limit('account');
        bc_require_method('POST');
        $payload = bc_json_input();
        if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
        bc_response(bc_admin_account_ban((string)($payload['identifier'] ?? $payload['accountId'] ?? ''), !empty($payload['blocked'])));
    }

    if ($path === '/api/admin/logs/security' || $path === '/admin/logs/security') {
        bc_rate_limit('info');
        bc_require_method('GET');
        $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
        bc_response(bc_admin_security_logs($limit));
    }


        if ($path === '/api/admin/player/update' || $path === '/admin/player/update') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_player_update((string)($payload['playerId'] ?? ''), is_array($payload['changes'] ?? null) ? $payload['changes'] : []));
        }

        if ($path === '/api/admin/player/delete' || $path === '/admin/player/delete') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_player_delete((string)($payload['playerId'] ?? '')));
        }


        if ($path === '/api/admin/accounts' || $path === '/admin/accounts') {
            bc_rate_limit('info');
            bc_require_method('GET');
            $limit = bc_int($_GET['limit'] ?? 200, 1, 500, 200);
            bc_response(bc_admin_accounts_list($limit));
        }

        if ($path === '/api/admin/account/delete' || $path === '/admin/account/delete') {
            bc_rate_limit('account');
            bc_require_method('POST');
            $payload = bc_json_input();
            if (function_exists('bc_require_admin_role')) bc_require_admin_role('admin');
            bc_response(bc_admin_account_delete((string)($payload['identifier'] ?? '')));
        }

    /**
     * -------------------------------------------------------------------------
     * HEALTH CHECK
     * -------------------------------------------------------------------------
     * Testet, ob API, Storage und lokale Debug-Erkennung funktionieren.
     */
    if ($path === '/api/health' || $path === '/health') {
        bc_rate_limit('health');
        bc_require_method('GET');

        bc_response([
            'ok' => true,
            'app' => $config['app_name'],
            'version' => $config['api_version'],
            'time' => date('c'),
            'nowMs' => bc_now_ms(),
            'local' => bc_is_local_request(),
            'debugAllowed' => bc_session_debug_allowed(),
            'storage' => is_writable($config['storage_dir']) ? 'writable' : 'not_writable',
        ]);
    }


    /**
     * -------------------------------------------------------------------------
     * SESSION START
     * -------------------------------------------------------------------------
     * Erzeugt eine serverseitige Guest-Session mit JWT und bcg_* Player-ID.
     */
    if ($path === '/api/sessions/start' || $path === '/sessions/start') {
        bc_rate_limit('session_start');
        bc_require_method('POST');

        $payload = bc_json_input();
        bc_response(bc_create_server_session($payload));
    }

    /**
     * -------------------------------------------------------------------------
     * SESSION REFRESH
     * -------------------------------------------------------------------------
     * Prüft bestehende Session und rotiert jti + JWT.
     */
    if ($path === '/api/sessions/refresh' || $path === '/sessions/refresh') {
        bc_rate_limit('session_refresh');
        bc_require_method('POST');

        $payload = bc_json_input();
        $result = bc_refresh_server_session(bc_get_session_token($payload));

        if (!$result['ok']) {
            bc_log_security('session_refresh_rejected', ['reason' => $result['error'] ?? 'unknown']);
            bc_error('Invalid session', 401, ['reason' => $result['error'] ?? 'unknown']);
        }

        bc_response($result);
    }

    /**
     * -------------------------------------------------------------------------
     * SESSION VERIFY
     * -------------------------------------------------------------------------
     * Prüft Bearer-Token oder Body-token ohne Rotation.
     */
    if ($path === '/api/sessions/verify' || $path === '/sessions/verify') {
        bc_rate_limit('session_verify');
        bc_require_method('POST');

        $payload = bc_json_input();
        $result = bc_verify_server_session(bc_get_session_token($payload));

        bc_info_record($result['ok'] ? 'session_verify_ok' : 'session_verify_fail', [
            'reason' => $result['error'] ?? '',
        ]);

        if (!$result['ok']) {
            bc_log_security('session_verify_rejected', ['reason' => $result['error'] ?? 'unknown']);
            bc_error('Invalid session', 401, ['reason' => $result['error'] ?? 'unknown']);
        }

        bc_response(bc_public_session($result['session']));
    }

    /**
     * -------------------------------------------------------------------------
     * INFO / STATS
     * -------------------------------------------------------------------------
     * Allgemeines Infofile: Zugriffszahlen, Sessions, Runs, Scores, Recent Events.
     */
    if ($path === '/api/info' || $path === '/api/info/stats' || $path === '/info') {
        bc_rate_limit('info');
        bc_require_method('GET');

        bc_response(bc_info_report());
    }

    /**
     * -------------------------------------------------------------------------
     * ACCOUNT BIND / LOGIN
     * -------------------------------------------------------------------------
     */
    if ($path === '/api/accounts/bind/start' || $path === '/accounts/bind/start') {
        bc_rate_limit('account');
        bc_require_method('POST');
        bc_response(bc_account_bind_start(bc_json_input()));
    }

    if ($path === '/api/accounts/bind/verify' || $path === '/accounts/bind/verify') {
        bc_rate_limit('account');
        bc_require_method('POST');
        bc_response(bc_account_bind_verify(bc_json_input()));
    }

    if ($path === '/api/accounts/login' || $path === '/accounts/login') {
        bc_rate_limit('account');
        bc_require_method('POST');
        bc_response(bc_account_login(bc_json_input()));
    }

    if ($path === '/api/accounts/logout' || $path === '/accounts/logout') {
        bc_rate_limit('account');
        bc_require_method('POST');
        bc_response(bc_account_logout(bc_json_input()));
    }

    /**
     * -------------------------------------------------------------------------
     * SOCIAL FALLBACK ROUTES
     * -------------------------------------------------------------------------
     * SQL-backed social endpoints degrade to safe empty GET payloads when SQL is
     * disabled or temporarily unavailable. This prevents profile UI polls from
     * producing HTTP 500 console noise on hosts without the optional social schema.
     */
    if ($path === '/api/messages/inbox' || $path === '/messages/inbox') {
        bc_rate_limit('social');
        bc_require_method('GET');
        bc_response(bc_social_fallback_messages_list('inbox', bc_get_session_token(), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
    }

    if ($path === '/api/messages/outbox' || $path === '/messages/outbox') {
        bc_rate_limit('social');
        bc_require_method('GET');
        bc_response(bc_social_fallback_messages_list('outbox', bc_get_session_token(), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
    }

    if ($path === '/api/messages/thread' || $path === '/messages/thread') {
        bc_rate_limit('social');
        bc_require_method('GET');
        bc_response(bc_social_fallback_thread(bc_get_session_token(), bc_clean_string($_GET['playerId'] ?? '', 96), bc_int($_GET['limit'] ?? 30, 1, 50, 30)));
    }

    if ($path === '/api/friends/list' || $path === '/friends/list') {
        bc_rate_limit('social');
        bc_require_method('GET');
        bc_response(bc_social_fallback_friends_list(bc_get_session_token()));
    }

    if ($path === '/api/messages/send' || $path === '/messages/send') {
        bc_rate_limit('message_send');
        bc_require_method('POST');
        bc_social_fallback_unavailable('messages/send');
    }

    if ($path === '/api/messages/read' || $path === '/messages/read') {
        bc_rate_limit('social');
        bc_require_method('POST');
        bc_response(['ok' => true, 'storage' => 'json-fallback', 'socialAvailable' => false, 'updated' => 0, 'unread' => 0]);
    }

    if ($path === '/api/friends/request' || $path === '/friends/request') {
        bc_rate_limit('social');
        bc_require_method('POST');
        bc_social_fallback_unavailable('friends/request');
    }

    if ($path === '/api/friends/respond' || $path === '/friends/respond') {
        bc_rate_limit('social');
        bc_require_method('POST');
        bc_social_fallback_unavailable('friends/respond');
    }

    /**
     * -------------------------------------------------------------------------
     * DAILY REWARD APPLY
     * -------------------------------------------------------------------------
     * Persistiert Daily-Reward-Claims idempotent auf dem lokalen/Server-Profil.
     */
    if ($path === '/api/rewards/daily/apply' || $path === '/rewards/daily/apply') {
        bc_rate_limit('events');
        bc_require_method('POST');
        $payload = bc_json_input();
        bc_response(bc_apply_daily_reward(
            bc_clean_string($payload['playerId'] ?? '', 96),
            is_array($payload['reward'] ?? null) ? $payload['reward'] : [],
            bc_clean_string($payload['rewardKey'] ?? '', 160),
            bc_clean_string($payload['source'] ?? 'daily', 48),
            bc_clean_string($payload['day'] ?? '', 16)
        ));
    }

    /**
     * -------------------------------------------------------------------------
     * RUN START
     * -------------------------------------------------------------------------
     * Wird beim echten Start einer Spielrunde aufgerufen.
     * Nicht beim Menü-Start.
     */
    if ($path === '/api/runs/start' || $path === '/runs/start') {
        bc_rate_limit('start');
        bc_require_method('POST');

        $payload = bc_json_input();

        if (function_exists('bc_normalize_score_mode_in_payload')) {
            $payload = bc_normalize_score_mode_in_payload($payload);
        }

        bc_response(
            bc_create_run($payload)
        );
    }

    /**
     * -------------------------------------------------------------------------
     * HIGHSCORE TOPLIST
     * -------------------------------------------------------------------------
     * Liefert die besten Scores für einen Modus.
     */
    if ($path === '/api/highscores/top' || $path === '/highscores/top') {
        bc_rate_limit('top');
        bc_require_method('GET');

        $mode = function_exists('bc_canonical_score_mode') ? bc_canonical_score_mode((string)($_GET['mode'] ?? 'arcade')) : bc_clean_string($_GET['mode'] ?? 'arcade', 32);

        $limit = bc_int(
            $_GET['limit'] ?? $config['highscores']['default_limit'],
            1,
            (int) $config['highscores']['max_limit'],
            (int) $config['highscores']['default_limit']
        );
        $period = function_exists('bc_score_period') ? bc_score_period((string)($_GET['period'] ?? 'all')) : 'all';
        $periodStartMs = function_exists('bc_score_period_start_ms') ? bc_score_period_start_ms($period) : 0;

        if (function_exists('bc_sql_json_highscore_display_fallback')) {
            $items = bc_sql_json_highscore_display_fallback($mode, $limit, $period);
        } else {
            $scores = bc_storage_read('scores');
            $equivalentModes = function_exists('bc_score_mode_equivalent_modes') ? bc_score_mode_equivalent_modes($mode) : [$mode];
            $items = array_values(array_filter(
                $scores['items'] ?? [],
                fn($s) => is_array($s)
                    && in_array((string)($s['mode'] ?? $s['scoreMode'] ?? $s['runtimeMode'] ?? ''), $equivalentModes, true)
                    && ($periodStartMs <= 0 || (int)($s['createdAt'] ?? $s['created_ms'] ?? 0) >= $periodStartMs)
                    && empty($s['hidden'])
            ));
            usort(
                $items,
                fn($a, $b) =>
                    (($b['score'] ?? 0) <=> ($a['score'] ?? 0))
                    ?: (($a['createdAt'] ?? 0) <=> ($b['createdAt'] ?? 0))
            );
            $items = array_slice($items, 0, $limit);
        }

        bc_response([
            'ok' => true,
            'mode' => $mode,
            'limit' => $limit,
            'items' => array_slice($items, 0, $limit),
        ]);
    }

/**
 * -------------------------------------------------------------------------
 * PROFILE SYNC
 * -------------------------------------------------------------------------
 * Lädt oder erstellt ein serverseitiges Guest-Profil.
 *
 * Wichtig:
 * Der Client liefert nur Identität:
 * - playerId
 * - playerName
 * - playerTag
 *
 * Der Server ist Wahrheit für:
 * - level
 * - xp
 * - seeds
 * - terps
 * - skills
 * - stats
 */
if ($path === '/api/profiles/public' || $path === '/profiles/public') {
    bc_rate_limit('profile_sync');
    bc_require_method('GET');
    bc_response(bc_public_player_profile_lookup(bc_clean_string($_GET['playerId'] ?? '', 96)));
}

if ($path === '/api/profiles/search' || $path === '/profiles/search') {
    bc_rate_limit('social');
    bc_require_method('GET');
    bc_response(bc_public_player_profile_search(bc_clean_string($_GET['q'] ?? $_GET['query'] ?? '', 40), bc_int($_GET['limit'] ?? 12, 1, 25, 12)));
}

if ($path === '/api/profiles/sync' || $path === '/profiles/sync') {
    bc_rate_limit('profile_sync');
    bc_require_method('POST');

    $payload = bc_json_input();

    $playerId = bc_clean_string($payload['playerId'] ?? '', 96);
    $playerName = bc_clean_player_name($payload['playerName'] ?? 'Grower');
    $playerTag = bc_clean_string($payload['playerTag'] ?? '0000', 8) ?: '0000';

    /**
     * Leere oder lokale IDs sind erlaubt: Der Server ersetzt sie durch bcg_* IDs.
     */
    $profile = bc_sync_player_profile($playerId, $playerName, $playerTag);

    bc_response([
        'ok' => true,
        'profile' => $profile,
    ]);
}

    /**
     * -------------------------------------------------------------------------
     * HIGHSCORE SUBMIT
     * -------------------------------------------------------------------------
     * Ablauf:
     * 1. Payload lesen.
     * 2. Score normalisieren.
     * 3. RunId/Nonce prüfen.
     * 4. Run atomar verbrauchen.
     * 5. Anti-Cheat prüfen.
     * 6. Server-Score berechnen.
     * 7. Client-Score nur als Vergleich speichern.
     * 8. Entry speichern.
     */
    if ($path === '/api/highscores/submit' || $path === '/highscores/submit') {
        bc_rate_limit('submit');
        bc_require_method('POST');

        /**
         * Rohdaten vom Client normalisieren.
         */
        $rawPayload = bc_json_input();
        if (function_exists('bc_normalize_score_mode_in_payload')) {
            $rawPayload = bc_normalize_score_mode_in_payload($rawPayload);
        }
        bc_require_submit_client_version($rawPayload);

        if (!empty($rawPayload['localOnly']) || !empty($rawPayload['offlineLocal'])) {
            bc_log_security('offline_local_submit_rejected', ['clientVersion' => bc_client_version_value($rawPayload)]);
            bc_response(bc_highscore_soft_reject_payload(
                'Offline/local runs cannot be published globally; keep this score in the local queue.',
                'offline_local_not_publishable'
            ));
        }

        $score = bc_normalize_score_payload(
            $rawPayload
        );

        $auth = bc_global_submit_auth_status($rawPayload, $score['playerId']);
        if (empty($auth['ok'])) {
            bc_log_security('global_submit_rejected_unbound', [
                'reason' => (string)($auth['code'] ?? 'bound_account_required'),
                'playerIdHash' => $score['playerId'] !== '' ? hash('sha256', $score['playerId']) : '',
            ]);
            bc_response(bc_highscore_soft_reject_payload(
                'Global highscores require a bound, logged-in account; score was kept local.',
                'bound_account_required',
                ['localOnly' => true, 'reason' => (string)($auth['code'] ?? 'bound_account_required')]
            ));
        }

        /**
         * Ohne gültigen Run-Token kein Score.
         */
        if ($score['runId'] === '' || $score['nonce'] === '') {
            bc_log_security('submit_without_run');
            bc_response(bc_highscore_soft_reject_payload(
                'Missing run token; score was kept local instead of being published globally.',
                'missing_run_token'
            ));
        }

        /**
         * Run suchen und sofort verbrauchen.
         * Dadurch ist ein Replay desselben Scores nicht möglich.
         */
        try {
            $run = bc_find_and_consume_run(
                $score['runId'],
                $score['nonce']
            );
        } catch (RuntimeException $e) {
            $code = $e->getMessage();
            if (str_starts_with($code, 'submit_')) {
                bc_log_security('submit_run_rejected', ['code' => $code, 'runIdHash' => hash('sha256', $score['runId'])]);
                bc_response(bc_highscore_soft_reject_payload(
                    'Run token was not accepted for global publication; score was kept local.',
                    $code,
                    ['rejected' => true]
                ));
            }
            throw $e;
        }

        /**
         * Anti-Cheat-Plausibilität prüfen.
         */
        $check = bc_anticheat_validate($score, $run);

        if (!$check['ok']) {
            bc_log_security('anticheat_reject', [
                'runId' => $score['runId'],
                'flags' => $check['flags'],
            ]);

            bc_response(bc_highscore_soft_reject_payload(
                'Score rejected by anti-cheat; it was not published globally.',
                'anticheat_reject',
                ['rejected' => true, 'flags' => $check['flags']]
            ));
        }

        if ((int)($check['risk'] ?? 0) > 0) {
            bc_log_security('anticheat_flagged_not_published', [
                'runId' => $score['runId'],
                'risk' => (int)($check['risk'] ?? 0),
                'flags' => $check['flags'],
            ]);

            bc_response(bc_highscore_soft_reject_payload(
                'Score was flagged by anti-cheat and was not published globally.',
                'anticheat_flagged_not_publishable',
                ['rejected' => true, 'flags' => $check['flags'], 'risk' => (int)($check['risk'] ?? 0)]
            ));
        }

        /**
         * Server-Score-Obergrenze berechnen.
         * 1.9.8 hotfix-r26: bc_calculate_server_score() liefert jetzt
         * eine harte Obergrenze (max plausibler Score gegeben Activity).
         * Der Ranking-Score ist min(Client, Ceiling), sodass legitime
         * Top-Runs unveraendert bleiben, aber Overclaims hart gekappt
         * werden, bevor sie auf das Leaderboard gelangen.
         */
        $serverCeiling = bc_calculate_server_score($score);
        $clientScoreRaw = max(0, (int)$score['score']);
        $serverScore = min($clientScoreRaw, $serverCeiling);

        /**
         * Client-Score gegen Server-Ceiling vergleichen.
         * Bei Ueberschreitung werden 'score_ceiling_exceeded(_high|_critical)'
         * Flags in die Security-Audit-Liste aufgenommen.
         */
        $scoreCompare = bc_compare_client_server_score(
            $clientScoreRaw,
            $serverCeiling
        );

        /**
         * Score-Ceiling-Flags fliessen jetzt in die Security-Flags ein.
         * 'score_ceiling_exceeded_critical' (Client > 2x Ceiling) wird als
         * Hard-Reject behandelt, niedrigere Flags bleiben Soft-Audit-Signale.
         */
        $securityFlags = array_values(array_unique(array_merge(
            $check['flags'] ?? [],
            $scoreCompare['flags'] ?? []
        )));
        $scoreAuditFlags = array_values(array_unique($scoreCompare['flags'] ?? []));

        if (in_array('score_ceiling_exceeded_critical', $securityFlags, true)) {
            bc_log_security('score_ceiling_critical_reject', [
                'playerIdHash' => $score['playerId'] !== '' ? hash('sha256', $score['playerId']) : '',
                'mode' => $score['mode'],
                'clientScore' => $clientScoreRaw,
                'serverCeiling' => $serverCeiling,
            ]);
            bc_response(bc_highscore_soft_reject_payload(
                'Score exceeds server ceiling and was not published globally.',
                'score_ceiling_exceeded_critical',
                ['rejected' => true, 'flags' => $securityFlags, 'serverCeiling' => $serverCeiling, 'clientScore' => $clientScoreRaw]
            ));
        }

        /**
         * Finaler Highscore-Eintrag.
         */
        $entry = [
            'id' => bc_random_hex(10),

            /**
             * Spieler- und Modusdaten.
             */
            'playerId' => $score['playerId'],
            'playerName' => $score['playerName'],
            'mode' => $score['mode'] ?: ($run['mode'] ?? 'arcade'),

            /**
             * Ranking-Score.
             * Gespeichert und sortiert wird nur der Server-Score.
             */
            'score' => $serverScore,

            /**
             * Client-Score bleibt nur als Debug-/Vergleichswert erhalten.
             */
            'clientScore' => $score['score'],

            /**
             * Hauptstats.
             */
            'buds' => $score['buds'],
            'kills' => $score['kills'],
            'level' => $score['level'],
            'combo' => $score['combo'],

            /**
             * Zeitdaten.
             */
            'timeMs' => $check['durationMs'] ?? $score['timeMs'],
            'serverDurationMs' => $check['serverDurationMs'] ?? null,

            /**
             * Zusatzstats für spätere Auswertung.
             */
            'shotsFired' => $score['shotsFired'] ?? 0,
            'hitsLanded' => $score['hitsLanded'] ?? 0,
            'accuracy' => $score['accuracy'] ?? 0,
            'damageTaken' => $score['damageTaken'] ?? 0,
            'dropsCollected' => $score['dropsCollected'] ?? 0,
            'enemiesKilled' => $score['enemiesKilled'] ?? 0,

            /**
             * Client-Metadaten.
             */
            'clientVersion' => $score['clientVersion'],

            /**
             * Anti-Cheat-Resultate.
             */
            'flags' => $securityFlags,
            'risk' => max(
                (int) ($check['risk'] ?? 0),
                count($securityFlags)
            ),

            /**
             * Score-Vergleich.
             */
            'scoreCompare' => [
                'diff' => $scoreCompare['diff'] ?? 0,
                'ratio' => $scoreCompare['ratio'] ?? 0,
                'flags' => $scoreAuditFlags,
                'auditOnly' => true,
            ],

            /**
             * Zeitstempel.
             */
            'createdAt' => bc_now_ms(),
            'createdIso' => date('c'),

            /**
             * Keine Rohdaten speichern.
             * Nur Hashes für Debug / Missbrauchserkennung.
             */
            'runIdHash' => hash('sha256', $score['runId']),
            'ipHash' => bc_client_ip_hash(),
        ];

        /**
         * Score speichern und pro Modus auf maximale Entry-Anzahl begrenzen.
         */
        bc_storage_transaction('scores', function (array $data) use ($entry, $config) {
            $items = $data['items'] ?? [];
            $items[] = $entry;

            $byMode = [];

            foreach ($items as $item) {
                if (is_array($item)) {
                    $byMode[$item['mode'] ?? 'arcade'][] = $item;
                }
            }

            $trimmed = [];

            foreach ($byMode as $rows) {
                usort(
                    $rows,
                    fn($a, $b) =>
                        (($b['score'] ?? 0) <=> ($a['score'] ?? 0))
                        ?: (($a['createdAt'] ?? 0) <=> ($b['createdAt'] ?? 0))
                );

                $trimmed = array_merge(
                    $trimmed,
                    array_slice(
                        $rows,
                        0,
                        (int) $config['highscores']['max_entries_per_mode']
                    )
                );
            }

            $data['items'] = array_values($trimmed);

            return $data;
        });

        $rank = 0;
        $inTop100 = false;
        $scoresAfter = bc_storage_read('scores');
        $modeRows = array_values(array_filter(
            $scoresAfter['items'] ?? [],
            fn($row) => is_array($row) && (($row['mode'] ?? 'arcade') === $entry['mode'])
        ));
        usort($modeRows, fn($a, $b) => (($b['score'] ?? 0) <=> ($a['score'] ?? 0)) ?: (($a['createdAt'] ?? 0) <=> ($b['createdAt'] ?? 0)));
        foreach ($modeRows as $idx => $row) {
            if (($row['id'] ?? '') === $entry['id']) {
                $rank = $idx + 1;
                $inTop100 = $rank <= 100;
                break;
            }
        }
        $entry['rank'] = $rank;
        $entry['inTop100'] = $inTop100;

        /**
         * Permanente Account-Progression verbuchen.
         * Der Score wurde zu diesem Zeitpunkt bereits anticheat-validiert.
         */
        $progression = bc_apply_run_progression(
            $score['playerId'],
            $score,
            $serverScore
        );

        bc_info_record('score_accepted', [
            'runIdHash' => hash('sha256', $score['runId']),
            'playerIdHash' => $score['playerId'] !== '' ? hash('sha256', $score['playerId']) : '',
            'mode' => $entry['mode'],
            'score' => $entry['score'],
            'xp' => (int) ($progression['rewards']['xp'] ?? 0),
        ]);

        bc_response([
            'ok' => true,
            'accepted' => true,
            'entry' => $entry,
            'rank' => $rank,
            'inTop100' => $inTop100,
            'rewards' => $progression['rewards'] ?? ['xp' => 0, 'seeds' => 0, 'terps' => 0],
            'profile' => $progression['profile'] ?? null,
        ]);
    }

    /**
     * -------------------------------------------------------------------------
     * ACTIVE EVENTS
     * -------------------------------------------------------------------------
     * Liefert laufende Events.
     */
    if ($path === '/api/events/active' || $path === '/events/active') {
        bc_rate_limit('events');
        bc_require_method('GET');

        $events = bc_storage_read('events');
        $now = bc_now_ms();

        $items = array_values(array_filter(
            $events['items'] ?? [],
            fn($e) => is_array($e)
                && empty($e['disabled'])
                && (int) ($e['startAt'] ?? 0) <= $now
                && (int) ($e['endAt'] ?? PHP_INT_MAX) >= $now
        ));

        bc_response([
            'ok' => true,
            'items' => $items,
            'nowMs' => $now,
        ]);
    }

    /**
     * Kein bekannter Endpunkt.
     */
    bc_error('Endpoint not found: ' . $path, 404);

} catch (Throwable $e) {
    /**
     * Zentrale Fehlerbehandlung.
     * In Production keine internen Details leaken.
     */
    bc_log_security('server_exception', [
        'message' => $e->getMessage(),
        'path' => $path,
    ]);

    bc_error('Server error', 500, [
        'detail' => $config['production'] ? null : $e->getMessage(),
    ]);
}
