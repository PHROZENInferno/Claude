/**
 * debug-overlay.js - Canvas Debug-HUD, Editor-Grid und Tool-Palette-Rendering
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

/**
 * ---------------------------------------------------------------------------
 * DRAW HELPERS
 * ---------------------------------------------------------------------------
 */

function drawUiEditorGrid(ctx, ed) {
  if (!ed.showGrid || !ed.editMode) return;

  const w = ctx.__bcbsdcLogicalWidth || ctx.canvas.width;
  const h = ctx.__bcbsdcLogicalHeight || ctx.canvas.height;
  const g = Math.max(2, ed.gridSize || 10);

  ctx.save();

  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = DBG.green;
  ctx.lineWidth = 1;

  for (let x = 0; x < w; x += g) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }

  for (let y = 0; y < h; y += g) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawUiEditorRects(ctx, app, ed) {
  if (!ed.showRects) return;

  const rects = collectUiRects(app);

  ctx.save();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = "12px monospace";
  if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);

  for (const item of rects) {
    const r = item.rect;

    const isSelected = ed.selected?.path === item.path;
    const isHovered = ed.hovered?.path === item.path;

    ctx.globalAlpha = isSelected ? 1 : isHovered ? 0.88 : 0.35;
    ctx.lineWidth = isSelected ? 3 : 1;
    ctx.strokeStyle = isSelected
      ? DBG.yellow
      : isHovered
        ? DBG.green
        : DBG.cyan;

    ctx.strokeRect(r.x, r.y, r.w, r.h);
	  
	  if (isSelected && ed.editMode) {
	  const hs = 8;
	  const handles = [
		[r.x, r.y],
		[r.x + r.w, r.y],
		[r.x, r.y + r.h],
		[r.x + r.w, r.y + r.h]
	  ];

	  ctx.fillStyle = DBG.yellow;
	  ctx.strokeStyle = "rgba(0,0,0,0.75)";
	  ctx.lineWidth = 1;

	  for (const [hx, hy] of handles) {
		ctx.fillRect(hx - hs * 0.5, hy - hs * 0.5, hs, hs);
		ctx.strokeRect(hx - hs * 0.5, hy - hs * 0.5, hs, hs);
	  }
	}

    if (ed.showLabels && (isSelected || isHovered || ed.editMode)) {
      const lock = r.debugLocked ? " LOCK" : "";
      const label = `${item.path}${lock}  ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.w)}x${Math.round(r.h)}`;
      const tw = ctx.measureText(label).width + 8;
      const labelY = Math.max(0, r.y - 18);

      ctx.globalAlpha = isSelected || isHovered ? 0.88 : 0.55;
      ctx.fillStyle = "rgba(0,0,0,0.78)";
      ctx.fillRect(r.x, labelY, tw, 16);

      ctx.globalAlpha = 1;
      ctx.fillStyle = isSelected
        ? DBG.yellow
        : isHovered
          ? DBG.green
          : "#9eefff";

      ctx.fillText(label, r.x + 4, labelY + 2);
    }
  }

  ctx.restore();
}

function drawDebugRow(ctx, x, y, key, value, options = {}) {
  ctx.save();

  ctx.font = options.font || "12px monospace";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  ctx.fillStyle = options.keyColor || DBG.dim;
  ctx.fillText(String(key), x, y);

  ctx.fillStyle = options.valueColor || DBG.text;
  ctx.fillText(String(value), x + (options.valueX || 128), y);

  ctx.restore();
}

function drawDebugSection(ctx, x, y, title) {
  ctx.save();

  ctx.font = "bold 12px monospace";
  ctx.fillStyle = DBG.cyan;
  ctx.textBaseline = "top";
  ctx.fillText(title, x, y);

  ctx.strokeStyle = "rgba(101,224,255,0.25)";
  ctx.beginPath();
  ctx.moveTo(x, y + 16.5);
  ctx.lineTo(x + 250, y + 16.5);
  ctx.stroke();

  ctx.restore();

  return y + 22;
}

function drawStatusBox(ctx, app, x, y, w) {
  const ed = getEditorState(app);
  const box = ed.statusBox;

  let border = "rgba(80,160,255,0.65)";

  if (box.level === "ok" || box.level === "done") border = "rgba(57,255,20,0.75)";
  if (box.level === "warning" || box.level === "warn") border = "rgba(255,184,0,0.85)";
  if (box.level === "error") border = "rgba(255,74,74,0.85)";

  ctx.save();

  ctx.fillStyle = "rgba(5,10,18,0.88)";
  ctx.strokeStyle = border;
  ctx.lineWidth = 1;

  roundRect(ctx, x, y, w, 58, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 11px monospace";
  ctx.fillStyle = DBG.yellow;
  ctx.textBaseline = "top";
  ctx.fillText("STATUS", x + 10, y + 8);

  ctx.font = "12px monospace";
  ctx.fillStyle = DBG.text;
  ctx.fillText((box.message || "READY").slice(0, 72), x + 10, y + 30);

  ctx.restore();
}

function drawAudioTraceCompact(ctx, app, x, y, w) {
  const ed = getEditorState(app);

  if (!ed.showAudioTrace) return 0;

  const dbg = ed.audioDebug;
  const active =
    Array.from(dbg.activeSfx.entries())
      .map(([k, v]) => `${k}:${v}`)
      .join(" ") || "-";

  const lines = [];

  lines.push(`active=${active}`);

  for (const e of dbg.events.slice(0, 3)) {
    lines.push(`${e.time} ${e.type} ${e.name}`);
  }

  for (const e of dbg.blocked.slice(0, 2)) {
    lines.push(`${e.time} BLOCK ${e.name}`);
  }

  const h = 26 + lines.length * 14;

  ctx.save();

  ctx.font = "11px monospace";
  ctx.textBaseline = "top";

  ctx.fillStyle = "rgba(12, 4, 4, 0.72)";
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,122,61,0.72)";
  ctx.stroke();

  ctx.fillStyle = DBG.yellow;
  ctx.fillText("AUDIO TRACE", x + 8, y + 7);

  lines.forEach((line, i) => {
    ctx.fillStyle = line.includes("BLOCK") ? "#ff7a7a" : "#ffd1a8";
    ctx.fillText(line.slice(0, 72), x + 8, y + 24 + i * 14);
  });

  ctx.restore();

  return h;
}

function drawMainDebugHud(ctx, state, uiState, app, now) {
  const canvas = ctx.canvas;
  const logicalW = Math.max(1, Number(uiState?.logicalWidth || ctx.__bcbsdcLogicalWidth || canvas.width));
  const logicalH = Math.max(1, Number(uiState?.logicalHeight || ctx.__bcbsdcLogicalHeight || canvas.height));
  const ed = getEditorState(state);
  const audio = window.BCBSDCAudio;

  const x = 12;
  const y = 12;
  const w = 650;
  const h = 610;

  const screenName =
    uiState?.currentScreen ||
    state.currentScreen ||
    state.debugLastScreen ||
    getSceneName(app) ||
    "n/a";

  const items = state.items?.length || app?.state?.items?.length || app?.items?.length || 0;
  const enemies = state.enemies?.length || app?.state?.enemies?.length || app?.enemies?.length || 0;
  const projectiles = state.projectiles?.length || app?.state?.projectiles?.length || 0;
  const particles = state.particles?.length || app?.state?.particles?.length || 0;
  const frozen = !!(app?.debugFrozen || state.debugFrozen);

  ctx.save();

  ctx.globalAlpha = 0.96;
  ctx.fillStyle = DBG.bg;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();

  ctx.strokeStyle = ed.editMode ? DBG.borderHot : DBG.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  /**
   * Headline.
   */
  ctx.font = "bold 15px monospace";
  ctx.fillStyle = DBG.yellow;
  ctx.fillText("DEBUG MODE (F3)", x + 12, y + 10);

  ctx.font = "12px monospace";
  ctx.fillStyle = DBG.dim;
  ctx.fillText(`Scene: ${screenName} | View: ${Math.round(logicalW)}x${Math.round(logicalH)} | Buffer: ${canvas.width}x${canvas.height}`, x + 180, y + 12);

  /**
   * Linke Spalte: System/Game.
   */
  let yy = y + 42;
  const leftX = x + 14;
  const rightX = x + 318;

  yy = drawDebugSection(ctx, leftX, yy, "SYSTEM");
  drawDebugRow(ctx, leftX, yy, "FPS", Math.max(0, state.debugFps || 0).toFixed(1)); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Frame ms", Math.max(0, state.debugFrameMs || 0).toFixed(2)); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Frozen", frozen ? "YES" : "NO", {
    valueColor: frozen ? DBG.orange : DBG.green
  }); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Debug Runtime", isTrustedDebugRuntime() ? "trusted" : "production", {
    valueColor: isTrustedDebugRuntime() ? DBG.green : DBG.orange
  }); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Offline", isOfflineDebugMode() ? "YES" : "NO"); yy += 18;

  const buildInfo = uiState?.build || window.BCBSDCBuildDiagnostics?.snapshot?.(app) || {};
  const apiInfo = buildInfo.api || {};
  const short = (value, max = 34) => {
    const text = String(value || "-");
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  };

  yy = drawDebugSection(ctx, leftX, yy, "BUILD / API");
  drawDebugRow(ctx, leftX, yy, "Version", buildInfo.version || window.BCBSDC_VERSION || "dev"); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Client", buildInfo.clientVersion || window.BCBSDC_CLIENT_VERSION || "-"); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Build Hash", short(buildInfo.buildHash || buildInfo.shortBuildHash, 36)); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Git/ZIP", short(buildInfo.gitHash || buildInfo.shortGitHash, 28)); yy += 16;
  drawDebugRow(ctx, leftX, yy, "API", `${apiInfo.mode || "-"}/${apiInfo.status || "unknown"}`); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Manifest", short(buildInfo.manifestHref || "-", 36)); yy += 24;

  yy = drawDebugSection(ctx, leftX, yy, "GAME");
  drawDebugRow(ctx, leftX, yy, "Items", items); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Enemies", enemies); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Projectiles", projectiles); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Particles", particles); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Weapon", `L${ed.weaponLevel}`); yy += 16;
  drawDebugRow(ctx, leftX, yy, "Drones", ed.droneLevel); yy += 24;

  /**
   * Rechte Spalte: UI/Audio/Hotkeys.
   */
  yy = y + 42;

  yy = drawDebugSection(ctx, rightX, yy, "UI EDITOR");
  drawDebugRow(ctx, rightX, yy, "Edit Mode", ed.editMode ? "ON" : "OFF", {
    valueColor: ed.editMode ? DBG.green : DBG.dim
  }); yy += 16;
  drawDebugRow(ctx, rightX, yy, "Selected", ed.selected?.path || "-"); yy += 16;
  drawDebugRow(ctx, rightX, yy, "Hover", ed.hovered?.path || "-"); yy += 16;
  drawDebugRow(ctx, rightX, yy, "Snap", ed.snapEnabled ? "ON" : "OFF / FREE"); yy += 16;
  drawDebugRow(ctx, rightX, yy, "Grid Size", ed.gridSize); yy += 24;

  yy = drawDebugSection(ctx, rightX, yy, "AUDIO");
  drawDebugRow(ctx, rightX, yy, "Audio Ctx", audio?.ctx?.state || "-"); yy += 16;
  drawDebugRow(ctx, rightX, yy, "BGM", `${ed.bgmTracks[ed.bgmIndex]} ${ed.bgmPlaying ? "PLAY" : "STOP"}`); yy += 16;
  drawDebugRow(ctx, rightX, yy, "SFX", `${ed.sfxList[ed.sfxIndex]} ${ed.sfxPlaying ? "PLAY" : "STOP"}`); yy += 16;
  drawDebugRow(ctx, rightX, yy, "Trace", ed.showAudioTrace ? "ON" : "OFF"); yy += 24;

  yy = drawDebugSection(ctx, rightX, yy, "HOTKEYS");

  /**
   * Funktionstasten und Menü-Tasten gelb.
   */
  const hotkeys = [
    ["F3", "DEBUG HUD"],
    ["F4", "UI EDITOR"],
    ["F5", "BOXES"],
    ["F6", "GRID"],
    ["F7", "SNAP"],
    ["F8", "LABELS"],
    ["ALT+P", "TOOL PALETTE"],
    ["ALT+F3", "SAVE PROJECT CONFIG"],
    ["ALT+L", "LOCK/UNLOCK POSITIONS"],
    ["CTRL+F", "SCREEN PRESET"],
    ["CTRL+L", "UNLOCK DEBUG LOCKS"],
    ["CTRL+S", "SAVE PROJECT CONFIG"],
    ["CTRL+R", "LOAD LOCAL CONFIG"]
  ];

  for (const [k, v] of hotkeys) {
    drawDebugRow(ctx, rightX, yy, k, v, {
      keyColor: DBG.yellow,
      valueColor: DBG.text,
      valueX: 88
    });
    yy += 15;
  }

  /**
   * Statusbox innerhalb der Debug-Box (unterer Bereich, volle Innenbreite).
   */
  drawStatusBox(ctx, app || state, x + 14, y + h - 72, w - 28);

  /**
   * Audio-Trace kompakt unten rechts im HUD.
   */
  //drawAudioTraceCompact(ctx, app || state, x + 318, y + h - 104, 278);

  ctx.restore();
}

function drawToolTooltip(ctx, app, tool, x, y) {
  if (!tool) return;

  const hint = tool.hotkey ? `${tool.hint}  [${tool.hotkey}]` : tool.hint;
  const text = String(hint || tool.label || "");
  const pad = 8;

  ctx.save();

  ctx.font = "12px monospace";
  ctx.textBaseline = "top";

  const w = Math.min(390, Math.ceil(ctx.measureText(text).width + pad * 2));
  const h = 32;

  const logicalW = Math.max(1, Number(ctx.__bcbsdcLogicalWidth || ctx.canvas.clientWidth || ctx.canvas.width));
  const logicalH = Math.max(1, Number(ctx.__bcbsdcLogicalHeight || ctx.canvas.clientHeight || ctx.canvas.height));
  const tx = Math.min(x + 14, logicalW - w - 8);
  const ty = Math.min(y + 14, logicalH - h - 8);

  ctx.fillStyle = "rgba(5,10,18,0.96)";
  ctx.strokeStyle = "rgba(255,216,74,0.78)";
  ctx.lineWidth = 1;

  roundRect(ctx, tx, ty, w, h, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = DBG.text;
  ctx.fillText(text.slice(0, 70), tx + pad, ty + 10);

  ctx.restore();
}

function drawToolSideMenu(ctx, app) {
  const ed = getEditorState(app);

  if (!ed.toolPalette.open) return;

  const tools = getActiveDebugTools(app);
  const pr = getToolPaletteRect(ctx, app);
  const headerH = 76;
  const rowH = ed.toolPalette.rowH || 42;

  ctx.save();

  ctx.globalAlpha = 0.97;
  ctx.fillStyle = DBG.panel;
  roundRect(ctx, pr.x, pr.y, pr.w, pr.h, 12);
  ctx.fill();

  ctx.strokeStyle = DBG.green;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  /**
   * Header.
   */
  ctx.font = "bold 15px monospace";
  ctx.fillStyle = DBG.yellow;
  ctx.textBaseline = "top";
  ctx.fillText("DEBUG TOOLS", pr.x + 14, pr.y + 12);

  ctx.font = "11px monospace";
  ctx.fillStyle = DBG.dim;
  ctx.fillText(`${getSceneName(app)} | ALT+P close`, pr.x + 14, pr.y + 34);

  ctx.fillStyle = "rgba(57,255,20,0.10)";
  ctx.fillRect(pr.x + 10, pr.y + 54, pr.w - 20, 1);

  /**
   * Tool-Liste.
   */
  let lastGroup = "";
  let hoveredTool = null;

  ctx.font = "12px monospace";
  ctx.textBaseline = "top";

  for (let i = 0; i < tools.length; i += 1) {
    const tool = tools[i];
    const rowY = pr.y + headerH + i * rowH - ed.toolPalette.scroll;

    if (rowY < pr.y + headerH - rowH || rowY > pr.y + pr.h - 12) {
      continue;
    }

    if (tool.group !== lastGroup) {
      ctx.fillStyle = "rgba(101,224,255,0.45)";
      ctx.font = "bold 10px monospace";
      ctx.fillText(tool.group, pr.x + 14, rowY - 10);
      ctx.font = "12px monospace";
      lastGroup = tool.group;
    }

    const hovered = ed.toolPalette.hoveredToolId === tool.id;
    const selected = ed.toolPalette.selectedToolId === tool.id;

    if (hovered || selected) {
      ctx.fillStyle = hovered
        ? "rgba(57,255,20,0.16)"
        : "rgba(255,234,0,0.10)";
      roundRect(ctx, pr.x + 10, rowY, pr.w - 20, rowH - 5, 8);
      ctx.fill();

      ctx.strokeStyle = hovered ? "rgba(57,255,20,0.72)" : "rgba(255,234,0,0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();

      hoveredTool = tool;
    }

    /**
     * Icon-Kapsel.
     */
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    roundRect(ctx, pr.x + 16, rowY + 7, 30, 26, 7);
    ctx.fill();

    ctx.strokeStyle = "rgba(101,224,255,0.35)";
    ctx.stroke();

    ctx.font = "bold 14px monospace";
    ctx.fillStyle = DBG.yellow;
    ctx.fillText(tool.icon || "•", pr.x + 25, rowY + 12);

    ctx.font = "12px monospace";
    ctx.fillStyle = hovered ? DBG.green : DBG.text;
    ctx.fillText(String(tool.label || tool.id).slice(0, 25), pr.x + 56, rowY + 8);

    if (tool.hotkey) {
      ctx.font = "10px monospace";
      ctx.fillStyle = DBG.yellow;
      ctx.fillText(tool.hotkey, pr.x + 56, rowY + 24);
    }
  }

  /**
   * Footer.
   */
  ctx.fillStyle = "rgba(57,255,20,0.10)";
  ctx.fillRect(pr.x + 10, pr.y + pr.h - 30, pr.w - 20, 1);

  ctx.font = "10px monospace";
  ctx.fillStyle = DBG.dim;
  ctx.fillText("CTRL+Drag move box+hitbox | CTRL+SHIFT resize both | F7 Snap/Free", pr.x + 14, pr.y + pr.h - 20);

  if (hoveredTool) {
    drawToolTooltip(
      ctx,
      app,
      hoveredTool,
      ed.toolPalette.lastPointerX,
      ed.toolPalette.lastPointerY
    );
  }

  ctx.restore();
}

/**
 * ---------------------------------------------------------------------------
 * DRAW OVERLAY
 * ---------------------------------------------------------------------------
 */

function drawOverlay(ctx, state, uiState, now, app = null) {
  const realState = app?.state || state;

  if (!ctx || !realState?.debugMode) return;

  initState(realState);

  const ed = getEditorState(realState);

  ctx.save();

  const dpr = Math.max(0.5, Math.min(4, Number(uiState?.dpr || ctx.__bcbsdcDpr || app?.renderer?.dpr || 1) || 1));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.shadowBlur = 0;
  if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);

  if (app) {
    drawUiEditorGrid(ctx, ed);
    drawUiEditorRects(ctx, app, ed);
  }

  drawMainDebugHud(ctx, realState, uiState, app, now);

  if (app) {
    drawToolSideMenu(ctx, app);
  }

  ctx.restore();
}
