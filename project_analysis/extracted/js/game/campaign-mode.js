/** campaign-mode.js */
(function (global) {
  "use strict";
  global.BCBSDCCampaignMode = { key: "campaign", configure(app) { return global.Systems?.configureCampaignRun?.(app || global.BCBSDCAppState); } };
})(window);
