<?php
/**
 * SQL Runtime: daily rewards, runs, highscores, events and run pings.
 * Included by server/sql_runtime.php; not intended as a direct endpoint.
 */
declare(strict_types=1);

function bc_sql_apply_daily_reward(string $playerId, array $reward, string $rewardKey, string $source = 'daily', string $day = ''): array
{
    if (!bc_is_server_player_id($playerId)) {
        return ['ok' => false, 'error' => 'invalid_player_id', 'profile' => null];
    }

    $rewardKey = bc_clean_string($rewardKey, 160);
    if ($rewardKey === '') {
        return ['ok' => false, 'error' => 'missing_reward_key', 'profile' => null];
    }

    $source = bc_clean_string($source, 48) ?: 'daily';
    $day = bc_clean_string($day, 16) ?: gmdate('Y-m-d');
    $now = bc_now_ms();
    $appliedReward = ['xp' => 0, 'seeds' => 0, 'terps' => 0];
    $canonicalKey = $rewardKey;
    $canonicalSource = $source;

    $pdo = bc_sql_db();
    $progression = ['ok' => false, 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0], 'profile' => null, 'badgesAwarded' => []];
    $pdo->beginTransaction();
    try {
        $cols = bc_sql_profile_select_columns();
        $stmt = $pdo->prepare("SELECT {$cols} FROM players WHERE public_id = :public_id LIMIT 1 FOR UPDATE");
        $stmt->execute([':public_id' => $playerId]);
        $row = $stmt->fetch();

        if ($row) {
            $profile = bc_sql_player_profile_from_row($row);
        } else {
            $profile = bc_default_player_profile($playerId, hash('sha256', $playerId), 'Grower', '0000');
            $profile['guest'] = true;
            $profile['accountStatus'] = 'active';
            $profile['trustScore'] = 0;
            $profile['isPersistent'] = false;
        }

        $profile['daily'] = is_array($profile['daily'] ?? null) ? $profile['daily'] : [];
        $profile['daily']['rewardClaims'] = is_array($profile['daily']['rewardClaims'] ?? null) ? $profile['daily']['rewardClaims'] : [];

        $normalized = function_exists('bc_daily_normalize_reward_for_profile')
            ? bc_daily_normalize_reward_for_profile($playerId, $profile, $reward, $rewardKey, $source, $day)
            : [
                'rewardKey' => $rewardKey,
                'source' => $source,
                'day' => $day,
                'label' => bc_clean_string($reward['label'] ?? 'Daily Reward', 80) ?: 'Daily Reward',
                'xp' => max(0, min(5000, (int)($reward['xp'] ?? 0))),
                'seeds' => max(0, min(250, (int)($reward['seeds'] ?? 0))),
                'terps' => max(0, min(100, (int)($reward['terps'] ?? 0))),
                'buff' => bc_clean_string($reward['buff'] ?? '', 48),
                'mode' => preg_replace('/^daily_/', '', $source),
                'rewardId' => bc_clean_string($reward['rewardId'] ?? $reward['id'] ?? '', 80),
                'tier' => bc_clean_string($reward['tier'] ?? '', 16),
                'fromTier' => bc_clean_string($reward['fromTier'] ?? '', 16),
                'balanceVersion' => 'legacy',
                'already' => false,
            ];

        $canonicalKey = bc_clean_string($normalized['rewardKey'] ?? $rewardKey, 160) ?: $rewardKey;
        $canonicalSource = bc_clean_string($normalized['source'] ?? $source, 48) ?: $source;
        $claimDay = bc_clean_string($normalized['day'] ?? $day, 16) ?: $day;
        $xp = max(0, min(5000, (int)($normalized['xp'] ?? 0)));
        $seeds = max(0, min(250, (int)($normalized['seeds'] ?? 0)));
        $terps = max(0, min(100, (int)($normalized['terps'] ?? 0)));
        $label = bc_clean_string($normalized['label'] ?? 'Daily Reward', 80) ?: 'Daily Reward';
        $buff = bc_clean_string($normalized['buff'] ?? '', 48);
        $applied = false;

        if (empty($normalized['already']) && !isset($profile['daily']['rewardClaims'][$canonicalKey])) {
            $progress = bc_normalize_account_progress((int)($profile['level'] ?? 1), (int)($profile['xp'] ?? 0) + $xp);
            $profile['level'] = $progress['level'];
            $profile['xp'] = $progress['xp'];
            $profile['xpNext'] = $progress['xpNext'];
            $profile['totalXp'] = max(0, (int)($profile['totalXp'] ?? ($profile['stats']['lifetimeXp'] ?? 0)) + $xp);
            $profile['seeds'] = max(0, (int)($profile['seeds'] ?? 0) + $seeds);
            $profile['terps'] = max(0, (int)($profile['terps'] ?? 0) + $terps);

            $profile['stats'] = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];
            $profile['stats']['lifetimeXp'] = (int)$profile['totalXp'];
            $profile['stats']['highestLevel'] = max((int)($profile['stats']['highestLevel'] ?? 1), (int)$profile['level']);
            $profile['stats']['eventsCompleted'] = (int)($profile['stats']['eventsCompleted'] ?? 0) + 1;

            $profile['daily']['lastLoginDay'] = $claimDay;
            $profile['daily']['completedTasks'] = is_array($profile['daily']['completedTasks'] ?? null) ? $profile['daily']['completedTasks'] : [];
            if (!in_array($canonicalSource, $profile['daily']['completedTasks'], true)) $profile['daily']['completedTasks'][] = $canonicalSource;
            if ($buff !== '') {
                $profile['daily']['startBuffs'] = is_array($profile['daily']['startBuffs'] ?? null) ? $profile['daily']['startBuffs'] : [];
                $profile['daily']['startBuffs'][$buff] = max((int)($profile['daily']['startBuffs'][$buff] ?? 0), 1);
            }
            $profile['daily']['rewardClaims'][$canonicalKey] = [
                'source' => $canonicalSource,
                'mode' => bc_clean_string($normalized['mode'] ?? '', 32),
                'day' => $claimDay,
                'label' => $label,
                'rewardId' => bc_clean_string($normalized['rewardId'] ?? '', 80),
                'tier' => bc_clean_string($normalized['tier'] ?? '', 16),
                'fromTier' => bc_clean_string($normalized['fromTier'] ?? '', 16),
                'balanceVersion' => bc_clean_string($normalized['balanceVersion'] ?? '', 48),
                'xp' => $xp,
                'seeds' => $seeds,
                'terps' => $terps,
                'claimedAt' => $now,
            ];

            $profile['unlocks'] = bc_merge_progression_unlocks(is_array($profile['unlocks'] ?? null) ? $profile['unlocks'] : [], (int)$profile['level']);
            $profile['updatedAt'] = $now;
            $profile['lastSeenAt'] = $now;
            $profile['isPersistent'] = true;
            $profile['trustScore'] = max((int)($profile['trustScore'] ?? 0), 1);
            $applied = true;
            $appliedReward = ['xp' => $xp, 'seeds' => $seeds, 'terps' => $terps];
        }

        $badgeAward = ['awarded' => [], 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0]];
        if ($applied) {
            $badgeAward = bc_sql_award_server_badges($pdo, $playerId, $profile, ['mode' => $canonicalSource, 'buds' => 0, 'kills' => 0, 'combo' => 0], null);
            $badgeRewards = is_array($badgeAward['rewards'] ?? null) ? $badgeAward['rewards'] : ['xp' => 0, 'seeds' => 0, 'terps' => 0];
            $bonusXp = max(0, (int)($badgeRewards['xp'] ?? 0));
            $bonusSeeds = max(0, (int)($badgeRewards['seeds'] ?? 0));
            $bonusTerps = max(0, (int)($badgeRewards['terps'] ?? 0));
            if ($bonusXp + $bonusSeeds + $bonusTerps > 0) {
                $progress = bc_normalize_account_progress((int)($profile['level'] ?? 1), (int)($profile['xp'] ?? 0) + $bonusXp);
                $profile['level'] = $progress['level'];
                $profile['xp'] = $progress['xp'];
                $profile['xpNext'] = $progress['xpNext'];
                $profile['totalXp'] = max(0, (int)($profile['totalXp'] ?? 0) + $bonusXp);
                $profile['seeds'] = max(0, (int)($profile['seeds'] ?? 0) + $bonusSeeds);
                $profile['terps'] = max(0, (int)($profile['terps'] ?? 0) + $bonusTerps);
                $profile['stats']['lifetimeXp'] = (int)$profile['totalXp'];
                $profile['stats']['highestLevel'] = max((int)($profile['stats']['highestLevel'] ?? 1), (int)$profile['level']);
                $profile['unlocks'] = bc_merge_progression_unlocks(is_array($profile['unlocks'] ?? null) ? $profile['unlocks'] : [], (int)$profile['level']);
                $appliedReward['xp'] += $bonusXp;
                $appliedReward['seeds'] += $bonusSeeds;
                $appliedReward['terps'] += $bonusTerps;
            }
            $profile['daily']['lastBadgeUnlocks'] = $badgeAward['awarded'] ?? [];
            $profile['daily']['lastBadgeRewards'] = $badgeRewards;
        }

        bc_sql_upsert_player_profile($profile);
        $pdo->commit();
        bc_sql_log_event('daily', 'daily_reward_apply', $playerId, '', '', ['rewardKey' => $canonicalKey, 'source' => $canonicalSource, 'applied' => $applied, 'badges' => $badgeAward['awarded'] ?? []]);
        return ['ok' => true, 'applied' => $applied, 'rewards' => $appliedReward, 'profile' => bc_public_player_profile($profile), 'badgesAwarded' => $badgeAward['awarded'] ?? []];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

function bc_sql_create_run(array $payload): array
{
    bc_require_submit_client_version($payload);
    $cfg = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();
    $mode = bc_sql_clean_mode((string)($payload['mode'] ?? 'arcade'));
    $runId = bc_random_hex(16);
    $clientSeed = bc_anticheat_clean_seed($payload['seed'] ?? $payload['clientSeed'] ?? '');
    $serverSeed = bc_random_hex(16);
    $runSeed = bc_anticheat_build_run_seed($runId, $clientSeed, $serverSeed);
    $clientVersion = bc_clean_string($payload['clientVersion'] ?? 'unknown', 40);
    $run = [
        'runId' => $runId,
        'nonce' => bc_random_hex(24),
        'tickSalt' => bc_random_hex(8),
        'seed' => $runSeed,
        'seedHash' => bc_anticheat_seed_hash($runSeed),
        'clientSeedHash' => $clientSeed !== '' ? hash('sha256', $clientSeed) : '',
        'startChainHash' => bc_hmac([
            'runId' => $runId,
            'mode' => $mode,
            'clientVersion' => $clientVersion,
            'clientSeed' => $clientSeed,
            'startedAtClient' => bc_int($payload['startedAtClient'] ?? 0, 0, 9999999999999, 0),
            'serverStartedAt' => $now,
        ], $cfg['secret']),
        'mode' => $mode,
        'clientVersion' => $clientVersion,
        'userAgentHash' => bc_user_agent_hash(),
        'ipHash' => bc_client_ip_hash(),
        'playerId' => bc_clean_string($payload['playerId'] ?? '', 96),
        'sessionId' => bc_clean_string($payload['sessionId'] ?? '', 80),
        'clientStartedAt' => bc_int($payload['startedAtClient'] ?? 0, 0, 9999999999999, 0),
        'startedAt' => $now,
        'expiresAt' => $now + ((int)$cfg['run_ttl_seconds'] * 1000),
        'used' => false,
        'debug' => !empty($payload['debug']) && bc_is_local_request(),
    ];
    $auth = bc_global_submit_auth_status($payload, $run['playerId']);
    if (empty($auth['ok'])) {
        bc_log_security('sql_global_run_local_only_unbound', [
            'reason' => (string)($auth['code'] ?? 'bound_account_required'),
            'playerIdHash' => $run['playerId'] !== '' ? hash('sha256', $run['playerId']) : '',
            'mode' => $mode,
        ]);
        return bc_global_submit_local_only_payload($mode, $auth);
    }

    $run['serverProof'] = bc_anticheat_run_proof($run, $cfg['secret']);

    $pdo = bc_sql_db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('DELETE FROM game_runs WHERE used = 0 AND expires_ms < :now_ms');
        $stmt->execute([':now_ms' => $now]);

        $stmt = $pdo->prepare('SELECT COUNT(*) AS c FROM game_runs WHERE ip_hash = :ip_hash AND used = 0 AND expires_ms > :now_ms');
        $stmt->execute([':ip_hash' => $run['ipHash'], ':now_ms' => $now]);
        if ((int)($stmt->fetch()['c'] ?? 0) >= (int)$cfg['max_open_runs_per_ip']) {
            $pdo->rollBack();
            bc_error('Too many open runs', 429);
        }

        $columns = ['run_public_id', 'nonce', 'tick_salt', 'server_proof', 'session_public_id', 'player_public_id', 'mode', 'client_version', 'ip_hash', 'user_agent_hash', 'started_ms', 'expires_ms', 'used', 'debug'];
        $values = [':run_id', ':nonce', ':tick_salt', ':server_proof', ':session_id', ':player_id', ':mode', ':client_version', ':ip_hash', ':ua_hash', ':started_ms', ':expires_ms', '0', ':debug'];
        $params = [
            ':run_id' => $run['runId'],
            ':nonce' => $run['nonce'],
            ':tick_salt' => $run['tickSalt'],
            ':server_proof' => $run['serverProof'],
            ':session_id' => $run['sessionId'] ?: null,
            ':player_id' => $run['playerId'] ?: null,
            ':mode' => $run['mode'],
            ':client_version' => $run['clientVersion'],
            ':ip_hash' => $run['ipHash'],
            ':ua_hash' => $run['userAgentHash'],
            ':started_ms' => $run['startedAt'],
            ':expires_ms' => $run['expiresAt'],
            ':debug' => !empty($run['debug']) ? 1 : 0,
        ];
        $optionalRunColumns = [
            'run_seed' => [':run_seed', $run['seed']],
            'seed_hash' => [':seed_hash', $run['seedHash']],
            'client_seed_hash' => [':client_seed_hash', $run['clientSeedHash']],
            'start_chain_hash' => [':start_chain_hash', $run['startChainHash']],
            'client_started_ms' => [':client_started_ms', $run['clientStartedAt']],
        ];
        foreach ($optionalRunColumns as $column => [$placeholder, $value]) {
            if (bc_sql_table_has_column('game_runs', $column)) {
                $columns[] = $column;
                $values[] = $placeholder;
                $params[$placeholder] = $value;
            }
        }
        $stmt = $pdo->prepare('INSERT INTO game_runs (' . implode(', ', $columns) . ') VALUES (' . implode(', ', $values) . ')');
        $stmt->execute($params);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }

    bc_sql_log_event('run', 'run_start', $run['playerId'], $run['sessionId'], $run['runId'], ['mode' => $run['mode']]);
    return ['ok' => true, 'runId' => $run['runId'], 'nonce' => $run['nonce'], 'tickSalt' => $run['tickSalt'], 'seed' => $run['seed'], 'seedHash' => $run['seedHash'], 'startedAt' => $run['startedAt'], 'expiresAt' => $run['expiresAt'], 'serverProof' => $run['serverProof'], 'startChainHash' => $run['startChainHash'], 'mode' => $run['mode'], 'verified' => true, 'serverValidated' => true];
}

function bc_sql_run_ping_summary(int $runSqlId): array
{
    if ($runSqlId <= 0) return [];
    try {
        $pdo = bc_sql_db();
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) AS c,
                    MAX(client_duration_ms) AS max_duration_ms,
                    MAX(score) AS max_score,
                    MAX(level_reached) AS max_level,
                    MAX(buds_collected) AS max_buds,
                    MAX(pests_killed) AS max_kills,
                    MAX(combo_max) AS max_combo
             FROM run_pings
             WHERE run_id = :run_id'
        );
        $stmt->execute([':run_id' => $runSqlId]);
        $agg = $stmt->fetch() ?: [];
        $stmt = $pdo->prepare(
            'SELECT client_duration_ms, score, level_reached, buds_collected, pests_killed, combo_max, created_ms
             FROM run_pings
             WHERE run_id = :run_id
             ORDER BY created_ms DESC, id DESC
             LIMIT 1'
        );
        $stmt->execute([':run_id' => $runSqlId]);
        $last = $stmt->fetch() ?: [];
        return [
            'count' => (int)($agg['c'] ?? 0),
            'maxDurationMs' => (int)($agg['max_duration_ms'] ?? 0),
            'maxScore' => (int)($agg['max_score'] ?? 0),
            'maxLevel' => (int)($agg['max_level'] ?? 0),
            'maxBuds' => (int)($agg['max_buds'] ?? 0),
            'maxKills' => (int)($agg['max_kills'] ?? 0),
            'maxCombo' => (int)($agg['max_combo'] ?? 0),
            'lastDurationMs' => (int)($last['client_duration_ms'] ?? 0),
            'lastScore' => (int)($last['score'] ?? 0),
            'lastLevel' => (int)($last['level_reached'] ?? 0),
            'lastBuds' => (int)($last['buds_collected'] ?? 0),
            'lastKills' => (int)($last['pests_killed'] ?? 0),
            'lastCombo' => (int)($last['combo_max'] ?? 0),
            'lastCreatedMs' => (int)($last['created_ms'] ?? 0),
        ];
    } catch (Throwable $e) {
        bc_log_security('sql_run_ping_summary_failed', ['message' => $e->getMessage()]);
        return [];
    }
}

function bc_sql_find_and_consume_run(string $runId, string $nonce): array
{
    $pdo = bc_sql_db();
    $now = bc_now_ms();
    $pdo->beginTransaction();
    try {
        $selectCols = ['id', 'run_public_id', 'nonce', 'tick_salt', 'server_proof', 'session_public_id', 'player_public_id', 'mode', 'client_version', 'ip_hash', 'user_agent_hash', 'started_ms', 'expires_ms', 'submitted_ms', 'used', 'debug'];
        foreach (['run_seed', 'seed_hash', 'client_seed_hash', 'start_chain_hash', 'client_started_ms'] as $optionalCol) {
            if (bc_sql_table_has_column('game_runs', $optionalCol)) $selectCols[] = $optionalCol;
        }
        $stmt = $pdo->prepare(
            'SELECT ' . implode(', ', $selectCols) . '
             FROM game_runs
             WHERE run_public_id = :run_id
               AND nonce = :nonce
             LIMIT 1 FOR UPDATE'
        );
        $stmt->execute([':run_id' => $runId, ':nonce' => $nonce]);
        $row = $stmt->fetch();
        if (!$row) { $pdo->rollBack(); throw new RuntimeException('submit_invalid_run_token'); }
        if ((int)$row['used'] === 1) { $pdo->rollBack(); throw new RuntimeException('submit_run_already_used'); }
        if ((int)$row['expires_ms'] < $now) { $pdo->rollBack(); throw new RuntimeException('submit_run_expired'); }

        $stmt = $pdo->prepare('UPDATE game_runs SET used = 1, submitted_ms = :submitted_ms WHERE id = :id AND used = 0');
        $stmt->execute([':submitted_ms' => $now, ':id' => (int)$row['id']]);
        if ($stmt->rowCount() !== 1) { $pdo->rollBack(); throw new RuntimeException('submit_run_already_used'); }
        $pdo->commit();

        return [
            'sqlId' => (int)$row['id'],
            'runId' => (string)$row['run_public_id'],
            'nonce' => (string)$row['nonce'],
            'tickSalt' => (string)$row['tick_salt'],
            'seed' => (string)($row['run_seed'] ?? ''),
            'seedHash' => (string)($row['seed_hash'] ?? ''),
            'clientSeedHash' => (string)($row['client_seed_hash'] ?? ''),
            'startChainHash' => (string)($row['start_chain_hash'] ?? ''),
            'clientStartedAt' => (int)($row['client_started_ms'] ?? 0),
            'serverProof' => (string)$row['server_proof'],
            'sessionId' => (string)($row['session_public_id'] ?? ''),
            'playerId' => (string)($row['player_public_id'] ?? ''),
            'mode' => bc_sql_clean_mode((string)($row['mode'] ?? 'arcade')),
            'clientVersion' => (string)($row['client_version'] ?? 'unknown'),
            'ipHash' => (string)($row['ip_hash'] ?? ''),
            'userAgentHash' => (string)($row['user_agent_hash'] ?? ''),
            'startedAt' => (int)$row['started_ms'],
            'expiresAt' => (int)$row['expires_ms'],
            'used' => true,
            'submittedAt' => $now,
            'pingSummary' => bc_sql_run_ping_summary((int)$row['id']),
            'debug' => ((int)$row['debug']) === 1,
        ];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

function bc_sql_server_badge_candidates(array $profile, array $score): array
{
    $stats = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];
    $metrics = [
        'xp' => max((int)($profile['totalXp'] ?? 0), (int)($stats['lifetimeXp'] ?? 0)),
        'level' => max((int)($profile['level'] ?? 1), (int)($stats['highestLevel'] ?? 1)),
        'buds' => max((int)($stats['totalBuds'] ?? 0), (int)($score['buds'] ?? 0)),
        'kills' => max((int)($stats['totalKills'] ?? 0), (int)($score['kills'] ?? 0)),
        'combo' => max((int)($stats['bestCombo'] ?? 0), (int)($score['combo'] ?? 0)),
    ];

    $rules = [
        'BADGE_XP_001' => ['xp', 1],
        'BADGE_XP_002' => ['xp', 100],
        'BADGE_XP_003' => ['xp', 250],
        'BADGE_XP_004' => ['xp', 500],
        'BADGE_XP_005' => ['xp', 1000],
        'BADGE_XP_006' => ['xp', 2500],
        'BADGE_XP_007' => ['xp', 5000],
        'BADGE_XP_008' => ['xp', 10000],
        'BADGE_XP_009' => ['xp', 25000],
        'BADGE_XP_010' => ['xp', 50000],
        'BADGE_XP_011' => ['xp', 75000],
        'BADGE_XP_012' => ['xp', 100000],
        'BADGE_XP_013' => ['xp', 150000],
        'BADGE_XP_014' => ['xp', 250000],
        'BADGE_XP_015' => ['xp', 500000],
        'BADGE_LEVEL_016' => ['level', 2],
        'BADGE_LEVEL_017' => ['level', 5],
        'BADGE_LEVEL_018' => ['level', 10],
        'BADGE_LEVEL_019' => ['level', 15],
        'BADGE_LEVEL_020' => ['level', 20],
        'BADGE_LEVEL_021' => ['level', 25],
        'BADGE_LEVEL_022' => ['level', 30],
        'BADGE_LEVEL_023' => ['level', 40],
        'BADGE_LEVEL_024' => ['level', 50],
        'BADGE_LEVEL_025' => ['level', 60],
        'BADGE_LEVEL_026' => ['level', 70],
        'BADGE_LEVEL_027' => ['level', 80],
        'BADGE_LEVEL_028' => ['level', 90],
        'BADGE_LEVEL_029' => ['level', 100],
        'BADGE_CATCH_039' => ['buds', 100],
        'BADGE_CATCH_040' => ['buds', 500],
        'BADGE_CATCH_041' => ['buds', 1000],
        'BADGE_CATCH_042' => ['buds', 2500],
        'BADGE_COMBO_046' => ['combo', 5],
        'BADGE_COMBO_047' => ['combo', 10],
        'BADGE_COMBO_048' => ['combo', 25],
        'BADGE_COMBO_049' => ['combo', 50],
        'BADGE_COMBO_050' => ['combo', 75],
        'BADGE_COMBO_051' => ['combo', 100],
        'BADGE_PEST_056' => ['kills', 10],
        'BADGE_PEST_057' => ['kills', 50],
        'BADGE_PEST_058' => ['kills', 100],
        'BADGE_PEST_060' => ['kills', 500],
    ];

    $eligible = [];
    foreach ($rules as $key => [$metric, $threshold]) {
        if (($metrics[$metric] ?? 0) >= $threshold) $eligible[] = $key;
    }
    return $eligible;
}

function bc_sql_award_server_badges(PDO $pdo, string $playerId, array &$profile, array $score, ?int $runSqlId = null): array
{
    if (!bc_is_server_player_id($playerId)) return ['awarded' => [], 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0]];
    $candidateKeys = bc_sql_server_badge_candidates($profile, $score);
    if (!$candidateKeys) return ['awarded' => [], 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0]];

    try {
        $placeholders = [];
        $params = [];
        foreach (array_values(array_unique($candidateKeys)) as $idx => $key) {
            $ph = ':badge_' . $idx;
            $placeholders[] = $ph;
            $params[$ph] = $key;
        }
        $stmt = $pdo->prepare(
            'SELECT id, badge_key, badge_name, xp_reward, seeds_reward, terps_reward
             FROM badges
             WHERE is_active = 1 AND badge_key IN (' . implode(', ', $placeholders) . ')'
        );
        $stmt->execute($params);
        $badges = $stmt->fetchAll() ?: [];
        if (!$badges) return ['awarded' => [], 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0]];

        $now = bc_now_ms();
        $insert = $pdo->prepare(
            'INSERT IGNORE INTO player_badges (player_public_id, badge_id, run_id, unlocked_ms)
             VALUES (:player_id, :badge_id, :run_id, :unlocked_ms)'
        );
        $awarded = [];
        $rewardTotals = ['xp' => 0, 'seeds' => 0, 'terps' => 0];
        foreach ($badges as $badge) {
            $insert->execute([
                ':player_id' => $playerId,
                ':badge_id' => (int)$badge['id'],
                ':run_id' => $runSqlId ?: null,
                ':unlocked_ms' => $now,
            ]);
            if ($insert->rowCount() <= 0) continue;
            $entry = [
                'id' => (string)$badge['badge_key'],
                'title' => (string)$badge['badge_name'],
                'verified' => true,
                'unlockedAt' => $now,
            ];
            $awarded[] = $entry;
            $rewardTotals['xp'] += (int)($badge['xp_reward'] ?? 0);
            $rewardTotals['seeds'] += (int)($badge['seeds_reward'] ?? 0);
            $rewardTotals['terps'] += (int)($badge['terps_reward'] ?? 0);
        }

        if ($awarded) {
            $profile['badges'] = is_array($profile['badges'] ?? null) ? $profile['badges'] : [];
            $profile['badges']['unlockedVerified'] = is_array($profile['badges']['unlockedVerified'] ?? null) ? $profile['badges']['unlockedVerified'] : [];
            foreach ($awarded as $badge) {
                if (!in_array($badge['id'], $profile['badges']['unlockedVerified'], true)) {
                    $profile['badges']['unlockedVerified'][] = $badge['id'];
                }
            }
            $profile['badges']['lastUnlocks'] = $awarded;
            $profile['badges']['badgeRewards'] = is_array($profile['badges']['badgeRewards'] ?? null) ? $profile['badges']['badgeRewards'] : ['xp' => 0, 'seeds' => 0, 'terps' => 0];
            foreach ($rewardTotals as $k => $v) {
                $profile['badges']['badgeRewards'][$k] = max(0, (int)($profile['badges']['badgeRewards'][$k] ?? 0) + $v);
            }
        }
        return ['awarded' => $awarded, 'rewards' => $rewardTotals];
    } catch (Throwable $e) {
        bc_log_security('sql_badge_award_failed', ['message' => $e->getMessage(), 'playerIdHash' => hash('sha256', $playerId)]);
        return ['awarded' => [], 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0]];
    }
}

function bc_sql_apply_run_progression(string $playerId, array $score, int $serverScore, ?PDO $pdo = null, ?int $runSqlId = null): array
{
    if (!bc_is_server_player_id($playerId)) {
        return ['ok' => false, 'rewards' => ['xp' => 0, 'seeds' => 0, 'terps' => 0], 'profile' => null];
    }

    $pdo = $pdo ?: bc_sql_db();
    $rewards = bc_run_progression_rewards($score, $serverScore);
    $lockClause = $pdo->inTransaction() ? ' FOR UPDATE' : '';
    $stmt = $pdo->prepare(
        'SELECT public_id, player_name, player_tag, is_guest, account_status, trust_score, is_persistent, level, xp, total_xp, seeds, terps, best_score, total_runs, aborted_runs, total_play_ms, total_buds, total_kills, profile_json
         FROM players WHERE public_id = :public_id LIMIT 1' . $lockClause
    );
    $stmt->execute([':public_id' => $playerId]);
    $row = $stmt->fetch();
    $profile = $row ? bc_sql_player_profile_from_row($row) : bc_default_player_profile($playerId, hash('sha256', $playerId), (string)($score['playerName'] ?? 'Grower'), '0000');

    $oldLevel = (int)($profile['level'] ?? 1);
    $progress = bc_normalize_account_progress($oldLevel, (int)($profile['xp'] ?? 0) + (int)$rewards['xp']);
    $profile['level'] = $progress['level'];
    $profile['xp'] = $progress['xp'];
    $profile['xpNext'] = $progress['xpNext'];
    $profile['totalXp'] = (int)($profile['totalXp'] ?? 0) + (int)$rewards['xp'];
    $profile['seeds'] = (int)($profile['seeds'] ?? 0) + (int)$rewards['seeds'];
    $profile['terps'] = (int)($profile['terps'] ?? 0) + (int)$rewards['terps'];
    $profile['stats'] = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];
    $profile['stats']['totalRuns'] = (int)($profile['stats']['totalRuns'] ?? 0) + 1;
    $profile['isPersistent'] = true;
    $profile['trustScore'] = max((int)($profile['trustScore'] ?? 0), 5);
    $profile['stats']['totalScore'] = (int)($profile['stats']['totalScore'] ?? 0) + $serverScore;
    $profile['stats']['bestScore'] = max((int)($profile['stats']['bestScore'] ?? 0), $serverScore);
    $profile['stats']['totalKills'] = (int)($profile['stats']['totalKills'] ?? 0) + (int)($score['kills'] ?? 0);
    $profile['stats']['totalBuds'] = (int)($profile['stats']['totalBuds'] ?? 0) + (int)($score['buds'] ?? 0);
    $profile['stats']['bestCombo'] = max((int)($profile['stats']['bestCombo'] ?? 0), (int)($score['combo'] ?? 0));
    $profile['stats']['playtimeMs'] = (int)($profile['stats']['playtimeMs'] ?? 0) + (int)($score['timeMs'] ?? 0);
    $profile['stats']['lifetimeXp'] = (int)$profile['totalXp'];
    $profile['stats']['highestLevel'] = max((int)($profile['stats']['highestLevel'] ?? 1), (int)$profile['level']);
    $profile['unlocks'] = bc_merge_progression_unlocks(is_array($profile['unlocks'] ?? null) ? $profile['unlocks'] : [], (int)$profile['level']);
    $profile['progress'] = is_array($profile['progress'] ?? null) ? $profile['progress'] : [];
    $profile['progress']['lastRunRewards'] = $rewards;
    $profile['progress']['lastRunScore'] = $serverScore;
    $profile['progress']['lastRunAt'] = bc_now_ms();
    $profile['lastRunAt'] = bc_now_ms();
    $profile['progress']['levelUpsLastRun'] = max(0, (int)$profile['level'] - $oldLevel);

    if (($score['mode'] ?? '') === 'campaign') {
        $serverMission = function_exists('bc_campaign_mission_result') ? bc_campaign_mission_result($score) : ['success' => !empty($score['missionSuccess']), 'stars' => (int)($score['missionStars'] ?? 0)];
        $score['missionSuccess'] = !empty($serverMission['success']);
        $score['missionStars'] = max(0, min(3, (int)($serverMission['stars'] ?? 0)));
        $currentCampaign = max(1, min(130, (int)($profile['progress']['campaignLevel'] ?? 1)));
        $submittedCampaign = max(1, min(130, (int)($score['campaignLevel'] ?? $currentCampaign)));
        $stars = max(0, min(3, (int)($score['missionStars'] ?? 0)));
        $campaignStars = is_array($profile['progress']['campaignStars'] ?? null) ? $profile['progress']['campaignStars'] : [];
        $campaignStars[(string)$submittedCampaign] = max((int)($campaignStars[(string)$submittedCampaign] ?? 0), $stars);
        $profile['progress']['campaignStars'] = $campaignStars;
        $profile['progress']['lastCampaignLevel'] = $submittedCampaign;
        $profile['progress']['lastCampaignStars'] = $stars;

        if (!empty($score['missionSuccess']) && $submittedCampaign >= $currentCampaign) {
            $profile['progress']['campaignLevel'] = min(130, $submittedCampaign + 1);
            $profile['progress']['campaignCompleted'] = $submittedCampaign >= 130;
        }

        $profile['unlocks'] = is_array($profile['unlocks'] ?? null) ? $profile['unlocks'] : [];
        foreach (['weapons', 'passives', 'actives', 'drones', 'events', 'skins', 'uiThemes'] as $bucket) {
            $profile['unlocks'][$bucket] = is_array($profile['unlocks'][$bucket] ?? null) ? $profile['unlocks'][$bucket] : [];
        }
        if (($profile['progress']['campaignLevel'] ?? 1) >= 10 && !in_array('storm_control_protocol', $profile['unlocks']['events'], true)) {
            $profile['unlocks']['events'][] = 'storm_control_protocol';
        }
        if (($profile['progress']['campaignLevel'] ?? 1) >= 25 && !in_array('storm_lattice', $profile['unlocks']['passives'], true)) {
            $profile['unlocks']['passives'][] = 'storm_lattice';
        }
        if (($profile['progress']['campaignLevel'] ?? 1) >= 50 && !in_array('protocol_drone', $profile['unlocks']['drones'], true)) {
            $profile['unlocks']['drones'][] = 'protocol_drone';
        }
        if (($profile['progress']['campaignLevel'] ?? 1) >= 75 && !in_array('tempest_skin', $profile['unlocks']['skins'], true)) {
            $profile['unlocks']['skins'][] = 'tempest_skin';
        }
    }

    $badgeAward = bc_sql_award_server_badges($pdo, $playerId, $profile, $score, $runSqlId);
    $badgeRewards = is_array($badgeAward['rewards'] ?? null) ? $badgeAward['rewards'] : ['xp' => 0, 'seeds' => 0, 'terps' => 0];
    if (((int)($badgeRewards['xp'] ?? 0) + (int)($badgeRewards['seeds'] ?? 0) + (int)($badgeRewards['terps'] ?? 0)) > 0) {
        $progress = bc_normalize_account_progress((int)($profile['level'] ?? 1), (int)($profile['xp'] ?? 0) + (int)($badgeRewards['xp'] ?? 0));
        $profile['level'] = $progress['level'];
        $profile['xp'] = $progress['xp'];
        $profile['xpNext'] = $progress['xpNext'];
        $profile['totalXp'] = (int)($profile['totalXp'] ?? 0) + (int)($badgeRewards['xp'] ?? 0);
        $profile['seeds'] = (int)($profile['seeds'] ?? 0) + (int)($badgeRewards['seeds'] ?? 0);
        $profile['terps'] = (int)($profile['terps'] ?? 0) + (int)($badgeRewards['terps'] ?? 0);
        $profile['stats']['lifetimeXp'] = (int)$profile['totalXp'];
        $profile['stats']['highestLevel'] = max((int)($profile['stats']['highestLevel'] ?? 1), (int)$profile['level']);
        $profile['unlocks'] = bc_merge_progression_unlocks(is_array($profile['unlocks'] ?? null) ? $profile['unlocks'] : [], (int)$profile['level']);
    }
    $profile['progress']['lastBadgeUnlocks'] = $badgeAward['awarded'] ?? [];
    $profile['progress']['lastBadgeRewards'] = $badgeRewards;

    $profile['updatedAt'] = bc_now_ms();
    $profile['lastSeenAt'] = bc_now_ms();

    bc_sql_upsert_player_profile($profile);
    try {
        $stmt = bc_sql_db()->prepare('UPDATE players SET is_persistent = 1, trust_score = GREATEST(trust_score, 5), last_run_at = NOW() WHERE public_id = :player_id');
        $stmt->execute([':player_id' => $playerId]);
    } catch (Throwable $e) {
        bc_log_security('sql_player_persist_mark_failed', ['message' => $e->getMessage()]);
    }
    $totalRewards = [
        'xp' => (int)($rewards['xp'] ?? 0) + (int)($badgeRewards['xp'] ?? 0),
        'seeds' => (int)($rewards['seeds'] ?? 0) + (int)($badgeRewards['seeds'] ?? 0),
        'terps' => (int)($rewards['terps'] ?? 0) + (int)($badgeRewards['terps'] ?? 0),
    ];
    return ['ok' => true, 'rewards' => $totalRewards, 'runRewards' => $rewards, 'badgeRewards' => $badgeRewards, 'badgesAwarded' => $badgeAward['awarded'] ?? [], 'profile' => bc_public_player_profile($profile)];
}

function bc_sql_submit_highscore(array $payload): array
{
    bc_require_submit_client_version($payload);
    if (!empty($payload['localOnly']) || !empty($payload['offlineLocal'])) {
        bc_log_security('sql_offline_local_submit_rejected', ['clientVersion' => bc_client_version_value($payload)]);
        return bc_highscore_soft_reject_payload(
            'Offline/local runs cannot be published globally; keep this score in the local queue.',
            'offline_local_not_publishable'
        );
    }
    $score = bc_normalize_score_payload($payload);
    $auth = bc_global_submit_auth_status($payload, $score['playerId']);
    if (empty($auth['ok'])) {
        bc_log_security('sql_global_submit_rejected_unbound', [
            'reason' => (string)($auth['code'] ?? 'bound_account_required'),
            'playerIdHash' => $score['playerId'] !== '' ? hash('sha256', $score['playerId']) : '',
        ]);
        return bc_highscore_soft_reject_payload(
            'Global highscores require a bound, logged-in account; score was kept local.',
            'bound_account_required',
            ['localOnly' => true, 'reason' => (string)($auth['code'] ?? 'bound_account_required')]
        );
    }
    if ($score['runId'] === '' || $score['nonce'] === '') {
        bc_log_security('sql_submit_without_run');
        return bc_highscore_soft_reject_payload(
            'Missing run token; score was kept local instead of being published globally.',
            'missing_run_token'
        );
    }
    try {
        $run = bc_sql_find_and_consume_run($score['runId'], $score['nonce']);
    } catch (RuntimeException $e) {
        $code = $e->getMessage();
        if (str_starts_with($code, 'submit_')) {
            bc_log_security('sql_submit_run_rejected', ['code' => $code, 'runIdHash' => hash('sha256', $score['runId'])]);
            return bc_highscore_soft_reject_payload(
                'Run token was not accepted for global publication; score was kept local.',
                $code,
                ['rejected' => true]
            );
        }
        throw $e;
    }
    $check = bc_anticheat_validate($score, $run);
    if (!$check['ok']) {
        bc_log_security('sql_anticheat_reject', ['runId' => $score['runId'], 'flags' => $check['flags']]);
        return bc_highscore_soft_reject_payload(
            'Score rejected by anti-cheat; it was not published globally.',
            'anticheat_reject',
            ['rejected' => true, 'flags' => $check['flags']]
        );
    }

    // 1.9.8 hotfix-r26: server ceiling + min-clamp; same logic as api.php
    $serverCeiling = bc_calculate_server_score($score);
    $clientScoreRaw = max(0, (int)$score['score']);
    $serverScore = min($clientScoreRaw, $serverCeiling);
    $scoreCompare = bc_compare_client_server_score($clientScoreRaw, $serverCeiling);
    // Security flags now include score_ceiling_exceeded variants.
    $securityFlags = array_values(array_unique(array_merge(
        $check['flags'] ?? [],
        $scoreCompare['flags'] ?? []
    )));
    $scoreAuditFlags = array_values(array_unique($scoreCompare['flags'] ?? []));
    $risk = (int)($check['risk'] ?? 0);

    if (in_array('score_ceiling_exceeded_critical', $securityFlags, true)) {
        bc_log_security('sql_score_ceiling_critical_reject', [
            'runId' => $score['runId'],
            'clientScore' => $clientScoreRaw,
            'serverCeiling' => $serverCeiling,
        ]);
        return bc_highscore_soft_reject_payload(
            'Score exceeds server ceiling and was not published globally.',
            'score_ceiling_exceeded_critical',
            ['rejected' => true, 'flags' => $securityFlags, 'serverCeiling' => $serverCeiling, 'clientScore' => $clientScoreRaw]
        );
    }

    if ($risk > 0) {
        bc_log_security('sql_anticheat_flagged_not_published', ['runId' => $score['runId'], 'risk' => $risk, 'flags' => $securityFlags]);
        return bc_highscore_soft_reject_payload(
            'Score was flagged by anti-cheat and was not published globally.',
            'anticheat_flagged_not_publishable',
            ['rejected' => true, 'flags' => $securityFlags, 'risk' => $risk]
        );
    }
    $valid = !empty($check['ok']);
    $status = 'valid';
    $durationForMetrics = max(1.0, (float)(($check['durationMs'] ?? $score['timeMs'] ?? 1000)) / 1000.0);
    $submitMetrics = [
        'schema' => 'submit-plausibility-v1.3.10',
        'scorePerSecond' => round((float)$serverScore / $durationForMetrics, 3),
        'clientScorePerSecond' => round((float)$score['score'] / $durationForMetrics, 3),
        'killsPerSecond' => round((float)$score['kills'] / $durationForMetrics, 3),
        'budsPerSecond' => round((float)$score['buds'] / $durationForMetrics, 3),
        'comboPerSecond' => round((float)$score['combo'] / $durationForMetrics, 3),
        'shotsPerSecond' => round((float)($score['shotsFired'] ?? 0) / $durationForMetrics, 3),
        'level' => (int)$score['level'],
        'durationMs' => (int)($check['durationMs'] ?? $score['timeMs'] ?? 0),
        'serverDurationMs' => (int)($check['serverDurationMs'] ?? 0),
        'pingSummary' => is_array($run['pingSummary'] ?? null) ? $run['pingSummary'] : [],
        'daily' => is_array($score['dailyMetrics'] ?? null) && !empty($score['dailyMetrics']) ? $score['dailyMetrics'] : [],
        'flags' => $securityFlags,
        'scoreAuditFlags' => $scoreAuditFlags,
        'scoreAuditOnly' => true,
    ];
    $submitChainHash = bc_hmac([
        'runId' => $score['runId'],
        'nonce' => $score['nonce'],
        'seedHash' => $score['seedHash'] ?: bc_anticheat_seed_hash((string)($score['seed'] ?? '')),
        'serverProof' => $score['serverProof'] ?? '',
        'serverScore' => $serverScore,
        'metrics' => $submitMetrics,
    ], (string)($GLOBALS['BC_CONFIG']['secret'] ?? ''));

    $entry = [
        'id' => bc_random_hex(10),
        'playerId' => $score['playerId'],
        'playerName' => $score['playerName'],
        'mode' => $score['mode'] ?: ($run['mode'] ?? 'arcade'),
        'score' => $serverScore,
        'clientScore' => $score['score'],
        'buds' => $score['buds'],
        'kills' => $score['kills'],
        'level' => $score['level'],
        'combo' => $score['combo'],
        'timeMs' => $check['durationMs'] ?? $score['timeMs'],
        'serverDurationMs' => $check['serverDurationMs'] ?? null,
        'clientVersion' => $score['clientVersion'],
        'flags' => $securityFlags,
        'risk' => $risk,
        'scoreCompare' => ['diff' => $scoreCompare['diff'] ?? 0, 'ratio' => $scoreCompare['ratio'] ?? 0, 'flags' => $scoreAuditFlags, 'auditOnly' => true],
        'metrics' => $submitMetrics,
        'submitChainHash' => $submitChainHash,
        'createdAt' => bc_now_ms(),
        'createdIso' => date('c'),
        'runIdHash' => hash('sha256', $score['runId']),
        'ipHash' => bc_client_ip_hash(),
    ];

    $pdo = bc_sql_db();
    $pdo->beginTransaction();
    try {
        $durationMs = (int)($entry['serverDurationMs'] ?? $entry['timeMs'] ?? 0);
        $runUpdateSet = [
            'score = :score',
            'client_score = :client_score',
            'level_reached = :level',
            'buds_collected = :buds',
            'pests_killed = :kills',
            'combo_max = :combo',
            'client_duration_ms = :client_duration_ms',
            'server_duration_ms = :server_duration_ms',
            'valid_score = :valid_score',
            'anticheat_status = :status',
            'anticheat_flags = :flags',
        ];
        $runUpdateParams = [
            ':score' => $serverScore,
            ':client_score' => (int)$score['score'],
            ':level' => (int)$score['level'],
            ':buds' => (int)$score['buds'],
            ':kills' => (int)$score['kills'],
            ':combo' => (int)$score['combo'],
            ':client_duration_ms' => (int)$score['timeMs'],
            ':server_duration_ms' => $durationMs,
            ':valid_score' => $valid ? 1 : 0,
            ':status' => $status,
            ':flags' => bc_sql_json($securityFlags),
            ':id' => (int)$run['sqlId'],
        ];
        if (bc_sql_table_has_column('game_runs', 'submit_chain_hash')) {
            $runUpdateSet[] = 'submit_chain_hash = :submit_chain_hash';
            $runUpdateParams[':submit_chain_hash'] = $submitChainHash;
        }
        if (bc_sql_table_has_column('game_runs', 'submit_metrics_json')) {
            $runUpdateSet[] = 'submit_metrics_json = :submit_metrics_json';
            $runUpdateParams[':submit_metrics_json'] = bc_sql_json($submitMetrics);
        }
        if (bc_sql_table_has_column('game_runs', 'daily_metrics_json')) {
            $runUpdateSet[] = 'daily_metrics_json = :daily_metrics_json';
            $runUpdateParams[':daily_metrics_json'] = bc_sql_json(!empty($score['dailyMetrics']) ? $score['dailyMetrics'] : []);
        }
        $stmt = $pdo->prepare('UPDATE game_runs SET ' . implode(', ', $runUpdateSet) . ' WHERE id = :id');
        $stmt->execute($runUpdateParams);

        if ($valid) {
            $stmt = $pdo->prepare(
                'INSERT INTO highscores
                 (run_id, player_public_id, player_name, player_tag, mode, score, client_score, level_reached, duration_ms, buds_collected, pests_killed, combo_max, anticheat_status, flags_json, client_version, created_ms)
                 VALUES
                 (:run_id, :player_id, :player_name, :player_tag, :mode, :score, :client_score, :level, :duration_ms, :buds, :kills, :combo, :status, :flags, :client_version, :created_ms)'
            );
            $stmt->execute([
                ':run_id' => (int)$run['sqlId'],
                ':player_id' => $score['playerId'] ?: null,
                ':player_name' => $score['playerName'],
                ':player_tag' => null,
                ':mode' => $entry['mode'],
                ':score' => $serverScore,
                ':client_score' => (int)$score['score'],
                ':level' => (int)$score['level'],
                ':duration_ms' => $durationMs,
                ':buds' => (int)$score['buds'],
                ':kills' => (int)$score['kills'],
                ':combo' => (int)$score['combo'],
                ':status' => $status,
                ':flags' => bc_sql_json($securityFlags),
                ':client_version' => $score['clientVersion'],
                ':created_ms' => $entry['createdAt'],
            ]);

            $maxEntries = max(1, min(100, (int)(($GLOBALS['BC_CONFIG']['highscores']['max_entries_per_mode'] ?? 100))));
            $trim = $pdo->prepare(
                'DELETE FROM highscores
                 WHERE mode = :mode
                   AND id NOT IN (
                     SELECT id FROM (
                       SELECT id FROM highscores
                       WHERE mode = :mode2
                       ORDER BY score DESC, created_at ASC
                       LIMIT ' . $maxEntries . '
                     ) keepers
                   )'
            );
            $trim->execute([':mode' => $entry['mode'], ':mode2' => $entry['mode']]);

            $progression = bc_sql_apply_run_progression($score['playerId'], $score, $serverScore, $pdo, (int)$run['sqlId']);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }

    $rank = 0;
    $rankStmt = bc_sql_db()->prepare(
        "SELECT id, run_id FROM highscores WHERE mode = :mode AND anticheat_status = 'valid' ORDER BY score DESC, created_at ASC LIMIT 100"
    );
    $rankStmt->execute([':mode' => $entry['mode']]);
    foreach ($rankStmt->fetchAll() as $idx => $row) {
        if ((int)($row['run_id'] ?? 0) === (int)$run['sqlId']) {
            $rank = $idx + 1;
            break;
        }
    }
    $entry['rank'] = $rank;
    $entry['inTop100'] = $rank > 0 && $rank <= 100;

    bc_sql_log_event('score', 'score_accepted', $score['playerId'], (string)($run['sessionId'] ?? ''), (string)$run['runId'], ['mode' => $entry['mode'], 'score' => $entry['score'], 'risk' => $risk, 'badges' => $progression['badgesAwarded'] ?? []]);
    return ['ok' => true, 'accepted' => true, 'entry' => $entry, 'rank' => $rank, 'inTop100' => $entry['inTop100'], 'rewards' => $progression['rewards'] ?? ['xp' => 0, 'seeds' => 0, 'terps' => 0], 'profile' => $progression['profile'] ?? null, 'badgesAwarded' => $progression['badgesAwarded'] ?? []];
}


function bc_sql_json_highscore_display_fallback(string $mode, int $limit, string $period = 'all'): array
{
    if (!function_exists('bc_storage_read')) return [];
    $mode = function_exists('bc_canonical_score_mode') ? bc_canonical_score_mode($mode) : $mode;
    $period = function_exists('bc_score_period') ? bc_score_period($period) : 'all';
    $periodStartMs = function_exists('bc_score_period_start_ms') ? bc_score_period_start_ms($period) : 0;
    $equivalentModes = function_exists('bc_score_mode_equivalent_modes') ? bc_score_mode_equivalent_modes($mode) : [$mode];
    $scores = bc_storage_read('scores');
    $items = [];
    foreach (($scores['items'] ?? []) as $row) {
        if (!is_array($row)) continue;
        $rowMode = (string)($row['mode'] ?? $row['scoreMode'] ?? $row['runtimeMode'] ?? '');
        if ($rowMode === '' && $mode === 'classic_desktop') $rowMode = 'arcade';
        if (!in_array($rowMode, $equivalentModes, true)) continue;
        $createdMs = (int)($row['createdAt'] ?? $row['created_ms'] ?? $row['submittedAt'] ?? 0);
        if ($periodStartMs > 0 && $createdMs > 0 && $createdMs < $periodStartMs) continue;
        if (!empty($row['hidden'])) continue;
        $items[] = [
            'playerId' => (string)($row['playerId'] ?? $row['player_public_id'] ?? $row['playerPublicId'] ?? ''),
            'playerName' => (string)($row['playerName'] ?? $row['player_name'] ?? $row['name'] ?? 'Grower'),
            'playerTag' => (string)($row['playerTag'] ?? $row['player_tag'] ?? ''),
            'mode' => $mode,
            'score' => (int)($row['score'] ?? $row['serverScore'] ?? $row['clientScore'] ?? 0),
            'clientScore' => (int)($row['clientScore'] ?? $row['client_score'] ?? $row['score'] ?? 0),
            'level' => (int)($row['level'] ?? $row['levelReached'] ?? $row['level_reached'] ?? 0),
            'timeMs' => (int)($row['timeMs'] ?? $row['durationMs'] ?? $row['duration_ms'] ?? 0),
            'buds' => (int)($row['buds'] ?? $row['budsCollected'] ?? $row['buds_collected'] ?? $row['scoreBuds'] ?? 0),
            'kills' => (int)($row['kills'] ?? $row['pestsKilled'] ?? $row['pests_killed'] ?? $row['enemiesKilled'] ?? 0),
            'combo' => (int)($row['combo'] ?? $row['comboMax'] ?? $row['combo_max'] ?? 0),
            'anticheatStatus' => (string)($row['anticheatStatus'] ?? $row['anticheat_status'] ?? ''),
            'flags' => is_array($row['flags'] ?? null) ? $row['flags'] : [],
            'clientVersion' => (string)($row['clientVersion'] ?? $row['client_version'] ?? ''),
            'createdAt' => $createdMs,
            'createdIso' => (string)($row['createdIso'] ?? $row['created_at'] ?? ''),
            'source' => 'json_fallback',
        ];
    }
    usort($items, fn($a, $b) => (($b['score'] ?? 0) <=> ($a['score'] ?? 0)) ?: (($a['createdAt'] ?? 0) <=> ($b['createdAt'] ?? 0)));
    return array_slice($items, 0, max(1, $limit));
}

function bc_sql_highscore_top(string $mode, int $limit, string $period = 'all'): array
{
    $mode = bc_sql_clean_mode($mode);
    $period = function_exists('bc_score_period') ? bc_score_period($period) : 'all';
    $periodStartMs = function_exists('bc_score_period_start_ms') ? bc_score_period_start_ms($period) : 0;
    $limit = max(1, min($limit, (int)(($GLOBALS['BC_CONFIG']['highscores']['max_limit'] ?? 100))));
    $equivalentModes = function_exists('bc_score_mode_equivalent_modes') ? bc_score_mode_equivalent_modes($mode) : [$mode];
    $placeholders = [];
    $params = [];
    foreach (array_values($equivalentModes) as $idx => $modeValue) {
        $ph = ':mode' . $idx;
        $placeholders[] = $ph;
        $params[$ph] = $modeValue;
    }
    // r23: Hall-of-Flame read path intentionally mirrors the r19 working
    // display semantics. Do not couple the public board to bound account rows or
    // strict anticheat-status filtering here; current submit/write protection is
    // still enforced in bc_sql_submit_score()/api.php before new rows are stored.
    $stmt = bc_sql_db()->prepare(
        'SELECT player_public_id, player_name, player_tag, mode, score, client_score, level_reached, duration_ms, buds_collected, pests_killed, combo_max, anticheat_status, flags_json, client_version, created_ms, created_at
         FROM highscores
         WHERE mode IN (' . implode(', ', $placeholders) . ')
           AND (:periodStartMsZero = 0 OR created_ms >= :periodStartMsFilter)
         ORDER BY score DESC, created_at ASC
         LIMIT :limit'
    );
    foreach ($params as $ph => $value) {
        $stmt->bindValue($ph, $value, PDO::PARAM_STR);
    }
    $stmt->bindValue(':periodStartMsZero', $periodStartMs <= 0 ? 0 : 1, PDO::PARAM_INT);
    $stmt->bindValue(':periodStartMsFilter', $periodStartMs, PDO::PARAM_INT);
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->execute();
    $items = [];
    foreach ($stmt->fetchAll() as $row) {
        $items[] = [
            'playerId' => (string)($row['player_public_id'] ?? ''),
            'playerName' => (string)$row['player_name'],
            'playerTag' => (string)($row['player_tag'] ?? ''),
            'mode' => $mode,
            'score' => (int)$row['score'],
            'clientScore' => (int)$row['client_score'],
            'level' => (int)$row['level_reached'],
            'timeMs' => (int)$row['duration_ms'],
            'buds' => (int)$row['buds_collected'],
            'kills' => (int)$row['pests_killed'],
            'combo' => (int)$row['combo_max'],
            'anticheatStatus' => (string)$row['anticheat_status'],
            'flags' => bc_sql_decode($row['flags_json'] ?? null, []),
            'clientVersion' => (string)($row['client_version'] ?? ''),
            'createdAt' => (int)$row['created_ms'],
            'createdIso' => (string)$row['created_at'],
        ];
    }
    $fallbackUsed = false;
    if (count($items) === 0) {
        $jsonItems = bc_sql_json_highscore_display_fallback($mode, $limit, $period);
        if (count($jsonItems) > 0) {
            $items = $jsonItems;
            $fallbackUsed = true;
        }
    }
    return ['ok' => true, 'mode' => $mode, 'period' => $period, 'periodStartMs' => $periodStartMs, 'limit' => $limit, 'items' => $items, 'source' => $fallbackUsed ? 'json_fallback' : 'sql', 'fallbackUsed' => $fallbackUsed];
}


function bc_sql_public_player_profile_lookup(string $playerId): array
{
    $playerId = bc_clean_string($playerId, 96);
    if ($playerId === '') return ['ok' => false, 'error' => 'missing_player_id'];

    $cols = bc_sql_profile_select_columns();
    $stmt = bc_sql_db()->prepare("SELECT {$cols} FROM players WHERE public_id = :public_id AND account_status <> 'deleted' LIMIT 1");
    $stmt->execute([':public_id' => $playerId]);
    $row = $stmt->fetch();
    if (!$row) return ['ok' => false, 'error' => 'profile_not_found'];

    $profileRaw = bc_sql_player_profile_from_row($row);
    if (function_exists('bc_sql_apply_bound_account_public_flags')) {
        $profileRaw = bc_sql_apply_bound_account_public_flags($profileRaw);
    }
    $profile = bc_public_player_profile($profileRaw);

    $scoreStmt = bc_sql_db()->prepare(
        'SELECT mode, score, level_reached, duration_ms, buds_collected, pests_killed, combo_max, created_ms
         FROM highscores
         WHERE player_public_id = :player_id
         ORDER BY score DESC, created_at ASC
         LIMIT 8'
    );
    $scoreStmt->execute([':player_id' => $playerId]);
    $scores = [];
    foreach ($scoreStmt->fetchAll() as $scoreRow) {
        $scores[] = [
            'mode' => (string)($scoreRow['mode'] ?? ''),
            'score' => (int)($scoreRow['score'] ?? 0),
            'level' => (int)($scoreRow['level_reached'] ?? 0),
            'timeMs' => (int)($scoreRow['duration_ms'] ?? 0),
            'buds' => (int)($scoreRow['buds_collected'] ?? 0),
            'kills' => (int)($scoreRow['pests_killed'] ?? 0),
            'combo' => (int)($scoreRow['combo_max'] ?? 0),
            'createdAt' => (int)($scoreRow['created_ms'] ?? 0),
        ];
    }

    $badgeStmt = bc_sql_db()->prepare(
        'SELECT b.badge_key, b.badge_name, b.rarity, b.category, b.icon_path, pb.unlocked_ms
         FROM player_badges pb
         JOIN badges b ON b.id = pb.badge_id
         WHERE pb.player_public_id = :player_id AND b.is_active = 1
         ORDER BY pb.unlocked_ms DESC, b.id ASC
         LIMIT 36'
    );
    $badgeStmt->execute([':player_id' => $playerId]);
    $badgeRows = $badgeStmt->fetchAll() ?: [];
    $profile['badges'] = is_array($profile['badges'] ?? null) ? $profile['badges'] : [];
    $profile['badges']['unlockedVerified'] = array_values(array_map(fn($b) => (string)$b['badge_key'], $badgeRows));
    $profile['badges']['publicBadges'] = array_values(array_map(fn($b) => [
        'id' => (string)$b['badge_key'],
        'title' => (string)$b['badge_name'],
        'rarity' => strtolower((string)($b['rarity'] ?? 'common')),
        'category' => (string)($b['category'] ?? ''),
        'iconPath' => (string)($b['icon_path'] ?? ''),
        'unlockedAt' => (int)($b['unlocked_ms'] ?? 0),
    ], $badgeRows));
    $profile['stats'] = is_array($profile['stats'] ?? null) ? $profile['stats'] : [];
    if ($scores) {
        $best = $scores[0];
        $profile['stats']['bestScore'] = max((int)($profile['stats']['bestScore'] ?? 0), (int)$best['score']);
        $profile['stats']['bestCombo'] = max((int)($profile['stats']['bestCombo'] ?? 0), max(array_map(fn($r) => (int)($r['combo'] ?? 0), $scores)));
    }
    $profile['publicScores'] = $scores;
    $profile['publicView'] = true;

    return ['ok' => true, 'profile' => $profile];
}

function bc_sql_active_events(): array
{
    $now = bc_now_ms();
    $stmt = bc_sql_db()->prepare(
        'SELECT event_key, event_name, event_type, starts_ms, ends_ms, mode, payload_json
         FROM active_events
         WHERE is_active = 1 AND starts_ms <= :starts_now_ms AND ends_ms >= :ends_now_ms
         ORDER BY starts_ms ASC
         LIMIT 20'
    );
    $stmt->execute([
        ':starts_now_ms' => $now,
        ':ends_now_ms' => $now,
    ]);
    $items = [];
    foreach ($stmt->fetchAll() as $row) {
        $payload = bc_sql_decode($row['payload_json'] ?? null, []);
        $items[] = [
            'key' => (string)$row['event_key'],
            'eventKey' => (string)$row['event_key'],
            'name' => (string)$row['event_name'],
            'eventName' => (string)$row['event_name'],
            'type' => (string)$row['event_type'],
            'eventType' => (string)$row['event_type'],
            'startAt' => (int)$row['starts_ms'],
            'endAt' => (int)$row['ends_ms'],
            'mode' => (string)($row['mode'] ?? ''),
            'payload' => is_array($payload) ? $payload : [],
        ];
    }
    return ['ok' => true, 'items' => $items, 'nowMs' => $now];
}

function bc_sql_log_event(string $eventType, string $eventKey, string $playerId = '', string $sessionId = '', string $runId = '', array $payload = []): void
{
    if (!bc_sql_enabled()) return;
    $cfg = $GLOBALS['BC_CONFIG']['sql_logging'] ?? [];
    $dropKeys = $cfg['drop_event_keys'] ?? ['hover', 'mousemove', 'pointermove'];
    if (in_array($eventKey, $dropKeys, true) || in_array($eventType, $dropKeys, true)) return;

    try {
        $stmt = bc_sql_db()->prepare(
            'INSERT INTO game_events (session_public_id, player_public_id, run_public_id, event_type, event_key, payload_json, created_ms)
             VALUES (:session_id, :player_id, :run_id, :event_type, :event_key, :payload_json, :created_ms)'
        );
        $stmt->execute([
            ':session_id' => $sessionId ?: null,
            ':player_id' => $playerId ?: null,
            ':run_id' => $runId ?: null,
            ':event_type' => bc_clean_string($eventType, 64),
            ':event_key' => bc_clean_string($eventKey, 96),
            ':payload_json' => bc_sql_json($payload),
            ':created_ms' => bc_now_ms(),
        ]);
    } catch (Throwable $e) {
        // Logging darf Gameplay/API nicht blockieren.
        bc_log_security('sql_event_log_failed', ['message' => $e->getMessage()]);
    }
}

function bc_sql_handle_event_log(array $payload): array
{
    $events = is_array($payload['events'] ?? null) ? $payload['events'] : [$payload];
    $max = (int)(($GLOBALS['BC_CONFIG']['sql_logging']['max_events_per_request'] ?? 25));
    $events = array_slice($events, 0, max(1, min(25, $max)));
    $accepted = 0;
    foreach ($events as $event) {
        if (!is_array($event)) continue;
        bc_sql_log_event(
            bc_clean_string($event['eventType'] ?? $event['type'] ?? 'client', 64),
            bc_clean_string($event['eventKey'] ?? $event['key'] ?? 'unknown', 96),
            bc_clean_string($event['playerId'] ?? $payload['playerId'] ?? '', 96),
            bc_clean_string($event['sessionId'] ?? $payload['sessionId'] ?? '', 80),
            bc_clean_string($event['runId'] ?? $payload['runId'] ?? '', 64),
            is_array($event['payload'] ?? null) ? $event['payload'] : []
        );
        $accepted++;
    }
    return ['ok' => true, 'accepted' => $accepted];
}

function bc_sql_run_ping(array $payload): array
{
    $runId = bc_clean_string($payload['runId'] ?? '', 64);
    if ($runId === '') bc_error('Missing runId', 400);
    $now = bc_now_ms();
    $minMs = (int)(($GLOBALS['BC_CONFIG']['run_ping_min_seconds'] ?? 30) * 1000);
    $pdo = bc_sql_db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT id, last_ping_ms FROM game_runs WHERE run_public_id = :run_id AND used = 0 LIMIT 1 FOR UPDATE');
        $stmt->execute([':run_id' => $runId]);
        $row = $stmt->fetch();
        if (!$row) { $pdo->rollBack(); bc_error('Run not found', 404); }
        $last = (int)($row['last_ping_ms'] ?? 0);
        if ($last > 0 && ($now - $last) < $minMs) {
            $pdo->commit();
            return ['ok' => true, 'accepted' => false, 'throttled' => true, 'minMs' => $minMs];
        }

        $duration = bc_int($payload['clientDurationMs'] ?? $payload['durationMs'] ?? 0, 0, 7200000);
        $score = bc_int($payload['score'] ?? 0, 0, 999999999);
        $level = bc_int($payload['level'] ?? 0, 0, 999);
        $buds = bc_int($payload['buds'] ?? $payload['budsCollected'] ?? 0, 0, 9999999);
        $kills = bc_int($payload['kills'] ?? $payload['pestsKilled'] ?? 0, 0, 9999999);
        $combo = bc_int($payload['comboMax'] ?? $payload['combo'] ?? 0, 0, 999999);

        $stmt = $pdo->prepare('INSERT INTO run_pings (run_id, client_ticks, client_duration_ms, score, level_reached, buds_collected, pests_killed, combo_max, created_ms) VALUES (:run_id, :ticks, :duration, :score, :level, :buds, :kills, :combo, :created_ms)');
        $stmt->execute([
            ':run_id' => (int)$row['id'],
            ':ticks' => bc_int($payload['clientTicks'] ?? $payload['ticks'] ?? 0, 0, 100000000),
            ':duration' => $duration,
            ':score' => $score,
            ':level' => $level,
            ':buds' => $buds,
            ':kills' => $kills,
            ':combo' => $combo,
            ':created_ms' => $now,
        ]);
        $stmt = $pdo->prepare('UPDATE game_runs SET last_ping_ms = :last_ping_ms, client_duration_ms = GREATEST(client_duration_ms, :duration), score = GREATEST(score, :score), level_reached = GREATEST(level_reached, :level), buds_collected = GREATEST(buds_collected, :buds), pests_killed = GREATEST(pests_killed, :kills), combo_max = GREATEST(combo_max, :combo) WHERE id = :id');
        $stmt->execute([':last_ping_ms' => $now, ':duration' => $duration, ':score' => $score, ':level' => $level, ':buds' => $buds, ':kills' => $kills, ':combo' => $combo, ':id' => (int)$row['id']]);
        $pdo->commit();
        return ['ok' => true, 'accepted' => true, 'throttled' => false];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}

function bc_sql_abort_run(array $payload): array
{
    $runId = bc_clean_string($payload['runId'] ?? '', 64);
    $nonce = bc_clean_string($payload['nonce'] ?? '', 96);
    if ($runId === '' || $nonce === '') bc_error('Missing run token', 400);

    $now = bc_now_ms();
    $minMs = (int)($GLOBALS['BC_CONFIG']['abandoned_run_min_ms'] ?? 20000);
    $pdo = bc_sql_db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT id, run_public_id, nonce, player_public_id, session_public_id, started_ms, client_duration_ms, used FROM game_runs WHERE run_public_id = :run_id LIMIT 1 FOR UPDATE');
        $stmt->execute([':run_id' => $runId]);
        $run = $stmt->fetch();
        if (!$run) { $pdo->rollBack(); bc_error('Run not found', 404); }
        if (!hash_equals((string)$run['nonce'], $nonce)) { $pdo->rollBack(); bc_error('Invalid run nonce', 403); }
        if ((int)$run['used'] === 1) { $pdo->commit(); return ['ok' => true, 'accepted' => false, 'alreadyClosed' => true]; }

        $clientDuration = bc_int($payload['clientDurationMs'] ?? $payload['durationMs'] ?? 0, 0, 7200000);
        $serverDuration = max(0, $now - (int)$run['started_ms']);
        $duration = max($clientDuration, (int)$run['client_duration_ms'], $serverDuration);
        $accepted = $duration >= $minMs;
        $playerId = (string)($run['player_public_id'] ?? '');

        $stmt = $pdo->prepare('UPDATE game_runs SET used = 1, abandoned = 1, ended_reason = :reason, ended_ms = :ended_ms, server_duration_ms = :server_duration_ms, client_duration_ms = GREATEST(client_duration_ms, :client_duration_ms), anticheat_status = :status WHERE id = :id');
        $stmt->execute([
            ':reason' => bc_clean_string($payload['reason'] ?? 'aborted', 32) ?: 'aborted',
            ':ended_ms' => $now,
            ':server_duration_ms' => $serverDuration,
            ':client_duration_ms' => $clientDuration,
            ':status' => $accepted ? 'abandoned' : 'abandoned_short',
            ':id' => (int)$run['id'],
        ]);

        if ($accepted && bc_is_server_player_id($playerId)) {
            $stmt = $pdo->prepare('UPDATE players SET aborted_runs = aborted_runs + 1, total_play_ms = total_play_ms + :duration_ms, is_persistent = GREATEST(is_persistent, 1), trust_score = GREATEST(trust_score, 1), last_run_at = NOW(), last_seen_at = NOW() WHERE public_id = :player_id');
            $stmt->execute([':duration_ms' => $duration, ':player_id' => $playerId]);
        }

        $pdo->commit();
        bc_sql_log_event('run', $accepted ? 'run_aborted' : 'run_aborted_short', $playerId, (string)($run['session_public_id'] ?? ''), $runId, ['durationMs' => $duration]);
        return ['ok' => true, 'accepted' => $accepted, 'abandoned' => true, 'durationMs' => $duration];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
}
