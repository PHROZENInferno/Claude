# BCBSDCR1.9.8:12 — Level Transition Video / Spawner Reset

Patch Stand:   1.9.8:12
Client:        BCBSDC2-1.9.8
Cache-Token:   BCBSDC2-1.9.8-level-transition-spawn-reset-r12
Build Hash:    bcbsdc-1.9.8-level-transition-spawn-reset-r12
Build Channel: level-transition-spawn-reset-audit

## Ursache

Das Level-Transition-Video, konkret `assets/vid/level2.mp4`, wurde nicht durch das Medienende beendet, sondern durch den alten 12-Sekunden-Watchdog. Der Renderer hat zwar `ended` verarbeitet, aber `getArcadeTransitionConfig()` deckelte `transitionMaxMs` auf 12000 ms. Sobald das MP4 laenger war, wurde die Stage zu frueh fortgesetzt.

Parallel dazu wurde die Spawner-Progression beim Stagewechsel nur teilweise zurueckgesetzt. Die Episode wurde gesetzt, aber Spawn-Budget, Ereignisstatus, lokale Level-/Elapsed-Ramps und Cooldowns konnten weiter den Druck der vorherigen Stage tragen. Dadurch fuehlte sich Stage 2 direkt nach dem Video nicht wie ein neu gestarteter Abschnitt an.

## Fix

- Stage-Transition-MP4s wie `level2.mp4` laufen jetzt vollständig bis zum natuerlichen `ended`-Event.
- `transitionMaxMs` ist nur noch ein Broken-Media-Fallback und steht auf 90000 ms.
- `transitionPlayFull: true` und `transitionAllowSkip: false` verhindern versehentliches Abbrechen durch Pointer-/Touch-Input.
- Stall-Fallback wurde auf 12000 ms angehoben, damit Raspberry-Pi-/Mobile-Buffering nicht vorschnell beendet.
- Beim Start einer Arcade-Episode werden `arcadeEpisodeStartedAt`, `arcadeEpisodeStartLevel` und `arcadeEpisodeResetSerial` gesetzt.
- Spawn-Budget-Ramps verwenden ab Episode 2 die Episode-local Timeline statt globaler Run-Zeit.
- Die neue Episode uebernimmt kein altes `spawnBudget` mehr aus der vorherigen Stage.
- Arcade-Event-Progression, aktive Events, Wave-State, Lane-Wiederholung, Drops, Enemies und Projectiles werden beim Stagewechsel zurueckgesetzt.
- Neue Stage-Grace-Zeiten: Enemy 6s, Special 8s.

## Regression

`tools/level-transition-spawn-reset-19812-smoke.js` prueft:

- r12 Version/Cachetoken
- `level2.mp4` Mapping
- Full-play Transition Config
- kein 12s-Metadata-Clamp mehr
- Skip nur opt-in
- Episode-local Spawn-Budget
- Episode-local Spawn-Timeline
- kein Merge des alten Stage-Budgets
- Arcade-Event-/Spawner-Reset beim Episode-Beginn
