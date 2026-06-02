/** core/viewport.js */
(function (global) {
  "use strict";
  global.BCBViewport = {
    metrics() {
      const mf = global.BCBSDCMobileFullscreen;
      const snapshot = mf?.getState?.() || mf?.snapshot?.() || null;
      const vv = global.visualViewport;
      const w = Math.max(1, Math.round(snapshot?.viewport?.w || vv?.width || global.innerWidth || 1));
      const h = Math.max(1, Math.round(snapshot?.viewport?.h || vv?.height || global.innerHeight || 1));
      return {
        w,
        h,
        dpr: Math.max(1, Number(snapshot?.viewport?.dpr || global.devicePixelRatio || 1)),
        safeArea: snapshot?.safeArea || mf?.getSafeArea?.() || { top: 0, right: 0, bottom: 0, left: 0 }
      };
    }
  };
})(window);
