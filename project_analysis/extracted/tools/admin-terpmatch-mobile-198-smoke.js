#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function ok(cond, msg) { if (!cond) { console.error(`[FAIL] ${msg}`); process.exit(1); } console.log(`[OK] ${msg}`); }

const version = read('src/version.js');
ok(/VERSION:\s*"1\.9\.8"/.test(version), 'src/version.js VERSION is 1.9.8');
ok(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'src/version.js CLIENT_VERSION is 1.9.8');
ok(/CODE_CACHE_VERSION:\s*"BCBSDC2-1\.9\.8-attract-ads-fullplay-r10"/.test(version), 'new 1.9.8:8 code-cache token');

const admin = read('admin.html');
ok(!/Version\s+1\.5\.9/.test(admin), 'admin login no longer shows Version 1.5.9');
ok(/Version\s+1\.9\.8/.test(admin), 'admin login shows Version 1.9.8');
ok(/admin\/js\/admin-sections\.js/.test(admin), 'admin shell loads modular admin sections');
ok(/Spielerverwaltung/.test(admin) && /Spiel- und Eventverwaltung/.test(admin) && /Spiel Dev Editor/.test(admin), 'admin visible three main areas');
ok(/online \/ \$\{n\(ov\.total\)\} Accounts/.test(admin) || /Accounts online/.test(admin), 'admin account online/total overview present');
ok(/gebunden/.test(admin) && /aktiviert/.test(admin) && /offline/.test(admin), 'player overview exposes bound/activated/online states');

const adminSections = read('admin/js/admin-sections.js');
ok(/BCBSDCAdminStatusHelpers/.test(adminSections), 'admin status helpers module exists');
ok(/isOnlineAccount/.test(adminSections) && /isActivatedAccount/.test(adminSections) && /playerSummary/.test(adminSections), 'admin account status helpers implemented');
ok(/Spielerverwaltung/.test(adminSections) && /Spiel- und Eventverwaltung/.test(adminSections) && /Spiel Dev Editor/.test(adminSections), 'admin sections module owns three areas');

const terp = read('js/game/daily-terpmatch.js');
ok(/TERP_LAYOUT_198/.test(terp), 'TerpMatch 1.9.8 layout marker present');
ok(/krÑuter\.png/.test(terp) && /eukalyptus\.png/.test(terp), 'TerpMatch asset aliases include current asset names');
ok(/const hudY = sy\(portrait \? 0\.128 : 0\.180\)/.test(terp), 'TerpMatch HUD returned from title art into skin frame');
ok(/TERP_CARD_SCALE_198_R7_PORTRAIT\s*=\s*0\.80/.test(terp) && /TERP_CARD_SCALE_198_R7_LANDSCAPE\s*=\s*0\.84/.test(terp), 'TerpMatch cards are explicitly scaled down for portrait and landscape');
ok(/const boardW = sw\(portrait \? 0\.820 : 0\.610\)/.test(terp), 'TerpMatch board width stays centered while cards shrink');
ok(/centerX = x \+ panelW \* 0\.5/.test(terp), 'TerpMatch deck centered on panel X');

const dailyRender = read('js/game/daily-render.js');
ok(/runtimeOnlyTerp/.test(dailyRender) && /old 1\.9\.6/.test(dailyRender), 'TerpMatch runtime rects protected from stale 1.9.6 positions');

const dailyInfo = read('js/gfx/screen-daily-gfx.js');
ok(/drawTerpInfoThumbGrid/.test(dailyInfo), 'TerpMatch info screen draws thumbnail guide grid');
ok(/assets\/img\/minigame/.test(dailyInfo), 'TerpMatch info screen uses minigame asset thumbnails');
ok(/Icons nur als Fallback/.test(dailyInfo), 'TerpMatch info screen states icon fallback behavior');

const mobile = read('js/core/mobile-fullscreen.js');
ok(/viewportRaf/.test(mobile) && /visualViewport scroll fires continuously/.test(mobile), 'mobile visualViewport resize is RAF-throttled and scroll-filtered');
const pointer = read('js/input/pointer-input.js');
ok(/CANVAS_RECT_CACHE_MS/.test(pointer) && /readCanvasRect/.test(pointer), 'pointer hit-test canvas rect is cached');
ok(/stickyMenuTooltip/.test(pointer), 'touch tooltip sticky state is set on pointerdown');
const menu = read('js/render/render-menu-screens.js');
ok(/resolveStickyMenuTooltip/.test(menu), 'renderer draws sticky touch tooltips');

for (const lang of ['de','en','nl','pt','zh']) {
  const strings = read(`js/config/config_strings_${lang}.js`);
  ok(/menu\.play\.tooltip/.test(strings) && /menu\.terpmatch\.tooltip/.test(strings) && /info\.credits\.tooltip/.test(strings), `tooltip strings present for ${lang}`);
}

console.log('[OK] admin-terpmatch-mobile-198 smoke completed');
