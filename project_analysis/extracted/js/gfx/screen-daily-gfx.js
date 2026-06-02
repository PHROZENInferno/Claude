// gfx/screen-daily-gfx.js
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const wrapTextLines = (...args) => (parts.wrapTextLines ? parts.wrapTextLines(...args) : [String(args[1] || "")]);
  const getUiScroll = (...args) => (parts.getUiScroll ? parts.getUiScroll(...args) : 0);
  const setUiScroll = (...args) => (parts.setUiScroll ? parts.setUiScroll(...args) : 0);
  const drawScrollBar = (...args) => parts.drawScrollBar?.(...args);
  const fitText = (...args) => (parts.fitText ? parts.fitText(...args) : String(args[1] || ""));

  function getDailyCore() { return global.BCBSDCDailyCore || {}; }
  function terpInfoPairs() {
    const core = getDailyCore();
    const data = global.BCBSDCDailyData || {};
    return (Array.isArray(core.TERP_PAIRS) && core.TERP_PAIRS.length ? core.TERP_PAIRS : (data.TERP_PAIRS || [])).slice(0, 24);
  }
  function terpInfoCandidates(src) {
    const core = getDailyCore();
    if (core.terpAssetCandidates) return core.terpAssetCandidates(src);
    const file = String(src || "").split(/[\/]/).pop();
    if (!file) return [];
    const aliases = file === "kräuter.png" ? ["krÑuter.png", "kräuter.png", "kraeuter.png"] : file === "suess.png" ? ["suess.png", "süß.png"] : [file];
    return aliases.map((name) => `assets/img/minigame/${name}`);
  }
  function drawTerpInfoThumb(ctx, src, icon, x, y, size) {
    const core = getDailyCore();
    const getImg = core.getCachedImage || ((path) => { const img = new Image(); img.decoding = "async"; img.src = path; return img; });
    const drawSprite = core.drawSpriteSafe || ((c, img, dx, dy, dw, dh) => { if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return false; c.drawImage(img, dx, dy, dw, dh); return true; });
    ctx.save();
    Utils.roundRect(ctx, x, y, size, size, Math.max(6, size * 0.18));
    ctx.clip();
    let drawn = false;
    for (const path of terpInfoCandidates(src)) {
      if (drawSprite(ctx, getImg(path), x, y, size, size)) { drawn = true; break; }
    }
    if (!drawn) {
      ctx.fillStyle = "rgba(179,136,255,0.24)";
      ctx.fillRect(x, y, size, size);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${Math.max(12, Math.floor(size * 0.46))}px Arial`;
      ctx.fillText(String(icon || "✦"), x + size * 0.5, y + size * 0.54);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.26)";
    ctx.lineWidth = 1;
    Utils.roundRect(ctx, x + 0.5, y + 0.5, Math.max(1, size - 1), Math.max(1, size - 1), Math.max(6, size * 0.18));
    ctx.stroke();
  }
  function measureTerpInfoThumbGrid(areaW, compact) {
    const pairs = terpInfoPairs();
    if (!pairs.length) return 0;
    const cols = areaW > 560 && !compact ? 2 : 1;
    const rows = Math.ceil(pairs.length / cols);
    const rowH = compact ? 54 : 60;
    return 28 + rows * rowH + Math.max(0, rows - 1) * 6 + 10;
  }
  function drawTerpInfoThumbGrid(ctx, area, topY, compact) {
    const core = getDailyCore();
    const pairs = terpInfoPairs();
    if (!pairs.length) return 0;
    core.preloadTerpGuideAssets?.(pairs);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#00E5FF";
    ctx.font = `900 ${compact ? 13 : 15}px Arial`;
    ctx.fillText(fitText(ctx, "TerpMatch-Anleitung: PNG-Thumbnails aus assets/img/minigame/; Icons nur als Fallback", area.w, ctx.font), area.x, topY);
    const gridY = topY + (compact ? 24 : 28);
    const cols = area.w > 560 && !compact ? 2 : 1;
    const gap = compact ? 8 : 10;
    const colW = (area.w - gap * (cols - 1)) / cols;
    const rowH = compact ? 54 : 60;
    const thumb = compact ? 38 : 44;
    const arrowW = 20;
    const labelFont = `800 ${compact ? 11 : 12}px Arial`;
    ctx.font = labelFont;
    for (let i = 0; i < pairs.length; i += 1) {
      const p = pairs[i];
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cellX = area.x + col * (colW + gap);
      const cellY = gridY + row * (rowH + 6);
      const ty = cellY + Math.max(0, (rowH - thumb) * 0.5);
      drawTerpInfoThumb(ctx, p.img?.terp || "", p.icon, cellX, ty, thumb);
      ctx.fillStyle = "rgba(215,255,244,0.86)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = labelFont;
      ctx.fillText("↔", cellX + thumb + arrowW * 0.5 + 2, cellY + rowH * 0.5);
      drawTerpInfoThumb(ctx, p.img?.note || "", p.icon, cellX + thumb + arrowW + 4, ty, thumb);
      ctx.textAlign = "left";
      ctx.fillStyle = "#f4fffb";
      ctx.textBaseline = "middle";
      const textX = cellX + thumb * 2 + arrowW + 12;
      const textW = Math.max(20, colW - (textX - cellX) - 4);
      ctx.fillText(fitText(ctx, `${p.terp} / ${p.note}`, textW, labelFont), textX, cellY + rowH * 0.5);
    }
    return measureTerpInfoThumbGrid(area.w, compact);
  }


function drawDailyInfoScreen(ctx, app) {
  const key = String(app.menu?.selectedMain || "");
  if (!key.startsWith("daily_")) return;

  const pages = {
    daily_spin: {
      title: "DAILY SPIN",
      subtitle: "Einmal täglich kostenlos. Kein Einsatz, kein Echtgeld, kein Verlust.",
      lines: [
        "Mögliche Rewards: 50 Seeds, 100 Seeds, 1 Terp Token, Daily XP Boost oder Startbuff.",
        "Der Spin ist als Free-Daily-Bonus gedacht und nicht als Glücksspiel-Mechanik.",
        "Nächster Schritt: Server-Cooldown pro Player-ID und Reward-Claim-Endpunkt."
      ]
    },
    daily_quests: {
      title: "DAILY QUESTS",
      subtitle: "Wechselnde Quest-Liste, die im Arcade-Mode abgearbeitet wird.",
      lines: [
        "Sammle 250 Buds in einem Run. / Eliminiere 100 Trauermücken.",
        "Überlebe 90 Sekunden mit weniger als 3 Leben. / Halte eine 50er Catch-Combo.",
        "Nutze UV-Laser 3x ohne Treffer. / Besiege 30 Pests während Vac aktiv ist.",
        "Full-clear Reward: Seeds, Terp Token, XP oder kosmetischer Bonus."
      ]
    },
    daily_budsorter: {
      title: "BUD SORTER",
      subtitle: "Falling-Items-Minispiel ohne Schaden, aber mit Fehlerlimit.",
      lines: [
        "Buds, Seeds, Terps, Pests, Schimmel und Müll korrekt sortieren.",
        "Alternativ Sequenzmodus: erst 1, dann 2, dann 3, dann 4, dann 5... Items einsammeln.",
        "3 falsche Sammlungen beenden den Level und zahlen Rewards passend zum Fortschritt aus."
      ]
    },
    daily_terpmatch: {
      title: "TERP MATCH",
      subtitle: "Terpen- und Aroma-Karten merken, Paare finden, Bonus sichern.",
      terpGuide: true,
      lines: [
        "Der Spielkartenblock ist als 4x4-Memory angelegt: Terpenkarte und passende Aroma-/Pflanzennote bilden ein Paar.",
        "Die Anleitung darunter nutzt die vorhandenen PNG-Thumbnails aus assets/img/minigame. Icons erscheinen nur, wenn ein Asset wirklich fehlt.",
        "Rewards: kleiner Daily-Bonus, Crafting-Material oder Score-Multiplikator."
      ]
    },
    daily_pesttrapper: {
      title: "PEST TAPPER",
      subtitle: "Kurzes Touch-/Reaktionsspiel.",
      lines: [
        "Pests erscheinen aus Löchern oder Blättern und müssen schnell getappt werden.",
        "Buds und Nützlinge dürfen nicht getroffen werden.",
        "Sehr gut mobile-tauglich und ideal als täglicher 30-60 Sekunden Quickplay-Modus."
      ]
    }
  };

  const page = pages[key] || pages.daily_spin;
  const { w, h } = getLayoutSizeFromContext(ctx);
  const compact = w < 620 || h < 560;
  const margin = Math.max(12, Math.min(30, Math.min(w, h) * 0.04));
  const backButton = app?.ui?.backButton || window.UI?.backButton || null;
  const reservedBottom = backButton ? Math.max(78, h - Number(backButton.y || 0) + 10) : 82;
  const panelW = Math.min(840, Math.max(280, w - margin * 2));
  const panelH = Math.min(440, Math.max(300, h - margin * 1.5 - reservedBottom));
  const panelRect = global.BCBSDCDialogGuard?.normalizeRect
    ? global.BCBSDCDialogGuard.normalizeRect({ x: Math.round(w * 0.5 - panelW / 2), y: Math.round(Math.max(margin, (h - reservedBottom - panelH) * 0.5)), w: panelW, h: panelH }, { x: 0, y: 0, w, h }, { pad: margin, minW: 280, minH: 260 })
    : { x: Math.round(w * 0.5 - panelW / 2), y: Math.round(Math.max(margin, (h - reservedBottom - panelH) * 0.5)), w: panelW, h: panelH };
  const x = panelRect.x;
  const y = panelRect.y;
  const safePanelW = panelRect.w;
  const safePanelH = panelRect.h;
  const pad = compact ? 28 : 48;

  ctx.save();
  ctx.fillStyle = "rgba(6,14,16,0.90)";
  Utils.roundRect(ctx, x, y, safePanelW, safePanelH, 24);
  ctx.fill();

  ctx.strokeStyle = "#39FF14";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, x, y, safePanelW, safePanelH, 24);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${compact ? 24 : 30}px Sport, Urban, Arial`;
  ctx.fillText(fitText(ctx, page.title, safePanelW - pad * 2, ctx.font), x + safePanelW / 2, y + (compact ? 42 : 58));

  ctx.fillStyle = "#00E5FF";
  ctx.font = `700 ${compact ? 13 : 16}px Arial`;
  const subLines = wrapTextLines(ctx, page.subtitle, safePanelW - pad * 2, ctx.font, 2);
  subLines.forEach((line, i) => ctx.fillText(line, x + safePanelW / 2, y + (compact ? 72 : 92) + i * (compact ? 17 : 20)));

  const area = {
    key: `daily:${key}`,
    x: x + pad,
    y: y + (compact ? 104 : 128),
    w: safePanelW - pad * 2,
    h: Math.max(90, safePanelH - (compact ? 176 : 204)),
    maxScroll: 0
  };
  const font = `600 ${compact ? 14 : 16}px Arial`;
  const lineH = compact ? 20 : 23;
  const allLines = [];
  page.lines.forEach((line) => {
    allLines.push(...wrapTextLines(ctx, line, area.w, font, 8), "");
  });
  const terpGuideH = page.terpGuide ? measureTerpInfoThumbGrid(area.w, compact) : 0;
  const contentH = Math.max(1, allLines.length * lineH + terpGuideH);
  area.maxScroll = Math.max(0, contentH - area.h);
  app.ui.infoScrollArea = area;
  const scroll = setUiScroll(app, area.key, getUiScroll(app, area.key), area.maxScroll);

  ctx.save();
  ctx.beginPath();
  Utils.roundRect(ctx, area.x - 4, area.y - 8, area.w + 8, area.h + 16, 12);
  ctx.clip();
  ctx.textAlign = "left";
  ctx.fillStyle = "#d7fff4";
  ctx.font = font;
  allLines.forEach((line, i) => {
    if (line) ctx.fillText(line, area.x, area.y + 8 + i * lineH - scroll);
  });
  if (page.terpGuide) drawTerpInfoThumbGrid(ctx, area, area.y + 8 + allLines.length * lineH + 4 - scroll, compact);
  ctx.restore();
  drawScrollBar(ctx, area, scroll, area.maxScroll);

  ctx.fillStyle = "rgba(57,255,20,0.18)";
  Utils.roundRect(ctx, x + pad, y + safePanelH - 62, safePanelW - pad * 2, 34, 12);
  ctx.fill();
  ctx.fillStyle = "#b8d8d0";
  ctx.font = `700 ${compact ? 11 : 13}px Arial`;
  ctx.textAlign = "center";
  ctx.fillText(fitText(ctx, "BACK führt zurück ins DAILY EVENTS Untermenü.", safePanelW - pad * 2 - 10, ctx.font), x + safePanelW / 2, y + safePanelH - 40);

  ctx.restore();
}


  Object.assign(parts, { drawDailyInfoScreen });

  global.BudGfxScreenRefresh?.();
})(window);
