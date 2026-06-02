# Preload, Assets und Cache

Aktiver Stand: **1.9.8 / BCBSDC2-1.9.8**  
Stand: **2026-05-30**

Der Code-ZIP enthält nicht zwingend den vollständigen Asset-Pack. Produktiv müssen Bild-, Audio- und Videoassets vollständig im Live-Pfad liegen.

## Asset-Kategorien

| Pfad | Zweck |
|---|---|
| `assets/img/backgnd/*` | Parallax-/Stage-Hintergründe |
| `assets/img/pod/*` | Player-Pod-Sprites |
| `assets/img/drone/*` | Drone-Sprites |
| `assets/img/items/*` | Drops/Items |
| `assets/img/enemy/*` | Enemys/Bosse |
| `assets/audio/*` | BGM, SFX, Heartbeat, Drone-/Laser-SFX |
| `assets/video/*` | Intro, Level-Intro, Podtransform, Stagevideos |

## Wichtige 1.9.x Assets

```txt
assets/audio/heart.mp3
assets/audio/mech1.mp3
assets/audio/drone1.mp3
assets/audio/drone2.mp3
assets/audio/timestop1.mp3
assets/audio/timestop2.mp3
assets/video/podtransform.mp4
assets/video/level*.mp4
assets/img/backgnd/parallax11.png
```

## Cache-Version

Aktiv:

```txt
BCBSDC2-1.9.8
```

Der Service Worker nutzt versionsgebundene Static-/Runtime-Caches und löscht alte `bcbsdc-*`-Caches beim Activate. Sprachwechsel senden zusätzlich `BCBSDC_LANGUAGE_SWITCH`, um Navigation-Cache-Einträge zu entfernen.

## Preload-Modell

Die Runtime lädt Assets gestaffelt:

```txt
criticalIntro → loadingBarCore → deferredGameplay
```

Ziel ist schneller erster Frame, danach vollständige Gameplay-Assets. Das Intro darf keine zusätzliche Menümusik starten; Menümusik beginnt erst nach Video-Ende/Skip/Fallback.

## Asset-Pack-Risiko

Der häufigste Deploy-Fehler bleibt ein unvollständiger externer Asset-Pack. Symptome:

- Parallax bleibt Fallback,
- SFX fehlen,
- Intro-/Levelvideos sind stumm oder laden nicht,
- Admin-Thumbs fehlen,
- Tutorial-Details zeigen Platzhalter.

Empfohlen für 2.0.0: `assets/manifest.json` mit Hash, Größe, Typ und Pflicht/Optional-Markierung.


## 1.9.8 Cache-Zustand

Der Codecache ist `BCBSDC2-1.9.8-project-stats-r4`. Damit werden TerpMatch-, Admin-, Tooltip- und Mobile-Scroll-Dateien nicht mit älteren 1.9.7-Dateien aus dem Service Worker verwechselt.

## 1.9.7 Mobile-Cache-Zustand

Bei gleicher App- und Asset-Pack-Version wird der Asset-Pack **nicht bei jedem Game-Start neu aus dem Netz geladen**. Der Ablauf ist:

1. erster Zugriff lädt angeforderte Assets,
2. der Service Worker legt `/assets/*` im dauerhaften `bcbsdc-assets-assetpack-core-2026-05-29` Cache ab,
3. weitere Starts derselben Asset-Pack-Version bedienen diese Dateien aus Cache Storage / Browsercache.

Vor 1.9.7 waren Code-Cache und Asset-Cache enger gekoppelt: ein Client-Versionswechsel konnte `/assets/*` erneut anfordern, weil alle `bcbsdc-*` Caches versionshart rotiert wurden und der Loader `BCBSDC_ASSET_VERSION` auch für JS/CSS verwendete. Das ist getrennt:

```txt
Code-Version:       BCBSDC2-1.9.8-project-stats-r4
Asset-Pack-Version: assetpack-core-2026-05-29
Asset-Cache:        bcbsdc-assets-assetpack-core-2026-05-29
```

Wird nur Code gepatcht, bleibt der Asset-Pack-Cache erhalten. Wird der Asset-Pack wirklich geändert, muss `ASSET_PACK_VERSION` bewusst erhöht werden.

## Kompression / Download-Optionen

Kurzfristig aktiv:

- statische `/assets/*` werden cache-first in einem separaten Asset-Cache gehalten,
- Video-/Audio-Dateiendungen (`mp4`, `webm`, `m4a`, `aac`) werden in SW und Asset-Versionierung berücksichtigt,
- `assets/vfx/vacmag-whirlpool.png` wurde von ca. 1.284 KB auf ca. 230 KB reduziert.

Empfohlene Server-Optionen für DS220/WebStation:

- Brotli/Gzip für `js`, `css`, `svg`, `json`, `webmanifest`, `html`,
- lange Cache-Header für versionierte `/assets/*`,
- Bilder bevorzugt als `webp`/`avif` plus PNG-Fallback,
- Audio als sinnvoll normalisierte `mp3` oder `ogg/opus`,
- Video als H.264/AAC `mp4` für iOS plus optional `webm` für Android/Chromium.

Nicht sinnvoll: ein einzelner riesiger ZIP-Download im Browser als Standardpfad. Besser ist ein manifestierter Asset-Pack mit Hashes, Größen, Pflicht/Optional-Markern und cache-first Einzeldownloads; dadurch lädt Mobile nur die Assets, die tatsächlich erreicht werden.


## 1.9.8-r4 TerpMatch Size/HUD/Enemy Mapping Hotfix

Der Codecache `BCBSDC2-1.9.8-project-stats-r4` erzwingt das Nachladen des aktiven TerpMatch-Renderers. Die Asset-Pack-Version bleibt stabil; der Hotfix verändert nur JS/Docs/Smokes, nicht die externen TerpMatch-PNGs.

### 1.9.8-r4 — TerpMatch Fine-Tuning und Enemy-Asset-Mapping
- TerpMatch-Karten nochmals verkleinert (`TERP_CARD_SCALE_198_R3 = 0.86`) und die HUD-Zeile weiter nach unten in den gemalten Innenrahmen gesetzt.
- Zentrale Enemy-Asset-Mappingtabelle in `js/data/enemy-data.js` ergänzt; aktive Spawn-Gegner referenzieren jetzt `spriteFrames`.
- `E54_1.png` bis `E54_3.png` ist als `Weiße-Fliege-Schwarm` / `whitefly_swarm` festgelegt.
- `E50_1.png` bis `E50_3.png` ist `Trauermücke`, `E51_1.png` bis `E51_3.png` ist `Minierfliege`.
- `js/data/assets.js` übernimmt Enemy-Frame-Keys dynamisch aus `CONFIG.gameplay.enemySprites`; damit muss die Frame-Serie nicht zusätzlich hart im Content-Manifest dupliziert werden.
- Code-/Service-Worker-Cache auf `BCBSDC2-1.9.8-project-stats-r4` erhöht.


## 1.9.8:4 Live-Assetzählung

Für InfernoHub und Admin werden Assetzahlen nicht mehr hart codiert. `server/project_stats.php` scannt die tatsächlich ausgelieferten Dateien unter `assets/` und fasst sie in vier Anzeigegruppen zusammen:

```txt
Bilddaten
Videodaten
Textdaten
Audiodaten
```

Jede Gruppe enthält Dateianzahl, Bytes und eine formatierte Speichergröße. Der Service Worker behandelt die Statistik-Endpunkte als Live-Daten und liefert sie nicht aus dem Runtime-Cache.


## 1.9.8:6 Enemy-Facing-Assetregeln

Der Codecache ist `BCBSDC2-1.9.8-enemy-facing-orientation-r6`. Die Enemy-Frame-Serien nutzen primär großgeschriebene Pfade `assets/img/enemy/E##_1.png` bis `E##_3.png`. Für E1-E12 sind kleine `e##_*.png` nur noch Legacy-Fallbacks. Zusätzlich hält `ENEMY_ASSET_FACING_BY_NR` die Kopf-/Maul-/Schussausrichtung pro E##-Serie, damit der Renderer Sprites bei Richtungswechseln korrekt spiegeln oder rotieren kann.

## 1.9.8:5 Enemy-Frame-Serien

Der Codecache ist `BCBSDC2-1.9.8-enemy-progression-flameballs-r5`. Die neuen Enemy-Frame-Serien werden über `CONFIG.gameplay.enemySprites` registriert. Für jede Serie wird zuerst `assets/img/enemy/E##_1.png` bis `E##_3.png` genutzt; bei unvollständigen Server-Assetpacks fällt der Loader auf `E##_1.png`, bei E1-E12 zusätzlich auf `e##_*.png`, und danach auf vorhandene Legacy-Sprites zurück.

## 1.9.8:5 Enemy-Asset-Manifest

Enemy-Frames werden über die E##-Taxonomie in `CONFIG.gameplay.enemySprites` und das dynamische Bildmanifest eingebunden. Für E1-E12 existieren Lowercase-Fallbacks (`e1_1.png` usw.); E13-E36, E55-E61 und E65-E67 werden als primäre Serverpfade plus Legacy-Fallbacks referenziert.

## 1.9.8:7 TerpMatch Portrait-Safe-Zones

Der Codecache ist `BCBSDC2-1.9.8-terpmatch-mobile-layout-r7`. Der TerpMatch-Portrait-Renderer ändert keine Bilddateien; er nutzt weiterhin die vorhandenen `assets/img/minigame/terpmatch*9x16.png`-Skins und `terpmatchcard.png`. Die Korrektur liegt ausschließlich in Layoutkoordinaten, Kartenskalierung und Kollisionsschutz.


## 1.9.8:8 Mobile-Hilfe Layout

Die mobile Hilfe/Anleitung nutzt ab 1.9.8:8 dynamisch berechnete Briefing-Höhen und einspaltige Phone-Portrait-Karten. Der Codecache ist `BCBSDC2-1.9.8-mobile-help-layout-r8`. Die Korrektur betrifft nur Canvas-Layout, Scroll-Safe-Zones und Detail-Popup-Abstände; Bild-, Audio- und Videoassets bleiben unverändert.

## 1.9.8:9 Attract Mode Videos

Der Attract Mode verwendet feste Videopfade unter `assets/vid/`:

```txt
assets/vid/actionplay.mp4
assets/vid/tutorialplay.mp4
```

`actionplay.mp4` ist als Action-Roll mit vier 28s-Ausschnitten vorgesehen. `tutorialplay.mp4` ist als 28s Tutorial-/Autoplay-Ausschnitt vorgesehen. Intro-Clips können weiterhin aus bestehenden `intro*.mp4`-/Cinematic-Dateien gewählt werden.

Highscores werden absichtlich **nicht** als Video geführt. Der Hall-of-Flame-Sweep zeichnet aktuelle Leaderboards und Rekordtafeln live auf dem Canvas, damit neue Scores ohne Video-Neuexport sichtbar werden.

### Service Worker / Range Requests

MP4 Range Requests dürfen nicht aus Cache Storage beantwortet werden. `service-worker.js` leitet Video-Range-Requests deshalb direkt an `fetch(request)` durch. Dadurch bleiben Streaming, Buffering und Mobile-Playback für `actionplay.mp4` und `tutorialplay.mp4` stabil.


### 1.9.8:9 NERO TerpBooster Asset

Das neue Item-Sprite liegt im externen Assetpack unter:

```txt
assets/img/items/nero-item.png
```

Der Code referenziert es über `CONFIG.gameplay.itemSprites.neroTerpBooster` und `itemNeroTerpBooster`. Der Code-ZIP enthält weiterhin nicht den vollständigen produktiven Assetpack; der Deploy muss `nero-item.png` im Live-Assetverzeichnis bereitstellen.

## 1.9.8:10 Attract Ads / Full MP4 Playback Assets

Der Attract Mode referenziert zusätzlich folgende Anzeigenbilder im externen Assetpack:

```txt
assets/img/ads/ad1.png
assets/img/ads/ad2.png
assets/img/ads/ad3.png
assets/img/ads/ad4.png
assets/img/ads/ad5.png
assets/img/ads/ad6.png
```

Diese Dateien werden über das Bildmanifest als Domain `ads` geführt und zusätzlich im Attract-Renderer bei Bedarf mit Cache-Version geladen. Der Code-ZIP enthält weiterhin nicht den vollständigen produktiven Assetpack; der Deploy muss die sechs PNG-Dateien im Live-Assetverzeichnis bereitstellen.

`actionplay.mp4` und `tutorialplay.mp4` werden nicht mehr durch eine feste 28s-/112s-Kappung beendet. `BCBSDCVideoGuard` beendet die Phase bei `ended`; die konfigurierten Maximalzeiten sind nur lange Watchdog-Fallbacks, falls Metadaten oder Endereignis vom Browser nicht geliefert werden.

## 1.9.8:11 Low-Power Preload / Asset Decode

1.9.8:11 reduziert die Runtime-Last auf Raspberry Pi 5 und anderen Low-Power-Desktops. Das neue `desktopPi`-Profil deckelt DPR/Buffer, schaltet teure Filter-/Shader-/ShadowBlur-Pfade ab und begrenzt VFX/Trails/Impact-Bundles. Der Gameplay-Loop nutzt räumliche Projektil/Gegner-Kollisionskandidaten und in-place Kompaktierung für Enemies, Drops und Projectiles. Die Preload-Queue reduziert auf Low-Power-Zielen die Decode-Concurrency und yielded häufiger zwischen Assets.
## 1.9.8:12 Stage-Transition-MP4s

`assets/vid/level2.mp4` und weitere Level-Transitionvideos werden als vollstaendige Cinematics behandelt. Die Runtime nutzt Metadaten-Dauer plus Padding als Watchdog und wartet im Normalfall auf das `ended`-Event. `transitionMaxMs` dient nur als Fallback, wenn Metadaten fehlen oder das Medium defekt ist.

