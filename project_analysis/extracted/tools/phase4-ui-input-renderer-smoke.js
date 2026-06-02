#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const { scriptsFromHtml: resolveBootScriptsFromHtml } = require('./boot-script-list');
function scriptsFromHtml(htmlFile = 'index.html') {
  return resolveBootScriptsFromHtml(root, htmlFile);
}
const scripts = scriptsFromHtml('index.html');
function makeContext() {
  const listeners = {};
  const fake2d = {
    setTransform(){}, fillRect(){}, clearRect(){}, drawImage(){}, save(){}, restore(){}, beginPath(){}, closePath(){}, moveTo(){}, lineTo(){}, quadraticCurveTo(){}, bezierCurveTo(){}, arc(){}, ellipse(){}, fill(){}, stroke(){}, fillText(){}, strokeText(){}, rect(){}, clip(){}, roundRect(){}, translate(){}, scale(){}, rotate(){}, setLineDash(){}, putImageData(){}, getImageData(){ return { data: new Uint8ClampedArray(4) }; },
    measureText(t){ return { width: String(t).length * 8 }; },
    createLinearGradient(){ return { addColorStop(){} }; },
    createRadialGradient(){ return { addColorStop(){} }; },
    set fillStyle(v){}, set strokeStyle(v){}, set font(v){}, set textAlign(v){}, set textBaseline(v){}, set globalAlpha(v){}, set lineWidth(v){}, set filter(v){}, set globalCompositeOperation(v){},
  };
  function fakeCanvas(){
    return { width:960, height:600, clientWidth:960, clientHeight:600, style:{}, tabIndex:0,
      getContext: () => fake2d,
      getBoundingClientRect: () => ({ left:0, top:0, width:960, height:600 }),
      addEventListener(){}, removeEventListener(){}, focus(){}, setPointerCapture(){},
    };
  }
  const ctx = {
    console,
    Math, Date, JSON, Array, Object, Number, String, Boolean, RegExp, Promise, Error, Map, Set, WeakMap, WeakSet, URLSearchParams,
    performance: { now: () => 0 },
    setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){}, requestAnimationFrame: () => 0, cancelAnimationFrame(){},
    innerWidth: 960, innerHeight: 600, devicePixelRatio: 1,
    visualViewport: { width:960, height:600, addEventListener(){} },
    navigator: { onLine: true, userAgent: 'node-smoke', getGamepads: () => [] },
    location: { href:'http://localhost/', search:'', assign(){} },
    localStorage: { _s:{}, getItem(k){return this._s[k]??null}, setItem(k,v){this._s[k]=String(v)}, removeItem(k){delete this._s[k]} },
    sessionStorage: { _s:{}, getItem(k){return this._s[k]??null}, setItem(k,v){this._s[k]=String(v)}, removeItem(k){delete this._s[k]} },
    addEventListener(type, fn){ (listeners[type] ||= []).push(fn); }, removeEventListener(){}, dispatchEvent(evt){ for (const fn of listeners[evt.type] || []) fn(evt); },
    confirm: () => false, open: () => null,
    Image: function Image(){ this.complete=false; this.naturalWidth=0; this.naturalHeight=0; this.addEventListener=()=>{}; },
    Audio: function Audio(){ this.play=()=>Promise.resolve(); this.pause=()=>{}; this.addEventListener=()=>{}; },
  };
  ctx.window = ctx;
  ctx.document = {
    body: { appendChild(){}, contains(){ return false; } },
    documentElement: { requestFullscreen: () => Promise.resolve() },
    createElement(tag){ if(tag === 'canvas') return fakeCanvas(); return { style:{}, setAttribute(){}, appendChild(){}, remove(){}, addEventListener(){}, removeEventListener(){}, focus(){}, blur(){}, setSelectionRange(){}, value:'', getContext:()=>fake2d, play:()=>Promise.resolve(), pause(){}, load(){}, removeAttribute(){} }; },
    getElementById(id){ return id === 'gameCanvas' ? fakeCanvas() : null; },
    addEventListener(){}, removeEventListener(){}, fullscreenElement: null,
  };
  ctx.OffscreenCanvas = function OffscreenCanvas(w,h){ const c=fakeCanvas(); c.width=w; c.height=h; return c; };
  ctx.globalThis = ctx;
  return vm.createContext(ctx);
}
const ctx = makeContext();
for (const rel of scripts) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  try { vm.runInContext(code, ctx, { filename: rel }); }
  catch (err) { console.error(`load failed: ${rel}`); console.error(err.stack || err); process.exit(1); }
}
const canvas = ctx.document.getElementById('gameCanvas');
const renderer = new ctx.Renderer(canvas);
const app = ctx.createBCBSDCAppState();
app.renderer = renderer;
renderer.resize(app);
ctx.UI.updateLayout(960, 600, app);
app.scene = ctx.Scenes.TITLE;
app.menu.selectedMain = "";
app.menu.activeSubmenu = "";
ctx.UI.updateLayout(960, 600, app);
ctx.InputSystem.bind(app, renderer);
ctx.InputSystem.updateHover(10, 10);
ctx.InputSystem.syncCursorVisibility();
if (!ctx.UI.startButton || !ctx.UI.backButton || !Array.isArray(ctx.UI.titleButtons)) throw new Error('UI base shape invalid');
if (ctx.UI.titleButtons.length < 1) throw new Error('UI title buttons were not built from split modules');
const firstTitleButton = ctx.UI.titleButtons[0];
ctx.InputSystem.updateHover(firstTitleButton.x + firstTitleButton.w * 0.5, firstTitleButton.y + firstTitleButton.h * 0.5);
if (!String(app.pointer.hoverId || '').startsWith('title:')) throw new Error('Input hover routing did not hit title button');
if (!renderer._perf || !renderer.canvas || !renderer.ctx) throw new Error('Renderer split init failed');
if (!ctx.BCBSDCInputCore || ctx.BCBSDCInputCore.app !== app || ctx.BCBSDCInputCore.renderer !== renderer) throw new Error('Input core binding failed');
console.log(`phase4-ui-input-renderer-smoke ok ${scripts.length} scripts`);
