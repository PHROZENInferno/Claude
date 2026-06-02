# Pixi Migration Roadmap

**Projekt:** BudCatcher BudStorm – Drop Control
**Aktuell:** r28 – HUD-Layer auf Pixi
**Ziel:** Vollstaendige Pixi-Migration mit Canvas2D als Fallback

---

## Status-Matrix

| Phase | Release | Scope | Status |
|---|---|---|---|
| Backend-Abstraction | **r28** | `BCBSDCRenderBackend`, Stage-Manager, Asset-Bridge | ✅ Eingebaut |
| HUD-Layer | **r28** | Panels, Boss-Bar (Basic Migration) | ✅ Eingebaut |
| HUD-Sprites & Glow | r28.1 | HUD-Icons aus Atlas, Pixi-Filter fuer Glow | ⏳ Geplant |
| World-Layer | **r29** | Player, Drones, Enemies, Drops, Projectiles | ⏳ Geplant |
| Background/Parallax | r29 | bg_*.png Parallax via Pixi.Sprite | ⏳ Geplant |
| Menus/Dialoge | **r30** | Intro, Submenu, Profile, Settings, Game-Over | ⏳ Geplant |
| Cleanup | **r31** | Dead-Code-Removal in Canvas2D-Pfad, Bundling | ⏳ Geplant |
| Canvas2D-Fallback | r31+ | Beibehalten fuer Devices ohne WebGL2 (User-Wunsch) | ✅ Garantiert |

---

## Backend-Aktivierung

Der Default ist **Canvas2D**. Pixi wird automatisch aktiviert, wenn:
- WebGL2 verfuegbar ist
- `window.PIXI` global geladen ist (via `vendor/pixi/pixi.min.js`)
- Geraet nicht als Low-Power erkannt wird (`navigator.deviceMemory >= 4` UND `hardwareConcurrency >= 4`)

Manueller Override:
- **URL-Parameter:** `?renderBackend=pixi` oder `?renderBackend=canvas2d`
- **Window:** `window.BCBSDC_RENDER_BACKEND = "pixi"` vor Boot setzen
- **LocalStorage:** `localStorage.setItem("bcbsdc_render_backend", "pixi")`

Aktuelles Backend pruefen:
```js
window.BCBSDCRenderBackend.current();              // "pixi" | "canvas2d"
window.BCBSDCRenderBackend.isPixi();               // boolean
window.BCBSDCRenderBackend.getCapabilities();      // {webgl2, webgpu, pixiAvailable, lowPower, dpr}
```

---

## Architektur

### Layer-Hierarchie (Pixi-Stage)

```
PIXI.Application
└── stage (PIXI.Container, sortableChildren=true)
    ├── layer:bg       (zIndex=0)
    ├── layer:world    (zIndex=1)
    ├── layer:hud      (zIndex=2)
    └── layer:overlay  (zIndex=3)
```

Jedes Subsystem holt sich seinen Layer ueber:
```js
const hudLayer = window.BCBSDCPixiStageManager.getLayer(BCBSDCPixiStageManager.LAYER.HUD);
```

Layer haben `sortableChildren=true`, einzelne Sprites koennen also ihren `zIndex` setzen.

### DOM-Z-Index (alle Layer)

```
--bc-z-game: 0           (#gameCanvas, Canvas2D)
--bc-z-pixi-vfx: 5       (#pixiVfxCanvas, Pixi-VFX-Layer)
--bc-z-stage: 8          (#pixiStageCanvas, neue Pixi-Stage)
--bc-z-hud-overlay: 10
--bc-z-dom-input: 50
--bc-z-dialog-modal: 100
--bc-z-attract-overlay: 200
```

### Asset-Bridge

```js
// Holt Texture aus prebuilt-Atlas, oder Fallback aus dem normalen Bild-Cache
const texture = window.BCBSDCPixiAssets.getTextureForAsset("assets/img/pod/pod_skin-default.png");
const sprite = new PIXI.Sprite(texture);
```

Automatisches Caching ueber WeakMap + Map. Atlas-Lookup zuerst, dann HTMLImage-Fallback.

---

## r29 Plan: World-Layer

**Migration-Reihenfolge:**
1. **Background/Parallax** – einfach, kein Game-State, sofortiger visueller Boost
2. **Drops** – viele Sprites, hoher GC-Impact, ideales Pixi-Showcase
3. **Enemies** – mittlere Komplexitaet
4. **Player + Drones** – komplexe Animationen, mehrere Texturen
5. **Projectiles** – Bens-/Flame-Trails, Boom-Effekte

**Aufwand-Schaetzung:** ~3000–4000 LOC neu / ~800 LOC anzupassen.

**Risiko:** Hit-Detection-Logik bleibt in Canvas2D-Koordinaten — die Pixi-Container muessen pixelgenau dieselbe Welt-Koordinaten verwenden.

**Migration-Mechanik:**
- Pro Entity-Klasse einen `renderPixi(world)`-Hook ergaenzen
- `render-world.js` prueft `BCBSDCRenderBackend.isPixi()` und delegiert pro Entity an die Pixi-Variante oder das bestehende `ctx.drawImage`
- Zwischenstand: gemischter Rendering-Modus moeglich (z. B. Background auf Pixi, Enemies noch Canvas2D)

---

## r30 Plan: Menus & Dialoge

**Migrations-Reihenfolge:**
1. Game-Over-Overlay (am einfachsten, statisch)
2. Pause-Settings (begrenzte Interaktion)
3. Submenu / Hall-of-Flame / Hub
4. Profile-Select / Profile-Create / Confirm
5. Intro-Screen (komplexes Layout + Animation)

**Spezielles:**
- Maus-/Touch-Events: Pixi-Layer bekommt `pointer-events: auto` und `app.stage.eventMode = "static"`
- DOM-Inputs (`<input>` Felder) bleiben DOM-basiert mit z-index 50 (ueber Pixi-Stage)
- Text-Rendering: alle `ctx.fillText`-Aufrufe -> `PIXI.Text` mit BitmapFont oder dynamic style

**Aufwand:** ~2000 LOC neu.

---

## r31 Plan: Cleanup

**Schritte:**
1. Dead-Code in Canvas2D-Pfaden markieren (`/** @deprecated r31 */`)
2. esbuild-Bundling auf 222 Scripts → 4 Bundles (boot, runtime, gameplay, gfx)
3. Tree-Shaking aktivieren — alle nicht-erreichten Canvas2D-Helper werden entfernt
4. **Canvas2D-Fallback** in eigenes `canvas2d-fallback.bundle.js`, das nur geladen wird, wenn WebGL2 fehlt (gemaess User-Wunsch behalten)

**Erwartete Bundle-Groesse:**
- Heute: ~1.8 MB unminified JS, 222 sequenzielle HTTP-Requests
- Nach r31: ~700 KB minified, 4 parallel ladbare Bundles
- Erwarteter FCP-Gewinn: 6.6 s → 1.4 s auf 3G

---

## Testing-Strategie

**Pro Phase:**
1. **Visual Regression** – Vor/Nach-Screenshot je Scene auf Desktop + Mobile
2. **Performance** – fps-Counter ueber `runtime-diagnostics.html`; Ziel: >55 fps stabil auf Mid-Range Mobile
3. **Functional** – Bestehende Smoke-Skripte in `tools/*-smoke.js` muessen weiterhin passen
4. **Backend-Toggle** – `?renderBackend=canvas2d` und `?renderBackend=pixi` muessen jeweils ein voll spielbares Spiel liefern

**Acceptance Criteria pro Release:**
- ✅ Beide Backends starten ohne JS-Errors
- ✅ Pixi-Backend rendert die migrierten Layer korrekt
- ✅ Canvas2D-Backend rendert ALLES korrekt (Fallback bleibt voll funktional)
- ✅ ESLint clean
- ✅ Smoke-Tests pass

---

## Rollback-Strategie

Jede Migration ist hinter dem Feature-Flag versteckt. Wenn ein Problem auf Pixi auftritt:
```js
localStorage.setItem("bcbsdc_render_backend", "canvas2d");
location.reload();
```

Damit ist sofort der vollstaendige Canvas2D-Pfad wieder aktiv — kein Game-Breaker auf produktiven Devices.

---

Erstellt: 02. Juni 2026 · Version: r28
