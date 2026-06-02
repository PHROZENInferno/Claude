# BudCatcher BudStorm Drop Control

Revision: **1.9.8**  
Client-Version: **BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Dieses Paket ist der **1.9.8:24 Version-/Hall-/Profil-Rücksprung-Hotfix-Stand**. Der Stand behält 1.9.8:10 Attract Ads/Full-MP4-Playback, 1.9.8:9 Attract Mode/NERO TerpBooster, 1.9.8:8 Mobile-Hilfe, 1.9.8:7 TerpMatch-Mobile, 1.9.8:6 Enemy-Facing/Orientation, 1.9.8:5 Enemy-Progression und Flameball-Level-6 sowie die 1.9.8:4-Projektstatistik für InfernoHub/Admin bei. 1.9.8:12 behaelt die Raspberry-Pi-Performance-Optimierungen bei und korrigiert Arcade-Level-Transitionvideos sowie den Spawner-Reset nach Stagewechseln.

## Schnellstart lokal

```bash
php -S localhost:8080
```

Danach öffnen:

```txt
http://localhost:8080/index.php
```

Statischer Fallback:

```txt
http://localhost:8080/index.html
```

Admin-Panel:

```txt
http://localhost:8080/admin.html
```

## Aktive Build-Kennung

```txt
CONFIG.VERSION              1.9.8
CONFIG.CLIENT_VERSION       BCBSDC2-1.9.8
CONFIG.BUILD_CHANNEL        version-hall-profile-return-hotfix
CONFIG.BUILD_HASH           bcbsdc-1.9.8-version-hall-profile-return-r24
Code-Version                BCBSDC2-1.9.8-version-hall-profile-return-r24
Asset-Pack-Version          assetpack-core-2026-06-01-r24
Audio-Pack-Version          assetpack-audio-2026-06-01-r24
Service Worker Static Cache bcbsdc-static-BCBSDC2-1.9.8-version-hall-profile-return-r24
Service Worker Asset Cache  bcbsdc-assets-assetpack-core-2026-06-01-r24
```

## Kernmodule

| Bereich | Dateien |
|---|---|
| Boot / Version | `src/version.js`, `js/boot/loader.js`, `js/boot/loader-manifest.js`, `js/config/config-build.js` |
| Gameplay | `js/game/*`, `js/systems/*`, `js/data/*` |
| Rendering / UI | `js/render/*`, `js/gfx/*`, `js/ui/*` |
| Audio | `js/audio/*` |
| Services | `js/services/*`, `js/services/runtime-config-service.js` |
| Backend | `server/api.php`, `server/storage.php`, `server/sql_runtime.php`, `server/sql_runtime/*` |
| SQL | `sql/000_install_all.sql`, `sql/CURRENT_SCHEMA.sql`, nummerierte Migrationen |
| Admin | `admin.html`, `admin_tools/*` |
| Dokumentation | `docs/*.md`, `sql/README.md`, `server/maintenance/README_DS220_Aufgabenplaner.md` |


## Wichtigste 1.9.8-Änderungen

- 1.9.8:12: Level-Transition-MP4s wie `level2.mp4` laufen jetzt bis zum natuerlichen Videoende; der alte 12s-Watchdog ist nur noch Fallback. Beim Episodewechsel wird die Spawner-Progression episode-local zurueckgesetzt und alte Stage-Budgets/Events werden nicht mehr uebernommen.
- 1.9.8:11: Raspberry-Pi-/Low-Power-Performance-Profil ergänzt. Linux-ARM-/SBC-Desktops landen nicht mehr automatisch in `desktopHigh`, sondern in `desktopPi` mit Canvas2D, DPR-Cap, kleineren Offscreen-Buffern, deaktivierten Shader-/Pixi-/Shadow-/Filter-FX, härteren VFX-Budgets, räumlicher Projektil/Gegner-Kollisionssuche, in-place Gameplay-Array-Kompaktierung und reduzierter Preload-Decode-Concurrency.

- 1.9.8:10: Menü-Idle-/Attract-Loop erweitert. `actionplay.mp4` und `tutorialplay.mp4` werden jetzt vollständig bis zum natürlichen Videoende abgespielt; die bisherigen 28s-/4er-Segmentwerte bleiben nur als Metadaten/Fallback erhalten. Nach dem Live-Hall-of-Flame-Sweep folgt ein Ad-Sweep durch `assets/img/ads/ad_01.png` bis `assets/img/ads/ad_06.png` mit Überblendung und 30 Sekunden Menüpause vor dem nächsten Loop.

- 1.9.8:9: Attract Mode / Idle Demo Loop ergänzt. Nach 120–180 Sekunden ohne Input im Menü startet automatisch Intro-Video, `assets/vid/vid_action-play.mp4`, `assets/vid/vid_tutorial-play.mp4`, ein live gerenderter Hall-of-Flame-Sweep durch Leaderboards und Rekordtafeln sowie anschließend 30 Sekunden Menüpause. Jeder Pointer-/Touch-/Keyboard-/Wheel-Input beendet die Vorschau sofort. MP4-Range-Requests umgehen den Service-Worker-Cache, damit Video-Streaming auf Mobile nicht blockiert. Zusätzlich: neues Drop-Item **NERO TerpBooster** (`assets/img/items/item_pickup-nero.png`) triggert beim Einsammeln einen Giant-Bud-Drop-Burst.

- 1.9.8:8: Mobile-Hilfe/Anleitung gehärtet. Briefing-Panelhöhen werden aus realen Text-Wraps berechnet, die Panels clippen ihren Inhalt, Phone-Portrait nutzt einspaltige Tutorial-Karten mit höherer Zeilenreserve, der Scrollbereich startet unter dem kompletten dreizeiligen Titel, Footer/Safe-Zones sind vergrößert, und mobile Detail-Popups bekommen mehr Höhe für Strategiehinweise. Damit dürfen Texte, Cards, Scrollbereich und Footer in der Hilfe nicht mehr übereinander liegen.

- 1.9.8:7: TerpMatch-Portrait-Layout anhand des realen mobilen Screenshots gehärtet. Karten verwenden im Portrait 80% Max-Fit statt 86%, das HUD wird in sechs gleichmäßige Spalten innerhalb des gemalten Top-Rahmens gesetzt, Footer-Buttons und ANLEITUNG sitzen oberhalb des Skin-Logos, und Statuszeilen werden nur gezeichnet, wenn zwischen Kartenblock und Buttons tatsächlich Platz vorhanden ist.

- 1.9.8:6: Enemy-Facing-Mapping ergänzt (`L/R/O/U` = links/rechts/oben/unten). Aktive Spawn-Gegner tragen `assetFacing`, `assetFacingCodes` und `assetFacingPrimary`; der Renderer spiegelt oder rotiert Sprites anhand der Bewegungsrichtung, damit Kopf/Maul/Schussrichtung nicht rückwärts läuft.
- 1.9.8:6: E1-E12 verwenden primär großgeschriebene Pfade `E1_*.png` bis `E12_*.png`; alte kleine `e*`-Pfade bleiben nur als defensiver Fallback für Alt-Assetpacks.

- 1.9.8:5: Neue Enemy-Gruppen aktiv in Gameplay/Spawner/Progression: E1-E12 Mutated, E13-E24 Organic, E25-E36 Horizontal Flyby, E46-E54 plus E65-E67 Standard Growbox und E55-E61 Cyber Drone. Hilfe und Arcade-Tutorial listen diese Gruppen inklusive E##-Frame-Serien und Konterhinweisen.
- 1.9.8:5: Waffe Level 6 ist jetzt `Flame Ball Purger` mit `kind: fire`, `projectileMode: flameballs` und Burn/Ash-Impact; der alte `flamethrower`-Pfad erzeugt dafür keine feste Säule mehr.

- 1.9.8:4: InfernoHub/Admin Projektstatistik mit Live-Assetzählung, Speicherverbrauch, Projektdateien, Codezeilen und Entwicklungsdauer; Service Worker liefert diese Werte nicht aus Cache.
- 1.9.8-r4: TerpMatch-Karten sind auf 86% der Max-Fit-Größe gesetzt (`TERP_CARD_SCALE_198_R3 = 0.86`), die HUD-Zeile liegt tiefer im gemalten Innenrahmen, und die Enemy-Asset-Mappingtabelle enthält die E##-Frame-Serien inklusive `E54_1.png`–`E54_3.png` als Weiße-Fliege-Schwarm.

- Aktive Entry-Points, Loader, Service Worker, Manifest und Admin-Loginfläche zeigen jetzt 1.9.8 / BCBSDC2-1.9.8.
- Admin wurde in drei Hauptbereiche gegliedert: Spielerverwaltung, Spiel- und Eventverwaltung, Spiel Dev Editor. Die Bereichsdefinitionen liegen in `admin/js/admin-sections.js`.
- Spielerübersicht zeigt gebunden/nicht gebunden, aktiviert/offen und online/offline pro Spieler; Dashboard zeigt Online-Accounts / alle Accounts.
- TerpMatch: aktiver Runtime-Pfad schützt HUD/Button-Rects vor alten Projekt-/Debug-Positionen, setzt die HUD-Zeile in den Skinrahmen, zentriert den 4x4-Kartenblock, skaliert Einzelkarten auf 84%/80% der Max-Fit-Größe und nutzt in Anleitung/Guide PNG-Thumbnails vor Icon-Fallback.
- Mobile Scroll-Performance: reine `visualViewport`-Scroll-Events triggern kein teures Resize mehr; Canvas-Rect-Hit-Tests sind kurz gecached.
- Button-Tooltips bleiben nach Touch/Tap kurz sichtbar und sind für Menü- und Submenübuttons über Sprachkeys gepflegt.

## Wichtigste 1.9.7-Änderungen

### TerpMatch/InfernoHub Rework R2
- Erzwingt neue Code-/Service-Worker-Cache-Tokens innerhalb des 1.9.7-Standes, damit Browser nicht alte 1.9.7-Renderdateien ausliefern.
- Zentriert den TerpMatch-Kartenblock im sichtbaren Skin, hebt die HUD-Zeile an und lädt Guide-Thumbnails vor.
- Ergänzt InfernoHub-/Footer-Tooltips und Hall-of-Flame-Header-Reserve.


### Mobile Asset Cache

Code- und Asset-Version sind getrennt. JS/CSS werden über `BCBSDC_CODE_VERSION` geladen, `/assets/*` über `BCBSDC_ASSET_VERSION`. Dadurch bleibt der große Asset-Cache bei reinen Codepatches erhalten.

```txt
window.BCBSDC_CODE_VERSION  = BCBSDC2-1.9.8-mobile-help-layout-r8
window.BCBSDC_ASSET_VERSION = assetpack-core-2026-06-01-r24
```

Der Service Worker hält `/assets/*` cache-first in `bcbsdc-assets-assetpack-core-2026-06-01-r24`. Audio- und Videodateien (`mp3`, `m4a`, `aac`, `mp4`, `webm`) sind in Cache- und Versionierungslogik berücksichtigt.

### Asset-Kompression

`assets/vfx/vfx_vacmag-whirlpool.png` wurde palettenbasiert reduziert:

```txt
vorher ca. 1.284 KB
nachher ca.   230 KB
```

Der vollständige Haupt-Asset-Pack liegt nicht komplett im Release-ZIP. Weitere Reduktion braucht die externe Asset-Dateiliste mit Zielnamen/Verwendung.

### Spielernamen

Spielernamen werden client- und serverseitig auf maximal **12 Zeichen** normalisiert. Tags wie `#1234` werden nicht als Namenslänge gezählt, sondern getrennt behandelt.

### Buttontexte

Lange Buttonlabels wurden in DE/EN/PT/ZH/NL gekürzt, damit Mobile-Menüs weniger Überlauf produzieren. Detailtexte bleiben weiterhin in den Sprachpacks vorhanden; nur Buttonflächen nutzen kurze Labels.

### Drop-/Spawn-/SQL-Audit

- `drop-system.js`: Kollisionskontext wird pro Frame vorgerechnet; Hotpath-Allokationen wurden reduziert.
- `spawn-system.js`: Wave-Spawning hat ein pro-Frame-Cap gegen Delay-Spiralen auf langsamen Geräten.
- `server/sql_runtime.php`: `bc_sql_runtime_module_status()` prüft zentrale Funktionspfade der SQL-Module.

## Wichtige 1.9.4-Basisfunktionen

### Admin Daily Unlock

Der Admin-Editor kann Daily Games gezielt freischalten oder sperren. Die Werte werden in `admin_config.featureFlags` und `admin_config.dailyUi` gespeichert und über einen strikt whitelisted Public-Config-Endpunkt in die Runtime geladen:

```txt
GET server/api.php/api/config/public
GET server/api.php/api/public/config
GET server/api.php/config/public
```

Öffentlich ausgeliefert werden nur Feature-Gates und Daily-UI-Schalter. Admin-Token, Rollen, Spielerlisten, Nachrichten oder interne Configs werden nicht veröffentlicht.

### Vergleichsstatistiken

Spielerrelevante Statistiken werden als normalisierte 7-Punkt-Balken dargestellt. Abgedeckt sind Items/Drops, Enemys, Drones, Projectiles, Pods und Waffen-/Upgrade-Stufen. Die Werte sind relative Vergleiche innerhalb derselben Objektfamilie.

### Flammenwerfer

Der Flammenwerfer arbeitet als Feuerprojektil-Waffe und erzeugt bei Kills einen Burn-to-Ash-Impact mit Funken-/Rauch-/Hit-FX. Normale Waffenlogik und bestehende Collision-Flows bleiben erhalten.

## SQL-Strategie

Die vielen separaten SQL-Dateien sind **nicht zwingend nötig**, aber sinnvoll als nachvollziehbare Migrationen. Für frische Installationen gibt es zwei Wege:

```bash
cd sql
mysql -u USER -p < 000_install_all.sql
```

oder als Ein-Datei-Snapshot:

```bash
mysql -u USER -p < sql/CURRENT_SCHEMA.sql
```

Bestehende Installationen sollten weiter die nummerierten Migrationen nutzen, damit keine Daten überschrieben werden.

## Mobile Fullscreen / Home Screen

iPhone/iPad: Safari öffnen → Teilen → Zum Home-Bildschirm → App-Symbol starten. Android: Browser-Menü → App installieren oder Zum Startbildschirm hinzufügen. Automatisch erzwingen kann die Web-App das nicht; Android bietet nur bei installierbarer PWA einen user-geklickten Install-Prompt.

## Deploy-Hinweise

- Release-ZIP enthält bewusst nicht den vollständigen externen Haupt-Asset-Pack.
- Auf dem Server müssen `assets/img/*`, `assets/audio/*` und `assets/video/*` vollständig vorhanden bleiben.
- Bei reinen Codepatches muss `BCBSDC_ASSET_VERSION` unverändert bleiben, sonst lädt der Client den Asset-Pack bewusst neu.
- Bei Assetänderungen muss `BCBSDC_ASSET_VERSION` erhöht werden, damit Clients neue Dateien sicher erhalten.
- Keine neue Pflicht-SQL-Schema-Migration für 1.9.8; Dashboard-/Account-Zusammenfassungen nutzen bestehende Accountfelder.

## Validierung

Empfohlene lokale Checks:

```bash
node tools/release-smoke.js
node tools/runtime-js-error-smoke.js index.html
node tools/runtime-js-error-smoke.js index.debug.html
php -l server/api.php
```

Für Komplettprüfung:

```bash
for f in tools/*-smoke.js; do node "$f" || exit 1; done
```

## 1.9.8:5 Enemy Progression / Flame Ball Purger

Der aktive Enemy-Katalog enthält jetzt 56 Spawn-Typen aus den E##-Serien:

```txt
E1-E12    Mutierte Gegner
E13-E24   Organische Gegner
E25-E36   horizontale Flyby-Gegner
E46-E54   normale Standard-Growbox-Gegner
E55-E61   Cyber-Drone-Gegner
E65-E67   zusätzliche Standard-Growbox-Gegner
```

`js/data/enemy-data.js` hält Taxonomie, Frame-Mapping, Unlock-Level, Spawn-Gewicht, Verhalten und Hilfe-Metadaten. `js/data/device-data.js` registriert die passenden `enemy...1/2/3`-Frame-Keys mit Fallbacks auf vorhandene Einzel- oder Legacy-Sprites. `spawn-system.js`, `spawn-profile.js` und `mission-system.js` nutzen die neuen Familien-Biases für Arcade- und Campaign-Progression.

Waffe Level 6 wurde im aktiven Combat-Katalog von `flamethrower` auf `fire`/`flameballs` geändert. Dadurch entstehen echte Flammenball-Projektile mit Burn/Ash-Impact; die alte Säulenaggregation bleibt nur für explizite Flamethrower-Projektile verfügbar.

## 1.9.8:4 Projektstatistik / Build-Fairplay

Der 1.9.8:4-Stand ergänzt eine zentrale serverseitige Projektstatistik. `server/project_stats.php` zählt die tatsächlich vorhandenen Serverdateien und liefert aggregierte Werte für InfernoHub und Admin:

```txt
Bilddaten / Videodaten / Textdaten / Audiodaten mit Speicherverbrauch
Projektdateien gesamt
Projekt-Codezeilen gesamt
Projekt-Entwicklungsdauer in Tage:Stunden:Minuten
```

Der InfernoHub zeigt diese Daten im `BUILD / FAIR PLAY`-Bereich. Der Adminbereich enthält zusätzlich den neuen Navigationspunkt `Projektstatistik` und bindet dieselben Werte in die Übersicht ein. Der Service Worker wurde auf `BCBSDC2-1.9.8-version-hall-profile-return-r24` erhöht und bedient Projektstatistik-Endpunkte nicht aus dem Cache.


## 1.9.8:5 Enemy-/Spawner-/Flameball-Reparatur

Dieser Stand aktiviert die neuen Enemy-Familien im Gameplay und im Arcade-Tutorial. Waffe Level 6 ist kein fester Flammenstrahl mehr, sondern wirft sichtbare Flammenball-Projektile mit Burn-/Ash-Impact.

