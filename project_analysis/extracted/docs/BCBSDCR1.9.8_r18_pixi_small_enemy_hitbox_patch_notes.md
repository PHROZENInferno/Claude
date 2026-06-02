# BCBSDCR 1.9.8 r18 - Pixi Small Enemy Hitbox Hotfix

## Summary
Small enemies became too hard to hit after the Pixi gameplay migration because projectile collision still used a tight point-at-current-position test with a very small enemy radius.

## Fixes
- Added swept projectile collision from previous projectile position to current projectile position.
- Added a minimum projectile hit body for small enemies.
- Added extra tolerance for small/fast/flying/swarm enemy behaviours.
- Kept boss hit radii conservative.

## Result
Tiny enemies such as flies, gnats, small pests and swarm-type enemies are noticeably more reliable to hit without turning large enemies into oversized hit targets.
