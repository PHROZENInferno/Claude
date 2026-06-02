# BCBSDCR 1.9.8:24 – Version / Hall / Profile Return Hotfix

Build: `BCBSDC2-1.9.8-version-hall-profile-return-r24`  
Datum: 2026-06-01

## Fixes

- Alle primären Runtime-Versionquellen wurden auf `1.9.8:24` vereinheitlicht:
  - `src/version.js`
  - `js/config/config-build.js`
  - `index.html`
  - `index.debug.html`
  - `runtime-diagnostics.html`
  - `manifest.json`
  - `manifest.webmanifest`
  - `service-worker.js`
  - `admin.html`
  - `admin/js/admin-sections.js`
- Alter Service-Worker-/Loader-Cache `pixi-shield-anchor-r16` wurde aus den aktiven Runtime-Dateien entfernt.
- Asset-Cache wurde auf `assetpack-core-2026-06-01-r24` angehoben.
- Sprite-Atlas-Persistenzcache wurde von `sprite-atlas-v1.4.0` auf `sprite-atlas-v1.9.8-r24` gehoben.
- Hall-of-Flame-Loader erhielt eine zusätzliche Legacy-`arcade`-Fallbackabfrage für Classic-Desktop, falls ein Host noch alte/stale PHP-Dateien ausliefert.
- Hall-of-Flame zeigt API-/Leerzustände klarer im Statusbereich an.
- Profil-/Stats-Overlay merkt sich jetzt den ursprünglichen Rücksprungkontext. Back/Close führt zurück zur vorherigen Seite statt hart ins PLAY/Arcade-Menü.

## Absichtlich unverändert

- Globaler Highscore-Submit bleibt accountgebunden.
- Run-Token, Nonce, Server-Proof und Anti-Cheat bleiben aktiv.
- Neue geflaggte Submits werden nicht global veröffentlicht.
- Hall-of-Flame-Readpfad bleibt r19-kompatibel und koppelt die Anzeige nicht an Account-Zeilen.

## Prüfung

- PHP lint: `server/api.php`, `server/sql_runtime/rewards_runs.php`, `server/security.php`, `server/modes.php`, `server/version.php`
- JS syntax: Profile/Menu/Hall/SpriteAtlas/Build-Dateien
- `tools/version-hall-profile-return-19824-smoke.js`
- `tools/highscore-display-recovery-19822-smoke.js`
- `tools/highscore-display-submit-layout-19823-smoke.js`
- `tools/hall-flame-highscore-label-19821-smoke.js`
- `tools/highscore-submit-token-171-smoke.js`
- `tools/highscore-submit-render-173-smoke.js`
- `tools/runtime-js-error-smoke.js`
- `tools/version-consistency-smoke.js`
- `tools/manifest-installability-smoke.js`
