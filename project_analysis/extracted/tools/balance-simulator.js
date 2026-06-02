#!/usr/bin/env node
/**
 * Balance Simulator
 * -----------------------------------------------------------------------------
 * Reproduzierbare Headless-Simulation für Spawn-, Drop-, Enemy-, Fan-Gust- und
 * Drone-Tuning. Der Simulator lädt die echte Browser-Config und die echten
 * Systems-Module in eine VM, bewegt einen einfachen Catch-Bot und gibt aggregierte
 * Metriken pro Run aus.
 *
 * Beispiele:
 *   node tools/balance-simulator.js --duration 120 --runs 12 --seed balance
 *   node tools/balance-simulator.js --duration 180 --runs 8 --level 3 --drones atk,magnet --json
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = {
    duration: 120,
    runs: 8,
    seed: 'balance',
    level: 1,
    difficulty: 1,
    width: 960,
    height: 600,
    mobile: false,
    catchSkill: 0.82,
    drones: [],
    weaponLevel: 0,
    json: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    const [key, inlineValue] = raw.split('=');
    const next = inlineValue ?? argv[i + 1];
    const consume = inlineValue === undefined && next !== undefined && !String(next).startsWith('--');
    const value = consume ? argv[++i] : next;

    if (key === '--duration') args.duration = Math.max(1, Number(value) || args.duration);
    else if (key === '--runs') args.runs = Math.max(1, Math.floor(Number(value) || args.runs));
    else if (key === '--seed') args.seed = String(value || args.seed);
    else if (key === '--level') args.level = Math.max(1, Math.floor(Number(value) || args.level));
    else if (key === '--difficulty') args.difficulty = Math.max(0.1, Number(value) || args.difficulty);
    else if (key === '--width') args.width = Math.max(320, Math.floor(Number(value) || args.width));
    else if (key === '--height') args.height = Math.max(320, Math.floor(Number(value) || args.height));
    else if (key === '--mobile') args.mobile = true;
    else if (key === '--catch-skill') args.catchSkill = Math.max(0, Math.min(1, Number(value) || args.catchSkill));
    else if (key === '--drones') args.drones = String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (key === '--weapon-level') args.weaponLevel = Math.max(0, Math.floor(Number(value) || 0));
    else if (key === '--json') args.json = true;
    else if (key === '--help' || key === '-h') {
      console.log(`Balance Simulator\n\nOptionen:\n  --duration SEC       Simulationsdauer pro Run (Default 120)\n  --runs N             Anzahl Seeds/Runs (Default 8)\n  --seed TEXT          Basisseed (Default balance)\n  --level N            Startlevel (Default 1)\n  --difficulty N       Startdifficulty (Default 1)\n  --mobile             Mobile-Physik/Layout simulieren\n  --catch-skill 0..1   Catch-Bot-Geschwindigkeit (Default 0.82)\n  --drones LIST        Startdrones, z.B. atk,def,magnet,antiPest\n  --weapon-level N     Startwaffenlevel\n  --json               JSON statt Textreport\n`);
      process.exit(0);
    }
  }
  return args;
}

function hashSeed(seed) {
  const source = String(seed || 'seed');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < source.length; i += 1) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x6d2b79f5;
}

function makeRng(seed) {
  let state = hashSeed(seed) >>> 0;
  return function rng() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeMath(random) {
  const math = Object.create(Math);
  Object.getOwnPropertyNames(Math).forEach((name) => {
    const desc = Object.getOwnPropertyDescriptor(Math, name);
    if (desc) Object.defineProperty(math, name, desc);
  });
  Object.defineProperty(math, 'random', { value: random, configurable: true });
  return math;
}

function makeStorage() {
  return {
    _data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._data, k) ? this._data[k] : null; },
    setItem(k, v) { this._data[k] = String(v); },
    removeItem(k) { delete this._data[k]; },
    clear() { this._data = {}; }
  };
}

function makeContext(seed, args) {
  const random = makeRng(seed);
  const fakeCanvas = () => ({
    width: args.width,
    height: args.height,
    style: {},
    getContext() { return { measureText(text) { return { width: String(text || '').length * 8 }; } }; },
    getBoundingClientRect() { return { left: 0, top: 0, width: args.width, height: args.height }; },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, removeAttribute() {},
  });
  const ctx = {
    console,
    Math: makeMath(random), Date, JSON, Array, Object, Number, String, Boolean, RegExp, Promise, Error, Map, Set, WeakMap, WeakSet,
    URL, URLSearchParams, Uint8Array, Uint8ClampedArray, Float32Array,
    performance: { now: () => 1234 },
    setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    requestAnimationFrame() { return 0; }, cancelAnimationFrame() {},
    innerWidth: args.width, innerHeight: args.height, devicePixelRatio: 1,
    visualViewport: { width: args.width, height: args.height, addEventListener() {}, removeEventListener() {} },
    navigator: { onLine: true, userAgent: 'bcbsdc-balance-simulator', maxTouchPoints: args.mobile ? 1 : 0, getGamepads: () => [] },
    location: { href: 'http://localhost/', hostname: 'localhost', origin: 'http://localhost', search: '' },
    history: { pushState() {}, replaceState() {} },
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    matchMedia: () => ({ matches: args.mobile, addEventListener() {}, removeEventListener() {} }),
    confirm: () => false,
    alert: () => undefined,
    open: () => null,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }), text: () => Promise.resolve('') }),
    Image: function Image() { this.complete = true; this.naturalWidth = 64; this.naturalHeight = 64; this.addEventListener = () => {}; this.removeEventListener = () => {}; this.decode = () => Promise.resolve(); },
    Audio: function Audio() { this.play = () => Promise.resolve(); this.pause = () => {}; this.load = () => {}; this.addEventListener = () => {}; this.removeEventListener = () => {}; },
    BCBSDCConsole: console,
    BCBSDCAudio: { playSFX() {}, playBossBGM() { return Promise.resolve(); }, setBgmTrack() { return Promise.resolve(); }, unlockFromUserGesture() { return Promise.resolve(); } },
    BCBSDC_API: { pingRun() { return Promise.resolve({ ok: true }); }, getApiStatus() { return { online: false }; } },
    BudBadges: { evaluate() {} },
    Player: { applyLocalReward() {}, applyLocalRunResult() {} },
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  ctx.document = {
    readyState: 'complete',
    baseURI: 'http://localhost/',
    body: { appendChild() {}, removeChild() {}, contains() { return false; }, classList: { add() {}, remove() {}, contains() { return false; } } },
    documentElement: { clientWidth: args.width, clientHeight: args.height, classList: { add() {}, remove() {} } },
    createElement(tag) {
      if (tag === 'canvas') return fakeCanvas();
      return {
        tagName: String(tag || '').toUpperCase(),
        style: {}, classList: { add() {}, remove() {}, contains() { return false; } },
        setAttribute() {}, removeAttribute() {}, appendChild() {}, removeChild() {}, remove() {},
        addEventListener() {}, removeEventListener() {}, load() {}, play() { return Promise.resolve(); }, pause() {},
        getContext: () => fakeCanvas().getContext(),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }),
        textContent: '', innerHTML: '', value: '', muted: true, defaultMuted: true, controls: false
      };
    },
    getElementById() { return fakeCanvas(); },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  return vm.createContext(ctx);
}

function loadScript(ctx, rel) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  vm.runInContext(code, ctx, { filename: rel });
}

function loadRuntime(ctx) {
  [
    'js/boot/globals.js',
    'js/core/constants.js',
    'js/config/config-build.js',
    'js/config/config-assets.js',
    'js/config/config-renderer.js',
    'js/data/device-data.js',
    'js/data/enemy-data.js',
    'js/data/drop-data.js',
    'js/data/weapon-data.js',
    'js/config/config-gameplay.js',
    'js/config/config-mobile.js',
    'js/data/boss-data.js',
    'js/config/config-bosses.js',
    'js/config/config-campaign.js',
    'js/config/config-ui.js',
    'js/config/config-audio.js',
    'js/config/config-debug.js',
    'js/config/config.js',
    'js/core/utils.js',
    'js/entities/enemies.js',
    'js/entities/drops.js',
    'js/entities/projectiles.js',
    'js/entities/bosses.js',
    'js/entities/drones.js',
    'js/systems/systems.js',
    'js/systems/scoring-system.js',
    'js/systems/level-system.js',
    'js/systems/spawn-profile.js',
    'js/systems/spawn-system.js',
    'js/systems/drop-system.js',
    'js/systems/enemy-system.js',
    'js/systems/combat-system.js',
    'js/systems/hotpaths/spawn-hotpath.js',
    'js/systems/hotpaths/drop-hotpath.js',
    'js/systems/hotpaths/combat-hotpath.js',
    'js/systems/weapon-system.js',
    'js/systems/drone-system.js',
    'js/systems/fx-system.js'
  ].forEach((rel) => loadScript(ctx, rel));
}

function createApp(ctx, args, runSeed) {
  const playRect = {
    x: Math.round(args.width * 0.06),
    y: Math.round(args.height * 0.08),
    w: Math.round(args.width * 0.88),
    h: Math.round(args.height * 0.82)
  };
  playRect.left = playRect.x;
  playRect.top = playRect.y;
  playRect.right = playRect.x + playRect.w;
  playRect.bottom = playRect.y + playRect.h;

  const app = {
    gameMode: 'arcade',
    gameplayStarted: true,
    state: { time: 0, pointerX: playRect.x + playRect.w * 0.5, hasPointerInput: true },
    input: { targetX: playRect.x + playRect.w * 0.5, velocity: 0, keys: {} },
    device: {
      isTouch: args.mobile,
      isMobile: args.mobile,
      isPortrait: args.height > args.width,
      isLandscape: args.width >= args.height,
      viewportW: args.width,
      viewportH: args.height,
      dpr: 1,
      screen: args.mobile ? 'mobile-portrait' : 'desktop'
    },
    renderer: { layoutWidth: args.width, layoutHeight: args.height },
    assets: {},
    net: { x: playRect.x + playRect.w * 0.5, y: playRect.y + playRect.h - 58, w: 112, h: 24, vx: 0, angle: 0, speed: 2200 },
    playRect,
    fx: { impacts: [], particles: [], shockwaves: [], floatTexts: [], flashes: [], trails: [], banners: [], skillChecks: [], fanGusts: [], screenShake: 0, chroma: 0, blur: 0 },
    combat: ctx.Systems.defaultCombatState(),
    run: ctx.Systems.defaultRunState()
  };

  app.run.active = true;
  app.run.paused = false;
  app.run.gameOver = false;
  app.run.level = args.level;
  app.run.difficulty = args.difficulty;
  app.run.nextLevelAt = Math.max(30, args.level * 30);
  app.run.mode = 'arcade';
  app.run.runSeed = runSeed;
  app.run.spawnProfile = {
    mode: 'arcade',
    profileType: 'arcade_dynamic_budget',
    budgetMode: 'dynamic_spawn_budget',
    seeded: true,
    seed: runSeed,
    spawnBudget: {}
  };
  app.combat.weaponLevel = args.weaponLevel;
  ctx.BCBSDCFxSystem?.ensureFx?.(app);
  for (const kind of args.drones) ctx.DroneSystem?.addDrone?.(app, kind);
  return app;
}

function isSafePositiveDrop(type) {
  return new Set(['bud', 'primeBud', 'goldenBud', 'crystalBud', 'dryBud', 'comboSpark', 'seedCache', 'terpShard', 'shield', 'medikit']).has(type || 'bud');
}

function updateCatchBot(app, dt, playRect, skill) {
  const drops = (app.combat.drops || []).filter((drop) => !drop.collected && isSafePositiveDrop(drop.type));
  const catchY = app.net.y - app.net.h * 0.5;
  const viable = drops
    .filter((drop) => drop.y > playRect.y - 20 && drop.y < catchY + 80)
    .sort((a, b) => Math.abs((a.y || 0) - catchY) - Math.abs((b.y || 0) - catchY));
  const target = viable[0] || drops.sort((a, b) => (b.y || 0) - (a.y || 0))[0];
  const targetX = target ? target.x : playRect.x + playRect.w * 0.5;
  const maxStep = (620 + skill * 1380) * dt;
  const dx = targetX - app.net.x;
  const step = Math.max(-maxStep, Math.min(maxStep, dx));
  const previousX = app.net.x;
  app.net.x = Math.max(playRect.x + app.net.w * 0.42, Math.min(playRect.x + playRect.w - app.net.w * 0.42, app.net.x + step));
  app.net.vx = (app.net.x - previousX) / Math.max(1 / 120, dt);
  app.input.targetX = app.net.x;
}

function simulateRun(args, index) {
  const seed = `${args.seed}:${index}`;
  const ctx = makeContext(seed, args);
  loadRuntime(ctx);
  const app = createApp(ctx, args, seed);
  const dt = 1 / 60;
  const frames = Math.ceil(args.duration / dt);
  const seenDrops = new Set();
  const seenEnemies = new Set();
  const seenFanGusts = new Set();
  let spawnedDrops = 0;
  let spawnedEnemies = 0;
  let maxDrops = 0;
  let maxEnemies = 0;
  let fanGusts = 0;
  let droneOverheatEvents = 0;
  let droneDestroyed = 0;
  const droneOverheated = new Set();
  const droneDead = new Set();
  const dropTypes = {};
  const enemyTypes = {};

  for (let frame = 0; frame < frames && !app.run.gameOver; frame += 1) {
    app.state.time += dt * 1000;
    updateCatchBot(app, dt, app.playRect, args.catchSkill);
    ctx.Systems.updateRun(app, dt, app.playRect);

    for (const drop of app.combat.drops || []) {
      if (!drop?.id || seenDrops.has(drop.id)) continue;
      seenDrops.add(drop.id);
      spawnedDrops += 1;
      dropTypes[drop.type || 'bud'] = (dropTypes[drop.type || 'bud'] || 0) + 1;
    }
    for (const enemy of app.combat.enemies || []) {
      if (!enemy?.id || seenEnemies.has(enemy.id)) continue;
      seenEnemies.add(enemy.id);
      spawnedEnemies += 1;
      enemyTypes[enemy.key || enemy.label || 'enemy'] = (enemyTypes[enemy.key || enemy.label || 'enemy'] || 0) + 1;
    }
    for (const gust of app.fx.fanGusts || []) {
      if (!gust?.id || seenFanGusts.has(gust.id)) continue;
      seenFanGusts.add(gust.id);
      fanGusts += 1;
    }
    for (const drone of app.combat.drones || []) {
      if (drone.overheated && !droneOverheated.has(drone.id)) {
        droneOverheated.add(drone.id);
        droneOverheatEvents += 1;
      }
      if ((drone.hp || 0) <= 0 && !droneDead.has(drone.id)) {
        droneDead.add(drone.id);
        droneDestroyed += 1;
      }
    }
    maxDrops = Math.max(maxDrops, (app.combat.drops || []).length);
    maxEnemies = Math.max(maxEnemies, (app.combat.enemies || []).length);
  }

  const activeDrops = (app.combat.drops || []).filter((drop) => !drop.collected).length;
  const missedDrops = Math.max(0, spawnedDrops - Number(app.run.dropsCollected || 0) - activeDrops);
  const droneSnapshot = (app.combat.drones || []).map((d) => ({
    kind: d.kind,
    hp: Number((d.hp || 0).toFixed(2)),
    battery: Number((d.battery || 0).toFixed(2)),
    heat: Number((d.heat || 0).toFixed(2)),
    overheated: d.overheated === true
  }));

  return {
    seed,
    duration: Number((app.run.elapsed || 0).toFixed(2)),
    level: app.run.level,
    difficulty: Number((app.run.difficulty || 0).toFixed(3)),
    score: Math.floor(app.run.scoreTotal || 0),
    buds: Math.floor(app.run.scoreBuds || 0),
    kills: Math.floor(app.run.scoreKills || 0),
    comboMax: Math.floor(app.run.comboMax || 0),
    lives: Math.floor(app.run.lives || 0),
    dropsCollected: Math.floor(app.run.dropsCollected || 0),
    spawnedDrops,
    missedDrops,
    spawnedEnemies,
    enemiesAlive: (app.combat.enemies || []).length,
    maxDrops,
    maxEnemies,
    fanGusts,
    droneOverheatEvents,
    droneDestroyed,
    dropTypes,
    enemyTypes,
    drones: droneSnapshot
  };
}

function aggregate(results) {
  const sum = (key) => results.reduce((acc, row) => acc + Number(row[key] || 0), 0);
  const avg = (key) => Number((sum(key) / Math.max(1, results.length)).toFixed(3));
  const totalDuration = Math.max(1, sum('duration'));
  const mergedDropTypes = {};
  const mergedEnemyTypes = {};
  for (const row of results) {
    for (const [key, value] of Object.entries(row.dropTypes || {})) mergedDropTypes[key] = (mergedDropTypes[key] || 0) + value;
    for (const [key, value] of Object.entries(row.enemyTypes || {})) mergedEnemyTypes[key] = (mergedEnemyTypes[key] || 0) + value;
  }
  return {
    runs: results.length,
    avgScore: avg('score'),
    avgBuds: avg('buds'),
    avgKills: avg('kills'),
    avgComboMax: avg('comboMax'),
    avgDropsCollected: avg('dropsCollected'),
    avgSpawnedDrops: avg('spawnedDrops'),
    avgMissedDrops: avg('missedDrops'),
    avgSpawnedEnemies: avg('spawnedEnemies'),
    avgMaxDrops: avg('maxDrops'),
    avgMaxEnemies: avg('maxEnemies'),
    avgFanGusts: avg('fanGusts'),
    fanGustsTotal: sum('fanGusts'),
    dropsPerMinute: Number((sum('spawnedDrops') / totalDuration * 60).toFixed(3)),
    enemiesPerMinute: Number((sum('spawnedEnemies') / totalDuration * 60).toFixed(3)),
    budsPerMinute: Number((sum('buds') / totalDuration * 60).toFixed(3)),
    killsPerMinute: Number((sum('kills') / totalDuration * 60).toFixed(3)),
    droneOverheatEvents: sum('droneOverheatEvents'),
    droneDestroyed: sum('droneDestroyed'),
    dropTypes: mergedDropTypes,
    enemyTypes: mergedEnemyTypes
  };
}

function formatTop(map, limit = 8) {
  return Object.entries(map || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, value]) => `${key}:${value}`)
    .join(', ') || '-';
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const results = Array.from({ length: args.runs }, (_, i) => simulateRun(args, i + 1));
  const summary = aggregate(results);
  const report = { args, summary, results };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('BCBSDC Balance Simulator');
  console.log(`Version: ${results.length ? 'runtime-loaded' : 'n/a'} | Runs: ${args.runs} | Duration: ${args.duration}s | Seed: ${args.seed}`);
  console.log(`Start: level=${args.level}, difficulty=${args.difficulty}, mobile=${args.mobile}, catchSkill=${args.catchSkill}, drones=${args.drones.join(',') || '-'}`);
  console.log('');
  console.log('Aggregat');
  console.log(`  Score avg: ${summary.avgScore} | Buds avg: ${summary.avgBuds} | Kills avg: ${summary.avgKills} | ComboMax avg: ${summary.avgComboMax}`);
  console.log(`  Drops/min: ${summary.dropsPerMinute} | Buds/min: ${summary.budsPerMinute} | Enemies/min: ${summary.enemiesPerMinute} | Kills/min: ${summary.killsPerMinute}`);
  console.log(`  MaxDrops avg: ${summary.avgMaxDrops} | MaxEnemies avg: ${summary.avgMaxEnemies} | MissedDrops avg: ${summary.avgMissedDrops} | FanGusts avg: ${summary.avgFanGusts}`);
  console.log(`  Drone overheat events: ${summary.droneOverheatEvents} | Drone destroyed: ${summary.droneDestroyed}`);
  console.log(`  Top drops: ${formatTop(summary.dropTypes)}`);
  console.log(`  Top enemies: ${formatTop(summary.enemyTypes)}`);
  console.log('');
  console.log('Runs');
  for (const row of results) {
    console.log(`  ${row.seed}: score=${row.score}, buds=${row.buds}, kills=${row.kills}, drops=${row.spawnedDrops}/${row.dropsCollected}, enemies=${row.spawnedEnemies}, level=${row.level}, drones=${JSON.stringify(row.drones)}`);
  }
}

main();
