/**
 * systems/idle-attract-system.js
 * -----------------------------------------------------------------------------
 * 1.9.8:12 menu idle / attract mode. Starts after 120-180s without input, plays
 * intro/action/tutorial MP4s to their natural end, sweeps live Hall-of-Flame boards,
 * shows ad1-ad6, returns to menu
 * for 30s, then loops again until any user input aborts it.
 */
(function installBCBSDCIdleAttractMode(global) {
  "use strict";

  const cfg = global.BCBSDCAttractModeData?.get?.() || global.BCBSDC_ATTRACT_MODE || {};
  const state = {
    installed: false,
    active: false,
    phase: "idle",
    sequenceIndex: 0,
    startedAt: 0,
    phaseStartedAt: 0,
    nextIdleAt: 0,
    lastInputAt: 0,
    returnScene: null,
    returnMenu: null,
    scoreBoards: [],
    scoreDurationMs: 0,
    adImages: [],
    adDurationMs: 0,
    abortReason: "",
    currentVideo: ""
  };

  function nowMs() {
    return global.performance?.now?.() || Date.now();
  }

  function t(key, fallback) {
    return String(global.BCBSDCLanguage?.t?.(key, fallback) || fallback || key || "");
  }

  function withVersion(src) {
    const value = String(src || "").trim();
    if (!value || /^(?:https?:)?\/\//i.test(value) || /^data:/i.test(value)) return value;
    const version = encodeURIComponent(cfg.cacheVersion || global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CLIENT_VERSION || "BCBSDC2");
    return value + (value.indexOf("?") >= 0 ? "&" : "?") + "v=" + version;
  }

  function randomBetween(min, max) {
    const a = Math.max(1000, Number(min || 120000));
    const b = Math.max(a, Number(max || 180000));
    return a + Math.random() * (b - a);
  }

  function scheduleIdle(from = nowMs()) {
    const delay = randomBetween(cfg.idleDelayMs?.min, cfg.idleDelayMs?.max);
    state.nextIdleAt = from + delay;
    return state.nextIdleAt;
  }

  function isMenuScene(app) {
    if (!app || !global.Scenes) return false;
    if (app.scene === global.Scenes.TITLE || app.scene === global.Scenes.SUBMENU) return true;
    if (app.scene === global.Scenes.PROFILE_STATS || app.scene === global.Scenes.PROFILE_MESSAGES) return true;
    return false;
  }

  function saveReturnContext(app) {
    state.returnScene = app?.scene || global.Scenes?.TITLE || "title";
    state.returnMenu = {
      selectedMain: String(app?.menu?.selectedMain || ""),
      selectedSub: String(app?.menu?.selectedSub || ""),
      activeSubmenu: String(app?.menu?.activeSubmenu || "")
    };
  }

  function forceMainMenu(app) {
    if (!app || !global.Scenes) return;
    app.scene = global.Scenes.TITLE;
    app.menu = app.menu || {};
    app.menu.selectedMain = "";
    app.menu.selectedSub = "";
    app.menu.activeSubmenu = "";
    global.UI && (global.UI.activeSubmenu = "play");
    try { global.UI?.updateLayout?.(app, global.BCBSDCGameRuntime?.renderer); } catch (_) {}
  }

  function restoreMenu(app) {
    if (!app || !global.Scenes) return;
    app.scene = isMenuScene({ scene: state.returnScene }) ? state.returnScene : global.Scenes.TITLE;
    app.menu = app.menu || {};
    Object.assign(app.menu, state.returnMenu || { selectedMain: "", selectedSub: "", activeSubmenu: "" });
    try { global.UI?.updateLayout?.(app, global.BCBSDCGameRuntime?.renderer); } catch (_) {}
  }

  function pickRandom(list) {
    const arr = Array.isArray(list) ? list.filter(Boolean) : [];
    if (!arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)] || arr[0];
  }

  function videoCandidatesFor(role) {
    const video = cfg.video || {};
    if (role === "intro") return [pickRandom(video.intro?.clips || [])].filter(Boolean);
    if (role === "action") {
      return [String(video.action?.src || "assets/vid/vid_action-play.mp4")]
        .concat(Array.isArray(video.action?.fallbackClips) ? video.action.fallbackClips : [])
        .filter(Boolean);
    }
    if (role === "tutorial") {
      return [String(video.tutorial?.src || "assets/vid/vid_tutorial-play.mp4")]
        .concat(Array.isArray(video.tutorial?.fallbackClips) ? video.tutorial.fallbackClips : [])
        .filter(Boolean);
    }
    return [];
  }

  function videoOptions(role) {
    const video = cfg.video || {};
    const base = {
      objectFit: video.objectFit || "cover",
      muted: video.mutedUntilGesture !== false && !global.BCBSDC_AUDIO_UNLOCKED
    };
    function fullClipOptions(section, fallbackMaxMs, title) {
      const data = section || {};
      return Object.assign(base, {
        title: title || "",
        playFull: data.playFull === true,
        // maxMs is only a watchdog fallback until metadata arrives. Once the
        // browser knows duration, BCBSDCVideoGuard arms itself to natural end.
        maxMs: data.maxMs || data.fallbackMaxMs || fallbackMaxMs,
        fallbackMaxMs: data.fallbackMaxMs || fallbackMaxMs
      });
    }
    if (role === "intro") return fullClipOptions(video.intro, 180000, "");
    if (role === "action") return fullClipOptions(video.action, 1800000, t("attract.action.title", "Action Play"));
    if (role === "tutorial") return fullClipOptions(video.tutorial, 900000, t("attract.tutorial.title", "Tutorial Play"));
    return base;
  }

  function ensureHall(app, force = false) {
    const core = global.BCBSDCInputCore;
    if (core?.app !== app) core && (core.app = app);
    if (typeof core?.ensureHallOfFlameLoad === "function") {
      core.ensureHallOfFlameLoad(force);
      return;
    }
    app.hallOfFlame ||= { leaderboards: {}, leaderboardMeta: [], allTime: [], daily: [], weekly: [], loadedAt: 0, loading: false, error: "" };
  }

  function computeScoreBoards(app) {
    const parts = global.BudGfxScreenParts || {};
    const hall = app?.hallOfFlame || {};
    const rawBoards = typeof parts.getHallBoards === "function"
      ? parts.getHallBoards(hall)
      : [];
    const selectedOrder = Array.isArray(cfg.highscoreSweep?.boards) ? cfg.highscoreSweep.boards : [];
    const byKey = new Map(rawBoards.map((board) => [String(board.key || ""), board]));
    const boards = [];
    selectedOrder.forEach((key) => {
      const str = String(key || "");
      if (byKey.has(str)) boards.push(Object.assign({ type: "leaderboard" }, byKey.get(str)));
    });
    rawBoards.forEach((board) => {
      if (!boards.some((item) => item.key === board.key)) boards.push(Object.assign({ type: "leaderboard" }, board));
    });
    if (cfg.highscoreSweep?.includeRecords !== false) {
      boards.push(
        { type: "record", key: "record_combo", title: "Highest Combo", recordKey: "combo" },
        { type: "record", key: "record_kills", title: "Most Pests Killed", recordKey: "kills" },
        { type: "record", key: "record_survival", title: "Longest Survival", recordKey: "survival" },
        { type: "record", key: "record_clean", title: "Clean Run Champion", recordKey: "clean" }
      );
    }
    const max = Math.max(1, Number(cfg.highscoreSweep?.maxBoards || 14));
    return boards.slice(0, max);
  }

  function finishVideoPhase(app, reason) {
    if (!state.active || !isMenuScene(app)) return;
    state.phase = reason === "abort" ? "aborted" : state.phase;
    advance(app);
  }

  function playVideoPhase(app, role, candidateIndex = 0) {
    state.phase = role;
    if (candidateIndex === 0) state.phaseStartedAt = nowMs();
    const candidates = videoCandidatesFor(role);
    state.currentVideo = candidates[candidateIndex] || "";
    if (!state.currentVideo) {
      advance(app);
      return;
    }
    const overlay = global.BCBSDCAttractVideoOverlay;
    if (!overlay?.play) {
      advance(app);
      return;
    }
    overlay.play(state.currentVideo, videoOptions(role)).then((result) => {
      if (!state.active) return;
      const reason = String(result?.reason || "ended");
      const shouldTryFallback = /^(play-blocked|play-error|error|stalled|paused|missing-src)$/i.test(reason);
      if (shouldTryFallback && candidateIndex + 1 < candidates.length) {
        playVideoPhase(app, role, candidateIndex + 1);
        return;
      }
      // Missing actionplay/tutorialplay should not break the loop; skip forward.
      finishVideoPhase(app, reason);
    }).catch(() => {
      if (!state.active) return;
      if (candidateIndex + 1 < candidates.length) playVideoPhase(app, role, candidateIndex + 1);
      else advance(app);
    });
  }

  function startScoreSweep(app) {
    global.BCBSDCAttractVideoOverlay?.hide?.();
    ensureHall(app, false);
    state.scoreBoards = computeScoreBoards(app);
    const perBoard = Math.max(2500, Number(cfg.highscoreSweep?.secondsPerBoard || 7) * 1000);
    state.scoreDurationMs = Math.max(perBoard, state.scoreBoards.length * perBoard);
    state.phase = "scores";
    state.phaseStartedAt = nowMs();
  }

  function startMenuReturn(app) {
    global.BCBSDCAttractVideoOverlay?.hide?.();
    state.phase = "menu_return";
    state.phaseStartedAt = nowMs();
    forceMainMenu(app);
  }

  function getAdAssets() {
    const raw = Array.isArray(cfg.adSweep?.assets) ? cfg.adSweep.assets : [];
    return raw.map((item, index) => ({
      key: String(item?.key || `ad${index + 1}`),
      src: String(item?.src || "").trim(),
      title: String(item?.title || item?.key || `AD ${index + 1}`)
    })).filter((item) => item.src);
  }

  function getAdImage(item) {
    if (!item?.src) return null;
    const key = item.key || item.src;
    state._adCache ||= Object.create(null);
    if (state._adCache[key]) return state._adCache[key];
    const img = new Image();
    img.decoding = "async";
    img.loading = "eager";
    img.src = withVersion(item.src);
    state._adCache[key] = img;
    return img;
  }

  function startAdSweep(app) {
    global.BCBSDCAttractVideoOverlay?.hide?.();
    if (cfg.adSweep?.enabled === false) {
      startMenuReturn(app);
      return;
    }
    const ads = getAdAssets();
    if (!ads.length) {
      startMenuReturn(app);
      return;
    }
    state.adImages = ads;
    state.adImages.forEach(getAdImage);
    const perAd = Math.max(2500, Number(cfg.adSweep?.secondsPerAd || 6) * 1000);
    state.adDurationMs = Math.max(perAd, state.adImages.length * perAd);
    state.phase = "ads";
    state.phaseStartedAt = nowMs();
  }

  function advance(app) {
    if (!state.active) return;
    const sequence = ["intro", "action", "tutorial", "scores", "ads", "menu_return"];
    state.sequenceIndex += 1;
    if (state.sequenceIndex >= sequence.length) state.sequenceIndex = 0;
    const next = sequence[state.sequenceIndex];
    if (next === "scores") startScoreSweep(app);
    else if (next === "ads") startAdSweep(app);
    else if (next === "menu_return") startMenuReturn(app);
    else playVideoPhase(app, next);
  }

  function start(app) {
    if (!cfg.enabled || state.active || !isMenuScene(app)) return false;
    saveReturnContext(app);
    ensureHall(app, false);
    state.active = true;
    state.abortReason = "";
    state.startedAt = nowMs();
    state.sequenceIndex = 0;
    playVideoPhase(app, "intro");
    return true;
  }

  function abort(reason = "input", app = global.BCBSDCGameRuntime?.app || global.app || null) {
    if (!state.active) {
      notifyInput(reason);
      return false;
    }
    state.abortReason = String(reason || "input");
    state.active = false;
    state.phase = "idle";
    state.sequenceIndex = 0;
    global.BCBSDCAttractVideoOverlay?.hide?.();
    restoreMenu(app);
    notifyInput(reason);
    return true;
  }

  function notifyInput(reason = "input") {
    const n = nowMs();
    state.lastInputAt = n;
    scheduleIdle(n);
    const app = global.BCBSDCGameRuntime?.app || global.app || null;
    if (app) {
      app.attractMode ||= {};
      app.attractMode.lastInputAt = n;
      app.attractMode.nextIdleAt = state.nextIdleAt;
      app.attractMode.lastInputReason = String(reason || "input");
    }
  }

  function handleInput(event, reason = "input") {
    if (state.active) {
      try { event?.preventDefault?.(); event?.stopPropagation?.(); } catch (_) {}
      abort(reason || event?.type || "input");
      return true;
    }
    notifyInput(reason || event?.type || "input");
    return false;
  }

  function update(app, renderer, ts) {
    if (!cfg.enabled || !app) return;
    const n = Number(ts || nowMs());
    if (!state.nextIdleAt) scheduleIdle(n);
    app.attractMode ||= {};
    app.attractMode.active = state.active;
    app.attractMode.phase = state.phase;
    app.attractMode.nextIdleAt = state.nextIdleAt;
    app.attractMode.currentVideo = state.currentVideo;

    if (!isMenuScene(app)) {
      if (state.active) abort("scene-change", app);
      else scheduleIdle(n);
      return;
    }

    if (!state.active) {
      if (n >= state.nextIdleAt) start(app);
      return;
    }

    if (state.phase === "scores") {
      // Refresh board order after late API completion, but keep the current sweep time.
      if (!state.scoreBoards.length || (app.hallOfFlame?.loadedAt && !state._scoresLoadedAtSeen)) {
        state._scoresLoadedAtSeen = app.hallOfFlame?.loadedAt || 0;
        state.scoreBoards = computeScoreBoards(app);
        const perBoard = Math.max(2500, Number(cfg.highscoreSweep?.secondsPerBoard || 7) * 1000);
        state.scoreDurationMs = Math.max(perBoard, state.scoreBoards.length * perBoard);
      }
      if (n - state.phaseStartedAt >= state.scoreDurationMs) startAdSweep(app);
      return;
    }

    if (state.phase === "ads") {
      if (n - state.phaseStartedAt >= Math.max(2500, Number(state.adDurationMs || 0))) startMenuReturn(app);
      return;
    }

    if (state.phase === "menu_return") {
      if (n - state.phaseStartedAt >= Math.max(3000, Number(cfg.menuReturnMs || 30000))) {
        state.sequenceIndex = -1;
        advance(app);
      }
    }
  }

  function drawBackdrop(ctx, w, h, alpha = 0.90) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `rgba(2,8,10,${alpha})`);
    g.addColorStop(0.52, `rgba(30,8,2,${alpha * 0.92})`);
    g.addColorStop(1, `rgba(0,17,18,${alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function fitText(ctx, text, maxW, font) {
    const parts = global.BudGfxScreenParts || {};
    if (parts.fitText) return parts.fitText(ctx, text, maxW, font);
    const raw = String(text || "");
    if (!ctx || !raw || ctx.measureText(raw).width <= maxW) return raw;
    let out = raw;
    while (out.length > 1 && ctx.measureText(out + "…").width > maxW) out = out.slice(0, -1);
    return out + "…";
  }

  function drawRecordBoard(ctx, app, board, x, y, w, h) {
    const parts = global.BudGfxScreenParts || {};
    const hall = app?.hallOfFlame || {};
    const boards = typeof parts.getHallBoards === "function" ? parts.getHallBoards(hall) : [];
    const allEntries = boards.flatMap((entry) => entry.entries || []);
    const records = typeof parts.getHallRecords === "function" ? parts.getHallRecords(hall, allEntries) : {};
    const value = records?.[board.recordKey] || "-";
    ctx.save();
    if (typeof parts.drawPanel === "function") {
      parts.drawPanel(ctx, x, y, w, h, fitText(ctx, String(board.title || "RECORD").toUpperCase(), w - 32, "900 18px Arial"), "#ffb22a");
    } else {
      ctx.fillStyle = "rgba(8,18,22,.86)";
      global.Utils?.roundRect?.(ctx, x, y, w, h, 20); ctx.fill();
    }
    const plaqueW = Math.min(w - 48, Math.max(260, w * 0.78));
    const plaqueH = Math.min(110, Math.max(72, h * 0.26));
    const px = x + (w - plaqueW) * 0.5;
    const py = y + h * 0.46 - plaqueH * 0.5;
    if (typeof parts.drawRecordPlaque === "function") {
      parts.drawRecordPlaque(ctx, px, py, plaqueW, plaqueH, board.title, value, 0);
    } else {
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd88a";
      ctx.font = "900 22px Arial";
      ctx.fillText(board.title, x + w / 2, py + 30);
      ctx.fillStyle = "#fff";
      ctx.font = "900 26px Arial";
      ctx.fillText(String(value), x + w / 2, py + 68);
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(223,250,255,.78)";
    ctx.font = "800 14px Arial";
    ctx.fillText(t("attract.scores.live", "Live aus der Hall of Flame"), x + w * 0.5, y + h - 34);
    ctx.restore();
  }

  function renderScoreSweep(app, renderer, ctx, time) {
    if (!state.active || state.phase !== "scores") return false;
    const w = Math.max(1, Number(renderer?.layoutWidth || ctx.canvas?.clientWidth || global.innerWidth || 960));
    const h = Math.max(1, Number(renderer?.layoutHeight || ctx.canvas?.clientHeight || global.innerHeight || 600));
    const boards = state.scoreBoards.length ? state.scoreBoards : computeScoreBoards(app);
    if (!boards.length) return false;
    const elapsed = Math.max(0, nowMs() - state.phaseStartedAt);
    const perBoard = Math.max(2500, Number(cfg.highscoreSweep?.secondsPerBoard || 7) * 1000);
    const transition = Math.max(180, Number(cfg.highscoreSweep?.transitionMs || cfg.transitionMs || 900));
    const index = Math.floor(elapsed / perBoard) % boards.length;
    const local = elapsed % perBoard;
    const board = boards[index];
    const nextBoard = boards[(index + 1) % boards.length];
    const fadeOut = local > perBoard - transition;
    const fadeIn = local < transition;
    const pOut = fadeOut ? Math.min(1, (local - (perBoard - transition)) / transition) : 0;
    const pIn = fadeIn ? Math.min(1, local / transition) : 1;

    drawBackdrop(ctx, w, h, 0.91);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe8a8";
    ctx.font = `900 ${Math.max(22, Math.min(46, w * 0.045))}px Arial`;
    ctx.fillText(t("attract.scores.title", "Hall of Flame Sweep"), w * 0.5, Math.max(42, h * 0.105));
    ctx.fillStyle = "rgba(223,250,255,.78)";
    ctx.font = `800 ${Math.max(11, Math.min(17, w * 0.017))}px Arial`;
    ctx.fillText(t("attract.skipHint", "Beliebige Eingabe beendet die Vorschau"), w * 0.5, Math.max(70, h * 0.157));
    ctx.restore();

    const mobile = w < 640 || h > w * 1.15;
    const cardW = mobile ? Math.min(w * 0.90, 520) : Math.min(w * 0.82, 860);
    const cardH = mobile ? Math.min(h * 0.68, 520) : Math.min(h * 0.62, 430);
    const x = (w - cardW) * 0.5;
    const y = Math.max(h * 0.20, (h - cardH) * 0.56);

    function drawBoard(item, offsetX, alpha) {
      if (!item) return;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      if (item.type === "record") drawRecordBoard(ctx, app, item, x + offsetX, y, cardW, cardH);
      else if (global.BudGfxScreenParts?.drawLeaderboardList) {
        global.BudGfxScreenParts.drawLeaderboardList(ctx, app, x + offsetX, y, cardW, cardH, item.title || item.key, item.entries || [], "score", item.key || "attract", item.meta || null);
      } else {
        ctx.fillStyle = "rgba(8,18,22,.86)";
        global.Utils?.roundRect?.(ctx, x + offsetX, y, cardW, cardH, 20); ctx.fill();
        ctx.fillStyle = "#ffd88a";
        ctx.font = "900 20px Arial";
        ctx.textAlign = "center";
        ctx.fillText(String(item.title || item.key || "Leaderboard"), x + offsetX + cardW / 2, y + 60);
      }
      ctx.restore();
    }

    if (fadeOut) {
      drawBoard(board, -pOut * w * 0.16, 1 - pOut);
      drawBoard(nextBoard, (1 - pOut) * w * 0.16, pOut);
    } else {
      drawBoard(board, fadeIn ? (1 - pIn) * w * 0.10 : 0, pIn);
    }

    ctx.save();
    ctx.fillStyle = "rgba(255,216,112,.82)";
    ctx.font = `900 ${Math.max(11, Math.min(15, w * 0.014))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(`${index + 1} / ${boards.length}`, w * 0.5, Math.min(h - 30, y + cardH + 34));
    ctx.restore();
    return true;
  }

  function drawImageContain(ctx, img, x, y, w, h, mode = "contain") {
    if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return false;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = mode === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) * 0.5;
    const dy = y + (h - dh) * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
    return true;
  }

  function renderAdSweep(app, renderer, ctx, time) {
    if (!state.active || state.phase !== "ads") return false;
    const w = Math.max(1, Number(renderer?.layoutWidth || ctx.canvas?.clientWidth || global.innerWidth || 960));
    const h = Math.max(1, Number(renderer?.layoutHeight || ctx.canvas?.clientHeight || global.innerHeight || 600));
    const ads = state.adImages.length ? state.adImages : getAdAssets();
    if (!ads.length) return false;
    const elapsed = Math.max(0, nowMs() - state.phaseStartedAt);
    const perAd = Math.max(2500, Number(cfg.adSweep?.secondsPerAd || 6) * 1000);
    const transition = Math.max(180, Number(cfg.adSweep?.transitionMs || cfg.transitionMs || 900));
    const index = Math.floor(elapsed / perAd) % ads.length;
    const local = elapsed % perAd;
    const current = ads[index];
    const next = ads[(index + 1) % ads.length];
    const fadeOut = local > perAd - transition;
    const pOut = fadeOut ? Math.min(1, (local - (perAd - transition)) / transition) : 0;

    drawBackdrop(ctx, w, h, 0.94);
    ctx.save();
    ctx.fillStyle = String(cfg.adSweep?.background || "#020405");
    ctx.globalAlpha = 0.82;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const marginX = Math.max(18, w * 0.055);
    const marginTop = Math.max(78, h * 0.12);
    const marginBottom = Math.max(58, h * 0.08);
    const box = { x: marginX, y: marginTop, w: w - marginX * 2, h: Math.max(120, h - marginTop - marginBottom) };

    function drawAd(item, alpha, drift) {
      const img = getAdImage(item);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(drift || 0, 0);
      if (!drawImageContain(ctx, img, box.x, box.y, box.w, box.h, cfg.adSweep?.objectFit || "contain")) {
        ctx.fillStyle = "rgba(8,18,22,.86)";
        global.Utils?.roundRect?.(ctx, box.x, box.y, box.w, box.h, 24); ctx.fill();
        ctx.strokeStyle = "rgba(255,216,112,.62)";
        ctx.lineWidth = 2;
        global.Utils?.roundRect?.(ctx, box.x, box.y, box.w, box.h, 24); ctx.stroke();
        ctx.fillStyle = "#ffe8a8";
        ctx.font = `900 ${Math.max(20, Math.min(42, w * 0.044))}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(item?.title || item?.key || "AD"), box.x + box.w / 2, box.y + box.h / 2);
      }
      ctx.restore();
    }

    if (fadeOut) {
      drawAd(current, 1 - pOut, -pOut * w * 0.08);
      drawAd(next, pOut, (1 - pOut) * w * 0.08);
    } else {
      drawAd(current, 1, 0);
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe8a8";
    ctx.font = `900 ${Math.max(18, Math.min(38, w * 0.038))}px Arial`;
    ctx.fillText(t(cfg.adSweep?.titleKey || "attract.ads.title", "Drop Control Ads"), w * 0.5, Math.max(38, h * 0.07));
    ctx.fillStyle = "rgba(223,250,255,.78)";
    ctx.font = `800 ${Math.max(11, Math.min(16, w * 0.016))}px Arial`;
    ctx.fillText(t("attract.skipHint", "Beliebige Eingabe beendet die Vorschau"), w * 0.5, Math.max(64, h * 0.105));
    ctx.fillStyle = "rgba(255,216,112,.82)";
    ctx.font = `900 ${Math.max(11, Math.min(15, w * 0.014))}px Arial`;
    ctx.fillText(`${index + 1} / ${ads.length}`, w * 0.5, h - Math.max(24, h * 0.035));
    ctx.restore();
    return true;
  }

  function renderCanvasOverlay(app, renderer, ctx, time) {
    if (state.phase === "scores") return renderScoreSweep(app, renderer, ctx, time);
    if (state.phase === "ads") return renderAdSweep(app, renderer, ctx, time);
    return false;
  }

  function install() {
    if (state.installed) return;
    state.installed = true;
    scheduleIdle(nowMs());
    global.BCBEventBus?.on?.("system.userGesture", (payload = {}) => {
      if (state.active) abort(payload.reason || "user-gesture", payload.app || global.app || null);
      else notifyInput(payload.reason || "user-gesture");
      return false;
    });
  }

  const api = { install, update, renderCanvasOverlay, start, abort, notifyInput, handleInput, isActive: () => state.active, getState: () => Object.assign({}, state), config: cfg };
  global.BCBSDCAttractMode = Object.freeze(api);
  install();
})(window);
