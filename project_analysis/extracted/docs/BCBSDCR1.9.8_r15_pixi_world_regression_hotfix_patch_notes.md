# BCBSDCR 1.9.8:16 — Pixi World Regression Hotfix

## Ziel

Dieser Patch beseitigt die Folgefehler aus der Pixi-Gameplay-Umstellung nach 1.9.8:14, ohne den Grundsatz aufzugeben: Gameplay-Sprites bleiben im Pixi-World-Layer, Canvas2D bleibt HUD/UI/Fallback.

## Behobene Punkte

- Player-Select benötigt keinen zweiten Bestätigungsklick mehr. Ein Klick auf die Profilzeile aktiviert das Profil direkt über `startWithSelectedProfile()`; geschützte Profile gehen weiterhin in den Passwort-Login.
- Pixi-Projektile wurden optisch an die alte Canvas2D-Version angeglichen. Portiert sind Trail- und Core-Branches für Beam/Burst, Needle/Beam, Rocket/Missile, Grenade, Flame/Flamethrower, Vortex/Wave/Reality, Nanite, Fracture, Spark/Swarm und Smoke.
- Shield-Bubble wird im Pixi-World-Layer wieder sichtbar gerendert. Der Mittelpunkt nutzt den Pod-FX-Offset wie die alte Canvas2D-Version; zusätzlich werden Rim, Film, Highlights, Hit-Spots und Crack-Linien gezeichnet.
- UV-Laser-TimeSlow wurde verstärkt: Ziel-Zeitskala `0.30`, schnelleres Fade-In (`260ms`) und längeres Fade-Out (`1450ms`).
- Bud-Fallgeschwindigkeit startet niedriger und ramped danach hoch. Spawn-System und Drop-Entity-Fallback nutzen denselben Early-Tempo-Faktor, damit beide Pfade gleich reagieren.

## Geänderte Dateien

- `js/render/pixi-vfx-layer.js`
- `js/input/input-pointer-router.js`
- `js/game/progression.js`
- `js/systems/drop-system.js`
- `js/systems/spawn-system.js`
- `js/entities/drops.js`
- Version-/Cache-Dateien und Dokumentation

## Smoke-Test

- `tools/pixi-world-regression-19815-smoke.js`

## Cache

- `PATCH_VERSION`: `1.9.8:16`
- `CODE_CACHE_VERSION`: `BCBSDC2-1.9.8-pixi-shield-anchor-r16`
