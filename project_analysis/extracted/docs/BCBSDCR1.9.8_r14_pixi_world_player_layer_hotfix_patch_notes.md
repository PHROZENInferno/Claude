# BCBSDCR 1.9.8:16 — Pixi World Player Layer Hotfix

## Ziel

Behebt den Render-/Hitbox-Split nach der Codex-Umstellung auf PixiJS: Gameplay-Sprites dürfen nicht mehr halb im Pixi-World-Layer und halb im Canvas2D-Layer liegen.

## Geändert

- `js/render/pixi-vfx-layer.js`
  - Player Pod wird jetzt im Pixi-Gameplay-Container gerendert.
  - Waffen-/Hardpoint-Visuals werden jetzt im Pixi-Gameplay-Container gerendert.
  - Drohnen werden jetzt im Pixi-Gameplay-Container gerendert.
  - Shield-Bubble-Fallback wird im Pixi-World-Space gerendert.
  - Pixi-Größe wird auf logische Canvas-/World-Koordinaten synchronisiert, nicht mehr auf DPR-Backing-Pixel.
  - `state.lastGameplayLayer = "pixi-world"` und `state.lastGameplayIncludesPlayer = true` als Diagnosemarker ergänzt.

- `js/render/render-gameplay.js`
  - Canvas2D rendert Pod/Drohnen/Waffen nur noch als kompletter Fallback, wenn Pixi-Gameplay nicht verfügbar ist.
  - Verhindert doppelte oder versetzte Darstellung zwischen Pixi-Sprites und Canvas-HUD.

- `js/config/config-renderer.js`
  - Pixi explizit nicht mehr als reiner VFX-Renderer markiert.
  - `gameplaySprites: true` und `compositeGameplayToCanvas: true` explizit gesetzt.

- `tools/pixi-world-player-layer-19814-smoke.js`
  - Neuer Smoke-Test für vollständigen Pixi-World-Layer inklusive Player Pod, Waffen und Drohnen.

## Warum

Vorher meldete der Pixi-Pfad bereits „Gameplay gerendert“, enthielt aber nur Drops, Gegner, Projektile und Partikel. Pod, Drohnen und Waffen wurden weiterhin danach über Canvas2D gezeichnet. Bei Mobile-/HiDPI-/Raspberry-Pi-Profilen konnte dadurch die sichtbare Spielerposition von `app.net.x/y` abweichen, obwohl die Collision Detection korrekt mit `app.net.x/y` arbeitete.

## Erwarteter Effekt

- Sichtbarer Player Pod und Kollisionsmittelpunkt bleiben deckungsgleich.
- Drohnen und Waffen bewegen sich im selben World-Koordinatenraum wie Gegner, Drops und Projektile.
- Weniger visuelle Hitbox-Abweichung bei DPR, Mobile-Portrait, Screen-Shake, Zoom und Pixi-Compositing.
- Canvas2D bleibt HUD/UI/Fallback.

## Tests

- `node tools/pixi-gameplay-renderer-smoke.js`
- `node tools/pixi-world-player-layer-19814-smoke.js`
- `node tools/pixi-low-power-profile-smoke.js`
- `node tools/performance-pixi-audio-cache-smoke.js`
- `node tools/mobile-audio-pod-vfx-smoke.js`
- `node tools/phase65-pod-vacmag-smoke.js`
- `node tools/runtime-js-error-smoke.js`
- `node tools/highscore-submit-render-173-smoke.js`
- `node tools/highscore-hall-period-refresh-19812-smoke.js`
- `node tools/run-submit-e2e-smoke.js`
- `node tools/mobile-ui-bound-highscore-178-smoke.js`
- `node tools/version-consistency-smoke.js`
