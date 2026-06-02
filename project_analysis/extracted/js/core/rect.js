/** core/rect.js */
(function (global) {
  "use strict";

  /**
   * 1.9.8 hotfix-r27: Rect-Pool reduces per-frame allocations in HUD and
   * particle code. Acquired rects must be released via `release(rect)` or
   * via `releaseAll()` at the end of the frame. The pool is monomorphic
   * (always shape {x,y,w,h}) so V8/JSC keep hidden classes stable.
   */
  const POOL = [];
  const POOL_MAX = 256;

  function acquire(x = 0, y = 0, w = 0, h = 0) {
    const r = POOL.length ? POOL.pop() : { x: 0, y: 0, w: 0, h: 0 };
    r.x = +x || 0;
    r.y = +y || 0;
    r.w = +w || 0;
    r.h = +h || 0;
    return r;
  }

  function release(r) {
    if (!r || typeof r !== "object") return;
    if (POOL.length >= POOL_MAX) return;
    r.x = 0;
    r.y = 0;
    r.w = 0;
    r.h = 0;
    POOL.push(r);
  }

  function releaseAll(list) {
    if (!list || !list.length) return;
    for (let i = 0; i < list.length; i += 1) release(list[i]);
    list.length = 0;
  }

  global.BCBRect = {
    hit(r, x, y) { return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; },
    clone(r) {
      const out = acquire();
      if (r) {
        out.x = +r.x || 0;
        out.y = +r.y || 0;
        out.w = +r.w || 0;
        out.h = +r.h || 0;
      }
      return out;
    },
    acquire,
    release,
    releaseAll,
    get poolSize() { return POOL.length; }
  };
})(window);
