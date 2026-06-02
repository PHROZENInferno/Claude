// badge-system
(function attachBadgeSystem(global) {
  "use strict";

  function evaluate(app, reason) {
    try {
      return global.BudBadges?.evaluate?.(app, reason);
    } catch (err) {
      global.BCBSDCConsole?.warn?.("[BADGES] evaluation failed", err);
      return null;
    }
  }

  global.BCBSDCBadgeSystem = Object.freeze({ evaluate });
})(window);
