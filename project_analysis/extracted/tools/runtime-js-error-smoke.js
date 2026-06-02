#!/usr/bin/env node
/**
 * Runtime JS Error Smoke
 * -----------------------------------------------------------------------------
 * Lädt die Script-Reihenfolge aus index.html und index.debug.html in einem
 * Browser-ähnlichen VM-Kontext und rendert die kritischen Split-Pfade direkt.
 * Ziel: ReferenceErrors aus zerlegten GFX/UI/Daily/FX-Modulen finden, die ein
 * reiner Load- oder Syntax-Smoke nicht auslöst.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const { scriptsFromHtml: resolveBootScriptsFromHtml } = require('./boot-script-list');

function scriptsFrom(htmlFile) {
  return resolveBootScriptsFromHtml(root, htmlFile);
}

function makeFake2d(canvasRef) {
  const state = {};
  const ctx = {
    canvas: canvasRef,
    save(){}, restore(){},
    setTransform(){}, resetTransform(){}, transform(){},
    translate(){}, scale(){}, rotate(){},
    clearRect(){}, fillRect(){}, strokeRect(){}, drawImage(){},
    beginPath(){}, closePath(){}, moveTo(){}, lineTo(){},
    quadraticCurveTo(){}, bezierCurveTo(){}, arc(){}, arcTo(){}, ellipse(){}, rect(){},
    fill(){}, stroke(){}, clip(){},
    fillText(){}, strokeText(){},
    setLineDash(){}, getLineDash(){ return []; },
    putImageData(){}, getImageData(){ return { data: new Uint8ClampedArray(4) }; },
    measureText(text){ return { width: String(text || '').length * 8, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 }; },
    createLinearGradient(){ return { addColorStop(){} }; },
    createRadialGradient(){ return { addColorStop(){} }; },
    createPattern(){ return {}; },
    isPointInPath(){ return false; },
    roundRect(x, y, w, h, r) {
      this.rect(x, y, w, h);
      return this;
    },
  };
  for (const prop of [
    'fillStyle','strokeStyle','font','textAlign','textBaseline','globalAlpha',
    'lineWidth','filter','globalCompositeOperation','shadowColor','shadowBlur',
    'shadowOffsetX','shadowOffsetY','lineCap','lineJoin','miterLimit'
  ]) {
    Object.defineProperty(ctx, prop, {
      get(){ return state[prop]; },
      set(value){ state[prop] = value; },
      configurable: true
    });
  }
  return ctx;
}

function makeCanvas(width = 960, height = 600) {
  const canvas = {
    width,
    height,
    clientWidth: width,
    clientHeight: height,
    style: {},
    tabIndex: 0,
    getContext(type) {
      if (!this._ctx) this._ctx = makeFake2d(this);
      return this._ctx;
    },
    getBoundingClientRect() { return { left: 0, top: 0, width: this.clientWidth, height: this.clientHeight }; },
    addEventListener(){}, removeEventListener(){}, focus(){}, blur(){}, setPointerCapture(){}, releasePointerCapture(){},
    toDataURL(){ return 'data:image/png;base64,'; }
  };
  canvas._ctx = makeFake2d(canvas);
  return canvas;
}

function makeContext(width = 960, height = 600) {
  const listeners = {};
  const mainCanvas = makeCanvas(width, height);
  const storage = () => ({
    _s: {},
    getItem(k){ return Object.prototype.hasOwnProperty.call(this._s, k) ? this._s[k] : null; },
    setItem(k, v){ this._s[k] = String(v); },
    removeItem(k){ delete this._s[k]; },
    clear(){ this._s = {}; }
  });

  const ctx = {
    console,
    Math, Date, JSON, Array, Object, Number, String, Boolean, RegExp, Promise, Error, Map, Set, WeakMap, WeakSet,
    URL, URLSearchParams, Uint8ClampedArray,
    performance: { now: () => 1234 },
    setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){},
    requestAnimationFrame: () => 0, cancelAnimationFrame(){},
    innerWidth: width, innerHeight: height, devicePixelRatio: 1,
    visualViewport: { width, height, addEventListener(){}, removeEventListener(){} },
    navigator: { onLine: true, userAgent: 'node-runtime-js-error-smoke', maxTouchPoints: 1, getGamepads: () => [] },
    location: { href: 'http://localhost/', hostname: 'localhost', origin: 'http://localhost', search: '', assign(){}, reload(){} },
    history: { pushState(){}, replaceState(){} },
    localStorage: storage(),
    sessionStorage: storage(),
    addEventListener(type, fn){ (listeners[type] ||= []).push(fn); },
    removeEventListener(type, fn){ if (!listeners[type]) return; listeners[type] = listeners[type].filter((item) => item !== fn); },
    dispatchEvent(evt){ for (const fn of listeners[evt.type] || []) fn(evt); },
    confirm: () => false,
    alert: () => undefined,
    open: () => null,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }), text: () => Promise.resolve('') }),
    Image: function Image(){ this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; this.addEventListener = () => {}; this.removeEventListener = () => {}; },
    Audio: function Audio(){ this.play = () => Promise.resolve(); this.pause = () => {}; this.load = () => {}; this.addEventListener = () => {}; this.removeEventListener = () => {}; },
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  ctx.document = {
    readyState: 'complete',
    body: { appendChild(){}, removeChild(){}, contains(){ return false; }, classList: { add(){}, remove(){}, contains(){ return false; } } },
    documentElement: { requestFullscreen: () => Promise.resolve(), classList: { add(){}, remove(){}, contains(){ return false; } } },
    fullscreenElement: null,
    createElement(tag) {
      if (tag === 'canvas') return makeCanvas(width, height);
      return {
        tagName: String(tag || '').toUpperCase(), style: {}, classList: { add(){}, remove(){}, contains(){ return false; } },
        setAttribute(){}, removeAttribute(){}, appendChild(){}, removeChild(){}, remove(){},
        addEventListener(){}, removeEventListener(){}, focus(){}, blur(){}, setSelectionRange(){},
        value: '', textContent: '', innerHTML: '', checked: false,
        getContext: () => makeFake2d(makeCanvas(width, height)),
        getBoundingClientRect: () => ({ left:0, top:0, width:0, height:0 }),
        play: () => Promise.resolve(), pause(){}, load(){},
      };
    },
    getElementById(id){ return id === 'gameCanvas' ? mainCanvas : null; },
    querySelector(){ return null; }, querySelectorAll(){ return []; },
    addEventListener(){}, removeEventListener(){},
  };
  ctx.OffscreenCanvas = function OffscreenCanvas(w, h) { return makeCanvas(w, h); };
  return vm.createContext(ctx);
}

function loadScripts(htmlFile) {
  const scripts = scriptsFrom(htmlFile);
  const ctx = makeContext();
  for (const rel of scripts) {
    const code = fs.readFileSync(path.join(root, rel), 'utf8');
    try {
      vm.runInContext(code, ctx, { filename: rel });
    } catch (err) {
      throw new Error(`${htmlFile} load failed at ${rel}: ${err.stack || err}`);
    }
  }
  return { ctx, scripts };
}

function ensureApp(ctx) {
  const canvas = ctx.document.getElementById('gameCanvas');
  const drawCtx = canvas.getContext('2d');
  drawCtx.canvas = canvas;
  const renderer = typeof ctx.Renderer === 'function' ? new ctx.Renderer(canvas) : null;
  const app = typeof ctx.createBCBSDCAppState === 'function'
    ? ctx.createBCBSDCAppState()
    : { state: {}, menu: {}, ui: {}, run: {}, fx: {}, combat: {}, net: {} };
  app.renderer = renderer || app.renderer || { lastOverlayRect: { x: 0, y: 0, w: 960, h: 600 } };
  app.state = Object.assign({ time: 1234, dt: 0.016 }, app.state || {});
  app.menu = Object.assign({ selectedMain: '', activeSubmenu: 'play' }, app.menu || {});
  app.ui = Object.assign({ scroll: {}, backButton: { x: 30, y: 540, w: 132, h: 44 } }, app.ui || {});
  app.run = Object.assign({ active: true, lives: 3, level: 2, score: 12345 }, app.run || {});
  app.net = Object.assign({ x: 480, y: 525, w: 90, h: 42 }, app.net || {});
  app.playRect = { x: 0, y: 0, w: 960, h: 600 };
  app.combat = Object.assign({ activeBuffs: { vacMag: 1 }, projectiles: [] }, app.combat || {});
  app.fx = Object.assign({
    trails: [{ points: [{ x: 20, y: 20 }, { x: 80, y: 42 }, { x: 140, y: 35 }], life: 0.7, color: '#00E5FF', width: 2 }],
    shockwaves: [{ x: 220, y: 220, r: 42, life: 0.5, width: 3, color: '#ffffff' }],
    ripples: [{ x: 180, y: 260, r: 22, life: 0.8, color: '#39ff14' }],
    impacts: [{ x: 260, y: 240, r: 24, shards: 5, life: 0.8, color: '#00E5FF' }],
    particles: [{ x: 300, y: 280, vx: 0, vy: 0, life: 0.7, size: 5, color: '#ffffff' }],
    floatTexts: [{ text: '+420', icon: '★', x: 460, y: 210, life: 1, size: 18, accentA: '#00E5FF', accentB: '#FF2AD4' }],
    flashes: [{ alpha: 0.12, color: 'rgba(255,255,255,0.4)', blend: 'screen' }],
    banners: [{ text: 'SMOKE', x: 0.5, y: 0.2, alpha: 1, scale: 1, duration: 1000, age: 100, glow: '#ff7a00' }],
    skillChecks: [{ text: 'PERFECT', x: 0.5, y: 0.38, alpha: 1, scale: 1, size: 24, glow: '#39ff14' }],
    pestVignette: 0.2,
    damageVignette: 0.1,
    fanGusts: []
  }, app.fx || {});
  app.drops = app.drops || [{ x: 120, y: 120, r: 12, size: 22, type: 'bud', key: 'bud', life: 1 }];
  app.enemies = app.enemies || [{ x: 340, y: 180, r: 18, size: 28, key: 'gnat', label: 'Gnat', hp: 1, maxHp: 1 }];
  app.drones = app.drones || [{ x: 430, y: 450, type: 'atk', life: 1, phase: 0 }];
  if (renderer?.resize) renderer.resize(app);
  if (ctx.UI?.updateLayout) ctx.UI.updateLayout(960, 600, app);
  return { app, renderer, canvas, drawCtx };
}

function exerciseRuntime(ctx, label) {
  const { app, renderer, drawCtx } = ensureApp(ctx);
  const calls = [];
  const check = (name, fn) => {
    try { fn(); calls.push(name); }
    catch (err) { throw new Error(`${label} runtime call failed: ${name}: ${err.stack || err}`); }
  };

  if (!ctx.BudGfx) throw new Error(`${label}: BudGfx not registered`);
  if (!ctx.BudGfxInfo) throw new Error(`${label}: BudGfxInfo not registered`);

  for (const selectedMain of ['credits', 'scores', 'shop', 'tutorial']) {
    check(`drawMenuInfoScreen:${selectedMain}`, () => {
      app.menu.selectedMain = selectedMain;
      ctx.BudGfx.drawMenuInfoScreen(drawCtx, app);
    });
  }

  const catalog = ctx.BudGfxScreenParts?.getTutorialCatalog?.(app) || [];
  if (catalog[0]) {
    check('drawTutorialDetailPopup', () => {
      app.ui.tutorialDetailPopup = { entry: catalog[0], openedAt: 0 };
      ctx.BudGfx.drawTutorialDetailPopup(drawCtx, app);
      app.ui.tutorialDetailPopup = null;
    });
  }

  for (const selectedMain of ['avsetup', 'controls', 'gamepad_select']) {
    check(`drawSettingsScreen:${selectedMain}`, () => {
      app.menu.selectedMain = selectedMain;
      ctx.BudGfx.drawSettingsScreen(drawCtx, app);
    });
  }

  for (const selectedMain of ['daily_spin', 'daily_quests', 'daily_budsorter', 'daily_terpmatch', 'daily_pesttrapper']) {
    check(`drawDailyInfoScreen:${selectedMain}`, () => {
      app.menu.selectedMain = selectedMain;
      ctx.BudGfx.drawDailyInfoScreen(drawCtx, app);
    });
  }

  check('drawFxUnder', () => ctx.BudGfx.drawFxUnder(drawCtx, app));
  check('drawFxOver', () => ctx.BudGfx.drawFxOver(drawCtx, app));
  check('drawProjectiles', () => ctx.BudGfx.drawProjectiles(drawCtx, app));
  check('drawDrops', () => ctx.BudGfx.drawDrops(drawCtx, app));
  check('drawEnemies', () => ctx.BudGfx.drawEnemies(drawCtx, app));
  check('drawDrones', () => ctx.BudGfx.drawDrones(drawCtx, app));
  check('drawPlayerPod', () => ctx.BudGfx.drawPlayerPod(drawCtx, app));

  if (ctx.BudAmbientFX) {
    check('BudAmbientFX.updateAmbient', () => ctx.BudAmbientFX.updateAmbient(0.016, 960, 600, { active: true }));
    check('BudAmbientFX.drawAmbient', () => ctx.BudAmbientFX.drawAmbient(drawCtx, 960, 600, { active: true }));
    check('BudAmbientFX.drawMenuIdleFx', () => ctx.BudAmbientFX.drawMenuIdleFx(drawCtx, 960, 600, 0.016));
  }

  if (renderer?.render) {
    check('Renderer.render:title', () => {
      app.scene = ctx.Scenes?.TITLE || 'title';
      app.menu.selectedMain = 'shop';
      renderer.render(app);
    });
  }
  return calls.length;
}

let totalCalls = 0;
for (const htmlFile of ['index.html', 'index.debug.html']) {
  const { ctx, scripts } = loadScripts(htmlFile);
  const calls = exerciseRuntime(ctx, htmlFile);
  totalCalls += calls;
  console.log(`runtime-js-error-smoke ${htmlFile} ok ${scripts.length} scripts / ${calls} runtime calls`);
}
console.log(`runtime-js-error-smoke ok ${totalCalls} runtime calls`);
