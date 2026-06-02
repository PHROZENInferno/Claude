/** core/clock.js */
(function (global) {
  "use strict";
  global.BCBClock = { now: () => performance.now(), seconds: () => performance.now() * 0.001 };
})(window);
