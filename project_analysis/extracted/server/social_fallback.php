<?php
/**
 * social_fallback.php
 * -----------------------------------------------------------------------------
 * JSON-storage fallback for optional social endpoints.
 *
 * The production social graph is SQL-backed. During local/staging deployments or
 * partial host uploads the SQL tables can be unavailable; GET endpoints must not
 * crash with HTTP 500 because the profile UI polls them opportunistically.
 */
declare(strict_types=1);

function bc_social_fallback_session_player_id(string $jwt = ''): string
{
    if ($jwt === '' || !function_exists('bc_verify_server_session')) {
        return '';
    }

    $verified = bc_verify_server_session($jwt);
    if (empty($verified['ok']) || !is_array($verified['session'] ?? null)) {
        return '';
    }

    $playerId = function_exists('bc_clean_string')
        ? bc_clean_string($verified['session']['playerId'] ?? '', 96)
        : (string)($verified['session']['playerId'] ?? '');

    return function_exists('bc_is_server_player_id') && bc_is_server_player_id($playerId) ? $playerId : '';
}

function bc_social_fallback_meta(string $jwt = ''): array
{
    $playerId = bc_social_fallback_session_player_id($jwt);
    return [
        'ok' => true,
        'storage' => 'json-fallback',
        'socialAvailable' => false,
        'offline' => true,
        'playerId' => $playerId,
        'unread' => 0,
        'message' => 'Social SQL runtime is unavailable; returning a safe empty state.',
    ];
}

function bc_social_fallback_messages_list(string $box, string $jwt = '', int $limit = 30): array
{
    $box = $box === 'outbox' ? 'outbox' : 'inbox';
    return bc_social_fallback_meta($jwt) + [
        'box' => $box,
        'limit' => max(1, min(50, $limit)),
        'messages' => [],
    ];
}

function bc_social_fallback_thread(string $jwt = '', string $peerId = '', int $limit = 30): array
{
    return bc_social_fallback_meta($jwt) + [
        'peer' => ['playerId' => $peerId, 'displayName' => 'Grower', 'level' => 0],
        'limit' => max(1, min(50, $limit)),
        'messages' => [],
    ];
}

function bc_social_fallback_friends_list(string $jwt = ''): array
{
    return bc_social_fallback_meta($jwt) + [
        'friends' => [],
        'incoming' => [],
        'outgoing' => [],
    ];
}

function bc_social_fallback_unavailable(string $feature = 'social'): never
{
    if (function_exists('bc_error')) {
        bc_error('Social SQL runtime unavailable', 503, [
            'code' => 'social_unavailable',
            'feature' => $feature,
            'retryable' => true,
        ]);
    }

    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'ok' => false,
        'error' => 'Social SQL runtime unavailable',
        'code' => 'social_unavailable',
        'feature' => $feature,
        'retryable' => true,
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}
