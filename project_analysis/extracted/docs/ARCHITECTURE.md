# Architektur

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

BudCatcher BudStorm Drop Control ist eine Browser-/PWA-Game-Runtime mit Canvas-Rendering, PHP-Backend und optionalem SQL-Storage. Die Runtime arbeitet weiterhin ohne ES-Module, mit geordneter Loader-Reihenfolge und globalen Namespaces auf `window`.

## Boot-Kette

```txt
index.html / index.php
  → src/version.js
  → js/boot/loader.js
  → js/boot/loader-manifest.js
  → Config
  → Data
  → Core
  → Services
  → Systems
  → GFX/UI/Render/Input
  → Game Loop
```

`loader-manifest.js` ist die zentrale Quelle für Ladeblöcke. Neue Dateien müssen dort bewusst eingeordnet werden. In 1.9.7 wurde `js/services/runtime-config-service.js` in den Services-Block aufgenommen.

## Hauptschichten

| Schicht | Aufgabe | Beispiele |
|---|---|---|
| Config | Build, Gameplay, Mobile, Audio, Sprache | `js/config/*` |
| Data | Boss-/Drop-/Enemy-/Content-Daten | `js/data/*` |
| Core | App-State, PWA, Update, Diagnose | `js/core/*` |
| Services | API, Profile, Sessions, Score, Public Config | `js/services/*` |
| Systems | Combat, Drops, Spawner, Powerups, Arcade | `js/systems/*` |
| Render/GFX | Canvas-Draw, HUD, Dialoge, Screens | `js/render/*`, `js/gfx/*`, `js/ui/*` |
| Audio | Mixer, SFX, BGM, Video-Audio-Routing | `js/audio/*` |
| Backend | Router, Storage, Auth, SQL Runtime | `server/*` |
| Admin | Game Editor, Sprites, FODS-Tool | `admin.html`, `admin_tools/*` |

## Runtime Config Bridge

Admin-Config wird serverseitig gespeichert. Die öffentliche Runtime darf nur sichere Gates lesen:

```txt
admin.html → /api/admin/config → admin_config
runtime-config-service.js → /api/config/public → CONFIG.FEATURE_FLAGS / CONFIG.DAILY_UI
```

Damit lassen sich Daily Games im Admin Editor freischalten, ohne Admin-Daten an den Client zu leaken.

## Entity/System-Abgrenzung

Entities beschreiben Daten und Factory-Objekte wie Drops, Enemys, Bosses, Projectiles, Particles, Drones und Pods. Systems steuern Verhalten, Spawn, Combat, Drone-Logik, FX und Hotpath-Fassaden. Die Abgrenzung bleibt wichtig: Datenfamilien liegen in `js/entities/*` und `js/data/*`, Verhalten in `js/systems/*`.

## Gameplay-Loop

```txt
Input → Player/Pod → Spawner → Drops/Enemies/Projectiles → Combat → Score/FX/Audio → Render
```

Wichtige Zustandsgrenzen:

- Intro-Video darf keine Menümusik überlagern.
- Menümusik läuft durch alle Menü-/Profil-/Messenger-Screens weiter.
- Gameplay startet eigenen Audio-/Combat-Kontext.
- Pause-Menü im Gameplay startet keine Menümusik.
- Death-Warn-Heartbeat läuft nur bei aktivem Gameplay und Leben < 3.

## Arcade Stage System

Die aktive Legacy-Ladder:

```txt
[13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123]
```

Stagewechsel sind zentralisiert und dürfen nicht über alte Boss-Mission-Trigger doppelt feuern. Jede Stage startet eine neue Spawner-Episode und erhöht den Druck leicht.

## Admin Editor

Der Admin-Arbeitsplatz wird ab 1.9.8 in drei Hauptbereiche gegliedert. `admin.html` bleibt die Shell; Bereichsstruktur und Account-Statuslogik liegen aktiv in `admin/js/admin-sections.js`:

- Daily-Games-Quickbuttons.
- `dailyUi` als eigene Config.
- 7-Punkt-Stat-Balken für Game-Entities.
- Sprite/FODS-Tool als integrierte Admin-Launcher.

2.0.0 sollte den Editor schrittweise modularisieren.

## SQL / File-Storage

SQL ist produktiv führend, File-Storage bleibt Dev-/Fallback-Schicht. Die Routen sollen semantisch gleich reagieren, damit lokale Tests und Produktivbetrieb vergleichbar bleiben.

## 2.0.0-Vorbereitung

Für Endbosse, mehr Animationsframes und Campaign-Ausbau sind die folgenden Architekturpunkte vorgesehen:

1. Boss-Definitionen als eigene Campaign-/Arcade-Phasen statt nur Spawn-Spezialfälle.
2. Sprite-/Animation-Metadaten aus Admin-Editor in Runtime laden.
3. Campaign-Progress persistent pro gebundenem Account speichern.
4. Visual Regression für Canvas-Overlays auf Mobile/Desktop ergänzen.
5. Asset-Pack-Versionierung härter validieren.

## 1.9.8:4 Projektstatistik-Pipeline

Die Projektstatistik ist ab 1.9.8:4 ein eigener Live-Pfad:

```txt
server/project_stats.php
  → /api/project/stats
  → BCBSDC_API.loadProjectStats()
  → InfernoHub BUILD / FAIR PLAY

server/project_stats.php
  → /api/admin/project-stats
  → admin.html Projektstatistik / Übersicht
```

Der Scanner zählt Assetdaten unter `assets/` nach Dateiendungen in Bilddaten, Videodaten, Textdaten und Audiodaten. Projektdateien und Codezeilen werden aus dem Projektbaum berechnet; mutable Verzeichnisse wie Runtime-Storage, Backups, Logs, Cache, Vendor und Node-Module werden bewusst ausgeschlossen.
