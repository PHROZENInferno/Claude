// drops module

(function attachDropSystem(global) {
  "use strict";

  const BUD_SCORE_TYPES = new Set(["bud", "primeBud", "goldenBud", "crystalBud", "giantBud", "dryBud"]);
  const CLEANABLE_DROP_TYPES = new Set(["moldBud", "infectedBud"]);
  const VALUABLE_VANISH_DROP_TYPES = new Set(["goldenBud", "crystalBud", "primeBud", "giantBud", "neroTerpBooster", "seedCache", "terpShard", "comboSpark"]);

  function isScoreBudDrop(type) {
    return BUD_SCORE_TYPES.has(String(type || ""));
  }

  function normalizeAudioKey(key) {
    const raw = String(key || "").trim();
    if (!raw) return "";
    if (global.BCBSDCAudio?.normalizeSfxKey) return global.BCBSDCAudio.normalizeSfxKey(raw);
    const file = raw.split(/[\/]/).pop() || raw;
    return file.replace(/\.(mp3|wav|ogg)$/i, "").trim();
  }

  function playArcadeSFX(key, volume = 0.75) {
    try {
      const normalized = normalizeAudioKey(key);
      if (normalized) global.BCBSDCAudio?.playSFX?.(normalized, { volume });
    } catch (error) {
      window.BCBSDCConsole.warn("[DropSystem] SFX failed:", key, error);
    }
  }


  function pickRandomAudioKey(app, keys) {
    const list = Array.isArray(keys) ? keys.map(normalizeAudioKey).filter(Boolean) : [];
    if (!list.length) return "";
    const rng = () => (typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random());
    const idx = Math.max(0, Math.min(list.length - 1, Math.floor(rng() * list.length)));
    return list[idx] || list[0];
  }

  function playRandomArcadeSFX(app, keys, volume = 0.75) {
    const key = pickRandomAudioKey(app, keys);
    if (key) playArcadeSFX(key, volume);
    return key;
  }



  function playCinematicSiblingSFX(videoSrc, volume = 0.86) {
    try {
      const file = String(videoSrc || "").split("/").pop() || "";
      const key = file.replace(/\.[a-z0-9]+$/i, "");
      if (!key) return;

      const audio = global.BCBSDCAudio;
      if (typeof audio?.playMediaSFX === "function") {
        audio.playMediaSFX(key, { volume });
      } else {
        audio?.playSFX?.(key, { volume });
      }
    } catch (error) {
      window.BCBSDCConsole.warn("[DropSystem] cinematic SFX failed:", videoSrc, error);
    }
  }


function playMediaSiblingSFX(mediaSrc, volume = 1.0) {
    try {
      const file = String(mediaSrc || "").split("/").pop() || "";
      const key = file.replace(/\.[a-z0-9]+$/i, "");
      if (key) global.BCBSDCAudio?.playSFX?.(key, { volume });
    } catch (error) {
      window.BCBSDCConsole.warn("[DropSystem] media sibling SFX failed:", mediaSrc, error);
    }
  }



  function showWeaponUpgradeScreenSplash(level) {
    const container = document.body;
    const gameplayCanvas = global.document?.getElementById?.("gameCanvas");
    if (!container || !gameplayCanvas) return;

    const rect = gameplayCanvas.getBoundingClientRect();
    const margin = Math.max(10, Math.round(Math.min(rect.width, rect.height) * 0.03));

    const splash = document.createElement("div");
    splash.setAttribute("aria-hidden", "true");
    splash.style.position = "fixed";
    const safeLeft = Math.max(
      Math.round(rect.left + margin),
      Math.min(
        Math.round(rect.right - margin - 220),
        Math.round((global.innerWidth || window.innerWidth || rect.right) - 220 - margin)
      )
    );
    splash.style.left = `${safeLeft}px`;
    splash.style.top = `${Math.round(rect.top + margin)}px`;
    splash.style.transform = "scale(0.9)";
    splash.style.zIndex = "70";
    splash.style.pointerEvents = "none";
    splash.style.fontFamily = "Broken, Sport, Urban, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif";
    splash.style.fontWeight = "900";
    splash.style.fontSize = "clamp(18px, 2.3vw, 34px)";
    splash.style.letterSpacing = "0.04em";
    splash.style.color = "#ffe9a8";
    splash.style.textShadow = "0 0 10px rgba(255,190,64,0.7)";
    splash.style.opacity = "0";
    splash.style.transition = "opacity 140ms ease, transform 220ms ease";
    splash.style.whiteSpace = "nowrap";
    splash.textContent = `LEVEL ${Math.max(1, Math.floor(Number(level) || 1))}`;

    container.appendChild(splash);
    requestAnimationFrame(() => {
      splash.style.opacity = "1";
      splash.style.transform = "scale(1)";
    });

    setTimeout(() => {
      splash.style.opacity = "0";
      splash.style.transform = "scale(1.06)";
      setTimeout(() => splash.remove(), 260);
    }, 760);
  }

  function playFirstWeaponTransformCinematic(app, options = {}) {
    if (!app?.run) return;
    const onceKey = String(options.onceKey || "firstWeaponTransformCinematicPlayed");
    if (app.run[onceKey]) return false;
    app.run[onceKey] = true;

    const container = document.body;
    if (!container) return;

    const overlay = document.createElement("div");
    overlay.setAttribute("aria-hidden", "true");
    overlay.style.position = "fixed";
    overlay.style.inset = "0";
    overlay.style.pointerEvents = "none";
    overlay.style.zIndex = "60";
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity 180ms ease";

    const mask = document.createElement("div");
    mask.style.position = "absolute";
    mask.style.left = "0";
    mask.style.top = "0";
    mask.style.width = "100%";
    mask.style.height = "100%";
    mask.style.background = "transparent";
    mask.style.mixBlendMode = "normal";
    mask.style.filter = "none";

    const bubble = document.createElement("div");
    bubble.style.position = "absolute";
    bubble.style.left = "var(--mx,50%)";
    bubble.style.top = "var(--my,50%)";
    bubble.style.width = String(options.bubbleSize || "min(52vw, 560px)");
    bubble.style.aspectRatio = "1 / 1";
    bubble.style.transform = "translate(-50%, -50%) scale(0.44)";
    bubble.style.borderRadius = "50%";
    bubble.style.overflow = "hidden";
    bubble.style.isolation = "isolate";
    const bubbleFeatherMask = "radial-gradient(circle at center, rgba(0,0,0,1) 48%, rgba(0,0,0,0.92) 64%, rgba(0,0,0,0.48) 82%, rgba(0,0,0,0.08) 95%, rgba(0,0,0,0) 100%)";
    bubble.style.webkitMaskImage = bubbleFeatherMask;
    bubble.style.maskImage = bubbleFeatherMask;
    bubble.style.webkitMaskRepeat = "no-repeat";
    bubble.style.maskRepeat = "no-repeat";
    bubble.style.webkitMaskSize = "100% 100%";
    bubble.style.maskSize = "100% 100%";
    bubble.style.opacity = "0";
    bubble.style.transition = "left 520ms ease, top 520ms ease, transform 520ms ease, opacity 220ms ease";
    bubble.style.boxShadow = "none";

    const video = document.createElement("video");
    const videoSrc = String(options.videoSrc || "assets/vid/vid_pod-transform.mp4");
    const transformVideoVolume = Math.max(0, Math.min(1, Number(global.CONFIG?.AUDIO_WEAPON_TRANSFORM_VIDEO_VOLUME ?? global.CONFIG?.AUDIO_CINEMATIC_VIDEO_VOLUME ?? 1)));
    if (global.BCBSDCVideoGuard?.configure) {
      global.BCBSDCVideoGuard.configure(video, { src: videoSrc, muted: false, autoplay: true, preload: "auto" });
    } else {
      video.setAttribute("playsinline", "true");
      video.setAttribute("webkit-playsinline", "true");
      video.preload = "auto";
      video.autoplay = true;
      video.muted = false;
      video.defaultMuted = false;
      video.controls = false;
      video.src = videoSrc;
    }
    global.BCBSDCAudio?.registerMediaElement?.(video, "sfx", transformVideoVolume)
      || global.BCBSDCAudio?.applyMediaElementVolume?.(video, "sfx", transformVideoVolume);
    if (!global.BCBSDCAudio?.applyMediaElementVolume) {
      try { video.volume = transformVideoVolume; } catch (_) {}
    }
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = "cover";
    video.style.opacity = "0";
    video.style.transition = "opacity 260ms ease";
    video.style.mixBlendMode = "normal";
    video.style.transform = "scale(1.26)";
    video.style.transition = "opacity 260ms ease, transform 420ms ease";
    video.style.webkitMaskImage = bubbleFeatherMask;
    video.style.maskImage = bubbleFeatherMask;
    video.style.webkitMaskRepeat = "no-repeat";
    video.style.maskRepeat = "no-repeat";
    video.style.webkitMaskSize = "100% 100%";
    video.style.maskSize = "100% 100%";

    const bubbleRim = document.createElement("div");
    bubbleRim.style.position = "absolute";
    bubbleRim.style.inset = "0";
    bubbleRim.style.borderRadius = "50%";
    bubbleRim.style.pointerEvents = "none";
    bubbleRim.style.background = "radial-gradient(circle at center, rgba(255,255,255,0) 48%, rgba(134,255,210,0.06) 64%, rgba(255,255,255,0.28) 78%, rgba(134,255,210,0.22) 88%, rgba(134,255,210,0) 100%)";
    bubbleRim.style.mixBlendMode = "screen";
    bubbleRim.style.boxShadow = "inset 0 0 64px rgba(255,255,255,0.22), inset 0 0 24px rgba(134,255,210,0.18), 0 0 70px rgba(134,255,210,0.22)";
    bubbleRim.style.webkitMaskImage = bubbleFeatherMask;
    bubbleRim.style.maskImage = bubbleFeatherMask;

    const flash = document.createElement("div");
    flash.style.position = "absolute";
    flash.style.inset = "0";
    flash.style.background = "transparent";
    flash.style.opacity = "0";
    flash.style.transition = "opacity 120ms ease";
    flash.style.mixBlendMode = "screen";

    const splash = document.createElement("div");
    splash.textContent = String(options.splashText || "UPGRADE!");
    splash.style.position = "absolute";
    splash.style.left = "50%";
    splash.style.top = "50%";
    splash.style.transform = "translate(-50%, -50%) scale(0.82)";
    splash.style.fontFamily = "Broken, Sport, Urban, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif";
    splash.style.fontWeight = "900";
    splash.style.fontSize = "clamp(48px, 10vw, 144px)";
    splash.style.letterSpacing = "0.08em";
    splash.style.color = "#fff5c4";
    splash.style.textShadow = "0 0 18px rgba(255,210,72,0.9), 0 0 44px rgba(255,120,12,0.7)";
    splash.style.opacity = "0";
    splash.style.transition = "opacity 180ms ease, transform 240ms ease";
    splash.style.pointerEvents = "none";
    splash.style.whiteSpace = "nowrap";

    const levelLabel = document.createElement("div");
    const weaponLevel = Math.max(1, Math.floor(Number(app.combat?.weaponLevel || 1)));
    levelLabel.textContent = `Stage Weapon ${weaponLevel}`;
    levelLabel.style.position = "absolute";
    levelLabel.style.right = "max(18px, 2.4vw)";
    levelLabel.style.top = "max(18px, 2.4vh)";
    levelLabel.style.padding = "10px 16px";
    levelLabel.style.borderRadius = "12px";
    levelLabel.style.background = "rgba(8, 14, 26, 0.62)";
    levelLabel.style.border = "1px solid rgba(255, 213, 96, 0.75)";
    levelLabel.style.fontFamily = "Sport, Urban, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif";
    levelLabel.style.fontWeight = "800";
    levelLabel.style.fontSize = "clamp(18px, 2.2vw, 34px)";
    levelLabel.style.letterSpacing = "0.03em";
    levelLabel.style.color = "#ffe9a8";
    levelLabel.style.textShadow = "0 0 10px rgba(255,190,64,0.7)";
    levelLabel.style.opacity = "0";
    levelLabel.style.transition = "opacity 220ms ease, transform 240ms ease";
    levelLabel.style.transform = "translateY(-10px)";
    levelLabel.style.pointerEvents = "none";

    bubble.append(video, bubbleRim);
    overlay.append(bubble, mask, flash, splash, levelLabel);
    container.appendChild(overlay);

    const w = Math.max(1, Number(global.innerWidth || 1));
    const h = Math.max(1, Number(global.innerHeight || 1));
    const podX = `${Math.max(0, Math.min(100, ((Number(app.net?.x || 0)) / w) * 100)).toFixed(2)}%`;
    const podY = `${Math.max(0, Math.min(100, ((Number(app.net?.y || 0)) / h) * 100)).toFixed(2)}%`;
    // 1.3.84: upgrade bubble must originate directly on the player pod and keep the focus there.
    // No forced re-center to screen middle anymore; camera zoom also targets the pod direction.
    const centerX = podX;
    const centerY = podY;
    overlay.style.setProperty("--mx", podX);
    overlay.style.setProperty("--my", podY);
    const startAt = performance.now();
    const fallbackDurationMs = 30000;
    const fallbackRestoreAt = startAt + fallbackDurationMs;
    const transformVideoDurationMs = 10000;
    const postVideoHoldMs = 1000;
    const scheduleAt = (targetTimeMs, fn) => {
      const delayMs = Math.max(0, Number(targetTimeMs) - performance.now());
      setTimeout(() => {
        try {
          fn?.();
        } catch (error) {
          window.BCBSDCConsole.warn("[DropSystem] Cinematic restore failed:", error);
        }
      }, delayMs);
    };

    const applyTransformCinematic = (durationMs) => {
      const safeDuration = Math.max(1200, Number(durationMs) || fallbackDurationMs);
      global.BudFX?.startCinematic?.(app.fx, null, "WEAPON_TRANSFORM", {
        bypassDebounce: true,
		bypassRateLimit: true,
        highPrioritySplashChain: true,
        durationMs: safeDuration,
        slowMs: safeDuration * 0.72,
        focusMs: safeDuration * 0.28,
        minScale: 0,
        freezeGameplay: true,
        zoomIn: 1.28,
        zoomOut: 0.94,
        shakeCap: 3,
        priority: 6
      });
    };

    app.state = app.state || {};
    const gameplayCanvas = global.document?.getElementById?.("gameCanvas");
    const previousCanvasFilter = gameplayCanvas?.style?.filter || "";
    const previousCanvasTransform = gameplayCanvas?.style?.transform || "";
    const previousCanvasTransformOrigin = gameplayCanvas?.style?.transformOrigin || "";
    const previousCanvasTransition = gameplayCanvas?.style?.transition || "";
    const previousControlSpeed = Number.isFinite(app.state.podControlSpeed) ? app.state.podControlSpeed : (app.settings?.controls?.keyboardSpeed ?? 1);
    const audio = global.BCBSDCAudio;
    const previousMusicVolume = Number.isFinite(Number(audio?.musicVolume)) ? Number(audio.musicVolume) : null;
    const duckFactor = 0.5;
    const duckedMusicVolume = previousMusicVolume != null ? previousMusicVolume * duckFactor : null;
    app.state.inputLockedUntil = fallbackRestoreAt;
    app.state.podControlSpeed = 0.01;
    app.timeScale = 0;
    if (gameplayCanvas?.style) {
      gameplayCanvas.style.transition = "filter 300ms ease, transform 900ms ease";
      gameplayCanvas.style.filter = "blur(2px)";
      gameplayCanvas.style.transformOrigin = `${podX} ${podY}`;
      gameplayCanvas.style.transform = "scale(1.24)";
    }
    app.flashWhite = Math.max(0, app.flashWhite || 0);
    app.chroma = Math.max(0, app.chroma || 0);
    app.shake = Math.max(app.shake || 0, 1.1);
    if (audio && duckedMusicVolume != null && typeof audio.setMusicVolume === "function") {
      audio.setMusicVolume(duckedMusicVolume);
    }
    applyTransformCinematic(fallbackDurationMs);

    requestAnimationFrame(() => {
      overlay.style.opacity = "1";
      bubble.style.opacity = "1";
      bubble.style.transform = "translate(-50%, -50%) scale(0.54)";
      try {
        const vx = (global.innerWidth || 960) * (parseFloat(String(podX)) / 100);
        const vy = (global.innerHeight || 600) * (parseFloat(String(podY)) / 100);
        global.BCBSDCVFX?.emit?.(app, "bubble.videoRim", { x: vx, y: vy, radius: 72, strength: 1.2 });
        global.BCBSDCVFX?.emitVideoBubbleDeluxe?.(app, vx, vy, 1.15);
        global.BCBSDCVFX?.emit?.(app, "shockwave.ring", { x: vx, y: vy, radius: 54, color: "rgba(134,255,210,0.42)", strength: 1 });
      } catch (_) {}
      setTimeout(() => {
        overlay.style.setProperty("--mx", centerX);
        overlay.style.setProperty("--my", centerY);
        bubble.style.transform = "translate(-50%, -50%) scale(1.08)";
      }, 30);
      setTimeout(() => {
        video.style.opacity = "1";
        video.style.transform = "scale(1.04)";
        splash.style.opacity = "1";
        splash.style.transform = "translate(-50%, -50%) scale(1)";
        levelLabel.style.opacity = "1";
        levelLabel.style.transform = "translateY(0)";
        const fallbackCinematicSfx = () => playMediaSiblingSFX(String(options.audioSrc || videoSrc), Math.max(0, Math.min(1, Number(global.CONFIG?.AUDIO_WEAPON_TRANSFORM_SIBLING_VOLUME ?? 1))));
        if (global.BCBSDCVideoGuard?.play) {
          global.BCBSDCVideoGuard.play(video, { mutedRetry: false }).then((ok) => {
            if (ok === false) fallbackCinematicSfx();
          }).catch(() => {
            fallbackCinematicSfx();
            try {
              video.muted = true;
              video.defaultMuted = true;
              global.BCBSDCVideoGuard.play(video, { mutedRetry: true }).catch?.(() => {});
            } catch (_) {}
          });
        } else {
          video.play?.().catch(() => fallbackCinematicSfx());
        }
        setTimeout(() => {
          splash.style.opacity = "0";
          splash.style.transform = "translate(-50%, -50%) scale(1.08)";
        }, 700);
      }, 520);
    });

    let restored = false;
    let stopVideoGuard = null;
    const restoreGameplay = () => {
      if (restored) return;
      restored = true;
      if (stopVideoGuard) {
        const stop = stopVideoGuard;
        stopVideoGuard = null;
        stop();
      }
      overlay.remove();
      app.state.podControlSpeed = previousControlSpeed;
      app.state.inputLockedUntil = 0;
      app.timeScale = 1;
      if (gameplayCanvas?.style) {
        gameplayCanvas.style.filter = previousCanvasFilter;
        gameplayCanvas.style.transform = previousCanvasTransform;
        gameplayCanvas.style.transformOrigin = previousCanvasTransformOrigin;
        gameplayCanvas.style.transition = previousCanvasTransition;
      }
      if (audio && previousMusicVolume != null && duckedMusicVolume != null && typeof audio.setMusicVolume === "function") {
        const currentMusicVolume = Number(audio.musicVolume);
        const duckUnchanged = Number.isFinite(currentMusicVolume) && Math.abs(currentMusicVolume - duckedMusicVolume) <= 0.0001;
        if (duckUnchanged) {
          audio.setMusicVolume(previousMusicVolume);
        }
      }
    };


    const fadeAndRestore = () => {
      flash.style.opacity = "0";
      video.style.opacity = "0";
      bubble.style.opacity = "0";
      bubble.style.transform = "translate(-50%, -50%) scale(1.25)";
      overlay.style.opacity = "0";
      if (gameplayCanvas?.style) {
        gameplayCanvas.style.transform = "scale(1)";
      }
      setTimeout(restoreGameplay, postVideoHoldMs + 720);
    };

    scheduleAt(fallbackRestoreAt, restoreGameplay);

    video.addEventListener("loadedmetadata", () => {
      const metadataDurationMs = Number(video.duration) * 1000;
      const effectiveDurationMs = Number.isFinite(metadataDurationMs) && metadataDurationMs > 0
        ? metadataDurationMs
        : transformVideoDurationMs;
      const restoreAt = startAt + effectiveDurationMs + postVideoHoldMs;
      const alignedDurationMs = restoreAt - startAt;
      app.state.inputLockedUntil = restoreAt;
      applyTransformCinematic(alignedDurationMs);
      scheduleAt(restoreAt, restoreGameplay);
    }, { once: true });

    video.addEventListener("ended", fadeAndRestore, { once: true });
    video.addEventListener("error", restoreGameplay, { once: true });
    if (global.BCBSDCVideoGuard?.watch) {
      stopVideoGuard = global.BCBSDCVideoGuard.watch(video, {
        label: "weapon-transform",
        maxMs: fallbackDurationMs,
        stallMs: 6500,
        durationPadMs: 1800,
        onFinish: (reason) => {
          if (reason === "ended") fadeAndRestore();
          else restoreGameplay();
        }
      });
    }
    return true;
  }

  /**
   * Aktiviert einen schweren Boost.
   *
   * UV-Laser, Pest-Control und VAC-MAG duerfen jetzt parallel laufen,
   * damit ihre Render-Effekte und Gameplay-Wirkungen kombinierbar bleiben.
   * boostLock bleibt nur als weicher Marker erhalten.
   */
  function activateExclusiveBoost(app, key, duration) {
    const buffs = app.combat?.activeBuffs;
    if (!buffs) return;

    app.boostLock = {
      key,
      until: performance.now() + Math.max(250, Number(duration) || 0) * 1000
    };

    if (key === "uvLaser") {
      buffs.rapidFire = Math.max(buffs.rapidFire || 0, duration);
    } else if (key === "pestcontrol") {
      buffs.pestcontrol = Math.max(buffs.pestcontrol || 0, duration);
    } else if (key === "vacMag") {
      buffs.vacMag = Math.max(buffs.vacMag || 0, duration);
    }
  }

  /**
   * Holt Drop-Konfiguration aus der neuen zentralen CONFIG.
   *
   * Reihenfolge:
   * 1. CONFIG.DROP_TYPES              = neue Zielstruktur
   * 2. CONFIG.gameplay.DROP_TYPES     = Übergang, falls noch verschachtelt
   * 3. Systems.DROP_TYPES             = alter Fallback
   */
  function getDropTypes() {
    return (
      global.CONFIG?.DROP_TYPES ||
      global.CONFIG?.gameplay?.DROP_TYPES ||
      global.Systems?.DROP_TYPES ||
      {}
    );
  }

  function getDropConfig(type) {
    const dropTypes = getDropTypes();

    return (
      dropTypes[type] ||
      dropTypes.bud ||
      null
    );
  }


  function consumeCampaignWeaponChoice(app, reason = "upgrade") {
    const selection = app?.run?.spawnProfile?.weaponSelection;
    if (!selection || typeof selection !== "object") return null;

    const remaining = Number.isFinite(Number(selection.remaining)) ? Number(selection.remaining) : Number(selection.slots || 0);
    if (remaining <= 0) return null;

    const choices = Array.isArray(selection.choices) ? selection.choices : [];
    const selected = Array.isArray(selection.selected) ? selection.selected : (selection.selected = []);
    const choice = choices.length
      ? choices[selected.length % choices.length]
      : { key: `weapon-${selected.length + 1}`, label: `W${selected.length + 1}` };

    selection.remaining = Math.max(0, Math.floor(remaining) - 1);
    selected.push(choice);
    app.combat.weaponRoute = selected.map((item) => item?.key || item?.label || String(item)).join(",");
    app.combat.weaponRouteReason = reason;
    return choice;
  }

  function peekCampaignDroneChoice(app) {
    const selection = app?.run?.spawnProfile?.droneSelection;
    if (!selection || typeof selection !== "object") return "auto";

    const remaining = Number.isFinite(Number(selection.remaining)) ? Number(selection.remaining) : Number(selection.slots || 0);
    if (remaining <= 0) return null;

    const choices = Array.isArray(selection.choices) ? selection.choices : [];
    const selected = Array.isArray(selection.selected) ? selection.selected : (selection.selected = []);
    return choices.length ? choices[selected.length % choices.length] : "auto";
  }

  function commitCampaignDroneChoice(app, kind) {
    const selection = app?.run?.spawnProfile?.droneSelection;
    if (!selection || typeof selection !== "object") return;

    const remaining = Number.isFinite(Number(selection.remaining)) ? Number(selection.remaining) : Number(selection.slots || 0);
    const selected = Array.isArray(selection.selected) ? selection.selected : (selection.selected = []);

    selection.remaining = Math.max(0, Math.floor(remaining) - 1);
    selected.push(kind || "auto");
  }

  function createDropCollisionContext(app) {
    if (!app?.net) return null;
    const hitCfg = window.CONFIG?.MOBILE?.hitbox || {};
    const mobile = !!app?.device?.isMobile;
    const podScale = mobile ? Math.max(0.25, Number(hitCfg.podWidthMul || app.runtimeScale?.playerPod || 0.62)) : 1;
    const podHScale = mobile ? Math.max(0.35, Number(hitCfg.podHeightMul || 0.8)) : 1;
    const netHalfW = app.net.w * 0.5 * podScale;
    const netHalfH = app.net.h * 0.5 * podHScale;
    return {
      mobile,
      dropRadiusMul: mobile ? Math.max(0.25, Number(hitCfg.dropRadiusMul || 0.38)) : 0.42,
      left: app.net.x - netHalfW,
      right: app.net.x + netHalfW,
      top: app.net.y - netHalfH,
      bottom: app.net.y + netHalfH
    };
  }

  function isDropCaughtByNet(app, drop, context = null) {
    if (!app?.net || !drop) return false;
    const ctx = context || createDropCollisionContext(app);
    if (!ctx) return false;
    const radius = (drop.size || 48) * ctx.dropRadiusMul;

    return (
      drop.x + radius >= ctx.left &&
      drop.x - radius <= ctx.right &&
      drop.y + radius >= ctx.top &&
      drop.y - radius <= ctx.bottom
    );
  }

  /**
   * Pest-Control Sofortwirkung.
   *
   * Gegner werden beim Auslösen sichtbar zerplatzt: jeder Enemy erzeugt
   * Impact, Partikel, kleine Schockwelle und Kill-Credit. Die Liste wird
   * danach in einem Schritt geleert, statt pro Gegner mehrere teure
   * Kollisionen/Damage-Routinen nachzuschieben.
   */
  function burstPestControlledEnemies(app) {
    const enemies = app.combat?.enemies || [];
    if (!enemies.length) return 0;

    let burstCount = 0;

    for (const enemy of enemies.slice()) {
      if (!enemy) continue;

      const ex = Number.isFinite(enemy.x) ? enemy.x : app.net?.x || 0;
      const ey = Number.isFinite(enemy.y) ? enemy.y : (app.net?.y || 0) - 48;
      const color = enemy.color || "#FF3B3B";

      global.Systems?.spawnImpact?.(app, ex, ey, color, 1.45);
      global.Systems?.spawnParticles?.(app, ex, ey, color, 24, 1.65);
      global.Systems?.spawnShockwave?.(app, ex, ey, "#00E5FF", 54, 2);
      global.Systems?.spawnFloatText?.(app, ex, ey - 24, "POP", "#00E5FF", 15);
      global.Systems?.addKill?.(app);
      burstCount += 1;
    }

    app.combat.enemies.length = 0;
    global.Systems?.addScore?.(app, burstCount * 2, false);
    global.Systems?.spawnFlash?.(app, "rgba(0,229,255,0.16)", 0.18, 0.14, "screen");
    return burstCount;
  }

  function triggerNeroGiantBudDrops(app, originDrop, boosterCfg = {}) {
    if (!app?.combat || !app?.run) return 0;
    const dropTypes = getDropTypes();
    const giantCfg = dropTypes.giantBud || dropTypes.goldenBud || dropTypes.primeBud || dropTypes.bud;
    if (!giantCfg) return 0;
    const playRect = app.playRect || {
      x: 0,
      y: 0,
      w: Math.max(320, Number(global.innerWidth || 960)),
      h: Math.max(360, Number(global.innerHeight || 600))
    };
    const rng = () => (typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random());
    const count = Math.max(4, Math.min(14, Math.floor(Number(boosterCfg.giantBudCount || 8))));
    const spread = Math.max(0.28, Math.min(0.96, Number(boosterCfg.giantBudSpread || 0.82)));
    const startX = playRect.x + playRect.w * ((1 - spread) * 0.5);
    const span = playRect.w * spread;
    let spawned = 0;

    for (let i = 0; i < count; i += 1) {
      const laneT = count <= 1 ? 0.5 : (i + 0.5) / count;
      const jitter = (rng() - 0.5) * (span / Math.max(6, count)) * 0.88;
      const x = Math.max(playRect.x + 18, Math.min(playRect.x + playRect.w - 18, startX + span * laneT + jitter));
      const y = playRect.y - 72 - rng() * 150 - i * 9;
      const drop = global.BCBSDCDrops?.create?.({
        app,
        playRect,
        type: "giantBud",
        config: giantCfg,
        laneCount: count,
        id: `nero-giant-${Date.now()}-${i}`,
        random: rng,
        pickSpawnLane: () => x
      }) || {
        id: `nero-giant-${Date.now()}-${i}`,
        type: "giantBud",
        x,
        y,
        vx: 0,
        vy: Number(giantCfg.vy || 92) * 0.42,
        gravity: 330,
        terminalVy: 430,
        size: Number(giantCfg.size || 112),
        rot: rng() * Math.PI * 2,
        rotSpeed: (rng() - 0.5) * 1.2,
        windShear: 0,
        windSide: "",
        windSpin: 0,
        value: Number(giantCfg.value || 120),
        spriteKey: giantCfg.spriteKey || "itemGiantBud",
        collected: false
      };
      if (!drop) continue;
      drop.type = "giantBud";
      drop.spriteKey = giantCfg.spriteKey || "itemGiantBud";
      drop.x = x;
      drop.y = y;
      drop.size = Math.max(Number(giantCfg.size || 112), Number(drop.size || 0));
      drop.value = Number(giantCfg.value || drop.value || 120);
      drop.vy = Math.max(28, Number(drop.vy || 38) * (0.72 + rng() * 0.20));
      drop.gravity = Math.max(160, Number(drop.gravity || 330) * 0.66);
      drop.terminalVy = Math.max(230, Number(drop.terminalVy || 430) * 0.78);
      drop.rotSpeed = (rng() - 0.5) * 1.55;
      drop.neroBoosted = true;
      app.combat.drops.push(drop);
      spawned += 1;
    }

    if (spawned > 0) {
      const ox = Number(originDrop?.x || app.net?.x || playRect.x + playRect.w * 0.5);
      const oy = Number(originDrop?.y || app.net?.y || playRect.y + playRect.h * 0.45);
      global.Systems?.spawnShockwave?.(app, ox, oy, "#66FFD9", 72, 1.75);
      global.Systems?.spawnParticles?.(app, ox, oy, "#66FFD9", 28, 1.35);
      global.Systems?.spawnFlash?.(app, "rgba(102,255,217,0.18)", 0.24, 0.22, "screen");
    }
    app.run.neroTerpBoosterBursts = Math.max(0, Number(app.run.neroTerpBoosterBursts || 0)) + spawned;
    return spawned;
  }

  function collectDrop(app, drop) {
    if (!app?.run || !drop || drop.collected) return;

    const type = drop.type || "bud";
    const cfg = getDropConfig(type);
    const dropTypes = getDropTypes();

    if (!cfg) {
      window.BCBSDCConsole.warn("[DropSystem] Unknown drop type:", type, drop);
      drop.collected = true;
      return;
    }

    const rng = () => (typeof global.SpawnerSystem?.random === "function" ? global.SpawnerSystem.random(app) : Math.random());
    const color = cfg.color || "#39FF14";
    const value = Number.isFinite(cfg.value) ? cfg.value : 0;
    const label = cfg.label || type;
    const cleanableTypes = CLEANABLE_DROP_TYPES;

    // 1.4.2: Arcade variants own their allowed pickup surface. Stale/forced
    // drops from old saves, events or debug paths are consumed as no-op before
    // score, combo, reward, shield or weapon state can change. This removes
    // Pest Control from Bud Bunker and prevents Bud drops in Bug Hunter.
    if (global.BCBSDCArcadeModes?.isArcadeFamilyApp?.(app) && global.BCBSDCArcadeModes?.allowsDropType?.(app, type) === false) {
      drop.collected = true;
      if (type === "shield" && app.combat) {
        app.combat.shield = 0;
        app.combat.shieldCracks = 0;
        app.combat.shieldHitFx = [];
      }
      return;
    }

    function grantReward(reward = {}, floatLabel = "") {
      const xp = Math.max(0, Math.floor(Number(reward.xp || 0)));
      const seeds = Math.max(0, Math.floor(Number(reward.seeds || 0)));
      const terps = Math.max(0, Math.floor(Number(reward.terps || 0)));
      if (xp <= 0 && seeds <= 0 && terps <= 0) return;

      app.run.xpDrops = Math.max(0, Number(app.run.xpDrops || 0) + xp);
      app.run.seedDrops = Math.max(0, Number(app.run.seedDrops || 0) + seeds);
      app.run.terpDrops = Math.max(0, Number(app.run.terpDrops || 0) + terps);
      global.Player?.applyLocalReward?.({ xp, seeds, terps });

      if (floatLabel) {
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 46, floatLabel, "#FFD700", 14);
      }
      global.BudBadges?.evaluate?.(app, "drop_reward");
    }

    function rollRewardFromConfig() {
      let seeds = Math.max(0, Math.floor(Number(cfg.seeds || 0)));
      let terps = Math.max(0, Math.floor(Number(cfg.terps || 0)));
      const xp = Math.max(0, Math.floor(Number(cfg.xp || 0)));
      if (Number(cfg.seedChance || 0) > 0 && rng() < Number(cfg.seedChance || 0)) {
        seeds += Math.max(1, Math.floor(Number(cfg.seedAmount || 1)));
      }
      if (Number(cfg.terpChance || 0) > 0 && rng() < Number(cfg.terpChance || 0)) {
        terps += Math.max(1, Math.floor(Number(cfg.terpAmount || 1)));
      }
      return { xp, seeds, terps };
    }

    function applyScorePenalty(amount, text, penaltyColor = "#FF3B3B") {
      const penalty = Math.abs(Number(amount || 0));
      if (penalty > 0) {
        app.run.scoreTotal = Math.max(0, Number(app.run.scoreTotal || 0) - penalty);
        app.run.scorePenalties = Math.max(0, Number(app.run.scorePenalties || 0) + penalty);
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, text || `-${penalty}`, penaltyColor, 18)
      } 
      global.Systems?.resetCombo?.(app);
      app.run.perfectChainBroken = true;
    }

    function collectVisual(impactColor = color, strength = 0.85) {
      global.Systems?.spawnImpact?.(app, drop.x, drop.y, impactColor, strength);
      const earlyLevel = Number(app.run?.elapsed || 0) < 4;
      global.Systems?.spawnParticles?.(app, drop.x, drop.y, impactColor, earlyLevel ? 5 : 8, earlyLevel ? 0.62 : 0.78);
    }

    function showDropEventSplash(kind, text, splashColor = "#ffffff") {
      global.Systems?.triggerSplashEvent?.(app, kind, {
        text,
        x: 0.5,
        y: kind === "dropClean" ? 0.28 : 0.32,
        size: 30,
        duration: 1080,
        glow: splashColor,
        color: "#ffffff",
        accentA: splashColor,
        accentB: kind === "dropClean" ? "#9CFFEF" : "#FF4FD8",
        shake: 0.8,
        chance: 0.25
      });
    }

    app.run.dropsCollected = (app.run.dropsCollected || 0) + 1;
    drop.collected = true;
    global.BudBadges?.evaluate?.(app, "drop_collect");

    if ((app.run.dropsCollected || 0) === 10) {
	   const now = performance.now();
      if (!app.run.lastCollectAllSplashAt || now - app.run.lastCollectAllSplashAt > 1200) {
        app.run.lastCollectAllSplashAt = now;
        global.Systems?.triggerSkillCheck?.(app, "collection", {
          text: "COLLECT ALL",
          priority: 4,
          duration: 680,
          shake: 0.8,
          particleBudget: 8
        });
      }
    }

    if (type === "moldBud") {
      playArcadeSFX("impact2", 0.8);
      global.Systems?.damagePlayer?.(app, 1);
      applyScorePenalty(Math.abs(value || 12), "MOLD!", "#FF3B3B");
      collectVisual("#FF3B3B", 1.0);
      return;
    }

    if (type === "infectedBud") {
      playArcadeSFX("impact2", 0.9);
      global.Systems?.damagePlayer?.(app, 1);
      applyScorePenalty(Math.abs(value || 24), "INFECTED!", "#FF4F7A");
      app.fx = app.fx || {};
      app.fx.pestVignette = Math.max(app.fx.pestVignette || 0, 1.35);
      global.Systems?.spawnFlash?.(app, "rgba(255,64,112,0.20)", 0.20, 0.26, "screen");
      collectVisual("#FF4F7A", 1.15);
      return;
    }

    if (type === "blackBud") {
      playArcadeSFX("impact2", 1.0);
      global.Systems?.damagePlayer?.(app, 2);
      applyScorePenalty(Math.abs(value || 60), "BLACK BUD!", "#FF3B3B");
      global.Systems?.spawnShockwave?.(app, drop.x, drop.y, "rgba(0,0,0,0.78)", 1.35);
      global.Systems?.spawnFlash?.(app, "rgba(0,0,0,0.32)", 0.26, 0.32, "screen");
      collectVisual("#111111", 1.35);
      return;
    }

    if (type === "glitchDrop") {
      playArcadeSFX("transform", 0.78);
      const r = rng();
      if (r < 0.40) {
        const score = 25 + Math.floor(rng() * 75);
        global.Systems?.addScore?.(app, score, false);
        global.Systems?.addCombo?.(app, 2);
        grantReward({ xp: 2 + Math.floor(rng() * 5), seeds: rng() < 0.35 ? 1 : 0, terps: rng() < 0.12 ? 1 : 0 }, "GLITCH +");
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, `GLITCH +${score}`, "#FF4FFF", 18);
      } else if (r < 0.72) {
        activateExclusiveBoost(app, "vacMag", 4);
        app.combat.activeBuffs.rapidFire = Math.max(app.combat.activeBuffs.rapidFire || 0, 4);
        global.Systems?.addCombo?.(app, 3);
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "GLITCH BUFF", "#FF4FFF", 18);
      } else {
        global.Systems?.damagePlayer?.(app, 1);
        applyScorePenalty(30, "GLITCH -", "#FF3B3B");
      }
      app.chroma = Math.max(app.chroma || 0, 0.36);
      collectVisual("#FF4FFF", 1.2);
      return;
    }

    playArcadeSFX("collect2", 0.62);

    if (type === "neroTerpBooster") {
      const spawned = triggerNeroGiantBudDrops(app, drop, cfg);
      grantReward({ xp: Math.max(0, Math.floor(Number(cfg.xp || 2))) }, spawned > 0 ? "+NERO XP" : "");
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, `NERO x${spawned || 0}`, "#66FFD9", 18);
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 46, "GIANT BUD DROPS", "#B8FF58", 15);
      global.Systems?.triggerSplashEvent?.(app, "neroTerpBooster", {
        text: "NERO TERPBOOSTER",
        glow: "#66FFD9",
        color: "#ffffff",
        accentA: "#66FFD9",
        accentB: "#B8FF58",
        duration: 1500,
        size: 34,
        shake: 1.2,
        priority: 6
      });
      collectVisual("#66FFD9", 1.2);
      return;
    }

    if (value > 0) {
      global.Systems?.addScore?.(app, value, isScoreBudDrop(type));
      if (type === "dryBud") {
        global.Systems?.resetCombo?.(app);
        app.run.perfectChainBroken = true;
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, `+${value} DRY`, "#D6B76A", 15);
      } else {
        const comboBoost = Number(dropTypes?.comboSpark?.comboBoost || 3);
        global.Systems?.addCombo?.(app, type === "comboSpark" ? comboBoost : 1);
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, `+${value}`, color, 16);
      }
    }

    if (global.BCBSDCVFX) {
      const visualKind = type === "vacMag" ? "vortex" : (type === "reality" ? "reality" : (type === "weapons" ? "energy" : "basic"));
      global.BCBSDCVFX.emitCollectionBurst?.(app, drop.x, drop.y, visualKind, color, type === "goldenBud" || type === "crystalBud" || type === "primeBud" ? 1.35 : 0.92);
    }

    if (type === "comboSpark") {
      const comboTimerMin = Number(dropTypes?.comboSpark?.comboTimerMin || 5.0);
      app.run.comboTimer = Math.max(app.run.comboTimer || 0, comboTimerMin);
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 46, "COMBO SPARK", "#FFEE7A", 15);
    }

    if (["bud", "primeBud", "goldenBud", "crystalBud", "giantBud", "dryBud", "pestcontrol", "systemClean", "weapons", "drone", "seedCache", "terpShard"].includes(type)) {
      const reward = rollRewardFromConfig();
      const rewardParts = [];
      if (reward.xp > 0) rewardParts.push(`+${reward.xp}XP`);
      if (reward.seeds > 0) rewardParts.push(`+${reward.seeds}SEED`);
      if (reward.terps > 0) rewardParts.push(`+${reward.terps}TERP`);
      grantReward(reward, rewardParts.join(" "));
    }

    if (type === "shield") {
      playArcadeSFX("shieldup", 0.8);
      app.combat.shield = Math.min(3, (app.combat.shield || 0) + 1);
      app.combat.shieldCracks = 0;
      app.combat.shieldHitFx = [];
      global.BCBSDCVFX?.emitShieldBubbleAura?.(app, app.net?.x || 0, (app.net?.y || 0) - 12, Math.max(1.15, Number(app.combat.shieldPower || 1)));
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "SHIELD CELL", "#7aa0ff", 18);
    }

    if (type === "medikit") {
      playArcadeSFX("medkit", 0.8);
      app.run.lives = Math.min(app.run.maxLives, app.run.lives + 1);

      if (app.run.lives > 1) {
        app.run.lowLifeWarningShown = false;
      }

      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "+LIFE", "#FF3B3B", 18);

      if (global.BudFX) {
        global.BudFX.startCinematic(app.fx, null, "MEDKIT", {
          durationMs: 520,
          slowMs: 80,
          focusMs: 220,
          minScale: 0.50,
          zoomIn: 1.18,
          zoomOut: 0.94,
          shakeCap: 4,
          priority: 3
        });
      }

      app.flashWhite = 0.75;
      app.chroma = Math.max(app.chroma || 0, 0.28);
      app.shake = Math.max(app.shake || 0, 5);

      app.medkitBurst = {
        x: app.net.x,
        y: app.net.y - 24,
        until: performance.now() + 480,
        duration: 480
      };
    }

    if (type === "uvLaser") {
      const audioCfg = global.CONFIG || global.BCBSDC_CONFIG || {};
      playRandomArcadeSFX(app, audioCfg.AUDIO_UV_LASER_SFX_POOL || ["assets/audio/sfx_time-stop_01.mp3", "assets/audio/sfx_time-stop_02.mp3"], 0.82);
      activateExclusiveBoost(app, "uvLaser", 8);
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "UV LASER", "#B026FF", 18);
      app.fx = app.fx || {};
      if (typeof global.triggerUvLaserTimeSlow === "function") {
        global.triggerUvLaserTimeSlow(app, 10000, 0.30);
      } else if (typeof global.BudTriggerUvLaserTimeSlow === "function") {
        global.BudTriggerUvLaserTimeSlow(app, 10000, 0.30);
      } else {
        const now = performance.now();
        app.fx.timeSlow = {
          active: true,
          startedAt: now,
          until: now + 10000,
          durationMs: 10000,
          scale: 0.30,
          currentScale: Number.isFinite(app.timeScale) ? app.timeScale : 1,
          intensity: 0,
          fadeInMs: 260,
          fadeOutMs: 1450
        };
        app.fx.timeSlowIntensity = 0;
      }
      app.fx.chroma = Math.max(app.fx.chroma || 0, 0.12);
      app.fx.screenShake = Math.max(app.fx.screenShake || 0, 0.22);
      app.laserFlash = 0.22;
      app.uvBloom = Math.max(app.uvBloom || 0, 0.72);
      app.chroma = Math.max(app.chroma || 0, 0.18);
      app.shake = Math.max(app.shake || 0, 2.5);
      app.uvLaserPulse = 1;
      app.uvLaserBeamUntil = performance.now() + 900;
      global.Systems?.triggerSplashEvent?.(app, "tech", {
        text: "UV OVERDRIVE",
        fontFamily: "Urban",
        glow: "#9c8bff",
        color: "#ffffff",
        duration: 1900,
        size: 40,
        shake: 8,
        priority: 7
      });
    }

    if (type === "pestcontrol") {
      playArcadeSFX("pest", 0.75);
      activateExclusiveBoost(app, "pestcontrol", 8);
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "PEST CTRL", "#00E5FF", 18);
      app.fx = app.fx || {};
      app.fx.pestVignette = Math.max(app.fx.pestVignette || 0, 1.25);
      global.Systems?.spawnFlash?.(app, "rgba(60,255,120,0.20)", 0.22, 0.26, "screen");
      burstPestControlledEnemies(app);
    }

    if (type === "systemClean") {
      playArcadeSFX("pest", 0.72);
      let cleaned = 0;
      for (const activeDrop of app.combat.drops || []) {
        if (activeDrop && activeDrop !== drop && !activeDrop.collected && cleanableTypes.has(activeDrop.type)) {
          activeDrop.collected = true;
          cleaned += 1;
        }
      }
      app.fx = app.fx || {};
      app.fx.pestVignette = 0;
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, `CLEAN ${cleaned}`, "#9CFFEF", 18);
      if (cleaned > 0) showDropEventSplash("dropClean", cleaned >= 3 ? "PESTS WURDEN GECANCELT!" : "SCHMUTZ GELÖSCHT!", "#9CFFEF");
      // Black Buds sind absichtlich nicht cleanable: Hardmode-/Boss-Fallen bleiben aktiv.
      global.Systems?.spawnFlash?.(app, "rgba(156,255,239,0.18)", 0.22, 0.20, "screen");
      app.combat.activeBuffs.systemClean = Math.max(app.combat.activeBuffs.systemClean || 0, 6);
    }

    if (type === "vacMag") {
      playArcadeSFX("vac", 0.75);
      activateExclusiveBoost(app, "vacMag", 7);
      global.BCBSDCVFX?.emitVacMagWarp?.(app, drop.x, drop.y, 1.25);
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "VAC-MAG", "#00E5FF", 18);
    }

    if (type === "weapons") {
      const previousLevel = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
      const currentLevel = previousLevel;
      const hasWeaponTimer = app.combat.weaponTimerActive === true;
      const hasDowngradeTimer = app.combat.downgradeTimerActive === true;
      const allowUpgrade = currentLevel === 0 || hasWeaponTimer;
      const isRescue = hasDowngradeTimer;
      const shouldConsumeCampaignSlot = allowUpgrade || isRescue;
      const campaignChoice = shouldConsumeCampaignSlot ? consumeCampaignWeaponChoice(app, isRescue ? "rescue" : "upgrade") : null;
      global.Systems?.refreshWeaponDecay?.(app, { allowUpgrade, source: "drop" });
      const nextLevel = Math.max(0, Math.min(15, Math.floor(Number(app.combat.weaponLevel || 0))));
      const didLevelUp = nextLevel > previousLevel;
      const shouldPlayTransformCinematic = previousLevel === 0 && nextLevel >= 1;
      const shouldPlayBensCinematic = didLevelUp && !isRescue && previousLevel < 14 && nextLevel >= 14;
      const shouldPlayRealityEraserCinematic = didLevelUp && !isRescue && previousLevel < 15 && nextLevel >= 15;
      let cinematicStarted = false;
      if (shouldPlayTransformCinematic) {
        cinematicStarted = playFirstWeaponTransformCinematic(app) === true;
      } else if (shouldPlayBensCinematic) {
        cinematicStarted = playFirstWeaponTransformCinematic(app, {
          onceKey: "firstBensUpgradeCinematicPlayed",
          videoSrc: "assets/vid/vid_weapon-bens.mp4",
          audioSrc: "assets/audio/sfx_weapon-bens.mp3",
          bubbleSize: "min(68vw, 760px)",
          splashText: "BeNS UPGRADE!"
        }) === true;
      } else if (shouldPlayRealityEraserCinematic) {
        cinematicStarted = playFirstWeaponTransformCinematic(app, {
          onceKey: "firstRealityEraserUpgradeCinematicPlayed",
          videoSrc: "assets/vid/vid_reality-eraser.mp4",
          audioSrc: "assets/audio/sfx_reality-eraser.mp3",
          bubbleSize: "min(68vw, 760px)",
          splashText: "REALITY ERASER!"
        }) === true;
      }
      if (!cinematicStarted) {
        playArcadeSFX("transform", 0.75);
      }
      const isSpecialCinematicPath = shouldPlayTransformCinematic || shouldPlayBensCinematic || shouldPlayRealityEraserCinematic;
      if (!isSpecialCinematicPath || !cinematicStarted) {
        showWeaponUpgradeScreenSplash(nextLevel || 1);
      }
      app.combat.weaponTransform = 1;
      app.combat.activeBuffs.weaponBoost = Math.max(app.combat.activeBuffs.weaponBoost || 0, 12);
      global.BudBadges?.evaluate?.(app, "weapon_unlock");
      const weaponCfg = global.CombatSystem?.WEAPON_LEVELS?.[app.combat.weaponLevel] || null;
      const weaponLabel = weaponCfg?.name || `WEAPON ${app.combat.weaponLevel}`;
      const choiceLabel = campaignChoice?.label ? ` ${campaignChoice.label}` : "";
      const splashLabel = isRescue ? "WEAPON SAVED" : (allowUpgrade ? `WEAPON UP ${app.combat.weaponLevel}` : "WEAPON READY");
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, splashLabel, "#FFD700", 18);
      if (allowUpgrade || isRescue) {
        global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 46, `${weaponLabel}${choiceLabel}`, "#FFD700", 16);
      }
      global.Systems?.triggerSplashEvent?.(app, "tech", {
        text: splashLabel,
        glow: "#86a7ff",
        color: "#ffffff",
        duration: 1500,
        size: 34
      });
      if (Number(app.combat.weaponLevel || 0) >= 10) {
        global.Systems?.triggerSplashEvent?.(app, "highImpact", {
          text: "HIGH IMPACT LOADOUT",
          glow: "#ff5fd9",
          color: "#ffffff",
          duration: 1900,
          size: 42,
          shake: 9,
          priority: 7
        });
      }
    }

    if (type === "drone") {
      let addedDrone = null;
      const campaignDroneKind = peekCampaignDroneChoice(app);
      if (global.DroneSystem && campaignDroneKind !== null) {
        addedDrone = global.DroneSystem.addDrone(app, campaignDroneKind || "auto");
        if (addedDrone && app.run?.spawnProfile?.droneSelection) {
          commitCampaignDroneChoice(app, addedDrone.kind || campaignDroneKind || "auto");
        }
      }
      global.BudBadges?.evaluate?.(app, "drone_unlock");

      const droneLabels = {
        atk: "ATK DRONE",
        def: "DEF DRONE",
        magnet: "MAGNET DRONE",
        antiPest: "ANTI-PEST DRONE"
      };
      const droneLabel = addedDrone?.kind ? (droneLabels[addedDrone.kind] || `DRONE ${String(addedDrone.kind).toUpperCase()}`) : "DRONE";
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, droneLabel, "#39FF14", 18);
      global.Systems?.triggerSplashEvent?.(app, "drones", {
        text: droneLabel,
        glow: "#43e2ff",
        color: "#ffffff",
        duration: 1600,
        size: 36
      });
    }

    if (type === "seedCache") {
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "SEED CACHE", "#A8FF60", 18);
    }

    if (type === "terpShard") {
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 24, "TERP SHARD", "#D4A8FF", 18);
    }

    if (type === "giantBud") {
      global.Systems?.spawnFloatText?.(app, drop.x, drop.y - 42, "GIANT BUD", "#B8FF58", 16);
    }

    collectVisual(color, type === "giantBud" ? 1.05 : 0.85);
  }

  function applyVacMagFlowField(app, drop, dt, range) {
    const net = app?.net || {};
    const podX = Number.isFinite(net.x) ? net.x : Number(drop.x || 0);
    const podY = Number.isFinite(net.y) ? net.y : Number(drop.y || 0);
    const dx = podX - Number(drop.x || 0);
    const dy = podY - Number(drop.y || 0);
    const dist = Math.hypot(dx, dy);
    if (!(dist > 0.001) || dist >= range) return false;

    const cfg = global.CONFIG?.gameplay || {};
    const inner = Math.max(12, Number(cfg.vacMagFlowInnerRadius || 26));
    const softDist = Math.max(inner, dist);
    const reach = Math.max(0, Math.min(1, 1 - dist / Math.max(1, range)));
    const envelope = reach * reach * (3 - 2 * reach);
    const invRadius = Math.min(
      Math.max(1.6, Number(cfg.vacMagFlowMaxMultiplier || 7.2)),
      range / softDist
    );

    // Flow-field VAC-MAG: inward vortex field with v proportional to 1/r.
    // radial unit points to the pod; tangential unit supplies the whirlpool curl.
    const nx = dx / dist;
    const ny = dy / dist;
    const tx = -ny;
    const ty = nx;
    const radialBase = Math.max(80, Number(cfg.vacMagFlowRadialBase || 218));
    const tangentBase = Math.max(90, Number(cfg.vacMagFlowTangentialBase || 318));
    const isMobile = !!app?.device?.isMobile;
    const mobileForceMul = isMobile ? Math.max(0.25, Math.min(1, Number(cfg.vacMagMobileFlowForceMul || 0.46))) : 1;
    const mobileStepMul = isMobile ? Math.max(0.25, Math.min(1, Number(cfg.vacMagMobileFlowMaxStepMul || 0.52))) : 1;
    const activation = 0.18 + envelope * 0.82;
    const radialSpeed = radialBase * invRadius * activation * mobileForceMul;
    const tangentialSpeed = tangentBase * invRadius * (0.26 + envelope * 0.74) * mobileForceMul;

    let vx = nx * radialSpeed + tx * tangentialSpeed;
    let vy = ny * radialSpeed + ty * tangentialSpeed;
    const rawStep = Math.hypot(vx * dt, vy * dt);
    const maxStep = Math.max(5, Math.min(range * 0.17, dist * 0.72) * mobileStepMul);
    if (rawStep > maxStep) {
      const scale = maxStep / Math.max(0.0001, rawStep);
      vx *= scale;
      vy *= scale;
    }

    drop.x += vx * dt;
    drop.y += vy * dt;
    drop.rot += (tangentialSpeed / Math.max(1, softDist)) * dt * 0.72;
    drop.vx = (Number(drop.vx || 0) * 0.70) + (tx * tangentialSpeed * 0.026);
    drop.vy = Math.min(Number(drop.vy || 0), Number(drop.terminalVy || 640) * (0.72 - envelope * 0.24));
    drop.vacMagFlow = {
      r: dist,
      invRadius,
      strength: envelope,
      vx,
      vy
    };
    return true;
  }

  function updateDrops(app, dt, playRect) {
    if (!app.run?.active || app.run.paused || app.run.gameOver) return;
    if (!playRect) return;

    const drops = app.combat.drops || [];
    let writeIndex = 0;
    const vacMagTime = app.combat.activeBuffs?.vacMag || 0;
    const collisionContext = createDropCollisionContext(app);

    for (let i = 0; i < drops.length; i += 1) {
      const drop = drops[i];

      if (drop.collected) continue;
      if (drop.fanGustBlownAway) continue;

      drop.vy = Math.min(
        drop.terminalVy || 640,
        drop.vy + (drop.gravity || 420) * dt
      );

      if (!Number.isFinite(drop.vx)) drop.vx = 0;
      drop.x += drop.vx * dt;
      drop.vx *= Math.max(0, 1 - dt * 1.15);
      global.BCBSDCArcadeEvents?.applyDropMotion?.(app, drop, dt, playRect);
      drop.windShear = Math.max(0, Number(drop.windShear || 0) - dt * 1.8);
      drop.rotSpeed += Number(drop.windSpin || 0) * dt;
      drop.windSpin = Number(drop.windSpin || 0) * Math.max(0, 1 - dt * 2.2);
      drop.x = Utils.clamp(
        drop.x,
        playRect.x - Math.max(34, Number(drop.size || 48) * 0.55),
        playRect.x + playRect.w + Math.max(34, Number(drop.size || 48) * 0.55)
      );

      drop.y += drop.vy * dt;
      drop.rot += drop.rotSpeed * dt;

      if (vacMagTime > 0) {
        const rangeCfg = app.device?.isMobile
          ? Number(global.CONFIG?.gameplay?.vacMagMobileRadius || 152)
          : Number(global.CONFIG?.gameplay?.vacMagRadius || 280);
        const minRange = app.device?.isMobile ? 104 : 150;
        const range = Math.max(minRange, rangeCfg);
        applyVacMagFlowField(app, drop, dt, range);
      }

      if (isDropCaughtByNet(app, drop, collisionContext)) {
        collectDrop(app, drop);
        continue;
      }

      if (drop.y - drop.size > playRect.y + playRect.h + 80) {
        if (!drop._vanishSplashShown) {
          drop._vanishSplashShown = true;
          const valuable = VALUABLE_VANISH_DROP_TYPES.has(drop.type || "");
          global.Systems?.triggerSplashEvent?.(app, "dropVanish", {
            text: valuable ? "ZU LANGSAM, GROWER!" : undefined,
            x: Math.max(0.18, Math.min(0.82, (Number(drop.x || 0) - playRect.x) / Math.max(1, playRect.w))),
            y: 0.34,
            size: valuable ? 32 : 28,
            duration: valuable ? 1180 : 940,
            glow: valuable ? "#FFD06A" : "#FF4FD8",
            color: "#ffffff",
            accentA: valuable ? "#FFD06A" : "#FF4FD8",
            accentB: "#00E5FF",
            shake: valuable ? 1.1 : 0.7,
            chance: valuable ? 0.35 : 0.18
          });
          global.Systems?.spawnParticles?.(app, drop.x, playRect.y + playRect.h + 8, "#FF4FD8", valuable ? 8 : 5, 0.55);
        }
        continue;
      }

      drops[writeIndex++] = drop;
    }

    drops.length = writeIndex;
    app.combat.drops = drops;
  }

  global.DropSystem = Object.freeze({
    isDropCaughtByNet,
    createDropCollisionContext,
    collectDrop,
    updateDrops
  });
})(window);
