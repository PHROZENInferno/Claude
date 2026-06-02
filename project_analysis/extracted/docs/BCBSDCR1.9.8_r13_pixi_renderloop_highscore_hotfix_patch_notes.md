# BCBSDCR 1.9.8:13 — Pixi Renderloop / Highscore UI Hotfix

Datum: 2026-06-01  
Cache-Token: `BCBSDC2-1.9.8-pixi-renderloop-hotfix-r13`  
Asset-Pack: `assetpack-core-2026-05-29` unverändert

## Ursache

Die Codex-Umstellung auf PixiJS/WebGL als Gameplay-Renderer hatte in `js/render/render-gameplay.js` eine doppelte Block-Deklaration von `const pixiGameplayRendered` hinterlassen. Das ist ein harter JavaScript-Syntaxfehler. Der Browser bricht dadurch den Script-Load ab, wodurch auch eigentlich unabhängige UI-Pfade wie Game-Over, Highscore-Anzeige und Submit-Button nicht mehr zuverlässig funktionieren.

## Fix

- Doppelte `pixiGameplayRendered`-Deklaration entfernt.
- PixiJS bleibt der bevorzugte Gameplay-Renderer für Drops, Gegner, Projektile und Partikel.
- Canvas2D bleibt UI-/HUD-Renderer und übernimmt Gameplay-Sprites automatisch als Fallback, wenn Pixi nicht bereit ist oder ausfällt.
- Pixi-Gameplay- und Pixi-Overlay-Renderfehler werden abgefangen, der Pixi-Layer wird geleert und der Canvas2D-Fallback bleibt aktiv.
- GPU-Shader-Overlay wird ebenfalls gegen Render-Ausnahmen gehärtet, damit ein Shader-/WebGL-Fehler nicht mehr den Haupt-Renderloop stoppt.

## Validierung

Erfolgreich ausgeführt:

- JavaScript-Syntaxcheck für `js/`, `src/`, `tools/`
- PHP-Lint für `server/` und `admin/`
- Highscore-Submit-/Board-Smokes
- Highscore-Token-/Gate-/Button-Smokes
- Highscore-Hall-Period-Refresh-Smoke
- Run-Submit-E2E-Smoke
- Server-Route-Parity-Smoke
- Mobile-UI-Bound-Highscore-Smoke
- Pixi-Gameplay-Renderer-Smoke
- Raspberry-Pi-Performance-Smoke
- Level-Transition-/Spawner-Reset-Smoke
- Runtime-JS-Error-Smoke
- Version-Consistency-Smoke
