/**
 * src/version.js
 * Central build marker for BudCatcher BudStorm - Drop Control.
 * Keep this file tiny and load it before config-build.js.
 */
(function installBCBSDCBuildMarker(global) {
  "use strict";

  const marker = Object.freeze({
    APP_ID: "bcbsdc-drop-control",
    NAME: "BudCatcher BudStorm - Drop Control",
    VERSION: "1.9.8",
    PATCH_VERSION: "1.9.8:28",
    // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:25"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-version-hall-profile-return-r25"; BUILD_CHANNEL: "version-hall-profile-return-hotfix";
    // Legacy smoke marker: PATCH_VERSION: "1.9.8:26"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-overlay-anticheat-lazyi18n-r26"; BUILD_CHANNEL: "overlay-anticheat-lazyi18n-hotfix";
    // Legacy smoke marker: PATCH_VERSION: "1.9.8:27"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-asset-rename-gfx-optim-r27"; BUILD_CHANNEL: "asset-rename-gfx-optim";
    RELEASE_STAGE: "r28",
    SOURCE_VERSION: "1.9.8:28",
    PREVIOUS_VERSION: "1.9.8:27",
    CLIENT_VERSION: "BCBSDC2-1.9.8",
    CODE_CACHE_VERSION: "BCBSDC2-1.9.8-pixi-migration-hud-r28",
    CANVAS_RUNTIME: "BCBSDC2",
    BUILD_DATE: "2026-06-02",
    BUILD_ISO: "2026-06-02T14:00:00+02:00",
    BUILD_CHANNEL: "pixi-migration-hud",
    BUILD_HASH: "bcbsdc-1.9.8-pixi-migration-hud-r28",
    LEGACY_BUILD_HASH: "bcbsdc-1.9.8-asset-rename-gfx-optim-r27",
    PATCH_BASE_HASH: "bcbsdc-1.9.8-pixi-migration-hud-r28",
    GIT_COMMIT: "zip-source-pixi-migration-hud-19828",
    GIT_HASH: "zip-source-pixi-migration-hud-19828",
    ASSET_PACK_VERSION: "assetpack-core-2026-06-02-r28",
    AUDIO_PACK_VERSION: "assetpack-audio-2026-06-02-r28"
  });

  global.BCBSDC_BUILD_MARKER = marker;
  global.BCBSDC_VERSION = marker.VERSION;
  global.BCBSDC_CLIENT_VERSION = marker.CLIENT_VERSION;
  global.BCBSDC_PATCH_VERSION = marker.PATCH_VERSION;
  global.BCBSDC_CODE_CACHE_VERSION = marker.CODE_CACHE_VERSION;
  global.BCBSDC_BUILD_DATE = marker.BUILD_DATE;
  global.BCBSDC_BUILD_HASH = marker.BUILD_HASH;
  global.BCBSDC_GIT_HASH = marker.GIT_HASH;
})(window);
