(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  const data = global.BCBSDCBossData;
  root.bosses = Object.assign(root.bosses || {}, {
    BOSS_BALANCE_VERSION: data?.BOSS_BALANCE_VERSION || "boss-balance-legacy",
    BOSSES: data?.BOSSES || { firstRelease: [], definitions: {}, missions: {}, chapterEvents: {} }
  });
})(window);
