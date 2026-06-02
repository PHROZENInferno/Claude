/**
 * services/runtime-config-service.js
 * -----------------------------------------------------------------------------
 * Public Admin-Config bridge. The admin editor writes safe gameplay toggles to
 * admin_config; this runtime service reads only whitelisted public keys and
 * applies them to CONFIG without exposing admin-only data.
 */
(function attachRuntimeConfigService(global) {
  "use strict";

  const PUBLIC_ENDPOINTS = [
    "server/api.php/api/config/public",
    "server/api.php/api/public/config",
    "server/api.php/config/public"
  ];

  function cleanBool(value, fallback) {
    if (value === true || value === false) return value;
    if (value === 1 || value === "1" || value === "true") return true;
    if (value === 0 || value === "0" || value === "false") return false;
    return !!fallback;
  }

  function applyDailyUi(config) {
    const src = config && (config.dailyUi || config.DAILY_UI || config.dailyUI);
    if (!src || typeof src !== "object") return false;
    const target = global.CONFIG = global.CONFIG || {};
    target.DAILY_UI = Object.assign({}, target.DAILY_UI || {}, {
      disableBudSorterButton: cleanBool(src.disableBudSorterButton, target.DAILY_UI?.disableBudSorterButton === true),
      disableTerpMatchButton: cleanBool(src.disableTerpMatchButton, target.DAILY_UI?.disableTerpMatchButton === true),
      disablePestTrapperButton: cleanBool(src.disablePestTrapperButton, target.DAILY_UI?.disablePestTrapperButton === true),
      disableDailyDropControlButton: cleanBool(src.disableDailyDropControlButton, target.DAILY_UI?.disableDailyDropControlButton === true)
    });
    return true;
  }

  function applyFeatureFlags(config) {
    const src = config && (config.featureFlags || config.FEATURE_FLAGS);
    if (!src || typeof src !== "object") return false;
    const target = global.CONFIG = global.CONFIG || {};
    target.FEATURE_FLAGS = Object.assign({}, target.FEATURE_FLAGS || {}, src);

    // Daily feature flags mirror the legacy DAILY_UI disable switches.
    target.DAILY_UI = Object.assign({}, target.DAILY_UI || {});
    if ("dailyBudSorter" in src) target.DAILY_UI.disableBudSorterButton = cleanBool(src.dailyBudSorter, true) === false;
    if ("dailyTerpMatch" in src) target.DAILY_UI.disableTerpMatchButton = cleanBool(src.dailyTerpMatch, true) === false;
    if ("dailyPestTrapper" in src) target.DAILY_UI.disablePestTrapperButton = cleanBool(src.dailyPestTrapper, true) === false;
    if ("dailyDropControl" in src) target.DAILY_UI.disableDailyDropControlButton = cleanBool(src.dailyDropControl, true) === false;
    return true;
  }

  function apply(payload) {
    const config = payload && (payload.config || payload.publicConfig || payload);
    if (!config || typeof config !== "object") return false;
    const okDaily = applyDailyUi(config);
    const okFlags = applyFeatureFlags(config);
    global.BCBSDC_PUBLIC_CONFIG = Object.assign({}, global.BCBSDC_PUBLIC_CONFIG || {}, config);
    try {
      global.dispatchEvent(new CustomEvent("BCBSDC_PUBLIC_CONFIG_APPLIED", { detail: { okDaily, okFlags, config } }));
    } catch (e) {}
    global.BudGameCore?.relayoutUI?.();
    return okDaily || okFlags;
  }

  async function fetchFirst() {
    if (!global.fetch) return null;
    for (const url of PUBLIC_ENDPOINTS) {
      try {
        const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
        if (!res.ok) continue;
        const json = await res.json();
        if (json && json.ok !== false) return json;
      } catch (e) {}
    }
    return null;
  }

  async function load() {
    const payload = await fetchFirst();
    if (!payload) return false;
    return apply(payload);
  }

  global.BCBSDCRuntimeConfig = Object.freeze({ version: "1.9.8", apply, load });
  load().catch(() => false);
})(window);
