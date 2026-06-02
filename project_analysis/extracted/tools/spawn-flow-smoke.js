#!/usr/bin/env node
/**
 * Spawn Flow Smoke
 * -----------------------------------------------------------------------------
 * Regression guard for the boss atmosphere lead: the 30s audio lead may keep
 * its state flag active, but it must not create an empty gameplay window. Only
 * the short preparing/video-intro freeze is allowed to pause spawning.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const spawnProfileSource = fs.readFileSync(path.join(root, 'js/systems/spawn-profile.js'), 'utf8');
const spawnSource = fs.readFileSync(path.join(root, 'js/systems/spawn-system.js'), 'utf8');
const updateStart = spawnSource.indexOf('function updateSpawning');
const updateEnd = spawnSource.indexOf('const difficulty', updateStart);
const earlyGate = spawnSource.slice(updateStart, updateEnd);
assert(!/bossAtmosphereLeadActive/.test(earlyGate), 'boss atmosphere lead must not pause normal spawning');
assert(/bossIntroPreparing/.test(earlyGate) && /bossIntroActive/.test(earlyGate), 'video intro phases must still pause spawning');

let dropCount = 0;
let enemyCount = 0;
let splashCount = 0;
let nowMs = 0;

const ctx = {
  console,
  Math,
  Date: class extends Date {
    constructor(...args) { super(...(args.length ? args : [nowMs])); }
    static now() { return nowMs; }
  },
  setTimeout() { return 0; },
  clearTimeout() {},
  window: null,
  globalThis: null,
  CONFIG: {
    SPAWNER: {
      waveMinPause: 0.1,
      waveMaxPause: 0.18,
      baseWaveSize: 3,
      maxWaveSize: 12,
      intraWaveDelay: 0.03,
      intraWaveDelayFast: 0.02,
      enemyGraceTime: 1.0,
      dangerGraceTime: 1.0,
      specialGraceTime: 1.5,
      enemyBaseCooldown: 0.8,
      enemyMinCooldown: 0.25,
      specialBaseCooldown: 1.4,
      specialMinCooldown: 0.45,
      maxDropsOnScreen: 300,
      maxEnemiesOnScreen: 80
    },
    DROP_TYPES: {
      bud: { value: 10, vy: 180, size: 34, color: '#39FF14' },
      dryBud: { value: 6, vy: 170, size: 34, color: '#D6B76A' },
      primeBud: { value: 18, vy: 190, size: 34, color: '#64ff98' },
      shield: { value: 0, vy: 170, size: 34, color: '#7aa0ff' },
      comboSpark: { value: 3, vy: 220, size: 30, color: '#FFEE7A' }
    },
    ENEMY_TYPES: [
      { key: 'spiderMite', label: 'Spider Mite', minLevel: 1, baseWeight: 1, weightGrowth: 0.1, speedY: 80, speedX: 20, sizeMul: 1, hpMul: 1, scoreMul: 1, color: '#ff553d' }
    ],
    DEVICE_PROGRESSION: { desktop: { enemyGraceMul: 1, enemyCooldownMul: 1, enemyMaxAdd: 0, enemyGroupBonus: 0 } },
    BOSSES: { definitions: {}, arcadeEpisodeBosses: {} },
    CAMPAIGN_UI: { totalMissions: 130 },
    MOBILE: { dropPhysics: {} }
  },
  Utils: {
    clamp(value, min, max) {
      const n = Number(value);
      return Math.max(min, Math.min(max, Number.isFinite(n) ? n : min));
    }
  },
  Systems: {
    triggerSplashEvent() { splashCount += 1; }
  },
  BCBSDCDrops: {
    create(options = {}) {
      dropCount += 1;
      const cfg = options.config || {};
      return {
        id: options.id || `drop-${dropCount}`,
        type: options.type || 'bud',
        x: options.pickSpawnLane?.(options.app, options.playRect, options.laneCount || 7) || 0,
        y: -40,
        vx: 0,
        vy: cfg.vy || 180,
        gravity: 420,
        terminalVy: 560,
        size: cfg.size || 34,
        value: cfg.value || 0,
        collected: false
      };
    }
  },
  BCBSDCEnemies: {
    createFromType(options = {}) {
      enemyCount += 1;
      return {
        id: `enemy-${enemyCount}`,
        key: options.type?.key || 'enemy',
        x: options.originX || 240,
        y: -50,
        vx: 0,
        vy: 90,
        size: 30,
        hp: 1,
        score: 1,
        color: '#ff553d'
      };
    }
  },
  BCBSDCBosses: { create() { return null; } },
  BCBSDCAudio: { playBossBGM() {}, playSFX() {} },
  BCBSDCVideoGuard: {}
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.createContext(ctx);
vm.runInContext(spawnProfileSource, ctx, { filename: 'js/systems/spawn-profile.js' });
vm.runInContext(spawnSource, ctx, { filename: 'js/systems/spawn-system.js' });

const app = {
  gameMode: 'arcade',
  device: { screen: 'desktop', isMobile: false },
  run: {
    active: true,
    paused: false,
    gameOver: false,
    elapsed: 0,
    level: 4,
    difficulty: 2,
    lives: 3,
    maxLives: 3,
    bossAtmosphereLeadActive: true,
    bossAtmosphereLeadMs: 30000,
    bossAtmosphereLeadStartedAt: 0,
    spawnProfile: {
      mode: 'arcade',
      profileType: 'arcade_dynamic_budget',
      budgetMode: 'dynamic_spawn_budget',
      seeded: true,
      seed: 'spawn-flow-boss-lead-smoke',
      spawnBudget: {}
    }
  },
  combat: { drops: [], enemies: [], projectiles: [] },
  fx: {}
};
const playRect = { x: 0, y: 0, w: 960, h: 600 };

for (let i = 0; i < 120; i += 1) {
  nowMs += 250;
  app.run.elapsed += 0.25;
  ctx.SpawnerSystem.updateSpawning(app, 0.25, playRect);
}

assert(app.run.bossAtmosphereLeadActive === true, 'test setup must keep boss lead active for the whole simulation');
assert(dropCount >= 24, `boss lead spawned too few drops over 30s: ${dropCount}`);
assert(enemyCount >= 4, `boss lead spawned too few enemies over 30s: ${enemyCount}`);
assert(app.combat.drops.length > 0, 'drops must remain in combat state during lead');
assert(app.combat.enemies.length > 0, 'enemies must remain in combat state during lead');

console.log(`spawn-flow-smoke ok drops=${dropCount} enemies=${enemyCount} splashes=${splashCount}`);
