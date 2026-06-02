// core/pwa-install.js
// Mobile PWA install hint state and Android/Chromium beforeinstallprompt bridge.
(function installBCBSDCPWAInstall(global) {
  "use strict";

  if (global.BCBSDCPWAInstall?.version === "1.9.8") return;

  const state = {
    deferredPrompt: null,
    canPrompt: false,
    installed: false,
    lastOutcome: "",
    lastPromptAt: 0,
    lastError: ""
  };

  function t(key, fallback) {
    return global.BCBSDCLanguage?.t?.(key, fallback) || fallback || key;
  }

  function matchDisplayMode(mode) {
    try { return typeof global.matchMedia === "function" && global.matchMedia(`(display-mode: ${mode})`).matches; }
    catch (_) { return false; }
  }

  function displayMode() {
    if (matchDisplayMode("fullscreen")) return "fullscreen";
    if (matchDisplayMode("standalone")) return "standalone";
    if (matchDisplayMode("minimal-ui")) return "minimal-ui";
    if (global.navigator?.standalone === true) return "standalone";
    return "browser";
  }

  function isStandalone() {
    const mode = displayMode();
    try {
      if (global.document?.fullscreenElement || global.document?.webkitFullscreenElement) return true;
      if (global.document?.documentElement?.classList?.contains?.("bc-fullscreen-shell-active")) return true;
      if (global.document?.body?.classList?.contains?.("bc-pwa-fullscreen-mode")) return true;
    } catch (_) {}
    return mode === "fullscreen" || mode === "standalone" || global.navigator?.standalone === true;
  }

  function isAppleTouchDevice() {
    const nav = global.navigator || {};
    const ua = String(nav.userAgent || "");
    const platform = String(nav.platform || "");
    return /iP(hone|ad|od)/i.test(`${ua} ${platform}`)
      || (platform === "MacIntel" && Number(nav.maxTouchPoints || 0) > 1);
  }

  function platform() {
    const ua = String(global.navigator?.userAgent || "");
    if (isAppleTouchDevice()) return "ios";
    if (/Android/i.test(ua)) return "android";
    return "mobile";
  }

  function isMobileLike(app) {
    return !!(app?.device?.isMobile || app?.isMobile || /Android|iPhone|iPad|iPod/i.test(String(global.navigator?.userAgent || "")) || Number(global.navigator?.maxTouchPoints || 0) > 0);
  }

  function canNativePrompt() {
    return !!(state.deferredPrompt && typeof state.deferredPrompt.prompt === "function");
  }

  function shouldShowHint(app) {
    if (!isMobileLike(app)) return false;
    if (isStandalone()) return false;
    return true;
  }

  function getIntroHint(app) {
    if (!shouldShowHint(app)) return { show: false };
    const p = platform();
    const canPrompt = canNativePrompt();
    const lines = [];
    if (p === "ios") {
      lines.push(t("intro.install.ios.line1", "iPhone: Teilen-Symbol öffnen."));
      lines.push(t("intro.install.ios.line2", "Dann „Zum Home-Bildschirm“ wählen und von dort starten."));
    } else if (p === "android") {
      lines.push(canPrompt
        ? t("intro.install.android.prompt", "Android: App-Installationshinweis bestätigen, falls er erscheint.")
        : t("intro.install.android.line1", "Android: Chrome-Menü ⋮ öffnen."));
      lines.push(t("intro.install.android.line2", "„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen."));
    } else {
      lines.push(t("intro.install.generic.line1", "Browser-Menü öffnen."));
      lines.push(t("intro.install.generic.line2", "App installieren oder zum Home-Bildschirm hinzufügen."));
    }
    lines.push(t("intro.install.noauto", "Automatisch erzwingen geht nicht; der Browser verlangt eine Nutzergeste."));
    return {
      show: true,
      platform: p,
      canPrompt,
      title: t("intro.install.title", "Tipp: Im Vollbild/als App spielen"),
      lines,
      buttonLabel: canPrompt ? t("intro.pwa.install", "INSTALLIEREN") : "",
      buttonEnabled: canPrompt
    };
  }

  async function promptInstall() {
    const evt = state.deferredPrompt;
    if (!evt || typeof evt.prompt !== "function") {
      state.lastOutcome = "unavailable";
      return { ok: false, outcome: "unavailable", reason: "no-beforeinstallprompt" };
    }
    state.lastPromptAt = Date.now();
    state.lastError = "";
    state.deferredPrompt = null;
    state.canPrompt = false;
    try {
      await evt.prompt();
      const choice = await Promise.resolve(evt.userChoice).catch(() => null);
      const outcome = String(choice?.outcome || "prompted");
      state.lastOutcome = outcome;
      return { ok: outcome === "accepted" || outcome === "prompted", outcome };
    } catch (err) {
      state.lastOutcome = "error";
      state.lastError = String(err?.message || err || "install prompt failed");
      return { ok: false, outcome: "error", error: state.lastError };
    }
  }

  function snapshot() {
    return {
      version: "1.9.8",
      canPrompt: canNativePrompt(),
      installed: !!state.installed,
      displayMode: displayMode(),
      standalone: isStandalone(),
      platform: platform(),
      lastOutcome: state.lastOutcome,
      lastPromptAt: state.lastPromptAt,
      lastError: state.lastError
    };
  }

  global.addEventListener?.("beforeinstallprompt", (event) => {
    try { event.preventDefault?.(); } catch (_) {}
    state.deferredPrompt = event;
    state.canPrompt = true;
    state.lastOutcome = "available";
  });

  global.addEventListener?.("appinstalled", () => {
    state.installed = true;
    state.deferredPrompt = null;
    state.canPrompt = false;
    state.lastOutcome = "installed";
  });

  global.BCBSDCPWAInstall = Object.freeze({
    version: "1.9.8",
    state,
    platform,
    displayMode,
    isStandalone,
    shouldShowHint,
    getIntroHint,
    canNativePrompt,
    promptInstall,
    snapshot
  });
})(window);
