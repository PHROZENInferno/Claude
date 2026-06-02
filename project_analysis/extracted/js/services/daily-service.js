/** daily-service.js */
(function (global) {
  "use strict";
  global.BCBSDCDailyService = {
    applyReward: (...args) => global.BCBSDC_API?.applyDailyReward?.(...args),
    loadActiveEvents: (...args) => global.BCBSDC_API?.loadActiveEvents?.(...args),
    logEvents: (...args) => global.BCBSDC_API?.logEvents?.(...args)
  };
})(window);
