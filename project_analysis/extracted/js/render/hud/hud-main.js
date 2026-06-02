// render/hud/hud-main.js
// 1.3.93: split from render/render-hud.js; attaches HUD hud-main methods to Renderer.
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/hud/hud-main.js");

Renderer.prototype.drawGameOverlay = function drawGameOverlay(app) {
    const rect = this.computeOverlayRect(app);
    this.lastOverlayRect = rect;
    // 1.3.84: legacy HUD overlay removed.
    // Gameplay now uses a fully procedural in-engine HUD for both desktop and mobile.
  };
Renderer.prototype.drawHud = function drawHud(app) {
    if (!app.run) { this._hideHudOverlay?.(); return; }

    let ctx = this.ctx;
    const r = this.lastOverlayRect;

    if (!r || r.w <= 0 || r.h <= 0) { this._hideHudOverlay?.(); return; }
    const gameplayHudReady = app?.scene === global.Scenes?.GAME && app?.gameplayStarted === true && app?.run?.active && !app?.run?.gameOver && !app?.run?.paused;
    if (!gameplayHudReady) { this._hideHudOverlay?.(); return; }

    const hudState = global.BCBSDCHudState?.collect?.(app) || null;
    if (!hudState?.ready) { this._hideHudOverlay?.(); return; }
    const hudValues = hudState.values || {};
    const hudVariant = global.BCBSDCArcadeModes?.resolve?.(app)?.key || app?.run?.arcadeVariant || app?.arcadeVariant || "classic";
    const hudReduced = {
      variant: hudVariant,
      showBuds: hudVariant !== "bug_hunter",
      showKills: hudVariant !== "bud_bunker",
      showShield: hudVariant !== "bud_bunker",
      showWeapon: hudVariant !== "bud_bunker",
      showWeaponTimer: hudVariant !== "bud_bunker",
      showDrones: hudVariant === "classic",
      showSpecial: hudVariant !== "bud_bunker",
      showCombo: hudVariant !== "bud_bunker",
      showArcadeEvents: hudVariant === "classic"
    };
    const hudShow = (key) => hudReduced[key] !== false;
    const hudTimers = hudState.timers || {};
    const elapsedWhole = Math.max(0, Math.floor(Number(hudValues.elapsedWhole || 0)));
    const timeText = hudValues.timeText || this._getCachedTimeText("hud", elapsedWhole);
    const weaponLevel = Math.max(0, Math.floor(Number(hudValues.weaponLevel || 0)));
    const drones = hudState.drones || EMPTY_ARRAY;
    const droneLevel = Math.max(0, Math.floor(Number(hudValues.droneLevel || 0)));
    const shieldLevel = Math.max(0, Math.floor(Number(hudValues.shieldLevel || 0)));
    const specialName = hudValues.specialName || "-";
    const mobileHud = this.isMobileHudLayout(r);
    const fontPx = Math.max(11, Math.min(32, Math.round(r.h * (mobileHud ? 0.046 : 0.027))));

    // HUD-Werte sitzen auf den gelieferten 1536x1024-Slice-Ankern.
    const topY = r.y + r.h * 0.050;
    const auxY = r.y + r.h * 0.128;

    const budsX = r.x + r.w * 0.115;
    const killsX = r.x + r.w * 0.272;
    const levelX = r.x + r.w * 0.375;
    const timeX = r.x + r.w * 0.457;
    const livesX = r.x + r.w * 0.552;
    const shieldLevelX = r.x + r.w * 0.610;
    const weaponX = r.x + r.w * 0.708;
    const specialX = r.x + r.w * 0.840;
    const droneLevelX = r.x + r.w * 0.465;
    const comboX = r.x + r.w * 0.668;
    const revX = r.x + r.w * 0.985;
    const revY = r.y + r.h * 0.978;
    const mobileHudLayout = mobileHud ? this.getMobileHudSliceLayout(r) : null;

    app.ui = app.ui || {};
    app.ui.hud = app.ui.hud || {};

    const fixedHudLayout = mobileHud
      ? {
          // Mobile HUD fix 1.3.84: previous boxes reused old tiny overlay text fields, which caused self-overlap.
          // Use dedicated larger panel rectangles instead.
          // 1.9.8 hotfix-r26: widen gaps from 0.012 -> 0.020 to prevent stroke/glow overflow
          // collisions between adjacent boxes on narrow mobile viewports (<= 360px).
          buds:        { rx: 0.018, ry: 0.018, rw: 0.225, rh: 0.042 },
          kills:       { rx: 0.265, ry: 0.018, rw: 0.225, rh: 0.042 },
          level:       { rx: 0.512, ry: 0.018, rw: 0.135, rh: 0.042 },
          time:        { rx: 0.665, ry: 0.018, rw: 0.317, rh: 0.042 },
          lives:       { rx: 0.018, ry: 0.070, rw: 0.142, rh: 0.040 },
          shieldLevel: { rx: 0.182, ry: 0.070, rw: 0.142, rh: 0.040 },
          weapon:      { rx: 0.344, ry: 0.070, rw: 0.190, rh: 0.040 },
          droneLevel:  { rx: 0.554, ry: 0.070, rw: 0.170, rh: 0.044 },
          combo:       { rx: 0.744, ry: 0.070, rw: 0.138, rh: 0.044 },
          special:     { rx: 0.018, ry: 0.122, rw: 0.490, rh: 0.036 },
          revision:    { rx: 0.772, ry: 0.122, rw: 0.210, rh: 0.036 },
          weaponTimer: { rx: 0.018, ry: 0.063, rw: 0.964, rh: 0.006 },
          droneLed1:   { rx: 0.555, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed2:   { rx: 0.585, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed3:   { rx: 0.615, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed4:   { rx: 0.645, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed5:   { rx: 0.675, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed6:   { rx: 0.705, ry: 0.125, rw: 0.018, rh: 0.025 },
          droneLed7:   { rx: 0.725, ry: 0.121, rw: 0.018, rh: 0.025 }
        }
      : {
          // Desktop HUD fix 1.3.84: dedicated panel boxes with enough width/height for icon + label + value.
          buds:        { rx: 0.018, ry: 0.018, rw: 0.120, rh: 0.050 },
          kills:       { rx: 0.145, ry: 0.018, rw: 0.108, rh: 0.050 },
          level:       { rx: 0.260, ry: 0.018, rw: 0.082, rh: 0.050 },
          time:        { rx: 0.349, ry: 0.018, rw: 0.095, rh: 0.050 },
          lives:       { rx: 0.451, ry: 0.018, rw: 0.082, rh: 0.050 },
          shieldLevel: { rx: 0.540, ry: 0.018, rw: 0.090, rh: 0.050 },
          weapon:      { rx: 0.637, ry: 0.018, rw: 0.118, rh: 0.056 },
          special:     { rx: 0.765, ry: 0.018, rw: 0.170, rh: 0.050 },
          weaponTimer: { rx: 0.018, ry: 0.076, rw: 0.917, rh: 0.007 },
          droneLevel:  { rx: 0.275, ry: 0.084, rw: 0.145, rh: 0.052 },
          combo:       { rx: 0.428, ry: 0.084, rw: 0.125, rh: 0.052 },
          revision:    { rx: 0.815, ry: 0.952, rw: 0.170, rh: 0.032 },
          droneLed1:   { rx: 0.568, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed2:   { rx: 0.593, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed3:   { rx: 0.618, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed4:   { rx: 0.643, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed5:   { rx: 0.668, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed6:   { rx: 0.693, ry: 0.094, rw: 0.020, rh: 0.028 },
          droneLed7:   { rx: 0.718, ry: 0.094, rw: 0.020, rh: 0.028 }
        };

    const getProjectHudLayout = (key) => {
      const cfg = window.BCBSDC_PROJECT_CONFIG || null;
      const layout = cfg?.layout || null;
      if (!layout) return null;
      const path = `ui.hud.${key}`;
      const entry = layout[path];
      if (!entry || typeof entry !== "object") return null;
      return entry;
    };

    const ensureHudRect = (key, label, cx, cy, w, h, opts = {}) => {
      const store = app.ui.hud;
      const prev = store[key] && typeof store[key] === "object" ? store[key] : {};
      // 1.3.84: procedural HUD uses its own panel layout. The old generated
      // ui.hud.* project anchors belong to the removed static overlay and made
      // drone/combo/weapon boxes too small or overlapping.
      const projectRect = fixedHudLayout[key];
      const rect = prev;
      rect.id = rect.id || `hud:${key}`;
      rect.label = label;
      rect.kind = opts.kind || "hud";
      rect.screen = "GAME";
      rect.debugGenerated = true;
      rect.visible = true;
      rect.enabled = true;
      rect.zIndex = Number.isFinite(rect.zIndex) ? rect.zIndex : (opts.zIndex || 0);

      const runtimeRx = Number(rect.rx);
      const runtimeRy = Number(rect.ry);
      const runtimeRw = Number(rect.rw);
      const runtimeRh = Number(rect.rh);
      const hasRuntimeHudLayout = !!rect.debugRuntimeEdited && Number.isFinite(runtimeRx) && Number.isFinite(runtimeRy);

      if (hasRuntimeHudLayout) {
        rect.x = r.x + runtimeRx * r.w;
        rect.y = r.y + runtimeRy * r.h;
        rect.w = Number.isFinite(runtimeRw) && runtimeRw > 0 ? runtimeRw * r.w : w;
        rect.h = Number.isFinite(runtimeRh) && runtimeRh > 0 ? runtimeRh * r.h : h;
        rect.debugLocked = true;
      } else if (projectRect) {
        const rx = Number(projectRect.rx);
        const ry = Number(projectRect.ry);
        const rw = Number(projectRect.rw);
        const rh = Number(projectRect.rh);

        if (Number.isFinite(rx) && Number.isFinite(ry)) {
          rect.x = r.x + rx * r.w;
          rect.y = r.y + ry * r.h;
          rect.w = Number.isFinite(rw) && rw > 0 ? rw * r.w : w;
          rect.h = Number.isFinite(rh) && rh > 0 ? rh * r.h : h;
        } else {
          // Legacy-Fallback für alte x/y/w/h-Debugwerte.
          // 1.9.8 hotfix-r27: prefer BCBSDCDesignRef over hard-coded 1536x1024.
          const cfg = window.BCBSDC_PROJECT_CONFIG || {};
          const refDesign = window.BCBSDCDesignRef?.HUD_FALLBACK || { w: 2724, h: 1440 };
          const designW = Math.max(1, Number(cfg.game?.designWidth || cfg.game?.baseWidth || refDesign.w));
          const designH = Math.max(1, Number(cfg.game?.designHeight || cfg.game?.baseHeight || refDesign.h));
          const sx = r.w / designW;
          const sy = r.h / designH;
          const px = Number(projectRect.x);
          const py = Number(projectRect.y);
          const pw = Number(projectRect.w);
          const ph = Number(projectRect.h);
          rect.x = Number.isFinite(px) ? r.x + px * sx : cx - w * 0.5;
          rect.y = Number.isFinite(py) ? r.y + py * sy : cy - h * 0.5;
          rect.w = Number.isFinite(pw) && pw > 0 ? pw * sx : w;
          rect.h = Number.isFinite(ph) && ph > 0 ? ph * sy : h;
        }
        rect.debugLocked = projectRect.debugLocked !== false;
      } else if (!rect.debugLocked) {
        rect.x = cx - w * 0.5;
        rect.y = cy - h * 0.5;
        rect.w = w;
        rect.h = h;
      } else {
        rect.w = Number.isFinite(rect.w) ? rect.w : w;
        rect.h = Number.isFinite(rect.h) ? rect.h : h;
      }
      store[key] = rect;
      return rect;
    };

    const valW = Math.max(48, r.w * 0.062);
    const valH = Math.max(18, fontPx * 1.85);
    const specialW = Math.max(122, r.w * 0.16);
    const comboW = Math.max(52, r.w * 0.06);
    const revW = Math.max(120, r.w * 0.14);
    let ledSize = Math.max(14, Math.min(24, r.h * 0.030));
    let ledGap = Math.max(18, ledSize * 1.45);
    let ledStartX = r.x + r.w * 0.350;

    const panelCenterX = (panelKey, fallback) => {
      const p = mobileHudLayout?.[panelKey];
      return p ? p.x + p.w * 0.5 : fallback;
    };
    const panelCenterY = (panelKey, fallback) => {
      const p = mobileHudLayout?.[panelKey];
      return p ? p.y + p.h * 0.5 : fallback;
    };
    const panelW = (panelKey, fallback, frac = 0.86) => {
      const p = mobileHudLayout?.[panelKey];
      return p ? Math.max(18, p.w * frac) : fallback;
    };
    const panelH = (panelKey, fallback, frac = 0.72) => {
      const p = mobileHudLayout?.[panelKey];
      return p ? Math.max(14, p.h * frac) : fallback;
    };

    const mobileLivesX = mobileHudLayout?.lebenSchild ? mobileHudLayout.lebenSchild.x + mobileHudLayout.lebenSchild.w * 0.32 : livesX;
    const mobileShieldX = mobileHudLayout?.lebenSchild ? mobileHudLayout.lebenSchild.x + mobileHudLayout.lebenSchild.w * 0.73 : shieldLevelX;
    const mobileLivesY = mobileHudLayout?.lebenSchild ? mobileHudLayout.lebenSchild.y + mobileHudLayout.lebenSchild.h * 0.52 : topY;
    const mobileDroneTextX = mobileHudLayout?.dronesBar ? mobileHudLayout.dronesBar.x + mobileHudLayout.dronesBar.w * 0.10 : droneLevelX;
    const mobileDroneTextY = mobileHudLayout?.dronesBar ? mobileHudLayout.dronesBar.y + mobileHudLayout.dronesBar.h * 0.52 : topY;

    const getWeaponTimerCaps = (level) => {
      const timers = globalThis.CONFIG?.WEAPON_DEGRADE?.brackets || [];
      const lv = Math.max(1, Math.min(15, Math.floor(Number(level || 1))));
      for (const bracket of timers) {
        const min = Math.max(1, Math.floor(Number(bracket?.minLevel ?? 1)));
        const max = Math.max(min, Math.floor(Number(bracket?.maxLevel ?? 15)));
        if (lv >= min && lv <= max) {
          return {
            weapon: Math.max(3, Number(bracket?.weaponTimer ?? 24)),
            downgrade: Math.max(1.5, Number(bracket?.downgradeTimer ?? 6))
          };
        }
      }
      return { weapon: 24, downgrade: 6 };
    };

    if (mobileHudLayout?.dronesBar) {
      ledSize = Math.max(8, Math.min(18, mobileHudLayout.dronesBar.h * 0.34));
      ledGap = Math.max(ledSize * 1.15, mobileHudLayout.dronesBar.w * 0.075);
      ledStartX = mobileHudLayout.dronesBar.x + mobileHudLayout.dronesBar.w * 0.36;
    }

    const budsRect = ensureHudRect("buds", "HUD Buds", panelCenterX("buds", budsX), panelCenterY("buds", topY), panelW("buds", valW), panelH("buds", valH));
    const killsRect = ensureHudRect("kills", "HUD Kills", panelCenterX("killed", killsX), panelCenterY("killed", topY), panelW("killed", valW), panelH("killed", valH));
    const levelRect = ensureHudRect("level", "HUD Stage", panelCenterX("level", levelX), panelCenterY("level", topY), panelW("level", valW), panelH("level", valH));
    const timeRect = ensureHudRect("time", "HUD Time", panelCenterX("time", timeX), panelCenterY("time", topY), panelW("time", valW), panelH("time", valH));
    const livesRect = ensureHudRect("lives", "HUD Lives", mobileLivesX, mobileLivesY, mobileHudLayout?.lebenSchild ? mobileHudLayout.lebenSchild.w * 0.24 : valW, panelH("lebenSchild", valH));
    const weaponRect = ensureHudRect("weapon", "HUD Weapon Level", panelCenterX("weapon", weaponX), panelCenterY("weapon", topY), panelW("weapon", valW), panelH("weapon", valH));
    const weaponTimerRect = ensureHudRect("weaponTimer", "HUD Weapon/Downgrade Timer", panelCenterX("weapon", weaponX), panelCenterY("weapon", topY) + panelH("weapon", valH) * 0.70, panelW("weapon", valW, 0.78), Math.max(8, panelH("weapon", valH, 0.40)), { kind: "hud-bar", zIndex: 2 });
    const droneLevelRect = ensureHudRect("droneLevel", "HUD Drone Level", mobileDroneTextX, mobileDroneTextY, mobileHudLayout?.dronesBar ? mobileHudLayout.dronesBar.w * 0.16 : valW, panelH("dronesBar", valH));
    const shieldLevelRect = ensureHudRect("shieldLevel", "HUD Shield Level", mobileShieldX, mobileLivesY, mobileHudLayout?.lebenSchild ? mobileHudLayout.lebenSchild.w * 0.22 : valW, panelH("lebenSchild", valH));
    const comboRect = ensureHudRect("combo", "HUD Combo", panelCenterX("comboBar", comboX), panelCenterY("comboBar", topY), panelW("comboBar", comboW, 0.36), panelH("comboBar", valH, 0.72));
    const specialRect = ensureHudRect("special", "HUD Special", panelCenterX("special", specialX), panelCenterY("special", auxY), panelW("special", specialW, 0.88), panelH("special", valH));
    const revRect = ensureHudRect("revision", "HUD Revision", revX, revY, revW, Math.max(14, fontPx * 1.45), { kind: "hud-meta" });

    const ledRects = [];
    for (let i = 0; i < 7; i += 1) {
      ledRects.push(
        ensureHudRect(
          `droneLed${i + 1}`,
          `HUD Drone LED ${i + 1}`,
          ledStartX + i * ledGap,
          mobileHudLayout?.dronesBar ? (mobileHudLayout.dronesBar.y + mobileHudLayout.dronesBar.h * 0.52) : auxY,
          ledSize,
          ledSize,
          { kind: "hud-led", zIndex: 4 }
        )
      );
    }

    const stabilizeWeaponTimerRect = () => {
      if (!weaponTimerRect || !hudShow('showWeaponTimer')) return;
      // 1.4.8: timer lane owns the full second HUD row. The weapon-upgrade timer
      // and downgrade timer sit on one horizontal rail, not in stacked boxes.
      const leftPad = r.w * (mobileHud ? 0.035 : 0.025);
      const rightPad = r.w * (mobileHud ? 0.035 : 0.085);
      // 1.9.7: timer rail sits between the first and second HUD rows. Height is
      // intentionally about half of the former timer lane so it cannot cover
      // row-two values, but it still carries compact labels inside the active glow.
      const topRowBottom = r.y + r.h * (mobileHud ? 0.060 : 0.068);
      const secondRowTop = r.y + r.h * (mobileHud ? 0.070 : 0.084);
      const slotH = Math.max(5, secondRowTop - topRowBottom);
      const rowH = Math.max(5, Math.min(mobileHud ? 9 : 10, slotH * 0.72, r.h * (mobileHud ? 0.010 : 0.011)));
      const rowY = topRowBottom + Math.max(0, (slotH - rowH) * 0.5);
      weaponTimerRect.x = Math.round(r.x + leftPad);
      weaponTimerRect.y = Math.round(rowY);
      weaponTimerRect.w = Math.max(96, Math.round(r.w - leftPad - rightPad));
      weaponTimerRect.h = Math.round(rowH);
      weaponTimerRect.debugLocked = true;
      weaponTimerRect.debugBetweenHudRows = true;
      weaponTimerRect.debugFullSecondHudLane = true;
      weaponTimerRect.debugAutoAnchored = true;
    };
    stabilizeWeaponTimerRect();

    const rectCenterX = (rect) => rect.x + rect.w * 0.5;
    const rectCenterY = (rect) => rect.y + rect.h * 0.5;

    // Static procedural HUD contours: built once into a transparent overlay cache.
    // 1.3.84: the frame/panel artwork is not drawn on the gameplay canvas every frame.
    // Only the HUD outputs (values, timers, LEDs) are refreshed live on the dynamic overlay.
    const buildHudStatic = (staticCtx) => {
      staticCtx.save();
      const topBandH = Math.max(fontPx * (mobileHud ? 6.8 : 4.8), r.h * (mobileHud ? 0.205 : 0.145));

      // No global background band; mobile has its own lightweight cropped cache.
      // 1.3.84: Keine globale blaue Top-Box mehr hinter den HUD-Panels.
      // Ursache: Der Static-Cache hatte zusaetzlich zu den Einzelpanels einen
      // grossen cyan/blauen Rahmen plus Telemetry-Rails ueber die komplette
      // HUD-Zone gezeichnet. Dieser wirkte wie eine Hintergrundbox hinter den
      // HUD-Boxen. Ab jetzt bleiben nur die einzelnen contour-only Panels.

      // Statische Labels/Icons wird einmal in den HUD-Static-Cache gebacken;
      // live werden nur noch Werte, Timer und LEDs aktualisiert.
      const panelMap = (mobileHud
        ? [
            ['buds', budsRect, 'Buds', 'showBuds'],
            ['kills', killsRect, 'Kills', 'showKills'],
            ['level', levelRect, 'Stage', true],
            ['time', timeRect, 'Time', true],
            ['lives', livesRect, 'Lives', true],
            ['shieldLevel', shieldLevelRect, 'Shield', 'showShield'],
            ['weapon', weaponRect, 'Weapon', 'showWeapon'],
            ['droneLevel', droneLevelRect, 'Drone', 'showDrones'],
            ['combo', comboRect, 'Combo', 'showCombo']
          ]
        : [
            ['buds', budsRect, 'Buds', 'showBuds'],
            ['kills', killsRect, 'Kills', 'showKills'],
            ['level', levelRect, 'Stage', true],
            ['time', timeRect, 'Time', true],
            ['lives', livesRect, 'Lives', true],
            ['shieldLevel', shieldLevelRect, 'Shield', 'showShield'],
            ['weapon', weaponRect, 'Weapon', 'showWeapon'],
            ['special', specialRect, 'Special', 'showSpecial'],
            ['droneLevel', droneLevelRect, 'Drone', 'showDrones'],
            ['combo', comboRect, 'Combo', 'showCombo'],
            ['revision', revRect, 'Build', true]
          ]).filter((entry) => entry[3] === true || hudShow(entry[3]));
      for (const [kind, panelRect, panelLabel] of panelMap) {
        this._drawHudPanel(staticCtx, panelRect, { kind, showIcon: !mobileHud && kind !== 'revision', mobileLite: mobileHud });
        this._drawHudStaticLabel(staticCtx, panelRect, panelLabel, kind, { noIcon: mobileHud || kind === 'revision' });
      }

      // 1.4.2: no separate timer mount panel. The dynamic rails below are the only
      // visual timer affordance, which prevents the bar background from covering
      // drone LEDs, Special boxes or lower HUD fields on desktop/mobile layouts.

      // Drone LED cluster contour only. Desktop-only; mobile uses the Drone value panel to avoid costly extra nodes.
      if (!mobileHud && hudShow('showDrones') && ledRects.length) {
        const x1 = Math.min(...ledRects.map((q) => q.x));
        const y1 = Math.min(...ledRects.map((q) => q.y));
        const x2 = Math.max(...ledRects.map((q) => q.x + q.w));
        const y2 = Math.max(...ledRects.map((q) => q.y + q.h));
        this._drawHudPanel(staticCtx, {
          x: x1 - Math.max(10, ledRects[0].w * 0.42),
          y: y1 - Math.max(8, ledRects[0].h * 0.35),
          w: (x2 - x1) + Math.max(20, ledRects[0].w * 0.84),
          h: (y2 - y1) + Math.max(16, ledRects[0].h * 0.70)
        }, { kind: 'droneLevel', showIcon: false, alpha: 0.90 });
      }
      staticCtx.restore();
    };

    const staticPanelRects = [
      hudShow('showBuds') ? budsRect : null,
      hudShow('showKills') ? killsRect : null,
      levelRect,
      timeRect,
      livesRect,
      hudShow('showShield') ? shieldLevelRect : null,
      hudShow('showWeapon') ? weaponRect : null,
      hudShow('showSpecial') && !mobileHud ? specialRect : null,
      hudShow('showDrones') ? droneLevelRect : null,
      hudShow('showCombo') ? comboRect : null,
      !mobileHud ? revRect : null,
      hudShow('showWeaponTimer') ? weaponTimerRect : null,
      ...(!mobileHud && hudShow('showDrones') ? ledRects : [])
    ].filter(Boolean);
    const hudStaticKey = [
      'hud-static-overlay-once-1.5.5',
      hudVariant,
      this.canvas?.width || 0,
      this.canvas?.height || 0,
      Math.round(Number(this.dpr || 1) * 1000),
      mobileHud ? 1 : 0,
      Math.round(r.x), Math.round(r.y), Math.round(r.w), Math.round(r.h),
      ...staticPanelRects.flatMap((q) => [Math.round(q.x), Math.round(q.y), Math.round(q.w), Math.round(q.h)])
    ].join(':');

    let hudStatic = this._bcbsdcHudStaticCache;
    if (!hudStatic || hudStatic.key !== hudStaticKey) {
      const logicalW = Math.max(1, Math.round(Number(this.layoutWidth || this.canvas?.clientWidth || r.w || this.canvas?.width || 960)));
      const fullLogicalH = Math.max(1, Math.round(Number(this.layoutHeight || this.canvas?.clientHeight || r.h || this.canvas?.height || 600)));
      const mobileStaticBottom = mobileHud
        ? Math.ceil(Math.max(...staticPanelRects.map((q) => Number(q.y || 0) + Number(q.h || 0)), 1) + Math.max(8, r.h * 0.012))
        : fullLogicalH;
      const logicalH = mobileHud ? Math.max(1, Math.min(fullLogicalH, mobileStaticBottom)) : fullLogicalH;
      // 1.3.84: mobile HUD cache is low-DPR and cropped to the HUD band. A full-screen high-DPR
      // static HUD canvas caused stalls/hangs on weaker phones even when global quality was LOW.
      // 1.9.8 hotfix-r27: do NOT pin Mobile DPR=1 anymore. Causes 1-px seams between
      // HUD overlay and Pixi VFX layer (which uses native devicePixelRatio).
      // Instead, follow the renderer dpr but cap at 2 on mobile for memory safety;
      // global.BCBSDC_HUD_DPR_FORCE can override (debug / low-end devices).
      const nativeDpr = Math.max(0.5, Math.min(4, Number(this.dpr || (this.canvas?.width ? this.canvas.width / logicalW : 1)) || 1));
      const forcedDpr = Number(global.BCBSDC_HUD_DPR_FORCE);
      const dpr = Number.isFinite(forcedDpr) && forcedDpr > 0
        ? Math.max(0.5, Math.min(4, forcedDpr))
        : mobileHud
          ? Math.max(1, Math.min(2, nativeDpr))
          : nativeDpr;
      const realW = Math.max(1, Math.round(logicalW * dpr));
      const realH = Math.max(1, Math.round(logicalH * dpr));
      let staticCanvas;
      if (typeof OffscreenCanvas !== 'undefined') {
        staticCanvas = new OffscreenCanvas(realW, realH);
      } else if (global.document?.createElement) {
        staticCanvas = global.document.createElement('canvas');
        staticCanvas.width = realW;
        staticCanvas.height = realH;
      }
      const staticCtx = staticCanvas?.getContext?.('2d', { alpha: true, desynchronized: true }) || staticCanvas?.getContext?.('2d');
      if (staticCtx) {
        if (typeof staticCtx.setTransform === 'function') staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        staticCtx.clearRect(0, 0, logicalW, logicalH);
        buildHudStatic(staticCtx);
        hudStatic = this._bcbsdcHudStaticCache = {
          key: hudStaticKey,
          canvas: staticCanvas,
          logicalW,
          logicalH,
          dpr
        };
      } else {
        hudStatic = null;
      }
    }

    let dynamicOverlayCtx = null;
    if (hudStatic?.canvas && this._presentHudStaticOverlay?.(hudStatic)) {
      dynamicOverlayCtx = this._beginHudDynamicOverlay?.(hudStatic) || null;
      if (dynamicOverlayCtx) {
        ctx = dynamicOverlayCtx;
      } else {
        this._hideHudOverlay?.();
        ctx.save();
        ctx.drawImage(hudStatic.canvas, 0, 0, hudStatic.logicalW, hudStatic.logicalH);
        ctx.restore();
      }
    } else if (hudStatic?.canvas) {
      this._hideHudOverlay?.();
      ctx.save();
      ctx.drawImage(hudStatic.canvas, 0, 0, hudStatic.logicalW, hudStatic.logicalH);
      ctx.restore();
    } else {
      this._hideHudOverlay?.();
      buildHudStatic(ctx);
    }

    ctx.save();
    const drawPanelValue = (rect, value, kind, options = {}) => {
      const palette = this._getHudPalette(kind);
      const hasIcon = options.noIcon !== true;
      const iconPad = hasIcon ? Math.max(14, Math.min(rect.w * 0.32, rect.h * 0.88)) : Math.max(10, rect.w * 0.06);
      const textX = rect.x + iconPad;
      const textMaxW = Math.max(8, rect.w - iconPad - Math.max(8, rect.w * 0.05));
      const valueY = rect.y + rect.h * 0.69;
      const fitFont = (weight, initialPx, text, maxW, minPx) => {
        let px = Math.max(minPx, Math.round(initialPx));
        ctx.font = `${weight} ${px}px ${this._getHudFontStack("value")}`;
        while (px > minPx && ctx.measureText(String(text)).width > maxW) {
          px -= 1;
          ctx.font = `${weight} ${px}px ${this._getHudFontStack("value")}`;
        }
        return px;
      };

      ctx.save();
      Utils.roundRect(ctx, rect.x + 1, rect.y + 1, Math.max(1, rect.w - 2), Math.max(1, rect.h - 2), Math.max(4, rect.h * 0.22));
      ctx.clip();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#f5fdff';
      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = options.mobileLite === true ? 0 : 10;
      const valuePx = fitFont(900, Math.max(10, rect.h * (options.valueScale || 0.38)), String(value), textMaxW, 9);
      ctx.font = `900 ${valuePx}px ${this._getHudFontStack("value")}`;
      if (options.mobileLite !== true) {
        ctx.strokeStyle = 'rgba(0,0,0,0.88)';
        ctx.lineWidth = Math.max(2.2, valuePx * 0.15);
        ctx.strokeText(String(value), textX, valueY);
      }
      ctx.fillText(String(value), textX, valueY);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    };
    ctx.font = `800 ${fontPx}px ${this._getHudFontStack("value")}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#dffaff";
    ctx.shadowColor = "#00E5FF";
    ctx.shadowBlur = 5;

    if (hudShow('showBuds')) drawPanelValue(budsRect, String(hudValues.buds ?? 0), 'buds', { mobileLite: mobileHud });
    if (hudShow('showKills')) drawPanelValue(killsRect, String(hudValues.kills ?? 0), 'kills', { mobileLite: mobileHud });
    drawPanelValue(levelRect, String(hudValues.level ?? 1), 'level', { mobileLite: mobileHud });
    drawPanelValue(timeRect, timeText, 'time', { mobileLite: mobileHud });
    drawPanelValue(livesRect, String(hudValues.lives ?? 0), 'lives', { mobileLite: mobileHud });
    if (hudShow('showWeapon')) drawPanelValue(weaponRect, weaponLevel > 0 ? String(Math.floor(weaponLevel)) : '-', 'weapon', { valueScale: 0.48, mobileLite: mobileHud });

    if (hudShow('showWeaponTimer')) {
    const timerCaps = getWeaponTimerCaps(weaponLevel || 1);
    const weaponTimerNow = Math.max(0, Number(hudTimers.weaponTimer || 0));
    const downgradeTimerNow = Math.max(0, Number(hudTimers.downgradeTimer || 0));
    const weaponTimerPct = Math.max(0, Math.min(1, timerCaps.weapon > 0 ? weaponTimerNow / timerCaps.weapon : 0));
    const downgradeTimerPct = Math.max(0, Math.min(1, timerCaps.downgrade > 0 ? downgradeTimerNow / timerCaps.downgrade : 0));
    const barH = Math.max(5, weaponTimerRect.h);
    const midGap = Math.max(6, Math.round(weaponTimerRect.w * 0.008));
    const halfW = Math.max(34, (weaponTimerRect.w - midGap) * 0.5);
    const weaponX = weaponTimerRect.x;
    const downgradeX = weaponTimerRect.x + halfW + midGap;
    const barY = weaponTimerRect.y;
    const radius = Math.max(3, barH * 0.44);
    const i18n = (key, fallback) => {
      try { return globalThis.BCBSDCLanguage?.t?.(key, fallback) || fallback; } catch (_) { return fallback; }
    };
    const weaponLabel = i18n("hud.timer.weapon", "WPN");
    const downLabel = i18n("hud.timer.downgrade", "DOWN");
    const weaponText = weaponTimerPct > 0 ? `${weaponLabel} ${Math.ceil(weaponTimerNow)}s` : `${weaponLabel} --`;
    const downgradeText = downgradeTimerPct > 0 ? `${downLabel} ${Math.ceil(downgradeTimerNow)}s` : `${downLabel} --`;

    ctx.shadowBlur = 0;

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = Math.max(1, barH * 0.11);
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    Utils.roundRect(ctx, weaponX, barY, halfW, barH, radius);
    ctx.fill();
    Utils.roundRect(ctx, weaponX, barY, halfW, barH, radius);
    ctx.stroke();
    Utils.roundRect(ctx, downgradeX, barY, halfW, barH, radius);
    ctx.fill();
    Utils.roundRect(ctx, downgradeX, barY, halfW, barH, radius);
    ctx.stroke();
    ctx.restore();

    if (weaponTimerPct > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowColor = "#ff3045";
      ctx.shadowBlur = Math.max(10, barH * 1.8);
      ctx.fillStyle = "rgba(255,48,69,0.92)";
      Utils.roundRect(ctx, weaponX, barY, Math.max(0, halfW * weaponTimerPct), barH, radius);
      ctx.fill();
      ctx.restore();
    }

    if (downgradeTimerPct > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.shadowColor = "#2f7cff";
      ctx.shadowBlur = Math.max(10, barH * 1.8);
      ctx.fillStyle = "rgba(47,124,255,0.92)";
      Utils.roundRect(ctx, downgradeX, barY, Math.max(0, halfW * downgradeTimerPct), barH, radius);
      ctx.fill();
      ctx.restore();
    }

    ctx.shadowBlur = 0;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const timerFont = Math.max(6, Math.min(10, Math.floor(barH * 0.82)));
    ctx.font = `900 ${timerFont}px ${this._getHudFontStack("label")}`;
    ctx.lineWidth = Math.max(1.2, timerFont * 0.20);
    ctx.strokeStyle = "rgba(0,0,0,0.88)";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = (weaponTimerPct > 0 || downgradeTimerPct > 0) ? "rgba(255,255,255,0.55)" : "transparent";
    ctx.shadowBlur = (weaponTimerPct > 0 || downgradeTimerPct > 0) ? Math.max(4, barH * 0.9) : 0;
    ctx.strokeText(weaponText, weaponX + halfW / 2, barY + barH / 2);
    ctx.fillText(weaponText, weaponX + halfW / 2, barY + barH / 2);
    ctx.strokeText(downgradeText, downgradeX + halfW / 2, barY + barH / 2);
    ctx.fillText(downgradeText, downgradeX + halfW / 2, barY + barH / 2);
    ctx.restore();
    }

    ctx.fillStyle = "#dffaff";
    ctx.shadowColor = "#00E5FF";
    ctx.shadowBlur = 5;
    if (hudShow('showDrones')) drawPanelValue(droneLevelRect, droneLevel > 0 ? String(droneLevel) : '-', 'droneLevel', { valueScale: 0.60, mobileLite: mobileHud });
    if (hudShow('showShield')) drawPanelValue(shieldLevelRect, shieldLevel > 0 ? String(shieldLevel) : '-', 'shieldLevel', { mobileLite: mobileHud });
    if (hudShow('showCombo')) drawPanelValue(comboRect, String(hudValues.combo ?? 0), 'combo', { valueScale: 0.60, mobileLite: mobileHud });
    if (!mobileHud && hudShow('showSpecial')) drawPanelValue(specialRect, String(specialName), 'special', { valueScale: 0.66 });

    const revText = `${hudState.meta?.version || window.CONFIG?.CLIENT_VERSION || window.CONFIG?.VERSION || "dev"}`;
    const offlineStatus = !!hudState.flags?.offline;
    if (!mobileHud && offlineStatus) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${Math.max(7, Math.round(revRect.h * 0.22))}px ${this._getHudFontStack("alert")}`;
      ctx.fillStyle = "rgba(255,216,138,0.92)";
      ctx.fillText("OFFLINE / LOKAL", revRect.x + Math.max(16, revRect.h * 0.78), revRect.y + revRect.h * 0.34);
    }
    if (!mobileHud) drawPanelValue(revRect, revText, 'revision', { valueScale: 0.30, noIcon: true });
    ctx.textAlign = "center";

    ctx.lineWidth = 1.2;

    if (!mobileHud && hudShow('showDrones')) {
    for (let i = 0; i < 7; i += 1) {
      const drone = drones[i];
      const ledRect = ledRects[i];
      const x = rectCenterX(ledRect);
      const y = rectCenterY(ledRect);
      const radius = Math.max(3, Math.min(ledRect.w, ledRect.h) * 0.42);
      const droneSpriteByKind = {
        atk: app.assets?.atkDroneIdle,
        def: app.assets?.defDroneIdle,
        magnet: app.assets?.magnetDroneIdle,
        antiPest: app.assets?.antiPestDroneIdle
      };

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);

      if (!drone) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.strokeStyle = "rgba(120,180,190,0.55)";
        ctx.fill();
        ctx.stroke();
      } else {
        const droneLedColors = {
          atk: "#00E5FF",
          def: "#39FF14",
          magnet: "#00E5FF",
          antiPest: "#FFB84F"
        };
        const ledColor = droneLedColors[drone.kind] || "#39FF14";
        ctx.fillStyle = ledColor;
        ctx.shadowColor = ledColor;
        ctx.shadowBlur = 8;
        ctx.fill();
        const sprite = droneSpriteByKind[drone.kind];
        if (this._isReadyImage(sprite)) {
          const iconSize = radius * 1.55;
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, Math.max(2, radius - 0.8), 0, Math.PI * 2);
          ctx.clip();
          ctx.shadowBlur = 0;
          ctx.drawImage(
            sprite,
            x - iconSize * 0.5,
            y - iconSize * 0.5,
            iconSize,
            iconSize
          );
          ctx.restore();
        }
      }
    }
    }

    const activeArcadeEvents = global.BCBSDCArcadeEvents?.getActiveLabels?.(app) || [];
    if (hudShow('showArcadeEvents') && activeArcadeEvents.length) {
      ctx.save();
      const baseX = r.x + r.w * 0.5;
      const baseY = r.y + r.h * (mobileHud ? 0.138 : 0.165);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      activeArcadeEvents.slice(0, 2).forEach((event, idx) => {
        const label = `${event.label} ${Math.ceil(event.remaining || 0)}s`;
        const y = baseY + idx * Math.max(22, fontPx * 1.0);
        const boxW = Math.min(r.w * 0.48, Math.max(170, label.length * fontPx * 0.52));
        const boxH = Math.max(20, fontPx * 1.05);
        ctx.globalAlpha = 0.92;
        this._drawHudPanel(ctx, { x: baseX - boxW * 0.5, y: y - boxH * 0.5, w: boxW, h: boxH }, { kind: 'events', showIcon: false, alpha: 0.96, mobileLite: mobileHud });
        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.max(11, Math.round(fontPx * 0.68))}px ${this._getHudFontStack("alert")}`;
        ctx.fillText(label, baseX, y + 0.5);
      });
      ctx.restore();
    }

    ctx.restore();
  };
  Renderer.prototype.drawBossHealthHud = function drawBossHealthHud(app) {
    if (!app?.run?.bossFightActive || !app?.combat?.enemies?.length) return;
    const boss = app.combat.enemies.find((enemy) => enemy?.isBoss && !enemy?.isDying);
    if (!boss) return;

    const ctx = this.ctx;
    const r = this.lastOverlayRect || this.computeOverlayRect(app);
    if (!r || r.w <= 0 || r.h <= 0) return;

    const hpMax = Math.max(1, Number(boss.hpMax || 1));
    const hp = Math.max(0, Math.min(hpMax, Number(boss.hp || 0)));
    const pct = hp / hpMax;
    const mobileHud = this.isMobileHudLayout(r);
    const playTop = Number(app.playRect?.y || 0);
    const barW = Math.min(Math.max(260, r.w * (mobileHud ? 0.78 : 0.48)), mobileHud ? r.w * 0.86 : 560);
    const barH = Math.max(12, Math.min(22, r.h * (mobileHud ? 0.020 : 0.018)));
    const x = r.x + r.w * 0.5 - barW * 0.5;
    // 1.9.8 hotfix-r26: Boss-HP-Bar y-offset increased so it no longer overlaps
    // HUD row-2 (drone/combo) which sits at ry=0.084..0.136 on desktop.
    const y = Math.max(r.y + r.h * (mobileHud ? 0.165 : 0.155), playTop ? playTop + Math.max(4, r.h * 0.010) : 0);
    const label = String(boss.label || boss.bossKey || "BOSS").toUpperCase();

    app.ui = app.ui || {};
    app.ui.hud = app.ui.hud || {};
    // 1.9.8 hotfix-r27: reuse existing bossHealth rect instead of reallocating
    // each frame; saves ~60 obj/s during a boss fight on mobile.
    const bossHealthRect = app.ui.hud.bossHealth || (app.ui.hud.bossHealth = {
      id: "hud:bossHealth",
      label: "HUD Boss Health",
      kind: "hud-bar",
      screen: "GAME",
      visible: true,
      enabled: true,
      zIndex: 20,
      x: 0, y: 0, w: 0, h: 0
    });
    bossHealthRect.visible = true;
    bossHealthRect.x = x;
    bossHealthRect.y = y;
    bossHealthRect.w = barW;
    bossHealthRect.h = barH;

    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.shadowColor = "rgba(255,92,64,0.55)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "rgba(4,8,16,0.78)";
    Utils.roundRect(ctx, x - 8, y - 18, barW + 16, barH + 28, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(255,210,150,0.56)";
    ctx.lineWidth = 1.4;
    Utils.roundRect(ctx, x - 8, y - 18, barW + 16, barH + 28, 10);
    ctx.stroke();

    ctx.fillStyle = "rgba(7,10,18,0.92)";
    Utils.roundRect(ctx, x, y, barW, barH, Math.max(4, barH * 0.45));
    ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x + barW, y);
    grad.addColorStop(0, "#ff4d4d");
    grad.addColorStop(0.55, "#ffb44d");
    grad.addColorStop(1, "#fff0a0");
    ctx.fillStyle = grad;
    Utils.roundRect(ctx, x + 2, y + 2, Math.max(0, (barW - 4) * pct), Math.max(2, barH - 4), Math.max(3, barH * 0.35));
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.62)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, x, y, barW, barH, Math.max(4, barH * 0.45));
    ctx.stroke();

    ctx.font = `900 ${Math.max(10, Math.round(r.h * (mobileHud ? 0.016 : 0.014)))}px ${this._getHudFontStack("alert")}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,246,220,0.94)";
    ctx.shadowColor = "rgba(0,0,0,0.8)";
    ctx.shadowBlur = 4;
    ctx.fillText(`${label}  ${Math.ceil(hp)} / ${Math.ceil(hpMax)}`, x + barW * 0.5, y - Math.max(8, barH * 0.58));
    ctx.restore();
  };

})(window);
