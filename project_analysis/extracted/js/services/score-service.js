/** score-service.js */
(function (global) {
  "use strict";
  global.BCBSDCScoreService = {
    loadTopScores: (...args) => global.BCBSDC_API?.loadTopScores?.(...args),
    loadPublicProfile: (...args) => global.BCBSDC_API?.loadPublicProfile?.(...args),
    submitScore: (...args) => global.BCBSDC_API?.submitScore?.(...args),
    flushPendingScores: (...args) => global.BCBSDC_API?.flushPendingScores?.(...args)
  };
})(window);
