/** core/rect.js */
(function (global) {
  "use strict";
  global.BCBRect = {
    hit(r, x, y) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; },
    clone(r) { return r ? { x:+r.x||0, y:+r.y||0, w:+r.w||0, h:+r.h||0 } : { x:0, y:0, w:0, h:0 }; }
  };
})(window);
