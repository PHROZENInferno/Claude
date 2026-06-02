#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { read, concat, dataFiles, gameFiles } = require('./refactor-paths');

const root = path.resolve(__dirname, '..');
const { scriptsFromHtml: resolveBootScriptsFromHtml } = require('./boot-script-list');
function scriptsFromHtml(htmlFile = 'index.html') {
  return resolveBootScriptsFromHtml(root, htmlFile);
}
const scriptsFrom = (file) => scriptsFromHtml(file);
const indexScripts = scriptsFrom('index.html');
const debugScripts = scriptsFrom('index.debug.html');
const pos = (list, rel) => list.indexOf(rel);

function mustExist(rel) { assert(fs.existsSync(path.join(root, rel)), `${rel} missing`); }
function mustContain(rel, pattern, label = pattern) { const txt = read(root, rel); assert(pattern.test(txt), `${rel} must contain ${label}`); }
function lineCount(rel) { return read(root, rel).split(/\r?\n/).length; }

// Version sync.
mustContain('js/config/config-build.js', /VERSION:\s*"1\.9\.8"/, 'VERSION 1.9.8');
mustContain('js/config/config-build.js', /CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/, 'CLIENT_VERSION BCBSDC2-1.9.8');
mustContain('server/config.php', /'api_version'\s*=>\s*bcbsdc_app_version\(\)/, 'dynamic api_version helper');
mustContain('server/config.php', /'client_version_min_submit'\s*=>\s*bcbsdc_client_version\(\)/, 'dynamic client_version_min_submit helper');
mustContain('index.php', /bcbsdc_asset_version\(BCBSDC_DEBUG\)/, 'dynamic cacheBust helper');

// Daily split and load order.
const dailyFiles = [
  'js/game/daily-core.js',
  'js/game/daily-spin.js',
  'js/game/daily-pesttrapper.js',
  'js/game/daily-sorter.js',
  'js/game/daily-terpmatch.js',
  'js/game/daily-render.js',
  'js/game/daily-router.js',
  'js/game/daily-mode.js'
];
for (const rel of dailyFiles) {
  mustExist(rel);
  assert(indexScripts.includes(rel), `index.html must load ${rel}`);
  assert(debugScripts.includes(rel), `index.debug.html must load ${rel}`);
}
assert(pos(indexScripts, 'js/data/daily-data.js') < pos(indexScripts, 'js/game/daily-core.js'), 'daily-data must load before daily-core');
assert(pos(indexScripts, 'js/game/daily-core.js') < pos(indexScripts, 'js/game/daily-spin.js'), 'daily-core before feature modules');
assert(pos(indexScripts, 'js/game/daily-terpmatch.js') < pos(indexScripts, 'js/game/daily-render.js'), 'feature render helpers before daily-render');
assert(pos(indexScripts, 'js/game/daily-render.js') < pos(indexScripts, 'js/game/daily-router.js'), 'daily-render before router');
assert(pos(indexScripts, 'js/game/daily-router.js') < pos(indexScripts, 'js/game/daily-mode.js'), 'router before facade');
assert(lineCount('js/game/daily-mode.js') < 80, 'daily-mode.js must remain a facade');

// 1.3.5 gameplay/performance modules and load order.
for (const rel of [
  'js/data/boss-data.js',
  'js/render/sprite-atlas.js',
  'js/render/render-profiler.js',
  'js/ui/mobile-dialog-checker.js'
]) {
  mustExist(rel);
  assert(indexScripts.includes(rel), `index.html must load ${rel}`);
  assert(debugScripts.includes(rel), `index.debug.html must load ${rel}`);
}
assert(pos(indexScripts, 'js/data/boss-data.js') < pos(indexScripts, 'js/config/config-bosses.js'), 'boss-data before config-bosses');
assert(pos(indexScripts, 'js/render/sprite-atlas.js') < pos(indexScripts, 'js/render/render-pipeline.js'), 'sprite atlas before render pipeline');
assert(pos(indexScripts, 'js/render/render-profiler.js') < pos(indexScripts, 'js/render/render-pipeline.js'), 'render profiler before render pipeline');
assert(pos(indexScripts, 'js/ui/mobile-dialog-checker.js') < pos(indexScripts, 'js/ui/layout.js'), 'mobile dialog checker before layout');
assert(!indexScripts.includes('js/debug/debug-profiler.js'), 'debug-profiler must not load in production index.html');
assert(debugScripts.includes('js/debug/debug-profiler.js'), 'debug-profiler must remain in index.debug.html');
mustContain('js/data/daily-data.js', /DAILY_BALANCE_VERSION[\s\S]*daily-reward-curve-v1\.3\.5/, 'daily reward curve version');
mustContain('server/daily_balance.php', /bc_daily_normalize_reward_for_profile/, 'server daily normalization');
mustContain('server/anticheat.php', /bc_normalize_campaign_mission_state[\s\S]*missionStateUsed/, 'campaign mission-state validation');
mustContain('js/data/boss-data.js', /BOSS_BALANCE_VERSION[\s\S]*balanceComment/, 'boss balance comments');
mustContain('js/data/enemy-data.js', /ENEMY_BALANCE_VERSION[\s\S]*balanceComment/, 'enemy balance comments');
mustContain('js/boot/preload.js', /critical-core-deferred-queue[\s\S]*loadPhase[\s\S]*startDeferred/, 'critical/core/deferred queue');
mustContain('js/audio/sfx.js', /decodeAudioData[\s\S]*yieldFrame|yieldFrame[\s\S]*decodeAudioData/, 'audio decode frame yielding');
for (const old of ['daily-persistence.js', 'daily-rewards.js', 'daily-ui.js']) {
  assert(!indexScripts.some((rel) => rel.includes(old)), `${old} must not be referenced by index.html`);
  assert(!read(root, 'tools/refactor-paths.js').includes(old), `${old} must not be referenced by refactor-paths.js`);
}

// Entity factories and system usage.
const entityExpectations = [
  ['js/entities/enemies.js', /window\.BCBSDCEnemies\s*=\s*Object\.freeze/, /createFromType/],
  ['js/entities/drops.js', /window\.BCBSDCDrops\s*=\s*Object\.freeze/, /create\(/],
  ['js/entities/projectiles.js', /window\.BCBSDCProjectiles\s*=\s*Object\.freeze/, /create\(/],
  ['js/entities/drones.js', /window\.BCBSDCDrones\s*=\s*Object\.freeze/, /create\(/],
  ['js/entities/bosses.js', /window\.BCBSDCBosses\s*=\s*Object\.freeze/, /create\(/],
  ['js/entities/particles.js', /window\.BCBSDCParticles\s*=\s*Object\.freeze/, /createParticle/],
];
for (const [rel, exportPattern, createPattern] of entityExpectations) {
  mustContain(rel, exportPattern, 'entity export');
  mustContain(rel, createPattern, 'factory method');
}
mustContain('js/systems/spawn-system.js', /BCBSDCEnemies[\s\S]*createFromType/, 'enemy factory usage');
mustContain('js/systems/spawn-system.js', /BCBSDCDrops[\s\S]*create/, 'drop factory usage');
mustContain('js/systems/spawn-system.js', /BCBSDCBosses[\s\S]*create/, 'boss factory usage');
mustContain('js/systems/combat-system.js', /BCBSDCProjectiles[\s\S]*create/, 'projectile factory usage');
mustContain('js/systems/drone-system.js', /BCBSDCDrones[\s\S]*create/, 'drone factory usage');
mustContain('js/systems/fx-system.js', /BCBSDCParticles\./, 'particle factory usage');

// Documentation is consolidated to durable base files.
const docs = ['CHANGELOG.md','ARCHITECTURE.md','GAMEPLAY.md','SECURITY.md','API.md','INSTALLATION.md','PRELOAD_AND_ASSETS.md','OPTIMIZATION_AUDIT.md','RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md','DOCUMENTATION_AUDIT.md','PROJECT_FILE_INVENTORY.md','BCBSDC2_0.0502_Spielsystem_Einzellisten.fods'];
const docFiles = fs.readdirSync(path.join(root, 'docs')).filter((name) => fs.statSync(path.join(root, 'docs', name)).isFile()).sort();
assert.deepStrictEqual(docFiles, docs.slice().sort(), 'docs/ must contain consolidated base docs, diagnostics docs, audit/inventory docs plus the FODS overview');
mustContain('docs/BCBSDC2_0.0502_Spielsystem_Einzellisten.fods', /Revision_1_3_4/, 'FODS revision 1.3.4 hotfix');
mustContain('docs/BCBSDC2_0.0502_Spielsystem_Einzellisten.fods', /Projektuebersicht_1_3_4/, 'FODS project overview 1.3.4');
mustContain('docs/CHANGELOG.md', /1\.3\.4[\s\S]*Gameplay-Flow|1\.3\.4[\s\S]*COLLECT ALL[\s\S]*COMBO x10/, 'Phase 8.3 changelog');
mustContain('docs/ARCHITECTURE.md', /Entity\/System-Abgrenzung/, 'entity/system architecture');
mustContain('docs/PRELOAD_AND_ASSETS.md', /criticalIntro[\s\S]*loadingBarCore[\s\S]*deferredGameplay/, 'preload phases');
mustContain('docs/SECURITY.md', /Asset-Verschlüsselung[\s\S]*nicht realistisch|Asset-Verschlüsselung[\s\S]*nicht primär/, 'asset encryption guidance');
mustContain('docs/API.md', /\/api\/runs\/start[\s\S]*\/api\/highscores\/submit/, 'backend endpoints');
mustContain('docs/INSTALLATION.md', /server\/install-check\.php[\s\S]*000_install_all\.sql/, 'install files');
mustContain('docs/OPTIMIZATION_AUDIT.md', /drop-system\.js[\s\S]*spawn-system\.js[\s\S]*server\/sql_runtime\.php/, 'optimization targets');

// Backend / SQL install assets.
mustExist('server/install-check.php');
mustExist('server/config.local.example.php');
mustExist('sql/000_install_all.sql');
mustExist('sql/.gitignore');
assert(!fs.existsSync(path.join(root, 'sql/.gitignoe')), 'typo sql/.gitignoe must be removed');
mustContain('sql/README.md', /000_install_all\.sql[\s\S]*001_create_schema\.sql/, 'sql install order');
mustContain('.env.example', /BCBSDC_SERVER_SECRET[\s\S]*BCBSDC_STORAGE_DRIVER/, 'env example');

// Preload namespace exists.
mustContain('js/boot/preload.js', /criticalIntro[\s\S]*loadingBarCore[\s\S]*deferredGameplay/, 'preload plan');

// Minimal VM load check for Daily facade.
function makeContext() {
  const listeners = {};
  const fake2d = { setTransform(){}, fillRect(){}, strokeRect(){}, clearRect(){}, drawImage(){}, save(){}, restore(){}, beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, arc(){}, ellipse(){}, fill(){}, stroke(){}, fillText(){}, strokeText(){}, rect(){}, clip(){}, roundRect(){}, translate(){}, scale(){}, rotate(){}, setLineDash(){}, measureText(t){ return { width: String(t).length * 8 }; }, createLinearGradient(){ return { addColorStop(){} }; }, createRadialGradient(){ return { addColorStop(){} }; }, createPattern(){ return {}; } };
  function fakeCanvas(){ return { width:960, height:600, clientWidth:960, clientHeight:600, style:{}, getContext: () => fake2d, getBoundingClientRect: () => ({ left:0, top:0, width:960, height:600 }), addEventListener(){}, removeEventListener(){}, focus(){} }; }
  const ctx = {
    console, Math, Date, JSON, Array, Object, Number, String, Boolean, RegExp, Promise, Error, Map, Set, WeakMap, WeakSet, URLSearchParams,
    performance: { now: () => 0 },
    setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, requestAnimationFrame: () => 0, cancelAnimationFrame(){},
    innerWidth: 960, innerHeight: 600, devicePixelRatio: 1,
    navigator: { onLine: true, userAgent: 'node-smoke', maxTouchPoints: 0, getGamepads: () => [] },
    location: { href:'http://localhost/', hostname:'localhost', search:'', assign(){}, reload(){} },
    localStorage: { _s:{}, getItem(k){return this._s[k]??null}, setItem(k,v){this._s[k]=String(v)}, removeItem(k){delete this._s[k]} },
    sessionStorage: { _s:{}, getItem(k){return this._s[k]??null}, setItem(k,v){this._s[k]=String(v)}, removeItem(k){delete this._s[k]} },
    addEventListener(type, fn){ (listeners[type] ||= []).push(fn); }, removeEventListener(){}, dispatchEvent(evt){ for (const fn of listeners[evt.type] || []) fn(evt); },
    Image: function Image(){ this.complete=false; this.naturalWidth=0; this.naturalHeight=0; this.addEventListener=()=>{}; this.removeEventListener=()=>{}; },
    Audio: function Audio(){ this.play=()=>Promise.resolve(); this.pause=()=>{}; this.addEventListener=()=>{}; },
  };
  ctx.window = ctx;
  ctx.document = { readyState:'complete', body:{ appendChild(){}, contains(){ return false; } }, documentElement:{}, createElement(tag){ return tag === 'canvas' ? fakeCanvas() : { style:{}, setAttribute(){}, appendChild(){}, remove(){}, addEventListener(){}, removeEventListener(){}, focus(){}, blur(){}, getContext:()=>fake2d, play:()=>Promise.resolve(), pause(){}, load(){} }; }, getElementById(id){ return id === 'gameCanvas' ? fakeCanvas() : null; }, addEventListener(){}, removeEventListener(){} };
  ctx.globalThis = ctx;
  return vm.createContext(ctx);
}
const ctx = makeContext();
for (const rel of indexScripts) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  try { vm.runInContext(code, ctx, { filename: rel }); }
  catch (err) { console.error(`VM load failed at ${rel}`); console.error(err.stack || err); process.exit(1); }
}
assert(ctx.CONFIG && ctx.CONFIG.VERSION === '1.9.8', 'CONFIG.VERSION must load as 1.9.8');
assert(ctx.BudDaily && typeof ctx.BudDaily.open === 'function', 'BudDaily facade must be live');
assert(ctx.BCBSDCDailyCore && typeof ctx.BCBSDCDailyCore.renderSpin === 'function', 'Daily feature functions must register');
assert(ctx.BCBSDCEnemies && typeof ctx.BCBSDCEnemies.createFromType === 'function', 'Enemy entity API must be live');
assert(ctx.BCBSDCProjectiles && typeof ctx.BCBSDCProjectiles.create === 'function', 'Projectile entity API must be live');
assert(ctx.BCB?.boot?.preload?.strategy === 'critical-core-deferred-queue', 'preload queue must be live');

// Hub-Screen-Regression: split-local helper calls must be bound through BudGfxScreenParts.
const drawCtx = ctx.document.getElementById('gameCanvas').getContext('2d');
drawCtx.canvas = ctx.document.getElementById('gameCanvas');
for (const selectedMain of ['credits', 'scores', 'shop', 'tutorial']) {
  const app = { menu: { selectedMain }, ui: { backButton: { x: 20, y: 540, w: 140, h: 44 }, scroll: {} }, build: {} };
  try { ctx.BudGfx.drawMenuInfoScreen(drawCtx, app); }
  catch (err) { throw new Error(`Hub screen ${selectedMain} failed: ${err.stack || err}`); }
}

// FX-Regression: drawFxOver/drawFxUnder must not rely on split-local helper names.
const fxApp = {
  state: { time: 1234 },
  run: { active: true, lives: 3 },
  net: { x: 480, y: 525 },
  playRect: { x: 0, y: 0, w: 960, h: 600 },
  renderer: { lastOverlayRect: { x: 0, y: 0, w: 960, h: 600 } },
  combat: { activeBuffs: { vacMag: 1 }, projectiles: [] },
  fx: {
    trails: [{ points: [{ x: 10, y: 10 }, { x: 80, y: 22 }], life: 0.8, color: '#00E5FF', width: 2 }],
    shockwaves: [{ x: 220, y: 220, r: 32, life: 0.7, color: '#ffffff', width: 3 }],
    ripples: [{ x: 210, y: 250, r: 20, life: 0.7, color: '#39ff14' }],
    impacts: [{ x: 250, y: 260, r: 24, shards: 5, life: 0.8, color: '#00E5FF' }],
    particles: [{ x: 320, y: 260, life: 0.8, size: 5, color: '#ffffff' }],
    floatTexts: [{ text: '+10', x: 420, y: 210, life: 1, size: 18 }],
    flashes: [{ alpha: 0.12, color: 'rgba(255,255,255,0.5)', blend: 'screen' }],
    banners: [{ text: 'SMOKE', x: 0.5, y: 0.2, alpha: 1, scale: 1, duration: 1000, age: 100 }],
    skillChecks: [{ text: 'PERFECT', x: 0.5, y: 0.38, alpha: 1, scale: 1, size: 24 }]
  }
};
try { ctx.BudGfx.drawFxUnder(drawCtx, fxApp); }
catch (err) { throw new Error(`drawFxUnder failed: ${err.stack || err}`); }
try { ctx.BudGfx.drawFxOver(drawCtx, fxApp); }
catch (err) { throw new Error(`drawFxOver failed: ${err.stack || err}`); }

console.log(`phase8-docs-daily-backend-smoke ok ${indexScripts.length} scripts / debug ${debugScripts.length} scripts`);

/* Source baseline: 1.4.9 */
