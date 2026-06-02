// systems/hotpaths/spawn-hotpath.js
// 1.3.93: Spawn hotpath adapter. Run orchestration depends on this domain facade,
// not directly on the large SpawnerSystem implementation.
(function (global) {
  "use strict";

  function mod() { return global.SpawnerSystem || null; }
  function call(name, args) {
    const fn = mod()?.[name];
    return typeof fn === "function" ? fn(...args) : undefined;
  }

  global.BCBSDCSpawnHotpath = Object.freeze({
    domain: "spawn",
    update(app, dt, playRect) { return call("updateSpawning", [app, dt, playRect]); },
    spawnDrop(app, playRect, forcedType) { return call("spawnDrop", [app, playRect, forcedType]); },
    spawnItem(app, playRect, forcedType) { return call("spawnItem", [app, playRect, forcedType]); },
    spawnEnemy(app, playRect, forcedType) { return call("spawnEnemy", [app, playRect, forcedType]); },
    pickDropType(app, forceSpecial) { return call("pickDropType", [app, forceSpecial]); },
    resetAfterParallaxShift(app, options) { return call("resetSpawnerAfterParallaxShift", [app, options]); },
    beginArcadeEpisode(app, episode, options) { return call("beginArcadeEpisode", [app, episode, options]); }
  });
})(window);
