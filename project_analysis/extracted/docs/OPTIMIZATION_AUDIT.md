# Optimierungs- und Game-Development-Audit

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Dieses Audit bewertet das Projekt als wachsendes Game-Development-Projekt mit Blick auf 2.0.0, Endbosse, Animationsframes, Campaign, Admin-Balancing und Mobile-/Desktop-Stabilität.

## Gesamturteil

Der Stand ist funktionsreich und spielbar, aber historisch gewachsen. Die größten Risiken liegen nicht in einzelnen Syntaxfehlern, sondern in globaler Load-Order, mehrfachen Fallbackpfaden, historisch monolithischem Admin-Editor, unvollständig automatisierter visueller QA und externem Asset-Pack ohne hartes Manifest.

## Stärken

- klare zentrale Versionierung,
- manifestbasierte Loader-Reihenfolge,
- File- und SQL-Storage-Parität,
- umfangreiche Smoke-Suite,
- laufend gehärtete Mobile-Dialoge,
- Admin-Editor mit Game-Data-Zugriff,
- PWA-/Offline-/Maintenance-Basis,
- Highscore-Versionierung.

## Schwachstellen

| Bereich | Risiko | Maßnahme |
|---|---|---|
| Global-Script-Architektur | Load-Order-Bruch durch fehlende Datei oder falsche Manifestposition | mittelfristig Modulgrenzen/Bootstrap-Checks erweitern |
| Admin-Editor | `admin.html` ist zu monolithisch | ab 2.0 in Panels/Module splitten |
| Asset-Pack | externe Assets fehlen im ZIP | Asset-Manifest mit Pflichtdateien/Hashes einführen |
| Visual QA | keine echte Pixel-/Screenshot-Regression | Playwright/Screenshot-Matrix für Mobile/Desktop ergänzen |
| SQL | viele Einzelmigrationen wirken unübersichtlich | `CURRENT_SCHEMA.sql` als Snapshot behalten, Migrationen weiter auditierbar führen |
| I18n | Canvas-Texte können an neuer Stelle hardcoded bleiben | i18n-smoke auf neue Textquellen erweitern |
| Audio | BGM/SFX/Video-Pegel kommen aus verschiedenen Browserpfaden | zentrale Bus-Matrix weiter ausbauen |
| Gameplay | Balancingwerte teils UI-, teils Runtime-Daten | Admin-Export in Runtime sauber versionieren |

## Dead Code / Doubles / Shims

Nicht sofort löschen, aber markieren:

- File-Storage-Fallback ist absichtlich kein Dead Code, aber produktiv sekundär.
- Legacy-Smokes mit alten Patchnummern sind Historie und sollten in `tools/archive` wandern, sobald Release-Smoke stabil eine reduzierte Gate-Suite besitzt.
- `js/legacy/*` und Hotpath-Fassaden sind Shims für ältere Module; vor 2.0 nur entfernen, wenn alle Aufrufer statisch geprüft sind.
- Mehrere Public-Config-URL-Aliase sind bewusst tolerant für unterschiedliche Routing-Setups.
- Viele UI-Guards in `js/ui/dialog-guard.js`, `mobile-dialog-checker.js`, GFX-Screens sind redundant wirkend, aber momentan sinnvoll gegen Mobile-Überläufe.

## Grafische Überlagerungs-Risiken

Bereits gehärtet:

- Profil/Login,
- Messenger/Inbox/Outbox/Search,
- Game Over,
- Hall of Flame,
- HUD-Timer,
- Tutorial-Popups,
- Settings-Slider,
- PWA-Intro-Hinweise.

Weiter manuell prüfen:

- sehr lange Spielernamen/Tags,
- Softkeyboard auf iOS,
- Landscape mit niedriger Höhe,
- Foldables / sehr schmale Android-WebViews,
- Chinesische/Niederländische Langtexte in Buttons.

## Gameplay-Bewertung

Der Arcade-Loop ist solide, aber für 2.0.0 braucht das Projekt stärkere Datenverträge:

- Bossphasen als eigene State-Machines,
- Animation-Frames als strukturierte Daten statt nur Spritepfade,
- Campaign-Progress als Account-State,
- Admin-Balancing mit Preview + Runtime-Export,
- Damage-/Range-/Cooldown-Werte als dokumentierte Einheiten.

## 1.9.8-Aktionen

- Admin-Navigation in drei Hauptbereiche gegliedert.
- Mobile Scroll-Hotpath gegen VisualViewport-Scroll-Resize und Canvas-Rect-Reflow abgesichert.
- TerpMatch-Layout/Guide/Tooltips in aktive Render- und Cachepfade übernommen.

## 1.9.7-Aktionen

- Admin Daily Unlock funktional angebunden.
- Runtime Public Config Bridge ergänzt.
- 7-Punkt-Stat-Vergleiche für Editor und Tutorial/Detailansichten ergänzt.
- Flammenwerfer als Feuerquelle mit Burn-to-Ash-Impact ergänzt.
- SQL-Snapshot erzeugt.
- Dokumentation auf aktuellen Stand nachgezogen.

## 2.0.0-Roadmap

1. **Boss Framework**: Bossdefinition, Phasen, Angriffe, Musik, Trefferzonen, Drops.
2. **Animation Pipeline**: Sprite-Sheets mit Frame-Tags, Hit-/Death-/Burn-/Spawn-States.
3. **Campaign Runtime**: Kapitel, Unlocks, Save-State, Admin-Kampagneneditor.
4. **Visual Regression**: Desktop/Mobile Screenshot-Smokes.
5. **Asset Contract**: Pflichtasset-Manifest mit Hash und Build-Kompatibilität.
6. **Admin Modularisierung**: Panels aus `admin.html` auslagern.
7. **Server Event Replay**: Scorevalidierung aus deterministischem Eventlog statt Clientscore.

## Konkrete Optimierungsziele

Kurzfristig prüfen: `drop-system.js` für Drop-Hotpath und Kollisionskosten, `spawn-system.js` für Episode-/Wave-Komplexität und `server/sql_runtime.php` beziehungsweise die SQL-Runtime-Module für Query-Parität und Fehlerpfade.


## 1.9.7 Kurzfrist-Hotpath-Audit

### `drop-system.js`

- Drop-Kollisionen wurden pro Frame vorkonfiguriert (`createDropCollisionContext`), statt Mobile-Hitboxwerte bei jedem Drop neu zu berechnen.
- Wiederholt erzeugte Sets/Arrays im Hotpath (`cleanableTypes`, Vanish-Wertigkeit) wurden in Modulkonstanten verschoben.
- VAC-MAG bleibt nur aktiv, wenn der Buff laeuft; Desktop-/Mobile-Balance wurde nicht geaendert.

### `spawn-system.js`

- Wave-Spawning hat einen Frame-Cap gegen negative Delay-Spiralen auf langsamen Mobilgeraeten.
- Episode-/Stage-Budget bleibt erhalten; nicht gespawnte Wave-Budgets laufen in den Folgeframes weiter.
- Die bestehende Stage-Eskalation bleibt unangetastet.

### SQL-Runtime

- `server/sql_runtime.php` hat einen leichten `bc_sql_runtime_module_status()` Check erhalten.
- Der Check prueft, ob die getrennten Module dieselben zentralen Funktionspfade liefern, die API/Fallback erwarten.
- Keine Query-Semantik wurde absichtlich veraendert; Fehlerpfade bleiben API-kompatibel.
