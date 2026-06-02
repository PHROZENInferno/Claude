/**
 * bosses.js
 * -----------------------------------------------------------------------------
 * Boss-Entity-Fabrik und Boss-Definitionszugriff.
 *
 * BossSystem/SpawnSystem steuern Timing, Intro und Phasen. Dieses Modul erzeugt
 * die kanonische Boss-Runtimeform, damit Boss-Objekte nicht im Spawner verborgen
 * bleiben.
 */
(function attachBossEntities(window) {
  "use strict";

  function getDefinitions() {
    return window.CONFIG?.BOSSES?.definitions || {};
  }

  function getDefinition(key) {
    return getDefinitions()[String(key || "").trim()] || null;
  }

  function create(options = {}) {
    const app = options.app;
    const playRect = options.playRect;
    const key = String(options.key || options.bossKey || "").trim();
    const bossDef = options.definition || getDefinition(key);
    if (!app?.run || !playRect || !key || !bossDef) return null;

    const baseEnemyType = options.baseEnemyType || window.BCBSDCEnemies?.getTypeByKey?.(key) || null;
    const size = Math.max(96, Math.round(Math.min(playRect.w, playRect.h) * 0.22));
    const phaseCount = Math.max(1, Number(bossDef.phases || 1));
    const hpMax = Math.max(12, Math.round(phaseCount * 24 + Number(app.run?.level || 1) * 2.5));

    return {
      id: `boss-${key}-${Date.now()}`,
      key,
      label: bossDef.label || key,
      behavior: "bossHover",
      x: playRect.x + playRect.w * 0.5,
      y: playRect.y + Math.max(90, playRect.h * 0.22),
      spawnX: playRect.x + playRect.w * 0.5,
      spawnY: playRect.y + Math.max(90, playRect.h * 0.22),
      vx: 0,
      vy: 0,
      age: 0,
      size,
      hp: hpMax,
      hpMax,
      score: Math.max(30, Math.round(hpMax * 0.8)),
      color: "#ff955b",
      isBoss: true,
      bossKey: key,
      spriteKey: baseEnemyType?.spriteKey || baseEnemyType?.key || null,
      bossSprites: bossDef.sprites || null,
      hurtTimer: 0,
      deadTimer: 0
    };
  }

  window.BCBSDCBosses = Object.freeze({
    get definitions() { return getDefinitions(); },
    getDefinitions,
    getDefinition,
    create
  });
})(window);
