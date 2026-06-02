# BCBSDCR 1.9.8:24 – Version / Hall / Profile Return Hotfix
## 1.9.8.25 - Cache / Highscore display repair

- Fixiert PHP/HTML/Service-Worker Cache-Busting auf `CODE_CACHE_VERSION` statt generischem mtime-Key.
- HUD/Ingame-Revision nutzt die Patch-Version `1.9.8:25`.
- Hall-of-Flame nutzt bei leerer SQL-Topliste einen normalisierten JSON-Legacy-Fallback inklusive `classic_desktop` und Legacy-`arcade`.
- Sprite-Atlas-Version auf `sprite-atlas-v1.9.8-r25`.


Build: `BCBSDC2-1.9.8-version-hall-profile-return-r24`

- Vereinheitlicht alle aktiven Runtime-Versionquellen auf `1.9.8:24`.
- Hebt Service-Worker-, Code-, Asset- und Sprite-Atlas-Cachetoken auf r24.
- Ergänzt Hall-of-Flame-Legacy-Fallback und API-/Leerzustandsdiagnose.
- Behebt Profil-Stats-Rücksprung: Back/Close kehrt zur vorherigen Seite zurück, nicht hart zum Arcade/PLAY-Menü.

---


## 1.9.8:23 — Highscore Display + Submit Layout Hotfix

- Hall-of-Flame public display restored to the r19 read/list behavior while keeping r22/current submit security.
- SQL and JSON top-list display paths no longer hide existing board rows through the r20/r22 display filters.
- Submit/write remains bound-account + run-token + nonce + anti-cheat protected.
- Game-over highscore submit footer now clips TRUST/status/hint/detail lines into a separate status panel above the buttons.
- Added `tools/highscore-display-submit-layout-19823-smoke.js`.

## 1.9.8.21 - Hall of Flame display / Bug Hunter label hotfix
- Fixed a regression from the account-bound highscore security patch where the Hall of Flame display query also required a matching active account row and could hide valid published scores.
- Kept global highscore submission account-bound; only the public display filter was relaxed back to valid published scores.
- Restored the visible arcade mode label to Bug Hunter across runtime translation maps instead of BUGS / localized short labels.

## 1.9.8.20 - Bound-account highscore security hotfix
- Global run tokens are now only issued for bound, logged-in accounts.
- Guest/unbound profiles continue as local-only runs and cannot publish to the global highscore list.
- Submit endpoint now rejects unbound/global submissions before consuming a run token.
- Public highscore list now filters to clean anti-cheat entries only.
- Soft anti-cheat flags no longer publish globally; flagged runs are kept local/rejected for leaderboard purposes.

## 1.9.8.19 - Pixi shield energy / crack visibility hotfix
- Shield cracks in the Pixi world layer were made visibly stronger with glow, white core lines, and clearer branch fractures.
- The shield was pushed further toward an energy-bubble look via animated inner energy bands while preserving the refractive soap-film rim.
- Kept shield rendering anchored to the pod and in the gameplay world layer.

## 1.9.8.18 - Pixi small enemy hitbox hotfix
- Projectile-vs-enemy collisions now use swept segment checks from the previous projectile position to the current position, preventing fast shots from tunnelling through small enemies.
- Small and fast enemies now receive a minimum projectile hit body so flies/gnats/mini pests are hittable after the Pixi visual-layer migration.
- Boss collision remains conservative; this patch targets tiny gameplay enemies without inflating large targets excessively.

## 1.9.8.17 - Pixi shield soap-bubble refraction hotfix
- Shield bubble in the Pixi world layer now more closely matches the earlier Canvas2D soap-bubble aesthetic.
- Added stronger edge refraction via layered chromatic rim strokes instead of a flatter blue outline.
- Added subtle internal film shading, extra specular highlights, and lower-body tinting to restore the bubble-film look.
- Kept the shield anchored to the player pod in world space while preserving hit/crack rendering.

## BCBSDCR1.9.8:16 — Pixi Shield Anchor Hotfix

- Behoben: Shield-Bubble wurde durch falsche Pixi-Graphics-Transform-Pivot-Logik teilweise bei `x=0/y=0` gerendert.
- Pixi-Graphics-Rotation setzt jetzt immer `pivot` und `position` gemeinsam, damit rotierte Ellipsen/Lines am World-Anchor bleiben.
- Wiederverwendete Pixi-Graphics werden vor jedem Draw vollständig auf Transform/Alpha/Blend zurückgesetzt.
- Pod-Vektor-Fallback nutzt denselben Rotationsanker wie Shield und Waffen.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-pixi-shield-anchor-r16`.

## BCBSDCR1.9.8:16 — Pixi World Regression Hotfix

- Player-Select aktiviert ein Profil jetzt direkt per Zeilenklick; der alte Pflichtpfad `PROFILE_SELECT -> PROFILE_CONFIRM -> SELECT/PLAY` wurde für normale Auswahl entfernt.
- Pixi-Projektile und Trails portieren die Canvas2D-Formlogik: Beam/Burst, Needle, Rocket/Missile, Grenade, Flame/Flamethrower, Vortex/Wave/Reality, Nanite, Fracture, Spark/Swarm und Smoke.
- Shield-Bubble rendert wieder im Pixi-World-Layer mit Pod-FX-Offset, sichtbaren Film-/Rim-Layern, Hit-Spots und Crack-Linien.
- UV-Laser-TimeSlow wurde verstärkt: Scale `0.30`, schnelleres Fade-In und längeres Fade-Out.
- Bud-Fallgeschwindigkeit startet niedriger und ramped über Difficulty/Level hoch; Spawn-System und Drop-Entity-Fallback nutzen denselben Early-Tempo-Faktor.
- Neuer Smoke: `tools/pixi-world-regression-19815-smoke.js`.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-pixi-shield-anchor-r16`.

## BCBSDCR1.9.8:14 — Pixi World Player Layer Hotfix

- Pod, Drohnen und Waffen werden jetzt im Pixi-Gameplay-World-Layer gerendert.
- Canvas2D rendert diesen Player-Layer nur noch als Fallback, wenn Pixi-Gameplay nicht verfügbar ist.
- Pixi verwendet für Gameplay-Sprites jetzt logische Canvas-/World-Koordinaten statt DPR-Backing-Pixel.
- Behebt sichtbare Hitbox-Abweichungen bei Mobile-/HiDPI-/Raspberry-Pi-Profilen nach der Codex-Pixi-Umstellung.
- `js/config/config-renderer.js` markiert Pixi explizit als Gameplay-Sprite-Renderer (`vfxOnly: false`, `gameplaySprites: true`).
- Neuer Smoke: `tools/pixi-world-player-layer-19814-smoke.js`.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-pixi-world-player-layer-r14`.

## BCBSDCR1.9.8:13 — Pixi Renderloop / Highscore UI Hotfix

- Behebt den Boot-/Render-Abbruch in `js/render/render-gameplay.js`: die doppelte Deklaration von `pixiGameplayRendered` nach der PixiJS-Gameplay-Umstellung wurde entfernt.
- Pixi/WebGL bleibt Gameplay-Renderer fuer Drops, Gegner, Projektile und Partikel; Canvas2D bleibt Fallback sowie UI-/HUD-Renderer.
- Render-Fallback gehaertet: Pixi-Gameplay- oder Overlay-Fehler werden abgefangen, der Pixi-Layer wird geleert und Canvas2D uebernimmt, statt Highscore-Anzeige, Game-Over-UI oder Submit-Button mit abzuschießen.
- Highscore-Submit-/Board-Smokes, Pixi-Gameplay-Smoke, Runtime-JS-Smoke und Run-Submit-E2E-Smoke laufen wieder durch.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-pixi-renderloop-hotfix-r13`.

## BCBSDCR1.9.8:12 — Level Transition Video / Spawner Reset

- `level2.mp4` und weitere Arcade-Stage-Transition-MP4s laufen jetzt bis zum natuerlichen Videoende; der alte 12s-Watchdog ist nur noch ein 90s Broken-Media-Fallback.
- Stage-Transition-Skip ist standardmaessig deaktiviert, damit Pointer-/Touch-Input das Intro nicht versehentlich beendet.
- Spawner-Progression wird beim Arcade-Episodewechsel vollstaendig zurueckgesetzt: episode-local Elapsed/Level-Ramps, neue Cooldowns, kein altes Spawn-Budget-Merge, aktive Arcade-Events geloescht.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-level-transition-spawn-reset-r12`.

## BCBSDCR1.9.8:11 — Raspberry Pi / Gameplay Performance Audit

- Neuer Low-Power-/Raspberry-Pi-Pfad: Linux-ARM-/SBC-Desktops werden als `desktopPi` erkannt und nicht mehr als `desktopHigh` behandelt.
- Canvas-DPR und Offscreen-Buffer-DPR werden auf Low-Power-Profilen gedeckelt; schwere Glow-/Shadow-/Shader-/Pixi-/Weather-/Distortion-FX werden deaktiviert.
- Gameplay-Hotpaths optimiert: Projektil/Gegner-Kollisionen nutzen ein räumliches Grid, Projectiles/Enemies/Drops werden in-place kompaktiert, Projektiltrails und VFX-Bundles werden stärker begrenzt.
- Preload-/Decode-Concurrency wird auf Low-Power-Desktop-Profilen reduziert, damit Asset-Decoding nicht den Main Thread überlastet.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-pi-gameplay-perf-r11`.

## BCBSDCR1.9.8:10 — Attract Ads / Full MP4 Playback

- Menü-Idle-Loop erweitert: nach Intro, `actionplay.mp4`, `tutorialplay.mp4` und Hall-of-Flame-Sweep folgt jetzt ein Ad-Sweep.
- Neue Ad-Pfade: `assets/img/ads/ad1.png` bis `assets/img/ads/ad6.png`. Die Bilder werden live im Canvas eingeblendet und per Fade/Slide überblendet.
- `actionplay.mp4` und `tutorialplay.mp4` werden im Menü-Idle nicht mehr hart nach 28s/112s beendet, sondern bis zum natürlichen Videoende abgespielt. Die Max-Werte dienen nur noch als Watchdog-Fallback bis `loadedmetadata` verfügbar ist.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-attract-ads-fullplay-r10`. NERO TerpBooster bleibt aus 1.9.8:9 aktiv.

## BCBSDCR1.9.8:9 — Attract Mode / Idle Demo Loop

- Menü-Idle-Loop ergänzt: nach 120–180 Sekunden ohne Input startet automatisch der Attract Mode.
- Ablauf: Intro-Video → `assets/vid/actionplay.mp4` → `assets/vid/tutorialplay.mp4` → live gerenderter Highscore-Sweep → 30 Sekunden zurück ins Menü → erneuter Loop.
- `actionplay.mp4` ist als zusammengeschnittener Action-Roll für vier 28s-Ausschnitte vorgesehen; `tutorialplay.mp4` als 28s-Tutorial-Autoplay-Clip.
- Highscorelisten werden nicht als Video abgespielt, sondern live aus `app.hallOfFlame` gerendert: Classic, Bud Bunker, Bug Hunter, Mobile/Desktop-Boards sowie Rekordtafeln wie Highest Combo, Most Pests Killed, Longest Survival und Clean Run Champion.
- Jeder Pointer-, Touch-, Keyboard- oder Wheel-Input bricht den Attract Mode sofort ab und stellt den Menüzustand wieder her.
- Service Worker: MP4-Range-Requests werden live durchgereicht, damit `actionplay.mp4` und `tutorialplay.mp4` auf Mobile korrekt streamen.
- Neues Drop-Item: **NERO TerpBooster** nutzt `assets/img/items/nero-item.png`, spawnt als High-Tier-Spezialdrop und triggert beim Einsammeln einen Giant-Bud-Drop-Burst. `giantBud` ist ein reiner Burst-Folgedrop und wird nicht direkt aus der normalen Gewichtung gezogen.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-attract-nero-r9`.

## BCBSDCR1.9.8:8 — Mobile-Hilfe Layout Guard

- Mobile-Hilfe/Anleitung auf Phone-Portrait neu abgesichert: dynamische Briefing-Höhen statt fixer 118/128px-Blöcke.
- Briefing-Panels clippen eigene Inhalte und werden anhand realer Textumbrüche höher, bevor die nächste Box gezeichnet wird.
- Tutorial-/Hilfe-Karten verwenden auf Phone-Portrait einspaltige Listencards; zwei Spalten sind nur noch für breite Tablet-Viewports erlaubt.
- Scrollbereich startet tiefer unter dem dreizeiligen Titel und endet mit zusätzlicher Footer-Safe-Zone.
- Mobile Detail-Popups bekommen mehr Höhe für Strategiehinweise, damit Tipptext, Thumbnail, Stats und Felder nicht kollidieren.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-mobile-help-layout-r8`.

## BCBSDCR1.9.8:7 — TerpMatch Mobile Layout Guard

- TerpMatch-Portrait-Layout anhand des gemeldeten Mobile-Screenshots korrigiert.
- Kartenblock im Portrait auf 80% Max-Fit reduziert; Landscape bleibt bei 84%, damit der Desktop-Frame nicht wieder überfüllt wird.
- Portrait-HUD nutzt gleichmäßige Spalten innerhalb des gemalten oberen HUD-Rahmens; `Best` steht nicht mehr außerhalb des Rahmens.
- Footer-Controls wurden nach oben gezogen; `ANLEITUNG` bleibt oberhalb des unteren Skin-Logos.
- Status-/Hinweistext wird nur noch in einer freien Bandhöhe zwischen Kartenblock und Buttons gezeichnet. Wenn kein Platz vorhanden ist, wird er ausgelassen statt zu überlagern.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-terpmatch-mobile-layout-r7`.

## BCBSDCR1.9.8:6 — Enemy Facing / Sprite Orientation

- Zentrale Kopf-/Schuss-/Maul-Ausrichtung für E##-Gegner ergänzt: `L`, `R`, `O`, `U` stehen für links, rechts, oben, unten.
- `js/data/enemy-data.js` exportiert `ENEMY_ASSET_FACING_BY_NR`, `enemyAssetFacingFor()` und `enemyAssetFacingCodes()`.
- Spawn-Objekte übernehmen `assetFacing`, `assetFacingCodes` und `assetFacingPrimary` aus dem Enemy-Katalog.
- `js/gfx/enemy-gfx.js` spiegelt oder rotiert Sprites anhand der Bewegungsrichtung, damit Gegner nicht rückwärts fliegen.
- E1-E12 sind primär auf großgeschriebene Pfade `E1_1.png` bis `E12_3.png` ausgerichtet; Lowercase-Fallbacks bleiben nur für alte Assetpacks erhalten.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-enemy-facing-orientation-r6`.

## BCBSDCR1.9.8:5 — Enemy Progression / Flame Ball Purger

- Neue Enemy-Gruppen sind jetzt aktive Spawn- und Progressionstypen: E1-E12 Mutated, E13-E24 Organic, E25-E36 Horizontal Flyby, E46-E54/E65-E67 Standard Growbox und E55-E61 Cyber Drone.
- `js/data/enemy-data.js` enthält 56 aktive `ENEMY_TYPES` inklusive Taxonomie, Unlock-Level, Spawn-Gewichten, Frame-Keys und Hilfetexten.
- `spawn-system.js`, `spawn-profile.js` und `mission-system.js` nutzen Enemy-Family-Biases, sodass Arcade- und Campaign-Runs die neuen Gruppen progressiv freischalten.
- Hilfe und Arcade-Tutorial wurden um gruppierte Enemy-Abschnitte, E##-Frame-Serien und Konterhinweise erweitert.
- Waffe Level 6 wurde im aktiven Combat-Katalog von `flamethrower` auf `fire`/`flameballs` korrigiert; es werden echte Flammenbälle mit Burn/Ash-Impact geworfen statt einer festen Flammensäule.
- Sprachfiles DE/EN/NL/PT/ZH enthalten Taxonomie- und Level-6-Hilfetexte.
- Code-/Service-Worker-Cache: `BCBSDC2-1.9.8-enemy-progression-flameballs-r5`.

## BCBSDCR1.9.8 — Admin / TerpMatch / Mobile Scroll Repair

### 1.9.8:4 — Projektstatistik / Build-Fairplay

- InfernoHub `BUILD / FAIR PLAY` zeigt jetzt Live-Zahlen zu Bilddaten, Videodaten, Textdaten und Audiodaten inklusive Speicherverbrauch.
- Admin erhält den Navigationspunkt `Projektstatistik` und bindet dieselben Metriken zusätzlich in die Übersicht ein.
- `server/project_stats.php` berechnet Projektdateien, Codezeilen und Entwicklungsdauer direkt aus dem tatsächlich auf dem Server abgelegten Projekt.
- Neue Endpunkte `/api/project/stats`, `/api/info/project-stats` und `/api/admin/project-stats` setzen `Cache-Control: no-store`.
- Service Worker Cache-Token: `BCBSDC2-1.9.8-project-stats-r4`; Projektstatistik-Endpunkte werden nicht gecacht.

### 1.9.8-r4 — TerpMatch Fine-Tuning und Enemy-Asset-Mapping
- TerpMatch-Karten nochmals verkleinert (`TERP_CARD_SCALE_198_R3 = 0.86`) und die HUD-Zeile weiter nach unten in den gemalten Innenrahmen gesetzt.
- Zentrale Enemy-Asset-Mappingtabelle in `js/data/enemy-data.js` ergänzt; aktive Spawn-Gegner referenzieren jetzt `spriteFrames`.
- `E54_1.png` bis `E54_3.png` ist als `Weiße-Fliege-Schwarm` / `whitefly_swarm` festgelegt.
- `E50_1.png` bis `E50_3.png` ist `Trauermücke`, `E51_1.png` bis `E51_3.png` ist `Minierfliege`.
- `js/data/assets.js` übernimmt Enemy-Frame-Keys dynamisch aus `CONFIG.gameplay.enemySprites`; damit muss die Frame-Serie nicht zusätzlich hart im Content-Manifest dupliziert werden.
- Code-/Service-Worker-Cache auf `BCBSDC2-1.9.8-project-stats-r4` erhöht.


### 1.9.8-r4 — Runtime-/Cache-/Guard-Konsolidierung

- Der TerpMatch-Size/HUD-Guard prüft jetzt den aktiven r3-Stand: `TERP_CARD_SCALE_198_R3 = 0.86`, Landscape-HUD `0.180`, Portrait-HUD `0.120`.
- Code-/Service-Worker-Cache auf `BCBSDC2-1.9.8-project-stats-r4` erhöht, damit Browser nicht den vorherigen TerpMatch-Renderer ausliefern.
- Neuer Guard `tools/terpmatch-enemy-mapping-198-smoke.js` prüft E50/E51/E54-Zuordnung, Frame-Keys und dynamische Manifestaufnahme.

- Alle aktiven Entry-Points, Manifest-/Loader-/Service-Worker-Token und sichtbaren Admin-Versionsflächen auf `1.9.8 / BCBSDC2-1.9.8` synchronisiert.
- Admin von flacher/monolithischer Navigation auf drei Hauptbereiche gegliedert: Spielerverwaltung, Spiel- und Eventverwaltung, Spiel Dev Editor. Bereichs- und Accountstatuslogik liegt in `admin/js/admin-sections.js`.
- Dashboard und Spielerübersicht zeigen Online-Accounts / Gesamtaccounts sowie gebunden, aktiviert und online/offline pro Spieler.
- TerpMatch-Renderer schützt aktive HUD-/Button-/Karten-Rects vor alten Projekt-/Debugpositionen, setzt HUD in den Rahmen, zentriert den 4x4-Spielkartenblock und skaliert Einzelkarten im r3-Hotfix auf 86% der Max-Fit-Größe.
- TerpMatch-Anleitung und Guide nutzen PNG-Thumbnails aus `assets/img/minigame` und Icons nur als Fallback.
- Mobile Scroll-Ruckeln reduziert: `visualViewport`-Scroll löst kein Resize mehr aus; Pointer-Hit-Test-Rects werden kurzfristig gecached.
- Menü-/Submenü-Tooltips sind mit Sprachkeys hinterlegt und bleiben nach Touch kurz sichtbar.

## BCBSDCR1.9.7-r2 — TerpMatch / InfernoHub Rework

- 1.9.7-Codecache auf `BCBSDC2-1.9.7-terpmatch-hub-r3` erhöht, damit Desktop/Mobile nicht den vorherigen 1.9.7-Renderpfad aus Service-Worker- oder Browsercache verwenden.
- TerpMatch-Desktoplayout neu geklemmt: HUD höher, Kartenblock exakt auf Bildzentrum, Message/Controls getrennt.
- TerpMatch-Anleitung lädt Terp-/Aroma-Thumbnails vor und nutzt Icons nur noch als Fallback.
- InfernoHub/Footer-Buttons erhalten eigene Tooltips mit Sprachkeys.
- Hall-of-Flame-Hinweistext erhält mehr Header-Abstand.

## BCBSDCR1.9.7 — Mobile Asset Cache / Name Policy / Hotpath Audit

- Code-Version und Asset-Pack-Version getrennt: `BCBSDC_CODE_VERSION` steuert JS/CSS, `BCBSDC_ASSET_VERSION` steuert `/assets/*`.
- Service Worker erweitert: `/assets/*` nutzt einen separaten dauerhaften Cache `bcbsdc-assets-assetpack-core-2026-05-29` und wird nicht bei jedem Codepatch hart gelöscht.
- MP4/WebM/M4A/AAC werden in Asset-Versionierung und Service-Worker-Cache berücksichtigt.
- Spielernamen werden client- und serverseitig auf maximal 12 Zeichen normalisiert.
- Lange Buttonlabels in Sprachpacks gekürzt, damit EN/PT/NL/ZH auf Mobile weniger überlaufen.
- `drop-system.js` Hotpath optimiert: Kollisionskontext pro Frame, Set-/Array-Allokationen aus Sammelpfaden entfernt.
- `spawn-system.js` gegen negative Delay-Spiralen auf langsamen Mobile-Frames begrenzt.
- `server/sql_runtime.php` um `bc_sql_runtime_module_status()` ergänzt, um Modul-/Query-Parität früh prüfen zu können.
- `assets/vfx/vacmag-whirlpool.png` verlustarm/palettenbasiert reduziert: ca. 1.284 KB → ca. 230 KB.
- Neuer Smoke `tools/mobile-asset-cache-name-hotpath-195-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker und Smoke-Harness auf `1.9.7 / BCBSDC2-1.9.7` synchronisiert.

## BCBSDCR1.9.4 — Documentation / Admin Daily / Stats / Flame Audit

- Alle primären Projekt-MD-Dateien auf den aktuellen Stand 1.9.4 nachgezogen; veraltete 1.4.x-Kopfangaben entfernt.
- Public Runtime Config ergänzt: `GET /api/config/public` liefert nur whitelisted `featureFlags` und `dailyUi` aus dem Admin Editor.
- Admin Game Editor erweitert: Daily Games per Quickbutton komplett freischaltbar/sperrbar; `dailyUi` wird mitgespeichert.
- 7-Punkt-Vergleichsbalken für Items/Drops, Enemys/Bosse, Drones, Projectiles, Pods und Waffen-/Upgradewerte ergänzt.
- Tutorial-/Detailseiten zeigen normalisierte Vergleichswerte 1–7.
- Flammenwerfer als Feuerprojektil-/Burn-to-Ash-Waffe erweitert, ohne bestehende Projectile-Collision zu entfernen.
- SQL-Dokumentation bereinigt und `sql/CURRENT_SCHEMA.sql` als Ein-Datei-Snapshot ergänzt; nummerierte Migrationen bleiben erhalten.
- Game-Development-Audit für Schwachstellen, Shims, Doppelungen, Overlap-Risiken und 2.0.0-Roadmap ergänzt.
- Versionierung, Manifest, Service Worker und Smoke-Harness auf `1.9.4 / BCBSDC2-1.9.4` synchronisiert.

## BCBSDCR1.9.3 — Arcade Stage Legacy Ladder / Highscore Version Check

- Arcade-Stagewechsel-Liste auf die gewünschte Legacy-Ladder zurückgesetzt: `13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123`.
- Konsistenzpunkte aktualisiert: Boss-Daten, Arcade-Fallback, Progression-Fallback, Game-Loop-Fallback und Systems-Rotation nutzen dieselbe Liste.
- Highscore-Versionierung geprüft: SQL-Highscores speichern `client_version`, File-Storage-Highscores speichern `clientVersion`; Toplisten liefern die Version bereits mit aus.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.9.3 / BCBSDC2-1.9.3` synchronisiert.

## BCBSDCR1.9.0 — Arcade Stage / Parallax / Audio Balance Fix

- Arcade-Parallaxwechsel nutzen jetzt `BOSSES.arcade.stageTransitionLevels` als einzige Stage-Transition-Quelle; der alte Doppeltrigger über Boss-Missionslevel und `levelBeforeUp` wurde entfernt.
- Erste Stage-Transition startet jetzt später bei Level 18, Folgewechsel bei 34, 50, 66 usw.; damit entsteht kein zweiter Parallaxwechsel mehr direkt bei Level 12.
- Stage-Transitions setzen nach dem Video/Fallback `SpawnerSystem.beginArcadeEpisode()` und erzeugen pro Folgestage eine leicht höhere Spawn-, Enemy-, Cooldown- und Enemy-Bias-Kurve.
- Stage-/Level-Intro-Videos werden nicht mehr hart auf schwarzen Overlay-Fallback gelegt und laufen ungemutet über den SFX-Bus.
- Weapon-Upgrade-MP4 läuft ungemutet über den SFX-Bus; Sibling-SFX bleibt nur noch Fallback bei blockiertem Video-Audio.
- Death-Warn-Heartbeat wurde auf volle konfigurierbare Lautstärke angehoben und liest seine Lautstärke einheitlich aus `AUDIO_DEATH_WARNING_HEARTBEAT`.
- Neuer Smoke `tools/arcade-stage-audio-190-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.9.0 / BCBSDC2-1.9.0` synchronisiert.

## BCBSDCR1.8.9 — Death Heartbeat / HUD Timer / SFX Routing Fix

- Death-Warn-Audio ergänzt: solange ein aktiver Run unter 3 Leben hat, läuft `assets/audio/heart.mp3` als SFX-Loop parallel zum bestehenden Warnzustand.
- Heartbeat-Loop wird bei Run-Reset, Run-Ende, Pause/Game-Over und Verlassen des aktiven Gameplay-Zustands sauber gestoppt.
- Weapon-/Downgrade-Timer zwischen die beiden HUD-Zeilen verschoben, Höhe etwa halbiert und mit kompakten Labels versehen.
- Aktive Timerbalken bekommen einen Glow-/Lighten-Pass, damit Aktivität trotz kleinerer Höhe sofort sichtbar bleibt.
- Drone-Collect-SFX ersetzt: neue Drohnen spielen zufällig `assets/audio/mech1.mp3`, `assets/audio/drone1.mp3` oder `assets/audio/drone2.mp3`.
- UV-Laser-SFX ersetzt: UV-Laser spielt zufällig `assets/audio/timestop1.mp3` oder `assets/audio/timestop2.mp3`.
- Audio-SFX-Engine um stabile Loop-SFX-Helfer und Pfadnormalisierung erweitert.
- Neuer Smoke `tools/death-heartbeat-hud-audio-189-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.8.9 / BCBSDC2-1.8.9` synchronisiert.


## BCBSDCR1.8.7 — Language Hard Restart Fix

- Ursache bereinigt, dass die Sprachwahl zwar gespeichert wurde, aber auf manchen PWA-/Mobile-Shells erst nach komplettem App-/Geräte-Neustart sichtbar wurde.
- `BCBSDCLanguage.requestIntroReload()` nutzt jetzt einen sofortigen, gelockten Hard-Reload-Pfad statt des alten verzögerten `setTimeout`-Reloads.
- Reload-Ziel bleibt bewusst die Intro-Seite: `index.html?lang=<code>&bc_i18n=<timestamp>`.
- Die gewählte Sprache wird vor der Navigation redundant gespeichert: `localStorage`, `sessionStorage`, Cookie und ein Pending-Reload-Marker.
- Der Reload nutzt zuerst `location.assign()` für zuverlässigere PWA-/Safari-Navigation; `replace`, `href` und `reload` bleiben als Fallbacks erhalten.
- Service-Worker-Freshen-Message ergänzt, damit der Sprachwechsel-Pfad klar vom normalen Runtime-Relayout getrennt ist.
- Neuer Smoke `tools/language-hard-restart-187-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.8.7 / BCBSDC2-1.8.7` synchronisiert.

## BCBSDCR1.8.6 — Audio / Social Search / HUD / Shield Fix

- Intro-Video-Audio-Gate repariert: Menümusik/Fallback-Drone werden vor dem Introvideo gestoppt und erst nach Ende, Skip oder Video-Fehler wieder gestartet.
- Audio-Mix normalisiert: Musik bekommt einen eigenen Bus-Trim, SFX werden im WebAudio-Pfad nicht mehr doppelt durch Source-Gain und Bus-Gain gedämpft.
- Spieler-Suche im Messenger auf Canvas-Dialogstil umgebaut: gezeichneter Input-Rahmen, echter DOM-Caret/Text, Canvas-Button `SEARCH`, kein Browser-Prompt mehr.
- Shield-Crack-/Break-FX wiederhergestellt.
- Weapon-/Downgrade-Timer in eigene HUD-Zone verschoben, Überlagerungen reduziert und beide Balken beschriftet.
- Neue Labels/Spielersuche-Texte in allen Sprachpacks ergänzt.
- Neuer Smoke `tools/audio-social-hud-shield-186-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.


## BCBSDCR1.8.5 — Full Runtime I18n / Intro Reload Fix

- Detailpage-, Tutorial-, Hall-of-Flame-, Highscore-, Profil-, Messenger-, Daily- und Dialogtexte in die Sprachpacks nachgezogen.
- `config_strings_en.js`, `config_strings_pt.js`, `config_strings_zh.js` und `config_strings_nl.js` für die neu erfassten sichtbaren Texte sinngemäß übersetzt.
- Fallback-Übersetzung für zusammengesetzte Runtime-Texte ergänzt, damit dynamische Zeilen wie Run-Ende, Score-/Zeit-/Combo-Zeilen, Claims und Suchanzeigen nicht mehr deutsch bleiben.
- Canvas-`measureText`, `fillText` und `strokeText` laufen jetzt über dieselbe Literal-Übersetzung; Text-Fitting, Wrapping und Button-Labels messen die tatsächlich angezeigte Sprache.
- Browser-Dialoge (`alert`, `confirm`, `prompt`) werden über `BCBSDCLanguage.literal()` lokalisiert.
- Runder Sprachbutton und Einstellungen > Sprache speichern die neue Sprache und erzwingen einen Reload auf `index.html?lang=<code>`, damit das Intro sofort mit der gesetzten Sprache startet.
- Neuer Smoke `tools/language-full-runtime-reload-185-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.8.5 / BCBSDC2-1.8.5` synchronisiert.

## BCBSDCR1.8.3 — i18n Runtime Language Fix

- Roh angezeigte i18n-Keys wie `menu.play.label` beseitigt; key-identische Packwerte verlieren gegen echte UI-Fallbacks.
- Menübuttons, Start-/Zurück-Button und Arcade-Tooltips lösen Labels live über `labelKey`/`fallbackLabel` auf.
- Runder Sprachbutton bleibt erhalten; separate zentrale Sprachstatusanzeige wurde entfernt.
- Einstellungen-Menü ergänzt Sprachliste für Deutsch, Englisch, Portugiesisch, Mandarin und Niederländisch.
- `config_strings_en.js`, `config_strings_pt.js`, `config_strings_zh.js` und `config_strings_nl.js` für sichtbare Gameplay-, Tutorial-, Highscore-, Social- und Detailtexte korrigiert.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.8.3 / BCBSDC2-1.8.3` synchronisiert.

## BCBSDCR1.8.2 — Mobile Dialog-/Overlay-Hardening

- Profil-/Player-Stats-Overlay neu begrenzt: Panelhöhe, Stats-Grid, Badgebereich, Action-Buttons und Backbutton reservieren jetzt eigene Zonen und kollidieren auf kleinen Viewports nicht mehr.
- Ultra-kompakter Stats-Modus für sehr niedrige Mobilgeräte ergänzt; Header/XP-Leiste/Grid werden enger gesetzt, ohne Buttons zu überlagern.
- Messenger-Overlay gehärtet: Mobile Navigationsbuttons sind mindestens 36px hoch, Footer/Backbutton haben eigene Reserve und Such-/Nachrichtenlisten laufen nicht in den Footer.
- Fallback-Dialogbuttons begrenzen und clippen lange Labels, damit Texte nicht mehr aus Buttons oder Panels herauslaufen.
- Bending-/Sci-Fi-Button-Renderer passt Labels vor dem Character-FX-Rendering an verfügbare Breite an.
- Game-Over-/Mission-Result-Screen bekommt einen geklippten Scrollbereich für Result-Listen und einen Button-/Status-Abstandsschutz.
- Settings-Slider, Daily-Info-Panels und Hall-of-Flame-Rekordkacheln kürzen lange Texte innerhalb ihrer Boxen.
- Zentrale `BCBSDCDialogGuard` auf `dialog-guard-v1.8.2` erweitert: Rect-Normalisierung, Overlap-Check, Text-Fitting und Clipping.
- Neuer Smoke `tools/mobile-overflow-overlay-182-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.
- Versionierung, Manifest, Service Worker, README und Smoke-Harness auf `1.8.2 / BCBSDC2-1.8.2` synchronisiert.

## BCBSDCR1.8.1 — Mandarin/Niederländisch + Intro-Audio/Flag Hotfix

- `js/config/config_strings_zh.js` für Mandarin ergänzt.
- `js/config/config_strings_nl.js` für Niederländisch/Holland ergänzt.
- Beide Sprachpakete im Loader-Manifest registriert.
- `config_language.js` registriert Deutsch, Englisch, Portugiesisch, Mandarin und Niederländisch als verfügbare Pakete; Spanisch bleibt geplant.
- Aliase ergänzt: `holland`, `dutch`, `netherlands`, `nederlands` -> `nl`; `mandarin`, `zh-cn`, `cn` -> `zh`.
- Sprachwahlbutton im Menü rendert jetzt garantiert sichtbaren Sprachcode-Fallback (`DE`, `EN`, `PT`, `中文`, `NL`) statt sich auf Emoji-Flaggen zu verlassen.
- Sprachbutton wird oben rechts neben/links vom Profilbutton platziert, um Kollisionen zu vermeiden.
- Menümusik startet erst nach Ende/Skip/Fehlschlag des Intro-Videos; Audio-Unlock bleibt im User-Gesture-Pfad.
- Neuer Smoke `tools/language-intro-flag-181-smoke.js` und Release-Gate erweitert.

## BCBSDCR1.7.9 — Daily Maintenance / Backup / i18n Foundation

- Synology-DS220-kompatibles Wartungsscript `server/maintenance/ds220_daily_maintenance.sh` ergänzt. Es ist für den DSM-Aufgabenplaner gedacht, nicht für eine Linux-crontab.
- Tägliches Wartungsfenster: `index.html` wird zu `index1.html`, `maintenance.html` wird temporär als `index.html` aktiviert und nach ca. 30 Minuten automatisch zurückgerollt.
- Während der Wartung wird ein Daily-Dateibackup nach `server/backups/daily/` geschrieben; bei SQL-Storage zusätzlich ein komprimierter `mysqldump`.
- SQL-Retention-Cleanup wird während der Wartung über `CALL bc_cleanup_retention_until_done(1000, 20)` ausgeführt; `sql/007_retention_cleanup.sql` wird idempotent geprüft/installiert, wenn der mysql-Client verfügbar ist.
- `maintenance.html` ist jetzt statisch `.html`-sicher und enthält einen Button `Offline Game Mode starten` auf `index1.html?offline=1&maintenance=1`.
- `js/config/config_strings_de.js` und `js/config/config_language.js` als Sprachschicht ergänzt. Deutsch ist aktiv; Englisch, Portugiesisch/Spanisch und Mandarin sind als geplante Sprachziele registriert.
- Im Menü ist eine kleine klickbare Flagge eingeblendet, die die geplanten Sprachen durchschaltet und aktuell bei fehlenden Sprachpaketen wieder auf Deutsch/Fallback geht.
- Neuer Smoke `tools/maintenance-language-179-smoke.js` und Release-Gate erweitert.

## BCBSDCR1.7.7 — Submit/Anti-Cheat/Daily-Audit Hotfix

- Arcade-Submit bereinigt: nicht explizite Daily-Felder (`dailyMetrics`, `dailyMode`, `dailyScore`, `dailyDurationMs`, `dailyAttempts` usw.) werden vor `/api/highscores/submit` aus dem Payload entfernt.
- Serverseitige Daily-Metriken normalisieren leere Objekte jetzt wieder zu `[]`; leere `dailyMetrics: {}` oder `dailyMetrics: []` erzeugen keinen `daily_mode_missing`-Flag mehr.
- Daily-Validierung läuft nur noch bei explizitem Daily-Kontext: `mode === "daily"` oder gesetztem `dailyMode` beziehungsweise gesetztem Daily-Metrics-Modus.
- Score-Vergleich ist jetzt audit-only: `server_score_mismatch` und `server_score_mismatch_high` werden nicht mehr in Anti-Cheat-Flags oder `anticheat_status` gemerged.
- `bc_calculate_server_score()` nutzt bis zu einem vollständigen serverseitigen Event-Replay den normalisierten Client-Score als autorisierten Ranking-Score. Run-Token, Nonce, Seed/Proof, Dauer-, Rate- und Aktivitätsprüfungen bleiben die Sicherheitsgrenze.
- SQL-Runtime speichert Score-Audit getrennt in `submit_metrics_json`/`scoreCompare`, aber `flags_json` und `anticheat_flags` enthalten nur echte Anti-Cheat-Flags.
- Versionierung, Manifest, Service Worker und Smoke-Harness auf `1.7.7 / BCBSDC2-1.7.7` synchronisiert.
- Neuer Regression-Smoke `tools/submit-anticheat-daily-audit-177-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.

## BCBSDCR1.7.6 — Hall/Profile/Social Search Patch

- Hall of Flame auf cleanes Leaderboard-Layout umgestellt: keine animierten Partikel-/Flame-FX mehr im Scores-Hub, damit Toplisten nicht visuell überladen werden.
- Hall-of-Flame-Einträge erweitert: jede Liste zeigt jetzt Score, Spielername sowie Detailzeile mit Level, Kills und Buds.
- Spielerzeilen bleiben klickbar und öffnen öffentliche Spielerprofile.
- Öffentliches Spielerprofil erweitert: `WRITE MSG` und relation-aware Friend-Button (`ADD FRIEND`, `CANCEL REQUEST`, `ACCEPT FRIEND`, `CANCEL FRIEND`).
- Friend-Cancel/Unfriend serverseitig im SQL-Social-Layer ergänzt.
- Profil-Messenger erweitert: `SEARCH`-Tab mit Namenssuche über `/api/profiles/search`, klickbaren Ergebniszeilen und direktem Profilaufruf.
- JSON-/SQL-Fallbacks für die Spielersuche ergänzt, damit lokale/dev Setups nicht hart abbrechen.
- Versionierung, Manifest, Service Worker und Smoke-Harness auf `1.7.6 / BCBSDC2-1.7.6` synchronisiert.
- Neuer Regression-Smoke `tools/hall-profile-social-search-176-smoke.js` ergänzt und in `tools/release-smoke.js` aufgenommen.

## BCBSDCR1.7.4 — Game-Over Submit Render / Highscore Gate Hotfix

- Behebt den Runtime-Crash im Game-Over-Renderer: `fitText` war als freie Funktion nicht definiert und blockierte dadurch den kompletten Game-Over-/Submit-Flow.
- Fügt einen lokalen `fitGameOverText()`-Helper in `render-gameover-screen.js` ein.
- Vereinheitlicht Submit-Preflight in Button-Render, Klick-Handler und `submitRunScore()`.
- `scoreSubmitted` wird erst nach serverseitig akzeptierter globaler Veröffentlichung gesetzt.
- Submit-Button bleibt unsichtbar, wenn Top-100, Online-Run-Token oder Submit-Ready-State fehlen.
- Ergänzt `tools/highscore-submit-render-173-smoke.js`, damit freie `fitText()`-Referenzen und falsches Submit-Gating nicht wieder durchrutschen.

## BCBSDCR1.7.4 — Highscore Submit Button State Hotfix

- Submit-Button wird nur noch angezeigt, wenn Top-100-Eligibility, Online-Run-Token und nicht-pendender Submit-State gleichzeitig gültig sind.
- Fehlender Run-Token wird nicht mehr als lokaler Queue-Erfolg kaschiert, sondern als harter sichtbarer Submit-Fehler behandelt.
- Game-Over-Statuszeilen wurden getrennt und per fitText begrenzt, damit TRUST-/Submit-/Share-Texte nicht überlagern.
- Hall-of-Flame-Listen begrenzen Titel, Scores und Profile-Hinweise besser, um Highscore-Listen-Überlagerungen zu vermeiden.

# Changelog

### 1.9.8:5 — Enemy Progression / Flameball Weapon

- Neue E##-Enemy-Taxonomie aktiv in Gameplay, Spawner, Progression, Hilfe und Arcade-Tutorial verdrahtet.
- E1-E12 Mutanten, E13-E24 organisch, E25-E36 horizontale Flybys, E46-E54/E65-E67 Growbox, E55-E61 Cyber-Drones.
- Waffe Level 6 auf echte Flammenball-Projektile mit Burn-/Ash-Impact umgestellt; feste Flammensäule deaktiviert.
- Cache-Token: `BCBSDC2-1.9.8-enemy-progression-flameballs-r5`.


## BCBSDCR1.7.4 — Highscore Submit Button State Hotfix

- Highscore-Submit-Gating korrigiert: Der Game-Over-Button wird nur noch als globaler Submit angeboten, wenn zusätzlich zur Top-100-Prüfung ein gültiger Online-Run-Token vorhanden ist.
- Online-Run-Token wird beim Run-Start zusätzlich auf `app.run.serverRun` gespiegelt, damit der Submit nicht vom flüchtigen API-Client-Closure-State abhängt.
- `submitScore()` kann einen gültigen Run-Token aus dem Submit-Payload rekonstruieren, falls `currentRun` im API-Client fehlt.
- Fehlende/ungültige Run-Token erzeugen jetzt eine sichtbare Meldung statt „Submit möglich, aber nichts passiert“.
- Lokale Client-Plausibilitätswarnungen bleiben advisory; der Server bleibt die autoritative Prüfung.

Aktuelle Version: **1.7.4 / BCBSDC2-1.7.4**

## BCBSDCR1.6.9 — Player Login Hotfix

- Hardened `loginAccountNow()` against failed/missing API requests so the Player-Login dialog always exits pending state and displays a visible error instead of leaving the login flow stuck.
- Keeps the 1.6.8 audio config/menu music pool changes intact.

## BCBSDCR1.6.8 — Audio Config Menu Pool / Structure Audit

- Menü-Musik-Pool nach `js/config/config-audio.js` zentralisiert: `beat5`, `menu2` und `menu4` werden zufällig als Menü-BGM gewählt.
- BGM-Aliase, UI-SFX-Zuordnung und Audio-Queue-/Cooldown-Werte aus historisch gewachsenen Hardcodings in die Audio-Config gehoben.
- `music.js`, `sfx.js` und `input.js` lesen Audio-Zuordnungen jetzt aus Config mit defensiven Fallbacks.
- Struktur-Audit ergänzt: weitere Kandidaten für Refactoring sind Drop-/Spawn-/Combat-Monolithen, Input-Doppelpfade, Layout-Heuristiken, Legacy-Shims und SQL-Runtime-Größe.


## BCBSDCR1.6.7 — Highscore Submit / Board Fix
- SQL-Toplist-Bug korrigiert: `:periodStartMsZero` und `:periodStartMsFilter` werden jetzt beide korrekt gebunden. Dadurch bleibt `/api/highscores/top` nicht mehr fehlerhaft/leer, obwohl Submit vorher erfolgreich wirkte.
- Gameover-Submit-Status gehärtet: abgelehnte oder fehlgeschlagene Submits setzen `scoreSubmitted` wieder zurück und zeigen eine klare Fehlermeldung statt dauerhaftem `PENDING VERIFY`.
- Highscore-/Hall-of-Flame-Layout mobil und desktop entschärft: feste Row-Höhen, gekürzte Namen, Score-Spalte, Profil-Hitflächen ohne Textüberlagerung.
- Gameover-Buttons mobil als kompaktes Grid angeordnet, damit Submit/Share/Restart/Menu nicht mehr aus dem Panel laufen.
- Regression-Smoke `tools/highscore-submit-board-167-smoke.js` ergänzt.


## BCBSDCR1.6.7 — Bound Profile Auth Regression Fix

- Kritische Auth-Regression behoben: lokal gelistete, bereits gebundene Profile dürfen nicht mehr per `SELECT`/`PLAY` ohne gültige, passende Account-Session gestartet werden.
- Clientseitiger Schutzmarker `bcbsdc_protected_profiles_v1` ergänzt. Dieser Marker ist kein Trust-Anker für Progress/Rewards, sondern ein UX-/Auth-Gate, damit gebundene lokale Slots nach Logout/Cache-Neuladen weiterhin eine Passwortabfrage öffnen.
- Erfolgreicher Bind, Aktivierung und Login markieren das Profil lokal als passwortgeschützt. Aktiver Logout oder 60-Minuten-Inaktivität löschen nur die Session, nicht den Schutzmarker.
- Vor lokalem Start eines scheinbar ungeschützten Serverprofils wird der serverseitige Public-Profile-Status geprüft. Meldet der Server eine aktive Accountbindung, wird der Passwortdialog geöffnet.
- `PlayerProfile.setActiveProfile()` wird erst nach erfolgreichem Server-Sync/Auth-Gate gesetzt. Dadurch kann ein gebundenes Serverprofil nicht über lokalen Active-Key vor dem Sync als aktiv übernommen werden.
- SQL-Profil-Sync/Public-Lookup geben schema-korrekt Accountbindung zurück; verwendet werden nur `players.player_name`, `players.player_tag` und Accounttabellenfelder, kein geratenes `players.display_name`.
- Regression-Smoke `tools/bound-profile-auth-regression-166-smoke.js` blockiert künftig genau diesen Bypass.

## BCBSDCR1.6.7 — Arcade Parallax Video Transition Fix

- Arcade-Classic-Parallax-/Stage-Transitions spielen `level2.mp4`, `level3.mp4` und folgende `levelX.mp4` wieder über den zentralen Video-Overlay-Pfad ab, bevor der neue Parallax-Hintergrund angewendet wird.
- Der alte zu schnelle Abbruch wurde entschärft: `transitionStallMs` wurde erhöht, `transitionMinMs`, `transitionSkipGraceMs` und `transitionFallbackHoldMs` wurden ergänzt. Dadurch swappt der Parallax nicht mehr nach wenigen Frames, nur weil ein Browser den Videostart verzögert.
- Gameplay-Taps/Klicks während des Boss-/Levelwechsels skippen die Transition nicht mehr sofort. Skip ist erst nach einer kurzen Grace-Phase erlaubt.
- `BCBSDCVideoGuard` respektiert `minMs` jetzt auch während Startup/Buffering, damit Mobile-/Low-Power-Browser `level2.mp4` nicht als `paused`/`stalled` abbrechen, bevor Playback sichtbar beginnen konnte.
- Der Transition-Resolver normalisiert versehentliche `level3,mp4`-Pfadvarianten zu `.mp4` und reicht die Mobile-Parallax-Map korrekt durch.
- Neuer Regression-Smoke `tools/bound-profile-auth-regression-166-smoke.js` prüft Timing-Gates, Skip-Grace, Resolver-Normalisierung und VideoGuard-Minimum.
- Cannabis Captcha bleibt historisch aus 1.6.0/1.6.2 dokumentiert und unverändert auf Account-Erstellung/Bind sowie Admin-Login begrenzt.

## BCBSDCR1.6.3 — Auth Session / Inactivity Fix

- Erfolgreicher Player-Login persistiert die Account-Session lokal, damit gebundene Profile danach ohne dauernde Passwortabfrage ausgewählt/gestartet werden können.
- Gebundene lokale Profile prüfen vor der Passwortabfrage, ob eine gültige authentifizierte Session exakt für diesen `playerId` vorhanden ist. Nur abgelaufene/fremde/fehlende Sessions öffnen den Passwortdialog.
- Automatischer Logout nach **60 Minuten Inaktivität**: Client löscht Session, aktives Profil und Player-State; Server-Session-TTL ist standardmäßig auf 3600 Sekunden gesetzt.
- `pagehide`/Browserwechsel löst keinen Account-Logout mehr aus. Logout passiert nur noch aktiv per Logout-Button oder nach Inaktivitätsablauf.
- Password-only Bind speichert die erzeugte Account-Session jetzt ebenfalls persistent, damit direkt nach dem Bind kein erneuter Login nötig ist.
- Player-Login ist captcha-frei; Captcha bleibt für Account-Erstellung/Bind und Admin-Login aktiv.

## BCBSDCR1.5.9 — SQL Schema Auth Security Antibot

- Admin-Konsole erweitert: Spieler-Detailpage lädt vollständige Detaildaten statt nur Roh-JSON.
- Admin-Aktionen ergänzt: Spieler manuell erzeugen, Spieler ändern/löschen, Account ändern, Passwort zurücksetzen, bannen/entbannen und Account löschen.
- Server-Routen für SQL- und JSON-Fallback-Runtime ergänzt; Admin-Rechte werden für mutierende Aktionen geprüft.
- Tutorial-Fokus korrigiert: Drops/Items/Enemies fallen erst bis zur vertikalen Bildschirmmitte, also 50% Höhe von oben, erst danach startet der 3s Zoom-in mit Erklärung.
- Patch note: `BCBSDCR1.5.9_sql-schema-auth-security-antibot_patch_notes.md`.


## BCBSDCR1.5.9 — Admin/Auth Login Regression Fix

- Regression behoben: `admin.html` enthielt PHP-Inlines, obwohl die Datei als statisches HTML ausgeliefert wird. Dadurch entstand im Browser ein Syntaxfehler bei Zeile 47.
- Admin-/Moderator-Login nutzt jetzt wieder korrekt Pfad-vor-Query: `server/api.php/api/admin/session?v=...`.
- Account-Login kann legacy/fehlerhaft gespeicherte Passwortwerte nach erfolgreichem Passworttreffer automatisch auf `PASSWORD_DEFAULT` migrieren.
- Patch note: `BCBSDCR1.5.9_admin-auth-login-regression-fix_patch_notes.md`.

## BCBSDCR1.5.4 — Password-only Bind Login Repair

- Repairs password-only bound accounts that were saved with a valid password hash but stale pending activation state.
- Keeps e-mail/password accounts activation-gated.
- Patch note: `BCBSDCR1.5.4_password-only-bind-login-repair_patch_notes.md`.

# Changelog

Stand: **2026-05-27**  
Aktuelle Version: **1.7.4 / BCBSDC2-1.7.4**

Dieser Changelog führt die korrigierte Revisionskette ab dem eingesendeten Stand fort: 1.4.5 war der gelieferte Basisstand, Profile/Logout/Bind/Settings ist 1.4.6, der separate Tutorial-Button ist 1.4.7; Tutorial-Fokus/Freeze ist 1.4.8; Password-Only Bind ist 1.4.9; Mobile Menu Overflow / Tutorial Flow / Tooltips ist 1.5.0; Mobile Profile Entry / Detail Close / Menu-FX Lock ist 1.5.1; Bound Profile Login / Tutorial Focus / Name Guard ist 1.5.2; Nickname Login / Fullscreen Guard ist 1.5.3; Password-only Bind Login Repair ist 1.5.4; Admin/Auth Login Regression Fix ist 1.5.5; Admin Player Management / Tutorial Center Trigger ist 1.5.6; Admin Password Reset / Tutorial Field Center ist 1.5.7; Admin Reset Login Resolver ist 1.5.8; SQL Schema/Auth/Security/Antibot ist 1.5.9; Auth Session / Inactivity Fix ist 1.6.3; Highscore SQL Top/Submit Fix ist 1.6.7.

## BCBSDCR1.5.3 – Nickname Login / Fullscreen Guard

- Login per reinem Player-Nickname funktioniert auch ohne interne `#xxxx`-Kennung.
- Serverseitig werden bei Nickname-Kollisionen alle Kandidaten geladen; erst die Passwortprüfung wählt den gültigen Account. Dadurch erzeugt ein falscher Ersttreffer nicht mehr fälschlich `401 Unauthorized`.
- SQL-Runtime gleicht zusätzlich gegen die verknüpfte `players`-Zeile ab, falls Account-Snapshot und Playerprofil auseinanderlaufen.
- Fallback-Storage-Runtime nutzt denselben Kandidaten-/Passwortfluss.
- Login-Button ist gegen Mehrfachauslösung geschützt, solange ein Login läuft.
- Fullscreen-Anfragen laufen nur noch bei echter User-Geste nativ; sonst wird sauber der PWA/Shell-Fallback aktiviert.
- Patch note: `BCBSDCR1.5.3_nickname-login-fullscreen-guard_patch_notes.md`.

## BCBSDCR1.5.2 – Bound Profile Login / Tutorial Focus / Name Guard

- Gebundene lokale Profile werden beim Auswählen nicht mehr direkt aktiviert, sondern öffnen eine serverseitige Passwortabfrage.
- `startWithSelectedProfile()` blockiert gebundene lokale Profile als Anti-Cheat-/Session-Sicherheitsbremse.
- SQL-Profil-Sync verweigert gebundene Profile ohne gültige Account-Session.
- Neue Profilnamen melden bei exakter Namensdoppelung: `Name bereits vergeben!`.
- Tutorial-Fokus lässt erklärbare Objekte erst bis ca. 40% Richtung Bildschirmmitte einfallen, danach 3s Zoom-in und Erklärung.
- Patch note: `BCBSDCR1.5.2_bound-profile-login-tutorial-nameguard_patch_notes.md`.

## BCBSDCR1.5.1 – Mobile Profile Entry / Detail Close / Menu-FX Lock

- Mobile Profile-Dialogbuttons werden gestapelt und vollbreit gezeichnet; `CREATE & SELECT`, `CREATE NEW PLAYER` und `LOGIN` laufen nicht mehr aus.
- Wenn lokal noch kein Player vorhanden ist, erscheint jetzt zuerst der Einstieg mit `LOGIN` oder `CREATE NEW PLAYER` statt direktem Zwang in den Create-Dialog.
- Mobile Tutorial-/Anleitungs-Detailseiten schließen per `X/CLOSE` nun zusätzlich über geometrischen Touch-Fallback.
- Mobile Menü-FX sind grundsätzlich deaktiviert; Settings zeigt `MENU FX: OFF (MOBILE)` und lässt den Toggle auf Mobile aus.
- Patch note: `BCBSDCR1.5.1_mobile-profile-entry-fx-detailpages_patch_notes.md`.

## BCBSDCR1.5.0 – Mobile Menu Overflow / Tutorial Flow / Tooltips

- Mobile Menübuttons nutzen jetzt eine zentrale Fit-/Wrap-Logik im Sci-Fi-Button-Renderer, damit lange Labels nicht mehr aus Buttons herauslaufen.
- Arcade-Tooltip-Auflösung entfernt `mode:`-Präfixe korrekt; dadurch erhalten `CLASSIC`, `BUD BUNKER`, `BUG HUNTER` und `TUTORIAL` wieder jeweils eigene Tooltips.
- Tooltip- und Tutorial-Erklärungstexte werden auf Mobile gewrappt, geclippt und mit sicheren Box-Breiten gezeichnet.
- Der Tutorial-Fokus lässt neue Drops/Items/Enemies sichtbar in den Screen fallen, zoomt sie über 3 Sekunden heran und öffnet anschließend die Erklärung.
- Anleitung ergänzt: Mobile Fullscreen über Browser öffnen → Teilen → Zum Home-Bildschirm → App-Symbol starten.
- Patch note: `BCBSDCR1.5.0_mobile-menu-overflow-tutorial-tooltips_patch_notes.md`.

## BCBSDCR1.4.9 – Password-Only Bind

- Bind-Screen trennt jetzt `PLAYER#TAG + PASS` und `E-MAIL + PASS`.
- Playername plus interne `#xxxx` wird serverseitig mit Passwort als aktiver Account gebunden.
- E-Mail + Passwort bleibt als alternativer Bind-Weg mit Aktivierungscode erhalten.
- Login-Identifier akzeptieren zusätzlich kompakte `Player#Tag`-Kennungen.
- Patch note: `BCBSDCR1.4.9_password-only-bind_patch_notes.md`.

## BCBSDCR1.4.8 – Tutorial Focus Freeze

- `arcade_tutorial` pausiert bei jedem erstmals erklärten Item/Drop/Enemy die Gameplay-Simulation.
- Das betroffene Objekt wird zentriert herangezoomt und darunter mit Titel/Textbox erklärt.
- Tap/Klick/Taste quittiert die Erklärung und setzt den Run fort.
- Patch note: `BCBSDCR1.4.8_tutorial-focus-freeze_patch_notes.md`.

## BCBSDCR1.4.7 – Arcade Tutorial Button

- `PLAY > ARCADE` zeigt jetzt `TUTORIAL` als eigenen Button unter Classic, Bud Bunker und Bug Hunter.
- `arcade_tutorial` ist als eigener Arcade-Variant-/Score-Mode angebunden.
- Backend-Mode-Normalisierung akzeptiert Tutorial-Score-Buckets.
- Patch note: `BCBSDCR1.4.7_arcade-tutorial-button_patch_notes.md`.

## BCBSDCR1.4.6 – Profile Logout / Bind / Settings Integration

- Profil-Logout-Button vollständig an den Pointer-Router angebunden.
- Logout räumt Server-/Client-Session und lokale Profilzustände deterministisch auf.
- Bind/Login-Verbund bestätigt: ungebundene Profile per E-Mail + Passwort binden; Login per Playernick oder E-Mail + Passwort.
- Audio-/Video-Einstellungsseite als Desktop-Zweispaltenlayout mit mobilem Stack angepasst.
- Patch note: `BCBSDCR1.4.6_profile-logout-bind-settings_patch_notes.md`.

## BCBSDCR1.4.5 – Settings Dialog Layout

- Eingesendeter Basisstand.
- Audio-/Video-Einstellungsdialog verbreitert und Overflow-/Scrollbar-Handling korrigiert.
- Patch note: `BCBSDCR1.4.5_settings-dialog-layout_patch_notes.md`.

## 1.4.3 — Spin Clicker / Arcade Layout / Difficulty / HUD Timer / Profile Logout

- Daily Spin pointer corrected: fixed clicker points into the wheel and emits segment tick SFX while spinning.
- Arcade submenu descriptions moved from always-visible overlapping text into hover/hit tooltips; arcade buttons get safer spacing.
- Bud Bunker and Bug Hunter difficulty ramps faster via variant-specific level-step, level-pressure and time-pressure multipliers.
- Weapon timer and downgrade timer now share one full-width second HUD lane: weapon timer red, downgrade timer blue.
- Profile page now offers a LOGOUT button that clears the active profile selection without deleting local profiles.
- New guard: `tools/spin-arcade-hud-profile-143-smoke.js`.

## 1.4.2 — Documentation Full Sync

- README, Installation, API, Architecture, Security, Gameplay, Preload/Assets, Runtime-Diagnose, SQL-README und Optimization Audit auf aktuellen Stand gebracht.
- Fehlender Abschnitt `1.4.0 — HUD-Timer-Overlap-Fix` ergänzt.
- Alle vorhandenen `BCBSDCR*.md`-Patchnotes vollständig importiert.
- FODS um 1.4.2-Revisions-/Dokumentationssheet fortgeführt.
- Vollständiges File-Inventar mit Größe und SHA-256-Kurzfingerprint erzeugt.
- Neuer Guard: `tools/documentation-sync-142-smoke.js`.

## Integrierte Einzelpatchnotes


---


---


## Import: `BCBSDCR1.4.6_profile-logout-bind-settings_patch_notes.md`

# BCBSDCR 1.4.6 - Profile Logout / Bind / Settings Integration Hotfix

Build: BCBSDC2-1.4.6

- LOGOUT auf der Player-Stats/Profile-Seite ist jetzt vollständig an den Pointer-Router angebunden.
- Logout ruft serverseitig `BCBSDC_API.logoutAccount()` auf und räumt lokale Client-Zustände deterministisch auf.
- Bind/Login-Verbund: E-Mail + Passwort bindet ungebundene Profile; Playernick oder E-Mail + Passwort melden bestehende Accounts an.
- Audio-/Video-Einstellungsseite trennt Desktop AUDIO und VIDEO in zwei Bereiche.
- Neuer Guard: `tools/profile-account-logout-settings-145-smoke.js`.

## Import: `BCBSDCR1.4.5_settings-dialog-layout_patch_notes.md`

# BCBSDCR 1.4.5 - Settings Dialog Layout Hotfix

Build: BCBSDC2-1.4.5
Datum: 2026-05-25

- Audio-/Video-Dialog vergrößert.
- Settings-Scrollbar nur bei echtem Overflow.
- Scrollbar außerhalb der Contentfläche, keine Überlagerung von Slidern/Buttons.
- Neuer Guard: `tools/settings-dialog-layout-145-smoke.js`.

## Import: `BCBSDCR1.4.4_arcade-tooltip-exact-copy_patch_notes.md`

# BCBSDCR 1.4.8 - Arcade Tooltip Exact Copy Hotfix

Build: BCBSDC2-1.4.8
Datum: 2026-05-25

- Arcade-Submenü-Tooltips zeigen exakt Modusname plus Beschreibung.
- Tooltip-Titel und Beschreibung werden getrennt gezeichnet.
- Neuer Guard: `tools/arcade-tooltip-exact-144-smoke.js`.

## Import: `BCBSDCR1.4.3_spin-arcade-hud-profile_patch_notes.md`

# BCBSDCR 1.4.3 - Spin / Arcade / HUD / Profile Hotfix

Build: BCBSDC2-1.4.3
Datum: 2026-05-25

- Daily Spin clicker/Zeiger mit Segment-Klick-SFX.
- Arcade-Submenü-Beschreibungen als Tooltip statt überlagerndem Text.
- Schnellere Bud-Bunker-/Bug-Hunter-Difficulty-Kurven.
- Weapon-Timer rot und Downgrade-Timer blau auf einer gemeinsamen vollen zweiten HUD-Leiste.
- Profil-Logout/Profilwechsel ohne Löschen lokaler Profile.

## Import: `BCBSDCR1.4.2_documentation-full-sync_patch_notes.md`

# BCBSDCR 1.4.2 - Documentation Full Sync

Build: BCBSDC2-1.4.2
Datum: 2026-05-25

## Fokus

Der 1.4.2-Build bringt die Projektdokumentation systemweit auf den aktuellen technischen Stand. Ziel war nicht neues Gameplay, sondern eine vollständige Dokumentations- und Integritätsrunde über README, Installation, Changelog, Security, Architecture, API, SQL, Runtime-Diagnose, FODS und File-Inventar.

## Änderungen

- `docs/CHANGELOG.md` vollständig neu synchronisiert und mit allen vorhandenen `BCBSDCR*.md`-Patchnotes importiert.
- Fehlender Abschnitt `1.4.0 — HUD-Timer-Overlap-Fix` ergänzt.
- `docs/INSTALLATION.md` ausführlich neu aufgebaut: lokale Installation, PWA, Service Worker, SQL, File-Storage, Migration, Update, Cache-Clear, Diagnose und Deployment-Checks.
- `docs/API.md`, `docs/SECURITY.md`, `docs/ARCHITECTURE.md`, `docs/GAMEPLAY.md`, `docs/PRELOAD_AND_ASSETS.md`, `docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md`, `docs/OPTIMIZATION_AUDIT.md` aktualisiert.
- `sql/README.md` auf SQL-Stand 1.4.2 gebracht.
- FODS `docs/BCBSDC2_0.0502_Spielsystem_Einzellisten.fods` um 1.4.2-Revisions-/Dokumentationssheet fortgeführt.
- Neue `docs/DOCUMENTATION_AUDIT.md` mit Primärdokumentationsstatus.
- Neue `docs/PROJECT_FILE_INVENTORY.md` mit jedem Projektfile, Größe und SHA-256-Kurzfingerprint.
- Neuer Guard `tools/documentation-sync-142-smoke.js`.

## Validierung

- Alle Markdown-Primärdocs wurden auf Version 1.4.2 geprüft.
- Alle Patchnotes wurden im Changelog referenziert/importiert.
- FODS enthält einen 1.4.2-Eintrag.
- Manifest, JS, PHP und ZIP-Integrität wurden erneut geprüft.

---

## Import: `BCBSDCR1.4.1_pwa-community-offline_patch_notes.md`

# BCBSDCR 1.4.1 - PWA / Community Release Candidate

- Share-Score-Screen with Scorecard PNG, Web Share and Clipboard fallbacks.
- Daily Challenge Seed hooks for Daily Bud Bunker / Daily Bug Hunter and weekly Classic Storm context.
- Arcade submenu mode explanations.
- First-run mini tutorial in Anleitung.
- Verified/local score status kept visible.
- Mode colors/SFX for Bud Bunker and Bug Hunter.
- Service worker with versioned cache, update overlay, offline shell, API network-first, static cache-first and cache clear/debug buttons.

Build: BCBSDC2-1.4.1

---

## Import: `BCBSDCR1.4.0_hud-timer-overlap-fix_patch_notes.md`

# BCBSDCR 1.4.0 - HUD-Timer-Overlap-Fix

Build: BCBSDC2-1.4.0
Datum: 2026-05-25

## Fokus

Der 1.4.0-Build repariert die Überlagerung der Weapon-/Downgrade-Timer-Bar im HUD.

## Änderungen

- `js/render/hud/hud-main.js` stabilisiert die Timer-Bar direkt an der Weapon-Box.
- Die Timer-Bar wird kleiner gerendert und vor benachbarten HUD-Reihen geklemmt.
- Das separate statische Timer-Mount-Panel wurde entfernt.
- Sichtbar bleiben kompakte dynamische Rails/Füllbalken.
- Regression-Smoke: `tools/hud-timer-overlap-1400-smoke.js`.

## Validierung

- JS-Syntaxprüfung bestanden.
- PHP-Syntaxprüfung bestanden.
- Manifest-Syntaxprüfung bestanden.
- Release-Smoke bestanden.

---

## Import: `BCBSDCR1.3.96_arcade-submenu-ui_patch_notes.md`

# BCBSDCR 1.3.98 — Arcade-Submenü-UI-Hotfix

## Ziel

Das Play-Menü soll die Arcade-Varianten nicht direkt anzeigen. Stattdessen gibt es im Play-Menü einen einzelnen `ARCADE`-Eintrag. Dieser öffnet ein eigenes Arcade-Submenü mit:

- `CLASSIC`
- `BUD BUNKER`
- `BUG HUNTER`

## Geändert

- `js/config/config-ui.js`: Play-Menü auf `ARCADE` reduziert und neues `submenus.arcade` ergänzt.
- `js/input/input-menu-router.js`: `arcade` wird als Submenü-Key normalisiert und Legacy-Variant-Keys bleiben kompatibel.
- `js/input/input-pointer-router.js`: Back aus dem Arcade-Submenü führt zurück ins Play-Menü.
- `js/config/config.generated.js`: generierter ARCADE-Button zeigt ebenfalls auf `submenu:arcade`.
- `tools/arcade-submenu-ui-1396-smoke.js`: neuer Regression-Smoke.

## Nicht geändert

- Score-Buckets bleiben unverändert: `classic_*`, `bud_bunker_*`, `bug_hunter_*`.
- Runtime-Mode-Keys bleiben unverändert: `arcade_classic`, `arcade_bud_bunker`, `arcade_bug_hunter`.
- Backend-/SQL-Änderungen aus 1.3.95 bleiben enthalten.

---

## Import: `BCBSDCR1.3.95_backend-sql-integrity_patch_notes.md`

# BCBSDCR 1.3.98 — Backend-/SQL-Integritäts-Hotfix

## Ziel

Systemweite Prüfung und Härtung des Backend-/SQL-Parts ohne kompletten SQL-Rebuild.

## Wichtige Änderungen

- Neue zentrale Score-Mode-Registry `server/modes.php`.
- Legacy-Bud-Hunter-Buckets werden serverseitig zu Bud Bunker normalisiert.
- Run-Start, Score-Submit, SQL-Highscore-Toplisten und JSON-Highscore-Toplisten nutzen dieselbe Canonicalization.
- `scoreDevice`/`deviceType` steuert Mobile/Desktop-Bucket-Inferenz bei generischen Arcade-Eingängen.
- `sql/000_install_all.sql` korrigiert die Installationsreihenfolge: Views laufen jetzt nach allen relevanten Tabellen-/Spaltenmigrationen.
- `015_admin_messaging_moderator.sql` und `016_backend_sql_integrity_1395.sql` sind Teil der canonical install chain.
- `006_bot_protection_and_cleanup.sql` und `008_accounts.sql` verwenden MySQL-/MariaDB-kompatible Helper-Prozeduren statt `ALTER ... ADD COLUMN IF NOT EXISTS`.
- Neue SQL-Migration `016_backend_sql_integrity_1395.sql`:
  - `schema_migrations`
  - Migration `bud_hunter_desktop/mobile` → `bud_bunker_desktop/mobile`
  - `v_top_highscores_arcade_buckets`
  - `v_backend_route_mode_health`
- `server/install-check.php` und `tools/sql-schema-doctor.php` prüfen die neuen Tabellen-/View-/Schema-Marker.
- Neuer Smoke: `tools/arcade-submenu-ui-1395-smoke.js`.

## Upgrade-Hinweis SQL

Kein Drop/Rebuild nötig. Für bestehende SQL-Installationen reicht:

```sql
SOURCE 016_backend_sql_integrity_1395.sql;
SOURCE 005_views.sql;
```

Oder vollständig:

```bash
cd sql
mysql -u USER -p < 000_install_all.sql
```

## Validierung

```bash
node tools/arcade-submenu-ui-1395-smoke.js
node tools/release-smoke.js
php server/install-check.php
BCBSDC_STORAGE_DRIVER=sql php tools/sql-schema-doctor.php
```

---

## Import: `BCBSDCR1.3.94_bud-bunker-no-shield_patch_notes.md`

# BCBSDCR 1.3.98 — Bud Bunker / No-Shield Hotfix

- Bud Hunter wurde sichtbar und kanonisch zu **Bud Bunker** umbenannt.
- Neue Score-Buckets: `bud_bunker_desktop` und `bud_bunker_mobile`.
- Alte `bud_hunter`-Aliases und Server-Modes bleiben als Kompatibilitaet fuer alte Queues/Links erlaubt.
- Bud Bunker blockiert jetzt Shield-Drops zusaetzlich zu Weapon-/Drone-Drops und Enemy-Spawns.
- Hall of Flame, Play-Menue, Arcade-Variant-Regeln, Server-Allowed-Modes und Regression-Smokes wurden aktualisiert.

---

## Import: `BCBSDCR1.3.93_arcade-variants-device-leaderboards_patch_notes.md`

# BCBSDCR 1.3.93 — Arcade-Varianten + Device-Highscores

## Schwerpunkt

Arcade wurde in drei Varianten aufgeteilt und Score-Buckets sind jetzt nach Arcade-Variante und Device-Klasse getrennt.

## Neue Arcade-Varianten

- **Classic**: bisheriger Arcade-Modus mit Buds, Items, Waffen, Drones und Enemys.
- **Bud Bunker**: Bud-/Item-Fokus. Keine Enemy-Spawns, keine Weapon-Drops, keine Drone-Drops; aktive Waffen/Drones werden zur Laufzeit entfernt.
- **Bug Hunter**: Enemy-only. Keine Bud-/Item-Drops, keine Weapon-/Drone-Drops; Start mit Waffe Level 1, früherer Enemy-Start und aggressivere Enemy-Cadence.

## Score-Buckets

Separate Highscore-Modi:

- `classic_desktop`
- `classic_mobile`
- `bud_bunker_desktop`
- `bud_bunker_mobile`
- `bug_hunter_desktop`
- `bug_hunter_mobile`

## Technische Änderungen

- `js/game/arcade-variants.js` ergänzt als zentrale Arcade-Mode-Policy.
- Play-Menü zeigt Classic, Bud Bunker und Bug Hunter.
- Run-Start, Anticheat-Submit und API-Start nutzen den Device-/Mode-Score-Bucket.
- Hall of Flame lädt und rendert sechs separate Arcade-Toplisten.
- Spawn-System filtert Drops/Enemies nach Arcade-Variante.
- Bud Bunker verhindert Waffen-/Projectile-/Drone-Runtime.
- Bug Hunter verhindert Drops und startet mit Waffe Level 1.
- Server-Allowed-Modes um die sechs Score-Buckets erweitert.
- Release-Smoke um Arcade-Variant-/Device-Leaderboard-Guard erweitert.

## Buildmarker

- VERSION: `1.3.93`
- CLIENT_VERSION: `BCBSDC2-1.3.98`
- SOURCE_VERSION: `1.3.92`
- BUILD_CHANNEL: `arcade-variants-device-leaderboards`

---

## Import: `BCBSDCR1.3.92_ios-fullscreen-audio-podrange_patch_notes.md`

# BCBSDCR 1.3.93 — iPhone Fullscreen, Audio Unlock und Pod-Randfreiheit

Stand: 2026-05-25

## Schwerpunkt

Dieser Hotfix adressiert drei gekoppelte Mobile-/Gameplay-Probleme:

1. iPhone 15/iOS aktiviert keinen echten Browser-Fullscreen zuverlässig.
2. Soundeffekte starten auf Mobile nicht, wenn der AudioContext zu spät oder ohne echte User-Geste erzeugt/resumed wird.
3. Der Player-Pod konnte auf Mobile und Desktop nicht weit genug bis an den linken/rechten Rand bewegt werden.

## Änderungen

- `BCBSDCMobileFullscreen` nutzt auf Apple-Touch-Geräten beim ersten Touch eine fixed PWA-/Fullscreen-Shell und behandelt diesen Zustand als fullscreen-like Erfolg.
- `system.userGesture` transportiert jetzt den originalen trusted Input-Event bis zum Audio-Unlock.
- Audio erzeugt/resumed den WebAudio-Kontext synchron im EventBus-Gesture-Pfad und primed iOS mit einem lautlosen Kurzbuffer.
- Input feuert Touch-/Pointer-/Start-Gesten früher: `touchstart`, `pointerdown`, Intro-Start und Game-Start stoßen Audio-Unlock und Fullscreen-Shell sofort an.
- SFX werden bis zum Unlock gequeued; nach erfolgreichem Unlock wird die Queue geflusht.
- Pod-Clamping wurde erweitert: `podEdgeHalfFactor: 0` plus Overflow-Ranges lassen den Pod deutlich weiter links/rechts fahren, mit Safe-Area als harter Grenze.
- Touch-Mapping nutzt denselben erweiterten Edge-Bereich wie die GameLoop-Klemmung.

## Neue Regression

- `tools/mobile-ios-audio-fullscreen-podedge-1392-smoke.js`

## Buildmarker

```txt
VERSION:          1.3.93
CLIENT_VERSION:   BCBSDC2-1.3.98
SOURCE_VERSION:   1.3.91
PREVIOUS_VERSION: 1.3.91
BUILD_CHANNEL:    mobile-ios-fullscreen-audio-podrange
BUILD_HASH:       bcbsdc-1.3.93-iosaudio-podrange-acb4e29
GIT_HASH:         zip-source-acb4e2928e8771a
```

---

## Import: `BCBSDCR1.3.91_tutorial-scrollbar-layout-fix_patch_notes.md`

# BCBSDCR 1.3.91 — Tutorial Scrollbar Layout Fix

## Fokus

Die Scrollleisten der Anleitungs-/Tutorial-Detailseiten werden nicht mehr innerhalb der Text- und Detailbox-Fläche gezeichnet. Detail-Popups sind auf Desktop breiter, Scrollleisten sitzen im rechten Dialog-/Panelrand und die Scroll-Hitbereiche bleiben für Wheel/Drag erhalten.

## Änderungen

- `drawScrollBar()` unterstützt `scrollbarOutside`, `scrollbarOutsideGap`, `scrollbarWidth` und `scrollbarMaxX`.
- Tutorial-Hub verschiebt die Scrollbar in die rechte Paddingzone, ohne Karten-/Briefingboxen zu überdecken.
- Tutorial-Detailpopup nutzt auf Desktop bis zu 900px Breite und bis zu 580px Höhe.
- Popup-Feldboxen und Textbereiche bleiben vollständig scrollbarfrei; die Scrollbar wird außerhalb der Clip-/Contentfläche gezeichnet.
- Scroll-Hitbereiche speichern ein separates `contentRect`, damit Input-Routing und Sichtbereich sauber getrennt bleiben.
- Neuer Regression-Smoke: `tools/tutorial-scrollbar-layout-smoke.js`.

## Validierung

- `node tools/tutorial-scrollbar-layout-smoke.js`
- `node tools/version-consistency-smoke.js`
- `node tools/manifest-installability-smoke.js`
- `node tools/release-smoke.js`
- JS/PHP/Manifest-Syntaxchecks

---

## Import: `BCBSDCR1.3.88_system-stability-dpr-lifecycle-routes_patch_notes.md`

# BCBSDCR 1.3.89 — System Stability Hotfix

Datum: 2026-05-25  
Client-Version: BCBSDC2-1.3.89

## Schwerpunkt

Dieser Hotfix stabilisiert das Spiel als Gesamtsystem: Render-DPR, Frame-Lifecycle, Mobile/Safe-Area-Layout, Debug-Diagnose und Serverroute-Parität.

## Änderungen

- `src/version.js` und `js/config/config-build.js` auf `1.3.89 / BCBSDC2-1.3.89` gehoben.
- Zentraler DPR-Frame-State in `js/render/render-context.js` ergänzt:
  - physischer Canvas-Reset für Clears,
  - anschließende Wiederherstellung des DPR-Transforms,
  - logische Canvas-Metriken für Debug/HUD.
- `js/render/render-pipeline.js` nutzt `resetMainCanvasState()` statt den DPR-Transform pro Frame dauerhaft zu verlieren.
- Wichtige Screen-/Gameplay-/Overlay-Pfade nutzen logische Canvasgrößen statt physische Pixelgrößen.
- `js/core/game-loop-core.js` delegiert `beginFrame` an `GameCore`; Quality/VFX-BeginFrame laufen nur noch im Legacy-Fallback.
- `js/core/mobile-fullscreen.js` exportiert `snapshot()`/`getState()` für read-only Layoutzugriff.
- `js/render/render-layout.js` und `js/game/run-state.js` lesen Mobile-Fullscreen/Safe-Area-Snapshots und rufen im Render-/Layoutpfad kein mutierendes `sync()` mehr auf.
- `js/core/build-diagnostics.js` ergänzt Runtime-Snapshot für Debug-Overlay.
- `js/debug/debug-overlay.js` zeigt Version, Client-Version, Build-Hash, Git-/ZIP-Hash, API-Modus/-Status und Manifest-Link.
- `js/services/api-client.js` exportiert `getDebugInfo()` und merkt Backend-/Storage-/Version-Metadaten.
- `tools/server-route-parity-smoke.js` prüft SQL-/JSON-Parität für Sessions, Runs, Highscore-Submit/Run-Ende und Friends-List.
- `tools/system-stability-1388-smoke.js` schützt die neuen DPR-/Lifecycle-/Snapshot-/Debug-Diagnose-Verdrahtungen.

## Validierung

Bestanden:

```bash
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/version-consistency-smoke.js
node tools/manifest-installability-smoke.js
node tools/server-route-parity-smoke.js
node tools/system-stability-1388-smoke.js
node tools/release-smoke.js
```

---

## Import: `BCBSDCR1.3.87_pwa-audio-highscore-softsubmit_patch_notes.md`

# BCBSDCR 1.3.87 — PWA/Safe-Area, Audio-Gesture, Social-/Submit-Hotfix

## Ziel

Dieser Patch härtet die Punkte, die nach 1.3.85/1.3.86 im Browser auffällig waren:

- `manifest.webmanifest:1 Manifest: Line: 1, column: 1, Syntax error`
- iOS Fullscreen mit `black-translucent` ohne konsequentes `viewport-fit=cover`
- Safe-Area im HUD-/Canvas-Layout
- `server/api.php/friends/list` mit HTTP 500 bei fehlender SQL-Social-Schicht
- WebAudio-Warnung: `AudioContext was not allowed to start`
- `server/api.php/highscores/submit` mit HTTP 403 bei nicht global publishbaren Runs

## Änderungen

### Manifest / PWA

- Aktiver Manifest-Link in `index.html`, `index.debug.html` und `index.php` zeigt jetzt auf `manifest.json?v=BCBSDC2-1.3.87`.
- `manifest.json` und `manifest.webmanifest` sind statisches, trailing-comma-freies JSON.
- Beide Manifeste enthalten `id`, `scope`, `display=fullscreen`, `background_color=#000000`, `theme_color=#000000`, `orientation=any`, `version=1.3.87` und `x_client_version=BCBSDC2-1.3.87`.
- `.htaccess` erzwingt für Manifest-Dateien `application/manifest+json` und deaktiviert aggressives Manifest-Caching.

### iOS / Mobile Fullscreen / Safe-Area

- `viewport-fit=cover` in allen HTML/PHP-Einstiegspunkten ergänzt bzw. verifiziert.
- Safe-Area wird über CSS-Variablen `--bc-safe-top/right/bottom/left` und `visualViewport` synchronisiert.
- Canvas, PlayRect und Overlay/HUD-Rects berücksichtigen Safe-Area-Inset-Werte.
- PWA-/Standalone-Erkennung bleibt aktiv; native Fullscreen-Anfragen erfolgen nur aus User-Gestures.

### Social API

- Lesende Social-Routen wie `friends/list`, `messages/inbox`, `messages/outbox` und `messages/thread` liefern bei fehlender SQL-Social-Schicht sichere JSON-Fallbacks statt HTTP 500.
- Schreibende Social-Routen bleiben bei fehlender Social-Schicht als `503 social_unavailable` markiert.

### Audio

- WebAudio wird nicht mehr auf `visibilitychange` oder durch automatische SFX-Systemevents erzeugt/resumed.
- `AudioContext` wird nur nach echter User-Gesture erzeugt bzw. resumed.
- Auto-SFX werden vor dem Unlock gequeued statt Browser-Autoplay-Warnungen auszulösen.
- BGM-Start bricht auf Touch-/Mobile-Geräten sauber ab, bis eine echte User-Gesture vorliegt.

### Highscore Submit

- Nicht global publishbare Runs werden serverseitig als HTTP 200 JSON mit `accepted:false`, `published:false`, `localOnly:true` beantwortet.
- Client queued solche Scores lokal statt den Fehlerpfad als harten Submit-Fehler zu behandeln.
- Ungültige/verbrauchte/abgelaufene Run-Tokens bleiben nicht global publishbar, verursachen aber keinen roten 403-Browser-Log mehr für erwartbare Offline-/Local-Fälle.

## Validierung

Ausgeführt und bestanden:

```txt
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/manifest-installability-smoke.js
node tools/audio-highscore-regression-smoke.js
node tools/social-fallback-smoke.js
node tools/version-consistency-smoke.js
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
node tools/runtime-js-error-smoke.js
node tools/phase75-mobile-menu-low-quality-boot-smoke.js
node tools/phase82-hud-overlay-static-once-smoke.js
node tools/phase84-drone-durability-smoke.js
node tools/phase66-vacmag-flowfield-smoke.js
node tools/release-smoke.js
```

Lokaler PHP-Smoke:

```txt
GET /manifest.json                                  -> JSON, version 1.3.87, display fullscreen
GET /manifest.webmanifest                           -> JSON body begins with {
GET /server/api.php/friends/list                    -> HTTP 200, safe empty social fallback
POST /server/api.php/highscores/submit localOnly    -> HTTP 200, accepted:false, localOnly:true
```

---

## Import: `BCBSDCR1.3.86_mobile-safearea-manifest-socialfix_patch_notes.md`

# BCBSDCR 1.3.86 — Mobile Safe-Area, Manifest Fallback, Social/API/Audio Hotfix

## Ziel

Hotfix auf Basis von 1.3.85 für iOS/PWA-Fullscreen, Manifest-Auslieferung, Social-Polling-Fehler, WebAudio-Gesture-Gating und erwartbare Submit-Rejections.

## Änderungen

- `viewport-fit=cover` in allen Entry-Points beibehalten, passend zu `apple-mobile-web-app-status-bar-style=black-translucent`.
- Manifest-Link von `manifest.webmanifest` auf das statische `manifest.json` umgestellt, weil der Live-Fehler `Line: 1, column: 1` typischerweise auf HTML/404/PHP-Ausgabe statt JSON hinweist.
- `manifest.json` und `manifest.webmanifest` bleiben beide gültige JSON-Dateien ohne trailing comma.
- `.htaccess` setzt Manifest-Dateien auf `application/manifest+json` und `no-store`.
- Safe-Area-Inset-Verarbeitung bis in CSS-Variablen, Mobile-Fullscreen-Sync, UI-Layout, Dialoge, PlayRect, OverlayRect und Canvas-Resize integriert.
- `server/api.php/friends/list` und weitere lesende Social-Routen liefern im JSON-/Fallback-Betrieb leere, sichere Payloads statt HTTP 500; Production-SQL-Exceptions bei Social-GETs fallen ebenfalls auf diese sichere Antwort zurück.
- Same-Origin-POSTs werden in `server/security.php` anhand von `Origin`/`HTTP_HOST` akzeptiert, auch wenn `allowed_origins` auf Live-Domains beschränkt ist.
- `js/audio/audio-mix.js` erstellt/resumed den AudioContext erst in echter User-Aktivierung; Autocalls aus Gameplay-Systemen werden zurückgestellt.
- `js/services/api-client.js` sendet lokale/kurze Runs nicht mehr global und behandelt erwartbare Submit-Rejections als lokale Speicherung.
- `highscores/submit` liefert für lokale, fehlende, ungültige, abgelaufene oder anticheat-abgelehnte Runs `200` mit `accepted:false`, `localOnly:true`, statt erwartbare Clientfälle als 403-Netzwerkfehler zu loggen.
- Neue Smokes: `tools/manifest-installability-smoke.js`, `tools/social-fallback-smoke.js`.

## Validierung

```bash
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/manifest-installability-smoke.js
node tools/social-fallback-smoke.js
node tools/phase83-gameplay-audio-settings-smoke.js
node tools/run-submit-e2e-smoke.js
node tools/version-consistency-smoke.js
node tools/release-smoke.js
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
```

---

## Import: `BCBSDCR1.3.84_drone-durability-contact-damage_patch_notes.md`

# BCBSDCR 1.3.84 – Drone Durability / Contact Damage

## Änderung
- Kontakt-Schaden gegen Drohnen verdoppelt
- Drohnen-HP halbiert
- Boss-Kontakt-Schaden gegen Drohnen von `0.85` auf `1.70` erhöht

## Neue Werte
- ATK Drone: `hpMax 1.5`, `contactDamage 0.90`
- DEF Drone: `hpMax 2.5`, `contactDamage 0.70`
- Magnet Drone: `hpMax 2`, `contactDamage 0.76`
- Anti-Pest Drone: `hpMax 1.5`, `contactDamage 0.96`

## Betroffene Datei
- `js/systems/drone-system.js`

---

## Import: `BCBSDCR1.3.83_gameplay-audio-settings-fix_patch_notes.md`

# BCBSDCR 1.3.84 – Gameplay Audio Settings Fix

## Ursache
Die Settings-Slider wurden gespeichert und an `BCBSDCAudio` uebergeben, aber Gameplay-Audio lief nicht nur ueber die normalen Audio-Busse:

- BGM nutzt HTMLAudio und muss `master * music` direkt auf dem Element bekommen.
- Einige Gameplay-/Cinematic-Medien wurden als direkte `Audio`/`Video`-Elemente erstellt.
- Level-Intro-Videos nutzten nur `masterVolume` und hatten sogar eine Mindestlautstaerke von `0.05`; der Musik-Regler konnte sie dadurch nicht stumm schalten.
- Boss-Death-Audio hatte eine harte Lautstaerke `0.92` und ignorierte SFX-/Master-Settings.
- Bereits laufende HTMLAudio/Video-Elemente wurden bei Slider-Aenderung nicht neu skaliert.

## Fixes
- zentrale Effective-Volume-Helfer fuer Master, Musik und SFX
- HTMLAudio/Video-Media-Elemente werden bei Erstellung registriert
- Settings-Aenderungen aktualisieren aktive Media-Elemente sofort
- Level-Intro-/Parallax-Videos laufen jetzt als `music`-Media und respektieren `master * music` ohne Mindestlautstaerke
- Boss-Death-Audio laeuft jetzt als `sfx`-Media und respektiert `master * sfx`
- HTMLAudio-SFX-Fallback registriert seine Media-Elemente ebenfalls

## Betroffene Dateien
- `js/audio/audio-mix.js`
- `js/audio/sfx.js`
- `js/input/input.js`
- `js/systems/combat-system.js`
- `js/game/game-settings.js`
- `tools/phase83-gameplay-audio-settings-smoke.js`

---

## Import: `BCBSDCR1.3.82_hud-overlay-static-once_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Static Overlay Once

## Ursache
Der HUD-Unterbau war zwar als Cache vorbereitet, wurde aber weiterhin jedes Frame per `drawImage` auf das Gameplay-Canvas geblittet. Dadurch lief der statische HUD-Anteil weiterhin im Framepfad.

## Fix
- statisches HUD-Artwork wird in ein separates DOM-Canvas-Overlay gezeichnet
- dieses Overlay wird nur neu gezeichnet, wenn sich der HUD-Cache-Key/Layout/DPR aendert
- im Gameplay-Loop werden nur noch dynamische HUD-Ausgaben aktualisiert:
  - Zahlen
  - Texte/Werte
  - Timer-Balken
  - LEDs
- dynamische Ausgaben laufen auf einem separaten transparenten Dynamic-HUD-Overlay
- HUD-Overlays werden ausserhalb aktivem Gameplay und im Pause-Menue ausgeblendet

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/render/render-pipeline.js`
- `tools/phase82-hud-overlay-static-once-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.81_mobile-hud-lite-performance_patch_notes.md`

# BCBSDCR 1.3.84 – Mobile HUD Lite Performance

## Ursache
Auf Mobile war das HUD trotz LOW Quality zu teuer: das Desktop-/Referenz-HUD wurde auch auf Phones mit vielen Shadow-/Glow-Rails, Micro-Traces, sieben Drone-LEDs und einem fullscreen Static-Cache gerendert. Selbst wenn die Konturen gecached waren, musste pro Frame ein grosser Cache-Bereich geblittet werden und beim ersten Build entstanden hohe Spikes.

## Fix
- separate Mobile-HUD-Lite-Renderroute
- Mobile-HUD-Cache auf die obere HUD-Zone gecroppt statt fullscreen
- Mobile-HUD-Cache DPR auf 1 begrenzt
- Mobile nutzt weniger statische Panels: keine Revision-/Special-Panels im laufenden Mobile-HUD
- Drone-LED-Cluster auf Mobile entfernt; Drone-Wert bleibt im Drone-Panel
- mobile Panelzeichnung ohne teure Micro-Traces und ohne heavy shadow rails
- Live-Werte auf Mobile ohne Text-Stroke/Glow-Overhead

## Ergebnis
Das HUD bleibt sichtbar und lesbar, erzeugt aber auf Mobile deutlich weniger CPU/GPU-Last.

## Betroffene Datei
- `js/render/render-hud.js`

---

## Import: `BCBSDCR1.3.80_hud-glass-icons-upgrade-burst_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Glass Fill / Exact Reference Icons / Pod Upgrade Bubble / L1 Beam Burst

## Umgesetzt
- HUD-Boxen wieder mit Hintergrund versehen: nur 35% transparent (ca. 65% Opazitaet)
- HUD-Icons enger/exakter an das gesendete Referenzmodell angeglichen
- Weapon-Upgrade-Video-Bubble direkt auf dem Player-Pod positioniert
- Zoom/Canvas-Fokus bei Weapon-Upgrade auf Pod-Richtung gelegt
- Weapon Level 1 auf gruen leuchtende, langgezogene Kurz-Laserstoesse umgestellt
  - Beam-Laenge ca. 2x Pod-Breite

## Dateien
- `js/render/render-hud.js`
- `js/systems/drop-system.js`
- `js/systems/combat-system.js`
- `js/gfx/projectile-gfx.js`
- `js/data/weapon-data.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase79-hud-reference-outline-stage-smoke.js`
- `tools/phase80-hud-icons-upgrade-burst-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.79_hud-reference-outline-stage_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Reference Outline Alignment / Stage Label

## Ziel
Das prozedurale Cache-HUD sollte optisch deutlich naeher an das gesendete Referenzmodell ruecken – besonders bei den Outlines. Gleichzeitig sollte die HUD-Beschriftung `Level` zu `Stage` werden.

## Umsetzung
- prozedurales HUD weiter als Static-Cache beibehalten
- Outline-System naeher an die Referenz angeglichen:
  - Cut-Corner Panelpfad
  - dunkle Gasket-Aussenkontur
  - weiche Ghost-Outline
  - segmentierte Neon-Top-/Bottom-Rails
  - beveled Corner Pieces
  - gebrochene Side-Rails
  - innere Step-Contours
  - Micro-Traces / Symbiont-Details
  - Side-Node-Lights
- statische Labels und Icons bleiben im Cache
- dynamisch werden weiter nur Werte, Timer und LEDs aktualisiert
- `Level` im HUD auf `Stage` umgestellt

## Betroffene Dateien
- `js/render/render-hud.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/phase79-hud-reference-outline-stage-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.78_hud-static-fonts-vacmag-transparency_fix.md`

# BCBSDCR 1.3.84 – HUD Static Cache / Project Fonts / VAC-MAG Transparency Fix

## HUD
- HUD-Panelgrafik wird weiter als statischer Cache einmal vorgezeichnet
- jetzt werden auch die statischen Label + Icons in den Cache gebacken
- waehrend Gameplay werden nur noch Werte, Timer und LEDs live aktualisiert
- HUD verwendet jetzt die Projektfonts `Sport`, `Urban` und `Broken` statt Arial
- Referenzstil aus `symbiont_hud_canvas_only.zip` in die Cache-/Panelaufbereitung uebernommen

## VAC-MAG
- Ursache ermittelt: Die vorige Aenderung hat `mehr Alpha` irrtuemlich als `weniger transparent / deckender` umgesetzt
- gewuenscht war aber das Gegenteil: das Overlay sollte 50% transparenter werden
- Fix: Sprite-Overlay-Alpha gegenueber dem alten 0.58-Wert halbiert auf 0.29 * fade
- die darunterliegenden Flow-Field-Partikel behalten den staerkeren Glow

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/gfx/fx-gfx.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/phase77-vacmag-alpha-glow-smoke.js`
- `tools/phase78-hud-font-cache-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.77_vacmag-alpha-glow_patch_notes.md`

# BCBSDCR 1.3.84 – VAC-MAG Alpha / Particle Glow

## Änderungen
- VAC-MAG Whirlpool-Sprite mit ca. 50% mehr sichtbarer Alpha
- darunterliegende Flow-Field-Partikel mit stärkerem Glow versehen
- Glow-Radius der Foam-Samples erhöht
- Mid-/Outer-Glow der Foam-Samples verstärkt

## Betroffene Datei
- `js/gfx/fx-gfx.js`

---

## Import: `BCBSDCR1.3.76_hud-bluebox-start-flicker-fix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Blue-Box Removal / Tap-to-Start Flicker Fix

## Ursache: blaue Box hinter HUD-Boxes
Der HUD-Static-Cache zeichnete zusätzlich zu den einzelnen contour-only Panels noch einen großen cyan/blauen Rahmen über die gesamte obere HUD-Zone. Dieser globale Rahmen lag hinter den HUD-Boxen und wirkte wie eine blaue Hintergrundbox.

## Fix
- globale blaue Top-HUD-Box entfernt
- globale Telemetry-Rails hinter den Panels entfernt
- nur die einzelnen contour-only HUD-Boxen bleiben im Static-Cache
- Cache-Key hochgezogen, damit alte Cache-Inhalte sicher invalidieren

## Ursache: Tap-to-Start-Flackern
Der Tap-to-Start-Button nutzte im GAME-State den generischen `drawSciFiButton()`-Pfad mit animierten Shader-Overlay-Scanlines und Bloom-Puls. Dieser Effekt wurde vor Gameplaybeginn jedes Frame neu gepulst. Zusätzlich wurden für die Buttonposition raw `canvas.width/height` statt CSS/Layout-Koordinaten verwendet, was bei Mobile-DPR/Resize minimal springen konnte.

## Fix
- Startbutton nutzt jetzt `drawStableGameStartButton()` ohne animierte Scanlines
- Position und Größe kommen aus `getLayoutSize()` / CSS-Layout, nicht aus raw Canvas-Pixeln
- Hover bleibt sichtbar, aber statisch und ohne Flackern

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/render/render-overlays.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.75_mobile-menu-low-quality-bootfix_patch_notes.md`

# BCBSDCR 1.3.84 – Mobile Menu Low-Quality Boot Fix

## Problem
Auf Mobile-Geräten hakte das Menü direkt nach dem Start, bis in den Einstellungen manuell auf LOW gestellt wurde.

## Ursache
- Settings wurden erst nach dem ersten Renderer-/Profil-Setup geladen.
- Dadurch starteten die ersten Intro-/Menü-Frames noch mit AUTO-Profil.
- AUTO konnte mobil auf Medium/High landen.
- Einige mobile Prewarm-Pfade nutzten außerdem noch `app.isMobile`, das nicht mit `app.device.isMobile` synchronisiert war.
- Der deferred Splash-Prewarm startete mobil sofort im Menü und verursachte zusätzliche Last.

## Fixes
- Settings werden direkt nach Device-Detection und vor Renderer-Erstellung geladen.
- Mobile Boot setzt ohne explizit gespeicherte Qualität sofort LOW.
- Mobile Menü-FX bleiben beim Boot deaktiviert.
- Mobile AUTO-Profil fällt jetzt sicher auf Mobile LOW/ECO zurück.
- `app.isMobile` wird synchron mit `app.device.isMobile` gesetzt.
- Splash-Prewarm nutzt auf Mobile kleinere Chunks und weniger Core-Jobs.
- Deferred Splash-Prewarm startet mobil erst über Idle/Timeout statt sofort im Menü.

## Betroffene Dateien
- `js/game/game.js`
- `js/game/game-settings.js`
- `js/game/run-state.js`
- `js/core/quality-profile.js`
- `js/render/render-profiles.js`
- `js/gfx/splash-gfx.js`
- `tools/phase75-mobile-menu-low-quality-boot-smoke.js`

---

## Import: `BCBSDCR1.3.74_hud-static-cache-contour-only_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Static Cache / Contour-Only Panels

## Änderungen
- statische HUD-Konturen werden nur noch einmal in einen transparenten Cache-Canvas gezeichnet
- im Gameplay wird danach nur noch der HUD-Cache per `drawImage()` wiederverwendet
- dynamisch aktualisiert werden nur noch HUD-Ausgaben: Texte, Timer-Balken und LEDs
- Cache wird nur neu aufgebaut, wenn Canvas/DPR/Layout/Panel-Geometrie wechselt

## Optik
- Hintergrundboxen und der alte Top-Band-Fill entfernt
- einzelne HUD-Boxen auf Contour-only umgebaut
- mehr Konturtiefen, doppelte Rims, technische Rails, Corner-Brackets, LED-Nodes und Kontur-Zähne
- Timer-Hintergrundbox entfernt, nur feine Rail-Konturen plus aktive Balken bleiben sichtbar

## Ziel
- kein HUD-Flackern durch frameweise statisches Neuzeichnen
- prozedurales HUD bleibt erhalten
- wertige, transparente HUD-Rahmen statt dunkler Hintergrundflächen

## Betroffene Dateien
- `js/render/render-hud.js`
- `tools/phase73-procedural-hud-scrollbar-smoke.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.73_procedural-hud-flicker-scrollbar-fix_patch_notes.md`

# BCBSDCR 1.3.84 – Procedural HUD / Flicker / Pause Settings Scrollbar Fix

## Ursache
- Der Cache-Canvas-HUD-Pfad konnte vor dem eigentlichen Gameplay-Beginn sichtbar werden bzw. beim Pre-Game-Übergang flackern.
- Das prozedurale HUD nutzte noch alte generierte `ui.hud.*` Anker des entfernten statischen Overlays; dadurch wurden Drone-/Combo-/Weapon-Boxen wieder zu klein oder überlappend.
- Das Pause-Settings-Menü wurde in `Scenes.GAME` gerendert, die Scroll-Routing-Logik war aber noch auf Titelmenü-/Info-Screens begrenzt.

## Fixes
- HUD-Cache-Loader entfernt; nur noch direktes prozedurales HUD.
- HUD wird erst bei aktivem Gameplay (`gameplayStarted && run.active`) gezeichnet.
- HUD-Rahmen grafisch aufgewertet: Global Frame, zusätzliche Rim-Tracks, Notches, stärkere Bevels.
- alte generated HUD-Anker für das prozedurale HUD deaktiviert.
- Drone-Level- und Combo-Level-Panels vergrößert und Value-Text hochskaliert.
- Weapon-Timer/Downgrade-Timer räumlich vom Weapon-Level getrennt.
- Pause-Settings-Scrollbar repariert: Wheel/Drag-Routing funktioniert jetzt auch in pausiertem Gameplay.
- Slider-Dragging blockiert Scroll-Drag, damit Slider und Scrollbar sich nicht gegenseitig stören.

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/boot/loader.js`
- `js/input/pointer-input.js`
- `tools/phase73-procedural-hud-scrollbar-smoke.js`
- `tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.72_hud-cache-pause-settings-audiofix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Cache, Pause Settings, Settings Overflow, Music Volume Fix

## Basis
Dieser Stand ist bewusst aus **1.3.71** weiterentwickelt. Die vorherige separate Symbiont-HUD-Integration wurde nicht als Basis verwendet.

## HUD
- neues Loader-Modul `js/render/hud-cache.js` etabliert
- prozedurales Ingame-HUD wird als statischer Cache-Canvas vorgezeichnet
- Gameplay zeichnet den HUD-Unterbau nur noch via Cache-`drawImage`
- dynamische Werte, Balken und LEDs bleiben live
- einzelne Panels grafisch deutlich aufgewertet:
  - mehr Glas-/Bevel-Schichten
  - LED-Nodes
  - Corner-Brackets
  - Mikro-Ticks
  - dezente diagonale Panel-Weave-Struktur
  - feinere Telemetrie-Schienen

## Pause-Menü
- Pause-Menü enthält jetzt Zugriff auf Settings / Audio
- Settings können im pausierten Gameplay geöffnet und geschlossen werden
- Slider funktionieren im Pause-Settings-Overlay weiter

## Settings-Menü
- Überläufe im Audio-/Video- und Controls-Menü beseitigt
- Settings-Inhalte nutzen jetzt einen gescrollten Clip-Bereich
- Buttons und Slider werden innerhalb des Panels positioniert
- Panelhöhe wird nicht mehr über den verfügbaren Viewport hinaus erzwungen

## Audio
- Ursache gefunden: BGM läuft über HTMLAudio und nicht durch den WebAudio-`masterGain`
- dadurch wurde der Master-/Musik-Mix im Gameplay nicht konsistent auf laufende Musik angewandt
- Fix: effektive BGM-Lautstärke = `master * music`, angewandt auf alle BGM-Elemente und Fallback-Drone

## Betroffene Dateien
- `js/render/hud-cache.js`
- `js/render/render-hud.js`
- `js/boot/loader.js`
- `js/render/render-overlays.js`
- `js/gfx/screen-settings-gfx.js`
- `js/input/input-settings-router.js`
- `js/input/pointer-input.js`
- `js/input/input-pointer-router.js`
- `js/input/input.js`
- `js/audio/audio-mix.js`
- `js/audio/music.js`

---

## Import: `BCBSDCR1.3.71_hud-layout-overlap-fix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Layout Overlap Fix

## Ursache
Das neue prozedurale HUD hat noch die sehr kleinen alten Text-/Anchor-Rechtecke des Slice-Overlays als Panel-Basis wiederverwendet. Dadurch waren mehrere Boxen zu klein, Textwerte zu groß und einige Elemente haben sich visuell selbst überlagert.

## Fixes
- neue eigene Procedural-HUD-Panelgrößen für Desktop
- neue eigene Procedural-HUD-Panelgrößen für Mobile
- Revision-Panel korrekt positioniert
- Top-Band-Höhe vergrößert
- Text-Rendering mit automatischer Font-Anpassung an verfügbare Breite
- Clipping in Panels gegen Überschreiben über den Box-Rand
- numerische Werte, Labels und Sondertexte besser skaliert

## Betroffene Datei
- `js/render/render-hud.js`

---

## Import: `BCBSDCR1.3.70_procedural-hud-desktop-mobile_patch_notes.md`

# BCBSDCR 1.3.84 – Procedural Ingame HUD (Desktop + Mobile)

## Änderungen
- altes statisches HUD-Overlay entfernt
- neues vollständig prozedurales Ingame-HUD für Desktop und Mobile
- hochwertige Sci-Fi/Arcade-Glastafeln direkt im Renderer gezeichnet
- thematische Icons für Buds, Kills, Level, Time, Lives, Shield, Weapon, Special, Drone und Combo
- Werte an passende HUD-Positionen gesetzt
- Weapon/Downgrade-Timer in neues Panel integriert
- Drone-LED-Cluster als eigenes HUD-Modul gerendert
- Event-Labels stilistisch an neues HUD angeglichen

## Ziel
- kein altes großes HUD-Overlay mehr
- klarere Lesbarkeit
- passender, aufwändigerer Ingame-Look
- mobile und desktop tauglich

---

## Import: `BCBSDCR1.3.69_bug-sweep-intro-vacmag-mobile-menu_patch_notes.md`

# BCBSDCR 1.3.84 – Bug Sweep: Intro Video, VAC-MAG Echo, Mobile Size, Mobile Menu FX

## Ursachen

- Intro Start sprang direkt ins Menü, weil der Intro-Button-Pfad synchron `Scenes.TITLE` gesetzt hat und das Introvideo nicht mehr aufgerufen wurde.
- VAC-MAG Echo/Glitch kam von zwei parallelen Effektquellen: Canvas-Whirlpool plus periodisch gespawnte `vacMagSuction` Pixi/GPU-Transienten.
- Der mobile VAC-MAG-Whirlpool nutzte dieselbe visuelle Radiusgröße wie Desktop.
- Mobile Menüs starteten mit Auto-/Medium-FX und zeichneten zusätzliche Idle-/Fall-FX, bevor der Nutzer Qualität reduzieren konnte.

## Fixes

- Start Game spielt wieder das Introvideo und wechselt erst danach ins Titelmenü.
- Der initiale Click, der das Video startet, wird nicht mehr sofort als Skip auf dem Video-Overlay gezählt.
- VAC-MAG nutzt während aktivem Buff nur noch den Canvas-Whirlpool als einzige sichtbare Quelle.
- Periodische `vacMagSuction` Shader/Pixi-Transienten werden nicht mehr gespawned und vorhandene Reste werden bereinigt.
- Mobile VAC-MAG Visual Radius auf `vacMagMobileVisualRadius` verkleinert.
- Mobile VAC-MAG Pull-Radius reduziert.
- Mobile Menüs starten mit Low-FX, Menü-Idle-FX aus und ohne Button-Fall-FX.

## Betroffene Dateien

- `js/input/input.js`
- `js/input/input-pointer-router.js`
- `js/systems/vfx-subsystem.js`
- `js/gfx/fx-gfx.js`
- `js/config/config-gameplay.js`
- `js/game/game-settings.js`
- `js/render/render-menu-screens.js`
- `js/render/render-pipeline.js`
- `js/render/render-fx.js`

---

## Import: `BCBSDCR1.3.68_phase-splash-palettes_patch_notes.md`

# BCBSDCR 1.3.84 – Phase Splash Palettes

## Änderungen

### Rare Phase Splash Texte
- seltene Arcade-Phasen bekommen eigene, große Splash-Texte im Stil der bestehenden Upgrade-Banner
- neue/überarbeitete Phasen: `BUD RAIN`, `HEAVY DROP`, `INVISIBLE DROPS`, `GLITCH DROPS`, `GOLDEN RUSH`, `BUD TORNADO`, `WIND SHIFT`
- Phase-Palette: Grün / Gelb / Orange / Weiß / Schwarz, damit sie klar von normalen Drop- und Enemy-Hinweisen getrennt ist

### Drop Modifier Splash Texte
- Drop-Hinweise farblich differenziert: Schwarz / Weiß / Grün / Rot / Orange
- neue Modifier-Hinweise: `HEAVY DROP`, `GLITCH DROP`
- Häufigkeit der Modifier-Splashes reduziert

### Enemy Splash Texte
- Enemy-Splash-Texte auf Schwarz / Weiß / Rot / Orange umgestellt
- `enemyMini`, `enemyFast`, `enemyMega` unterscheiden sich jetzt klar von normalen Drop-Splashes

### Arcade Events
- `blackout` wird visuell als `INVISIBLE DROPS` angezeigt
- `heavyRain` wird visuell als `BUD RAIN` angezeigt
- neue seltene Events `heavyDrops` und `glitchDrops` ergänzt

---

## Import: `BCBSDCR1.3.67_vacmag-echo-fan-bezier-desktop-glitch_patch_notes.md`

# BCBSDCR 1.3.84 – VAC-MAG Echo Removal / Fan Gust Bezier Trails / Desktop Chroma Fix

## Änderungen

### VAC-MAG
- den sichtbaren Echo-/Afterimage-Look des Whirlpool-Buffs entfernt
- Wasserstrudel-PNG wird jetzt nur noch einmal sauber gerendert
- Bewegung bleibt über Flow-Field-Foam-Samples erhalten

### Fan Gusts
- bisherigen generischen Wind-/Field-/Shader-Look entfernt
- Fan-Gust-Visualisierung komplett auf geschwungene **Bezier Aura Trails** umgestellt
- Aura-Trails orientieren sich an dekorativen Windswirl-Linien aus der Referenz
- Ventilator-Core bleibt erhalten, das Kegel-Overlay wurde entschlackt

### Desktop Glitch / 2nd Run
- Chromatic-Glitch-Postprozess drawt nicht mehr das Hauptcanvas auf sich selbst
- stattdessen Snapshot-Buffer für sicheren Chroma-Shift
- reduziert Feedback-/Smear-/Glitch-Artefakte nach Restart im Desktop-Mausbetrieb

## Betroffene Dateien
- `js/gfx/fx-gfx.js`
- `js/systems/fx-system.js`
- `js/render/render-gameplay.js`
- `js/config/config-build.js`
- `index.html`
- `README.md`

---

## Import: `BCBSDCR1.3.66_vacmag-flowfield-whirlpool_patch_notes.md`

# BCBSDCR 1.3.84 — VAC-MAG Flow-Field Whirlpool

## Implementiert

- Alter VAC-MAG Visual-Look entfernt.
- Neues Strudel-PNG als Runtime-Asset eingebunden: `assets/vfx/vacmag-whirlpool.png`.
- VAC-MAG Gameplay-Bewegung auf Flow-Field umgestellt:
  - radialer Sog zum Pod,
  - tangentialer Wirbel,
  - Geschwindigkeit steigt zur Mitte mit `v ∝ 1/r`,
  - Softening gegen Instabilität im Zentrum,
  - Frame-Step-Cap gegen Teleport-/Lag-Sprünge.
- Canvas-VFX zeichnet jetzt den Wasserstrudel samt Foam-/Flow-Samples.
- GPU-Shader `vacMagSuction` wurde auf Wasserstrudel/Flow-Field umgebaut.
- Pixi-VFX-Layer nutzt das neue Strudel-PNG für `vacMagSuction`.
- Shield-Bubble-Aura verstärkt in Canvas, GPU-Shader und VFX-Events.

## Validierung

- `node --check` für alle `js/`- und `tools/`-Dateien.
- `node tools/version-consistency-smoke.js`
- `node tools/gpu-shader-layer-smoke.js`
- `node tools/phase65-pod-vacmag-smoke.js`
- `node tools/phase66-vacmag-flowfield-smoke.js`
- `node tools/release-smoke.js`

---

## Import: `BCBSDCR1.3.64_arcade-parallax-map_patch_notes.md`

# BCBSDCR1.3.65 Arcade Parallax Map

- Arcade-Parallax-Rotation auf 12 feste Slots umgestellt.
- Mobile Overrides fuer Slot 4, 10 und 11 ergaenzt.
- Rotation nutzt jetzt Slot-State statt Dateinummern, damit `arcadeparallax*` und `parallax*` gemischt werden koennen.
- Parallax-Levelintro bleibt an den Parallax-Swap gekoppelt.
- Projektversion: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.63_pod-shield-vacmag-polish_patch_notes.md`

# BCBSDCR1.3.65 Pod / Shield / VAC-MAG Polish

- Pod im Gameplay weiter nach unten gesetzt.
- Shield-Bubble-Außenkonturlinie vollständig entfernt.
- Shield-Bubble durch stärkeren weichen Rand-Aura-Glow ersetzt.
- VAC-MAG-Sogshader verstärkt: größere Aura, sichtbarerer Strudel, außen transparenter, zum Pod hin dichter.
- Projektweite Versionierung auf `1.3.65 / BCBSDC2-1.3.65` aktualisiert.

---

## Import: `BCBSDCR1.3.62_shield-vacmag-vfx-polish_patch_notes.md`

# BCBSDCR1.3.65 Shield / VAC-MAG VFX Polish

- Pod Shield Bubble: harte Outline-/Konturlinien entfernt.
- Shield-Rand-Aura/Rim verstärkt, weiche Bubble-Füllung bleibt erhalten.
- GPU-Shield-Shader auf outline-freie Aura-Variante umgestellt.
- VAC-MAG erhält dedizierten `vacMagSuction` GPU-Shader.
- VAC-MAG-Strudel wird zum Rand hin transparenter und verdichtet sich sichtbar zum Pod.
- Canvas-VAC-MAG-Fallback entschärft: weniger Linien, weichere Transparenz, weniger harte Spiralen.
- Projektversion: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.61_player-vfx-arcade-balance_patch_notes.md`

# BCBSDCR 1.3.65 – Player Button / VFX / Arcade Balance

- Player:* TopButton visibility centralised: only normal title/menu surfaces show it; Hall of Flame, Inferno Hub, Settings and content screens suppress it and its hitbox.
- Dynamic Danger Overlay disabled.
- Shield Bubble visuals adjusted: hard outlines removed; stronger soft edge aura/rim retained.
- VAC-MAG vortex improved with alpha-tapered spiral lines from outer edge toward pod and stronger pod-core aura swirl.
- Fan Gusts tuned: stronger visible wind trail shader emissions, larger cone/radius, stronger oscillating bud blow-away impulse.
- Arcade event cadence balanced to slower 2.25–3 minute intervals with later first gate.
- Arcade level progression/difficulty smoothed.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.60_parallax-levelintro-flow_patch_notes.md`

# BCBSDCR 1.3.65 – Parallax-Levelintro Flow

- Video-Levelintro wird jetzt exakt an den Arcade-Parallaxenwechsel gekoppelt.
- Alte starre Level-Intro-Regel alle 5 Level entfernt.
- Parallaxenwechsel wird bei Level-Up zunächst berechnet und dann durch das Levelintro angewendet.
- `playNextRunIntro()` akzeptiert jetzt einen `parallaxSrcOverride`, damit Video und tatsächlicher Parallaxenwechsel synchron bleiben.
- Doppelte Levelintro-Trigger werden über `levelParallaxIntroLastKey` geblockt.

---

## Import: `BCBSDCR1.3.59_benchmark-layout-wind-polish_patch_notes.md`

# BCBSDCR1.3.65 Benchmark/Layout/Wind Polish

- Replaced the quick graphics benchmark with a multi-phase benchmark: warmup, baseline, Pixi VFX stress and GPU shader stress.
- Added detailed benchmark stats and a stronger recommendation path without auto-changing user settings.
- Added a central dialog guard for clipping/ellipsizing dialog/button text.
- Hardened Player profile button placement: desktop is always centered above the first visible menu row; mobile remains fixed top-right icon.
- Improved Fan Gust visualization with wider Pixi fields and a dedicated GPU wind-trail shader.
- Added Fan Gust blow-away behavior for drops pushed out of the playfield.
- Slowed arcade modifier events to random 2-3 minute intervals instead of rapid mode hopping.
- Reduced level 10 weapon to three projectiles and raised per-shot impact/VFX.
- Removed combo blinking/splash spam and replaced it with subtle pod alpha glow.
- Reintroduced level intro videos on periodic arcade level milestones.
- Active version: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.58_mobile-loading-progress-fix_patch_notes.md`

# BCBSDCR 1.3.65 — Mobile Loading Progress Fix

- Fixed the perceived 87% mobile loading stall by making splash/banner atlas prewarming asynchronous and chunked.
- Mobile now prewarms only the critical splash cache before the intro start gate and warms the remaining cache in deferred chunks.
- Loading screen now shows the active loading label and animated dots so long steps no longer look frozen.
- Split sprite atlas and splash cache into separate loading tasks for more granular progress.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.57_graphics-quality-benchmark_patch_notes.md`

# BCBSDCR 1.3.65 — Graphics Quality Benchmark

- Added five selectable graphics quality modes: AUTO, LOW, MEDIUM, HIGH, ULTRA.
- Added separate mobile and desktop render profiles with explicit Pixi/GPU shader budgets.
- Added in-game graphics benchmark API and AUDIO / VIDEO menu benchmark button.
- Benchmark reports average FPS, low frame FPS, active render profile, Pixi status and GPU shader status.
- Settings now persist the selected graphics quality through the central quality profile.
- GPU shader use is profile-controlled and disabled automatically in low-end/mobile-safe profiles.
- Versioning updated project-wide to 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.56_flamethrower-column-player-layout_patch_notes.md`

# BCBSDCR1.3.65 Flamethrower Column / Player Layout

- Flamethrower visual output is aggregated into one continuous GPU shader flame column per frame.
- Per-projectile flamethrower flame stamps, small flame trails and nozzle particles are disabled for this weapon type.
- Canvas fallback draws one column if GPU shaders are unavailable.
- Player profile button layout is centralized: desktop centered above the first menu row, mobile fixed top-right icon.
- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.

---

## Import: `BCBSDCR1.3.55_start-regression-rootfix_patch_notes.md`

# BCBSDCR1.3.65 - Start Regression Root Fix

- Regression range confirmed: 1.3.50 good, 1.3.51 introduced the risky audio-unlock path.
- Intro Start Game now switches to TITLE synchronously before audio/fullscreen/video side effects.
- AudioContext resume is timeout-guarded and cannot trap the start path.
- Audio unlock listeners no longer run in capture phase.
- ZIP packaging guard: project files are stored at archive root, not inside a work folder.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

---

## Import: `BCBSDCR1.3.53_intro-start-desktop-fix_patch_notes.md`

# BCBSDCR1.3.65 - Intro Start Desktop Fix

- Deaktiviert den proaktiven Intro-Fullscreen-Gate auf pointerdown.
- Ursache: Desktop-Browser konnten dadurch den ersten Start-Click in Fullscreen-Transition verlieren, bevor pointerup den Canvas-Start-Handler erreichte.
- Start Game fordert Fullscreen weiterhin im echten Start-Handler an.
- Intro-Video bekommt einen kurzen Watchdog/Fallback, damit ein blockiertes/stalled Video den Wechsel ins Titelmenü nicht verhindert.
- Projektweite Versionierung auf 1.3.65 / BCBSDC2-1.3.65 aktualisiert.
- Neuer Smoke: tools/intro-start-desktop-smoke.js

---

## Import: `BCBSDCR1.3.51_mobile-audio-pod-vfx-cleanup_patch_notes.md`

# BCBSDCR1.3.65 Mobile Audio / Pod VFX Cleanup

- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.
- Suppressed the noisy pod-centered combo aura and shader shield bubble VFX.
- Kept world/impact/wind/reality GPU and Pixi VFX intact; only the extra pod halo spam is disabled.
- Hardened mobile audio unlock for iOS/Android with pointerup/touchend/click capture listeners.
- Added silent WebAudio priming for Safari-style audio unlock behavior.
- Added decoded WebAudio SFX path and pending SFX queue for mobile devices.
- Added `tools/mobile-audio-pod-vfx-smoke.js`.

---

## Import: `BCBSDCR1.3.48_version-consistency-fix_patch_notes.md`

# BCBSDCR1.3.65 Version Consistency Fix

- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.
- Static `index.html` and `index.debug.html` now version the loader, manifest and favicon with the active client version.
- `.htaccess` prefers `index.php` for directory requests so the dynamic cache-bust helper is used by default.
- `js/boot/preload.js` no longer exposes a stale hardcoded preload version; it now derives from the active runtime version.
- Runtime submit metadata now prefers `CONFIG.CLIENT_VERSION` instead of bare `CONFIG.VERSION`.
- Added `tools/version-consistency-smoke.js` to prevent stale active version strings from slipping back into runtime files.

---

## Import: `BCBSDCR1.3.47_local-pixi-no-cdn_patch_notes.md`

# BCBSDCR1.3.65 Local PixiJS / No CDN Loads

- PixiJS is now bundled locally at `vendor/pixi/pixi.min.js`.
- Loader no longer uses jsDelivr/CDNJS fallbacks.
- `config-renderer.js` points to the local Pixi bundle only.
- `maintenance.html` no longer loads Tailwind, Google Fonts, or Lucide from external CDNs.
- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.

---

## Import: `BCBSDCR1.3.46_pixi-vfx-assets-pack_patch_notes.md`

# BCBSDCR1.3.47 Pixi VFX Asset Pack

- Aktive Projektversion auf `1.3.47 / BCBSDC2-1.3.47` aktualisiert.
- PixiJS bleibt primär `8.18.1` via `pixi.min.js`, Fallback `8.13.2`.
- Neues lokales Pixi-VFX-Asset-Pack unter `assets/vfx/` ergänzt.
- Asset-Pipeline registriert die VFX-Assets mit Gruppe `pixi-vfx`.
- Pixi-VFX-Layer lädt die Assets über `PIXI.Assets.load()` und nutzt sie als Texture-Overlays für Fire, Smoke, Shockwaves, Aura, Shield, Bubble, Portal, Wind, Electric und Impacts.
- Graphics-Fallback bleibt aktiv, falls Texturen oder Pixi nicht verfügbar sind.

---

## Import: `BCBSDCR1.3.45_pixi-shield-aura-versioning_patch_notes.md`

# BCBSDCR1.3.47 Pixi Shield Aura + Versioning

- Projektweite aktive Version auf `1.3.47 / BCBSDC2-1.3.47` aktualisiert.
- Mobile-Pod weiter bis direkt an den unteren Playfield-Rand gesetzt.
- Desktop-Pod minimal tiefer gesetzt.
- Shield-Bubble-Aura als neues zentrales VFX-Preset `shield.bubbleAura` ergänzt.
- Shield-Pickup, Shield-Hit und aktiver Shield-State triggern die Aura.
- Aura wird im Pixi-VFX-Layer als weiche elliptische Bubble mit Rim, Highlights und Puls gerendert; Canvas2D bleibt nur Fallback.

---

## Import: `BCBSDCR1.3.42_pixi-vfx-migration_patch_notes.md`

# BCBSDCR 1.3.42 - PixiJS VFX Migration

- Projectile-Trails werden jetzt zentral ueber `BCBSDCVFX.emitProjectileTrail()` erzeugt.
- Flamethrower-/Fire-VFX, Smoke-Puffs, Aura-/Magic-Fields, Wind-Gusts, Brake-Trails und Impacts haben eigene VFX-Presets.
- PixiJS-Layer rendert eigene Shape-Typen statt nur einfache Ringe/Rechtecke.
- MobileLow bleibt bewusst Canvas2D-Fallback; MobileHigh/Desktop nutzen Pixi-VFX.
- Legacy-Canvas-VFX bleiben als Fallback aktiv, wenn PixiJS nicht verfuegbar ist.
- Build-Version auf 1.3.42 gesetzt.

---

## Import: `BCBSDCR1.3.41_pixijs-vfx-layer_patch_notes.md`

# BCBSDCR 1.3.42 - PixiJS VFX Layer

- PixiJS optional ueber Loader eingefuehrt.
- Neuer Overlay-Renderer `js/render/pixi-vfx-layer.js`.
- Canvas2D bleibt Gameplay-Renderer; PixiJS rendert zuerst nur VFX-Overlay.
- Graceful Fallback: ohne Pixi/CDN bleibt Canvas2D-VFX aktiv.
- Renderprofile steuern `vfxRenderer` und `pixiVfx`.
- Build-Version auf `1.3.42` / `BCBSDC2-1.3.42` gesetzt.

---

## Import: `BCBSDCR1.3.39_game-canvas-architecture_patch_notes.md`

# BCBSDCR 1.3.39 - Game-/Canvas-Architektur

## Architektur
- `index.html` ist jetzt ein reiner Loader-Einstieg und enthaelt nur noch den Loader-Script-Tag.
- `index.php` ist ebenfalls auf Loader-Boot umgestellt, behaelt aber dynamischen CacheBust fuer den Loader.
- `index.debug.html` nutzt denselben Loader und laedt Debug-Module nur im Debug-Modus.
- `.htaccess` laesst `index.html` als echtes `text/html` ausliefern und redirectet nicht mehr auf PHP.

## Neuer Game-Core
- Neuer zentraler Loop-Controller: `js/core/game-loop-core.js`.
- Bestehende Runtime delegiert RAF/Frame-Steuerung an den neuen Game-Loop-Core.
- Frame-ID, FPS und Renderprofil werden pro Frame zentral aktualisiert.

## Renderer-Trennung
- Neuer Canvas2D-Backend-Adapter: `js/render/canvas2d-renderer-adapter.js`.
- `Renderer` kennt jetzt `backendType`, `nextBackend` und `getBackendInfo()`.
- Render-Pipeline hat Backend-Hooks fuer `beginFrame`/`endFrame`.
- Spaetere WebGL-/Godot-Portierung kann an derselben Schnittstelle ansetzen.

## VFX-Subsystem
- Neues eigenstaendiges Subsystem: `js/systems/vfx-subsystem.js`.
- VFX-Budgets pro Frame, Pool-Vorstufe und Canvas2D-Overlay-Ausgabe angelegt.
- Bestehender FX-Update-Flow ruft das neue VFX-System mit auf.

## Renderprofile
- Neues Modul `js/render/render-profiles.js`.
- Profile: `mobileLow`, `mobileHigh`, `desktopHigh`, `desktopUltra`.
- Profile definieren Partikel-, Smoke-, Trail-, Impact-, Splash- und Fullscreen-FX-Budgets.

## Canvas-Menues
- Neuer Canvas-Menue-Bridge-Layer: `js/ui/canvas-menu-system.js`.
- Markiert Menues als Canvas-UI und deaktiviert DOM-Menue-Abhaengigkeit fuer den naechsten Umbaupfad.
- Bestehende Canvas-Menues bleiben kompatibel.

## Asset-Pipeline
- Neues Asset-Registry-/Pipeline-Modul: `js/data/asset-pipeline.js`.
- Sammelt Assets aus `CONFIG`, `Content` und `BCBSDC_BG`.
- Bietet Manifest-Export als Vorbereitung fuer Texture-Atlas/WebGL/Godot.

## Validierung
- `node --check` fuer neue und geaenderte JS-Dateien.
- `php -l index.php` und `php -l server/version.php`.
- Smokes aktualisiert fuer Loader-only-Index.

---

## Import: `BCBSDCR1.3.38_visible-vfx-splash-mobile-pod_patch_notes.md`

# BCBSDCR 1.3.38 - Visible VFX, Splash Color Variants, Mobile Pod Lower

## Changes
- Mobile pod moved further down by reducing the mobile bottom offset to 12px / 1.2% with an 8px minimum clamp.
- Rare event splash banners are now larger and last slightly longer.
- Splash banners now use type-specific palettes and background variants for harvest, tech, drones, danger, high-impact, fan gusts, drop/enemy mini, invisible, fast, deflect, clean and mega events.
- Impact VFX are now forced visible for merged and fresh impacts.
- Added a visible gameplay shader wash during active combat/impacts/fan gusts.
- Added projectile aura/magic-field shader rings for plasma, tesla, graviton, singularity, implosion, reality, fire and flamethrower projectiles.
- Added stronger kind-specific impact bundles: particles, shockwaves, smoke/fire/energy/vortex treatment.
- Increased per-frame hit-shader/shockwave budget from 3 to 6 to avoid invisible VFX under normal combat density.

## Validation
- node --check js/systems/fx-system.js
- node --check js/gfx/fx-gfx.js
- node --check js/config/config-mobile.js
- node --check js/systems/systems.js
- node --check js/config/config-build.js
- node tools/runtime-js-error-smoke.js
- node tools/phase5-audio-gfx-game-smoke.js
- node tools/gameplay-flow-hitch-smoke.js
- node tools/phase4-ui-input-renderer-smoke.js
- node tools/phase10-mobile-input-sql-runtime-smoke.js

---

## Import: `BCBSDCR1.3.37_mobile-pod-lower-fix_patch_notes.md`

# BCBSDCR 1.3.37 - Mobile Pod Lower Fix

## Fixes
- Mobile pod baseline moved lower again.
- Mobile bottom offset reduced from 92px / 7.5% to 36px / 3.2%.
- Runtime minimum mobile bottom offset reduced from 58px to 30px.
- Desktop pod and HUD behavior from 1.3.36 left unchanged.

## Validation
- node --check on changed JS files
- runtime-js-error-smoke
- phase4-ui-input-renderer-smoke
- phase10-mobile-input-sql-runtime-smoke
- gameplay-flow-hitch-smoke
- phase5-audio-gfx-game-smoke

---

## Import: `BCBSDCR1.3.36_desktop-hud-vfx-gust-drone_patch_notes.md`

# BCBSDCR 1.3.36 - Desktop HUD, Flame Range, Gust/Drone/VFX Pass

## Gameplay/Layout
- Desktop-Pod sitzt naeher am unteren Playfield-Rand.
- Desktop nutzt im Gameplay-HUD nun ebenfalls das schlanke `hudTopOnly` Overlay statt Full-Frame/Side/Bottom-HUD.

## Weapons/VFX
- Flamethrower-Reichweite auf etwa Pod-Breite getrimmt: laengere, aber weiterhin FPS-budgetierte Flame-Projektile.
- Procedural Flame-VFX mit zusaetzlichen Micro-Embers am Pod-Barrel erweitert.
- Pod-Bremstrails bei harten Richtungswechseln hinzugefuegt; Trails schiessen entgegen der neuen Bewegungsrichtung.

## Fan Gusts
- Fan-Gust-Visuals erweitert: mehr Windlinien, Eck-Speedlines und shader-artige transparente Gust-Fields aus den oberen Ecken.
- Fan-Gust-Physik wirkt explizit auf Drops und Enemies; Drops bekommen einen eigenen Force-Multiplikator.

## Drones
- Auto-/Random-Drohnen werden nun zufaellig aus allen noch verfuegbaren Typ-Slots gezogen.
- Die bestehenden Limits pro Typ und das Gesamtlimit bleiben hart aktiv.

## Validation
- node --check fuer geaenderte JS-Dateien.
- runtime-js-error-smoke
- phase5-audio-gfx-game-smoke
- gameplay-flow-hitch-smoke
- phase4-ui-input-renderer-smoke
- spawn-flow-smoke
- phase10-mobile-input-sql-runtime-smoke
- phase8-5-arcade-gameplay-smoke

---

## Import: `BCBSDCR1.3.34_shader-vfx-splash-budget_patch_notes.md`

# BCBSDCR 1.3.34 - Shader/VFX + Splash Budget

## VFX
- Procedural stylized fire shader fuer den Flamethrower: Canvas-generierte Flammenzungen, Hot-Core, Rauchglow und Wobble-Trail statt reiner Sprite-Stamps.
- Impact-VFX nach Projektiltyp erweitert:
  - Rocket/Cluster/Cruise: Rauch-/Blast-Impact
  - Plasma/Tesla/Graviton: elliptische Energieringe/Aura
  - Singularity/Implosion/Reality: rotierende Magic-Field-/Vortex-Ringe
  - Fire/Flamethrower: kurzer Fire-Puff mit Smoke Halo
- Bestehende Hit-Shader bleiben budgetiert/gecappt.

## Splash-Texte
- Drop-/Enemy-Event-Ausgaben um ca. 75% reduziert via Chance-Gate und groesserem Type-Cooldown.
- Neue farbige Mini-/Invisible-/Fast-/Deflected-/Mega-Splash-Typen fuer Drops und Enemies.
- Freche Spruchlisten fuer Drop-Vanish/Deflect/Clean stark reduziert.

## Version
- Build-Version auf 1.3.34 angehoben.

---

## Import: `BCBSDCR1.3.31_cachebust_htaccess_patch_notes.md`

# BCBSDCR1.3.31 - CacheBust + .htaccess

## Änderungen
- `.htaccess` ergänzt: Entry-Points (`index.php`, `index.html`, `index.debug.html`, Admin-/Maintenance-HTML) werden nicht gecacht.
- Versionierte Assets (`js`, `css`, Bilder, Audio, Manifest/JSON) werden langfristig gecacht und über `?v=BCBSDC2-1.3.30` invalidiert.
- `index.php` CacheBust von `BCBSDC2-1.3.28` auf `BCBSDC2-1.3.30` erhöht.
- `index.php` lädt Manifest, Favicon und Stylesheets ebenfalls versioniert.
- Statische HTML/PHP-Asset-Referenzen projektweit auf `?v=BCBSDC2-1.3.30` normalisiert.
- CSS `url(...)`-Assets werden versioniert.
- `config-build.js` setzt `VERSION = 1.3.30`, `CLIENT_VERSION = BCBSDC2-1.3.30` und hängt dynamischen lokalen Asset-Pfaden automatisch `?v=BCBSDC2-1.3.30` an.
- `manifest.webmanifest` nutzt versionierte Icons und startet über `index.php?source=pwa&v=BCBSDC2-1.3.30`.
- Server-Gate `api_version` auf `1.3.30` synchronisiert.

## Validierung
- Keine lokalen `src`/`href`-Asset-Referenzen ohne `?v` gefunden.
- `node --check` für geänderte JS-Dateien.
- Smokes: phase10, phase9, phase8-docs-daily-backend, phase13-admin-panel, runtime-js-error, phase5-audio-gfx-game.

---

## Import: `BCBSDCR1.3.29_profile-topbutton-impact-shaders_patch_notes.md`

# BCBSDCR1.3.29 - Profile TopButton + Impact Shader FX

## Änderungen
- Aktives Spielerprofil wird nach Auswahl als aktives Profil verwendet und im Menü oben rechts als `PLAYER: Name#Tag` angezeigt.
- Spielmodus-Start öffnet die Profilauswahl nur noch, wenn kein aktives Profil vorhanden ist.
- Profilwechsel bleibt über `PLAY > PLAYER PROFILE`, den neuen `EINSTELLUNGEN > PLAYER PROFILE` Button und den Profil-TopButton möglich.
- Neuer leichter Hit-/Impact-Shader für Treffer und Einschläge: additive Radial-Glow-Impulse plus kurze Slash-/Spark-Linien.
- Shader-FX sind budgetiert und gecappt, damit Dauerfeuer FPS-schonend bleibt.

## Validierung
- `node --check` für geänderte JS-Dateien erfolgreich.
- `node tools/runtime-js-error-smoke.js` erfolgreich.
- `node tools/phase5-audio-gfx-game-smoke.js` erfolgreich.
- `node tools/gameplay-flow-hitch-smoke.js` erfolgreich.

---

## Import: `BCBSDCR1.3.28_admin-integrated-tools_patch_notes.md`

# BCBSDCR 1.3.28 – Admin Integrated Tools

## Neu
- FODS Workbook Editor aus `tools/fods_editor.html` fest ins Adminpanel übernommen.
- Sprite Sheet Editor aus der hochgeladenen `sprite-editor.zip` als festes Admin-Tool eingebettet.
- Neue Admin-Tabs:
  - `FODS Editor`
  - `Sprite Sheet Tool`
- Tools liegen deployfähig unter:
  - `admin_tools/fods-editor.html`
  - `admin_tools/sprite-editor/index.html`
- Sprite-Editor-Assetpfade von absolut `/arcade/spriteeditor/...` auf relative `assets/...` umgestellt.
- Admin-Dashboard-Schnellzugriff um FODS- und Sprite-Sheet-Tool erweitert.

## Rechte
- Beide Tool-Tabs sind Admin-only, da sie Projekt-/Asset-Editoren sind.
- Moderator bleibt auf Moderation/Social/Read-only-Bereiche beschränkt.

## Versionierung
- Projektweit auf `1.3.28 / BCBSDC2-1.3.30` synchronisiert.

---

## Import: `BCBSDCR1.3.27_mobile-gameplay-hotfix_patch_notes.md`

# BCBSDCR 1.3.28 — Mobile Gameplay / HUD / Intro / Fullscreen Hotfix

## Version
- Projektweit erhöht auf `1.3.28 / BCBSDC2-1.3.30`.
- CacheBust / Server-Gate / Admin UI / Smoke-Tests abgeglichen.

## Mobile Dialoge / InfernoHub
- Hub-/InfernoHub-Scrollshell auf kleinen Displays kompakter gemacht.
- Header-/Footer-Reservierung reduziert, damit Dialoginhalte nicht mehr aus dem sichtbaren Bereich laufen.
- vorhandene Scrollbar-Logik bleibt aktiv.

## Mobile HUD
- neues Asset-Key-Mapping für `top_hud_only.png`:
  - `assets/img/hud/top_hud_only.png`
  - Fallback: `assets/img/hud/hud_top_only.png`
- Mobile HUD nutzt die Top-Leiste als komplette mobile HUD-Basis.
- HUD-Textanker auf native 1536er Top-HUD-Koordinaten umgestellt.
- HUD-Textgröße auf Mobile leicht erhöht.
- Arcade-Event-HUD-Anzeige nach oben korrigiert.
- Gameplay-PlayRect reserviert oben jetzt HUD-Höhe nach Top-HUD-Seitenverhältnis statt pauschal zu viel vertikalen Abstand.

## Arcade Mobile Balance
- Mobile Spawn-Druck reduziert:
  - weniger gleichzeitige Drops
  - kleinere Wellen
  - längere Wellenpause
  - langsameres Intra-Wave-Feuern
- Heavy-Rain bleibt stärker, ist auf Mobile aber gedeckelt.

## Pod / Hitbox
- Mobile Pod-Visual auf ca. 60% der bisherigen Mobile-Größe reduziert.
- Mobile Pod-Hitbox separat genauer skaliert.
- Drop-Catch-Hitbox und Enemy-Pod-Kollisionen für Mobile enger an die neue Pod-Größe angepasst.

## Level-Intro-Videos
- Level-Intro-Videos sind per Tap/Klick/Keyboard überspringbar.
- Level-Intro-Videos werden nicht mehr absichtlich stumm konfiguriert.
- Video-Audio wird aus der User-Gesture heraus vorbereitet. Hinweis: iPhone Safari kann ungemutete Video-Autoplay-Wiedergabe weiterhin blockieren, wenn der Browser die Geste nicht mehr als aktiv betrachtet.

## Doubletap Pause
- Mobile Doubletap während aktivem Gameplay öffnet jetzt das Pause-Menü.
- Standardfenster: `320ms`, konfigurierbar über `CONFIG.MOBILE.controls.doubleTapPauseMs`.

## Orientation Lock während Run
- Mobile Gameplay merkt sich die Orientierung beim Run-Start.
- Während aktivem Run wird Renderer-Resize auf diese Orientierung eingefroren.
- Dadurch springt ein aktiver Run nicht mehr zwischen Portrait/Landscape-Layouts hin und her.
- Nach Run-Ende/Reset wird der Lock freigegeben.

## Fullscreen / iPhone PWA
- PWA-Metadaten ergänzt:
  - `apple-mobile-web-app-capable`
  - `mobile-web-app-capable`
  - `theme-color`
  - Manifest `manifest.webmanifest`
- CSS-App-Shell für 100dvh/fixed fullscreenartige Darstellung ergänzt.
- iOS-Hinweis: echtes browserfreies Fullscreen gibt es zuverlässig nur als installierte PWA über „Zum Home-Bildschirm“. Im Safari-Tab kann Apple die Browserleiste weiterhin erzwingen.

## Validierung
- PHP-Lint sauber.
- `release-smoke` bestanden.
- `runtime-js-error-smoke` bestanden.
- `phase10-mobile-input-sql-runtime-smoke` bestanden.
- `phase13-admin-panel-smoke` bestanden.
- `spawn-flow-smoke` bestanden.

---

## Import: `BCBSDCR1.3.26_moderator-login-full_patch_notes.md`

# BCBSDCR 1.3.28 — Vollwertiger Moderator-Login

## Kernfix
- Moderator-Accounts sind jetzt echte Panel-Logins, nicht nur serverseitige Configwerte.
- `admin.html` besitzt jetzt eine Rollenauswahl: `Admin` oder `Moderator`.
- Moderator-Passwort und Moderator-Token werden über eigene Header übertragen:
  - `X-Moderator-Password`
  - `X-Moderator-Token`
  - zusätzlich `X-Admin-Role: moderator`
- Fallbacks für Synology/CGI ergänzt:
  - `?moderatorPassword=...`
  - `?moderatorToken=...`
  - `?adminRole=moderator`

## API
- Neuer Endpoint: `GET /api/admin/session`
- Liefert:
  - aktuelle Rolle
  - Berechtigungen
  - API-Version
- Admin- und Moderator-Authentifizierung laufen weiterhin über `server/admin_auth.php`.

## Rollenrechte
Moderator darf:
- Dashboard ansehen
- Spielerlisten prüfen
- Logs ansehen
- Assets ansehen
- Social/Support/Systemnachrichten senden
- Moderation-Tab nutzen

Moderator darf nicht:
- Game-Editor speichern
- Config ändern
- Items ändern
- Badges ändern
- Backups erstellen oder wiederherstellen
- Accounts/Player löschen

## Adminpanel
- Admin-only Tabs werden für Moderator ausgeblendet.
- Speichern-/Backup-Buttons werden für Moderator deaktiviert.
- Seitenleiste zeigt die aktive Rolle an.
- API-Test prüft jetzt `/api/admin/session` statt indirekt Dashboarddaten.

## Version
- Projektweit auf `1.3.28 / BCBSDC2-1.3.30` erhöht.

## Validierung
- PHP-Lint sauber
- Admin Inline-JS Syntax OK
- `phase13-admin-panel-smoke` bestanden
- `release-smoke` bestanden

---

## Import: `BCBSDCR1.3.24_admin-thumb-badge-fix_patch_notes.md`

# BCBSDCR 1.3.24 Admin Thumb + Badge Asset Fix

## Fixes

- Badge thumbnails im Adminpanel werden jetzt korrekt aus `assets/img/badges/` geladen.
- SQL-Felder mit Snake Case (`badge_key`, `badge_name`, `icon_path`) werden im Adminpanel korrekt gelesen.
- `../assets/...` aus Badge-Seed-Daten wird sauber zu `assets/...` normalisiert.
- Sprite-/Item-/Enemy-Keys wie `itemBud`, `itemPrimeBud`, `itemGoldenBud`, `enemySpider`, `enemyGrief`, `enemyThrips` werden nicht mehr als direkte Bild-URLs verwendet, sondern über die Asset-Key-Map auf echte Dateien aufgelöst.
- Emoji-Icons wie `🌿`, `🍃`, `🟡`, `〰`, `🕷` werden im Visual-Config-Editor nicht mehr fälschlich als Asset-URLs interpretiert.
- Bild-Fehlerhandler im Adminpanel sind jetzt DOM-sicher und werfen keine `Cannot set properties of null`-Fehler mehr.
- Asset-Browser-Thumbnails nutzen denselben sicheren Fallback-Handler.

## Version

- App/API: `1.3.24`
- Client/cache gate: `BCBSDC2-1.3.24`

## Validierung

- Admin Inline-JS Syntax OK
- PHP-Lint für Admin Asset Helper OK
- `release-smoke` bestanden
- `runtime-js-error-smoke` bestanden
- `phase13-admin-panel-smoke` bestanden

---

## Import: `BCBSDCR1.3.23_storage-permission-sql-admin-hotfix_patch_notes.md`

# BCBSDCR 1.3.23 Storage Permission + SQL Admin Hotfix

Version: **1.3.23 / BCBSDC2-1.3.23**

## Fix

Der Admin-Login konnte mit `Keine JSON-Antwort` abbrechen, wenn PHP keine Schreibrechte auf `server/data/admin_config.json` hatte. Ursache: `bootstrap.php` initialisierte auch bei SQL-Betrieb weiterhin JSON-Admin-Dateien.

## Änderungen

- `server/storage.php` initialisiert bei `storage_driver = sql` keine JSON-Dateien für `admin_config`, `admin_items` und `admin_backups` mehr.
- Fehlende Schreibrechte erzeugen keine PHP-Warnings mehr vor der JSON-Antwort.
- File-basierte Rate-/Log-Schreibversuche blockieren SQL-Admin-Routen nicht mehr, wenn `server/data` nicht beschreibbar ist.
- `admin-config-check.php` meldet jetzt zusätzlich den Schreibstatus von `server/data` und `admin_config.json`.
- CORS erlaubt jetzt explizit den Header `X-Admin-Password`.

## Server-Hinweis

Trotz Hotfix sollte `server/data` auf dem Server beschreibbar sein, wenn File-Storage, Rate-Limits oder Security-Logs genutzt werden. Auf Synology/Web Station typischerweise den Web/PHP-Benutzer mit Schreibrechten auf `server/data` ausstatten.

---

## Import: `BCBSDCR1.3.20_guest-save-slot-fix_patch_notes.md`

# BCBSDCR 1.3.23 Guest Save Slot Fix

Version: **1.3.23 / BCBSDC2-1.3.23**

## Fix

- Behebt mehrfach angezeigte identische Guest Save Slots.
- `PlayerProfile.loadProfiles()` repariert alte LocalStorage-Duplikate automatisch.
- `PlayerProfile.saveProfiles()` dedupliziert Profile zentral.
- `PlayerProfile.updateFromServer()` ersetzt die alte lokale Guest-ID sauber durch die serverseitige Player-ID, statt beide Slots zu behalten.

## Betroffene Datei

- `js/services/profile-service.js`

## Hinweis

Nach dem ersten Laden mit 1.3.23 werden vorhandene doppelte lokale Guest-Slots automatisch aus dem Browser-LocalStorage bereinigt.

---

## Import: `BCBSDCR1.3.19_admin-game-editor_patch_notes.md`

# BCBSDCR 1.3.23 Admin Game Editor + Configurator

## Version

- App/API: `1.3.23`
- Client/cache gate: `BCBSDC2-1.3.23`

## Schwerpunkt

`admin.html` wurde vom reinen Adminpanel zum vollwertigen kompakten Game-Editor ausgebaut.

## Neu im Adminpanel

- neues Admin Game Editor Layout
- Dashboard mit Schnellzugriff auf Editorbereiche
- Game Editor Übersichtsseite
- Dropdaten-Editor mit Thumb/Fallback-Thumb, SpriteKey, Value, XP, Gewichtung, Speed, Size, Farbe, Dangerous und Notiz
- Spawndaten-Editor mit Spawnintervallen, Wavegrößen, Burst-Chance, aktiven Limits, Mobile/Desktop-Scale und Arcade-Event-Gaps
- Arcade-Event-Baukasten für:
  - Wind Shift
  - Blackout
  - Heavy Rain
  - Golden Rush
  - Bud Tornado
- Enemy-Editor mit Thumb/Fallback-Thumb, SpriteKey, Min-Level, HP-/Size-/Score-Multiplikator, Gewichtung, Speed X/Y, Gruppenwerten und Behavior
- Progression-Editor mit Levelkurve und Canvas-Vorschau
- Menü-/Gate-Editor zum Sperren/Freigeben von Buttons und Features, z. B. Campaign, Shop, Daily, Social, Debug
- Sprite-Editor mit Assetpfad, Action, Frames, FPS, Framegröße, Scale, Loop und Canvas-Play/Stop-Preview
- Raw Config Bereich für direkte JSON-Bearbeitung

## Backend / SQL

- neue Migration: `sql/014_admin_game_editor_seed.sql`
- `000_install_all.sql` lädt die neue Migration mit
- neue Default-Config-Keys in `admin_config`:
  - `featureFlags`
  - `spawnBalance`
  - `arcadeEvents`
  - `levelProgression`
  - `dropBalance`
  - `enemyBalance`
  - `sprites`
- Migration überschreibt vorhandene produktive Werte nicht.

## Validierung

- PHP-Lint für alle `server/*.php` bestanden
- Inline-JS von `admin.html` syntaktisch geprüft
- `release-smoke` bestanden
- `phase13-admin-panel-smoke` bestanden

## Update-Hinweis

Bei bestehender Installation zusätzlich ausführen:

```sql
SOURCE sql/014_admin_game_editor_seed.sql;
```

Danach `admin.html` neu laden. Falls Synology/Web Station OPcache aktiv nutzt, PHP-Profil kurz neu starten oder Cache leeren.

---

## Import: `BCBSDCR1.3.18_admin-sql-ui-fix_notes.md`

# BCBSDCR 1.3.23 Admin SQL + UI Fix

## Fixes

- Fixed admin dashboard SQL runtime failure: `Call to undefined function bc_sql_admin_dashboard()`.
- `server/api.php` now explicitly loads `server/sql_runtime/admin.php` for admin routes after admin authentication.
- This protects against stale or partially uploaded `sql_runtime.php` files on hosts with OPcache or manual FTP uploads.
- Rebuilt `admin.html` into a cleaner compact dashboard shell:
  - Login card
  - API check button
  - Config check button
  - Sidebar navigation
  - Dashboard metrics
  - Players/accounts
  - Item builder
  - Config builder
  - Badges
  - Social overview
  - Backups
  - Logs/server info

## Version

- App/API: `1.3.23`
- Client/cache gate: `BCBSDC2-1.3.23`

## Upload notes

Overwrite at minimum:

```text
admin.html
server/api.php
server/sql_runtime.php
server/sql_runtime/admin.php
server/admin_auth.php
server/admin-config-check.php
server/config.php
```

Recommended: upload the full package to avoid mixed old/new backend files.

## Validation

- PHP lint: OK
- Inline admin JS syntax: OK
- `phase13-admin-panel-smoke`: OK
- `release-smoke`: OK

---

## Import: `BCBSDCR1.3.17_admin-auth-ui-hotfix_notes.md`

# BCBSDCR 1.3.23 Admin Auth + Admin UI Hotfix

## Fokus
- Behebt den Fehlerfall, dass `admin-config-check.php` die Admin-Konfiguration erkennt, `api.php` aber weiterhin `Admin API not configured` meldet.
- Überarbeitet `admin.html` im Basisverzeichnis mit sauberem Login-Screen, API-Test, Config-Check-Link, Sidebar-Navigation und klaren Buttons.

## Geändert
- Neue gemeinsame Auth-Datei: `server/admin_auth.php`.
- `server/api.php` und `server/admin-config-check.php` nutzen denselben Admin-Auth-Codepfad.
- Unterstützte Admin-Konfigurationen:
  - `server/config.local.php`
  - `config.local.php` im Projekt-Webroot
  - `server/admin.local.php`
  - ENV: `BCBSDC_ADMIN_PASSWORD`, `BCBSDC_ADMIN_PASSWORD_HASH`, `BCBSDC_ADMIN_TOKEN`
  - optional verschachtelt: `admin.password`, `admin.password_hash`, `admin.token`
- `admin.html` neu aufgebaut:
  - Login-Maske
  - API-Prüfen-Button
  - Config-Check-Button
  - Logout
  - Reload
  - Quick-Backup
  - Sidebar-Tabs
  - verbesserte JSON-Editor-Dialoge für Spieler/Badges
  - kompakter Visual-Baukasten für Items und Config

## Erwarteter Test
1. `https://deine-domain.de/server/admin-config-check.php` muss `"configured": true` zeigen.
2. `https://deine-domain.de/server/api.php/api/admin/dashboard` ohne Passwort muss `Unauthorized admin access` zeigen.
3. `https://deine-domain.de/admin.html` öffnen und mit dem Kennwort aus `server/config.local.php` einloggen.

## Version
- App/API: `1.3.23`
- Client gate/cacheBust: `BCBSDC2-1.3.23`

---

## Import: `BCBSDCR1.3.16_admin_config_hotfix_notes.md`

# BCBSDCR 1.3.23 Admin Config Hotfix

## Fix

Behebt Admin-Login-Probleme, bei denen `/server/api.php/api/admin/dashboard` trotz gesetzter `server/config.local.php` weiterhin meldete:

```json
{"ok": false, "error": "Admin API not configured"}
```

## Änderungen

- Admin-Auth liest die effektive Config robuster.
- Unterstützt weiterhin:
  - `admin_password`
  - `admin_password_hash`
  - `admin_token`
- Unterstützt zusätzlich defensiv:
  - `admin.password`
  - `admin.password_hash`
  - `admin.token`
- Prüft zusätzlich diese lokalen Dateien:
  - `server/config.local.php`
  - `config.local.php` im Webroot
  - `server/admin.local.php`
- Neue Diagnose-Datei:
  - `server/admin-config-check.php`

## Diagnose

Nach Upload aufrufen:

```text
https://deine-domain.de/server/admin-config-check.php
```

Die Datei zeigt nur, ob Keys gesetzt sind, aber niemals das Kennwort selbst.
Auf Live-Servern nach der Diagnose wieder löschen.

## Erwarteter Test

```text
https://deine-domain.de/server/api.php/api/admin/dashboard
```

Ohne Passwort muss danach kommen:

```json
{"ok": false, "error": "Unauthorized admin access"}
```

Dann ist die Admin-Config korrekt geladen.


---

## Legacy-Smoke-Kompatibilität: 1.3.4 Gameplay-Flow

1.3.4 dokumentierte den Gameplay-Flow rund um COLLECT ALL, COMBO x10 und frühe Daily-/Backend-Doku-Smokes. Dieser Hinweis bleibt erhalten, damit historische Phase-8.3-Regressionsprüfungen den konsolidierten Changelog weiterhin validieren können.


---

## Legacy-Smoke-Kompatibilität: 1.3.6 Windhazard / BeNS-Rebalance

1.3.6 dokumentierte Windhazard, Random-Schwenkventilator, Gegner-Flugverhalten 1.3.6 und BeNS-Rebalance. Dieser Hinweis bleibt erhalten, damit historische Gameplay-Smokes den konsolidierten Changelog validieren können.


---

## Legacy-Smoke-Kompatibilität: 1.3.7 Run-Chain / Replay-/Duplicate-Submit

1.3.7 dokumentierte Run-Chain, Replay-/Duplicate-Submit-Schutz, SQL-Score-Submit und `bc_monitor_security_indexes`. Dieser Hinweis bleibt für historische Security-SQL-Smokes im konsolidierten Changelog erhalten.


## Patchnote-Dateien im Paket

- `BCBSDCR1.3.16_admin_config_hotfix_notes.md`
- `BCBSDCR1.3.17_admin-auth-ui-hotfix_notes.md`
- `BCBSDCR1.3.18_admin-sql-ui-fix_notes.md`
- `BCBSDCR1.3.19_admin-game-editor_patch_notes.md`
- `BCBSDCR1.3.20_guest-save-slot-fix_patch_notes.md`
- `BCBSDCR1.3.23_storage-permission-sql-admin-hotfix_patch_notes.md`
- `BCBSDCR1.3.24_admin-thumb-badge-fix_patch_notes.md`
- `BCBSDCR1.3.26_moderator-login-full_patch_notes.md`
- `BCBSDCR1.3.27_mobile-gameplay-hotfix_patch_notes.md`
- `BCBSDCR1.3.28_admin-integrated-tools_patch_notes.md`
- `BCBSDCR1.3.29_profile-topbutton-impact-shaders_patch_notes.md`
- `BCBSDCR1.3.31_cachebust_htaccess_patch_notes.md`
- `BCBSDCR1.3.34_shader-vfx-splash-budget_patch_notes.md`
- `BCBSDCR1.3.36_desktop-hud-vfx-gust-drone_patch_notes.md`
- `BCBSDCR1.3.37_mobile-pod-lower-fix_patch_notes.md`
- `BCBSDCR1.3.38_visible-vfx-splash-mobile-pod_patch_notes.md`
- `BCBSDCR1.3.39_game-canvas-architecture_patch_notes.md`
- `BCBSDCR1.3.41_pixijs-vfx-layer_patch_notes.md`
- `BCBSDCR1.3.42_pixi-vfx-migration_patch_notes.md`
- `BCBSDCR1.3.45_pixi-shield-aura-versioning_patch_notes.md`
- `BCBSDCR1.3.46_pixi-vfx-assets-pack_patch_notes.md`
- `BCBSDCR1.3.47_local-pixi-no-cdn_patch_notes.md`
- `BCBSDCR1.3.48_version-consistency-fix_patch_notes.md`
- `BCBSDCR1.3.51_mobile-audio-pod-vfx-cleanup_patch_notes.md`
- `BCBSDCR1.3.53_intro-start-desktop-fix_patch_notes.md`
- `BCBSDCR1.3.55_start-regression-rootfix_patch_notes.md`
- `BCBSDCR1.3.56_flamethrower-column-player-layout_patch_notes.md`
- `BCBSDCR1.3.57_graphics-quality-benchmark_patch_notes.md`
- `BCBSDCR1.3.58_mobile-loading-progress-fix_patch_notes.md`
- `BCBSDCR1.3.59_benchmark-layout-wind-polish_patch_notes.md`
- `BCBSDCR1.3.60_parallax-levelintro-flow_patch_notes.md`
- `BCBSDCR1.3.61_player-vfx-arcade-balance_patch_notes.md`
- `BCBSDCR1.3.62_shield-vacmag-vfx-polish_patch_notes.md`
- `BCBSDCR1.3.63_pod-shield-vacmag-polish_patch_notes.md`
- `BCBSDCR1.3.64_arcade-parallax-map_patch_notes.md`
- `BCBSDCR1.3.66_vacmag-flowfield-whirlpool_patch_notes.md`
- `BCBSDCR1.3.67_vacmag-echo-fan-bezier-desktop-glitch_patch_notes.md`
- `BCBSDCR1.3.68_phase-splash-palettes_patch_notes.md`
- `BCBSDCR1.3.69_bug-sweep-intro-vacmag-mobile-menu_patch_notes.md`
- `BCBSDCR1.3.70_procedural-hud-desktop-mobile_patch_notes.md`
- `BCBSDCR1.3.71_hud-layout-overlap-fix_patch_notes.md`
- `BCBSDCR1.3.72_hud-cache-pause-settings-audiofix_patch_notes.md`
- `BCBSDCR1.3.73_procedural-hud-flicker-scrollbar-fix_patch_notes.md`
- `BCBSDCR1.3.74_hud-static-cache-contour-only_patch_notes.md`
- `BCBSDCR1.3.75_mobile-menu-low-quality-bootfix_patch_notes.md`
- `BCBSDCR1.3.76_hud-bluebox-start-flicker-fix_patch_notes.md`
- `BCBSDCR1.3.77_vacmag-alpha-glow_patch_notes.md`
- `BCBSDCR1.3.78_hud-static-fonts-vacmag-transparency_fix.md`
- `BCBSDCR1.3.79_hud-reference-outline-stage_patch_notes.md`
- `BCBSDCR1.3.80_hud-glass-icons-upgrade-burst_patch_notes.md`
- `BCBSDCR1.3.81_mobile-hud-lite-performance_patch_notes.md`
- `BCBSDCR1.3.82_hud-overlay-static-once_patch_notes.md`
- `BCBSDCR1.3.83_gameplay-audio-settings-fix_patch_notes.md`
- `BCBSDCR1.3.84_drone-durability-contact-damage_patch_notes.md`
- `BCBSDCR1.3.86_mobile-safearea-manifest-socialfix_patch_notes.md`
- `BCBSDCR1.3.87_pwa-audio-highscore-softsubmit_patch_notes.md`
- `BCBSDCR1.3.88_system-stability-dpr-lifecycle-routes_patch_notes.md`
- `BCBSDCR1.3.91_tutorial-scrollbar-layout-fix_patch_notes.md`
- `BCBSDCR1.3.92_ios-fullscreen-audio-podrange_patch_notes.md`
- `BCBSDCR1.3.93_arcade-variants-device-leaderboards_patch_notes.md`
- `BCBSDCR1.3.94_bud-bunker-no-shield_patch_notes.md`
- `BCBSDCR1.3.95_backend-sql-integrity_patch_notes.md`
- `BCBSDCR1.3.96_arcade-submenu-ui_patch_notes.md`
- `BCBSDCR1.4.0_hud-timer-overlap-fix_patch_notes.md`
- `BCBSDCR1.4.1_pwa-community-offline_patch_notes.md`
- `BCBSDCR1.4.2_documentation-full-sync_patch_notes.md`
- `BCBSDCR1.4.3_spin-arcade-hud-profile_patch_notes.md`
- `BCBSDCR1.4.4_arcade-tooltip-exact-copy_patch_notes.md`
- `BCBSDCR1.4.5_settings-dialog-layout_patch_notes.md`
- `BCBSDCR1.4.6_profile-logout-bind-settings_patch_notes.md`
- `BCBSDCR1.4.7_arcade-tutorial-button_patch_notes.md`
- `BCBSDCR1.4.8_tutorial-focus-freeze_patch_notes.md`


## BCBSDCR1.5.2 – Bound Profile Login / Tutorial Focus / Name Guard

- Gebundene lokale Profile werden beim Auswählen nicht mehr direkt aktiviert, sondern öffnen eine serverseitige Passwortabfrage.
- `startWithSelectedProfile()` blockiert gebundene lokale Profile als Anti-Cheat-/Session-Sicherheitsbremse.
- SQL-Profil-Sync verweigert gebundene Profile ohne gültige Account-Session.
- Neue Profilnamen melden bei exakter Namensdoppelung: `Name bereits vergeben!`.
- Tutorial-Fokus lässt erklärbare Objekte erst bis ca. 40% Richtung Bildschirmmitte einfallen, danach 3s Zoom-in und Erklärung.
- Patch note: `BCBSDCR1.5.4_password-only-bind-login-repair_patch_notes.md`.



---

# Root-MD-Archivimport bis 1.6.7
Alle bisherigen Markdown-Dateien aus dem Projektbasisverzeichnis wurden in diesen Changelog importiert. Im Basisverzeichnis bleibt ab 1.6.7 nur noch `README.md`; Patchnotes und Hotfix-Notizen liegen damit nicht mehr als lose Root-Dateien im Projekt.

## Import aus `BCBSDCR1.3.16_admin_config_hotfix_notes.md`

# BCBSDCR 1.3.23 Admin Config Hotfix

## Fix

Behebt Admin-Login-Probleme, bei denen `/server/api.php/api/admin/dashboard` trotz gesetzter `server/config.local.php` weiterhin meldete:

```json
{"ok": false, "error": "Admin API not configured"}
```

## Änderungen

- Admin-Auth liest die effektive Config robuster.
- Unterstützt weiterhin:
  - `admin_password`
  - `admin_password_hash`
  - `admin_token`
- Unterstützt zusätzlich defensiv:
  - `admin.password`
  - `admin.password_hash`
  - `admin.token`
- Prüft zusätzlich diese lokalen Dateien:
  - `server/config.local.php`
  - `config.local.php` im Webroot
  - `server/admin.local.php`
- Neue Diagnose-Datei:
  - `server/admin-config-check.php`

## Diagnose

Nach Upload aufrufen:

```text
https://deine-domain.de/server/admin-config-check.php
```

Die Datei zeigt nur, ob Keys gesetzt sind, aber niemals das Kennwort selbst.
Auf Live-Servern nach der Diagnose wieder löschen.

## Erwarteter Test

```text
https://deine-domain.de/server/api.php/api/admin/dashboard
```

Ohne Passwort muss danach kommen:

```json
{"ok": false, "error": "Unauthorized admin access"}
```

Dann ist die Admin-Config korrekt geladen.

## Import aus `BCBSDCR1.3.17_admin-auth-ui-hotfix_notes.md`

# BCBSDCR 1.3.23 Admin Auth + Admin UI Hotfix

## Fokus
- Behebt den Fehlerfall, dass `admin-config-check.php` die Admin-Konfiguration erkennt, `api.php` aber weiterhin `Admin API not configured` meldet.
- Überarbeitet `admin.html` im Basisverzeichnis mit sauberem Login-Screen, API-Test, Config-Check-Link, Sidebar-Navigation und klaren Buttons.

## Geändert
- Neue gemeinsame Auth-Datei: `server/admin_auth.php`.
- `server/api.php` und `server/admin-config-check.php` nutzen denselben Admin-Auth-Codepfad.
- Unterstützte Admin-Konfigurationen:
  - `server/config.local.php`
  - `config.local.php` im Projekt-Webroot
  - `server/admin.local.php`
  - ENV: `BCBSDC_ADMIN_PASSWORD`, `BCBSDC_ADMIN_PASSWORD_HASH`, `BCBSDC_ADMIN_TOKEN`
  - optional verschachtelt: `admin.password`, `admin.password_hash`, `admin.token`
- `admin.html` neu aufgebaut:
  - Login-Maske
  - API-Prüfen-Button
  - Config-Check-Button
  - Logout
  - Reload
  - Quick-Backup
  - Sidebar-Tabs
  - verbesserte JSON-Editor-Dialoge für Spieler/Badges
  - kompakter Visual-Baukasten für Items und Config

## Erwarteter Test
1. `https://deine-domain.de/server/admin-config-check.php` muss `"configured": true` zeigen.
2. `https://deine-domain.de/server/api.php/api/admin/dashboard` ohne Passwort muss `Unauthorized admin access` zeigen.
3. `https://deine-domain.de/admin.html` öffnen und mit dem Kennwort aus `server/config.local.php` einloggen.

## Version
- App/API: `1.3.23`
- Client gate/cacheBust: `BCBSDC2-1.3.23`

## Import aus `BCBSDCR1.3.18_admin-sql-ui-fix_notes.md`

# BCBSDCR 1.3.23 Admin SQL + UI Fix

## Fixes

- Fixed admin dashboard SQL runtime failure: `Call to undefined function bc_sql_admin_dashboard()`.
- `server/api.php` now explicitly loads `server/sql_runtime/admin.php` for admin routes after admin authentication.
- This protects against stale or partially uploaded `sql_runtime.php` files on hosts with OPcache or manual FTP uploads.
- Rebuilt `admin.html` into a cleaner compact dashboard shell:
  - Login card
  - API check button
  - Config check button
  - Sidebar navigation
  - Dashboard metrics
  - Players/accounts
  - Item builder
  - Config builder
  - Badges
  - Social overview
  - Backups
  - Logs/server info

## Version

- App/API: `1.3.23`
- Client/cache gate: `BCBSDC2-1.3.23`

## Upload notes

Overwrite at minimum:

```text
admin.html
server/api.php
server/sql_runtime.php
server/sql_runtime/admin.php
server/admin_auth.php
server/admin-config-check.php
server/config.php
```

Recommended: upload the full package to avoid mixed old/new backend files.

## Validation

- PHP lint: OK
- Inline admin JS syntax: OK
- `phase13-admin-panel-smoke`: OK
- `release-smoke`: OK

## Import aus `BCBSDCR1.3.19_admin-game-editor_patch_notes.md`

# BCBSDCR 1.3.23 Admin Game Editor + Configurator

## Version

- App/API: `1.3.23`
- Client/cache gate: `BCBSDC2-1.3.23`

## Schwerpunkt

`admin.html` wurde vom reinen Adminpanel zum vollwertigen kompakten Game-Editor ausgebaut.

## Neu im Adminpanel

- neues Admin Game Editor Layout
- Dashboard mit Schnellzugriff auf Editorbereiche
- Game Editor Übersichtsseite
- Dropdaten-Editor mit Thumb/Fallback-Thumb, SpriteKey, Value, XP, Gewichtung, Speed, Size, Farbe, Dangerous und Notiz
- Spawndaten-Editor mit Spawnintervallen, Wavegrößen, Burst-Chance, aktiven Limits, Mobile/Desktop-Scale und Arcade-Event-Gaps
- Arcade-Event-Baukasten für:
  - Wind Shift
  - Blackout
  - Heavy Rain
  - Golden Rush
  - Bud Tornado
- Enemy-Editor mit Thumb/Fallback-Thumb, SpriteKey, Min-Level, HP-/Size-/Score-Multiplikator, Gewichtung, Speed X/Y, Gruppenwerten und Behavior
- Progression-Editor mit Levelkurve und Canvas-Vorschau
- Menü-/Gate-Editor zum Sperren/Freigeben von Buttons und Features, z. B. Campaign, Shop, Daily, Social, Debug
- Sprite-Editor mit Assetpfad, Action, Frames, FPS, Framegröße, Scale, Loop und Canvas-Play/Stop-Preview
- Raw Config Bereich für direkte JSON-Bearbeitung

## Backend / SQL

- neue Migration: `sql/014_admin_game_editor_seed.sql`
- `000_install_all.sql` lädt die neue Migration mit
- neue Default-Config-Keys in `admin_config`:
  - `featureFlags`
  - `spawnBalance`
  - `arcadeEvents`
  - `levelProgression`
  - `dropBalance`
  - `enemyBalance`
  - `sprites`
- Migration überschreibt vorhandene produktive Werte nicht.

## Validierung

- PHP-Lint für alle `server/*.php` bestanden
- Inline-JS von `admin.html` syntaktisch geprüft
- `release-smoke` bestanden
- `phase13-admin-panel-smoke` bestanden

## Update-Hinweis

Bei bestehender Installation zusätzlich ausführen:

```sql
SOURCE sql/014_admin_game_editor_seed.sql;
```

Danach `admin.html` neu laden. Falls Synology/Web Station OPcache aktiv nutzt, PHP-Profil kurz neu starten oder Cache leeren.

## Import aus `BCBSDCR1.3.20_guest-save-slot-fix_patch_notes.md`

# BCBSDCR 1.3.23 Guest Save Slot Fix

Version: **1.3.23 / BCBSDC2-1.3.23**

## Fix

- Behebt mehrfach angezeigte identische Guest Save Slots.
- `PlayerProfile.loadProfiles()` repariert alte LocalStorage-Duplikate automatisch.
- `PlayerProfile.saveProfiles()` dedupliziert Profile zentral.
- `PlayerProfile.updateFromServer()` ersetzt die alte lokale Guest-ID sauber durch die serverseitige Player-ID, statt beide Slots zu behalten.

## Betroffene Datei

- `js/services/profile-service.js`

## Hinweis

Nach dem ersten Laden mit 1.3.23 werden vorhandene doppelte lokale Guest-Slots automatisch aus dem Browser-LocalStorage bereinigt.

## Import aus `BCBSDCR1.3.23_storage-permission-sql-admin-hotfix_patch_notes.md`

# BCBSDCR 1.3.23 Storage Permission + SQL Admin Hotfix

Version: **1.3.23 / BCBSDC2-1.3.23**

## Fix

Der Admin-Login konnte mit `Keine JSON-Antwort` abbrechen, wenn PHP keine Schreibrechte auf `server/data/admin_config.json` hatte. Ursache: `bootstrap.php` initialisierte auch bei SQL-Betrieb weiterhin JSON-Admin-Dateien.

## Änderungen

- `server/storage.php` initialisiert bei `storage_driver = sql` keine JSON-Dateien für `admin_config`, `admin_items` und `admin_backups` mehr.
- Fehlende Schreibrechte erzeugen keine PHP-Warnings mehr vor der JSON-Antwort.
- File-basierte Rate-/Log-Schreibversuche blockieren SQL-Admin-Routen nicht mehr, wenn `server/data` nicht beschreibbar ist.
- `admin-config-check.php` meldet jetzt zusätzlich den Schreibstatus von `server/data` und `admin_config.json`.
- CORS erlaubt jetzt explizit den Header `X-Admin-Password`.

## Server-Hinweis

Trotz Hotfix sollte `server/data` auf dem Server beschreibbar sein, wenn File-Storage, Rate-Limits oder Security-Logs genutzt werden. Auf Synology/Web Station typischerweise den Web/PHP-Benutzer mit Schreibrechten auf `server/data` ausstatten.

## Import aus `BCBSDCR1.3.24_admin-thumb-badge-fix_patch_notes.md`

# BCBSDCR 1.3.24 Admin Thumb + Badge Asset Fix

## Fixes

- Badge thumbnails im Adminpanel werden jetzt korrekt aus `assets/img/badges/` geladen.
- SQL-Felder mit Snake Case (`badge_key`, `badge_name`, `icon_path`) werden im Adminpanel korrekt gelesen.
- `../assets/...` aus Badge-Seed-Daten wird sauber zu `assets/...` normalisiert.
- Sprite-/Item-/Enemy-Keys wie `itemBud`, `itemPrimeBud`, `itemGoldenBud`, `enemySpider`, `enemyGrief`, `enemyThrips` werden nicht mehr als direkte Bild-URLs verwendet, sondern über die Asset-Key-Map auf echte Dateien aufgelöst.
- Emoji-Icons wie `🌿`, `🍃`, `🟡`, `〰`, `🕷` werden im Visual-Config-Editor nicht mehr fälschlich als Asset-URLs interpretiert.
- Bild-Fehlerhandler im Adminpanel sind jetzt DOM-sicher und werfen keine `Cannot set properties of null`-Fehler mehr.
- Asset-Browser-Thumbnails nutzen denselben sicheren Fallback-Handler.

## Version

- App/API: `1.3.24`
- Client/cache gate: `BCBSDC2-1.3.24`

## Validierung

- Admin Inline-JS Syntax OK
- PHP-Lint für Admin Asset Helper OK
- `release-smoke` bestanden
- `runtime-js-error-smoke` bestanden
- `phase13-admin-panel-smoke` bestanden

## Import aus `BCBSDCR1.3.26_moderator-login-full_patch_notes.md`

# BCBSDCR 1.3.28 — Vollwertiger Moderator-Login

## Kernfix
- Moderator-Accounts sind jetzt echte Panel-Logins, nicht nur serverseitige Configwerte.
- `admin.html` besitzt jetzt eine Rollenauswahl: `Admin` oder `Moderator`.
- Moderator-Passwort und Moderator-Token werden über eigene Header übertragen:
  - `X-Moderator-Password`
  - `X-Moderator-Token`
  - zusätzlich `X-Admin-Role: moderator`
- Fallbacks für Synology/CGI ergänzt:
  - `?moderatorPassword=...`
  - `?moderatorToken=...`
  - `?adminRole=moderator`

## API
- Neuer Endpoint: `GET /api/admin/session`
- Liefert:
  - aktuelle Rolle
  - Berechtigungen
  - API-Version
- Admin- und Moderator-Authentifizierung laufen weiterhin über `server/admin_auth.php`.

## Rollenrechte
Moderator darf:
- Dashboard ansehen
- Spielerlisten prüfen
- Logs ansehen
- Assets ansehen
- Social/Support/Systemnachrichten senden
- Moderation-Tab nutzen

Moderator darf nicht:
- Game-Editor speichern
- Config ändern
- Items ändern
- Badges ändern
- Backups erstellen oder wiederherstellen
- Accounts/Player löschen

## Adminpanel
- Admin-only Tabs werden für Moderator ausgeblendet.
- Speichern-/Backup-Buttons werden für Moderator deaktiviert.
- Seitenleiste zeigt die aktive Rolle an.
- API-Test prüft jetzt `/api/admin/session` statt indirekt Dashboarddaten.

## Version
- Projektweit auf `1.3.28 / BCBSDC2-1.3.30` erhöht.

## Validierung
- PHP-Lint sauber
- Admin Inline-JS Syntax OK
- `phase13-admin-panel-smoke` bestanden
- `release-smoke` bestanden

## Import aus `BCBSDCR1.3.27_mobile-gameplay-hotfix_patch_notes.md`

# BCBSDCR 1.3.28 — Mobile Gameplay / HUD / Intro / Fullscreen Hotfix

## Version
- Projektweit erhöht auf `1.3.28 / BCBSDC2-1.3.30`.
- CacheBust / Server-Gate / Admin UI / Smoke-Tests abgeglichen.

## Mobile Dialoge / InfernoHub
- Hub-/InfernoHub-Scrollshell auf kleinen Displays kompakter gemacht.
- Header-/Footer-Reservierung reduziert, damit Dialoginhalte nicht mehr aus dem sichtbaren Bereich laufen.
- vorhandene Scrollbar-Logik bleibt aktiv.

## Mobile HUD
- neues Asset-Key-Mapping für `top_hud_only.png`:
  - `assets/img/hud/top_hud_only.png`
  - Fallback: `assets/img/hud/hud_top_only.png`
- Mobile HUD nutzt die Top-Leiste als komplette mobile HUD-Basis.
- HUD-Textanker auf native 1536er Top-HUD-Koordinaten umgestellt.
- HUD-Textgröße auf Mobile leicht erhöht.
- Arcade-Event-HUD-Anzeige nach oben korrigiert.
- Gameplay-PlayRect reserviert oben jetzt HUD-Höhe nach Top-HUD-Seitenverhältnis statt pauschal zu viel vertikalen Abstand.

## Arcade Mobile Balance
- Mobile Spawn-Druck reduziert:
  - weniger gleichzeitige Drops
  - kleinere Wellen
  - längere Wellenpause
  - langsameres Intra-Wave-Feuern
- Heavy-Rain bleibt stärker, ist auf Mobile aber gedeckelt.

## Pod / Hitbox
- Mobile Pod-Visual auf ca. 60% der bisherigen Mobile-Größe reduziert.
- Mobile Pod-Hitbox separat genauer skaliert.
- Drop-Catch-Hitbox und Enemy-Pod-Kollisionen für Mobile enger an die neue Pod-Größe angepasst.

## Level-Intro-Videos
- Level-Intro-Videos sind per Tap/Klick/Keyboard überspringbar.
- Level-Intro-Videos werden nicht mehr absichtlich stumm konfiguriert.
- Video-Audio wird aus der User-Gesture heraus vorbereitet. Hinweis: iPhone Safari kann ungemutete Video-Autoplay-Wiedergabe weiterhin blockieren, wenn der Browser die Geste nicht mehr als aktiv betrachtet.

## Doubletap Pause
- Mobile Doubletap während aktivem Gameplay öffnet jetzt das Pause-Menü.
- Standardfenster: `320ms`, konfigurierbar über `CONFIG.MOBILE.controls.doubleTapPauseMs`.

## Orientation Lock während Run
- Mobile Gameplay merkt sich die Orientierung beim Run-Start.
- Während aktivem Run wird Renderer-Resize auf diese Orientierung eingefroren.
- Dadurch springt ein aktiver Run nicht mehr zwischen Portrait/Landscape-Layouts hin und her.
- Nach Run-Ende/Reset wird der Lock freigegeben.

## Fullscreen / iPhone PWA
- PWA-Metadaten ergänzt:
  - `apple-mobile-web-app-capable`
  - `mobile-web-app-capable`
  - `theme-color`
  - Manifest `manifest.webmanifest`
- CSS-App-Shell für 100dvh/fixed fullscreenartige Darstellung ergänzt.
- iOS-Hinweis: echtes browserfreies Fullscreen gibt es zuverlässig nur als installierte PWA über „Zum Home-Bildschirm“. Im Safari-Tab kann Apple die Browserleiste weiterhin erzwingen.

## Validierung
- PHP-Lint sauber.
- `release-smoke` bestanden.
- `runtime-js-error-smoke` bestanden.
- `phase10-mobile-input-sql-runtime-smoke` bestanden.
- `phase13-admin-panel-smoke` bestanden.
- `spawn-flow-smoke` bestanden.

## Import aus `BCBSDCR1.3.28_admin-integrated-tools_patch_notes.md`

# BCBSDCR 1.3.28 – Admin Integrated Tools

## Neu
- FODS Workbook Editor aus `tools/fods_editor.html` fest ins Adminpanel übernommen.
- Sprite Sheet Editor aus der hochgeladenen `sprite-editor.zip` als festes Admin-Tool eingebettet.
- Neue Admin-Tabs:
  - `FODS Editor`
  - `Sprite Sheet Tool`
- Tools liegen deployfähig unter:
  - `admin_tools/fods-editor.html`
  - `admin_tools/sprite-editor/index.html`
- Sprite-Editor-Assetpfade von absolut `/arcade/spriteeditor/...` auf relative `assets/...` umgestellt.
- Admin-Dashboard-Schnellzugriff um FODS- und Sprite-Sheet-Tool erweitert.

## Rechte
- Beide Tool-Tabs sind Admin-only, da sie Projekt-/Asset-Editoren sind.
- Moderator bleibt auf Moderation/Social/Read-only-Bereiche beschränkt.

## Versionierung
- Projektweit auf `1.3.28 / BCBSDC2-1.3.30` synchronisiert.

## Import aus `BCBSDCR1.3.29_profile-topbutton-impact-shaders_patch_notes.md`

# BCBSDCR1.3.29 - Profile TopButton + Impact Shader FX

## Änderungen
- Aktives Spielerprofil wird nach Auswahl als aktives Profil verwendet und im Menü oben rechts als `PLAYER: Name#Tag` angezeigt.
- Spielmodus-Start öffnet die Profilauswahl nur noch, wenn kein aktives Profil vorhanden ist.
- Profilwechsel bleibt über `PLAY > PLAYER PROFILE`, den neuen `EINSTELLUNGEN > PLAYER PROFILE` Button und den Profil-TopButton möglich.
- Neuer leichter Hit-/Impact-Shader für Treffer und Einschläge: additive Radial-Glow-Impulse plus kurze Slash-/Spark-Linien.
- Shader-FX sind budgetiert und gecappt, damit Dauerfeuer FPS-schonend bleibt.

## Validierung
- `node --check` für geänderte JS-Dateien erfolgreich.
- `node tools/runtime-js-error-smoke.js` erfolgreich.
- `node tools/phase5-audio-gfx-game-smoke.js` erfolgreich.
- `node tools/gameplay-flow-hitch-smoke.js` erfolgreich.

## Import aus `BCBSDCR1.3.31_cachebust_htaccess_patch_notes.md`

# BCBSDCR1.3.31 - CacheBust + .htaccess

## Änderungen
- `.htaccess` ergänzt: Entry-Points (`index.php`, `index.html`, `index.debug.html`, Admin-/Maintenance-HTML) werden nicht gecacht.
- Versionierte Assets (`js`, `css`, Bilder, Audio, Manifest/JSON) werden langfristig gecacht und über `?v=BCBSDC2-1.3.30` invalidiert.
- `index.php` CacheBust von `BCBSDC2-1.3.28` auf `BCBSDC2-1.3.30` erhöht.
- `index.php` lädt Manifest, Favicon und Stylesheets ebenfalls versioniert.
- Statische HTML/PHP-Asset-Referenzen projektweit auf `?v=BCBSDC2-1.3.30` normalisiert.
- CSS `url(...)`-Assets werden versioniert.
- `config-build.js` setzt `VERSION = 1.3.30`, `CLIENT_VERSION = BCBSDC2-1.3.30` und hängt dynamischen lokalen Asset-Pfaden automatisch `?v=BCBSDC2-1.3.30` an.
- `manifest.webmanifest` nutzt versionierte Icons und startet über `index.php?source=pwa&v=BCBSDC2-1.3.30`.
- Server-Gate `api_version` auf `1.3.30` synchronisiert.

## Validierung
- Keine lokalen `src`/`href`-Asset-Referenzen ohne `?v` gefunden.
- `node --check` für geänderte JS-Dateien.
- Smokes: phase10, phase9, phase8-docs-daily-backend, phase13-admin-panel, runtime-js-error, phase5-audio-gfx-game.

## Import aus `BCBSDCR1.3.34_shader-vfx-splash-budget_patch_notes.md`

# BCBSDCR 1.3.34 - Shader/VFX + Splash Budget

## VFX
- Procedural stylized fire shader fuer den Flamethrower: Canvas-generierte Flammenzungen, Hot-Core, Rauchglow und Wobble-Trail statt reiner Sprite-Stamps.
- Impact-VFX nach Projektiltyp erweitert:
  - Rocket/Cluster/Cruise: Rauch-/Blast-Impact
  - Plasma/Tesla/Graviton: elliptische Energieringe/Aura
  - Singularity/Implosion/Reality: rotierende Magic-Field-/Vortex-Ringe
  - Fire/Flamethrower: kurzer Fire-Puff mit Smoke Halo
- Bestehende Hit-Shader bleiben budgetiert/gecappt.

## Splash-Texte
- Drop-/Enemy-Event-Ausgaben um ca. 75% reduziert via Chance-Gate und groesserem Type-Cooldown.
- Neue farbige Mini-/Invisible-/Fast-/Deflected-/Mega-Splash-Typen fuer Drops und Enemies.
- Freche Spruchlisten fuer Drop-Vanish/Deflect/Clean stark reduziert.

## Version
- Build-Version auf 1.3.34 angehoben.

## Import aus `BCBSDCR1.3.36_desktop-hud-vfx-gust-drone_patch_notes.md`

# BCBSDCR 1.3.36 - Desktop HUD, Flame Range, Gust/Drone/VFX Pass

## Gameplay/Layout
- Desktop-Pod sitzt naeher am unteren Playfield-Rand.
- Desktop nutzt im Gameplay-HUD nun ebenfalls das schlanke `hudTopOnly` Overlay statt Full-Frame/Side/Bottom-HUD.

## Weapons/VFX
- Flamethrower-Reichweite auf etwa Pod-Breite getrimmt: laengere, aber weiterhin FPS-budgetierte Flame-Projektile.
- Procedural Flame-VFX mit zusaetzlichen Micro-Embers am Pod-Barrel erweitert.
- Pod-Bremstrails bei harten Richtungswechseln hinzugefuegt; Trails schiessen entgegen der neuen Bewegungsrichtung.

## Fan Gusts
- Fan-Gust-Visuals erweitert: mehr Windlinien, Eck-Speedlines und shader-artige transparente Gust-Fields aus den oberen Ecken.
- Fan-Gust-Physik wirkt explizit auf Drops und Enemies; Drops bekommen einen eigenen Force-Multiplikator.

## Drones
- Auto-/Random-Drohnen werden nun zufaellig aus allen noch verfuegbaren Typ-Slots gezogen.
- Die bestehenden Limits pro Typ und das Gesamtlimit bleiben hart aktiv.

## Validation
- node --check fuer geaenderte JS-Dateien.
- runtime-js-error-smoke
- phase5-audio-gfx-game-smoke
- gameplay-flow-hitch-smoke
- phase4-ui-input-renderer-smoke
- spawn-flow-smoke
- phase10-mobile-input-sql-runtime-smoke
- phase8-5-arcade-gameplay-smoke

## Import aus `BCBSDCR1.3.37_mobile-pod-lower-fix_patch_notes.md`

# BCBSDCR 1.3.37 - Mobile Pod Lower Fix

## Fixes
- Mobile pod baseline moved lower again.
- Mobile bottom offset reduced from 92px / 7.5% to 36px / 3.2%.
- Runtime minimum mobile bottom offset reduced from 58px to 30px.
- Desktop pod and HUD behavior from 1.3.36 left unchanged.

## Validation
- node --check on changed JS files
- runtime-js-error-smoke
- phase4-ui-input-renderer-smoke
- phase10-mobile-input-sql-runtime-smoke
- gameplay-flow-hitch-smoke
- phase5-audio-gfx-game-smoke

## Import aus `BCBSDCR1.3.38_visible-vfx-splash-mobile-pod_patch_notes.md`

# BCBSDCR 1.3.38 - Visible VFX, Splash Color Variants, Mobile Pod Lower

## Changes
- Mobile pod moved further down by reducing the mobile bottom offset to 12px / 1.2% with an 8px minimum clamp.
- Rare event splash banners are now larger and last slightly longer.
- Splash banners now use type-specific palettes and background variants for harvest, tech, drones, danger, high-impact, fan gusts, drop/enemy mini, invisible, fast, deflect, clean and mega events.
- Impact VFX are now forced visible for merged and fresh impacts.
- Added a visible gameplay shader wash during active combat/impacts/fan gusts.
- Added projectile aura/magic-field shader rings for plasma, tesla, graviton, singularity, implosion, reality, fire and flamethrower projectiles.
- Added stronger kind-specific impact bundles: particles, shockwaves, smoke/fire/energy/vortex treatment.
- Increased per-frame hit-shader/shockwave budget from 3 to 6 to avoid invisible VFX under normal combat density.

## Validation
- node --check js/systems/fx-system.js
- node --check js/gfx/fx-gfx.js
- node --check js/config/config-mobile.js
- node --check js/systems/systems.js
- node --check js/config/config-build.js
- node tools/runtime-js-error-smoke.js
- node tools/phase5-audio-gfx-game-smoke.js
- node tools/gameplay-flow-hitch-smoke.js
- node tools/phase4-ui-input-renderer-smoke.js
- node tools/phase10-mobile-input-sql-runtime-smoke.js

## Import aus `BCBSDCR1.3.39_game-canvas-architecture_patch_notes.md`

# BCBSDCR 1.3.39 - Game-/Canvas-Architektur

## Architektur
- `index.html` ist jetzt ein reiner Loader-Einstieg und enthaelt nur noch den Loader-Script-Tag.
- `index.php` ist ebenfalls auf Loader-Boot umgestellt, behaelt aber dynamischen CacheBust fuer den Loader.
- `index.debug.html` nutzt denselben Loader und laedt Debug-Module nur im Debug-Modus.
- `.htaccess` laesst `index.html` als echtes `text/html` ausliefern und redirectet nicht mehr auf PHP.

## Neuer Game-Core
- Neuer zentraler Loop-Controller: `js/core/game-loop-core.js`.
- Bestehende Runtime delegiert RAF/Frame-Steuerung an den neuen Game-Loop-Core.
- Frame-ID, FPS und Renderprofil werden pro Frame zentral aktualisiert.

## Renderer-Trennung
- Neuer Canvas2D-Backend-Adapter: `js/render/canvas2d-renderer-adapter.js`.
- `Renderer` kennt jetzt `backendType`, `nextBackend` und `getBackendInfo()`.
- Render-Pipeline hat Backend-Hooks fuer `beginFrame`/`endFrame`.
- Spaetere WebGL-/Godot-Portierung kann an derselben Schnittstelle ansetzen.

## VFX-Subsystem
- Neues eigenstaendiges Subsystem: `js/systems/vfx-subsystem.js`.
- VFX-Budgets pro Frame, Pool-Vorstufe und Canvas2D-Overlay-Ausgabe angelegt.
- Bestehender FX-Update-Flow ruft das neue VFX-System mit auf.

## Renderprofile
- Neues Modul `js/render/render-profiles.js`.
- Profile: `mobileLow`, `mobileHigh`, `desktopHigh`, `desktopUltra`.
- Profile definieren Partikel-, Smoke-, Trail-, Impact-, Splash- und Fullscreen-FX-Budgets.

## Canvas-Menues
- Neuer Canvas-Menue-Bridge-Layer: `js/ui/canvas-menu-system.js`.
- Markiert Menues als Canvas-UI und deaktiviert DOM-Menue-Abhaengigkeit fuer den naechsten Umbaupfad.
- Bestehende Canvas-Menues bleiben kompatibel.

## Asset-Pipeline
- Neues Asset-Registry-/Pipeline-Modul: `js/data/asset-pipeline.js`.
- Sammelt Assets aus `CONFIG`, `Content` und `BCBSDC_BG`.
- Bietet Manifest-Export als Vorbereitung fuer Texture-Atlas/WebGL/Godot.

## Validierung
- `node --check` fuer neue und geaenderte JS-Dateien.
- `php -l index.php` und `php -l server/version.php`.
- Smokes aktualisiert fuer Loader-only-Index.

## Import aus `BCBSDCR1.3.41_pixijs-vfx-layer_patch_notes.md`

# BCBSDCR 1.3.42 - PixiJS VFX Layer

- PixiJS optional ueber Loader eingefuehrt.
- Neuer Overlay-Renderer `js/render/pixi-vfx-layer.js`.
- Canvas2D bleibt Gameplay-Renderer; PixiJS rendert zuerst nur VFX-Overlay.
- Graceful Fallback: ohne Pixi/CDN bleibt Canvas2D-VFX aktiv.
- Renderprofile steuern `vfxRenderer` und `pixiVfx`.
- Build-Version auf `1.3.42` / `BCBSDC2-1.3.42` gesetzt.

## Import aus `BCBSDCR1.3.42_pixi-vfx-migration_patch_notes.md`

# BCBSDCR 1.3.42 - PixiJS VFX Migration

- Projectile-Trails werden jetzt zentral ueber `BCBSDCVFX.emitProjectileTrail()` erzeugt.
- Flamethrower-/Fire-VFX, Smoke-Puffs, Aura-/Magic-Fields, Wind-Gusts, Brake-Trails und Impacts haben eigene VFX-Presets.
- PixiJS-Layer rendert eigene Shape-Typen statt nur einfache Ringe/Rechtecke.
- MobileLow bleibt bewusst Canvas2D-Fallback; MobileHigh/Desktop nutzen Pixi-VFX.
- Legacy-Canvas-VFX bleiben als Fallback aktiv, wenn PixiJS nicht verfuegbar ist.
- Build-Version auf 1.3.42 gesetzt.

## Import aus `BCBSDCR1.3.45_pixi-shield-aura-versioning_patch_notes.md`

# BCBSDCR1.3.47 Pixi Shield Aura + Versioning

- Projektweite aktive Version auf `1.3.47 / BCBSDC2-1.3.47` aktualisiert.
- Mobile-Pod weiter bis direkt an den unteren Playfield-Rand gesetzt.
- Desktop-Pod minimal tiefer gesetzt.
- Shield-Bubble-Aura als neues zentrales VFX-Preset `shield.bubbleAura` ergänzt.
- Shield-Pickup, Shield-Hit und aktiver Shield-State triggern die Aura.
- Aura wird im Pixi-VFX-Layer als weiche elliptische Bubble mit Rim, Highlights und Puls gerendert; Canvas2D bleibt nur Fallback.

## Import aus `BCBSDCR1.3.46_pixi-vfx-assets-pack_patch_notes.md`

# BCBSDCR1.3.47 Pixi VFX Asset Pack

- Aktive Projektversion auf `1.3.47 / BCBSDC2-1.3.47` aktualisiert.
- PixiJS bleibt primär `8.18.1` via `pixi.min.js`, Fallback `8.13.2`.
- Neues lokales Pixi-VFX-Asset-Pack unter `assets/vfx/` ergänzt.
- Asset-Pipeline registriert die VFX-Assets mit Gruppe `pixi-vfx`.
- Pixi-VFX-Layer lädt die Assets über `PIXI.Assets.load()` und nutzt sie als Texture-Overlays für Fire, Smoke, Shockwaves, Aura, Shield, Bubble, Portal, Wind, Electric und Impacts.
- Graphics-Fallback bleibt aktiv, falls Texturen oder Pixi nicht verfügbar sind.

## Import aus `BCBSDCR1.3.47_local-pixi-no-cdn_patch_notes.md`

# BCBSDCR1.3.65 Local PixiJS / No CDN Loads

- PixiJS is now bundled locally at `vendor/pixi/pixi.min.js`.
- Loader no longer uses jsDelivr/CDNJS fallbacks.
- `config-renderer.js` points to the local Pixi bundle only.
- `maintenance.html` no longer loads Tailwind, Google Fonts, or Lucide from external CDNs.
- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.

## Import aus `BCBSDCR1.3.48_version-consistency-fix_patch_notes.md`

# BCBSDCR1.3.65 Version Consistency Fix

- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.
- Static `index.html` and `index.debug.html` now version the loader, manifest and favicon with the active client version.
- `.htaccess` prefers `index.php` for directory requests so the dynamic cache-bust helper is used by default.
- `js/boot/preload.js` no longer exposes a stale hardcoded preload version; it now derives from the active runtime version.
- Runtime submit metadata now prefers `CONFIG.CLIENT_VERSION` instead of bare `CONFIG.VERSION`.
- Added `tools/version-consistency-smoke.js` to prevent stale active version strings from slipping back into runtime files.

## Import aus `BCBSDCR1.3.51_mobile-audio-pod-vfx-cleanup_patch_notes.md`

# BCBSDCR1.3.65 Mobile Audio / Pod VFX Cleanup

- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.
- Suppressed the noisy pod-centered combo aura and shader shield bubble VFX.
- Kept world/impact/wind/reality GPU and Pixi VFX intact; only the extra pod halo spam is disabled.
- Hardened mobile audio unlock for iOS/Android with pointerup/touchend/click capture listeners.
- Added silent WebAudio priming for Safari-style audio unlock behavior.
- Added decoded WebAudio SFX path and pending SFX queue for mobile devices.
- Added `tools/mobile-audio-pod-vfx-smoke.js`.

## Import aus `BCBSDCR1.3.53_intro-start-desktop-fix_patch_notes.md`

# BCBSDCR1.3.65 - Intro Start Desktop Fix

- Deaktiviert den proaktiven Intro-Fullscreen-Gate auf pointerdown.
- Ursache: Desktop-Browser konnten dadurch den ersten Start-Click in Fullscreen-Transition verlieren, bevor pointerup den Canvas-Start-Handler erreichte.
- Start Game fordert Fullscreen weiterhin im echten Start-Handler an.
- Intro-Video bekommt einen kurzen Watchdog/Fallback, damit ein blockiertes/stalled Video den Wechsel ins Titelmenü nicht verhindert.
- Projektweite Versionierung auf 1.3.65 / BCBSDC2-1.3.65 aktualisiert.
- Neuer Smoke: tools/intro-start-desktop-smoke.js

## Import aus `BCBSDCR1.3.55_start-regression-rootfix_patch_notes.md`

# BCBSDCR1.3.65 - Start Regression Root Fix

- Regression range confirmed: 1.3.50 good, 1.3.51 introduced the risky audio-unlock path.
- Intro Start Game now switches to TITLE synchronously before audio/fullscreen/video side effects.
- AudioContext resume is timeout-guarded and cannot trap the start path.
- Audio unlock listeners no longer run in capture phase.
- ZIP packaging guard: project files are stored at archive root, not inside a work folder.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.56_flamethrower-column-player-layout_patch_notes.md`

# BCBSDCR1.3.65 Flamethrower Column / Player Layout

- Flamethrower visual output is aggregated into one continuous GPU shader flame column per frame.
- Per-projectile flamethrower flame stamps, small flame trails and nozzle particles are disabled for this weapon type.
- Canvas fallback draws one column if GPU shaders are unavailable.
- Player profile button layout is centralized: desktop centered above the first menu row, mobile fixed top-right icon.
- Active project version bumped to `1.3.65 / BCBSDC2-1.3.65`.

## Import aus `BCBSDCR1.3.57_graphics-quality-benchmark_patch_notes.md`

# BCBSDCR 1.3.65 — Graphics Quality Benchmark

- Added five selectable graphics quality modes: AUTO, LOW, MEDIUM, HIGH, ULTRA.
- Added separate mobile and desktop render profiles with explicit Pixi/GPU shader budgets.
- Added in-game graphics benchmark API and AUDIO / VIDEO menu benchmark button.
- Benchmark reports average FPS, low frame FPS, active render profile, Pixi status and GPU shader status.
- Settings now persist the selected graphics quality through the central quality profile.
- GPU shader use is profile-controlled and disabled automatically in low-end/mobile-safe profiles.
- Versioning updated project-wide to 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.58_mobile-loading-progress-fix_patch_notes.md`

# BCBSDCR 1.3.65 — Mobile Loading Progress Fix

- Fixed the perceived 87% mobile loading stall by making splash/banner atlas prewarming asynchronous and chunked.
- Mobile now prewarms only the critical splash cache before the intro start gate and warms the remaining cache in deferred chunks.
- Loading screen now shows the active loading label and animated dots so long steps no longer look frozen.
- Split sprite atlas and splash cache into separate loading tasks for more granular progress.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.59_benchmark-layout-wind-polish_patch_notes.md`

# BCBSDCR1.3.65 Benchmark/Layout/Wind Polish

- Replaced the quick graphics benchmark with a multi-phase benchmark: warmup, baseline, Pixi VFX stress and GPU shader stress.
- Added detailed benchmark stats and a stronger recommendation path without auto-changing user settings.
- Added a central dialog guard for clipping/ellipsizing dialog/button text.
- Hardened Player profile button placement: desktop is always centered above the first visible menu row; mobile remains fixed top-right icon.
- Improved Fan Gust visualization with wider Pixi fields and a dedicated GPU wind-trail shader.
- Added Fan Gust blow-away behavior for drops pushed out of the playfield.
- Slowed arcade modifier events to random 2-3 minute intervals instead of rapid mode hopping.
- Reduced level 10 weapon to three projectiles and raised per-shot impact/VFX.
- Removed combo blinking/splash spam and replaced it with subtle pod alpha glow.
- Reintroduced level intro videos on periodic arcade level milestones.
- Active version: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.60_parallax-levelintro-flow_patch_notes.md`

# BCBSDCR 1.3.65 – Parallax-Levelintro Flow

- Video-Levelintro wird jetzt exakt an den Arcade-Parallaxenwechsel gekoppelt.
- Alte starre Level-Intro-Regel alle 5 Level entfernt.
- Parallaxenwechsel wird bei Level-Up zunächst berechnet und dann durch das Levelintro angewendet.
- `playNextRunIntro()` akzeptiert jetzt einen `parallaxSrcOverride`, damit Video und tatsächlicher Parallaxenwechsel synchron bleiben.
- Doppelte Levelintro-Trigger werden über `levelParallaxIntroLastKey` geblockt.

## Import aus `BCBSDCR1.3.61_player-vfx-arcade-balance_patch_notes.md`

# BCBSDCR 1.3.65 – Player Button / VFX / Arcade Balance

- Player:* TopButton visibility centralised: only normal title/menu surfaces show it; Hall of Flame, Inferno Hub, Settings and content screens suppress it and its hitbox.
- Dynamic Danger Overlay disabled.
- Shield Bubble visuals adjusted: hard outlines removed; stronger soft edge aura/rim retained.
- VAC-MAG vortex improved with alpha-tapered spiral lines from outer edge toward pod and stronger pod-core aura swirl.
- Fan Gusts tuned: stronger visible wind trail shader emissions, larger cone/radius, stronger oscillating bud blow-away impulse.
- Arcade event cadence balanced to slower 2.25–3 minute intervals with later first gate.
- Arcade level progression/difficulty smoothed.
- Active project version: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.62_shield-vacmag-vfx-polish_patch_notes.md`

# BCBSDCR1.3.65 Shield / VAC-MAG VFX Polish

- Pod Shield Bubble: harte Outline-/Konturlinien entfernt.
- Shield-Rand-Aura/Rim verstärkt, weiche Bubble-Füllung bleibt erhalten.
- GPU-Shield-Shader auf outline-freie Aura-Variante umgestellt.
- VAC-MAG erhält dedizierten `vacMagSuction` GPU-Shader.
- VAC-MAG-Strudel wird zum Rand hin transparenter und verdichtet sich sichtbar zum Pod.
- Canvas-VAC-MAG-Fallback entschärft: weniger Linien, weichere Transparenz, weniger harte Spiralen.
- Projektversion: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.63_pod-shield-vacmag-polish_patch_notes.md`

# BCBSDCR1.3.65 Pod / Shield / VAC-MAG Polish

- Pod im Gameplay weiter nach unten gesetzt.
- Shield-Bubble-Außenkonturlinie vollständig entfernt.
- Shield-Bubble durch stärkeren weichen Rand-Aura-Glow ersetzt.
- VAC-MAG-Sogshader verstärkt: größere Aura, sichtbarerer Strudel, außen transparenter, zum Pod hin dichter.
- Projektweite Versionierung auf `1.3.65 / BCBSDC2-1.3.65` aktualisiert.

## Import aus `BCBSDCR1.3.64_arcade-parallax-map_patch_notes.md`

# BCBSDCR1.3.65 Arcade Parallax Map

- Arcade-Parallax-Rotation auf 12 feste Slots umgestellt.
- Mobile Overrides fuer Slot 4, 10 und 11 ergaenzt.
- Rotation nutzt jetzt Slot-State statt Dateinummern, damit `arcadeparallax*` und `parallax*` gemischt werden koennen.
- Parallax-Levelintro bleibt an den Parallax-Swap gekoppelt.
- Projektversion: 1.3.65 / BCBSDC2-1.3.65.

## Import aus `BCBSDCR1.3.66_vacmag-flowfield-whirlpool_patch_notes.md`

# BCBSDCR 1.3.84 — VAC-MAG Flow-Field Whirlpool

## Implementiert

- Alter VAC-MAG Visual-Look entfernt.
- Neues Strudel-PNG als Runtime-Asset eingebunden: `assets/vfx/vacmag-whirlpool.png`.
- VAC-MAG Gameplay-Bewegung auf Flow-Field umgestellt:
  - radialer Sog zum Pod,
  - tangentialer Wirbel,
  - Geschwindigkeit steigt zur Mitte mit `v ∝ 1/r`,
  - Softening gegen Instabilität im Zentrum,
  - Frame-Step-Cap gegen Teleport-/Lag-Sprünge.
- Canvas-VFX zeichnet jetzt den Wasserstrudel samt Foam-/Flow-Samples.
- GPU-Shader `vacMagSuction` wurde auf Wasserstrudel/Flow-Field umgebaut.
- Pixi-VFX-Layer nutzt das neue Strudel-PNG für `vacMagSuction`.
- Shield-Bubble-Aura verstärkt in Canvas, GPU-Shader und VFX-Events.

## Validierung

- `node --check` für alle `js/`- und `tools/`-Dateien.
- `node tools/version-consistency-smoke.js`
- `node tools/gpu-shader-layer-smoke.js`
- `node tools/phase65-pod-vacmag-smoke.js`
- `node tools/phase66-vacmag-flowfield-smoke.js`
- `node tools/release-smoke.js`

## Import aus `BCBSDCR1.3.67_vacmag-echo-fan-bezier-desktop-glitch_patch_notes.md`

# BCBSDCR 1.3.84 – VAC-MAG Echo Removal / Fan Gust Bezier Trails / Desktop Chroma Fix

## Änderungen

### VAC-MAG
- den sichtbaren Echo-/Afterimage-Look des Whirlpool-Buffs entfernt
- Wasserstrudel-PNG wird jetzt nur noch einmal sauber gerendert
- Bewegung bleibt über Flow-Field-Foam-Samples erhalten

### Fan Gusts
- bisherigen generischen Wind-/Field-/Shader-Look entfernt
- Fan-Gust-Visualisierung komplett auf geschwungene **Bezier Aura Trails** umgestellt
- Aura-Trails orientieren sich an dekorativen Windswirl-Linien aus der Referenz
- Ventilator-Core bleibt erhalten, das Kegel-Overlay wurde entschlackt

### Desktop Glitch / 2nd Run
- Chromatic-Glitch-Postprozess drawt nicht mehr das Hauptcanvas auf sich selbst
- stattdessen Snapshot-Buffer für sicheren Chroma-Shift
- reduziert Feedback-/Smear-/Glitch-Artefakte nach Restart im Desktop-Mausbetrieb

## Betroffene Dateien
- `js/gfx/fx-gfx.js`
- `js/systems/fx-system.js`
- `js/render/render-gameplay.js`
- `js/config/config-build.js`
- `index.html`
- `README.md`

## Import aus `BCBSDCR1.3.68_phase-splash-palettes_patch_notes.md`

# BCBSDCR 1.3.84 – Phase Splash Palettes

## Änderungen

### Rare Phase Splash Texte
- seltene Arcade-Phasen bekommen eigene, große Splash-Texte im Stil der bestehenden Upgrade-Banner
- neue/überarbeitete Phasen: `BUD RAIN`, `HEAVY DROP`, `INVISIBLE DROPS`, `GLITCH DROPS`, `GOLDEN RUSH`, `BUD TORNADO`, `WIND SHIFT`
- Phase-Palette: Grün / Gelb / Orange / Weiß / Schwarz, damit sie klar von normalen Drop- und Enemy-Hinweisen getrennt ist

### Drop Modifier Splash Texte
- Drop-Hinweise farblich differenziert: Schwarz / Weiß / Grün / Rot / Orange
- neue Modifier-Hinweise: `HEAVY DROP`, `GLITCH DROP`
- Häufigkeit der Modifier-Splashes reduziert

### Enemy Splash Texte
- Enemy-Splash-Texte auf Schwarz / Weiß / Rot / Orange umgestellt
- `enemyMini`, `enemyFast`, `enemyMega` unterscheiden sich jetzt klar von normalen Drop-Splashes

### Arcade Events
- `blackout` wird visuell als `INVISIBLE DROPS` angezeigt
- `heavyRain` wird visuell als `BUD RAIN` angezeigt
- neue seltene Events `heavyDrops` und `glitchDrops` ergänzt

## Import aus `BCBSDCR1.3.69_bug-sweep-intro-vacmag-mobile-menu_patch_notes.md`

# BCBSDCR 1.3.84 – Bug Sweep: Intro Video, VAC-MAG Echo, Mobile Size, Mobile Menu FX

## Ursachen

- Intro Start sprang direkt ins Menü, weil der Intro-Button-Pfad synchron `Scenes.TITLE` gesetzt hat und das Introvideo nicht mehr aufgerufen wurde.
- VAC-MAG Echo/Glitch kam von zwei parallelen Effektquellen: Canvas-Whirlpool plus periodisch gespawnte `vacMagSuction` Pixi/GPU-Transienten.
- Der mobile VAC-MAG-Whirlpool nutzte dieselbe visuelle Radiusgröße wie Desktop.
- Mobile Menüs starteten mit Auto-/Medium-FX und zeichneten zusätzliche Idle-/Fall-FX, bevor der Nutzer Qualität reduzieren konnte.

## Fixes

- Start Game spielt wieder das Introvideo und wechselt erst danach ins Titelmenü.
- Der initiale Click, der das Video startet, wird nicht mehr sofort als Skip auf dem Video-Overlay gezählt.
- VAC-MAG nutzt während aktivem Buff nur noch den Canvas-Whirlpool als einzige sichtbare Quelle.
- Periodische `vacMagSuction` Shader/Pixi-Transienten werden nicht mehr gespawned und vorhandene Reste werden bereinigt.
- Mobile VAC-MAG Visual Radius auf `vacMagMobileVisualRadius` verkleinert.
- Mobile VAC-MAG Pull-Radius reduziert.
- Mobile Menüs starten mit Low-FX, Menü-Idle-FX aus und ohne Button-Fall-FX.

## Betroffene Dateien

- `js/input/input.js`
- `js/input/input-pointer-router.js`
- `js/systems/vfx-subsystem.js`
- `js/gfx/fx-gfx.js`
- `js/config/config-gameplay.js`
- `js/game/game-settings.js`
- `js/render/render-menu-screens.js`
- `js/render/render-pipeline.js`
- `js/render/render-fx.js`

## Import aus `BCBSDCR1.3.70_procedural-hud-desktop-mobile_patch_notes.md`

# BCBSDCR 1.3.84 – Procedural Ingame HUD (Desktop + Mobile)

## Änderungen
- altes statisches HUD-Overlay entfernt
- neues vollständig prozedurales Ingame-HUD für Desktop und Mobile
- hochwertige Sci-Fi/Arcade-Glastafeln direkt im Renderer gezeichnet
- thematische Icons für Buds, Kills, Level, Time, Lives, Shield, Weapon, Special, Drone und Combo
- Werte an passende HUD-Positionen gesetzt
- Weapon/Downgrade-Timer in neues Panel integriert
- Drone-LED-Cluster als eigenes HUD-Modul gerendert
- Event-Labels stilistisch an neues HUD angeglichen

## Ziel
- kein altes großes HUD-Overlay mehr
- klarere Lesbarkeit
- passender, aufwändigerer Ingame-Look
- mobile und desktop tauglich

## Import aus `BCBSDCR1.3.71_hud-layout-overlap-fix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Layout Overlap Fix

## Ursache
Das neue prozedurale HUD hat noch die sehr kleinen alten Text-/Anchor-Rechtecke des Slice-Overlays als Panel-Basis wiederverwendet. Dadurch waren mehrere Boxen zu klein, Textwerte zu groß und einige Elemente haben sich visuell selbst überlagert.

## Fixes
- neue eigene Procedural-HUD-Panelgrößen für Desktop
- neue eigene Procedural-HUD-Panelgrößen für Mobile
- Revision-Panel korrekt positioniert
- Top-Band-Höhe vergrößert
- Text-Rendering mit automatischer Font-Anpassung an verfügbare Breite
- Clipping in Panels gegen Überschreiben über den Box-Rand
- numerische Werte, Labels und Sondertexte besser skaliert

## Betroffene Datei
- `js/render/render-hud.js`

## Import aus `BCBSDCR1.3.72_hud-cache-pause-settings-audiofix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Cache, Pause Settings, Settings Overflow, Music Volume Fix

## Basis
Dieser Stand ist bewusst aus **1.3.71** weiterentwickelt. Die vorherige separate Symbiont-HUD-Integration wurde nicht als Basis verwendet.

## HUD
- neues Loader-Modul `js/render/hud-cache.js` etabliert
- prozedurales Ingame-HUD wird als statischer Cache-Canvas vorgezeichnet
- Gameplay zeichnet den HUD-Unterbau nur noch via Cache-`drawImage`
- dynamische Werte, Balken und LEDs bleiben live
- einzelne Panels grafisch deutlich aufgewertet:
  - mehr Glas-/Bevel-Schichten
  - LED-Nodes
  - Corner-Brackets
  - Mikro-Ticks
  - dezente diagonale Panel-Weave-Struktur
  - feinere Telemetrie-Schienen

## Pause-Menü
- Pause-Menü enthält jetzt Zugriff auf Settings / Audio
- Settings können im pausierten Gameplay geöffnet und geschlossen werden
- Slider funktionieren im Pause-Settings-Overlay weiter

## Settings-Menü
- Überläufe im Audio-/Video- und Controls-Menü beseitigt
- Settings-Inhalte nutzen jetzt einen gescrollten Clip-Bereich
- Buttons und Slider werden innerhalb des Panels positioniert
- Panelhöhe wird nicht mehr über den verfügbaren Viewport hinaus erzwungen

## Audio
- Ursache gefunden: BGM läuft über HTMLAudio und nicht durch den WebAudio-`masterGain`
- dadurch wurde der Master-/Musik-Mix im Gameplay nicht konsistent auf laufende Musik angewandt
- Fix: effektive BGM-Lautstärke = `master * music`, angewandt auf alle BGM-Elemente und Fallback-Drone

## Betroffene Dateien
- `js/render/hud-cache.js`
- `js/render/render-hud.js`
- `js/boot/loader.js`
- `js/render/render-overlays.js`
- `js/gfx/screen-settings-gfx.js`
- `js/input/input-settings-router.js`
- `js/input/pointer-input.js`
- `js/input/input-pointer-router.js`
- `js/input/input.js`
- `js/audio/audio-mix.js`
- `js/audio/music.js`

## Import aus `BCBSDCR1.3.73_procedural-hud-flicker-scrollbar-fix_patch_notes.md`

# BCBSDCR 1.3.84 – Procedural HUD / Flicker / Pause Settings Scrollbar Fix

## Ursache
- Der Cache-Canvas-HUD-Pfad konnte vor dem eigentlichen Gameplay-Beginn sichtbar werden bzw. beim Pre-Game-Übergang flackern.
- Das prozedurale HUD nutzte noch alte generierte `ui.hud.*` Anker des entfernten statischen Overlays; dadurch wurden Drone-/Combo-/Weapon-Boxen wieder zu klein oder überlappend.
- Das Pause-Settings-Menü wurde in `Scenes.GAME` gerendert, die Scroll-Routing-Logik war aber noch auf Titelmenü-/Info-Screens begrenzt.

## Fixes
- HUD-Cache-Loader entfernt; nur noch direktes prozedurales HUD.
- HUD wird erst bei aktivem Gameplay (`gameplayStarted && run.active`) gezeichnet.
- HUD-Rahmen grafisch aufgewertet: Global Frame, zusätzliche Rim-Tracks, Notches, stärkere Bevels.
- alte generated HUD-Anker für das prozedurale HUD deaktiviert.
- Drone-Level- und Combo-Level-Panels vergrößert und Value-Text hochskaliert.
- Weapon-Timer/Downgrade-Timer räumlich vom Weapon-Level getrennt.
- Pause-Settings-Scrollbar repariert: Wheel/Drag-Routing funktioniert jetzt auch in pausiertem Gameplay.
- Slider-Dragging blockiert Scroll-Drag, damit Slider und Scrollbar sich nicht gegenseitig stören.

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/boot/loader.js`
- `js/input/pointer-input.js`
- `tools/phase73-procedural-hud-scrollbar-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.74_hud-static-cache-contour-only_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Static Cache / Contour-Only Panels

## Änderungen
- statische HUD-Konturen werden nur noch einmal in einen transparenten Cache-Canvas gezeichnet
- im Gameplay wird danach nur noch der HUD-Cache per `drawImage()` wiederverwendet
- dynamisch aktualisiert werden nur noch HUD-Ausgaben: Texte, Timer-Balken und LEDs
- Cache wird nur neu aufgebaut, wenn Canvas/DPR/Layout/Panel-Geometrie wechselt

## Optik
- Hintergrundboxen und der alte Top-Band-Fill entfernt
- einzelne HUD-Boxen auf Contour-only umgebaut
- mehr Konturtiefen, doppelte Rims, technische Rails, Corner-Brackets, LED-Nodes und Kontur-Zähne
- Timer-Hintergrundbox entfernt, nur feine Rail-Konturen plus aktive Balken bleiben sichtbar

## Ziel
- kein HUD-Flackern durch frameweise statisches Neuzeichnen
- prozedurales HUD bleibt erhalten
- wertige, transparente HUD-Rahmen statt dunkler Hintergrundflächen

## Betroffene Dateien
- `js/render/render-hud.js`
- `tools/phase73-procedural-hud-scrollbar-smoke.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.75_mobile-menu-low-quality-bootfix_patch_notes.md`

# BCBSDCR 1.3.84 – Mobile Menu Low-Quality Boot Fix

## Problem
Auf Mobile-Geräten hakte das Menü direkt nach dem Start, bis in den Einstellungen manuell auf LOW gestellt wurde.

## Ursache
- Settings wurden erst nach dem ersten Renderer-/Profil-Setup geladen.
- Dadurch starteten die ersten Intro-/Menü-Frames noch mit AUTO-Profil.
- AUTO konnte mobil auf Medium/High landen.
- Einige mobile Prewarm-Pfade nutzten außerdem noch `app.isMobile`, das nicht mit `app.device.isMobile` synchronisiert war.
- Der deferred Splash-Prewarm startete mobil sofort im Menü und verursachte zusätzliche Last.

## Fixes
- Settings werden direkt nach Device-Detection und vor Renderer-Erstellung geladen.
- Mobile Boot setzt ohne explizit gespeicherte Qualität sofort LOW.
- Mobile Menü-FX bleiben beim Boot deaktiviert.
- Mobile AUTO-Profil fällt jetzt sicher auf Mobile LOW/ECO zurück.
- `app.isMobile` wird synchron mit `app.device.isMobile` gesetzt.
- Splash-Prewarm nutzt auf Mobile kleinere Chunks und weniger Core-Jobs.
- Deferred Splash-Prewarm startet mobil erst über Idle/Timeout statt sofort im Menü.

## Betroffene Dateien
- `js/game/game.js`
- `js/game/game-settings.js`
- `js/game/run-state.js`
- `js/core/quality-profile.js`
- `js/render/render-profiles.js`
- `js/gfx/splash-gfx.js`
- `tools/phase75-mobile-menu-low-quality-boot-smoke.js`

## Import aus `BCBSDCR1.3.76_hud-bluebox-start-flicker-fix_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Blue-Box Removal / Tap-to-Start Flicker Fix

## Ursache: blaue Box hinter HUD-Boxes
Der HUD-Static-Cache zeichnete zusätzlich zu den einzelnen contour-only Panels noch einen großen cyan/blauen Rahmen über die gesamte obere HUD-Zone. Dieser globale Rahmen lag hinter den HUD-Boxen und wirkte wie eine blaue Hintergrundbox.

## Fix
- globale blaue Top-HUD-Box entfernt
- globale Telemetry-Rails hinter den Panels entfernt
- nur die einzelnen contour-only HUD-Boxen bleiben im Static-Cache
- Cache-Key hochgezogen, damit alte Cache-Inhalte sicher invalidieren

## Ursache: Tap-to-Start-Flackern
Der Tap-to-Start-Button nutzte im GAME-State den generischen `drawSciFiButton()`-Pfad mit animierten Shader-Overlay-Scanlines und Bloom-Puls. Dieser Effekt wurde vor Gameplaybeginn jedes Frame neu gepulst. Zusätzlich wurden für die Buttonposition raw `canvas.width/height` statt CSS/Layout-Koordinaten verwendet, was bei Mobile-DPR/Resize minimal springen konnte.

## Fix
- Startbutton nutzt jetzt `drawStableGameStartButton()` ohne animierte Scanlines
- Position und Größe kommen aus `getLayoutSize()` / CSS-Layout, nicht aus raw Canvas-Pixeln
- Hover bleibt sichtbar, aber statisch und ohne Flackern

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/render/render-overlays.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.77_vacmag-alpha-glow_patch_notes.md`

# BCBSDCR 1.3.84 – VAC-MAG Alpha / Particle Glow

## Änderungen
- VAC-MAG Whirlpool-Sprite mit ca. 50% mehr sichtbarer Alpha
- darunterliegende Flow-Field-Partikel mit stärkerem Glow versehen
- Glow-Radius der Foam-Samples erhöht
- Mid-/Outer-Glow der Foam-Samples verstärkt

## Betroffene Datei
- `js/gfx/fx-gfx.js`

## Import aus `BCBSDCR1.3.78_hud-static-fonts-vacmag-transparency_fix.md`

# BCBSDCR 1.3.84 – HUD Static Cache / Project Fonts / VAC-MAG Transparency Fix

## HUD
- HUD-Panelgrafik wird weiter als statischer Cache einmal vorgezeichnet
- jetzt werden auch die statischen Label + Icons in den Cache gebacken
- waehrend Gameplay werden nur noch Werte, Timer und LEDs live aktualisiert
- HUD verwendet jetzt die Projektfonts `Sport`, `Urban` und `Broken` statt Arial
- Referenzstil aus `symbiont_hud_canvas_only.zip` in die Cache-/Panelaufbereitung uebernommen

## VAC-MAG
- Ursache ermittelt: Die vorige Aenderung hat `mehr Alpha` irrtuemlich als `weniger transparent / deckender` umgesetzt
- gewuenscht war aber das Gegenteil: das Overlay sollte 50% transparenter werden
- Fix: Sprite-Overlay-Alpha gegenueber dem alten 0.58-Wert halbiert auf 0.29 * fade
- die darunterliegenden Flow-Field-Partikel behalten den staerkeren Glow

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/gfx/fx-gfx.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/phase77-vacmag-alpha-glow-smoke.js`
- `tools/phase78-hud-font-cache-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.79_hud-reference-outline-stage_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Reference Outline Alignment / Stage Label

## Ziel
Das prozedurale Cache-HUD sollte optisch deutlich naeher an das gesendete Referenzmodell ruecken – besonders bei den Outlines. Gleichzeitig sollte die HUD-Beschriftung `Level` zu `Stage` werden.

## Umsetzung
- prozedurales HUD weiter als Static-Cache beibehalten
- Outline-System naeher an die Referenz angeglichen:
  - Cut-Corner Panelpfad
  - dunkle Gasket-Aussenkontur
  - weiche Ghost-Outline
  - segmentierte Neon-Top-/Bottom-Rails
  - beveled Corner Pieces
  - gebrochene Side-Rails
  - innere Step-Contours
  - Micro-Traces / Symbiont-Details
  - Side-Node-Lights
- statische Labels und Icons bleiben im Cache
- dynamisch werden weiter nur Werte, Timer und LEDs aktualisiert
- `Level` im HUD auf `Stage` umgestellt

## Betroffene Dateien
- `js/render/render-hud.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase76-hud-bluebox-start-flicker-smoke.js`
- `tools/phase79-hud-reference-outline-stage-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.80_hud-glass-icons-upgrade-burst_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Glass Fill / Exact Reference Icons / Pod Upgrade Bubble / L1 Beam Burst

## Umgesetzt
- HUD-Boxen wieder mit Hintergrund versehen: nur 35% transparent (ca. 65% Opazitaet)
- HUD-Icons enger/exakter an das gesendete Referenzmodell angeglichen
- Weapon-Upgrade-Video-Bubble direkt auf dem Player-Pod positioniert
- Zoom/Canvas-Fokus bei Weapon-Upgrade auf Pod-Richtung gelegt
- Weapon Level 1 auf gruen leuchtende, langgezogene Kurz-Laserstoesse umgestellt
  - Beam-Laenge ca. 2x Pod-Breite

## Dateien
- `js/render/render-hud.js`
- `js/systems/drop-system.js`
- `js/systems/combat-system.js`
- `js/gfx/projectile-gfx.js`
- `js/data/weapon-data.js`
- `tools/phase74-hud-static-cache-contours-smoke.js`
- `tools/phase79-hud-reference-outline-stage-smoke.js`
- `tools/phase80-hud-icons-upgrade-burst-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.81_mobile-hud-lite-performance_patch_notes.md`

# BCBSDCR 1.3.84 – Mobile HUD Lite Performance

## Ursache
Auf Mobile war das HUD trotz LOW Quality zu teuer: das Desktop-/Referenz-HUD wurde auch auf Phones mit vielen Shadow-/Glow-Rails, Micro-Traces, sieben Drone-LEDs und einem fullscreen Static-Cache gerendert. Selbst wenn die Konturen gecached waren, musste pro Frame ein grosser Cache-Bereich geblittet werden und beim ersten Build entstanden hohe Spikes.

## Fix
- separate Mobile-HUD-Lite-Renderroute
- Mobile-HUD-Cache auf die obere HUD-Zone gecroppt statt fullscreen
- Mobile-HUD-Cache DPR auf 1 begrenzt
- Mobile nutzt weniger statische Panels: keine Revision-/Special-Panels im laufenden Mobile-HUD
- Drone-LED-Cluster auf Mobile entfernt; Drone-Wert bleibt im Drone-Panel
- mobile Panelzeichnung ohne teure Micro-Traces und ohne heavy shadow rails
- Live-Werte auf Mobile ohne Text-Stroke/Glow-Overhead

## Ergebnis
Das HUD bleibt sichtbar und lesbar, erzeugt aber auf Mobile deutlich weniger CPU/GPU-Last.

## Betroffene Datei
- `js/render/render-hud.js`

## Import aus `BCBSDCR1.3.82_hud-overlay-static-once_patch_notes.md`

# BCBSDCR 1.3.84 – HUD Static Overlay Once

## Ursache
Der HUD-Unterbau war zwar als Cache vorbereitet, wurde aber weiterhin jedes Frame per `drawImage` auf das Gameplay-Canvas geblittet. Dadurch lief der statische HUD-Anteil weiterhin im Framepfad.

## Fix
- statisches HUD-Artwork wird in ein separates DOM-Canvas-Overlay gezeichnet
- dieses Overlay wird nur neu gezeichnet, wenn sich der HUD-Cache-Key/Layout/DPR aendert
- im Gameplay-Loop werden nur noch dynamische HUD-Ausgaben aktualisiert:
  - Zahlen
  - Texte/Werte
  - Timer-Balken
  - LEDs
- dynamische Ausgaben laufen auf einem separaten transparenten Dynamic-HUD-Overlay
- HUD-Overlays werden ausserhalb aktivem Gameplay und im Pause-Menue ausgeblendet

## Betroffene Dateien
- `js/render/render-hud.js`
- `js/render/render-pipeline.js`
- `tools/phase82-hud-overlay-static-once-smoke.js`
- `tools/release-smoke.js`

## Import aus `BCBSDCR1.3.83_gameplay-audio-settings-fix_patch_notes.md`

# BCBSDCR 1.3.84 – Gameplay Audio Settings Fix

## Ursache
Die Settings-Slider wurden gespeichert und an `BCBSDCAudio` uebergeben, aber Gameplay-Audio lief nicht nur ueber die normalen Audio-Busse:

- BGM nutzt HTMLAudio und muss `master * music` direkt auf dem Element bekommen.
- Einige Gameplay-/Cinematic-Medien wurden als direkte `Audio`/`Video`-Elemente erstellt.
- Level-Intro-Videos nutzten nur `masterVolume` und hatten sogar eine Mindestlautstaerke von `0.05`; der Musik-Regler konnte sie dadurch nicht stumm schalten.
- Boss-Death-Audio hatte eine harte Lautstaerke `0.92` und ignorierte SFX-/Master-Settings.
- Bereits laufende HTMLAudio/Video-Elemente wurden bei Slider-Aenderung nicht neu skaliert.

## Fixes
- zentrale Effective-Volume-Helfer fuer Master, Musik und SFX
- HTMLAudio/Video-Media-Elemente werden bei Erstellung registriert
- Settings-Aenderungen aktualisieren aktive Media-Elemente sofort
- Level-Intro-/Parallax-Videos laufen jetzt als `music`-Media und respektieren `master * music` ohne Mindestlautstaerke
- Boss-Death-Audio laeuft jetzt als `sfx`-Media und respektiert `master * sfx`
- HTMLAudio-SFX-Fallback registriert seine Media-Elemente ebenfalls

## Betroffene Dateien
- `js/audio/audio-mix.js`
- `js/audio/sfx.js`
- `js/input/input.js`
- `js/systems/combat-system.js`
- `js/game/game-settings.js`
- `tools/phase83-gameplay-audio-settings-smoke.js`

## Import aus `BCBSDCR1.3.84_drone-durability-contact-damage_patch_notes.md`

# BCBSDCR 1.3.84 – Drone Durability / Contact Damage

## Änderung
- Kontakt-Schaden gegen Drohnen verdoppelt
- Drohnen-HP halbiert
- Boss-Kontakt-Schaden gegen Drohnen von `0.85` auf `1.70` erhöht

## Neue Werte
- ATK Drone: `hpMax 1.5`, `contactDamage 0.90`
- DEF Drone: `hpMax 2.5`, `contactDamage 0.70`
- Magnet Drone: `hpMax 2`, `contactDamage 0.76`
- Anti-Pest Drone: `hpMax 1.5`, `contactDamage 0.96`

## Betroffene Datei
- `js/systems/drone-system.js`

## Import aus `BCBSDCR1.3.86_mobile-safearea-manifest-socialfix_patch_notes.md`

# BCBSDCR 1.3.86 — Mobile Safe-Area, Manifest Fallback, Social/API/Audio Hotfix

## Ziel

Hotfix auf Basis von 1.3.85 für iOS/PWA-Fullscreen, Manifest-Auslieferung, Social-Polling-Fehler, WebAudio-Gesture-Gating und erwartbare Submit-Rejections.

## Änderungen

- `viewport-fit=cover` in allen Entry-Points beibehalten, passend zu `apple-mobile-web-app-status-bar-style=black-translucent`.
- Manifest-Link von `manifest.webmanifest` auf das statische `manifest.json` umgestellt, weil der Live-Fehler `Line: 1, column: 1` typischerweise auf HTML/404/PHP-Ausgabe statt JSON hinweist.
- `manifest.json` und `manifest.webmanifest` bleiben beide gültige JSON-Dateien ohne trailing comma.
- `.htaccess` setzt Manifest-Dateien auf `application/manifest+json` und `no-store`.
- Safe-Area-Inset-Verarbeitung bis in CSS-Variablen, Mobile-Fullscreen-Sync, UI-Layout, Dialoge, PlayRect, OverlayRect und Canvas-Resize integriert.
- `server/api.php/friends/list` und weitere lesende Social-Routen liefern im JSON-/Fallback-Betrieb leere, sichere Payloads statt HTTP 500; Production-SQL-Exceptions bei Social-GETs fallen ebenfalls auf diese sichere Antwort zurück.
- Same-Origin-POSTs werden in `server/security.php` anhand von `Origin`/`HTTP_HOST` akzeptiert, auch wenn `allowed_origins` auf Live-Domains beschränkt ist.
- `js/audio/audio-mix.js` erstellt/resumed den AudioContext erst in echter User-Aktivierung; Autocalls aus Gameplay-Systemen werden zurückgestellt.
- `js/services/api-client.js` sendet lokale/kurze Runs nicht mehr global und behandelt erwartbare Submit-Rejections als lokale Speicherung.
- `highscores/submit` liefert für lokale, fehlende, ungültige, abgelaufene oder anticheat-abgelehnte Runs `200` mit `accepted:false`, `localOnly:true`, statt erwartbare Clientfälle als 403-Netzwerkfehler zu loggen.
- Neue Smokes: `tools/manifest-installability-smoke.js`, `tools/social-fallback-smoke.js`.

## Validierung

```bash
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/manifest-installability-smoke.js
node tools/social-fallback-smoke.js
node tools/phase83-gameplay-audio-settings-smoke.js
node tools/run-submit-e2e-smoke.js
node tools/version-consistency-smoke.js
node tools/release-smoke.js
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
```

## Import aus `BCBSDCR1.3.87_pwa-audio-highscore-softsubmit_patch_notes.md`

# BCBSDCR 1.3.87 — PWA/Safe-Area, Audio-Gesture, Social-/Submit-Hotfix

## Ziel

Dieser Patch härtet die Punkte, die nach 1.3.85/1.3.86 im Browser auffällig waren:

- `manifest.webmanifest:1 Manifest: Line: 1, column: 1, Syntax error`
- iOS Fullscreen mit `black-translucent` ohne konsequentes `viewport-fit=cover`
- Safe-Area im HUD-/Canvas-Layout
- `server/api.php/friends/list` mit HTTP 500 bei fehlender SQL-Social-Schicht
- WebAudio-Warnung: `AudioContext was not allowed to start`
- `server/api.php/highscores/submit` mit HTTP 403 bei nicht global publishbaren Runs

## Änderungen

### Manifest / PWA

- Aktiver Manifest-Link in `index.html`, `index.debug.html` und `index.php` zeigt jetzt auf `manifest.json?v=BCBSDC2-1.3.87`.
- `manifest.json` und `manifest.webmanifest` sind statisches, trailing-comma-freies JSON.
- Beide Manifeste enthalten `id`, `scope`, `display=fullscreen`, `background_color=#000000`, `theme_color=#000000`, `orientation=any`, `version=1.3.87` und `x_client_version=BCBSDC2-1.3.87`.
- `.htaccess` erzwingt für Manifest-Dateien `application/manifest+json` und deaktiviert aggressives Manifest-Caching.

### iOS / Mobile Fullscreen / Safe-Area

- `viewport-fit=cover` in allen HTML/PHP-Einstiegspunkten ergänzt bzw. verifiziert.
- Safe-Area wird über CSS-Variablen `--bc-safe-top/right/bottom/left` und `visualViewport` synchronisiert.
- Canvas, PlayRect und Overlay/HUD-Rects berücksichtigen Safe-Area-Inset-Werte.
- PWA-/Standalone-Erkennung bleibt aktiv; native Fullscreen-Anfragen erfolgen nur aus User-Gestures.

### Social API

- Lesende Social-Routen wie `friends/list`, `messages/inbox`, `messages/outbox` und `messages/thread` liefern bei fehlender SQL-Social-Schicht sichere JSON-Fallbacks statt HTTP 500.
- Schreibende Social-Routen bleiben bei fehlender Social-Schicht als `503 social_unavailable` markiert.

### Audio

- WebAudio wird nicht mehr auf `visibilitychange` oder durch automatische SFX-Systemevents erzeugt/resumed.
- `AudioContext` wird nur nach echter User-Gesture erzeugt bzw. resumed.
- Auto-SFX werden vor dem Unlock gequeued statt Browser-Autoplay-Warnungen auszulösen.
- BGM-Start bricht auf Touch-/Mobile-Geräten sauber ab, bis eine echte User-Gesture vorliegt.

### Highscore Submit

- Nicht global publishbare Runs werden serverseitig als HTTP 200 JSON mit `accepted:false`, `published:false`, `localOnly:true` beantwortet.
- Client queued solche Scores lokal statt den Fehlerpfad als harten Submit-Fehler zu behandeln.
- Ungültige/verbrauchte/abgelaufene Run-Tokens bleiben nicht global publishbar, verursachen aber keinen roten 403-Browser-Log mehr für erwartbare Offline-/Local-Fälle.

## Validierung

Ausgeführt und bestanden:

```txt
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/manifest-installability-smoke.js
node tools/audio-highscore-regression-smoke.js
node tools/social-fallback-smoke.js
node tools/version-consistency-smoke.js
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
node tools/runtime-js-error-smoke.js
node tools/phase75-mobile-menu-low-quality-boot-smoke.js
node tools/phase82-hud-overlay-static-once-smoke.js
node tools/phase84-drone-durability-smoke.js
node tools/phase66-vacmag-flowfield-smoke.js
node tools/release-smoke.js
```

Lokaler PHP-Smoke:

```txt
GET /manifest.json                                  -> JSON, version 1.3.87, display fullscreen
GET /manifest.webmanifest                           -> JSON body begins with {
GET /server/api.php/friends/list                    -> HTTP 200, safe empty social fallback
POST /server/api.php/highscores/submit localOnly    -> HTTP 200, accepted:false, localOnly:true
```

## Import aus `BCBSDCR1.3.88_system-stability-dpr-lifecycle-routes_patch_notes.md`

# BCBSDCR 1.3.89 — System Stability Hotfix

Datum: 2026-05-25  
Client-Version: BCBSDC2-1.3.89

## Schwerpunkt

Dieser Hotfix stabilisiert das Spiel als Gesamtsystem: Render-DPR, Frame-Lifecycle, Mobile/Safe-Area-Layout, Debug-Diagnose und Serverroute-Parität.

## Änderungen

- `src/version.js` und `js/config/config-build.js` auf `1.3.89 / BCBSDC2-1.3.89` gehoben.
- Zentraler DPR-Frame-State in `js/render/render-context.js` ergänzt:
  - physischer Canvas-Reset für Clears,
  - anschließende Wiederherstellung des DPR-Transforms,
  - logische Canvas-Metriken für Debug/HUD.
- `js/render/render-pipeline.js` nutzt `resetMainCanvasState()` statt den DPR-Transform pro Frame dauerhaft zu verlieren.
- Wichtige Screen-/Gameplay-/Overlay-Pfade nutzen logische Canvasgrößen statt physische Pixelgrößen.
- `js/core/game-loop-core.js` delegiert `beginFrame` an `GameCore`; Quality/VFX-BeginFrame laufen nur noch im Legacy-Fallback.
- `js/core/mobile-fullscreen.js` exportiert `snapshot()`/`getState()` für read-only Layoutzugriff.
- `js/render/render-layout.js` und `js/game/run-state.js` lesen Mobile-Fullscreen/Safe-Area-Snapshots und rufen im Render-/Layoutpfad kein mutierendes `sync()` mehr auf.
- `js/core/build-diagnostics.js` ergänzt Runtime-Snapshot für Debug-Overlay.
- `js/debug/debug-overlay.js` zeigt Version, Client-Version, Build-Hash, Git-/ZIP-Hash, API-Modus/-Status und Manifest-Link.
- `js/services/api-client.js` exportiert `getDebugInfo()` und merkt Backend-/Storage-/Version-Metadaten.
- `tools/server-route-parity-smoke.js` prüft SQL-/JSON-Parität für Sessions, Runs, Highscore-Submit/Run-Ende und Friends-List.
- `tools/system-stability-1388-smoke.js` schützt die neuen DPR-/Lifecycle-/Snapshot-/Debug-Diagnose-Verdrahtungen.

## Validierung

Bestanden:

```bash
find src js tools -name '*.js' -print0 | xargs -0 -n1 node --check
find . -name '*.php' -print0 | xargs -0 -n1 php -l
python3 -m json.tool manifest.json
python3 -m json.tool manifest.webmanifest
node tools/version-consistency-smoke.js
node tools/manifest-installability-smoke.js
node tools/server-route-parity-smoke.js
node tools/system-stability-1388-smoke.js
node tools/release-smoke.js
```

## Import aus `BCBSDCR1.3.91_tutorial-scrollbar-layout-fix_patch_notes.md`

# BCBSDCR 1.3.91 — Tutorial Scrollbar Layout Fix

## Fokus

Die Scrollleisten der Anleitungs-/Tutorial-Detailseiten werden nicht mehr innerhalb der Text- und Detailbox-Fläche gezeichnet. Detail-Popups sind auf Desktop breiter, Scrollleisten sitzen im rechten Dialog-/Panelrand und die Scroll-Hitbereiche bleiben für Wheel/Drag erhalten.

## Änderungen

- `drawScrollBar()` unterstützt `scrollbarOutside`, `scrollbarOutsideGap`, `scrollbarWidth` und `scrollbarMaxX`.
- Tutorial-Hub verschiebt die Scrollbar in die rechte Paddingzone, ohne Karten-/Briefingboxen zu überdecken.
- Tutorial-Detailpopup nutzt auf Desktop bis zu 900px Breite und bis zu 580px Höhe.
- Popup-Feldboxen und Textbereiche bleiben vollständig scrollbarfrei; die Scrollbar wird außerhalb der Clip-/Contentfläche gezeichnet.
- Scroll-Hitbereiche speichern ein separates `contentRect`, damit Input-Routing und Sichtbereich sauber getrennt bleiben.
- Neuer Regression-Smoke: `tools/tutorial-scrollbar-layout-smoke.js`.

## Validierung

- `node tools/tutorial-scrollbar-layout-smoke.js`
- `node tools/version-consistency-smoke.js`
- `node tools/manifest-installability-smoke.js`
- `node tools/release-smoke.js`
- JS/PHP/Manifest-Syntaxchecks

## Import aus `BCBSDCR1.3.92_ios-fullscreen-audio-podrange_patch_notes.md`

# BCBSDCR 1.3.93 — iPhone Fullscreen, Audio Unlock und Pod-Randfreiheit

Stand: 2026-05-25

## Schwerpunkt

Dieser Hotfix adressiert drei gekoppelte Mobile-/Gameplay-Probleme:

1. iPhone 15/iOS aktiviert keinen echten Browser-Fullscreen zuverlässig.
2. Soundeffekte starten auf Mobile nicht, wenn der AudioContext zu spät oder ohne echte User-Geste erzeugt/resumed wird.
3. Der Player-Pod konnte auf Mobile und Desktop nicht weit genug bis an den linken/rechten Rand bewegt werden.

## Änderungen

- `BCBSDCMobileFullscreen` nutzt auf Apple-Touch-Geräten beim ersten Touch eine fixed PWA-/Fullscreen-Shell und behandelt diesen Zustand als fullscreen-like Erfolg.
- `system.userGesture` transportiert jetzt den originalen trusted Input-Event bis zum Audio-Unlock.
- Audio erzeugt/resumed den WebAudio-Kontext synchron im EventBus-Gesture-Pfad und primed iOS mit einem lautlosen Kurzbuffer.
- Input feuert Touch-/Pointer-/Start-Gesten früher: `touchstart`, `pointerdown`, Intro-Start und Game-Start stoßen Audio-Unlock und Fullscreen-Shell sofort an.
- SFX werden bis zum Unlock gequeued; nach erfolgreichem Unlock wird die Queue geflusht.
- Pod-Clamping wurde erweitert: `podEdgeHalfFactor: 0` plus Overflow-Ranges lassen den Pod deutlich weiter links/rechts fahren, mit Safe-Area als harter Grenze.
- Touch-Mapping nutzt denselben erweiterten Edge-Bereich wie die GameLoop-Klemmung.

## Neue Regression

- `tools/mobile-ios-audio-fullscreen-podedge-1392-smoke.js`

## Buildmarker

```txt
VERSION:          1.3.93
CLIENT_VERSION:   BCBSDC2-1.3.98
SOURCE_VERSION:   1.3.91
PREVIOUS_VERSION: 1.3.91
BUILD_CHANNEL:    mobile-ios-fullscreen-audio-podrange
BUILD_HASH:       bcbsdc-1.3.93-iosaudio-podrange-acb4e29
GIT_HASH:         zip-source-acb4e2928e8771a
```

## Import aus `BCBSDCR1.3.93_arcade-variants-device-leaderboards_patch_notes.md`

# BCBSDCR 1.3.93 — Arcade-Varianten + Device-Highscores

## Schwerpunkt

Arcade wurde in drei Varianten aufgeteilt und Score-Buckets sind jetzt nach Arcade-Variante und Device-Klasse getrennt.

## Neue Arcade-Varianten

- **Classic**: bisheriger Arcade-Modus mit Buds, Items, Waffen, Drones und Enemys.
- **Bud Bunker**: Bud-/Item-Fokus. Keine Enemy-Spawns, keine Weapon-Drops, keine Drone-Drops; aktive Waffen/Drones werden zur Laufzeit entfernt.
- **Bug Hunter**: Enemy-only. Keine Bud-/Item-Drops, keine Weapon-/Drone-Drops; Start mit Waffe Level 1, früherer Enemy-Start und aggressivere Enemy-Cadence.

## Score-Buckets

Separate Highscore-Modi:

- `classic_desktop`
- `classic_mobile`
- `bud_bunker_desktop`
- `bud_bunker_mobile`
- `bug_hunter_desktop`
- `bug_hunter_mobile`

## Technische Änderungen

- `js/game/arcade-variants.js` ergänzt als zentrale Arcade-Mode-Policy.
- Play-Menü zeigt Classic, Bud Bunker und Bug Hunter.
- Run-Start, Anticheat-Submit und API-Start nutzen den Device-/Mode-Score-Bucket.
- Hall of Flame lädt und rendert sechs separate Arcade-Toplisten.
- Spawn-System filtert Drops/Enemies nach Arcade-Variante.
- Bud Bunker verhindert Waffen-/Projectile-/Drone-Runtime.
- Bug Hunter verhindert Drops und startet mit Waffe Level 1.
- Server-Allowed-Modes um die sechs Score-Buckets erweitert.
- Release-Smoke um Arcade-Variant-/Device-Leaderboard-Guard erweitert.

## Buildmarker

- VERSION: `1.3.93`
- CLIENT_VERSION: `BCBSDC2-1.3.98`
- SOURCE_VERSION: `1.3.92`
- BUILD_CHANNEL: `arcade-variants-device-leaderboards`

## Import aus `BCBSDCR1.3.94_bud-bunker-no-shield_patch_notes.md`

# BCBSDCR 1.3.98 — Bud Bunker / No-Shield Hotfix

- Bud Hunter wurde sichtbar und kanonisch zu **Bud Bunker** umbenannt.
- Neue Score-Buckets: `bud_bunker_desktop` und `bud_bunker_mobile`.
- Alte `bud_hunter`-Aliases und Server-Modes bleiben als Kompatibilitaet fuer alte Queues/Links erlaubt.
- Bud Bunker blockiert jetzt Shield-Drops zusaetzlich zu Weapon-/Drone-Drops und Enemy-Spawns.
- Hall of Flame, Play-Menue, Arcade-Variant-Regeln, Server-Allowed-Modes und Regression-Smokes wurden aktualisiert.

## Import aus `BCBSDCR1.3.95_backend-sql-integrity_patch_notes.md`

# BCBSDCR 1.3.98 — Backend-/SQL-Integritäts-Hotfix

## Ziel

Systemweite Prüfung und Härtung des Backend-/SQL-Parts ohne kompletten SQL-Rebuild.

## Wichtige Änderungen

- Neue zentrale Score-Mode-Registry `server/modes.php`.
- Legacy-Bud-Hunter-Buckets werden serverseitig zu Bud Bunker normalisiert.
- Run-Start, Score-Submit, SQL-Highscore-Toplisten und JSON-Highscore-Toplisten nutzen dieselbe Canonicalization.
- `scoreDevice`/`deviceType` steuert Mobile/Desktop-Bucket-Inferenz bei generischen Arcade-Eingängen.
- `sql/000_install_all.sql` korrigiert die Installationsreihenfolge: Views laufen jetzt nach allen relevanten Tabellen-/Spaltenmigrationen.
- `015_admin_messaging_moderator.sql` und `016_backend_sql_integrity_1395.sql` sind Teil der canonical install chain.
- `006_bot_protection_and_cleanup.sql` und `008_accounts.sql` verwenden MySQL-/MariaDB-kompatible Helper-Prozeduren statt `ALTER ... ADD COLUMN IF NOT EXISTS`.
- Neue SQL-Migration `016_backend_sql_integrity_1395.sql`:
  - `schema_migrations`
  - Migration `bud_hunter_desktop/mobile` → `bud_bunker_desktop/mobile`
  - `v_top_highscores_arcade_buckets`
  - `v_backend_route_mode_health`
- `server/install-check.php` und `tools/sql-schema-doctor.php` prüfen die neuen Tabellen-/View-/Schema-Marker.
- Neuer Smoke: `tools/arcade-submenu-ui-1395-smoke.js`.

## Upgrade-Hinweis SQL

Kein Drop/Rebuild nötig. Für bestehende SQL-Installationen reicht:

```sql
SOURCE 016_backend_sql_integrity_1395.sql;
SOURCE 005_views.sql;
```

Oder vollständig:

```bash
cd sql
mysql -u USER -p < 000_install_all.sql
```

## Validierung

```bash
node tools/arcade-submenu-ui-1395-smoke.js
node tools/release-smoke.js
php server/install-check.php
BCBSDC_STORAGE_DRIVER=sql php tools/sql-schema-doctor.php
```

## Import aus `BCBSDCR1.3.96_arcade-submenu-ui_patch_notes.md`

# BCBSDCR 1.3.98 — Arcade-Submenü-UI-Hotfix

## Ziel

Das Play-Menü soll die Arcade-Varianten nicht direkt anzeigen. Stattdessen gibt es im Play-Menü einen einzelnen `ARCADE`-Eintrag. Dieser öffnet ein eigenes Arcade-Submenü mit:

- `CLASSIC`
- `BUD BUNKER`
- `BUG HUNTER`

## Geändert

- `js/config/config-ui.js`: Play-Menü auf `ARCADE` reduziert und neues `submenus.arcade` ergänzt.
- `js/input/input-menu-router.js`: `arcade` wird als Submenü-Key normalisiert und Legacy-Variant-Keys bleiben kompatibel.
- `js/input/input-pointer-router.js`: Back aus dem Arcade-Submenü führt zurück ins Play-Menü.
- `js/config/config.generated.js`: generierter ARCADE-Button zeigt ebenfalls auf `submenu:arcade`.
- `tools/arcade-submenu-ui-1396-smoke.js`: neuer Regression-Smoke.

## Nicht geändert

- Score-Buckets bleiben unverändert: `classic_*`, `bud_bunker_*`, `bug_hunter_*`.
- Runtime-Mode-Keys bleiben unverändert: `arcade_classic`, `arcade_bud_bunker`, `arcade_bug_hunter`.
- Backend-/SQL-Änderungen aus 1.3.95 bleiben enthalten.

## Import aus `BCBSDCR1.4.0_hud-timer-overlap-fix_patch_notes.md`

# BCBSDCR 1.4.0 - HUD-Timer-Overlap-Fix

Build: BCBSDC2-1.4.0
Datum: 2026-05-25

## Fokus

Der 1.4.0-Build repariert die Überlagerung der Weapon-/Downgrade-Timer-Bar im HUD.

## Änderungen

- `js/render/hud/hud-main.js` stabilisiert die Timer-Bar direkt an der Weapon-Box.
- Die Timer-Bar wird kleiner gerendert und vor benachbarten HUD-Reihen geklemmt.
- Das separate statische Timer-Mount-Panel wurde entfernt.
- Sichtbar bleiben kompakte dynamische Rails/Füllbalken.
- Regression-Smoke: `tools/hud-timer-overlap-1400-smoke.js`.

## Validierung

- JS-Syntaxprüfung bestanden.
- PHP-Syntaxprüfung bestanden.
- Manifest-Syntaxprüfung bestanden.
- Release-Smoke bestanden.

## Import aus `BCBSDCR1.4.1_pwa-community-offline_patch_notes.md`

# BCBSDCR 1.4.1 - PWA / Community Release Candidate

- Share-Score-Screen with Scorecard PNG, Web Share and Clipboard fallbacks.
- Daily Challenge Seed hooks for Daily Bud Bunker / Daily Bug Hunter and weekly Classic Storm context.
- Arcade submenu mode explanations.
- First-run mini tutorial in Anleitung.
- Verified/local score status kept visible.
- Mode colors/SFX for Bud Bunker and Bug Hunter.
- Service worker with versioned cache, update overlay, offline shell, API network-first, static cache-first and cache clear/debug buttons.

Build: BCBSDC2-1.4.1

## Import aus `BCBSDCR1.4.2_documentation-full-sync_patch_notes.md`

# BCBSDCR 1.4.2 - Documentation Full Sync

Build: BCBSDC2-1.4.2
Datum: 2026-05-25

## Fokus

Der 1.4.2-Build bringt die Projektdokumentation systemweit auf den aktuellen technischen Stand. Ziel war nicht neues Gameplay, sondern eine vollständige Dokumentations- und Integritätsrunde über README, Installation, Changelog, Security, Architecture, API, SQL, Runtime-Diagnose, FODS und File-Inventar.

## Änderungen

- `docs/CHANGELOG.md` vollständig neu synchronisiert und mit allen vorhandenen `BCBSDCR*.md`-Patchnotes importiert.
- Fehlender Abschnitt `1.4.0 — HUD-Timer-Overlap-Fix` ergänzt.
- `docs/INSTALLATION.md` ausführlich neu aufgebaut: lokale Installation, PWA, Service Worker, SQL, File-Storage, Migration, Update, Cache-Clear, Diagnose und Deployment-Checks.
- `docs/API.md`, `docs/SECURITY.md`, `docs/ARCHITECTURE.md`, `docs/GAMEPLAY.md`, `docs/PRELOAD_AND_ASSETS.md`, `docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md`, `docs/OPTIMIZATION_AUDIT.md` aktualisiert.
- `sql/README.md` auf SQL-Stand 1.4.2 gebracht.
- FODS `docs/BCBSDC2_0.0502_Spielsystem_Einzellisten.fods` um 1.4.2-Revisions-/Dokumentationssheet fortgeführt.
- Neue `docs/DOCUMENTATION_AUDIT.md` mit Primärdokumentationsstatus.
- Neue `docs/PROJECT_FILE_INVENTORY.md` mit jedem Projektfile, Größe und SHA-256-Kurzfingerprint.
- Neuer Guard `tools/documentation-sync-142-smoke.js`.

## Validierung

- Alle Markdown-Primärdocs wurden auf Version 1.4.2 geprüft.
- Alle Patchnotes wurden im Changelog referenziert/importiert.
- FODS enthält einen 1.4.2-Eintrag.
- Manifest, JS, PHP und ZIP-Integrität wurden erneut geprüft.

## Import aus `BCBSDCR1.4.3_spin-arcade-hud-profile_patch_notes.md`

# BCBSDCR 1.4.3 - Spin / Arcade / HUD / Profile Hotfix

Build: BCBSDC2-1.4.3
Datum: 2026-05-25

## Änderungen

- Daily Spin: Dreieck wurde durch einen festen Clicker-/Zeiger ersetzt, der in das Wheel zeigt.
- Daily Spin: Segmentwechsel erzeugen ein leichtes Click-SFX, solange das Wheel dreht.
- Arcade-Untermenü: Modusbeschreibungen werden als Hover-/Hit-Tooltip angezeigt statt dauerhaft Text unter Buttons zu überlagern.
- Arcade-Untermenü: Button-Abstände für Classic, Bud Bunker und Bug Hunter entschärft.
- Bud Bunker: Schwierigkeitskurve steigt schneller.
- Bug Hunter: Schwierigkeitskurve und Gegnerdruck steigen schneller.
- HUD: Weapon-Timer rot und Downgrade-Timer blau auf einer gemeinsamen zweiten HUD-Leiste mit voller Breite.
- Profil: LOGOUT-Button ergänzt, um das aktive Profil zu wechseln, ohne lokale Profile zu löschen.

## Validierung

- JS/PHP-Syntax, Manifest-JSON, Release-Smoke und neuer 1.4.3-Smoke wurden ausgeführt.

## Import aus `BCBSDCR1.4.4_arcade-tooltip-exact-copy_patch_notes.md`

# BCBSDCR 1.4.7 - Arcade Tooltip Exact Copy Hotfix

Build: BCBSDC2-1.4.7
Datum: 2026-05-25

## Fokus

Die Arcade-Submenü-Tooltips wurden exakt auf die vorgegebenen Moduszeilen und Beschreibungen gesetzt.

## Änderungen

- Tooltip-Titelzeile zeigt jetzt den Modusnamen separat:
  - CLASSIC
  - BUD BUNKER
  - BUG HUNTER
- Tooltip-Beschreibung wird darunter separat gezeichnet:
  - Alles zählt. Sammeln, überleben, eskalieren.
  - Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle.
  - Nur Kills. Starte bewaffnet. Überlebe die Wellen.
- Tooltip-Boxen wurden höher und breiter ausgelegt, damit Titel und Beschreibung nicht in Buttons laufen.
- Neuer Regression-Smoke: `tools/arcade-tooltip-exact-144-smoke.js`.

## Validierung

- `arcade-tooltip-exact-144-smoke ok`
- `version-consistency ok: 1.4.7 / BCBSDC2-1.4.7`
- `manifest-installability-smoke ok`
- `release-smoke ok`
- JS-/PHP-Syntaxprüfung ok
- Manifest JSON ok

## Import aus `BCBSDCR1.4.5_settings-dialog-layout_patch_notes.md`

# BCBSDCR 1.4.5 - Settings Dialog Layout Hotfix

Build: BCBSDC2-1.4.5
Datum: 2026-05-25

## Fokus

Der Audio-/Video-Einstellungsdialog wurde vergrößert und die Scrollbar-Logik gehärtet. Scrollbars erscheinen nur noch bei echtem Inhaltsüberlauf und liegen außerhalb der Contentfläche, damit Slider, Buttons und Benchmark-Text nicht überlagert werden.

## Änderungen

- `js/gfx/screen-settings-gfx.js` vergrößert Settings-Panels und content area.
- Audio-/Video-Dialog nutzt mehr Breite und Höhe auf Desktop/Tablet.
- Scrollbar wird nur bei `maxScroll > 2` gezeichnet.
- Scrollbar wird per `scrollbarOutside` rechts in den Dialogrand gelegt.
- Gamepad-Select-Scrollarea nutzt dieselbe Overflow-only-Regel.
- Neuer Regression-Smoke: `tools/settings-dialog-layout-145-smoke.js`.

## Import aus `BCBSDCR1.4.6_profile-logout-bind-settings_patch_notes.md`

# BCBSDCR 1.4.6 - Profile Logout / Bind / Settings Integration Hotfix

Build: BCBSDC2-1.4.6  
Base package: BCBSDCR1.4.5_settings-dialog-layout

## Änderungen

- `LOGOUT` auf der Player-Stats/Profile-Seite ist jetzt vollständig an den Pointer-Router angebunden.
- Logout ruft serverseitig `BCBSDC_API.logoutAccount()` auf, widerruft die Session und markiert den Account offline, sofern Backend erreichbar ist.
- Auch bei Offline-/Timeout-Fällen wird die lokale aktive Session sauber entfernt, damit der Spieler nicht im Client hängen bleibt.
- Lokale Profile, `Player`, Social-View und Public-Profile-View werden nach Logout konsistent zurückgesetzt.
- Bind-/Login-Fluss bleibt getrennt und korrekt:
  - ungebundene lokale Profile werden per `E-Mail + Passwort` gebunden,
  - Login unterstützt weiterhin `Playernick oder E-Mail + Passwort`, da das SQL-Runtime-Lookup `player_name`, `display_name` und `email_hash` unterstützt.
- Audio-/Video-Einstellungsseite wurde in einen vollwertigen Desktop-Zweispaltenaufbau mit getrennten Bereichen `AUDIO` und `VIDEO` umgebaut; Mobile bleibt gestapelt und scrollbar nur bei echtem Overflow.
- Neuer Regression-Smoke: `tools/profile-account-logout-settings-145-smoke.js`.
- `tools/release-smoke.js` führt den neuen Guard vor der bestehenden Release-Suite aus.

## Geänderte Dateien

- `js/input/input-profile-router.js`
- `js/input/input-pointer-router.js`
- `js/gfx/screen-settings-gfx.js`
- `tools/profile-account-logout-settings-145-smoke.js`
- `tools/release-smoke.js`

## Prüfung

- `node tools/profile-account-logout-settings-145-smoke.js` OK
- `node tools/release-smoke.js` OK
- PHP-Lint über `server/`, `index.php` und `tools/*.php` OK
- Direkte Syntaxchecks der geänderten JS-Dateien OK

## Import aus `BCBSDCR1.4.7_arcade-tutorial-button_patch_notes.md`

# BCBSDCR1.4.7 – Arcade Tutorial Button Patch

Build: BCBSDC2-1.4.7

## Änderung

- Das Arcade-Untermenü zeigt jetzt einen separaten `TUTORIAL`-Button direkt unter `CLASSIC`, `BUD BUNKER` und `BUG HUNTER`.
- Der Button startet `mode:arcade_tutorial` über denselben Profil-/Run-Startpfad wie die anderen Arcade-Modi.
- `arcade_tutorial` ist als eigene Arcade-Variante registriert und nutzt einen entschärften Trainingslauf mit niedrigerem Gegnerdruck.
- Server-Mode-Normalisierung akzeptiert `arcade_tutorial`, `tutorial_desktop` und `tutorial_mobile`, damit Backend-Run-Start und Score-Payloads nicht auf unbekannte Modi fallen.

## Prüfungen

- `node tools/arcade-tutorial-button-145-smoke.js`
- `node tools/release-smoke.js`
- `node --check js/config/config-ui.js`
- `node --check js/game/arcade-variants.js`
- `node --check js/input/input-menu-router.js`
- `php -l server/modes.php`

## Import aus `BCBSDCR1.4.8_tutorial-focus-freeze_patch_notes.md`

# BCBSDCR1.4.8 – Tutorial Focus Freeze

Build: BCBSDC2-1.4.8
Source: BCBSDCR1.4.7_arcade-tutorial-button-version-corrected.zip

## Änderungen

- `arcade_tutorial` besitzt jetzt einen Runtime-Tutorial-Fokus für neu auftauchende Drops, Items und Gegner.
- Bei einem erstmals erkannten erklärbaren Objekt wird die Gameplay-Simulation eingefroren.
- Das Objekt wird zentriert, vergrößert und mit Glow gerendert.
- Direkt darunter erscheint eine Textbox mit Titel, Erklärung und Weiter-Hinweis.
- Klick, Tap oder Taste quittiert die Erklärung und setzt das Gameplay fort.
- Die Erklärung ist pro Run/Objekttyp nur einmal aktiv, damit der Tutoriallauf nicht permanent unterbrochen wird.

## Dateien

- `js/game/tutorial-focus.js`
- `js/game/game-loop.js`
- `js/render/render-gameplay.js`
- `js/boot/loader-manifest.js`
- `src/version.js`
- `js/config/config-build.js`
- `service-worker.js`
- `manifest.json`
- `manifest.webmanifest`
- `README.md`
- `docs/CHANGELOG.md`
- `tools/tutorial-focus-freeze-148-smoke.js`

## Prüfung

- `node tools/tutorial-focus-freeze-148-smoke.js`
- `node tools/version-consistency-smoke.js`
- `node --check js/game/tutorial-focus.js`
- `node --check js/game/game-loop.js`
- `node --check js/render/render-gameplay.js`

## Import aus `BCBSDCR1.4.9_password-only-bind_patch_notes.md`

# BCBSDCR1.4.9 – Password-Only Bind

Build: BCBSDC2-1.4.9  
Basis: BCBSDCR1.4.8 Tutorial Focus Freeze

## Ziel

Der Bind-Flow sollte nicht nur E-Mail + Passwort können. Lokale, bisher ungebundene Profile müssen auch direkt über Playername plus interne `#xxxx`-Kennung mit einem Passwort gebunden werden können. E-Mail + Passwort bleibt als alternative Bind-Variante erhalten.

## Änderungen

- Bind-Dialog mit zwei expliziten Modi:
  - `PLAYER#TAG + PASS`
  - `E-MAIL + PASS`
- Password-only Bind nutzt das ausgewählte lokale Profil mit `playerName` + `playerTag`.
- Server bindet Password-only Accounts sofort aktiv und erzeugt eine Session.
- E-Mail-Bind nutzt weiterhin Aktivierungscode und bestehende Verify-Strecke.
- Login-Suche akzeptiert E-Mail, Playername, Displayname und kompakte `Player#Tag`-Kennungen.
- DOM-/Canvas-Input-Routing berücksichtigt den aktuell gewählten Bind-Modus.

## Geänderte Kernbereiche

- `js/input/input-profile-router.js`
- `js/input/input-pointer-router.js`
- `js/input/dom-inputs.js`
- `js/input/keyboard-input.js`
- `js/gfx/screen-profile-gfx.js`
- `js/ui/dialogs.js`
- `server/sql_runtime/accounts.php`
- `server/storage.php`
- `tools/password-only-bind-149-smoke.js`

## Prüfung

- `node tools/password-only-bind-149-smoke.js`
- `node tools/version-consistency-smoke.js`
- `node tools/release-smoke.js`
- `node --check` auf geänderten JS-Dateien
- `php -l` auf geänderten PHP-Dateien

## Import aus `BCBSDCR1.5.0_mobile-menu-overflow-tutorial-tooltips_patch_notes.md`

# BCBSDCR1.5.0 – Mobile Menu Overflow / Tutorial Flow / Tooltips

## Ziel

Hotfix auf Basis von 1.4.9. Fokus: fehlerfreie mobile Menüoptik, korrekte Arcade-Tooltips, verbesserter Tutorial-Erklärfluss und klare Anleitung für mobile Fullscreen-Nutzung.

## Änderungen

- `js/render/render-fx.js`
  - Sci-Fi-Button-Texte skalieren mobil defensiv herunter.
  - Lange Labels werden bei Bedarf zweizeilig gesetzt oder ellipsisiert.
  - Text bleibt innerhalb des Button-Innenbereichs.

- `js/game/arcade-variants.js`
  - `mode:`-/`submenu:`-Präfixe werden vor der Arcade-Variant-Auflösung entfernt.
  - `mode:arcade_bud_bunker`, `mode:arcade_bug_hunter` und `mode:arcade_tutorial` zeigen dadurch nicht mehr irrtümlich den Classic-Tooltip.

- `js/render/render-menu-screens.js`
  - Arcade-Tooltips nutzen responsive Box-Breiten.
  - Beschreibungstexte werden auf Mobile mehrzeilig gewrappt.
  - Tooltip-Position wird gegen Canvas- und Backbutton-Überlauf geklemmt.

- `js/game/tutorial-focus.js`
  - Neue Drops/Items/Enemies fallen sichtbar in den Screen.
  - Langsamer 3-Sekunden-Zoom auf das zentrierte Objekt.
  - Erklärungspopup erscheint erst nach Abschluss des Zooms.
  - Popup-Texte werden gewrappt und gegen Überlauf begrenzt.

- Dokumentation
  - README und Installation enthalten den Hinweis: Website öffnen → Teilen → Zum Home-Bildschirm → App-Symbol starten, um die mobile Fullscreen-/Standalone-Version zu nutzen.

## Validierung

- Neuer Smoke: `tools/mobile-menu-tutorial-tooltips-150-smoke.js`
- Version: `1.5.0 / BCBSDC2-1.5.0`
- Build-Channel: `mobile-menu-overflow-tutorial-tooltips`

## Import aus `BCBSDCR1.5.1_mobile-profile-entry-fx-detailpages_patch_notes.md`

# BCBSDCR1.5.1 – Mobile Profile Entry / Detail Close / Menu-FX Lock

## Zweck

Dieser Patch korrigiert die in 1.5.0 noch fehlerhafte Mobile-Optik und die mobile Profil-Einstiegslogik.

## Änderungen

- Profil-Dialog-Buttons auf Mobile gestapelt und vollbreit gesetzt, damit `CREATE & SELECT`, `CREATE NEW PLAYER` und `LOGIN` nicht mehr überlaufen.
- Null-Profil-Fall geändert: Wenn lokal noch kein Player vorhanden ist, wird nicht direkt in die Erstellung gesprungen, sondern ein Auswahl-/Einstiegsdialog mit `LOGIN` und `CREATE NEW PLAYER` angezeigt.
- Login-Hinweis präzisiert: Login per E-Mail oder Player-Nickname plus Passwort.
- Tutorial-/Anleitungs-Detailpopup erhält einen geometrischen Touch-Fallback für `X/CLOSE`, damit der Close-Button auch ohne stabilen Hover-/Down-State funktioniert.
- Mobile-Menü-FX sind grundsätzlich deaktiviert. Mobile Klick-/Hover-/Fall-FX werden nicht mehr gestartet; vorhandene Ghost-FX werden entfernt.
- Settings zeigt Mobile-Menü-FX als `MENU FX: OFF (MOBILE)` und toggelt sie auf Mobile nicht mehr aktiv.

## Prüfung

- Syntaxchecks für geänderte JS-Dateien.
- Neuer Smoke-Test `tools/mobile-profile-entry-fx-151-smoke.js`.
- Release-Smoke.

## Import aus `BCBSDCR1.5.2_bound-profile-login-tutorial-nameguard_patch_notes.md`

# BCBSDCR1.5.2 – Bound Profile Login / Tutorial Focus / Name Guard

## Inhalt

- Gebundene lokale Profile dürfen beim Auswählen nicht mehr direkt als aktiver Spieler starten.
- Bei lokal vorhandenen, aber gebundenen Profilen wird eine Passwortabfrage geöffnet.
- Der Login wird mit `Player#Tag` vorausgefüllt und läuft nur über den Server-Account-Login.
- `startWithSelectedProfile()` enthält zusätzlich eine Sicherheitsbremse, damit kein UI-/Pointer-Bypass gebundene Profile lokal starten kann.
- SQL-Profil-Sync blockiert gebundene Profile ohne gültige nicht-Gast-Session desselben Accounts.
- Neue lokale Profilnamen werden exakt gegen bereits vorhandene lokale Namen geprüft; bei exakter Schreibweise erscheint `Name bereits vergeben!`.
- SQL-Create-Guard blockiert exakte Namensduplikate in `players` und `accounts` ebenfalls mit `duplicate_name`.
- Tutorial-Fokus: erklärbare Items/Drops/Enemies fallen erst sichtbar bis ca. 40% Richtung Bildschirmmitte, danach folgt der 3s-Zoom-in und erst danach das Erklärungspopup.

## Prüfung

- `node tools/bound-profile-login-tutorial-nameguard-152-smoke.js`
- `node tools/version-consistency-smoke.js`
- `node tools/release-smoke.js`
- JS-Syntaxcheck über `src`, `js`, `tools`
- PHP-Lint über `server` und `index.php`

## Import aus `BCBSDCR1.5.3_nickname-login-fullscreen-guard_patch_notes.md`

# BCBSDCR1.5.5 – Nickname Login / Fullscreen Guard

## Problem

Login per reinem Player-Nickname ohne interne `#xxxx`-Kennung konnte trotz richtigem Passwort mit `401 Unauthorized` fehlschlagen. Die Ursache war eine serverseitige Ersttreffer-Logik: Bei Namenskollisionen oder auseinanderlaufendem Account-/Player-Snapshot konnte der erste passende Nickname-Datensatz gewählt werden, dessen Passwort nicht zum eingegebenen Passwort gehörte.

Zusätzlich konnten schnelle Pointer-/Touch-Folgen mehrere Login-POSTs auslösen. Fullscreen wurde außerdem teilweise außerhalb einer gültigen User-Geste nativ angefordert, was Browser korrekt mit `requestFullscreen can only be initiated by a user gesture` ablehnen.

## Fix

- SQL-Login löst Nickname/E-Mail/`Name#Tag` jetzt zuerst in Kandidaten auf.
- Bei Nickname-Login ohne `#Tag` wird nicht blind der erste Account genutzt; alle Kandidaten werden per `password_verify()` geprüft und erst der passende Account wird ausgewählt.
- SQL-Runtime prüft zusätzlich die verknüpfte `players`-Zeile, damit stale Account-Snapshots den Login nicht blockieren.
- Fallback-Storage-Runtime nutzt denselben Kandidaten-/Passwortfluss.
- Der Login-Button ignoriert weitere Auslösungen, solange ein Login bereits pending ist.
- Fullscreen-Helper nutzen den nativen Fullscreen-Call nur noch bei echter User-Geste und Browser-Aktivierung. Andernfalls wird direkt der PWA/Shell-Fallback aktiviert.

## Anti-Cheat / Sicherheit

Die Korrektur lockert keinen Schutz: Der Client darf weiterhin kein gebundenes Profil allein freischalten. Die Account-Auswahl erfolgt serverseitig, und der eigentliche Account wird nur über eine erfolgreiche Passwortprüfung bestimmt. Nickname-Kollisionen führen damit nicht mehr zu falschen 401-Ersttreffern, aber auch nicht zu Account-Leaks.

## Version

- Version: `1.5.5`
- Client: `BCBSDC2-1.5.5`
- Build-Channel: `password-only-bind-login-repair`

## Import aus `BCBSDCR1.5.4_password-only-bind-login-repair_patch_notes.md`

# BCBSDCR1.5.5 — Password-only Bind Login Repair

## Fix

Password-only bound accounts can now be recovered safely when an older runtime created the row with a valid password hash but left the activation fields in an email-pending state.

## Details

- Login still verifies the submitted password first.
- Only synthetic password-only bind rows using the internal `player-password:<playerId>` account hash are eligible for repair.
- E-mail/password accounts remain activation-gated and are not auto-activated by this repair path.
- SQL runtime and fallback storage runtime use the same detector and repair behavior.

## Operational note

Do not blindly wipe SQL data. If a password-only bound account has a valid `password_hash` but `activated = 0` / `account_status = 'pending'`, first login with the correct password upgrades it to `active` safely.

## Import aus `BCBSDCR1.5.5_admin-auth-login-regression-fix_patch_notes.md`

# BCBSDCR1.5.5 — Admin/Auth Login Regression Fix

## Zweck

Dieser Hotfix bereinigt die Regressionen aus der 1.5.x-Account-/Admin-Linie als zusammenhängendes Projektpaket.

## Fixes

- `admin.html` ist wieder echte statische HTML-Datei ohne ungeparste PHP-Ausdrücke.
- Der Browser-Syntaxfehler bei `admin.html` Zeile 47 ist beseitigt.
- Admin-/Moderator-Login ruft die API wieder korrekt als `server/api.php/api/admin/session?v=...` auf.
- Die vorherige URL-Form `server/api.php?v=.../api/admin/session` konnte vom Router nicht als Admin-Route erkannt werden.
- Admin- und Moderator-Header bleiben getrennt und rückwärtskompatibel.
- Account-Login akzeptiert PHP-`password_hash()` wie bisher.
- Legacy-/Fehlzustände mit plain/sha256/md5 gespeicherten Passwortwerten werden nach erfolgreichem Match sofort auf `PASSWORD_DEFAULT` migriert.
- Password-only-Bind-Reparatur bleibt aktiv, aktiviert aber weiterhin nur echte Player#Tag-Passwort-Binds nach erfolgreicher Passwortprüfung.

## Anti-Cheat / Sicherheit

- Keine lokale Profilauswahl ersetzt die serverseitige Passwortprüfung.
- Kein E-Mail-Account wird ohne Aktivierungscode automatisch aktiviert.
- Legacy-Passwortmigration erfolgt nur nach exaktem Passworttreffer und schreibt anschließend einen sicheren Hash.

## Prüfung

- Admin-HTML-Syntax und ungeparste PHP-Tags geprüft.
- Admin-API-Pfadreihenfolge geprüft.
- JS/PHP/JSON-Syntax geprüft.
- Release-Smoke erweitert.

## Import aus `BCBSDCR1.5.8_admin-reset-login-resolver_patch_notes.md`

# BCBSDCR1.5.8 – Admin Reset Login Resolver

## Ziel

Behebt die Regression, dass ein per Admin-Konsole zurückgesetztes Account-Passwort im Adminpanel erfolgreich gemeldet wurde, der Ingame-Login danach aber weiterhin `401 invalid_login` liefern konnte.

## Ursache

Admin-Reset und Ingame-Login nutzten nicht denselben Account-Auflösungsweg. Der Reset arbeitete primär mit `account_public_id`, der Login suchte primär nach Nickname/E-Mail/DisplayName. Bei alten oder mehrfach vorhandenen Account-/Player-Zeilen konnte dadurch ein anderer Datensatz geprüft werden als derjenige, dessen Passwort gerade zurückgesetzt wurde.

## Fix

- SQL-Login-Resolver akzeptiert jetzt zusätzlich direkte `account_public_id` und `player_public_id`.
- Nickname-Suche gleicht auch gegen verknüpfte `players.display_name`-Daten ab.
- Kandidatenlimit für Nickname-Login wurde bewusst erhöht, damit der korrekte Account nicht durch stale Same-Nick-Zeilen verdrängt wird.
- Admin-Passwortreset löst Identifier ganzheitlich auf und setzt alle nicht gelöschten Accounts desselben verknüpften Players synchron.
- JSON-Fallback-Storage nutzt denselben robusteren Resolver.
- Admin-Konsole zeigt nach Reset, wie viele Account-Zeilen aktualisiert wurden.

## Sicherheit

- Mutierende Aktion bleibt Admin-only.
- Gelöschte Accounts werden nicht reaktiviert.
- Passwortprüfung im Login bleibt serverseitig mit `password_verify()`.
- Kein Client-State kann dadurch Accountzugriff erzwingen.

## Prüfung

- `tools/admin-reset-login-resolver-158-smoke.js`
- `tools/version-consistency-smoke.js`
- `tools/release-smoke.js`
- PHP-Lint für Serverdateien
- JS-Syntaxcheck inklusive extrahiertem Admin-Script

## Import aus `BCBSDCR1.5.9_sql-schema-auth-security-antibot_patch_notes.md`

# BCBSDCR1.5.9 – SQL Schema / Auth / Security / Antibot

## Zweck

Regression-Fix fuer den SQL-Login/Admin-Resolver nach 1.5.8. Der Runtime-Code darf keine Spalten raten, sondern muss exakt zur gelieferten SQL-Struktur passen.

## Korrekturen

- Entfernt die falsche Annahme `players.display_name` aus dem SQL-Account-Resolver.
- Login verwendet fuer verknuepfte Spieler ausschliesslich echte `players`-Schemafelder:
  - `players.public_id`
  - `players.player_name`
  - `players.player_tag`
- `accounts.display_name` bleibt erlaubt, weil diese Spalte laut SQL-Schema in `accounts` existiert.
- Admin-Passwortreset und Ingame-Login benutzen weiterhin denselben Account-Resolver-Pfad.
- SQL-backed Rate-Limit/Antibot fuer API-Buckets implementiert bzw. aktiviert:
  - nutzt Tabelle `rate_limits`
  - bucketed nach IP-Hash und User-Agent-Hash
  - loggt `rate_limited_sql`
  - Production laeuft nicht still ohne Rate-Limit weiter, wenn SQL-Rate-Limit fehlschlaegt

## Security/Anti-Cheat-Betrachtung

- Der Client entscheidet weiterhin nicht allein ueber Login, Bind, Save oder Score.
- Passwortpruefung bleibt serverseitig via `password_verify()` plus Legacy-Migration nur nach exaktem Treffer.
- Admin-Reset nutzt `password_hash(..., PASSWORD_DEFAULT)`.
- Gebundene Profile bleiben passwortpflichtig.
- Score-/Run-Flow bleibt an Server-Runs, Nonce und Plausibilitaetspruefung gebunden.

## Pruefung

- Schema-Smoke gegen `sql/001_create_schema.sql` und Runtime-Zugriffe.
- Release-Smoke.
- JS-Syntaxcheck.
- PHP-Lint fuer `server/**/*.php` und `index.php`.
- Manifest-JSON-Pruefung.

## BCBSDCR1.6.8 – Audio Config Pool / Struktur-Audit Nachtrag

- Menü-Musik-Pool aus `music.js` nach `config-audio.js` verschoben.
- `beat5`, `menu2` und `menu4` werden für Menü-Musik zufällig aus `AUDIO_MENU_MUSIC_POOL` gewählt.
- BGM-Aliase liegen zentral in `AUDIO_BGM_TRACKS`, inklusive alter Kompatibilitätsnamen.
- UI-SFX-Zuordnung und SFX-Queue-Grenzen liegen in `config-audio.js`.
- Audio-Fallbacks in `input.js` nutzen die konfigurierte UI-SFX-Zuordnung.
- Optimierungsaudit um weitere historisch gewachsene Strukturen ergänzt.
- Geprüft mit JS-Syntaxchecks, Audio-Smokes und Release-Smoke.

### 1.9.8:4 — InfernoHub/Admin Projektstatistik

- Neuer Live-Scanner `server/project_stats.php` berechnet Assetzahlen und Speicherverbrauch serverseitig aus den tatsächlich abgelegten Dateien.
- Neue Endpunkte `/api/project/stats`, `/api/info/project-stats` und `/api/admin/project-stats` liefern Bilddaten, Videodaten, Textdaten, Audiodaten, Projektdateien gesamt, Projekt-Codezeilen und Entwicklungsdauer in `Tage:Stunden:Minuten`.
- InfernoHub `BUILD / FAIR PLAY` zeigt die Live-Metriken an und lädt sie per `BCBSDC_API.loadProjectStats()` mit `cache: no-store` nach.
- Adminbereich erhält eine eigene Navigation `Projektstatistik` und zeigt dieselben Metriken zusätzlich direkt in der Übersicht.
- Service Worker Cache-Token auf `BCBSDC2-1.9.8-project-stats-r4` erhöht; Projektstatistik-Endpunkte werden nicht aus dem Runtime-Cache bedient.
