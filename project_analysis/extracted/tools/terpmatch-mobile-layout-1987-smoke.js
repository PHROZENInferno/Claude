#!/usr/bin/env node
/* 1.9.8:8 guard: TerpMatch portrait layout must not overlap HUD, cards, status or footer. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`terpmatch-mobile-layout-1987-smoke failed: ${message}`);
    process.exit(1);
  }
}
const token = 'BCBSDC2-1.9.8-attract-ads-fullplay-r10';
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sw = read('service-worker.js');
assert(version.includes('PATCH_VERSION: "1.9.8:10"'), 'src/version patch marker missing');
assert(version.includes(`CODE_CACHE_VERSION: "${token}"`), 'src/version r7 token missing');
assert(build.includes('BUILD_CHANNEL: "attract-ads-fullplay-audit"') || build.includes('BUILD_CHANNEL: "mobile-help-layout-audit"'), 'current/legacy build channel missing');
assert(sw.includes(token), 'service worker r7 token missing');

const source = read('js/game/daily-terpmatch.js');
assert(/TERP_CARD_SCALE_198_R7_PORTRAIT\s*=\s*0\.80/.test(source), 'portrait 0.80 card scale missing');
assert(/TERP_CARD_SCALE_198_R7_LANDSCAPE\s*=\s*0\.84/.test(source), 'landscape 0.84 card scale missing');
assert(source.includes('portraitHudLabels') && source.includes('portraitHudRight = 0.914'), 'portrait HUD equalized frame columns missing');
assert(source.includes('guideSafeBottom') && source.includes('freeBandH >= Math.max'), 'footer/status overlap guards missing');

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

function checkPortrait(w, h) {
  const layout = core.getTerpRenderLayout(0, 0, w, h, true);
  const deck = core.getTerpDeckLayout({}, layout.board, 16, true);
  const hudLeft = Math.min(...layout.hud.map((r) => r.x));
  const hudRight = Math.max(...layout.hud.map((r) => r.x + r.w));
  const hudBottom = Math.max(...layout.hud.map((r) => r.y + r.h));
  const controls = layout.controls;
  const buttonTop = Math.min(controls.back.y, controls.start.y, controls.claim.y, controls.guide.y);
  const guideBottom = controls.guide.y + controls.guide.h;
  const deckBottom = deck.y + deck.deckH;
  const msgTop = layout.message.y;
  const msgBottom = layout.message.y + layout.message.h;
  assert(hudLeft >= w * 0.075 && hudRight <= w * 0.925, `portrait HUD escapes painted top frame at ${w}x${h}`);
  assert(hudBottom + h * 0.025 < deck.y, `HUD overlaps or crowds deck at ${w}x${h}`);
  assert(Math.abs((deck.x + deck.deckW * 0.5) - w * 0.5) <= Math.max(2, w * 0.008), `deck is not horizontally centered at ${w}x${h}`);
  assert(deck.cardW <= Math.floor(((layout.board.w - (deck.cols - 1) * deck.gap) / deck.cols) * 0.82), `portrait cards are not reduced enough at ${w}x${h}`);
  assert(deckBottom + h * 0.09 < msgTop, `deck crowds status text at ${w}x${h}`);
  assert(msgBottom + h * 0.012 < buttonTop, `status text overlaps footer controls at ${w}x${h}`);
  assert(controls.back.y === controls.start.y && controls.start.y === controls.claim.y, `main footer controls are not aligned at ${w}x${h}`);
  assert(controls.back.x + controls.back.w < controls.start.x && controls.start.x + controls.start.w < controls.claim.x, `main footer controls overlap horizontally at ${w}x${h}`);
  assert(controls.guide.y > controls.start.y + controls.start.h, `guide overlaps main footer controls at ${w}x${h}`);
  assert(guideBottom <= h * 0.914 + 1, `guide button reaches the bottom skin logo zone at ${w}x${h}`);
}

function checkLandscape(w, h) {
  const layout = core.getTerpRenderLayout(0, 0, w, h, false);
  const deck = core.getTerpDeckLayout({}, layout.board, 16, false);
  const hudBottom = Math.max(...layout.hud.map((r) => r.y + r.h));
  assert(deck.cardW <= Math.floor(((layout.board.w - (deck.cols - 1) * deck.gap) / deck.cols) * 0.86), `landscape cards are not reduced at ${w}x${h}`);
  assert(hudBottom < deck.y - Math.max(4, h * 0.012), `landscape HUD overlaps deck at ${w}x${h}`);
}

[[500, 889], [480, 853], [430, 764], [414, 736], [390, 693], [360, 640], [320, 568]].forEach(([w, h]) => checkPortrait(w, h));
[[1600, 900], [1440, 900], [1366, 768], [1024, 600]].forEach(([w, h]) => checkLandscape(w, h));
const docs = read('docs/CHANGELOG.md') + read('docs/BCBSDCR1.9.8_r7_terpmatch_mobile_layout_patch_notes.md') + read('README.md');
assert(docs.includes('1.9.8:8') && docs.includes('TerpMatch') && docs.includes('80%'), 'r7 docs missing');
console.log('terpmatch-mobile-layout-1987-smoke ok');
