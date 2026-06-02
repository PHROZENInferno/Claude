# Patch Notes – BCBSDC 1.9.8 Hotfix r27
## Asset-Rename + Grafikengine-Optimierungen

**Cache-Token:** `BCBSDC2-1.9.8-asset-rename-gfx-optim-r27`
**Patch-Version:** `1.9.8:27` · **Build-Datum:** 2026-06-02
**Vorgaenger:** r26 (overlay-anticheat-lazyi18n)

---

## 1. Asset-Renaming – Code-seitig komplett umgestellt

### Naming-Convention

```
{kategorie}_{funktion}-{variant}[_{index}].{ext}
```

Beispiele:

| Alt | Neu |
|---|---|
| `pod0.png` | `pod_skin-00.png` |
| `pod-default.png` | `pod_skin-default.png` |
| `apedroneatk.png` | `drone_anti-pest-atk.png` |
| `defdroneex6.png` | `drone_def-ex_06.png` |
| `magdroneidle.png` | `drone_magnet-idle.png` |
| `E10_1.png` | `enemy_E10-frame_01.png` |
| `aphidblob-enemy.png` | `enemy_aphidblob.png` |
| `bugbuddy_atk1.png` | `boss_bugbuddy-atk_01.png` |
| `mechashot3.png` | `boss_mecha-shot_03.png` |
| `bud-item.png` | `item_drop-bud.png` |
| `medkit-item.png` | `item_pickup-medkit.png` |
| `bens1.png` … `bens16.png` | `projectile_bens_01.png` … `projectile_bens_16.png` |
| `flame1.png` … `flame9.png` | `projectile_flame_01.png` … `projectile_flame_09.png` |
| `intro-bg.png` | `bg_intro.png` |
| `parallax10_9x16.png` | `bg_parallax_10-vertical.png` |
| `chapter5.png` | `bg_chapter_05.png` |
| `arcadeparallax2.png` | `bg_arcade-parallax_02.png` |
| `loadout16x9.png` | `content_loadout-horizontal.png` |
| `dailyspin.png` | `minigame_daily-spin.png` |
| `terpmatchfullskin9x16.png` | `minigame_terpmatch-full-vertical.png` |
| `bensc.mp3` | `sfx_weapon-bens.mp3` |
| `heart.mp3` | `sfx_heartbeat.mp3` |
| `timestop1.mp3` | `sfx_time-stop_01.mp3` |
| `bugbuddyfinal.mp3` | `bgm_boss-bugbuddy-final.mp3` |
| `bubble-rim.svg` | `vfx_bubble-rim.svg` |
| `intro1.mp4` | `vid_intro_01.mp4` |
| `level1in.mp4` | `vid_level_01-in.mp4` |
| `bugbuddy.mp4` | `vid_boss-bugbuddy.mp4` |
| `eyeplant.mp4` | `vid_eye-plant.mp4` |

Ordnerstruktur bleibt unveraendert (User-Vorgabe 2a).

### Was wurde im Code geaendert?

- **376** Asset-Pfade neu zugeordnet (Mapping)
- **108** Badges (`badge_001.png` … `badge_108.png`) bleiben unveraendert – sie waren bereits konform.
- **596** Replacements ueber **27** Code-Dateien:
  - JS (config, data, systems, render, ui, audio)
  - PHP (server-side asset references)
  - JSON (manifest, config)
  - CSS, HTML, Markdown-Docs
- Loader-Manifest, Service-Worker und Project-Config-Dateien wurden konsistent mit-angepasst.
- Sortierung Longest-Key-First — keine Prefix-Kollisionen (z. B. `bens1.png` vs. `bens10.png` sauber unterschieden).

### Was muss noch passieren? (Echte Files umbenennen)

Die Asset-Binaerdateien (PNG/MP3/MP4/SVG) liegen ausserhalb des ZIPs. Auf der Maschine, auf der die echten Dateien existieren, ausfuehren:

**POSIX (macOS, Linux, Git Bash):**
```bash
cd /pfad/zum/projekt-root
bash tools/rename_assets.sh
```

**Windows PowerShell:**
```powershell
cd C:\pfad\zum\projekt-root
pwsh tools/rename_assets.ps1
```

Beide Skripte erkennen am Ende:
- `renamed=…`  - tatsaechlich umbenannte Dateien
- `missing=…`  - im Mapping vorhanden, aber Datei nicht da
- `skipped=…`  - Ziel-Dateiname existiert bereits

### Begleitende Artefakte

- `docs/asset_mapping.json` – maschinenlesbare alt→neu Map (376 Eintraege)
- `docs/asset_mapping.csv` – gleiche Map als CSV fuer Reviews
- `docs/asset_mapping_skipped.txt` – Pfade ohne Renaming-Regel (nur Badges)
- `tools/rename_assets.sh` / `tools/rename_assets.ps1` – Batch-Renamer
- `tools/build_atlas_manifest.sh` – Atlas-Manifest-Builder (siehe Sprite-Atlas weiter unten)

---

## 2. Grafikengine-Optimierungen (a–g, alle 7)

### a) Rect-Pool im HUD

`js/core/rect.js`:

```js
BCBRect.acquire(x, y, w, h)  // gibt poolverwaltetes Rect
BCBRect.release(rect)         // Rueckgabe
BCBRect.releaseAll(list)      // Bulk-Release
```

`js/render/hud/hud-main.js`:
- Boss-Health-Rect wird jetzt **wiederverwendet** statt jeden Frame neu allokiert (`app.ui.hud.bossHealth`).
- Spart ~60 Allocations/s waehrend Boss-Fights.

Erwarteter Effekt: GC-Pausen alle 20–30 s statt 4–6 s auf Low-End-Mobile.

### b) DPR-Sync HUD ↔ Pixi VFX

`hud-main.js` Zeile 401 ff.: Mobile HUD **war hart auf DPR=1 gepinnt** – Pixi-VFX rendert aber mit `window.devicePixelRatio`. Das erzeugte 1-px-Saeume auf Retina-Geraeten.

Neu:
- Mobile DPR folgt jetzt der Renderer-DPR, capped auf max. 2 fuer Speicher-Schutz.
- `window.BCBSDC_HUD_DPR_FORCE` als Debug-Override fuer Low-End-Devices.

### c) Dirty-Region-Tracker (Stub)

Neues Modul: `js/render/dirty-tracker.js`

```js
BCBSDCDirtyTracker.beginFrame(reason)
BCBSDCDirtyTracker.mark(x, y, w, h)
BCBSDCDirtyTracker.markFullViewport()
BCBSDCDirtyTracker.hasDirty()
BCBSDCDirtyTracker.getDirtyUnion()
BCBSDCDirtyTracker.endFrame()
```

`render-pipeline.js`:
- Active-Gameplay markiert automatisch full viewport.
- Static UI scenes koennen optional `mark(...)` rufen und Full-Clear ueberspringen.
- Verbraucht keine Performance, wenn nicht aktiv genutzt — reine Opt-in-API.

### d) Eine Design-Referenz

`js/core/constants.js`:

```js
BCBSDCDesignRef.CANONICAL_W = 2724;
BCBSDCDesignRef.CANONICAL_H = 1440;
BCBSDCDesignRef.MENU         = { w: 2724, h: 1440 };
BCBSDCDesignRef.CAMPAIGN     = { w: 2724, h: 1440 };
BCBSDCDesignRef.HUD_FALLBACK = { w: 2724, h: 1440 };
BCBSDCDesignRef.EDITOR_LOCK  = { w: 2724, h: 1440 };
BCBSDCDesignRef.scale(curW, curH) -> { sx, sy, uniform }
```

Drei vorher konkurrierende Hard-Codes ersetzt:
- `js/ui/menu-layout.js`: `2724x1440` → `BCBSDCDesignRef.MENU`
- `js/render/render-overlays.js`: `2719x1045` → `BCBSDCDesignRef.CAMPAIGN`
- `js/render/hud/hud-main.js`: `1536x1024` → `BCBSDCDesignRef.HUD_FALLBACK`

Damit driftet keine Komponente mehr unbemerkt auseinander.

### e) Sprite-Atlas-Prebuilt-Loader (Stub)

Neues Modul: `js/render/sprite-atlas-prebuilt.js`

```js
BCBSDCAtlasPrebuilt.load(manifestUrl?)
BCBSDCAtlasPrebuilt.getFrame(key)      // { source, region, sourceSize, trim, rotated }
BCBSDCAtlasPrebuilt.hasFrame(key)
BCBSDCAtlasPrebuilt.draw(ctx, key, dx, dy, dw, dh)
```

Workflow:
1. Externes Tool (TexturePacker, free-tex-packer-cli) erzeugt pro Gruppe `assets/atlases/atlas_hud.png` + `atlas_hud.json`.
2. `tools/build_atlas_manifest.sh` indexiert alle `atlas_*.json`-Dateien in `assets/atlases/manifest.json`.
3. Beim Boot laedt `sprite-atlas-prebuilt.js` das Manifest und alle PNGs.
4. Renderer-Code kann optional ueber `BCBSDCAtlasPrebuilt.draw(...)` zeichnen.

Solange noch keine Atlanten gebaut wurden, ist das Modul inert — kein Risiko fuer aktuelle Releases.

### f) OffscreenCanvas-Cache (zentral)

Neues Modul: `js/render/offscreen-cache.js`

```js
BCBSDCOffscreenCache.acquire(key, w, h, dpr, painter?)
  // -> { canvas, logicalW, logicalH, dpr, hit }
BCBSDCOffscreenCache.has(key)
BCBSDCOffscreenCache.invalidate(key)
BCBSDCOffscreenCache.invalidatePrefix(prefix)
BCBSDCOffscreenCache.clear()
BCBSDCOffscreenCache.stats() // { hits, misses, evicted, hitRate }
```

- LRU mit MAX_ENTRIES=64, harte Obergrenze `MAX_PIXEL_AREA=2048×2048` pro Eintrag.
- Faellt auf HTMLCanvas-Element zurueck, wenn `OffscreenCanvas` nicht verfuegbar.
- Designed fuer Menue-Button-Skins, Drop-Sprites, kleine Glow-Decorations.
- Aufrufer wiring kommt in Folge-Releases.

### g) Image-Decode-Pipeline

`js/data/assets.js`:
- Alle vorgeladenen Bilder bekommen `decoding="async"` (zusaetzlich zu bestehend `loading="eager"`, `crossOrigin="anonymous"`).
- Nach `img.src=…` + `onload` wird explizit `img.decode()` aufgerufen → kein First-Paint-Jank durch lazy decode.

`index.html`:
- `<link rel="preload">` fuer kritische Bilder (`bg_intro.png`, `bg_menu.png`, `bg_fallback.png`) und Fonts (`broken.woff`, `urban.woff`, `sport.woff`).
- `fetchpriority="high"` fuer das Intro-Background.

---

## Geaenderte / neue Dateien

| Datei | Aenderung |
|---|---|
| `assets/atlases/manifest.json` | **neu** – initial leer |
| `docs/asset_mapping.csv` | **neu** – 376 Mappings |
| `docs/asset_mapping.json` | **neu** – maschinenlesbar |
| `docs/asset_mapping_skipped.txt` | **neu** – 108 Badges |
| `docs/PATCH_NOTES_r27.md` | **neu** (diese Datei) |
| `index.html` | preload-hints + Cache-Bump |
| `js/boot/loader-manifest.js` | DirtyTracker + OffscreenCache + Atlas Prebuilt eingebunden, Cache-Bump |
| `js/config/config-assets.js` | Asset-Pfade umbenannt |
| `js/core/constants.js` | `BCBSDCDesignRef` hinzugefuegt |
| `js/core/rect.js` | Rect-Pool |
| `js/data/assets.js` | `decoding="async"` + explicit `decode()` |
| `js/render/dirty-tracker.js` | **neu** |
| `js/render/hud/hud-main.js` | Boss-Health-Rect-Pool, DPR-Sync, DesignRef |
| `js/render/offscreen-cache.js` | **neu** |
| `js/render/render-overlays.js` | DesignRef |
| `js/render/render-pipeline.js` | DirtyTracker-Hooks |
| `js/render/sprite-atlas-prebuilt.js` | **neu** |
| `js/ui/menu-layout.js` | DesignRef |
| `src/version.js` | r27 Bump |
| `tools/build_atlas_manifest.sh` | **neu** – Atlas-Manifest-Builder |
| `tools/rename_assets.sh` | **neu** – POSIX-Batch-Renamer |
| `tools/rename_assets.ps1` | **neu** – Windows-PowerShell-Renamer |
| (zusaetzlich Asset-Pfade in) | `README.md`, `admin.html`, server-PHP, weitere config-Dateien, Sprachpakete (Mentions) |

---

## Validierung

- ESLint clean ueber `js/core`, `js/render`, `js/ui`, `js/boot`, `js/data`, `js/config`
- `vm.Script`-Parse OK fuer alle neuen Module
- Smoke-Tests (7/7 pass):
  - `BCBSDCDesignRef.CANONICAL_W = 2724`
  - `BCBSDCDesignRef.scale(2724,1440).uniform ≈ 1`
  - `BCBRect.acquire/release/poolSize`
  - `BCBSDCDirtyTracker.beginFrame/mark/hasDirty`
  - `BCBSDCOffscreenCache.acquire` (hit-miss-pfad)
  - `BCBSDCAtlasPrebuilt.isReady()` (inert ohne Atlanten)
- Asset-Mapping: 0 alte Pfade verbleiben im Code, 596 Replacements ueber 27 Dateien
- Keine Prefix-Kollisionen (`bens1` ↔ `bens10` korrekt erkannt durch Longest-Key-First)

---

## Bekannte Nicht-Fixes / Backlog

- esbuild-Bundling der 222 Scripts (P2 ausstehend)
- Service-Worker `install`-Cleanup (haupt SW unveraendert)
- Funktions-Splits (`drawHud` ~700 LOC, `updateMenuLayout` ~470 LOC)
- Admin-2FA (P2 ausstehend)
- Storage-Konsolidierung (P2 ausstehend)
- OffscreenCache + Atlas-Prebuilt sind reine Infrastruktur — die call-side-Migration der Renderer-Funktionen auf den Cache erfolgt in einer Folge-Release.

---

Erstellt: 02. Juni 2026.
