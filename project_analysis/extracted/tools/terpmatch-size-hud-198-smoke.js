#!/usr/bin/env node
/* 1.9.8-r4 guard: TerpMatch cards are 14% below max-fit and HUD sits below title art in the painted frame. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`terpmatch-size-hud-198-smoke failed: ${message}`);
    process.exit(1);
  }
}

const version = read('src/version.js');
assert(version.includes('CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"'), 'cache token must change for the TerpMatch r4 project stats/fairplay fix');
const terpSource = read('js/game/daily-terpmatch.js');
assert(/TERP_CARD_SCALE_198_R7_PORTRAIT\s*=\s*0\.80/.test(terpSource), 'explicit 0.80 portrait TerpMatch card scale is missing');
assert(/TERP_CARD_SCALE_198_R7_LANDSCAPE\s*=\s*0\.84/.test(terpSource), 'explicit 0.84 landscape TerpMatch card scale is missing');
assert(/const hudY = sy\(portrait \? 0\.128 : 0\.180\)/.test(terpSource), 'HUD y must be inside the painted frame');

const sandbox = { console, performance: { now: () => 0 }, Math, Date };
sandbox.window = {};
sandbox.window.window = sandbox.window;
sandbox.global = sandbox.window;
sandbox.Image = function Image() { this.complete = false; };
sandbox.window.Image = sandbox.Image;
sandbox.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
sandbox.window.localStorage = sandbox.localStorage;
sandbox.window.BCBSDCLanguage = { t: (_k, fallback) => fallback, literal: (s) => s };
vm.createContext(sandbox);
for (const rel of ['js/data/daily-data.js', 'js/game/daily-core.js', 'js/game/daily-terpmatch.js']) {
  vm.runInContext(read(rel), sandbox, { filename: rel });
}
const core = sandbox.window.BCBSDCDailyCore;
assert(core && typeof core.getTerpRenderLayout === 'function' && typeof core.getTerpDeckLayout === 'function', 'TerpMatch layout helpers missing');

function checkViewport(w, h, portrait) {
  const layout = core.getTerpRenderLayout(0, 0, w, h, portrait);
  const deck = core.getTerpDeckLayout({}, layout.board, 16, portrait);
  const maxCardW = (layout.board.w - (deck.cols - 1) * deck.gap) / deck.cols;
  const expectedMaxScaled = Math.floor(maxCardW * (portrait ? 0.82 : 0.86)); // allows integer/floor differences around the 0.80/0.84 target.
  const hudTop = Math.min(...layout.hud.map((r) => r.y));
  const hudBottom = Math.max(...layout.hud.map((r) => r.y + r.h));
  const deckCenterX = deck.x + deck.deckW * 0.5;
  const deckCenterY = deck.y + deck.deckH * 0.5;
  assert(deck.cardW <= expectedMaxScaled, `cards still fill the max-fit board at ${w}x${h}`);
  assert(Math.abs(deckCenterX - w * 0.5) <= Math.max(2, w * 0.006), `deck not horizontally centered at ${w}x${h}`);
  assert(Math.abs(deckCenterY - h * (portrait ? 0.490 : 0.525)) <= Math.max(18, h * 0.045), `deck not visually centered in frame at ${w}x${h}`);
  assert(hudTop >= h * (portrait ? 0.120 : 0.165), `HUD is still in the title art at ${w}x${h}`);
  assert(hudBottom <= h * (portrait ? 0.180 : 0.245), `HUD falls out of the painted frame at ${w}x${h}`);
  assert(hudBottom < deck.y - Math.max(4, h * 0.012), `HUD overlaps card block at ${w}x${h}`);
}

[[1600, 900, false], [1440, 900, false], [1366, 768, false], [1024, 600, false], [900, 1600, true], [430, 932, true], [390, 844, true]].forEach(([w, h, p]) => checkViewport(w, h, p));
console.log('terpmatch-size-hud-198-smoke ok');
