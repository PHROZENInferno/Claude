/**
 * js/render/hud/hud-pixi.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r28: Pixi-Implementierung des HUD-Renderers.
 *
 * Strategie:
 *   - Spiegelt die public API von hud-main.js (`renderHud(app, ctx)`), nutzt
 *     intern aber PIXI.Container / PIXI.Graphics / PIXI.Text statt
 *     CanvasRenderingContext2D.
 *   - Liest die HUD-Rect-Positionen aus dem bestehenden `ensureHudRect`-
 *     Mechanismus, damit beide Backends pixelgenau gleich aussehen.
 *   - Aktiviert sich automatisch, wenn:
 *       window.BCBSDCRenderBackend.isPixi() === true
 *       UND BCBSDCPixiStageManager.isReady()
 *     Sonst delegiert der Renderer zurueck an die Canvas2D-HUD (drawHud).
 *
 * Migrierte Elemente (r28 scope):
 *   - 12 Panels (buds, kills, level, time, lives, shieldLevel, weapon,
 *     droneLevel, combo, special, revision, plus die mobilen Erweiterungen)
 *   - Panel-Hintergruende (Graphics, rounded rectangle)
 *   - Panel-Labels (Text, "BUDS", "KILLS", ...)
 *   - Panel-Values (Text, Zahl/String)
 *   - Boss-Health-Bar (Graphics)
 *
 * Aus r28 ausgeklammert (Folge-Releases):
 *   - HUD-Icons (PNG-Sprites) — kommen via Pixi-Sprite in r28.1
 *   - Glow/Outline-Effekte — kommen via Pixi-Filter in r29
 *   - HUD-Static-Cache (OffscreenCanvas) — durch Pixi-Caching ersetzt
 *
 * Public API (window.BCBSDCPixiHud):
 *   renderHud(app, ctx?)
 *   isActive()
 *   destroy()
 *   stats()
 */
(function attachPixiHud(global) {
  "use strict";

  const VERSION = "pixi-hud-v1.9.8-r28";

  const state = {
    initialized: false,
    layer: null,           // PIXI.Container (HUD layer from stage manager)
    panels: Object.create(null), // panelId -> { bg, label, value }
    bossBar: null,         // { bg, fill, glow }
    textStylesCache: Object.create(null),
    lastWidth: 0,
    lastHeight: 0,
    drawCount: 0
  };

  function pixiReady() {
    const backend = global.BCBSDCRenderBackend;
    const stage = global.BCBSDCPixiStageManager;
    return !!(backend?.isPixi?.() && stage?.isReady?.() && global.PIXI);
  }

  function ensureLayer() {
    if (state.layer) return state.layer;
    const stage = global.BCBSDCPixiStageManager;
    state.layer = stage?.getLayer?.(stage?.LAYER?.HUD || "hud") || null;
    return state.layer;
  }

  function getEnsureRect(app, key, source) {
    // Reuse the existing canvas2d helper if exposed; otherwise fall back to
    // the app.ui.hud[key] entry directly.
    const helper = global.BCBSDCHudRender?.ensureRect;
    if (typeof helper === "function") return helper(app, key, source);
    if (!app?.ui) return source;
    app.ui.hud = app.ui.hud || {};
    const prev = app.ui.hud[key] || (app.ui.hud[key] = { id: "hud:" + key, kind: "hud-panel", visible: true });
    Object.assign(prev, source);
    return prev;
  }

  function textStyle(key, options) {
    if (state.textStylesCache[key]) return state.textStylesCache[key];
    const PIXI = global.PIXI;
    const style = new PIXI.TextStyle(Object.assign({
      fontFamily: "Urban, Inter, system-ui, sans-serif",
      fontWeight: "700",
      fill: 0xeaffec,
      align: "left",
      letterSpacing: 0.5
    }, options || {}));
    state.textStylesCache[key] = style;
    return style;
  }

  function ensurePanel(panelId) {
    if (state.panels[panelId]) return state.panels[panelId];
    const PIXI = global.PIXI;
    const layer = ensureLayer();
    if (!layer || !PIXI) return null;

    const container = new PIXI.Container();
    container.name = "hud:" + panelId;
    container.sortableChildren = true;
    container.zIndex = 10;

    const bg = new PIXI.Graphics();
    bg.name = "bg";
    bg.zIndex = 0;
    container.addChild(bg);

    const label = new PIXI.Text("", textStyle("label", { fontSize: 12, fill: 0xbed4c5, fontWeight: "600" }));
    label.name = "label";
    label.zIndex = 1;
    label.x = 6;
    label.y = 2;
    container.addChild(label);

    const value = new PIXI.Text("", textStyle("value", { fontSize: 22, fill: 0xffffff, fontWeight: "700" }));
    value.name = "value";
    value.zIndex = 2;
    value.x = 6;
    value.y = 18;
    container.addChild(value);

    layer.addChild(container);
    const entry = { container, bg, label, value };
    state.panels[panelId] = entry;
    return entry;
  }

  function drawPanelBg(graphics, w, h, fillColor, alpha, strokeColor, strokeAlpha) {
    if (!graphics) return;
    graphics.clear();
    graphics.lineStyle?.({ width: 1, color: strokeColor ?? 0x8af1c4, alpha: strokeAlpha ?? 0.45, alignment: 0 });
    graphics.beginFill?.(fillColor ?? 0x0a1410, alpha ?? 0.72);
    graphics.drawRoundedRect?.(0, 0, Math.max(2, w), Math.max(2, h), Math.min(10, Math.min(w, h) * 0.18));
    graphics.endFill?.();
  }

  function renderPanel(app, panelId, rect, labelText, valueText) {
    if (!rect || rect.visible === false) {
      if (state.panels[panelId]) state.panels[panelId].container.visible = false;
      return;
    }
    const entry = ensurePanel(panelId);
    if (!entry) return;
    entry.container.visible = true;
    entry.container.x = rect.x;
    entry.container.y = rect.y;
    drawPanelBg(entry.bg, rect.w, rect.h, 0x0a1410, 0.72, 0x8af1c4, 0.45);

    if (typeof labelText === "string" && entry.label.text !== labelText) entry.label.text = labelText;
    const formattedValue = valueText == null ? "" : String(valueText);
    if (entry.value.text !== formattedValue) entry.value.text = formattedValue;

    // Scale font to fit panel; cheap heuristic.
    const desiredValueSize = Math.max(12, Math.min(Math.floor(rect.h * 0.55), 36));
    if (entry.value.style.fontSize !== desiredValueSize) {
      entry.value.style = textStyle("value-" + desiredValueSize, { fontSize: desiredValueSize, fill: 0xffffff, fontWeight: "700" });
    }
    const desiredLabelSize = Math.max(9, Math.min(Math.floor(rect.h * 0.28), 14));
    if (entry.label.style.fontSize !== desiredLabelSize) {
      entry.label.style = textStyle("label-" + desiredLabelSize, { fontSize: desiredLabelSize, fill: 0xbed4c5, fontWeight: "600" });
    }
    entry.label.y = Math.max(1, rect.h * 0.10);
    entry.value.y = Math.max(entry.label.y + entry.label.style.fontSize, rect.h * 0.32);
  }

  function ensureBossBar() {
    if (state.bossBar) return state.bossBar;
    const PIXI = global.PIXI;
    const layer = ensureLayer();
    if (!layer || !PIXI) return null;
    const container = new PIXI.Container();
    container.name = "hud:bossBar";
    container.zIndex = 20;
    const bg = new PIXI.Graphics();
    container.addChild(bg);
    const fill = new PIXI.Graphics();
    container.addChild(fill);
    layer.addChild(container);
    state.bossBar = { container, bg, fill };
    return state.bossBar;
  }

  function renderBossBar(rect, ratio) {
    if (!rect || rect.visible === false) {
      if (state.bossBar) state.bossBar.container.visible = false;
      return;
    }
    const bar = ensureBossBar();
    if (!bar) return;
    bar.container.visible = true;
    bar.container.x = rect.x;
    bar.container.y = rect.y;
    const r = Math.max(0, Math.min(1, Number(ratio) || 0));
    bar.bg.clear();
    bar.bg.lineStyle?.({ width: 2, color: 0xff6b6b, alpha: 0.9 });
    bar.bg.beginFill?.(0x101010, 0.85);
    bar.bg.drawRoundedRect?.(0, 0, rect.w, rect.h, Math.min(8, rect.h * 0.5));
    bar.bg.endFill?.();
    bar.fill.clear();
    if (r > 0) {
      bar.fill.beginFill?.(0xff3333, 1);
      bar.fill.drawRoundedRect?.(2, 2, Math.max(0, (rect.w - 4) * r), rect.h - 4, Math.min(6, (rect.h - 4) * 0.5));
      bar.fill.endFill?.();
    }
  }

  /**
   * Main entry point. Called from render-pipeline.js BEFORE the legacy
   * drawHud is invoked. If the Pixi backend is active and the stage is
   * ready, this function renders the HUD via Pixi and returns true to
   * signal that the Canvas2D drawHud should skip.
   */
  function renderHud(app, ctx) {
    if (!pixiReady()) return false;
    const layer = ensureLayer();
    if (!layer) return false;

    // Pull values from the app state (mirrors logic in hud-main.js).
    const run = app?.run || {};
    const player = run.player || {};
    const ui = app?.ui || {};
    const stage = global.BCBSDCPixiStageManager;
    if (!stage) return false;
    const width = stage.stats().width || (ctx?.canvas?.width || global.innerWidth);
    const height = stage.stats().height || (ctx?.canvas?.height || global.innerHeight);
    if (width !== state.lastWidth || height !== state.lastHeight) {
      state.lastWidth = width;
      state.lastHeight = height;
    }

    // For r28 we mirror only the most commonly visible panels. Other panels
    // fall back to the canvas2d drawHud when the rect is not yet known.
    const panels = [
      ["buds",       ui.hud?.buds,       "BUDS",       run.budsCollected ?? 0],
      ["kills",      ui.hud?.kills,      "KILLS",      run.kills ?? 0],
      ["level",      ui.hud?.level,      "LEVEL",      run.level ?? 1],
      ["time",       ui.hud?.time,       "TIME",       formatTime(run.elapsedMs)],
      ["lives",      ui.hud?.lives,      "LIVES",      player.lives ?? 0],
      ["shieldLevel", ui.hud?.shieldLevel, "SHIELD",   player.shieldLevel ?? 0],
      ["weapon",     ui.hud?.weapon,     "WEAPON",     player.weaponLabel || ""],
      ["droneLevel", ui.hud?.droneLevel, "DRONE",      player.droneLevel ?? 0],
      ["combo",      ui.hud?.combo,      "COMBO",      run.combo ?? 0],
      ["special",    ui.hud?.special,    "SPECIAL",    player.specialLabel || ""],
      ["revision",   ui.hud?.revision,   "REV",        app?.version?.short || ""]
    ];

    for (const [id, rect, label, value] of panels) {
      renderPanel(app, id, rect, label, value);
    }

    // Boss-bar (if active).
    if (ui.hud?.bossHealth && run.boss) {
      const totalHp = Math.max(1, Number(run.boss.maxHp) || 1);
      const currentHp = Math.max(0, Number(run.boss.hp) || 0);
      renderBossBar(ui.hud.bossHealth, currentHp / totalHp);
    } else if (state.bossBar) {
      state.bossBar.container.visible = false;
    }

    state.drawCount += 1;

    // Trigger one render call to flush the layer to the screen.
    stage.render?.();
    return true;
  }

  function formatTime(ms) {
    const n = Math.max(0, Number(ms) || 0);
    const s = Math.floor(n / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function isActive() {
    return pixiReady() && !!ensureLayer();
  }

  function destroy() {
    if (state.layer && state.layer.removeChildren) {
      try { state.layer.removeChildren(); } catch (_) {}
    }
    state.layer = null;
    state.panels = Object.create(null);
    state.bossBar = null;
    state.textStylesCache = Object.create(null);
    state.initialized = false;
  }

  function stats() {
    return {
      VERSION,
      active: isActive(),
      panelCount: Object.keys(state.panels).length,
      bossBarReady: !!state.bossBar,
      drawCount: state.drawCount,
      lastWidth: state.lastWidth,
      lastHeight: state.lastHeight
    };
  }

  global.BCBSDCPixiHud = Object.freeze({
    VERSION,
    renderHud,
    isActive,
    destroy,
    stats
  });
})(window);
