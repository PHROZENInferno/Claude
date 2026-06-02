/**
 * particles.js
 * -----------------------------------------------------------------------------
 * FX-/Particle-Entity-Fabrik.
 *
 * FxSystem entscheidet Budget und Lebenszyklus; dieses Modul liefert kanonische
 * Objektformen für Partikel, Impacts und Shockwaves.
 */
(function attachParticleEntities(window) {
  "use strict";

  function createParticle(options = {}) {
    const speedMul = Number(options.speed || 1);
    return {
      x: Number(options.x || 0),
      y: Number(options.y || 0),
      vx: (Math.random() - 0.5) * 260 * speedMul,
      vy: (Math.random() - 0.5) * 220 * speedMul,
      life: 0.35 + Math.random() * 0.5,
      size: 1.8 + Math.random() * 3,
      color: options.color || "#00E5FF",
      blend: Math.random() > 0.4 ? "screen" : "source-over"
    };
  }

  function createImpact(options = {}) {
    const power = Number(options.strength || 1);
    return {
      x: Number(options.x || 0),
      y: Number(options.y || 0),
      r: 8,
      life: 0.42 + power * 0.18,
      width: 2.5 + power,
      color: options.color || "#00E5FF",
      shards: 6 + Math.floor(power * 4)
    };
  }

  function createShockwave(options = {}) {
    return {
      x: Number(options.x || 0),
      y: Number(options.y || 0),
      r: 0,
      maxR: Number(options.maxR || 90),
      life: 0.42,
      width: Number(options.width || 3),
      color: options.color || "#ffffff"
    };
  }

  window.BCBSDCParticles = Object.freeze({
    spawn: (...args) => window.Systems?.spawnParticles?.(...args),
    createParticle,
    createImpact,
    createShockwave
  });
})(window);
