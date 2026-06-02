// core/build-diagnostics.js
// Lightweight runtime build/API/manifest/device snapshot for debug and diagnostics pages.
(function installBCBSDCBuildDiagnostics(global) {
  "use strict";

  function manifestHref() {
    try {
      const link = global.document?.querySelector?.('link[rel="manifest"]');
      return link?.getAttribute?.("href") || link?.href || "";
    } catch (_) {
      return "";
    }
  }

  function apiStatus(app) {
    const status = app?.runtimeStatus?.apiStatus || app?.apiStatus || "";
    const api = global.BCBSDC_API;
    const debug = typeof api?.getDebugInfo === "function" ? api.getDebugInfo() : null;
    const stored = typeof api?.getApiStatus === "function" ? api.getApiStatus() : null;
    const storage = debug?.storage || app?.runtimeStatus?.apiStorage || "unknown";
    return {
      mode: storage,
      backendUrl: String(debug?.backendUrl || api?.BACKEND_URL || global.CONFIG?.BACKEND_URL || global.BCBSDC_BACKEND_URL || ""),
      status: String(status || debug?.status || stored?.status || (global.navigator?.onLine === false ? "offline" : "unknown")),
      online: debug?.online ?? stored?.online ?? (global.navigator?.onLine !== false),
      pendingRuns: Number(debug?.pendingRuns || stored?.pendingRuns || 0),
      version: String(debug?.version || ""),
      statusCode: Number(debug?.statusCode || 0),
      checkedAt: Number(app?.runtimeStatus?.apiCheckedAt || debug?.checkedAt || stored?.checkedAt || 0)
    };
  }


  function loaderStatus() {
    const status = global.BCBSDC_LOADER_STATUS || {};
    const manifest = global.BCBSDC_LOADER_MANIFEST_ACTIVE || global.BCBSDC_LOADER_MANIFEST || {};
    const blocks = Array.isArray(status.blocks) && status.blocks.length
      ? status.blocks.map(function (block) {
          return {
            id: String(block.id || block.name || 'block'),
            loaded: block.loaded === true,
            required: block.required !== false,
            count: Array.isArray(block.scripts) ? block.scripts.length : 0,
            durationMs: Math.max(0, Number(block.completedAt || 0) - Number(block.startedAt || 0))
          };
        })
      : (Array.isArray(manifest.blocks) ? manifest.blocks.map(function (block) {
          return { id: String(block.id || 'block'), loaded: false, required: block.required !== false, count: Array.isArray(block.scripts) ? block.scripts.length : 0, durationMs: 0 };
        }) : []);
    return {
      mode: String(status.mode || 'unknown'),
      manifestScript: String(status.manifestScript || 'js/boot/loader-manifest.js'),
      manifestVersion: String(status.manifestVersion || manifest.version || ''),
      durationMs: Math.max(0, Number(status.durationMs || 0)),
      blockCount: blocks.length,
      scriptCount: blocks.reduce(function (sum, block) { return sum + Number(block.count || 0); }, 0),
      errors: Array.isArray(status.errors) ? status.errors.slice(0, 8) : [],
      blocks: blocks
    };
  }

  function deviceStatus(app) {
    const vp = global.visualViewport || null;
    const renderer = app?.renderer || {};
    const canvas = renderer.canvas || global.document?.getElementById?.('gameCanvas') || null;
    const fullscreen = global.BCBSDCMobileFullscreen?.getState?.() || global.BCBSDCMobileFullscreen?.snapshot?.() || null;
    return {
      userAgent: String(global.navigator?.userAgent || ''),
      platform: String(global.navigator?.platform || ''),
      dpr: Number(global.devicePixelRatio || 1),
      coarsePointer: !!global.matchMedia?.('(pointer: coarse)')?.matches,
      standalone: !!(global.matchMedia?.('(display-mode: standalone)')?.matches || global.navigator?.standalone === true),
      viewport: {
        innerWidth: Number(global.innerWidth || 0),
        innerHeight: Number(global.innerHeight || 0),
        visualWidth: Number(vp?.width || 0),
        visualHeight: Number(vp?.height || 0),
        scale: Number(vp?.scale || 1)
      },
      canvas: canvas ? {
        cssWidth: Number(canvas.clientWidth || 0),
        cssHeight: Number(canvas.clientHeight || 0),
        bufferWidth: Number(canvas.width || 0),
        bufferHeight: Number(canvas.height || 0),
        rendererDpr: Number(renderer.dpr || 0),
        logicalWidth: Number(renderer.layoutWidth || canvas.clientWidth || 0),
        logicalHeight: Number(renderer.layoutHeight || canvas.clientHeight || 0)
      } : null,
      safeArea: fullscreen?.safeArea || app?.device?.safeArea || null
    };
  }

  function snapshot(app) {
    const marker = global.BCBSDC_BUILD_MARKER || {};
    const cfg = global.CONFIG || {};
    const version = String(marker.VERSION || cfg.VERSION || global.BCBSDC_VERSION || "dev");
    const clientVersion = String(marker.CLIENT_VERSION || cfg.CLIENT_VERSION || global.BCBSDC_CLIENT_VERSION || version);
    const buildHash = String(marker.BUILD_HASH || cfg.BUILD_HASH || global.BCBSDC_BUILD_HASH || "");
    const gitHash = String(marker.GIT_HASH || marker.GIT_COMMIT || cfg.GIT_HASH || cfg.GIT_COMMIT || global.BCBSDC_GIT_HASH || "");
    return {
      version,
      clientVersion,
      buildDate: String(marker.BUILD_DATE || cfg.BUILD_DATE || global.BCBSDC_BUILD_DATE || ""),
      buildIso: String(marker.BUILD_ISO || cfg.BUILD_ISO || ""),
      buildHash,
      gitHash,
      shortBuildHash: buildHash ? buildHash.slice(0, 28) : "-",
      shortGitHash: gitHash ? gitHash.slice(0, 18) : "-",
      assetVersion: String(global.BCBSDC_ASSET_VERSION || cfg.ASSET_VERSION || clientVersion),
      manifestHref: manifestHref(),
      loader: loaderStatus(),
      device: deviceStatus(app),
      api: apiStatus(app)
    };
  }

  global.BCBSDCBuildDiagnostics = { snapshot, manifestHref, loaderStatus, deviceStatus };
})(window);
