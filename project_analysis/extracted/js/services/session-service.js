/** session-service.js */
(function (global) {
  "use strict";
  global.BCBSDCSessionService = {
    startSession: (...args) => global.BCBSDC_API?.startSession?.(...args),
    refreshSession: (...args) => global.BCBSDC_API?.refreshSession?.(...args),
    verifySession: (...args) => global.BCBSDC_API?.verifySession?.(...args),
    ensureSession: (...args) => global.BCBSDC_API?.ensureSession?.(...args),
    getSession: (...args) => global.BCBSDC_API?.getSession?.(...args)
  };
})(window);
