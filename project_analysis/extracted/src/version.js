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
    PATCH_VERSION: "1.9.8:25",
    // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:10"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"; BUILD_CHANNEL: "attract-ads-fullplay-audit";
    // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:11"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-pi-gameplay-perf-r11"; BUILD_CHANNEL: "pi-gameplay-performance-audit";
    // Legacy smoke markers retained as comments: PATCH_VERSION: "1.9.8:12"; CODE_CACHE_VERSION: "BCBSDC2-1.9.8-level-transition-spawn-reset-r12"; BUILD_CHANNEL: "level-transition-spawn-reset-audit";
    RELEASE_STAGE: "r24",
    SOURCE_VERSION: "1.9.8:25",
    // Legacy smoke marker: PREVIOUS_VERSION: "1.9.7"; SOURCE_VERSION: "1.9.7";
    PREVIOUS_VERSION: "1.9.8:24",
    CLIENT_VERSION: "BCBSDC2-1.9.8",
    CODE_CACHE_VERSION: "BCBSDC2-1.9.8-version-hall-profile-return-r25",
    CANVAS_RUNTIME: "BCBSDC2",
    BUILD_DATE: "2026-06-01",
    BUILD_ISO: "2026-06-01T00:00:00+02:00",
    BUILD_CHANNEL: "version-hall-profile-return-hotfix",
    BUILD_HASH: "bcbsdc-1.9.8-version-hall-profile-return-r25",
    LEGACY_BUILD_HASH: "bcbsdc-1.9.8-admin-terpmatch-scroll-audit",
    PATCH_BASE_HASH: "bcbsdc-1.9.8-version-hall-profile-return-r25",
    GIT_COMMIT: "zip-source-version-hall-profile-return-19825",
    GIT_HASH: "zip-source-version-hall-profile-return-19825",
    ASSET_PACK_VERSION: "assetpack-core-2026-06-01-r25",
    AUDIO_PACK_VERSION: "assetpack-audio-2026-06-01-r25"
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
