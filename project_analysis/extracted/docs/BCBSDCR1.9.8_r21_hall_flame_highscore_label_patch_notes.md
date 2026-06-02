# BCBSDCR 1.9.8 r21 - Hall of Flame Display / Bug Hunter Label Hotfix

## Summary
This hotfix fixes two regressions after the secure-bound-highscore patch.

## Fixes
- Hall of Flame no longer hides valid published highscore rows just because they do not have a matching active row in the new accounts table.
- Global score submission remains restricted to bound, logged-in accounts.
- The arcade mode label is restored to `BUG HUNTER` across runtime translation maps; it must not display as `BUG`, `BUGS`, `PRAGAS`, or localized short labels.

## Security boundary
The public top-list endpoint displays already-published valid leaderboard rows. The write path remains protected by account-bound session checks, run-token validation, nonce/server-proof validation, rate limits, and anti-cheat.
