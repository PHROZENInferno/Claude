// input/input.js
// Phase-4 Input-Core: geteilter Zustand und gemeinsame Hilfsfunktionen.
(function (global) {
  "use strict";

  const core = {
    app: null,
    renderer: null,
    profileNameDomInput: null,
    lastHoverSfxId: "",
    HOVER_SFX_IDS: [
      "start",
      "game:start",
      "pause:resume",
      "pause:quitRun",
      "gameover:restart",
      "gameover:share",
      "gameover:menu",
      "settings:control"
    ],
    define(name, fn) {
      this[name] = fn;
      return fn;
    }
  };

  global.BCBSDCInputCore = core;

  core.define("normalizeProfileNameInput", function normalizeProfileNameInput(raw) {
      return String(raw || "")
        .replace(/[\r\n\t]/g, " ")
        .replace(/\s+/g, " ")
        .trimStart()
        .slice(0, Number(window.PlayerProfile?.MAX_NAME_LEN || 12));
    
  });

  core.define("ensureProfileNameDomInput", function ensureProfileNameDomInput() {
      if (core.profileNameDomInput && document.body && document.body.contains(core.profileNameDomInput)) return core.profileNameDomInput;
      const input = document.createElement("input");
      input.type = "text";
      input.className = "bc-dom-input bc-profile-name-dom-input";
      input.autocapitalize = "words";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = Number(window.PlayerProfile?.MAX_NAME_LEN || 12);
      input.enterKeyHint = "done";
      input.inputMode = "text";
      const growerLabel = window.BCBSDCLanguage?.t?.("Grower Name", "Grower Name") || "Grower Name";
      input.setAttribute("aria-label", growerLabel);
      input.placeholder = growerLabel;
      input.style.display = "none";
      input.style.position = "fixed";
      input.style.zIndex = "75";
      input.style.pointerEvents = "auto";
      input.style.touchAction = "manipulation";
      input.disabled = true;

      input.addEventListener("pointerdown", (event) => {
        core.setProfileCreateInputFocus(true);
        event.stopPropagation();
      }, { passive: true });

      input.addEventListener("focus", () => {
        if (core.app?.scene === Scenes.PROFILE_CREATE) core.app.profileInputActive = true;
        input.dataset.active = "1";
      });

      input.addEventListener("blur", () => {
        if (core.app?.scene === Scenes.PROFILE_CREATE) core.app.profileInputActive = false;
        input.dataset.active = "0";
      });

      input.addEventListener("input", () => {
        if (!core.app) return;
        core.app.profileInputName = core.normalizeProfileNameInput(input.value);
        core.app.profileCreateError = "";
        if (input.value !== core.app.profileInputName) input.value = core.app.profileInputName;
      });

      input.addEventListener("keydown", (event) => {
        if (core.app?.scene !== Scenes.PROFILE_CREATE) return;

        if (event.code === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          core.app.profileInputName = core.normalizeProfileNameInput(input.value || core.app.profileInputName || "Grower");
          const created = PlayerProfile.createProfile(core.app.profileInputName || "Grower");
          if (created.ok) {
            core.app.profileCreateError = "";
            core.app.selectedProfile = created.profile;
            core.setProfileCreateInputFocus(false);
            core.app.scene = Scenes.PROFILE_CONFIRM;
            core.relayoutUI();
          } else {
            core.app.profileCreateError = created.error === "duplicate_name" ? "Name bereits vergeben!" : (created.error || "Profil konnte nicht erstellt werden.");
            core.relayoutUI();
          }
          return;
        }

        if (event.code === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          core.setProfileCreateInputFocus(false);
          return;
        }

        // Normal typing/backspace/delete should be handled by the browser input
        // element so mobile virtual keyboards reliably update the value.
        event.stopPropagation();
      });

      document.body.appendChild(input);
      core.profileNameDomInput = input;
      return input;
    
  });

  core.define("hideProfileCreateDomInput", function hideProfileCreateDomInput() {
      const input = core.profileNameDomInput;
      if (!input) return;
      input.style.display = "none";
      input.disabled = true;
      input.dataset.active = "0";
    
  });

  core.define("syncProfileCreateDomInput", function syncProfileCreateDomInput(app = core.app, renderer = core.renderer) {
      if (!document.body || !app || !renderer?.canvas) return;
      const input = core.ensureProfileNameDomInput();
      const rect = app.scene === Scenes.PROFILE_CREATE ? app.ui?.profileCreateInput : null;

      if (!rect || !(rect.w > 0) || !(rect.h > 0)) {
        core.hideProfileCreateDomInput();
        return;
      }

      const canvasRect = renderer.canvas.getBoundingClientRect();
      const layoutW = Math.max(1, Number(renderer.layoutWidth || canvasRect.width || renderer.canvas.clientWidth || global.innerWidth || 1));
      const layoutH = Math.max(1, Number(renderer.layoutHeight || canvasRect.height || renderer.canvas.clientHeight || global.innerHeight || 1));
      const sx = canvasRect.width > 0 ? canvasRect.width / layoutW : 1;
      const sy = canvasRect.height > 0 ? canvasRect.height / layoutH : 1;
      const desiredValue = String(app.profileInputName || "");

      input.disabled = false;
      input.style.display = "block";
      input.style.left = `${Math.round(canvasRect.left + rect.x * sx)}px`;
      input.style.top = `${Math.round(canvasRect.top + rect.y * sy)}px`;
      input.style.width = `${Math.max(1, Math.round(rect.w * sx))}px`;
      input.style.height = `${Math.max(1, Math.round(rect.h * sy))}px`;
      const cssH = Math.max(1, Math.round(rect.h * sy));
      const fontPx = Math.max(17, Math.min(cssH - 8, Math.round((rect.h < 48 ? 18 : 21) * sy)));
      input.style.fontSize = `${fontPx}px`;
      input.style.lineHeight = `${cssH}px`;
      input.style.paddingTop = "0px";
      input.style.paddingBottom = "0px";
      input.style.paddingLeft = `${Math.max(10, Math.round(18 * sx))}px`;
      input.style.paddingRight = `${Math.max(10, Math.round(18 * sx))}px`;
      input.style.textAlign = "left";
      input.dataset.active = app.profileInputActive ? "1" : "0";
      if (document.activeElement !== input && input.value !== desiredValue) input.value = desiredValue;
    
  });

  core.define("setProfileCreateInputFocus", function setProfileCreateInputFocus(active) {
      core.app.profileInputActive = Boolean(active);
      const input = core.ensureProfileNameDomInput();
      if (!input) return;

      core.syncProfileCreateDomInput?.(core.app, core.renderer);

      if (active) {
        input.disabled = false;
        input.value = String(core.app.profileInputName || "");
        try {
          input.focus({ preventScroll: true });
        } catch (_) {
          input.focus();
        }
        try {
          input.setSelectionRange(input.value.length, input.value.length);
        } catch (_) {}
      } else if (document.activeElement === input) {
        input.blur();
      }

      if (!active && core.app?.scene !== Scenes.PROFILE_CREATE) {
        core.hideProfileCreateDomInput?.();
      } else {
        core.syncProfileCreateDomInput?.(core.app, core.renderer);
      }
    
  });

  core.define("isChapterButtonDisabled", function isChapterButtonDisabled(button) {
    if (window.CONFIG?.CAMPAIGN_UI?.disableChapterButton !== true) return false;

    const id = String(button?.id || button?.target || button?.type || "");
    return (
      id.includes("chapter") ||
      String(button?.kind || "").includes("chapter") ||
      String(button?.screen || "").includes("chapter")
    );

  });

  core.define("isHoverSoundTarget", function isHoverSoundTarget(id) {
      if (!id) return false;

      if (core.HOVER_SFX_IDS.includes(id)) return true;

      if (id.startsWith("title:")) return true;
      if (id.startsWith("sub:")) return true;
      if (id.startsWith("info:")) return true;

      if (id.startsWith("profile:")) return true;
      if (UI?.backButton?.id && id === UI.backButton.id) return true;

      return false;
    
  });

  core.define("playUiHoverSfx", function playUiHoverSfx() {
      const audio = window.BCBSDCAudio;

      if (!audio) return;

      try {
        if (typeof audio.playUiHover === "function") {
          const result = audio.playUiHover();

          if (result && typeof result.catch === "function") {
            result.catch((err) => {
              window.BCBSDCConsole.warn("[INPUT] UI-Hover-SFX fehlgeschlagen:", err);
            });
          }

          return;
        }

        if (typeof audio.playSFX === "function") {
          const key = audio.uiSfx?.hover || window.CONFIG?.AUDIO_UI_SFX?.hover || "click1";
          const result = audio.playSFX(key, {
            volume: 0.75,
            playbackRate: 1
          });

          if (result && typeof result.catch === "function") {
            result.catch((err) => {
              window.BCBSDCConsole.warn("[INPUT] UI-Hover-SFX fallback fehlgeschlagen:", err);
            });
          }
        }
      } catch (err) {
        window.BCBSDCConsole.warn("[INPUT] UI-Hover-SFX exception ignoriert:", err);
      }
    
  });

  core.define("playUiClickSfx", function playUiClickSfx() {
      const audio = window.BCBSDCAudio;

      if (!audio) return;

      try {
        if (typeof audio.playUiClick === "function") {
          const result = audio.playUiClick();

          if (result && typeof result.catch === "function") {
            result.catch((err) => {
              window.BCBSDCConsole.warn("[INPUT] UI-Click-SFX fehlgeschlagen:", err);
            });
          }

          return;
        }

        if (typeof audio.playSFX === "function") {
          const key = audio.uiSfx?.click || window.CONFIG?.AUDIO_UI_SFX?.click || "collect2";
          const result = audio.playSFX(key, {
            volume: 0.9,
            playbackRate: 1
          });

          if (result && typeof result.catch === "function") {
            result.catch((err) => {
              window.BCBSDCConsole.warn("[INPUT] UI-Click-SFX fallback fehlgeschlagen:", err);
            });
          }
        }
      } catch (err) {
        window.BCBSDCConsole.warn("[INPUT] UI-Click-SFX exception ignoriert:", err);
      }
    
  });

  core.define("commitHoverId", function commitHoverId(nextHoverId) {
      const id = String(nextHoverId || "");

      if (!core.app.pointer) {
        core.app.pointer = {};
      }

      const prevId = String(core.app.pointer.hoverId || "");

      core.app.pointer.hoverId = id;

      if (id && id !== prevId && id !== core.lastHoverSfxId && core.isHoverSoundTarget(id)) {
        core.playUiHoverSfx();
        core.lastHoverSfxId = id;
      }

      /**
       * Wenn kein Hover-Ziel aktiv ist, wird lastHoverSfxId zurückgesetzt.
       * Dadurch kann derselbe Button erneut Sound auslösen,
       * wenn der Pointer den Button verlässt und später wieder betritt.
       */
      if (!id) {
        core.lastHoverSfxId = "";
      }
    
  });

  core.define("isDebugEditClickLocked", function isDebugEditClickLocked() {
      const ed = core.app?.state?.debugUiEditor || core.app?.debug?.uiEditor || core.app?.debug || null;
      return !!(core.app?.state?.debugMode && ed?.editMode);
    
  });

  core.define("clearPointerClickState", function clearPointerClickState() {
      if (core.app?.pointer) core.app.pointer.downId = "";
      if (core.app?.touch) core.app.touch.active = false;
    
  });

  core.define("playClickForConfirmedUiAction", function playClickForConfirmedUiAction(clickedId = "") {
      if (!clickedId) return;

      /**
       * Click-Sound nur für echte UI-Buttons.
       * Profil-Zeilen / Profil-Buttons werden separat direkt beim Hit abgespielt,
       * weil sie nicht zwingend über pointer.downId / hoverId laufen.
       */
      if (
        clickedId === "start" ||
        clickedId === "game:start" ||
        clickedId === "pause:resume" ||
        clickedId === "pause:settings" ||
        clickedId === "pause:quitRun" ||
        clickedId === "gameover:restart" ||
        clickedId === "gameover:menu" ||
        clickedId.startsWith("title:") ||
        clickedId.startsWith("sub:") ||
        clickedId.startsWith("info:") ||
        clickedId === UI?.backButton?.id
      ) {
        core.playUiClickSfx();
      }
    
  });

  core.define("relayoutUI", function relayoutUI() {
      if (core.renderer?.updateUILayout) {
        core.renderer.updateUILayout(core.app);
        core.syncAccountDomInputs?.(core.app, core.renderer);
        core.syncSocialSearchDomInput?.(core.app, core.renderer);
        core.syncProfileCreateDomInput?.(core.app, core.renderer);
        return;
      }

      const rect = core.renderer?.canvas?.getBoundingClientRect?.();
      UI.updateLayout(rect?.width || window.innerWidth || core.renderer.canvas.width, rect?.height || window.innerHeight || core.renderer.canvas.height, core.app);
      core.syncAccountDomInputs?.(core.app, core.renderer);
      core.syncSocialSearchDomInput?.(core.app, core.renderer);
      core.syncProfileCreateDomInput?.(core.app, core.renderer);
    
  });

  core.define("requestFullscreenFromGesture", async function requestFullscreenFromGesture(event = null, reason = "fullscreen-request") {
      const trustedGesture = event && event.isTrusted !== false && /^(pointerdown|pointerup|touchstart|touchend|mousedown|mouseup|click|keydown)$/i.test(String(event.type || ""));
      if (window.BCBSDCMobileFullscreen?.requestFromGesture) {
        return window.BCBSDCMobileFullscreen.requestFromGesture(core.app, core.renderer, { event, reason, shellOnly: !trustedGesture });
      }

      const doc = document;
      const root = document.documentElement || core.renderer?.canvas;
      if (!root || doc.fullscreenElement) return true;
      if (!trustedGesture) {
        document.body?.classList?.add?.("bc-pwa-fullscreen-mode");
        if (core.app) core.app.fullscreenMode = "pwa-fallback";
        core.renderer?.resize?.(core.app);
        return true;
      }

      try {
        if (typeof root.requestFullscreen === "function") {
          await root.requestFullscreen({ navigationUI: "hide" });
          core.renderer?.resize?.(core.app);
          return true;
        }
      } catch (err) {
        window.BCBSDCConsole.warn("[INPUT] Fullscreen konnte nicht aktiviert werden; Fallback aktiv:", err);
      }

      document.body?.classList?.add?.("bc-pwa-fullscreen-mode");
      try { window.scrollTo(0, 0); } catch (_) {}
      if (core.app) core.app.fullscreenMode = "pwa-fallback";
      core.renderer?.resize?.(core.app);
      return true;
    
  });


  core.define("captureMobileGameplayOrientation", function captureMobileGameplayOrientation() {
      if (!core.app?.device?.isMobile || window.CONFIG?.MOBILE?.fullscreen?.lockOrientationDuringGameplay === false) return;
      const vv = window.visualViewport || null;
      const rawW = Math.max(1, Math.round(vv?.width || window.innerWidth || core.renderer?.layoutWidth || 1));
      const rawH = Math.max(1, Math.round(vv?.height || window.innerHeight || core.renderer?.layoutHeight || 1));
      const portraitOnly = window.CONFIG?.MOBILE?.display?.portraitOnly !== false;
      window.BCBSDCMobileFullscreen?.lockOrientation?.(core.app);
      const w = portraitOnly && rawW > rawH ? Math.max(1, Math.round(rawH * 9 / 16)) : rawW;
      const h = portraitOnly && rawW > rawH ? rawH : rawH;
      core.app.mobileGameplayOrientationLock = {
        active: true,
        orientation: portraitOnly ? "portrait" : (h >= w ? "portrait" : "landscape"),
        width: w,
        height: h,
        capturedAt: Date.now()
      };
  });

  core.define("releaseMobileGameplayOrientation", function releaseMobileGameplayOrientation(app = core.app) {
      if (app) app.mobileGameplayOrientationLock = null;
      try { core.renderer?.resize?.(app); } catch (_) {}
  });

  core.define("playIntroVideoSkippable", async function playIntroVideoSkippable() {
      if (typeof document === "undefined" || typeof window === "undefined") return "no-dom";
      if (core.app?.introVideoPlayed) return "already-played";
      if (core.app) {
        core.app.introVideoPlaying = true;
        core.app.menuMusicDeferredUntilIntroDone = true;
        core.app.menuMusicStarted = false;
      }
      try { window.BCBSDCAudio?.stopIntroBGM?.(); } catch (_) {}
      try { window.BCBSDCAudio?.stopFallbackDrone?.(); } catch (_) {}

      const result = await new Promise((resolve) => {
        const guard = window.BCBSDCVideoGuard || null;
        const overlay = document.createElement("div");
        overlay.style.position = "fixed";
        overlay.style.inset = "0";
        overlay.style.zIndex = "99999";
        overlay.style.background = "#000";
        overlay.style.display = "flex";
        overlay.style.alignItems = "center";
        overlay.style.justifyContent = "center";
        overlay.style.cursor = "pointer";
        overlay.style.touchAction = "manipulation";
        overlay.dataset.bcIntroVideo = "1";

        const video = document.createElement("video");
        const introPool = ["assets/vid/vid_intro_01.mp4", "assets/vid/vid_intro_02.mp4"];
        const introSrc = introPool[Math.floor(Math.random() * introPool.length)] || introPool[0];
        if (guard?.configure) {
          guard.configure(video, { src: introSrc, muted: false, autoplay: true, preload: "auto" });
        } else {
          video.setAttribute("playsinline", "true");
          video.setAttribute("webkit-playsinline", "true");
          video.preload = "auto";
          video.autoplay = true;
          video.muted = false;
          video.controls = false;
          video.src = introSrc;
        }
        video.style.width = "100vw";
        video.style.height = "100vh";
        video.style.objectFit = "contain";
        video.style.background = "#000";
        video.style.willChange = "opacity";

        overlay.appendChild(video);
        document.body.appendChild(overlay);

        let done = false;
        let stopGuard = null;
        let skipArmed = false;
        window.setTimeout(() => { skipArmed = true; }, 460);
        const finish = (reason = "done") => {
          if (done) return;
          done = true;
          if (core.app) core.app.introVideoLastFinishReason = reason;
          cleanup();
          resolve(reason);
        };

        const onSkip = (event) => {
          // 1.3.84: ignore the synthetic click that belongs to the original
          // Start-Game pointerup. Without this arm-delay the freshly inserted
          // overlay receives that click and immediately skips the intro video.
          if (!skipArmed) {
            event?.preventDefault?.();
            return;
          }
          finish("skip");
        };
        const onKey = () => finish("key");
        const onEnded = () => finish("ended");
        const onError = () => finish("error");

        function cleanup() {
          if (core.app) {
            core.app.introVideoPlaying = false;
          }
          overlay.removeEventListener("pointerdown", onSkip);
          overlay.removeEventListener("click", onSkip);
          window.removeEventListener("keydown", onKey, true);
          video.removeEventListener("ended", onEnded);
          video.removeEventListener("error", onError);
          if (stopGuard) {
            const stop = stopGuard;
            stopGuard = null;
            stop();
          }
          if (guard?.cleanupVideo) guard.cleanupVideo(video);
          else {
            try {
              video.pause();
              video.removeAttribute("src");
              video.load();
            } catch (_) {}
          }
          overlay.remove();
          try { window.BCBSDCAudio?.stopIntroBGM?.(); } catch (_) {}
        }

        overlay.addEventListener("pointerdown", onSkip, { passive: true });
        overlay.addEventListener("click", onSkip, { passive: true });
        window.addEventListener("keydown", onKey, true);
        video.addEventListener("ended", onEnded, { once: true });
        video.addEventListener("error", onError, { once: true });

        if (guard?.watch) {
          stopGuard = guard.watch(video, {
            label: "intro",
            maxMs: 24000,
            stallMs: 2400,
            durationPadMs: 900,
            onFinish: finish
          });
        } else {
          window.setTimeout(() => finish("timeout"), 32000);
        }

        if (guard?.play) {
          guard.play(video, { mutedRetry: true }).then((ok) => {
            if (!ok) finish("play-blocked");
          });
        } else {
          Promise.resolve(video.play()).catch(() => {
            video.muted = true;
            Promise.resolve(video.play()).catch(() => finish("play-blocked"));
          });
        }
      });

      if (core.app) {
        core.app.introVideoPlayed = true;
        core.app.introVideoPlaying = false;
        core.app.menuMusicDeferredUntilIntroDone = false;
      }
      return result || core.app?.introVideoLastFinishReason || "done";
    
  });

  core.define("playLevelParallaxIntroIfNeeded", async function playLevelParallaxIntroIfNeeded() {
      if (!core.app || core.app.scene !== Scenes.GAME) return;
      if (!core.app.run || core.app.run.active) return;
      const mode = String(core.app.gameMode || "arcade");
      const isArcade = mode === "arcade" || window.BCBSDCArcadeModes?.isArcadeFamilyApp?.(core.app) === true;
      const isCampaignChapterOneLevelOne =
        mode === "campaign" &&
        Number(core.app.campaignChapterIndex || 0) === 1 &&
        Number(core.app.campaignLevel || 0) === 1;
      if (!isArcade && !isCampaignChapterOneLevelOne) return;
      core.app.run.levelParallaxIntroPending = core.app.run.levelParallaxIntroPending === true;
      core.app.run.levelParallaxIntroPlayed = core.app.run.levelParallaxIntroPlayed === true;
      if (core.app.run.levelParallaxIntroPlayed || core.app.run.levelParallaxIntroPending) return;

      core.app.run.levelParallaxIntroPending = true;
      core.app.run.levelParallaxIntroPlayed = true;

      const overlay = document.createElement("div");
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.position = "fixed";
      overlay.style.inset = "0";
      overlay.style.background = "rgba(0,0,0,0.18)";
      overlay.style.zIndex = "62";
      overlay.style.display = "flex";
      overlay.style.alignItems = "center";
      overlay.style.justifyContent = "center";
      overlay.style.opacity = "0";
      overlay.style.transition = "opacity 260ms ease";
      overlay.style.cursor = "pointer";
      overlay.style.touchAction = "manipulation";

      const guard = window.BCBSDCVideoGuard || null;
      const video = document.createElement("video");
      if (guard?.configure) {
        guard.configure(video, { muted: false, autoplay: true, preload: "auto" });
      } else {
        video.setAttribute("playsinline", "true");
        video.setAttribute("webkit-playsinline", "true");
        video.preload = "auto";
        video.autoplay = true;
        video.muted = false;
        video.defaultMuted = false;
        const levelIntroVolume = Math.max(0, Math.min(1, Number(window.CONFIG?.AUDIO_LEVEL_INTRO_VIDEO_VOLUME ?? window.CONFIG?.AUDIO_CINEMATIC_VIDEO_VOLUME ?? 1)));
        window.BCBSDCAudio?.registerMediaElement?.(video, "sfx", levelIntroVolume)
          || window.BCBSDCAudio?.applyMediaElementVolume?.(video, "sfx", levelIntroVolume);
        if (!window.BCBSDCAudio?.applyMediaElementVolume) video.volume = levelIntroVolume;
        video.controls = false;
      }
      video.style.width = "100vw";
      video.style.height = "100vh";
      video.style.objectFit = "cover";
      video.style.opacity = "0";
      video.style.transition = "opacity 260ms ease, transform 420ms ease";
      video.style.transform = "scale(1.04)";
      video.style.willChange = "opacity, transform";

      overlay.appendChild(video);
      document.body.appendChild(overlay);

      const playClip = async (src, zoomOut = false) => new Promise((resolve) => {
        let done = false;
        let stopGuard = null;
        const finish = (reason = "done") => {
          if (done) return;
          done = true;
          core.app.run.levelParallaxIntroLastFinishReason = reason;
          overlay.removeEventListener("pointerdown", onSkip, true);
          overlay.removeEventListener("click", onSkip, true);
          window.removeEventListener("keydown", onSkipKey, true);
          video.removeEventListener("ended", finish);
          video.removeEventListener("error", finish);
          if (stopGuard) {
            const stop = stopGuard;
            stopGuard = null;
            stop();
          }
          resolve();
        };
        const onSkip = () => finish("skip");
        const onSkipKey = () => finish("key");
        overlay.addEventListener("pointerdown", onSkip, { passive: true, capture: true });
        overlay.addEventListener("click", onSkip, { passive: true, capture: true });
        window.addEventListener("keydown", onSkipKey, true);
        try { core.emitUserGesture?.(null, "level-parallax-intro").catch?.(() => {}); } catch (_) {}
        if (guard?.configure) guard.configure(video, { src, muted: false, autoplay: true, preload: "auto" });
        else video.src = src;
        video.muted = false;
        video.defaultMuted = false;
        const levelIntroVolume = Math.max(0, Math.min(1, Number(window.CONFIG?.AUDIO_LEVEL_INTRO_VIDEO_VOLUME ?? window.CONFIG?.AUDIO_CINEMATIC_VIDEO_VOLUME ?? 1)));
        window.BCBSDCAudio?.registerMediaElement?.(video, "sfx", levelIntroVolume)
          || window.BCBSDCAudio?.applyMediaElementVolume?.(video, "sfx", levelIntroVolume);
        if (!window.BCBSDCAudio?.applyMediaElementVolume) video.volume = levelIntroVolume;
        video.style.opacity = "0";
        if (zoomOut) video.style.transform = "scale(1)";
        requestAnimationFrame(() => {
          video.style.opacity = "1";
        });
        video.addEventListener("ended", () => finish("ended"), { once: true });
        video.addEventListener("error", () => finish("error"), { once: true });
        if (guard?.watch) {
          stopGuard = guard.watch(video, {
            label: "level-parallax-intro",
            maxMs: 12000,
            stallMs: 1600,
            durationPadMs: 700,
            onFinish: finish
          });
        } else {
          setTimeout(() => finish("timeout"), 32000);
        }
        if (guard?.play) {
          guard.play(video, { mutedRetry: false }).then((ok) => { if (!ok) finish("play-blocked"); }).catch(() => finish("play-blocked"));
        } else {
          Promise.resolve(video.play()).catch(finish);
        }
      });

      overlay.style.opacity = "1";
      core.app.timeScale = Math.min(Number(core.app.timeScale || 1), 0.2);
      await playClip("assets/vid/vid_level_01-in.mp4", false);
      video.style.opacity = "0";
      overlay.style.opacity = "0";

      await new Promise((r) => setTimeout(r, 240));
      overlay.remove();
      core.app.run.levelParallaxIntroPending = false;
      core.app.timeScale = 1;
    
  });

  core.define("hitRect", function hitRect(rect, x, y) {
      return Boolean(
        rect &&
        x >= rect.x &&
        x <= rect.x + rect.w &&
        y >= rect.y &&
        y <= rect.y + rect.h
      );
    
  });

  core.define("isControlAllowedByActiveDialog", function isControlAllowedByActiveDialog(app, control) {
      const activeDialogId = String(app?.ui?.activeDialogId || "");
      if (!activeDialogId) return true;
      if (!control) return false;
      const parentDialogId = String(control.parentDialogId || "");
      return parentDialogId === activeDialogId;
    
  });

  core.define("ensureDialogSchema", function ensureDialogSchema(app) {
      app.ui ||= {};
      app.ui.dialogs ||= {};
      return app.ui.dialogs;
    
  });

  core.define("registerDialog", function registerDialog(app, dialogId, dialogRect, options = {}) {
      if (!dialogId || !dialogRect) return null;
      const dialogs = core.ensureDialogSchema(app);
      const parentDialogId = String(options.parentDialogId || "");
      const zLayer = Number.isFinite(options.zLayer) ? Number(options.zLayer) : 0;
      const modal = options.modal !== false;
      const outsideClickCloses = options.outsideClickCloses !== false;
      const escapeCloses = options.escapeCloses !== false;
      const children = Array.isArray(options.children) ? options.children.filter(Boolean) : [];
      dialogs[dialogId] = { id: dialogId, rect: dialogRect, parentDialogId, children, zLayer, modal, outsideClickCloses, escapeCloses };
      if (parentDialogId && dialogs[parentDialogId]) {
        dialogs[parentDialogId].children ||= [];
        if (!dialogs[parentDialogId].children.includes(dialogId)) dialogs[parentDialogId].children.push(dialogId);
      }
      return dialogs[dialogId];
    
  });

  core.define("closeActiveDialog", function closeActiveDialog(app) {
      const id = String(app?.ui?.activeDialogId || "");
      if (!id) return false;
      if (id.startsWith("campaign:loadout:")) {
        app.campaignLoadoutPicker = { active: false, type: "", slot: -1 };
        app.ui.activeDialogId = "";
        return true;
      }
      if (id === "title:tutorial:popup") {
        app.ui.tutorialDetailPopup = null;
        app.ui.activeDialogId = "";
        return true;
      }
      return false;
    
  });

  core.define("clearStaleCampaignLoadoutDialogGate", function clearStaleCampaignLoadoutDialogGate(app) {
      const activeDialogId = String(app?.ui?.activeDialogId || "");
      if (!activeDialogId.startsWith("campaign:loadout:")) return;
      const isCampaignChapter = app.scene === Scenes.CAMPAIGN_SELECT && app.campaignScreen === "chapter";
      const hasMission = Number(app.campaignPendingMission || 0) > 0;
      const hasLoadoutDialog = Boolean(app.ui?.campaignLoadoutDialog);
      if (!isCampaignChapter || !hasMission || !hasLoadoutDialog) {
        if (app.ui) {
          app.ui.activeDialogId = "";
          app.ui.campaignLoadoutDialog = null;
        }
        app.campaignLoadoutPicker = { active: false, type: "", slot: -1 };
      }
    
  });

  core.define("getDialogFxButton", function getDialogFxButton(rect, id, label) {
      if (!rect) return null;
      return { ...rect, id, label: label || rect.label || id };
    
  });

  core.define("triggerMenuClickFx", function triggerMenuClickFx(button, groupButtons = [], options = {}) {
      if (!button || !core.renderer || typeof core.renderer.triggerMenuButtonFallFx !== "function") return;

      try {
        core.renderer.triggerMenuButtonFallFx(button, groupButtons, options);
      } catch (err) {
        window.BCBSDCConsole.warn("[INPUT] Menu-Fall-FX fehlgeschlagen:", err);
      }
    
  });

  core.define("isDebugLoggingEnabled", function isDebugLoggingEnabled() {
      return window.BCBSDC_DEBUG === true;
    
  });

  core.define("debugLog", function debugLog() {
      if (!core.isDebugLoggingEnabled()) return;
      window.BCBSDCConsole.log.apply(console, arguments);
    
  });

})(window);
