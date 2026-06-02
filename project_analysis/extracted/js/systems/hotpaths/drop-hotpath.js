// systems/hotpaths/drop-hotpath.js
// 1.3.93: Drop hotpath adapter for falling item update/catch/effect routing.
(function (global) {
  "use strict";

  function mod() { return global.DropSystem || null; }
  function call(name, args) {
    const fn = mod()?.[name];
    return typeof fn === "function" ? fn(...args) : undefined;
  }

  global.BCBSDCDropHotpath = Object.freeze({
    domain: "drops",
    update(app, dt, playRect) { return call("updateDrops", [app, dt, playRect]); },
    collect(app, drop, playRect) { return call("collectDrop", [app, drop, playRect]); },
    isCaughtByNet(app, drop, playRect) { return call("isDropCaughtByNet", [app, drop, playRect]); }
  });
})(window);
