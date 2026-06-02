#!/usr/bin/env node
/* 1.9.7 runtime/layout hardening guard: PHP loader cache, Hall header, TerpMatch layout/thumbs and info-button tooltips. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`layout-runtime-hardening-197-smoke failed: ${message}`);
    process.exit(1);
  }
}

const indexPhp = read('index.php');
const indexHtml = read('index.html');
const indexDebug = read('index.debug.html');
const loader = read('js/boot/loader.js');
const sw = read('service-worker.js');
assert(indexPhp.includes('window.BCBSDC_CLIENT_VERSION') && indexPhp.includes('window.BCBSDC_CODE_VERSION') && indexPhp.includes('window.BCBSDC_CODE_CACHE_VERSION'), 'PHP entrypoint must define code/client cache version before loader');
assert(indexPhp.indexOf('window.BCBSDC_CODE_CACHE_VERSION') < indexPhp.indexOf('js/boot/loader.js'), 'PHP code cache token must be available before loader');
assert(indexHtml.includes('BCBSDC_CODE_VERSION = "BCBSDC2-1.9.8"') && indexHtml.includes('BCBSDC_CODE_CACHE_VERSION = "BCBSDC2-1.9.8-attract-ads-fullplay-r10"'), 'static HTML must expose exact code version and hardening cache token');
assert(indexDebug.includes('BCBSDC_CODE_CACHE_VERSION = "BCBSDC2-1.9.8-attract-ads-fullplay-r10-" + Date.now()'), 'debug HTML must force fresh code cache token');
assert(loader.includes('BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CODE_VERSION || global.BCBSDC_CLIENT_VERSION'), 'loader must prefer code cache token before fallback');
assert(loader.includes('BCBSDC2-loader') && loader.includes('stale TerpMatch/Hub render modules'), 'loader stale-cache cause marker missing');
assert(sw.includes("BCBSDC2-1.9.8-attract-ads-fullplay-r10"), 'service worker static/runtime cache namespace must change for hardening release');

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
assert(core && typeof core.getTerpRenderLayout === 'function' && typeof core.getTerpDeckLayout === 'function', 'Terp layout functions not exported');
assert(typeof core.preloadTerpGuideAssets === 'function' && typeof core.preloadTerpGuideThumbs === 'function', 'Terp guide preload functions not exported');
assert(core.terpAssetCandidates('eukalyptus.png').includes('assets/img/minigame/eukalyptus.png'), 'Eukalyptus guide thumb candidate missing');
assert(core.terpAssetCandidates('kraeuter.png').some((p) => /kräuter|kraeuter/.test(p)), 'Kräuter/ASCII guide thumb candidates missing');
function checkTerp(w, h, portrait) {
  const layout = core.getTerpRenderLayout(0, 0, w, h, portrait);
  const deck = core.getTerpDeckLayout({ renderer: { layoutWidth: w, layoutHeight: h } }, layout.board, 16, portrait);
  const hudBottom = Math.max(...layout.hud.map((r) => r.y + r.h));
  const buttonTop = Math.min(...Object.values(layout.controls).map((r) => r.y));
  const targetX = w * 0.5;
  const targetY = h * (portrait ? 0.515 : 0.525);
  assert(Math.abs((layout.board.centerX || 0) - targetX) <= 0.5, `Terp board centerX not image-centered at ${w}x${h}`);
  assert(Math.abs((deck.x + deck.deckW * 0.5) - targetX) <= Math.max(2, w * 0.006), `Terp deck not centered at ${w}x${h}`);
  assert(Math.abs((deck.y + deck.deckH * 0.5) - targetY) <= Math.max(18, h * 0.035), `Terp deck not visually centered vertically at ${w}x${h}`);
  assert(hudBottom < deck.y - Math.max(4, h * 0.012), `Terp HUD overlaps card block at ${w}x${h}`);
  assert(deck.y + deck.deckH < layout.message.y - Math.max(2, h * 0.006), `Terp message overlaps card block at ${w}x${h}`);
  assert(layout.message.y + layout.message.h < buttonTop + 1, `Terp message overlaps controls at ${w}x${h}`);
  assert(layout.hud.every((r) => r.y >= h * (portrait ? 0.105 : 0.165) && r.y + r.h <= h * (portrait ? 0.195 : 0.245)), `Terp HUD outside painted skin frame at ${w}x${h}`);
  assert(deck.cardW <= Math.floor((layout.board.w - (deck.cols - 1) * deck.gap) / deck.cols * 0.88), `Terp cards were not reduced from max-fit size at ${w}x${h}`);
}
[[1600, 900, false], [1366, 768, false], [1024, 600, false], [900, 1600, true], [390, 844, true]].forEach(([w, h, p]) => checkTerp(w, h, p));

const terp = read('js/game/daily-terpmatch.js');
const router = read('js/game/daily-router.js');
assert(terp.includes('centered deck with safe-zone clamping'), 'Terp centered deck marker missing');
assert(terp.includes('preloadTerpGuideAssets(list)') && terp.includes('preloadTerpGuideThumbs();'), 'Terp guide thumbs must be warmed while screen is visible');
assert(terp.includes('drawTerpGuideThumb') && terp.includes('for (const candidate of candidates)') && terp.includes('drawSpriteSafe(ctx, getCachedImage(candidate)'), 'Terp guide must draw PNG thumbs before fallback icons');
assert(terp.includes('icons are only a true missing-asset fallback') || terp.includes('icon fallback'), 'Terp icon fallback marker missing');
assert(/daily:terp:guide[\s\S]*(preloadTerpGuideAssets|preloadTerpGuideThumbs)/.test(router), 'Terp guide click must preload thumbnails before showing popup');
assert(!read('js/data/daily-data.js').includes('eykalyptus.png'), 'old eykalyptus typo returned');

const flame = read('js/gfx/screen-flame-gfx.js');
const hubLayout = read('js/gfx/screen-hub-layout-gfx.js');
const hubGfx = read('js/gfx/screen-hub-gfx.js');
assert(flame.includes('function getHallHeaderClearY') && flame.includes('tiny ? 30 : compact ? 34 : 38'), 'Hall header/notice clearance must use hardened margin');
assert(flame.includes('reserveHallHeaderSpace') && flame.includes('hall.notice.boundAccount'), 'Hall notice must be below reserved header area');
assert(hubLayout.includes('scoreHeaderTop') && hubLayout.includes('String(key || "") === "scores"'), 'Hub scroll shell must use score-specific header clearance');

assert(hubLayout.includes('INFO_BUTTON_TOOLTIPS') && hubLayout.includes('getInfoButtonTooltip') && hubLayout.includes('infoButtonTooltip'), 'InfernoHub/info buttons must expose tooltip metadata');
assert(hubGfx.includes('app.ui.infoButtonTooltip = null'), 'info button tooltip state must reset per content-screen render');
assert(read('js/render/render-menu-screens.js').includes('const infoTooltipButton = app?.ui?.infoButtonTooltip'), 'content screens must draw info-button tooltips');

const menuKeys = [
  'menu.start.tooltip', 'menu.back.tooltip', 'menu.exit.tooltip', 'menu.play.tooltip', 'menu.shop.tooltip',
  'menu.tutorial.tooltip', 'menu.scores.tooltip', 'menu.settings.tooltip', 'menu.profile.tooltip',
  'menu.profile_top.tooltip', 'menu.arcade.tooltip', 'menu.campaign.tooltip', 'menu.infernoevents.tooltip',
  'menu.dayevents.tooltip', 'menu.classic.tooltip', 'menu.budbunker.tooltip', 'menu.bughunter.tooltip',
  'menu.tutoriallevel.tooltip', 'menu.dailyspin.tooltip', 'menu.dailydrop.tooltip', 'menu.dailyquests.tooltip',
  'menu.budsorter.tooltip', 'menu.terpmatch.tooltip', 'menu.pesttrapper.tooltip', 'menu.controls.tooltip',
  'menu.avsetup.tooltip', 'menu.language.tooltip', 'menu.credits.tooltip', 'menu.language.de.tooltip',
  'menu.language.en.tooltip', 'menu.language.pt.tooltip', 'menu.language.zh.tooltip', 'menu.language.nl.tooltip',
  'menu.language.cycle.tooltip'
];
const infoKeys = [
  'info.play.tooltip', 'info.events.tooltip', 'info.hall.tooltip', 'info.credits.tooltip',
  'info.shop.tooltip', 'info.shop_external.tooltip', 'info.shop_product_external.tooltip', 'info.contact.tooltip'
];
for (const lang of ['de', 'en', 'pt', 'zh', 'nl']) {
  const body = read(`js/config/config_strings_${lang}.js`);
  for (const key of menuKeys.concat(infoKeys)) assert(body.includes(`"${key}"`), `${lang} tooltip string missing: ${key}`);
}
console.log('layout-runtime-hardening-197-smoke ok');
