/**
 * projectiles.js
 * -----------------------------------------------------------------------------
 * Projectile-Entity-Fabrik.
 *
 * CombatSystem bleibt Eigentümer von Kollisions- und Update-Logik. Dieses Modul
 * definiert die kanonische Projektilform inklusive Trails, Piercing und Lifetimes.
 */
(function attachProjectileEntities(window) {
  "use strict";

  function create(options = {}) {
    const kind = options.kind || "laser";
    const profile = options.profile || {};
    const flameLife = Number(options.flamethrowerLife || window.CONFIG?.FLAMETHROWER_PROJECTILE_LIFE || 0.22);
    const life = kind === "flamethrower" ? flameLife : (kind === "singularity" || kind === "reality" ? 1.45 : 1);
    const projectile = {
      id: options.id || `p-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      kind,
      x: Number(options.x || 0),
      y: Number(options.y || 0),
      px: Number(options.x || 0),
      py: Number(options.y || 0),
      ox: Number(options.x || 0),
      oy: Number(options.y || 0),
      vx: Number(options.vx || 0),
      vy: Number(options.vy || 0),
      size: Number(options.size || 1),
      damage: Number(options.damage || 0),
      life,
      maxLife: life,
      age: 0,
      color: profile.color,
      trailColor: profile.trailColor,
      glow: profile.glow,
      shape: profile.shape,
      trail: profile.trail,
      trailWidth: profile.trailWidth,
      impactColor: profile.impactColor,
      impactStrength: profile.impactStrength,
      piercing: kind === "laser" || options.meta?.piercing === true,
      splash: Number(options.splash || 0),
      distanceTraveled: 0,
      minHitDistance: kind === "flamethrower" ? 2 : 0
    };

    if (options.meta && typeof options.meta === "object") Object.assign(projectile, options.meta);
    return projectile;
  }

  window.BCBSDCProjectiles = Object.freeze({
    spawn: (...args) => window.CombatSystem?.spawnProjectile?.(...args),
    create
  });
})(window);
