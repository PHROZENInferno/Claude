# BCBSDCR 1.9.8 r25 - Cache / Highscore Display Repair

## Fokus
- Ingame-/InfernoHub-Version darf nicht mehr aus alten r21/r24 Cache-Buckets erscheinen.
- Hall-of-Flame muss wieder publizierte Legacy-Highscores anzeigen, auch wenn SQL leer ist oder auf JSON-Legacy-Daten zurückgefallen werden muss.
- Sprite-Atlas-Metadaten bleiben auf der aktiven 1.9.8-r25 Linie.

## Änderungen
- `server/version.php` liest `PATCH_VERSION` und `CODE_CACHE_VERSION` kommentarsicher aus `src/version.js` und nutzt nicht mehr einen generischen mtime-only Cache-Key.
- `index.php` sendet No-Store Header und setzt `BCBSDC_PATCH_VERSION`, `BCBSDC_CODE_VERSION` und `BCBSDC_CODE_CACHE_VERSION` explizit.
- `service-worker.js` löscht alte `bcbsdc-*` Caches beim Install und lädt JS/CSS/Manifest künftig network-first.
- `pwa-update-manager.js` löscht alte BCBSDC Cache-Buckets bei Code-Cache-Versionswechsel.
- `hud-state-api.js` zeigt für die HUD-Revision die Patch-Version statt nur `BCBSDC2-1.9.8`.
- `server/sql_runtime/rewards_runs.php` ergänzt JSON-Legacy-Fallback für leere SQL-Toplisten.
- `server/api.php` nutzt denselben normalisierten Fallback auch im File-Storage-Pfad.

## Tests
- PHP Syntax: `index.php`, `server/version.php`, `server/api.php`, `server/config.php`, `server/sql_runtime/rewards_runs.php`.
- JS Syntax: Loader/Version/Config/Hall/HUD/PWA/Sprite-Atlas/Service-Worker.
- Version smoke: aktive Runtime-Quellen enthalten keine r21/r24 Cache- oder Sprite-Atlas Marker mehr.
- Highscore fallback smoke: `classic_desktop` liest `classic_desktop` und Legacy-`arcade` aus JSON-Fallback.
