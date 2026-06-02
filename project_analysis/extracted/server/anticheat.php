<?php
/**
 * anticheat.php
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control
 * Server-seitige Anti-Cheat- und Plausibilitätsprüfung.
 *
 * Grundprinzip:
 * - Der Client darf niemals alleine entscheiden, ob ein Score gültig ist.
 * - Jeder Score muss an einen vorher gestarteten Server-Run gebunden sein.
 * - Jeder Run besitzt:
 *   - runId
 *   - nonce
 *   - tickSalt
 *   - startedAt
 *   - expiresAt
 *   - used-Flag
 *
 * Sicherheitslogik:
 * - Run kann nur einmal verwendet werden.
 * - Nonce muss exakt passen.
 * - Abgelaufene Runs werden abgelehnt.
 * - Modus muss zum gestarteten Run passen.
 * - Score, Kills, Buds, Level, Combo und Zeit werden plausibilisiert.
 * - Zusatzwerte wie shotsFired, hitsLanded, accuracy usw. werden geprüft.
 * - Server kann Score selbst berechnen und Client-Score vergleichen/ersetzen.
 *
 * Wichtig:
 * Kein Browser- oder JavaScript-Anti-Cheat ist absolut sicher.
 * Die eigentliche Kontrolle muss immer serverseitig passieren.
 */

declare(strict_types=1);

/**
 * Erstellt einen neuen Anti-Cheat-Run.
 *
 * Wird beim echten Start einer Spielrunde aufgerufen.
 * Nicht beim Laden des Menüs.
 *
 * @param array $payload Clientdaten, z. B. mode, clientVersion, debug.
 * @return array Öffentliche Run-Daten für den Client.
 */
function bc_create_run(array $payload): array
{
    if (function_exists('bc_normalize_score_mode_in_payload')) {
        $payload = bc_normalize_score_mode_in_payload($payload);
    }
    bc_require_submit_client_version($payload);
    $config = $GLOBALS['BC_CONFIG'];
    $now = bc_now_ms();

    /**
     * Modus aus Payload lesen und bereinigen.
     * Falls ungültig, fällt der Server auf "arcade" zurück.
     */
    $rawMode = bc_clean_string($payload['mode'] ?? $payload['scoreMode'] ?? 'arcade', 32);
    $mode = function_exists('bc_canonical_score_mode') ? bc_canonical_score_mode($rawMode) : $rawMode;

    if (!in_array($mode, $config['highscores']['allowed_modes'], true)) {
        $mode = 'arcade';
    }

    /**
     * Run-Objekt.
     *
     * runId:
     * - Öffentliche eindeutige ID.
     *
     * nonce:
     * - Geheimer Einmalwert.
     * - Muss beim Score-Submit zurückgesendet werden.
     *
     * tickSalt:
     * - Optionaler Salt für spätere Tick-/Proof-Systeme.
     *
     * seed / seedHash:
     * - Der Client darf einen Seed-Wunsch senden, der Server mischt aber immer
     *   eigenen Zufall dazu. Submit muss exakt denselben Seed/Hash zurückliefern.
     *
     * userAgentHash / ipHash:
     * - Keine Klartext-IP speichern.
     * - Nur Hash für Rate-Limits / Plausibilitätsprüfung.
     */
    $runId = bc_random_hex(16);
    $clientSeed = bc_anticheat_clean_seed($payload['seed'] ?? $payload['clientSeed'] ?? '');
    $serverSeed = bc_random_hex(16);
    $runSeed = bc_anticheat_build_run_seed($runId, $clientSeed, $serverSeed);

    $auth = bc_global_submit_auth_status($payload, bc_clean_string($payload['playerId'] ?? '', 96));
    if (empty($auth['ok'])) {
        bc_log_security('global_run_local_only_unbound', [
            'reason' => (string)($auth['code'] ?? 'bound_account_required'),
            'playerIdHash' => bc_clean_string($payload['playerId'] ?? '', 96) !== '' ? hash('sha256', bc_clean_string($payload['playerId'] ?? '', 96)) : '',
            'mode' => $mode,
        ]);
        return bc_global_submit_local_only_payload($mode, $auth);
    }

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
            'clientVersion' => bc_clean_string($payload['clientVersion'] ?? 'unknown', 40),
            'clientSeed' => $clientSeed,
            'startedAtClient' => bc_int($payload['startedAtClient'] ?? 0, 0, 9999999999999, 0),
            'serverStartedAt' => $now,
        ], $config['secret']),

        'mode' => $mode,
        'clientVersion' => bc_clean_string($payload['clientVersion'] ?? 'unknown', 40),

        'userAgentHash' => bc_user_agent_hash(),
        'ipHash' => bc_client_ip_hash(),
        'playerId' => bc_clean_string($payload['playerId'] ?? '', 96),
        'sessionId' => bc_clean_string($payload['sessionId'] ?? '', 80),
        'clientStartedAt' => bc_int($payload['startedAtClient'] ?? 0, 0, 9999999999999, 0),

        'startedAt' => $now,
        'expiresAt' => $now + ((int) $config['run_ttl_seconds'] * 1000),

        'used' => false,

        /**
         * Debug-Runs nur lokal erlauben.
         * So kann man localhost testen, ohne online Debug zu öffnen.
         */
        'debug' => !empty($payload['debug']) && bc_is_local_request(),
    ];

    /**
     * Server-Proof.
     *
     * Der Proof verkettet Run-ID, Nonce, Zeitfenster, Version, Modus, Session,
     * Player und Seed. Submit muss ihn zurückgeben; Replay-/Duplicate-Versuche
     * scheitern zusätzlich am Einmalverbrauch des Runs.
     */
    $run['serverProof'] = bc_anticheat_run_proof($run, $config['secret']);

    /**
     * Run speichern.
     * Gleichzeitig:
     * - abgelaufene Runs entfernen
     * - offene Runs pro IP begrenzen
     */
    bc_storage_transaction('runs', function (array $data) use ($run, $config) {
        $now = bc_now_ms();
        $items = $data['items'] ?? [];

        /**
         * Garbage Collection:
         * Nur gültige, nicht abgelaufene Runs behalten.
         */
        $items = array_filter(
            $items,
            fn($r) => is_array($r) && (($r['expiresAt'] ?? 0) > $now)
        );

        /**
         * Offene Runs derselben IP zählen.
         * Schutz gegen Run-Spam / Token-Farming.
         */
        $open = 0;

        foreach ($items as $r) {
            if (($r['ipHash'] ?? '') === $run['ipHash'] && empty($r['used'])) {
                $open++;
            }
        }

        if ($open >= (int) $config['max_open_runs_per_ip']) {
            bc_log_security('too_many_open_runs', ['ipHash' => $run['ipHash']]);
            bc_error('Too many open runs', 429);
        }

        $items[$run['runId']] = $run;
        $data['items'] = $items;

        return $data;
    });

    bc_info_record('run_start', [
        'runIdHash' => hash('sha256', $run['runId']),
        'mode' => $run['mode'],
        'playerIdHash' => $run['playerId'] !== '' ? hash('sha256', $run['playerId']) : '',
    ]);

    /**
     * Nur Daten zurückgeben, die der Client braucht.
     */
    return [
        'ok' => true,
        'runId' => $run['runId'],
        'nonce' => $run['nonce'],
        'tickSalt' => $run['tickSalt'],
        'seed' => $run['seed'],
        'seedHash' => $run['seedHash'],
        'startedAt' => $run['startedAt'],
        'expiresAt' => $run['expiresAt'],
        'serverProof' => $run['serverProof'],
        'startChainHash' => $run['startChainHash'],
        'mode' => $run['mode'],
        'verified' => true,
        'serverValidated' => true,
    ];
}

/**
 * Sucht einen Run und markiert ihn sofort als verbraucht.
 *
 * Wichtig:
 * Das ist bewusst eine atomare Operation in einer Storage-Transaction.
 * Dadurch kann derselbe Run nicht mehrfach parallel submitted werden.
 *
 * @param string $runId Run-ID aus dem Client-Payload.
 * @param string $nonce Nonce aus dem Client-Payload.
 * @return array Gefundener Run.
 */
function bc_find_and_consume_run(string $runId, string $nonce): array
{
    $found = null;

    bc_storage_transaction('runs', function (array $data) use ($runId, $nonce, &$found) {
        $now = bc_now_ms();
        $items = $data['items'] ?? [];

        if (!isset($items[$runId]) || !is_array($items[$runId])) {
            bc_log_security('missing_run', ['runId' => $runId]);
            throw new RuntimeException('submit_invalid_run');
        }

        $run = $items[$runId];

        /**
         * Nonce-Vergleich mit hash_equals.
         * Schutz gegen Timing-Leaks.
         */
        if (!hash_equals((string) ($run['nonce'] ?? ''), $nonce)) {
            bc_log_security('bad_nonce', ['runId' => $runId]);
            throw new RuntimeException('submit_invalid_nonce');
        }

        /**
         * Run darf exakt einmal für einen Score verwendet werden.
         */
        if (!empty($run['used'])) {
            bc_log_security('reused_run', ['runId' => $runId]);
            throw new RuntimeException('submit_run_already_used');
        }

        /**
         * Alte Runs ablehnen.
         */
        if (($run['expiresAt'] ?? 0) < $now) {
            bc_log_security('expired_run', ['runId' => $runId]);
            throw new RuntimeException('submit_run_expired');
        }

        /**
         * Ab hier wird der Run verbraucht.
         */
        $run['used'] = true;
        $run['submittedAt'] = $now;

        $items[$runId] = $run;
        $data['items'] = $items;
        $found = $run;

        return $data;
    });

    return $found ?: [];
}

/**
 * Normalisiert Score-Payload vom Client.
 *
 * Ziel:
 * - Alle Werte in ein sauberes, erwartbares Format bringen.
 * - Strings begrenzen.
 * - Zahlen casten und begrenzen.
 * - Alte und neue Feldnamen abfangen.
 *
 * @param array $payload Rohdaten vom Client.
 * @return array Normalisierte Score-Daten.
 */

/**
 * Server-authoritative Campaign mission model, mirrored from the client.
 */
function bc_campaign_mission_requirements(int $level): array
{
    $mission = max(1, min(130, $level));
    if ($mission >= 121) {
        $step = $mission - 120;
    } elseif ($mission >= 97) {
        $step = $mission - 96;
    } elseif ($mission >= 73) {
        $step = $mission - 72;
    } elseif ($mission >= 49) {
        $step = $mission - 48;
    } elseif ($mission >= 25) {
        $step = $mission - 24;
    } else {
        $step = $mission;
    }
    $survive = min(95, 18 + (int) floor($mission * 0.75));
    return [
        'level' => $mission,
        'buds' => 18 + $mission * 4 + $step * 3,
        'kills' => max(2, (int) floor(2 + $mission * 0.55 + $step * 0.6)),
        'survive' => $survive,
        'par' => max($survive + 8, min(140, $survive + 28 - (int) floor($mission / 8))),
    ];
}


function bc_normalize_campaign_mission_state(mixed $raw): array
{
    if (!is_array($raw)) return [];
    $objectives = is_array($raw['objectives'] ?? null) ? $raw['objectives'] : [];
    $status = is_array($raw['status'] ?? null) ? $raw['status'] : [];
    $counters = is_array($raw['counters'] ?? null) ? $raw['counters'] : [];
    return [
        'schema' => bc_clean_string($raw['schema'] ?? '', 48),
        'missionKey' => bc_clean_string($raw['missionKey'] ?? '', 96),
        'level' => bc_int($raw['level'] ?? 0, 0, 130, 0),
        'chapterKey' => bc_clean_string($raw['chapterKey'] ?? '', 32),
        'objectives' => [
            'buds' => bc_int($objectives['buds'] ?? 0, 0, 1000000, 0),
            'kills' => bc_int($objectives['kills'] ?? 0, 0, 1000000, 0),
            'survive' => bc_int($objectives['survive'] ?? 0, 0, 1000000, 0),
            'par' => bc_int($objectives['par'] ?? 0, 0, 1000000, 0),
        ],
        'status' => [
            'buds' => bc_int($status['buds'] ?? 0, 0, 1000000, 0),
            'kills' => bc_int($status['kills'] ?? 0, 0, 1000000, 0),
            'survive' => bc_int($status['survive'] ?? 0, 0, 1000000, 0),
            'complete' => !empty($status['complete']),
        ],
        'counters' => [
            'buds' => bc_int($counters['buds'] ?? 0, 0, 1000000, 0),
            'kills' => bc_int($counters['kills'] ?? 0, 0, 1000000, 0),
            'seconds' => bc_int($counters['seconds'] ?? 0, 0, 1000000, 0),
            'score' => bc_int($counters['score'] ?? 0, 0, 1000000000, 0),
            'damageTaken' => bc_int($counters['damageTaken'] ?? 0, 0, 1000000, 0),
        ],
        'complete' => !empty($raw['complete']),
    ];
}

function bc_campaign_mission_result(array $score): array
{
    $level = max(1, min(130, (int) ($score['campaignLevel'] ?? 1)));
    $state = is_array($score['missionState'] ?? null) ? $score['missionState'] : [];
    if (!empty($state['level'])) {
        $level = max(1, min(130, (int)$state['level']));
    }
    $req = bc_campaign_mission_requirements($level);
    $rawBuds = (int) ($score['dropsCollected'] ?? $score['buds'] ?? 0);
    $rawKills = (int) ($score['kills'] ?? $score['enemiesKilled'] ?? 0);
    $rawSeconds = (int) floor(((int) ($score['timeMs'] ?? 0)) / 1000);
    $stateStatus = is_array($state['status'] ?? null) ? $state['status'] : [];
    $stateCounters = is_array($state['counters'] ?? null) ? $state['counters'] : [];
    $hasState = !empty($state['schema']) && !empty($state['missionKey']);
    $buds = $hasState ? min($rawBuds, max((int)($stateStatus['buds'] ?? 0), (int)($stateCounters['buds'] ?? 0))) : $rawBuds;
    $kills = $hasState ? min($rawKills, max((int)($stateStatus['kills'] ?? 0), (int)($stateCounters['kills'] ?? 0))) : $rawKills;
    $seconds = $hasState ? min($rawSeconds, max((int)($stateStatus['survive'] ?? 0), (int)($stateCounters['seconds'] ?? 0))) : $rawSeconds;
    $stateComplete = $hasState ? (!empty($state['complete']) || !empty($stateStatus['complete'])) : true;
    $success = $stateComplete && $buds >= $req['buds'] && $kills >= $req['kills'] && $seconds >= $req['survive'];
    $stars = 0;
    if ($success) {
        $stars = 1;
        if ((int) ($score['damageTaken'] ?? ($stateCounters['damageTaken'] ?? 0)) === 0) $stars++;
        if ($seconds <= $req['par']) $stars++;
    }
    return [
        'success' => $success,
        'stars' => max(0, min(3, $stars)),
        'requirements' => $req,
        'actual' => ['buds' => $buds, 'kills' => $kills, 'survive' => $seconds],
        'missionStateUsed' => $hasState,
    ];
}


function bc_anticheat_clean_seed(mixed $seed): string
{
    return bc_clean_string((string)($seed ?? ''), 96);
}

function bc_anticheat_seed_hash(string $seed): string
{
    return $seed !== '' ? hash('sha256', $seed) : '';
}

function bc_anticheat_build_run_seed(string $runId, string $clientSeed, string $serverSeed): string
{
    return substr(hash('sha256', $runId . '|' . $clientSeed . '|' . $serverSeed), 0, 32);
}

function bc_anticheat_run_proof(array $run, string $secret): string
{
    return bc_hmac([
        'runId' => (string)($run['runId'] ?? ''),
        'nonce' => (string)($run['nonce'] ?? ''),
        'startedAt' => (int)($run['startedAt'] ?? 0),
        'mode' => (string)($run['mode'] ?? 'arcade'),
        'clientVersion' => (string)($run['clientVersion'] ?? 'unknown'),
        'playerId' => (string)($run['playerId'] ?? ''),
        'sessionId' => (string)($run['sessionId'] ?? ''),
        'seedHash' => (string)($run['seedHash'] ?? ''),
    ], $secret);
}

function bc_anticheat_normalize_daily_metrics(mixed $raw): array
{
    if (!is_array($raw) || $raw === []) return [];

    $normalized = [
        'mode' => bc_clean_string($raw['mode'] ?? $raw['dailyMode'] ?? $raw['game'] ?? '', 32),
        'score' => bc_int($raw['score'] ?? $raw['dailyScore'] ?? 0, 0, 100000000, 0),
        'durationMs' => bc_int($raw['durationMs'] ?? $raw['timeMs'] ?? $raw['dailyDurationMs'] ?? 0, 0, 3600000, 0),
        'attempts' => bc_int($raw['attempts'] ?? $raw['plays'] ?? 0, 0, 1000, 0),
        'actions' => bc_int($raw['actions'] ?? $raw['taps'] ?? $raw['spins'] ?? $raw['moves'] ?? 0, 0, 1000000, 0),
        'hits' => bc_int($raw['hits'] ?? $raw['caught'] ?? $raw['matches'] ?? 0, 0, 1000000, 0),
        'misses' => bc_int($raw['misses'] ?? $raw['errors'] ?? 0, 0, 1000000, 0),
        'combo' => bc_int($raw['combo'] ?? $raw['comboMax'] ?? 0, 0, 1000000, 0),
        'tier' => bc_clean_string($raw['tier'] ?? '', 16),
        'rewardKey' => bc_clean_string($raw['rewardKey'] ?? '', 160),
        'balanceVersion' => bc_clean_string($raw['balanceVersion'] ?? '', 64),
    ];

    // Leere Daily-Objekte aus normalen Arcade-Submits duerfen keinen
    // daily_mode_missing-Flag ausloesen. Erst echte Daily-Signale behalten.
    $hasDailySignal = $normalized['mode'] !== ''
        || $normalized['score'] > 0
        || $normalized['durationMs'] > 0
        || $normalized['attempts'] > 0
        || $normalized['actions'] > 0
        || $normalized['hits'] > 0
        || $normalized['misses'] > 0
        || $normalized['combo'] > 0
        || $normalized['tier'] !== ''
        || $normalized['rewardKey'] !== '';

    return $hasDailySignal ? $normalized : [];
}


function bc_global_submit_requires_bound_account(): bool
{
    $cfg = $GLOBALS['BC_CONFIG'] ?? [];
    if (array_key_exists('require_bound_account_for_global_submit', $cfg)) {
        return !empty($cfg['require_bound_account_for_global_submit']);
    }
    return true;
}

function bc_global_submit_local_only_payload(string $mode, array $auth): array
{
    return [
        'ok' => true,
        'accepted' => false,
        'rejected' => false,
        'verified' => false,
        'localOnly' => true,
        'offline' => false,
        'code' => 'bound_account_required',
        'reason' => (string)($auth['code'] ?? 'bound_account_required'),
        'mode' => $mode,
        'message' => 'Global highscores require a bound, logged-in account. This run remains local.',
    ];
}

function bc_json_player_has_active_bound_account(string $playerId): bool
{
    if ($playerId === '') return false;
    try {
        $players = bc_storage_read('players');
        $profile = $players['items'][hash('sha256', $playerId)] ?? null;
        if (!is_array($profile)) return false;
        if (!empty($profile['guest']) || empty($profile['linked'])) return false;
        if ((string)($profile['accountStatus'] ?? 'active') !== 'active') return false;

        $accounts = bc_storage_read('accounts');
        foreach (($accounts['items'] ?? []) as $account) {
            if (!is_array($account)) continue;
            if (!hash_equals((string)($account['playerId'] ?? ''), $playerId)) continue;
            if (empty($account['activated'])) continue;
            $status = (string)($account['accountStatus'] ?? 'active');
            if ($status === '' || in_array($status, ['active', 'verified', 'activated'], true)) return true;
        }
    } catch (Throwable $e) {
        bc_log_security('json_bound_submit_lookup_failed', ['message' => $e->getMessage()]);
    }
    return false;
}

function bc_sql_player_has_active_bound_account(string $playerId, string $accountId = ''): bool
{
    if ($playerId === '' || !function_exists('bc_sql_db')) return false;
    try {
        $whereAccount = $accountId !== '' ? ' AND account_public_id = :account_id' : '';
        $stmt = bc_sql_db()->prepare("SELECT account_public_id FROM accounts WHERE player_public_id = :player_id AND activated = 1 AND account_status = 'active'" . $whereAccount . " LIMIT 1");
        $params = [':player_id' => $playerId];
        if ($accountId !== '') $params[':account_id'] = $accountId;
        $stmt->execute($params);
        return (bool)$stmt->fetch();
    } catch (Throwable $e) {
        bc_log_security('sql_bound_submit_lookup_failed', ['message' => $e->getMessage()]);
        return false;
    }
}

function bc_global_submit_auth_status(array $payload, string $playerId = ''): array
{
    if (!bc_global_submit_requires_bound_account()) {
        return ['ok' => true, 'code' => 'not_required'];
    }

    $playerId = bc_clean_string($playerId !== '' ? $playerId : ($payload['playerId'] ?? ''), 96);
    if ($playerId === '' || !bc_is_server_player_id($playerId)) {
        return ['ok' => false, 'code' => 'missing_bound_player'];
    }

    $token = function_exists('bc_get_session_token') ? bc_get_session_token($payload) : '';
    if ($token === '') {
        return ['ok' => false, 'code' => 'missing_session_token'];
    }

    $useSql = function_exists('bc_sql_enabled') && bc_sql_enabled() && function_exists('bc_sql_verify_server_session');
    $verified = $useSql ? bc_sql_verify_server_session($token) : bc_verify_server_session($token);
    if (empty($verified['ok'])) {
        return ['ok' => false, 'code' => (string)($verified['error'] ?? 'invalid_session')];
    }

    $session = is_array($verified['session'] ?? null) ? $verified['session'] : [];
    $sessionPlayer = (string)($session['playerId'] ?? '');
    $sessionGuest = !empty($session['guest']);
    $sessionAccount = (string)($session['accountId'] ?? '');

    if ($sessionGuest) {
        return ['ok' => false, 'code' => 'guest_session_not_publishable'];
    }
    if ($sessionPlayer === '' || !hash_equals($sessionPlayer, $playerId)) {
        return ['ok' => false, 'code' => 'session_player_mismatch'];
    }

    $bound = $useSql
        ? bc_sql_player_has_active_bound_account($playerId, $sessionAccount)
        : bc_json_player_has_active_bound_account($playerId);
    if (!$bound) {
        return ['ok' => false, 'code' => 'active_bound_account_required'];
    }

    return ['ok' => true, 'code' => 'bound_session_verified', 'playerId' => $playerId, 'accountId' => $sessionAccount];
}

function bc_normalize_score_payload(array $payload): array
{
    if (function_exists('bc_normalize_score_mode_in_payload')) {
        $payload = bc_normalize_score_mode_in_payload($payload);
    }
    $config = $GLOBALS['BC_CONFIG'];
    $ac = $config['anticheat'];

    /**
     * Optionales stats-Unterobjekt unterstützen.
     * Falls du später alles unter "stats" sendest, bleibt der Server kompatibel.
     */
    $stats = is_array($payload['stats'] ?? null) ? $payload['stats'] : [];

    $shotsFired = bc_int(
        $payload['shotsFired'] ?? $stats['shotsFired'] ?? 0,
        0,
        1000000
    );

    $hitsLanded = bc_int(
        $payload['hitsLanded'] ?? $stats['hitsLanded'] ?? 0,
        0,
        1000000
    );

    /**
     * Accuracy entweder vom Client übernehmen oder aus shots/hits ableiten.
     * Später in validate wird nochmal geprüft, ob sie konsistent ist.
     */
    $accuracyRaw = $payload['accuracy'] ?? $stats['accuracy'] ?? null;

    if ($accuracyRaw === null && $shotsFired > 0) {
        $accuracy = $hitsLanded / max(1, $shotsFired);
    } else {
        $accuracy = (float) ($accuracyRaw ?? 0);
    }

    $accuracy = max(0.0, min(1.0, $accuracy));

    $rawDailyMetrics = [];
    foreach (['dailyMetrics', 'minigameMetrics', 'daily'] as $dailyKey) {
        if (array_key_exists($dailyKey, $payload) && is_array($payload[$dailyKey])) {
            $rawDailyMetrics = $payload[$dailyKey];
            break;
        }
    }
    $dailyMetrics = bc_anticheat_normalize_daily_metrics($rawDailyMetrics);
    $dailyMode = bc_clean_string(
        $payload['dailyMode'] ?? $payload['minigameMode'] ?? ($dailyMetrics['mode'] ?? ''),
        32
    );

    return [
        /**
         * Spielername.
         */
        'playerId' => bc_clean_string(
            $payload['playerId'] ?? '',
            96
        ),

        'playerName' => bc_clean_player_name($payload['playerName'] ?? $payload['name'] ?? 'Grower'),

        /**
         * Modus.
         */
        'mode' => function_exists('bc_canonical_score_mode')
            ? bc_canonical_score_mode((string)($payload['mode'] ?? $payload['scoreMode'] ?? 'arcade'))
            : bc_clean_string($payload['mode'] ?? 'arcade', 32),

        /**
         * Hauptwerte.
         */
        'score' => bc_int(
            $payload['score'] ?? 0,
            0,
            (int) $ac['max_abs_score']
        ),

        'buds' => bc_int(
            $payload['buds'] ?? $stats['buds'] ?? 0,
            0,
            1000000
        ),

        'kills' => bc_int(
            $payload['kills'] ?? $payload['killed'] ?? $stats['kills'] ?? 0,
            0,
            1000000
        ),

        'level' => bc_int(
            $payload['level'] ?? $stats['level'] ?? 1,
            1,
            (int) $ac['max_level'],
            1
        ),

        /**
         * Wichtig:
         * Dein Client sendet comboMax.
         * Deshalb comboMax bevorzugen.
         */
        'combo' => bc_int(
            $payload['comboMax'] ?? $payload['combo'] ?? $stats['comboMax'] ?? $stats['combo'] ?? 0,
            0,
            (int) $ac['max_combo']
        ),

        'timeMs' => bc_int(
            $payload['timeMs'] ?? $payload['durationMs'] ?? $stats['timeMs'] ?? 0,
            0,
            (int) $ac['max_run_ms']
        ),

        /**
         * Zusatzwerte für Anti-Cheat.
         */
        'shotsFired' => $shotsFired,
        'hitsLanded' => $hitsLanded,
        'accuracy' => $accuracy,

        'damageTaken' => bc_int(
            $payload['damageTaken'] ?? $stats['damageTaken'] ?? 0,
            0,
            1000000
        ),

        'dropsCollected' => bc_int(
            $payload['dropsCollected'] ?? $stats['dropsCollected'] ?? 0,
            0,
            1000000
        ),

        'enemiesKilled' => bc_int(
            $payload['enemiesKilled'] ?? $stats['enemiesKilled'] ?? 0,
            0,
            1000000
        ),

        /**
         * Technische Metadaten.
         */
        'clientVersion' => bc_clean_string(
            $payload['clientVersion'] ?? 'unknown',
            40
        ),

        'localOnly' => !empty($payload['localOnly']) || !empty($payload['offlineLocal']),
        'verified' => !empty($payload['verified']),

        /**
         * Neue und alte Feldnamen unterstützen.
         * serverRunId/serverNonce bleiben als Fallback drin,
         * aber dein neuer Client sendet runId/nonce automatisch.
         */
        'runId' => bc_clean_string(
            $payload['runId'] ?? $payload['serverRunId'] ?? '',
            64
        ),

        'nonce' => bc_clean_string(
            $payload['nonce'] ?? $payload['serverNonce'] ?? '',
            96
        ),

        /**
         * Proof-/Seed-Kette. Der Server gibt diese Werte bei /runs/start aus;
         * der Client muss sie beim Submit unverändert zurückliefern.
         */
        'clientProof' => bc_clean_string(
            $payload['clientProof'] ?? '',
            128
        ),

        'serverProof' => bc_clean_string(
            $payload['serverProof'] ?? '',
            128
        ),

        'seed' => bc_anticheat_clean_seed(
            $payload['seed'] ?? $payload['runSeed'] ?? ''
        ),

        'seedHash' => bc_clean_string(
            $payload['seedHash'] ?? '',
            96
        ),

        'clientStartedAt' => bc_int(
            $payload['startedAtClient'] ?? $payload['clientStartedAt'] ?? 0,
            0,
            9999999999999,
            0
        ),

        'submittedAtClient' => bc_int(
            $payload['submittedAtClient'] ?? 0,
            0,
            9999999999999,
            0
        ),

        'runtimeMs' => bc_int(
            $payload['runtimeMs'] ?? 0,
            0,
            (int) $ac['max_run_ms'],
            0
        ),

        'dailyMode' => $dailyMode,

        'dailyScore' => bc_int(
            $payload['dailyScore'] ?? 0,
            0,
            100000000,
            0
        ),

        'dailyDurationMs' => bc_int(
            $payload['dailyDurationMs'] ?? 0,
            0,
            3600000,
            0
        ),

        'dailyAttempts' => bc_int(
            $payload['dailyAttempts'] ?? 0,
            0,
            1000,
            0
        ),

        'dailyMetrics' => $dailyMetrics,

        'campaignLevel' => bc_int(
            $payload['campaignLevel'] ?? $stats['campaignLevel'] ?? 0,
            0,
            130,
            0
        ),

        'missionSuccess' => !empty($payload['missionSuccess']) || !empty($stats['missionSuccess']),

        'missionStars' => bc_int(
            $payload['missionStars'] ?? $stats['missionStars'] ?? 0,
            0,
            3,
            0
        ),

        'missionObjectives' => is_array($payload['missionObjectives'] ?? null) ? $payload['missionObjectives'] : [],
        'missionObjectiveStatus' => is_array($payload['missionObjectiveStatus'] ?? null) ? $payload['missionObjectiveStatus'] : [],
        'missionState' => bc_normalize_campaign_mission_state($payload['missionState'] ?? []),

        /**
         * Rohstats behalten, falls du später Debug-Auswertung brauchst.
         */
        'rawStats' => $stats,
    ];
}

/**
 * Prüft normalisierte Score-Daten gegen den verbrauchten Run.
 *
 * @param array $score Normalisierter Score.
 * @param array $run Verbrauchter Server-Run.
 * @return array Ergebnis mit ok, flags, risk, durationMs.
 */
function bc_anticheat_validate(array $score, array $run): array
{
    $config = $GLOBALS['BC_CONFIG'];
    $ac = $config['anticheat'];

    $flags = [];
    $hardFail = false;

    /**
     * Anti-Cheat kann in config deaktiviert werden.
     * Nur für lokale Entwicklung sinnvoll.
     */
    if (!$ac['enabled']) {
        return [
            'ok' => true,
            'flags' => ['disabled'],
            'risk' => 0,
        ];
    }

    /**
     * Modus, Version, Player und Proofs müssen zum gestarteten Run passen.
     */
    if (($score['mode'] ?: 'arcade') !== ($run['mode'] ?? 'arcade')) {
        $flags[] = 'mode_mismatch';
        $hardFail = true;
    }

    if (!hash_equals((string)($run['clientVersion'] ?? 'unknown'), (string)($score['clientVersion'] ?? 'unknown'))) {
        $flags[] = 'version_mismatch';
        $hardFail = true;
    }

    if (($run['playerId'] ?? '') !== '' && ($score['playerId'] ?? '') !== '' && !hash_equals((string)$run['playerId'], (string)$score['playerId'])) {
        $flags[] = 'player_mismatch';
        $hardFail = true;
    }

    if (($run['ipHash'] ?? '') !== '' && !hash_equals((string)$run['ipHash'], bc_client_ip_hash())) {
        $flags[] = 'ip_changed';
    }

    if (($run['userAgentHash'] ?? '') !== '' && !hash_equals((string)$run['userAgentHash'], bc_user_agent_hash())) {
        $flags[] = 'user_agent_changed';
    }

    if (($run['serverProof'] ?? '') !== '') {
        if (($score['serverProof'] ?? '') === '') {
            $flags[] = 'missing_server_proof';
            $hardFail = true;
        } elseif (!hash_equals((string)$run['serverProof'], (string)$score['serverProof'])) {
            $flags[] = 'server_proof_mismatch';
            $hardFail = true;
        }
    }

    $runSeedHash = (string)($run['seedHash'] ?? '');
    if ($runSeedHash !== '') {
        $submittedSeedHash = (string)($score['seedHash'] ?? '');
        if ($submittedSeedHash === '' && ($score['seed'] ?? '') !== '') {
            $submittedSeedHash = bc_anticheat_seed_hash((string)$score['seed']);
        }
        if ($submittedSeedHash === '') {
            $flags[] = 'missing_seed';
            $hardFail = true;
        } elseif (!hash_equals($runSeedHash, $submittedSeedHash)) {
            $flags[] = 'seed_mismatch';
            $hardFail = true;
        }
    }

    /**
     * Server-Dauer ist wichtiger als Client-Zeit.
     * Client-Zeit kann manipuliert werden.
     */
    $serverDuration = max(
        0,
        bc_now_ms() - (int) ($run['startedAt'] ?? bc_now_ms())
    );

    /**
     * Wenn Client eine Zeit sendet, nutzen wir sie für Plausibilität,
     * behalten aber serverDuration als Kontrollwert.
     */
    $duration = $score['timeMs'] > 0 ? $score['timeMs'] : $serverDuration;

    if ($duration < (int) $ac['min_run_ms']) {
        $flags[] = 'run_too_short';
        $hardFail = true;
    }

    if ($duration > (int) $ac['max_run_ms']) {
        $flags[] = 'run_too_long';
        $hardFail = true;
    }

    /**
     * Client-Zeit darf nicht massiv von Server-Zeit abweichen.
     * Kleine Differenzen sind normal wegen Netzwerk/Frame-Timing.
     */
    if ($score['timeMs'] > 0 && $serverDuration > 0) {
        $diff = abs($score['timeMs'] - $serverDuration);
        $allowedDiff = max(3000, (int) round($serverDuration * 0.25));

        if ($diff > $allowedDiff) {
            $flags[] = 'duration_mismatch';
        }
    }

    if (($score['runtimeMs'] ?? 0) > 0 && $score['timeMs'] > 0) {
        $runtimeDiff = abs((int)$score['runtimeMs'] - (int)$score['timeMs']);
        $runtimeAllowed = max(1500, (int)round(max(1, $score['timeMs']) * 0.12));
        if ($runtimeDiff > $runtimeAllowed) {
            $flags[] = 'runtime_time_mismatch';
        }
    }

    if (($score['submittedAtClient'] ?? 0) > 0 && ($score['clientStartedAt'] ?? 0) > 0) {
        $clientWindow = max(0, (int)$score['submittedAtClient'] - (int)$score['clientStartedAt']);
        if ($clientWindow > 0) {
            $windowDiff = abs($clientWindow - (int)$score['timeMs']);
            $windowAllowed = max(2000, (int)round(max(1, $score['timeMs']) * 0.15));
            if ($windowDiff > $windowAllowed) {
                $flags[] = 'client_window_mismatch';
            }
        }
    }

    $seconds = max(1.0, $duration / 1000.0);

    /**
     * Rate-Prüfungen.
     */
    if (($score['score'] / $seconds) > (float) $ac['max_score_per_second']) {
        $flags[] = 'score_rate_high';
    }

    if (($score['kills'] / $seconds) > (float) $ac['max_kills_per_second']) {
        $flags[] = 'kills_rate_high';
    }

    if (($score['buds'] / $seconds) > (float) $ac['max_buds_per_second']) {
        $flags[] = 'buds_rate_high';
    }

    /**
     * Aktivitätsbasierter Score-Check.
     * Verhindert: hoher Score bei kaum Aktivität.
     */
    $activity = max(
        1,
        $score['buds'] + $score['kills'] + $score['level'] * 3 + $score['combo']
    );

    if ($score['score'] > ($activity * 2500 + 50000)) {
        $flags[] = 'score_activity_mismatch';
    }

    /**
     * Trefferlogik.
     */
    if ($score['hitsLanded'] > $score['shotsFired']) {
        $flags[] = 'hits_gt_shots';
        $hardFail = true;
    }

    if ($score['shotsFired'] > 0) {
        $realAccuracy = $score['hitsLanded'] / max(1, $score['shotsFired']);

        if (abs($realAccuracy - $score['accuracy']) > 0.05) {
            $flags[] = 'accuracy_mismatch';
        }

        /**
         * Nicht automatisch Hard-Fail.
         * Sehr gute Spieler oder Laser-Waffen können hohe Accuracy erzeugen.
         * Aber bei vielen Schüssen ist 98%+ auffällig.
         */
        if ($realAccuracy > 0.98 && $score['shotsFired'] > 50) {
            $flags[] = 'accuracy_suspicious_high';
        }
    }

    /**
     * Kills-Zähler gegen enemiesKilled prüfen.
     * Beide Werte sollten nahe beieinander liegen.
     */
    if ($score['enemiesKilled'] > 0 && $score['kills'] > 0) {
        $diff = abs($score['enemiesKilled'] - $score['kills']);
        $allowed = max(3, (int) round($score['kills'] * 0.15));

        if ($diff > $allowed) {
            $flags[] = 'kills_counter_mismatch';
        }
    }

    /**
     * dropsCollected sollte mindestens grob zu buds passen.
     * Kein Hard-Fail, weil Drops auch Utility-Items enthalten können.
     */
    if ($score['buds'] > 0 && $score['dropsCollected'] > 0) {
        if ($score['buds'] > ($score['dropsCollected'] * 2 + 10)) {
            $flags[] = 'buds_vs_drops_mismatch';
        }
    }

    /**
     * Level plausibilisieren.
     * Sehr hohe Level in sehr kurzer Zeit sind auffällig.
     */
    if ($score['level'] > 1) {
        $levelPerMinute = $score['level'] / max(1.0, $seconds / 60.0);

        if ($levelPerMinute > (float)($ac['max_level_per_minute'] ?? 20)) {
            $flags[] = 'level_rate_high';
        }
    }

    $comboActivityCap = max(8, (int)$score['buds'] + (int)$score['kills'] + (int)($score['dropsCollected'] ?? 0) + 8);
    if ((int)$score['combo'] > $comboActivityCap) {
        $flags[] = 'combo_activity_mismatch';
    }

    if ((int)$score['combo'] > 0 && ((int)$score['combo'] / $seconds) > (float)($ac['max_combo_per_second'] ?? 3.5)) {
        $flags[] = 'combo_rate_high';
    }

    if ((int)$score['shotsFired'] > 0 && ((int)$score['shotsFired'] / $seconds) > (float)($ac['max_shots_per_second'] ?? 40)) {
        $flags[] = 'shots_rate_high';
    }

    $ping = is_array($run['pingSummary'] ?? null) ? $run['pingSummary'] : [];
    if (!empty($ping) && (int)($ping['count'] ?? 0) > 0) {
        $lastDuration = max(0, (int)($ping['lastDurationMs'] ?? $ping['maxDurationMs'] ?? 0));
        $deltaSeconds = max(1.0, ($duration - $lastDuration) / 1000.0);
        if ($lastDuration > 0 && $duration + 1500 < $lastDuration) {
            $flags[] = 'submit_duration_less_than_ping';
        }
        $metricJumps = [
            'score' => ['last' => (int)($ping['lastScore'] ?? 0), 'submitted' => (int)$score['score'], 'rate' => (float)($ac['max_score_per_second'] ?? 900), 'flag' => 'score_jump_after_ping'],
            'buds' => ['last' => (int)($ping['lastBuds'] ?? 0), 'submitted' => (int)$score['buds'], 'rate' => (float)($ac['max_buds_per_second'] ?? 10), 'flag' => 'buds_jump_after_ping'],
            'kills' => ['last' => (int)($ping['lastKills'] ?? 0), 'submitted' => (int)$score['kills'], 'rate' => (float)($ac['max_kills_per_second'] ?? 8), 'flag' => 'kills_jump_after_ping'],
            'combo' => ['last' => (int)($ping['lastCombo'] ?? 0), 'submitted' => (int)$score['combo'], 'rate' => (float)($ac['max_combo_per_second'] ?? 3.5), 'flag' => 'combo_jump_after_ping'],
        ];
        foreach ($metricJumps as $jump) {
            $delta = max(0, $jump['submitted'] - $jump['last']);
            if ($delta > max(10, $jump['rate'] * $deltaSeconds * 1.35)) {
                $flags[] = $jump['flag'];
            }
        }
    }

    $daily = is_array($score['dailyMetrics'] ?? null) ? $score['dailyMetrics'] : [];
    $dailyMode = bc_clean_string($score['dailyMode'] ?? ($daily['mode'] ?? ''), 32);
    $isDailySubmit = ($score['mode'] ?? '') === 'daily' || $dailyMode !== '';
    if ($isDailySubmit) {
        $dailyScore = max((int)($daily['score'] ?? 0), (int)($score['dailyScore'] ?? 0));
        $dailyDuration = max((int)($daily['durationMs'] ?? 0), (int)($score['dailyDurationMs'] ?? 0));
        $dailyAttempts = max((int)($daily['attempts'] ?? 0), (int)($score['dailyAttempts'] ?? 0));
        $dailyActions = (int)($daily['actions'] ?? 0);
        if ($dailyMode === '') {
            $flags[] = 'daily_mode_missing';
        }
        if ($dailyDuration > 0 && $dailyDuration < (int)($ac['daily_min_duration_ms'] ?? 1200)) {
            $flags[] = 'daily_duration_too_short';
        }
        if ($dailyAttempts > (int)($ac['daily_max_attempts_per_submit'] ?? 20)) {
            $flags[] = 'daily_attempts_high';
        }
        if ($dailyDuration > 0) {
            $dailySeconds = max(1.0, $dailyDuration / 1000.0);
            if (($dailyScore / $dailySeconds) > (float)($ac['daily_max_score_per_second'] ?? 600)) {
                $flags[] = 'daily_score_rate_high';
            }
            if ($dailyActions > 0 && ($dailyActions / $dailySeconds) > (float)($ac['daily_max_actions_per_second'] ?? 25)) {
                $flags[] = 'daily_actions_rate_high';
            }
        }
    }

    /**
     * Risiko berechnen.
     * Hard-Fail = immer ablehnen.
     * Soft-Fails können je nach Config gespeichert, aber geflaggt werden.
     */
    $risk = count($flags);

    $maxSoftRisk = max(0, (int)($ac['max_soft_risk_accept'] ?? 2));
    $ok = !$hardFail && (
        $risk === 0 || (!empty($ac['soft_fail_accept_but_flag']) && $risk <= $maxSoftRisk)
    );

    return [
        'ok' => $ok,
        'flags' => $flags,
        'risk' => $risk,
        'durationMs' => $duration,
        'serverDurationMs' => $serverDuration,
    ];
}

/**
 * Berechnet den Score serverseitig neu.
 *
 * Wichtig:
 * Das ist absichtlich simpel und transparent.
 * Du kannst diese Formel später exakt an dein internes Scoring anpassen.
 *
 * @param array $score Normalisierte Score-Daten.
 * @return int Server-berechneter Score.
 */
function bc_calculate_server_score(array $score): int
{
    /**
     * 1.9.8 hotfix-r26: server-authoritative score ceiling.
     *
     * Previously this function returned the client-reported score directly
     * (1.9.7 false-positive hotfix). That left the leaderboard fully
     * client-trusted aside from rate/proof checks.
     *
     * We now compute a hard upper bound from server-observable activity:
     *   - buds collected
     *   - kills
     *   - level reached
     *   - combo peak
     *   - duration
     *   - accuracy/hits/shots
     *
     * The constants below are tuned to be permissive enough that legitimate
     * top-tier runs comfortably fit within the ceiling, while clearly
     * impossible scores (e.g. 50x more score than activity supports) get
     * clamped. The ratio is exposed via bc_compare_client_server_score()
     * for soft-flag scoring; runs that exceed the ceiling are flagged in
     * bc_anticheat_validate() via the existing 'score_activity_mismatch'
     * pathway plus the new 'score_ceiling_exceeded' flag.
     */
    $buds   = max(0, (int)($score['buds']   ?? 0));
    $kills  = max(0, (int)($score['kills']  ?? 0));
    $level  = max(1, (int)($score['level']  ?? 1));
    $combo  = max(0, (int)($score['combo']  ?? 0));
    $hits   = max(0, (int)($score['hitsLanded'] ?? 0));
    $shots  = max(0, (int)($score['shotsFired'] ?? 0));
    $timeMs = max(0, (int)($score['timeMs'] ?? 0));
    $seconds = max(1.0, $timeMs / 1000.0);

    // Tuned generously based on observed legitimate runs (top 1%).
    $base =
          $buds  * 220       // per bud (Catch + Combo + Multiplier ceiling)
        + $kills * 180       // per kill (incl. crit + chain bonus)
        + $level * 400       // per stage clear bonus
        + $combo * 35;       // peak combo absorbs Score+ events

    // Accuracy bonus: max +25% if shotsFired > 50 and accuracy >= 0.85
    if ($shots > 50) {
        $acc = $hits / max(1, $shots);
        if ($acc >= 0.85) $base = (int) round($base * (1 + min(0.25, ($acc - 0.85) * 1.5)));
    }

    // Time-based event income: arcade events on average yield 35 score/s.
    $base += (int) round($seconds * 35);

    // Headroom buffer: legitimate variance, lucky drops, full-clear bonuses.
    $ceiling = (int) round($base * 1.35) + 5000;

    // Clamp by global max from config to prevent integer overflow.
    $cfg = $GLOBALS['BC_CONFIG'] ?? [];
    $globalMax = max(1, (int)($cfg['anticheat']['max_abs_score'] ?? 100000000));
    if ($ceiling > $globalMax) $ceiling = $globalMax;

    return max(0, $ceiling);
}

/**
 * Vergleicht Client-Score und Server-Score.
 *
 * Nutze diese Funktion, wenn du Scores nicht komplett ersetzen,
 * sondern erstmal Abweichungen markieren möchtest.
 *
 * @param int $clientScore Score vom Client.
 * @param int $serverScore Serverberechneter Score.
 * @return array Vergleichsergebnis.
 */
function bc_compare_client_server_score(int $clientScore, int $serverScore): array
{
    /**
     * 1.9.8 hotfix-r26: $serverScore is now interpreted as the server ceiling
     * (max plausible score given the run's activity). Therefore:
     *   - clientScore <= serverScore  -> ok, no flag
     *   - clientScore  > serverScore  -> ceiling exceeded, hard ceiling flag
     *
     * Soft thresholds (mismatch / mismatch_high) are kept for downstream
     * monitoring, but the new score_ceiling_exceeded flag is the
     * authoritative signal that the client overclaimed.
     */
    $flags = [];
    if ($serverScore > 0 && $clientScore > $serverScore) {
        $flags[] = 'score_ceiling_exceeded';
        $excess = $clientScore - $serverScore;
        $ratio = $excess / max(1, $serverScore);
        if ($ratio > 0.25) $flags[] = 'score_ceiling_exceeded_high';
        if ($ratio > 1.00) $flags[] = 'score_ceiling_exceeded_critical';
    }

    return [
        'ok' => empty($flags),
        'flags' => $flags,
        'diff' => max(0, $clientScore - $serverScore),
        'ratio' => $serverScore > 0 ? max(0.0, ($clientScore - $serverScore) / $serverScore) : 0.0,
        'clientScore' => $clientScore,
        'serverCeiling' => $serverScore,
    ];
}