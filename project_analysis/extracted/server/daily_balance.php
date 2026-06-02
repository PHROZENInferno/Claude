<?php
/**
 * daily_balance.php
 * -----------------------------------------------------------------------------
 * Kanonische Daily-Reward-Kurven fuer Server-Normalisierung.
 * Der Client darf Reward-Betraege senden, der Server zahlt aber nur Werte aus
 * dieser Tabelle aus. Tier-Rewards sind kumulativ definiert; ausgezahlt wird
 * beim Upgrade nur die Differenz zum hoechsten bereits geclaimten Tier.
 */
declare(strict_types=1);

function bc_daily_balance_version(): string
{
    return 'daily-reward-curve-v1.3.5';
}

function bc_daily_balance_catalog(): array
{
    return [
        'spin' => [
            'maxClaimsPerDay' => 1,
            'outcomes' => [
                'spin_shield' => ['label' => 'Startbuff: Shield', 'type' => 'buff', 'xp' => 0, 'seeds' => 0, 'terps' => 0, 'buff' => 'shield'],
                'spin_40_seeds' => ['label' => '40 Seeds', 'type' => 'seeds', 'xp' => 0, 'seeds' => 40, 'terps' => 0, 'buff' => ''],
                'spin_90_xp' => ['label' => '90 XP', 'type' => 'xp', 'xp' => 90, 'seeds' => 0, 'terps' => 0, 'buff' => ''],
                'spin_weapon' => ['label' => 'Startbuff: Weapon', 'type' => 'buff', 'xp' => 0, 'seeds' => 0, 'terps' => 0, 'buff' => 'weapon'],
                'spin_75_seeds' => ['label' => '75 Seeds', 'type' => 'seeds', 'xp' => 0, 'seeds' => 75, 'terps' => 0, 'buff' => ''],
                'spin_140_xp' => ['label' => '140 XP', 'type' => 'xp', 'xp' => 140, 'seeds' => 0, 'terps' => 0, 'buff' => ''],
                'spin_terp_1' => ['label' => '1 Terpshard', 'type' => 'terps', 'xp' => 0, 'seeds' => 0, 'terps' => 1, 'buff' => ''],
                'spin_jackpot' => ['label' => 'Jackpot: 120 XP + 180 Seeds + 1 Terp', 'type' => 'bundle', 'xp' => 120, 'seeds' => 180, 'terps' => 1, 'buff' => ''],
            ],
        ],
        'quest' => [
            'perQuest' => ['label' => 'Daily Quest Reward', 'type' => 'mixed', 'xp' => 120, 'seeds' => 35, 'terps' => 0, 'buff' => ''],
            'fullClear' => ['label' => 'Full Clear Bonus', 'type' => 'mixed', 'xp' => 260, 'seeds' => 120, 'terps' => 1, 'buff' => ''],
        ],
        'pesttrapper' => ['cumulativeRewards' => bc_daily_tier_curve('Pest Trapper')],
        'budsorter' => ['cumulativeRewards' => bc_daily_tier_curve('Bud Sorter')],
        'terpmatch' => ['cumulativeRewards' => bc_daily_tier_curve('Terp Match')],
    ];
}

function bc_daily_tier_curve(string $labelPrefix): array
{
    return [
        'bronze' => ['label' => $labelPrefix . ' Bronze', 'type' => 'tier', 'xp' => 90, 'seeds' => 30, 'terps' => 0, 'buff' => ''],
        'silver' => ['label' => $labelPrefix . ' Silver', 'type' => 'tier', 'xp' => 180, 'seeds' => 70, 'terps' => 0, 'buff' => ''],
        'gold' => ['label' => $labelPrefix . ' Gold', 'type' => 'tier', 'xp' => 300, 'seeds' => 130, 'terps' => 1, 'buff' => ''],
    ];
}

function bc_daily_mode_from_source(string $source, array $reward = []): string
{
    $mode = strtolower((string)($reward['mode'] ?? ''));
    if ($mode === '') $mode = strtolower(preg_replace('/^daily_/', '', $source) ?: 'daily');
    return match ($mode) {
        'pesttapper' => 'pesttrapper',
        'sorter' => 'budsorter',
        'terp' => 'terpmatch',
        'quests' => 'quest',
        default => $mode,
    };
}

function bc_daily_tier_rank(string $tier): int
{
    return match (strtolower($tier)) {
        'bronze' => 1,
        'silver' => 2,
        'gold' => 3,
        default => 0,
    };
}

function bc_daily_claimed_tier(array $profile, string $mode, string $day): string
{
    $claims = is_array($profile['daily']['rewardClaims'] ?? null) ? $profile['daily']['rewardClaims'] : [];
    $best = '';
    foreach ($claims as $claim) {
        if (!is_array($claim)) continue;
        if ((string)($claim['day'] ?? '') !== $day) continue;
        $claimMode = strtolower((string)($claim['mode'] ?? preg_replace('/^daily_/', '', (string)($claim['source'] ?? ''))));
        if ($claimMode !== $mode) continue;
        $tier = strtolower((string)($claim['tier'] ?? ''));
        if (bc_daily_tier_rank($tier) > bc_daily_tier_rank($best)) $best = $tier;
    }
    return $best;
}

function bc_daily_canonical_key(string $playerId, string $day, string $mode, string $rewardId, string $tier = ''): string
{
    $cleanReward = bc_clean_string($rewardId, 80) ?: 'reward';
    $cleanTier = bc_clean_string($tier, 16);
    return $playerId . '|' . $day . '|' . $mode . '|' . $cleanReward . ($cleanTier !== '' ? '|' . $cleanTier : '');
}

function bc_daily_normalize_reward_for_profile(string $playerId, array $profile, array $reward, string $rewardKey, string $source, string $day): array
{
    $catalog = bc_daily_balance_catalog();
    $version = bc_daily_balance_version();
    $mode = bc_daily_mode_from_source($source, $reward);
    $day = bc_clean_string($day, 16) ?: gmdate('Y-m-d');
    $rewardId = bc_clean_string($reward['rewardId'] ?? $reward['id'] ?? '', 80);
    $tier = strtolower(bc_clean_string($reward['tier'] ?? '', 16));
    $fromTier = strtolower(bc_clean_string($reward['fromTier'] ?? '', 16));

    $normalized = [
        'mode' => $mode,
        'source' => 'daily_' . $mode,
        'day' => $day,
        'rewardId' => $rewardId,
        'tier' => $tier,
        'fromTier' => $fromTier,
        'balanceVersion' => $version,
        'type' => 'mixed',
        'label' => 'Daily Reward',
        'xp' => 0,
        'seeds' => 0,
        'terps' => 0,
        'buff' => '',
        'rewardKey' => $rewardKey,
        'already' => false,
    ];

    if ($mode === 'spin') {
        $outcomes = $catalog['spin']['outcomes'];
        if (!isset($outcomes[$rewardId])) {
            $label = (string)($reward['label'] ?? '');
            foreach ($outcomes as $id => $item) {
                if ($label !== '' && $label === (string)$item['label']) { $rewardId = $id; break; }
            }
        }
        $item = $outcomes[$rewardId] ?? reset($outcomes);
        $rewardId = array_key_exists($rewardId, $outcomes) ? $rewardId : array_key_first($outcomes);
        $normalized = array_merge($normalized, $item, ['rewardId' => $rewardId, 'rewardKey' => bc_daily_canonical_key($playerId, $day, 'spin', $rewardId)]);
        return $normalized;
    }

    if ($mode === 'quest') {
        $isFull = $rewardId === 'quest_full_clear' || stripos((string)($reward['label'] ?? ''), 'Full Clear') !== false;
        $item = $isFull ? $catalog['quest']['fullClear'] : $catalog['quest']['perQuest'];
        if ($rewardId === '') $rewardId = $isFull ? 'quest_full_clear' : 'quest_daily';
        $normalized = array_merge($normalized, $item, ['rewardId' => $rewardId, 'rewardKey' => bc_daily_canonical_key($playerId, $day, 'quest', $rewardId)]);
        return $normalized;
    }

    if (in_array($mode, ['pesttrapper', 'budsorter', 'terpmatch'], true)) {
        $curve = $catalog[$mode]['cumulativeRewards'] ?? [];
        if (!isset($curve[$tier])) {
            $tier = 'bronze';
        }
        $serverFromTier = bc_daily_claimed_tier($profile, $mode, $day);
        if (bc_daily_tier_rank($tier) <= bc_daily_tier_rank($serverFromTier)) {
            $normalized['already'] = true;
            $normalized['fromTier'] = $serverFromTier;
            $normalized['rewardId'] = $mode . '_' . $tier;
            $normalized['rewardKey'] = bc_daily_canonical_key($playerId, $day, $mode, $normalized['rewardId'], $tier);
            return $normalized;
        }
        $target = $curve[$tier];
        $prev = $curve[$serverFromTier] ?? ['xp' => 0, 'seeds' => 0, 'terps' => 0];
        $normalized['xp'] = max(0, (int)$target['xp'] - (int)$prev['xp']);
        $normalized['seeds'] = max(0, (int)$target['seeds'] - (int)$prev['seeds']);
        $normalized['terps'] = max(0, (int)$target['terps'] - (int)$prev['terps']);
        $normalized['label'] = (string)$target['label'];
        $normalized['type'] = 'tier';
        $normalized['tier'] = $tier;
        $normalized['fromTier'] = $serverFromTier;
        $normalized['rewardId'] = $mode . '_' . $tier;
        $normalized['rewardKey'] = bc_daily_canonical_key($playerId, $day, $mode, $normalized['rewardId'], $tier);
        return $normalized;
    }

    // Legacy-Fallback fuer unbekannte Daily-Quellen: klein und hart gedeckelt.
    $normalized['label'] = bc_clean_string($reward['label'] ?? 'Daily Reward', 80) ?: 'Daily Reward';
    $normalized['xp'] = max(0, min(120, (int)($reward['xp'] ?? (($reward['type'] ?? '') === 'xp' ? ($reward['amount'] ?? 0) : 0))));
    $normalized['seeds'] = max(0, min(35, (int)($reward['seeds'] ?? (($reward['type'] ?? '') === 'seeds' ? ($reward['amount'] ?? 0) : 0))));
    $normalized['terps'] = max(0, min(1, (int)($reward['terps'] ?? (($reward['type'] ?? '') === 'terps' ? ($reward['amount'] ?? 0) : 0))));
    $normalized['buff'] = bc_clean_string($reward['buff'] ?? '', 48);
    $normalized['rewardId'] = $rewardId ?: 'legacy_daily_reward';
    $normalized['rewardKey'] = bc_daily_canonical_key($playerId, $day, $mode ?: 'daily', $normalized['rewardId']);
    return $normalized;
}
