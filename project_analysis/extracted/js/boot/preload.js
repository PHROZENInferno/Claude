/**
 * boot/preload.js
 * -----------------------------------------------------------------------------
 * Echte Asset-Queue fuer critical/core/deferred Loading.
 *
 * critical: erster sichtbarer Frame / Fallback.
 * core: Gameplay-, HUD-, Menu- und Gate-Basis fuer spielbaren Start.
 * deferred: grosse/seltene Daily-, Campaign- und Boss-Skins, die nach dem Gate
 *           frame-yieldend nachgeladen werden.
 */
(function attachPreloadQueue(global) {
  "use strict";

  const boot = global.BCB = global.BCB || {};
  boot.boot = boot.boot || {};

  const phases = Object.freeze({
    critical: "critical",
    core: "core",
    deferred: "deferred",
    criticalIntro: "critical",
    loadingBarCore: "core",
    deferredGameplay: "deferred"
  });

  const ORDER = [phases.critical, phases.core, phases.deferred];

  function yieldFrame() {
    return new Promise((resolve) => {
      if (typeof global.requestAnimationFrame === "function") {
        global.requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  function normalizePhase(value) {
    const clean = String(value || "").toLowerCase().replace(/_/g, "-");
    if (clean === "critical" || clean === "critical-intro") return phases.critical;
    if (clean === "core" || clean === "loading-bar-core") return phases.core;
    if (clean === "deferred" || clean === "deferred-gameplay") return phases.deferred;
    return "";
  }

  function classifyAssetKey(key, asset = {}) {
    const explicit = normalizePhase(asset.preloadPhase || asset.phase || asset.loadingPhase);
    if (explicit) return explicit;
    const value = String(key || asset.key || "").toLowerCase();
    const src = Array.isArray(asset.src) ? asset.src.join(" ").toLowerCase() : String(asset.src || "").toLowerCase();
    const hay = `${value} ${src}`;
    if (!value && !src) return phases.deferred;
    if (hay.includes("fallback") || hay.includes("introbg") || hay.includes("intro_bg")) return phases.critical;
    if (/daily|minigame|terpmatch|pesttrapper|budsorter|campaignchapter|campaignmain|campaignbutton|campaigndisplay|boss|mecha|bugbuddy|shieldbug|video/.test(hay)) return phases.deferred;
    if (/hud|pod|enemy|projectile|flame|drop|item|drone|menu|gate|overlay|parallax|button|screen|title|scores|settings|tutorial|shop|mode/.test(hay)) return phases.core;
    return phases.deferred;
  }


  function isLowPowerPreloadTarget() {
    try {
      const nav = global.navigator || {};
      const ua = String(nav.userAgent || nav.vendor || "").toLowerCase();
      const platform = String(nav.platform || "").toLowerCase();
      const cores = Number(nav.hardwareConcurrency || 0);
      const maxTouch = Number(nav.maxTouchPoints || 0);
      const mobile = /android|iphone|ipad|ipod|mobile/.test(ua) || maxTouch > 1;
      const linuxArm = /linux/.test(ua) && /(aarch64|armv7|armv8|arm64|raspberry|cortex-a76)/.test(`${ua} ${platform}`);
      const smallDesktop = !mobile && cores > 0 && cores <= 4;
      return (!!linuxArm && !mobile) || smallDesktop;
    } catch (_) {
      return false;
    }
  }

  function phaseConcurrency(phase) {
    if (isLowPowerPreloadTarget()) return phase === phases.deferred ? 1 : 2;
    return phase === phases.deferred ? 2 : 4;
  }

  function phaseYieldEvery(phase) {
    if (isLowPowerPreloadTarget()) return 1;
    return phase === phases.deferred ? 1 : 2;
  }

  function createQueue(manifest = []) {
    const queue = { critical: [], core: [], deferred: [] };
    for (const asset of Array.isArray(manifest) ? manifest : []) {
      const phase = classifyAssetKey(asset?.key, asset);
      queue[phase].push(asset);
    }
    queue.summary = Object.freeze({
      critical: queue.critical.length,
      core: queue.core.length,
      deferred: queue.deferred.length,
      total: queue.critical.length + queue.core.length + queue.deferred.length
    });
    return queue;
  }

  async function loadPhase(app, queue, phase, onProgress) {
    const list = Array.isArray(queue?.[phase]) ? queue[phase] : [];
    if (!app.assets) app.assets = {};
    if (!list.length) {
      onProgress?.(1, 1, { phase, key: "empty" });
      return app.assets;
    }
    const loader = global.Data?.loadImagesQueued || global.Data?.loadImages;
    if (!loader) return app.assets;
    const loaded = await loader.call(global.Data, list, (done, total, item) => {
      onProgress?.(done, total, Object.assign({ phase }, item || {}));
    }, {
      phase,
      target: app.assets,
      concurrency: phaseConcurrency(phase),
      yieldEvery: phaseYieldEvery(phase)
    });
    Object.assign(app.assets, loaded || {});
    await yieldFrame();
    return app.assets;
  }

  function startDeferred(app, queue, onProgress) {
    if (!queue || !Array.isArray(queue.deferred) || !queue.deferred.length) return Promise.resolve(app?.assets || {});
    if (app) app.deferredAssetsLoading = true;
    const run = async () => {
      try {
        await yieldFrame();
        await loadPhase(app, queue, phases.deferred, onProgress);
        if (global.buildAtlases) {
          await yieldFrame();
          await global.buildAtlases(app, null, { includeDeferred: true });
        }
      } finally {
        if (app) app.deferredAssetsLoading = false;
      }
      return app?.assets || {};
    };
    return run();
  }

  boot.boot.preload = Object.freeze({
    version: global.BCBSDC_VERSION || (global.CONFIG && global.CONFIG.VERSION) || "dev",
    strategy: "critical-core-deferred-queue",
    phases,
    order: ORDER,
    classifyAssetKey,
    createQueue,
    phaseConcurrency,
    phaseYieldEvery,
    loadPhase,
    startDeferred,
    yieldFrame
  });
})(window);
