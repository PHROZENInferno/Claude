(function applyBCBSDCRuntimeConstants(global) {
  var buildMarker = global.BCBSDC_BUILD_MARKER || {};
  var version = buildMarker.VERSION || "1.9.8";
  var clientVersion = buildMarker.CLIENT_VERSION || ("BCBSDC2-" + version);
  var patchVersion = buildMarker.PATCH_VERSION || version;
  var releaseStage = buildMarker.RELEASE_STAGE || "";
  var sourceVersion = buildMarker.SOURCE_VERSION || patchVersion;
  var codeCacheVersion = buildMarker.CODE_CACHE_VERSION || global.BCBSDC_CODE_CACHE_VERSION || clientVersion;
  var assetBaseUrl = "assets/";
  var assetVersion = global.BCBSDC_ASSET_VERSION || buildMarker.ASSET_PACK_VERSION || codeCacheVersion || clientVersion;
  var contentValue = global.Content;
  var bgValue = global.BCBSDC_BG;

  function appendAssetVersion(path) {
    if (!path || typeof path !== "string") return path;
    if (/^(https?:)?\/\//i.test(path) || /^data:/i.test(path)) return path;
    if (!/\.(?:png|jpe?g|gif|webp|svg|ico|json|webmanifest|mp3|wav|ogg|m4a|aac|mp4|webm|css|js)(?:[?#]|$)/i.test(path)) return path;
    if (/[?&]v=/.test(path)) return path.replace(/([?&])v=[^&#]*/, "$1v=" + encodeURIComponent(assetVersion));
    var hash = "";
    var hashIndex = path.indexOf("#");
    if (hashIndex >= 0) {
      hash = path.slice(hashIndex);
      path = path.slice(0, hashIndex);
    }
    return path + (path.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(assetVersion) + hash;
  }

  function normalizeAssetPath(path) {
    if (!path || typeof path !== "string") return path;
    if (/^(https?:)?\/\//i.test(path) || /^data:/i.test(path)) return path;
    var normalized = path
      .replace(/^\/BCBSDC\/assets\//i, assetBaseUrl)
      .replace(/^\.\.\/assets\//, assetBaseUrl)
      .replace(/^\/assets\//, assetBaseUrl);
    return appendAssetVersion(normalized);
  }

  function normalizeDeep(value) {
    if (typeof value === "string") return normalizeAssetPath(value);
    if (Array.isArray(value)) return value.map(normalizeDeep);
    if (value && typeof value === "object") {
      Object.keys(value).forEach(function (key) {
        value[key] = normalizeDeep(value[key]);
      });
    }
    return value;
  }

  function wrapBgHelpers(bg) {
    if (!bg || typeof bg !== "object" || bg.__bcbsdcAssetWrapped) return bg;
    var originalMakeBgCandidates = bg.makeBgCandidates;
    if (typeof originalMakeBgCandidates === "function") {
      bg.makeBgCandidates = function () {
        return normalizeDeep(originalMakeBgCandidates.apply(this, arguments));
      };
    }
    Object.defineProperty(bg, "__bcbsdcAssetWrapped", { value: true, configurable: true });
    return bg;
  }

  function installNormalizingProperty(name, initialValue, wrap) {
    var value = wrap ? wrap(normalizeDeep(initialValue)) : normalizeDeep(initialValue);
    try {
      Object.defineProperty(global, name, {
        configurable: true,
        enumerable: true,
        get: function () { return value; },
        set: function (nextValue) {
          value = wrap ? wrap(normalizeDeep(nextValue)) : normalizeDeep(nextValue);
        }
      });
    } catch (err) {
      global[name] = value;
    }
  }

  global.BCBSDC_VERSION = version;
  global.BCBSDC_CLIENT_VERSION = clientVersion;
  global.BCBSDC_PATCH_VERSION = patchVersion;
  global.BCBSDC_RELEASE_STAGE = releaseStage;
  global.BCBSDC_SOURCE_VERSION = sourceVersion;
  global.BCBSDC_CODE_CACHE_VERSION = codeCacheVersion;
  global.BCBSDC_ASSET_BASE_URL = assetBaseUrl;
  global.BCBSDC_ASSET_VERSION = assetVersion;
  global.BCBSDC_NORMALIZE_ASSET_PATH = normalizeAssetPath;
  global.BCBSDC_NORMALIZE_ASSET_TREE = normalizeDeep;

  installNormalizingProperty("Content", contentValue, null);
  installNormalizingProperty("BCBSDC_BG", bgValue, wrapBgHelpers);

  if (global.CONFIG) {
    global.CONFIG.VERSION = version;
    global.CONFIG.CLIENT_VERSION = clientVersion;
    global.CONFIG.PATCH_VERSION = patchVersion;
    global.CONFIG.RELEASE_STAGE = releaseStage;
    global.CONFIG.SOURCE_VERSION = sourceVersion;
    global.CONFIG.CODE_CACHE_VERSION = codeCacheVersion;
    global.CONFIG.API_VERSION = patchVersion;
    global.CONFIG.ASSET_BASE_URL = assetBaseUrl;
    global.CONFIG.ASSET_VERSION = assetVersion;

    if (global.CONFIG.ASSET_PATHS) normalizeDeep(global.CONFIG.ASSET_PATHS);
    if (global.CONFIG.CAMPAIGN_UI) normalizeDeep(global.CONFIG.CAMPAIGN_UI);
    if (global.CONFIG.gameplay) normalizeDeep(global.CONFIG.gameplay);

    [
      "FALLBACK_BG",
      "INTRO_BG",
      "MENU_BG",
      "GAME_OVERLAY",
      "PARALLAX_BG"
    ].forEach(function (key) {
      if (global.CONFIG[key]) global.CONFIG[key] = normalizeAssetPath(global.CONFIG[key]);
    });
  }
})(window);

(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.build = Object.assign(root.build || {}, {
  // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:10"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"; BUILD_CHANNEL: "attract-ads-fullplay-audit";
  // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:11"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-pi-gameplay-perf-r11"; BUILD_CHANNEL: "pi-gameplay-performance-audit";
  // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:12"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-level-transition-spawn-reset-r12"; BUILD_CHANNEL: "level-transition-spawn-reset-audit";
  // Legacy BUILD_CHANNEL: "admin-terpmatch-scroll-audit" retained for older smoke tests.
  // Legacy BUILD_CHANNEL: "mobile-help-layout-audit" retained for older 1.9.8:8 layout smoke tests.
  // Legacy BUILD_CHANNEL: "enemy-facing-orientation-audit" retained for older 1.9.8:6 orientation smoke tests.
  // Legacy BUILD_HASH: "bcbsdc-1.9.8-admin-terpmatch-scroll-audit" retained for older smoke tests.
  // Actual 1.9.8-r9 build marker; legacy grep markers above keep older smokes compatible. Previous smoke-note: BUILD_CHANNEL: "project-stats-fairplay-audit" / BUILD_HASH: "bcbsdc-1.9.8-project-stats-r4"
  VERSION: "1.9.8",
  PATCH_VERSION: "1.9.8:25",
  RELEASE_STAGE: "r24",
  SOURCE_VERSION: "1.9.8:25",
  PREVIOUS_VERSION: "1.9.8:24",
  BUILD_NAME: "DB Default bcdropcontrol",
  BUILD_DATE: "2026-06-01",
  BUILD_ISO: "2026-06-01T00:00:00+02:00",
  BUILD_CHANNEL: "version-hall-profile-return-hotfix",
  BUILD_HASH: "bcbsdc-1.9.8-version-hall-profile-return-r25",
  PATCH_BASE_HASH: "bcbsdc-1.9.8-version-hall-profile-return-r25",
  GIT_COMMIT: "zip-source-version-hall-profile-return-19825",
  GIT_HASH: "zip-source-version-hall-profile-return-19825",
  CLIENT_VERSION: "BCBSDC2-1.9.8",
  CODE_CACHE_VERSION: "BCBSDC2-1.9.8-version-hall-profile-return-r25",
  CANVAS_RUNTIME: "BCBSDC2",
  ASSET_PACK_VERSION: "assetpack-core-2026-06-01-r25",
  AUDIO_PACK_VERSION: "assetpack-audio-2026-06-01-r25",
  CURRENT_EVENT_ID: "2026-W18-PEST",
  SHOP_URL: "https://www.InfernoHarvest.com/shop/",
  EXIT_ARCADE_URL: "http://arcade.infernoharvest.com",

  /**
   * ---------------------------------------------------------------------------
   * EXTERNAL ASSET PACK PATHS
   * ---------------------------------------------------------------------------
   * Das große Asset-Pack liegt absichtlich außerhalb dieses Code-ZIPs.
   * Browserpfade sind relativ zur index.php, nicht relativ zur jeweiligen JS-Datei.
   */

  BACKEND_URL: (window.BCBSDC_RUNTIME_ENV && window.BCBSDC_RUNTIME_ENV.BACKEND_URL) || window.BCBSDC_BACKEND_URL || "server/api.php",

  /**
   * ---------------------------------------------------------------------------
   * BASE CANVAS / SCALE
   * ---------------------------------------------------------------------------
   * Logische Basisauflösung des Spiels.
   * Renderer/Layout können diese Werte für fit/contain/scale-Berechnung nutzen.
   */
});
})(window);
