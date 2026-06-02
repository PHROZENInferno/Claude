<?php
/**
 * SQL Runtime: compact social layer (friends + text-only BBCode messaging).
 */
declare(strict_types=1);

function bc_sql_social_require_session(string $jwt): array
{
    $verified = bc_sql_verify_server_session($jwt);
    if (!$verified['ok']) bc_error('Invalid session', 401, ['reason' => $verified['error'] ?? 'unknown']);
    $playerId = bc_clean_string($verified['session']['playerId'] ?? '', 96);
    if (!bc_is_server_player_id($playerId)) bc_error('Invalid player session', 401);
    return [$verified['session'], $playerId];
}

function bc_sql_social_profile_label(string $playerId): array
{
    if (str_starts_with($playerId, 'system')) {
        $name = $playerId === 'system:mod' ? 'Moderator' : ($playerId === 'system:support' ? 'Support' : ($playerId === 'system:admin' ? 'Admin' : 'System'));
        return ['playerId' => $playerId, 'displayName' => $name, 'level' => 0];
    }
    $cols = bc_sql_profile_select_columns();
    $stmt = bc_sql_db()->prepare("SELECT {$cols} FROM players WHERE public_id = :pid AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':pid' => $playerId]);
    $row = $stmt->fetch();
    if (!$row) return ['playerId' => $playerId, 'displayName' => 'Grower'];
    $p = bc_public_player_profile(bc_sql_player_profile_from_row($row));
    return ['playerId' => $playerId, 'displayName' => (string)($p['displayName'] ?? 'Grower'), 'level' => (int)($p['level'] ?? 1)];
}

function bc_sql_social_player_search(string $jwt, string $query, int $limit = 12): array
{
    [$session, $viewerId] = bc_sql_social_require_session($jwt);
    $query = trim(bc_clean_string($query, 40));
    $limit = max(1, min(25, $limit));
    if ($query === '' || (function_exists('mb_strlen') ? mb_strlen($query, 'UTF-8') : strlen($query)) < 2) {
        return ['ok' => true, 'query' => $query, 'results' => []];
    }

    $compact = strtolower(preg_replace('/\s+/', '', $query) ?? $query);
    $nameNeedle = strtolower(str_replace('#', '', $compact));
    $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $query) . '%';
    $compactLike = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $compact) . '%';

    $stmt = bc_sql_db()->prepare(<<<SQL
SELECT public_id, player_name, player_tag, level, best_score, total_runs, total_buds, total_kills, total_play_ms, total_xp, profile_json
FROM players
WHERE account_status <> 'deleted'
  AND public_id <> :viewer_id
  AND (
       player_name LIKE :like_name
    OR player_tag LIKE :like_tag
    OR LOWER(REPLACE(CONCAT(player_name, '#', COALESCE(player_tag, '0000')), ' ', '')) LIKE :compact_like
    OR public_id = :exact_id
  )
ORDER BY
  CASE
    WHEN LOWER(REPLACE(CONCAT(player_name, '#', COALESCE(player_tag, '0000')), ' ', '')) = :compact_exact THEN 0
    WHEN LOWER(player_name) = :name_exact THEN 1
    ELSE 2
  END,
  best_score DESC,
  total_xp DESC,
  player_name ASC
LIMIT :limit
SQL);
    $stmt->bindValue(':viewer_id', $viewerId, PDO::PARAM_STR);
    $stmt->bindValue(':like_name', $like, PDO::PARAM_STR);
    $stmt->bindValue(':like_tag', $like, PDO::PARAM_STR);
    $stmt->bindValue(':compact_like', $compactLike, PDO::PARAM_STR);
    $stmt->bindValue(':exact_id', $query, PDO::PARAM_STR);
    $stmt->bindValue(':compact_exact', $compact, PDO::PARAM_STR);
    $stmt->bindValue(':name_exact', $nameNeedle, PDO::PARAM_STR);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();

    $results = [];
    foreach (($stmt->fetchAll() ?: []) as $row) {
        $profile = bc_sql_player_profile_from_row([
            'public_id' => (string)$row['public_id'],
            'player_name' => (string)$row['player_name'],
            'player_tag' => (string)($row['player_tag'] ?? '0000'),
            'is_guest' => 1,
            'account_status' => 'active',
            'trust_score' => 0,
            'is_persistent' => 0,
            'level' => (int)$row['level'],
            'xp' => 0,
            'total_xp' => (int)($row['total_xp'] ?? 0),
            'seeds' => 0,
            'terps' => 0,
            'best_score' => (int)$row['best_score'],
            'total_runs' => (int)$row['total_runs'],
            'aborted_runs' => 0,
            'total_play_ms' => (int)$row['total_play_ms'],
            'total_buds' => (int)$row['total_buds'],
            'total_kills' => (int)$row['total_kills'],
            'profile_json' => $row['profile_json'] ?? null,
        ]);
        $public = bc_public_player_profile($profile);
        $public['stats']['bestScore'] = (int)$row['best_score'];
        $public['stats']['totalRuns'] = (int)$row['total_runs'];
        $public['stats']['totalBuds'] = (int)$row['total_buds'];
        $public['stats']['totalKills'] = (int)$row['total_kills'];
        $public['stats']['playtimeMs'] = (int)$row['total_play_ms'];
        $results[] = $public;
    }
    return ['ok' => true, 'query' => $query, 'results' => $results];
}

function bc_sql_social_clean_body(string $body): string
{
    $body = trim(str_replace(["\0", "\r"], ['', ''], $body));
    $body = preg_replace('/\n{4,}/', "\n\n\n", $body) ?? $body;
    $body = function_exists('mb_substr') ? mb_substr($body, 0, 1000, 'UTF-8') : substr($body, 0, 1000);
    if (preg_match('/\[(img|attach|file|video|audio|url)\b/i', $body)) {
        bc_error('Attachments and links are not allowed in messages.', 400, ['reason' => 'bbcode_not_allowed']);
    }
    return $body;
}

function bc_sql_social_message_row(array $row, string $viewerId): array
{
    $senderId = (string)($row['sender_public_id'] ?? '');
    $receiverId = (string)($row['receiver_public_id'] ?? '');
    return [
        'id' => (int)($row['id'] ?? 0),
        'senderId' => $senderId,
        'receiverId' => $receiverId,
        'direction' => $senderId === $viewerId ? 'out' : 'in',
        'peer' => bc_sql_social_profile_label($senderId === $viewerId ? $receiverId : $senderId),
        'body' => (string)($row['body_bbcode'] ?? ''),
        'readAt' => (int)($row['read_ms'] ?? 0),
        'createdAt' => (int)($row['created_ms'] ?? 0),
    ];
}

function bc_sql_social_messages_list(string $box, string $jwt, int $limit = 30): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $field = $box === 'outbox' ? 'sender_public_id' : 'receiver_public_id';
    $stmt = bc_sql_db()->prepare("SELECT id, sender_public_id, receiver_public_id, body_bbcode, read_ms, created_ms FROM player_messages WHERE {$field} = :pid AND deleted_by_" . ($box === 'outbox' ? 'sender' : 'receiver') . " = 0 ORDER BY created_ms DESC LIMIT {$limit}");
    $stmt->execute([':pid' => $playerId]);
    $messages = array_map(fn($r) => bc_sql_social_message_row($r, $playerId), $stmt->fetchAll() ?: []);
    $unread = bc_sql_social_unread_count($playerId);
    return ['ok' => true, 'box' => $box, 'playerId' => $playerId, 'unread' => $unread, 'messages' => $messages];
}

function bc_sql_social_thread(string $jwt, string $peerId, int $limit = 30): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $peerId = bc_clean_string($peerId, 96);
    if (!bc_is_server_player_id($peerId) || $peerId === $playerId) bc_error('Invalid peer', 400);
    $stmt = bc_sql_db()->prepare('SELECT id, sender_public_id, receiver_public_id, body_bbcode, read_ms, created_ms FROM player_messages WHERE ((sender_public_id = :me_out AND receiver_public_id = :peer_in AND deleted_by_sender = 0) OR (sender_public_id = :peer_out AND receiver_public_id = :me_in AND deleted_by_receiver = 0)) ORDER BY created_ms DESC LIMIT ' . $limit);
    $stmt->execute([':me_out' => $playerId, ':peer_in' => $peerId, ':peer_out' => $peerId, ':me_in' => $playerId]);
    $messages = array_reverse(array_map(fn($r) => bc_sql_social_message_row($r, $playerId), $stmt->fetchAll() ?: []));
    bc_sql_db()->prepare('UPDATE player_messages SET read_ms = :now, read_at = NOW() WHERE sender_public_id = :peer AND receiver_public_id = :me AND read_ms = 0')->execute([':now' => bc_now_ms(), ':peer' => $peerId, ':me' => $playerId]);
    return ['ok' => true, 'playerId' => $playerId, 'peer' => bc_sql_social_profile_label($peerId), 'messages' => $messages, 'unread' => bc_sql_social_unread_count($playerId)];
}

function bc_sql_social_send_message(string $jwt, array $payload): array
{
    [$session, $senderId] = bc_sql_social_require_session($jwt);
    $receiverId = bc_clean_string($payload['toPlayerId'] ?? $payload['receiverId'] ?? '', 96);
    if (!bc_is_server_player_id($receiverId) || $receiverId === $senderId) bc_error('Invalid receiver', 400);
    $body = bc_sql_social_clean_body((string)($payload['body'] ?? $payload['message'] ?? ''));
    $bodyLen = function_exists('mb_strlen') ? mb_strlen($body, 'UTF-8') : strlen($body);
    if ($bodyLen < 1) bc_error('Message is empty', 400);

    $stmt = bc_sql_db()->prepare("SELECT public_id FROM players WHERE public_id = :pid AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':pid' => $receiverId]);
    if (!$stmt->fetch()) bc_error('Receiver not found', 404);

    $now = bc_now_ms();
    $pdo = bc_sql_db();
    $ins = $pdo->prepare('INSERT INTO player_messages (sender_public_id, receiver_public_id, body_bbcode, created_ms) VALUES (:sender, :receiver, :body, :now)');
    $ins->execute([':sender' => $senderId, ':receiver' => $receiverId, ':body' => $body, ':now' => $now]);
    $id = (int)$pdo->lastInsertId();
    bc_sql_log_event('social', 'message_send', $senderId, (string)($session['sid'] ?? ''), '', ['toHash' => hash('sha256', $receiverId), 'messageId' => $id]);
    return ['ok' => true, 'message' => ['id' => $id, 'senderId' => $senderId, 'receiverId' => $receiverId, 'body' => $body, 'createdAt' => $now]];
}

function bc_sql_social_mark_read(string $jwt, array $payload): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $peerId = bc_clean_string($payload['fromPlayerId'] ?? $payload['peerId'] ?? '', 96);
    $messageId = max(0, (int)($payload['messageId'] ?? 0));
    $now = bc_now_ms();
    if ($messageId > 0) {
        $stmt = bc_sql_db()->prepare('UPDATE player_messages SET read_ms = :now, read_at = NOW() WHERE id = :id AND receiver_public_id = :me AND read_ms = 0');
        $stmt->execute([':now' => $now, ':id' => $messageId, ':me' => $playerId]);
    } elseif (bc_is_server_player_id($peerId)) {
        $stmt = bc_sql_db()->prepare('UPDATE player_messages SET read_ms = :now, read_at = NOW() WHERE sender_public_id = :peer AND receiver_public_id = :me AND read_ms = 0');
        $stmt->execute([':now' => $now, ':peer' => $peerId, ':me' => $playerId]);
    } else {
        bc_error('Missing message target', 400);
    }
    return ['ok' => true, 'updated' => $stmt->rowCount(), 'unread' => bc_sql_social_unread_count($playerId)];
}

function bc_sql_social_unread_count(string $playerId): int
{
    $stmt = bc_sql_db()->prepare('SELECT COUNT(*) AS c FROM player_messages WHERE receiver_public_id = :pid AND read_ms = 0 AND deleted_by_receiver = 0');
    $stmt->execute([':pid' => $playerId]);
    return (int)($stmt->fetch()['c'] ?? 0);
}

function bc_sql_social_friend_key(string $a, string $b): array
{
    return strcmp($a, $b) <= 0 ? [$a, $b] : [$b, $a];
}

function bc_sql_social_friend_request(string $jwt, array $payload): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $target = bc_clean_string($payload['targetPlayerId'] ?? '', 96);
    if (!bc_is_server_player_id($target) || $target === $playerId) bc_error('Invalid target', 400);
    [$a, $b] = bc_sql_social_friend_key($playerId, $target);
    $now = bc_now_ms();
    $stmt = bc_sql_db()->prepare('INSERT INTO player_friends (player_a_public_id, player_b_public_id, requested_by_public_id, status, created_ms, updated_ms) VALUES (:a,:b,:by,\'pending\',:created_now,:updated_now) ON DUPLICATE KEY UPDATE requested_by_public_id = IF(status = \'declined\', VALUES(requested_by_public_id), requested_by_public_id), status = IF(status = \'declined\', \'pending\', status), updated_ms = VALUES(updated_ms)');
    $stmt->execute([':a' => $a, ':b' => $b, ':by' => $playerId, ':created_now' => $now, ':updated_now' => $now]);
    return ['ok' => true, 'status' => 'pending'];
}

function bc_sql_social_friend_respond(string $jwt, array $payload): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $target = bc_clean_string($payload['targetPlayerId'] ?? '', 96);
    $action = strtolower(bc_clean_string($payload['action'] ?? 'accept', 16));
    if (!bc_is_server_player_id($target) || $target === $playerId) bc_error('Invalid target', 400);
    [$a, $b] = bc_sql_social_friend_key($playerId, $target);
    $now = bc_now_ms();
    if (in_array($action, ['cancel', 'remove', 'unfriend', 'delete'], true)) {
        $stmt = bc_sql_db()->prepare("DELETE FROM player_friends WHERE player_a_public_id = :a AND player_b_public_id = :b AND (status = 'accepted' OR requested_by_public_id = :me)");
        $stmt->execute([':a' => $a, ':b' => $b, ':me' => $playerId]);
        return ['ok' => true, 'status' => 'none', 'updated' => $stmt->rowCount()];
    }
    $status = $action === 'accept' ? 'accepted' : ($action === 'block' ? 'blocked' : 'declined');
    $stmt = bc_sql_db()->prepare('UPDATE player_friends SET status = :status, updated_ms = :updated_now, responded_ms = :responded_now WHERE player_a_public_id = :a AND player_b_public_id = :b AND requested_by_public_id <> :me');
    $stmt->execute([':status' => $status, ':updated_now' => $now, ':responded_now' => $now, ':a' => $a, ':b' => $b, ':me' => $playerId]);
    return ['ok' => true, 'status' => $status, 'updated' => $stmt->rowCount()];
}

function bc_sql_social_friends_list(string $jwt): array
{
    [$session, $playerId] = bc_sql_social_require_session($jwt);
    $stmt = bc_sql_db()->prepare('SELECT id, player_a_public_id, player_b_public_id, requested_by_public_id, status, created_ms, updated_ms FROM player_friends WHERE player_a_public_id = :pid_a OR player_b_public_id = :pid_b ORDER BY updated_ms DESC LIMIT 250');
    $stmt->execute([':pid_a' => $playerId, ':pid_b' => $playerId]);
    $friends = [];
    $incoming = [];
    $outgoing = [];
    foreach (($stmt->fetchAll() ?: []) as $r) {
        $peerId = (string)$r['player_a_public_id'] === $playerId ? (string)$r['player_b_public_id'] : (string)$r['player_a_public_id'];
        $item = ['id' => (int)$r['id'], 'peer' => bc_sql_social_profile_label($peerId), 'status' => (string)$r['status'], 'requestedBy' => (string)$r['requested_by_public_id'], 'createdAt' => (int)$r['created_ms'], 'updatedAt' => (int)$r['updated_ms']];
        if ($item['status'] === 'accepted') $friends[] = $item;
        elseif ($item['status'] === 'pending' && $item['requestedBy'] === $playerId) $outgoing[] = $item;
        elseif ($item['status'] === 'pending') $incoming[] = $item;
    }
    return ['ok' => true, 'playerId' => $playerId, 'friends' => $friends, 'incoming' => $incoming, 'outgoing' => $outgoing, 'unread' => bc_sql_social_unread_count($playerId)];
}
