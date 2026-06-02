# BCBSDCR 1.9.8 r23 - Highscore Display + Submit Layout Hotfix

## Summary
This patch uses r22 as the base, keeps the current global submit security path, and restores the Hall-of-Flame public display semantics to the last known working r19 behavior.

## Fixes
- Hall of Flame SQL top-list read now mirrors the r19 display path: mode/period filtering remains, but the public board is no longer strict-filtered to `anticheat_status = 'valid'`.
- JSON fallback top-list read mirrors the same r19 display behavior and no longer hides already-existing fallback rows via extra `risk`/`flags` filters.
- Current global submit remains unchanged: bound account, server run token, nonce, proof, anti-cheat rejection and valid-only submit ranking stay active.
- Game-over highscore submit footer now has a dedicated clipped status panel between the One-More-Run teaser and the button block.
- TRUST/status/bound-account/detail lines are drawn through a guarded line writer so they cannot overpaint the teaser box or the buttons on narrow mobile layouts.

## Security boundary
- This is a read/display compatibility change for Hall of Flame.
- Submit/write remains account-bound and token-protected.
- New anti-cheat-flagged submissions are still rejected before publication.

## Validation
- PHP lint: `server/api.php`, `server/sql_runtime/rewards_runs.php`, `server/security.php`, `server/modes.php`.
- JS syntax: `js/render/render-gameover-screen.js`.
- Smokes: `highscore-display-submit-layout-19823`, `highscore-display-recovery-19822`, `hall-flame-highscore-label-19821`, `highscore-submit-render-173`, `highscore-submit-token-171`, `runtime-js-error-smoke`.
