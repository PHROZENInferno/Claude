// systems/hotpaths/combat-hotpath.js
// 1.3.93: Combat hotpath adapter. Weapon/projectile/damage loops are routed
// through this facade so Systems.updateRun stays orchestration-only.
(function (global) {
  "use strict";

  function mod() { return global.CombatSystem || null; }
  function call(name, args) {
    const fn = mod()?.[name];
    return typeof fn === "function" ? fn(...args) : undefined;
  }

  global.BCBSDCCombatHotpath = Object.freeze({
    domain: "combat",
    updateWeapons(app, dt, playRect) { return call("updateWeapons", [app, dt, playRect]); },
    updateProjectiles(app, dt, playRect) { return call("updateProjectiles", [app, dt, playRect]); },
    fireWeapon(app, playRect) { return call("fireWeapon", [app, playRect]); },
    spawnProjectile(app, x, y, vx, vy, kind, damage, size, splash, meta) { return call("spawnProjectile", [app, x, y, vx, vy, kind, damage, size, splash, meta]); },
    getNearestEnemy(app, x, y, range) { return call("getNearestEnemy", [app, x, y, range]); },
    checkProjectileEnemyCollision(app, projectile) { return call("checkProjectileEnemyCollision", [app, projectile]); },
    damageEnemy(app, enemy, amount) { return call("damageEnemy", [app, enemy, amount]); },
    get WEAPON_LEVELS() { return mod()?.WEAPON_LEVELS || {}; }
  });
})(window);
