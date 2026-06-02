/** core/math.js */
(function (global) {
  "use strict";
  const MathCore = {
    clamp(v, min, max) { return Math.max(min, Math.min(max, Number(v) || 0)); },
    lerp(a, b, t) { return a + (b - a) * MathCore.clamp(t, 0, 1); },
    easeOutCubic(t) { t = MathCore.clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  };
  global.BCBMath = MathCore;
})(window);
