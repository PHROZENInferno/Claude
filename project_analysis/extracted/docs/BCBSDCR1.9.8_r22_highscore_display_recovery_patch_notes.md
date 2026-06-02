# BCBSDCR 1.9.8 r22 - Highscore Display Recovery Hotfix

## Summary
This patch recovers the Hall of Flame display regression that appeared after the r20 bound-account highscore security hardening.

## Fixes
- Public top-list display no longer hides already-published valid rows only because `player_public_id` is NULL.
- Classic desktop leaderboard also reads legacy generic `arcade` rows, so pre-split highscore data remains visible.
- `/api/highscores/top` can degrade to the JSON top-list handler when SQL is temporarily unavailable instead of blanking the Hall of Flame with HTTP 500.
- Production rate limiting may fall back to the JSON limiter when SQL rate-limit storage is unavailable, as long as `server/data` is writable.

## Security boundary
- Global submit/write remains restricted to bound, logged-in accounts.
- Run token, nonce, server proof, rate limits and anti-cheat validation remain active.
- The compatibility change is read-only and only affects already-published top-list display.

## Deployment note
Do not deploy `server/config.local.php` from source ZIPs. Keep the live config only on the Synology/server.
