# Patch Notes – BCBSDC 1.9.8 Hotfix r28
## Pixi Migration Phase 1: Backend Abstraction + HUD-Layer

**Cache-Token:** `BCBSDC2-1.9.8-pixi-migration-hud-r28`
**Patch-Version:** `1.9.8:28` · **Build-Datum:** 2026-06-02
**Vorgaenger:** r27 (asset-rename-gfx-optim)

---

## Was ist neu?

### 1. Render-Backend-Abstraction

Neues Modul: `js/render/render-backend.js`

- Feature-Flag-System fuer Pixi vs. Canvas2D
- Auto-Detection: WebGL2, Pixi, Low-Power, dpr
- Manuelle Overrides (4 Reihenfolgen):
  1. URL: `?renderBackend=pixi`
  2. Window: `window.BCBSDC_RENDER_BACKEND = "pixi"`
  3. LocalStorage: `bcbsdc_render_backend`
  4. Auto-Detect (default: `canvas2d`)
- Event-System fuer Backend-Wechsel (`on('change', ...)`)
- Registry-Pattern: Pixi-Backend registriert sich beim Laden des Stage-Managers

### 2. Pixi-Stage-Manager (4 Layer)

Neues Modul: `js/render/pixi-stage-manager.js`

```
PIXI.Application
└── stage
    ├── layer:bg       (z=0)
    ├── layer:world    (z=1)
    ├── layer:hud      (z=2)
    └── layer:overlay  (z=3)
```

- Eigene Canvas-Element `#pixiStageCanvas` (z-index 8, ueber VFX, unter DOM-Inputs)
- Lazy-Init beim ersten `beginFrame`, wenn Pixi-Backend aktiv
- Resize-Hook in `game.js` haelt Stage mit Main-Canvas synchron
- `sortableChildren = true` auf allen Layern (Pro-Sprite-Z-Index moeglich)

### 3. Pixi-Assets-Bridge

Neues Modul: `js/render/pixi-assets-bridge.js`

```js
const texture = window.BCBSDCPixiAssets.getTextureForAsset("assets/img/pod/pod_skin-default.png");
const sprite = new PIXI.Sprite(texture);
```

- Cache ueber `Map` (Key->Texture) + `WeakMap` (HTMLImage->Texture)
- Atlas-First-Lookup: prueft erst `BCBSDCAtlasPrebuilt` (r27), dann Bild-Cache
- Region-aware: bei Atlas-Treffer wird ein `PIXI.Texture` mit korrekter `Rectangle` erzeugt

### 4. HUD-Renderer auf Pixi

Neues Modul: `js/render/hud/hud-pixi.js`

Migrierte Elemente (r28):
- 11 HUD-Panels (buds, kills, level, time, lives, shield, weapon, drone, combo, special, revision)
- Panel-Hintergruende (Pixi.Graphics, `roundedRect`)
- Panel-Labels (Pixi.Text, dynamische Schriftgroessen)
- Panel-Values (Pixi.Text)
- Boss-Health-Bar (Pixi.Graphics, animierte Fill-Width)

Aktivierung:
- Wenn `BCBSDCRenderBackend.isPixi() === true` UND `BCBSDCPixiStageManager.isReady() === true`
- Render-Pipeline in `render-gameplay.js` ruft zuerst Pixi-HUD, faellt sonst auf Canvas2D `drawHud` zurueck

Aus r28 ausgeklammert (Folge-Releases):
- HUD-Icons (PNG-Sprites) → r28.1
- Glow/Outline-Filter → r29
- HUD-Static-Cache-Migration → r31

### 5. CSS Z-Index erweitert

`--bc-z-stage: 8` zwischen VFX (5) und HUD-Overlay (10) eingefuehrt.

### 6. Roadmap dokumentiert

`docs/PIXI_MIGRATION_ROADMAP.md` – komplette 4-Release-Roadmap:
- **r29**: World-Layer (Player, Drones, Enemies, Drops, Projectiles, Background/Parallax)
- **r30**: Menues & Dialoge
- **r31**: Cleanup, Bundling, Canvas2D-Fallback-Isolation

---

## Geaenderte / neue Dateien

| Datei | Aenderung |
|---|---|
| `js/render/render-backend.js` | **neu** – Backend-Abstraction (220 LOC) |
| `js/render/pixi-stage-manager.js` | **neu** – Layer-Stage-Manager (220 LOC) |
| `js/render/pixi-assets-bridge.js` | **neu** – Texture-Bridge (145 LOC) |
| `js/render/hud/hud-pixi.js` | **neu** – Pixi-HUD-Renderer (260 LOC) |
| `js/render/canvas2d-renderer-adapter.js` | Lazy-Init des Stage-Managers in `beginFrame` |
| `js/render/render-gameplay.js` | Pixi-HUD-First-Pfad mit Canvas2D-Fallback |
| `js/boot/loader-manifest.js` | 4 neue Scripts + Cache-Bump |
| `js/game/game.js` | Pixi-Stage-Resize bei Viewport-Change |
| `css/base.css` | `--bc-z-stage: 8`, `#pixiStageCanvas`-Selektor |
| `src/version.js` | r28 Bump |
| `index.html` | Cache-Tokens auf r28 |
| `docs/PIXI_MIGRATION_ROADMAP.md` | **neu** – komplette Migration-Strategie |
| `docs/PATCH_NOTES_r28.md` | **neu** (diese Datei) |

---

## Verhalten in der Produktion

**Default: Canvas2D** — keine Aenderung sichtbar, alles laeuft wie bisher.

**Wenn Sie Pixi testen wollen:**
```
http://your-server/?renderBackend=pixi
```
Oder in der Browser-Konsole:
```js
localStorage.setItem("bcbsdc_render_backend", "pixi");
location.reload();
```

**Beim Pixi-Backend:**
- Beim ersten `beginFrame` baut der Stage-Manager das Pixi-Application + die 4 Layer
- HUD-Panels werden via Pixi gezeichnet
- Alle anderen Layer (BG, World, Overlay) laufen weiterhin Canvas2D
- Boss-Bar laeuft via Pixi
- DOM-Inputs (Profile-Erstellen) bleiben funktional (z-index 50 > Stage-z-index 8)
- Bei jedem Fehler: automatischer Fallback zu `drawHud` ohne UI-Bruch

**Zurueck zu Canvas2D:**
```js
localStorage.setItem("bcbsdc_render_backend", "canvas2d");
location.reload();
```

---

## Validierung

- ESLint clean ueber `js/render` (alle 4 neuen Module + bestehende)
- ESLint clean ueber `js/game/game.js`
- `vm.Script`-Parse OK fuer 9 Module
- 7/7 Smoke-Tests pass:
  - `BCBSDCRenderBackend.detect()` liefert Capabilities-Objekt
  - `resolve()` defaultet auf `canvas2d` ohne WebGL2
  - `set('pixi')`/`set('canvas2d')` togglen + persistieren
  - Pixi-Backend wird beim Laden des Stage-Managers registriert
  - `BCBSDCPixiStageManager.LAYER` enthaelt alle 4 IDs
  - `BCBSDCPixiHud.isActive()` ist false, solange Pixi nicht aktiv
- Manuelle Code-Pruefung: 0 alte HUD-Panel-Konstanten verbleiben

---

## Bekannte Einschraenkungen (Stand r28)

- **Keine HUD-Icons in Pixi** — der Canvas2D-`drawHud` zeichnet weiterhin alle Icon-Sprites, der Pixi-HUD nur die Panels und Texte. In r28.1 kommen Icons via `PIXI.Sprite + atlas`.
- **Doppelter HUD-Render moeglich** — wenn jemand Pixi aktiviert und der Stage-Manager scheitert (z. B. WebGL-Context-Loss), faellt der Render-Pipeline auf Canvas2D zurueck — kein dauerhaft sichtbarer Bug, aber ein Frame Flicker moeglich
- **Performance-Gewinn nur teilweise sichtbar** — solange World-Layer (Sprites, Enemies, Drops) noch auf Canvas2D laeuft, kann Pixi nur den HUD-Anteil entlasten. Voller Gewinn nach r29
- **Mobile-WebGL2-Detection** — auf Geraeten mit niedriger `deviceMemory < 4 GB` bleibt Pixi auto-disabled

---

## Backlog (unveraendert)

- esbuild-Bundling
- Service-Worker `install`-Cleanup
- Funktions-Splits (`drawHud`, `updateMenuLayout`, `updateProfileDialogLayout`)
- Admin-2FA
- Storage-Konsolidierung

---

Erstellt: 02. Juni 2026.
