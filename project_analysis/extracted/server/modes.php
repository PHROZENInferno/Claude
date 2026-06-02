<?php
/**
 * Canonical game/score mode registry.
 *
 * Purpose:
 * - Keep client-facing arcade variants, server validation, JSON storage and SQL
 *   buckets aligned.
 * - Accept legacy aliases without continuing to write them as new canonical data.
 */
declare(strict_types=1);

function bc_score_mode_alias_map(): array
{
    return [
        'arcade_classic' => 'classic_desktop',
        'classic' => 'classic_desktop',
        'classic_desktop' => 'classic_desktop',
        'classic_mobile' => 'classic_mobile',

        'arcade_bud_bunker' => 'bud_bunker_desktop',
        'bud_bunker' => 'bud_bunker_desktop',
        'bud_bunker_desktop' => 'bud_bunker_desktop',
        'bud_bunker_mobile' => 'bud_bunker_mobile',

        // 1.3.93 legacy names. Accepted as input, never written as new data.
        'arcade_bud_hunter' => 'bud_bunker_desktop',
        'bud_hunter' => 'bud_bunker_desktop',
        'bud_hunter_desktop' => 'bud_bunker_desktop',
        'bud_hunter_mobile' => 'bud_bunker_mobile',
        'budhunter' => 'bud_bunker_desktop',

        'arcade_bug_hunter' => 'bug_hunter_desktop',
        'bug_hunter' => 'bug_hunter_desktop',
        'bug_hunter_desktop' => 'bug_hunter_desktop',
        'bug_hunter_mobile' => 'bug_hunter_mobile',

        'arcade_tutorial' => 'tutorial_desktop',
        'tutorial' => 'tutorial_desktop',
        'tutorial_desktop' => 'tutorial_desktop',
        'tutorial_mobile' => 'tutorial_mobile',

        'arcade' => 'arcade',
        'survival' => 'survival',
        'campaign' => 'campaign',
        'daily' => 'daily',
        'debug' => 'debug',
    ];
}

function bc_score_mode_canonical_modes(): array
{
    return [
        'arcade',
        'classic_desktop',
        'classic_mobile',
        'bud_bunker_desktop',
        'bud_bunker_mobile',
        'bug_hunter_desktop',
        'bug_hunter_mobile',
        'tutorial_desktop',
        'tutorial_mobile',
        'survival',
        'campaign',
        'daily',
        'debug',
    ];
}

function bc_score_mode_legacy_modes(): array
{
    return ['classic', 'bud_hunter_desktop', 'bud_hunter_mobile'];
}

function bc_score_mode_allowed_modes(): array
{
    return array_values(array_unique(array_merge(
        bc_score_mode_canonical_modes(),
        bc_score_mode_legacy_modes(),
        array_keys(bc_score_mode_alias_map())
    )));
}

function bc_canonical_score_mode(string $mode, string $fallback = 'arcade'): string
{
    $mode = strtolower(trim($mode));
    $mode = preg_replace('/[^a-z0-9_\-]/', '', $mode) ?: '';
    $mode = str_replace('-', '_', $mode);
    if ($mode === '') {
        return $fallback;
    }
    $aliases = bc_score_mode_alias_map();
    if (isset($aliases[$mode])) {
        return $aliases[$mode];
    }
    return in_array($mode, bc_score_mode_canonical_modes(), true) ? $mode : $fallback;
}

function bc_score_mode_is_allowed(string $mode): bool
{
    $mode = strtolower(str_replace('-', '_', trim($mode)));
    return in_array($mode, bc_score_mode_allowed_modes(), true)
        || in_array(bc_canonical_score_mode($mode, ''), bc_score_mode_canonical_modes(), true);
}


function bc_score_mode_equivalent_modes(string $mode): array
{
    $canonical = bc_canonical_score_mode($mode);
    $equiv = [$canonical];
    foreach (bc_score_mode_alias_map() as $alias => $target) {
        if ($target === $canonical) {
            $equiv[] = $alias;
        }
    }

    // r22 display compatibility: older public scores were stored as generic
    // "arcade" before the Classic/Desktop-Mobile leaderboard split. Keep new
    // writes canonical, but allow the Hall of Flame Classic desktop board to read
    // those already-published legacy rows instead of showing an empty list.
    if ($canonical === 'classic_desktop') {
        $equiv[] = 'arcade';
    }

    return array_values(array_unique($equiv));
}

function bc_score_mode_device(string $mode): string
{
    $canonical = bc_canonical_score_mode($mode);
    if (str_ends_with($canonical, '_mobile')) return 'mobile';
    if (str_ends_with($canonical, '_desktop')) return 'desktop';
    return '';
}

function bc_score_mode_arcade_variant(string $mode): string
{
    $canonical = bc_canonical_score_mode($mode);
    if (str_starts_with($canonical, 'classic_')) return 'classic';
    if (str_starts_with($canonical, 'bud_bunker_')) return 'bud_bunker';
    if (str_starts_with($canonical, 'bug_hunter_')) return 'bug_hunter';
    if (str_starts_with($canonical, 'tutorial_')) return 'tutorial';
    return $canonical;
}

function bc_normalize_score_mode_in_payload(array $payload): array
{
    $raw = (string)($payload['mode'] ?? $payload['scoreMode'] ?? 'arcade');
    $deviceRaw = strtolower((string)($payload['scoreDevice'] ?? $payload['deviceType'] ?? $payload['device'] ?? ''));
    $device = str_contains($deviceRaw, 'mobile') || str_contains($deviceRaw, 'touch') ? 'mobile' : (str_contains($deviceRaw, 'desktop') ? 'desktop' : '');
    $normalizedRaw = strtolower(str_replace('-', '_', trim($raw)));

    if ($device !== '') {
        if (in_array($normalizedRaw, ['classic', 'arcade_classic'], true)) {
            $normalizedRaw = 'classic_' . $device;
        } elseif (in_array($normalizedRaw, ['bud_bunker', 'arcade_bud_bunker', 'bud_hunter', 'arcade_bud_hunter', 'budhunter'], true)) {
            $normalizedRaw = 'bud_bunker_' . $device;
        } elseif (in_array($normalizedRaw, ['bug_hunter', 'arcade_bug_hunter'], true)) {
            $normalizedRaw = 'bug_hunter_' . $device;
        } elseif (in_array($normalizedRaw, ['tutorial', 'arcade_tutorial'], true)) {
            $normalizedRaw = 'tutorial_' . $device;
        }
    }

    $canonical = bc_canonical_score_mode($normalizedRaw);
    $payload['mode'] = $canonical;
    $payload['scoreMode'] = $canonical;
    $payload['scoreDevice'] = bc_score_mode_device($canonical) ?: ($device ?: ($payload['scoreDevice'] ?? ''));
    $payload['arcadeVariant'] = bc_score_mode_arcade_variant($canonical);
    return $payload;
}


function bc_score_period(string $period): string
{
    $p = strtolower(trim($period));
    if (in_array($p, ['daily', 'day', 'today'], true)) return 'daily';
    if (in_array($p, ['weekly', 'week', 'weekend'], true)) return 'weekly';
    return 'all';
}

function bc_score_period_start_ms(string $period): int
{
    $p = bc_score_period($period);
    $now = time();
    if ($p === 'daily') {
        return strtotime('today 00:00:00 UTC', $now) * 1000;
    }
    if ($p === 'weekly') {
        return strtotime('monday this week 00:00:00 UTC', $now) * 1000;
    }
    return 0;
}
