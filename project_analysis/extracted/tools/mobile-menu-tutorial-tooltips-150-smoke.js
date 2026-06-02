#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg){ if (!cond) throw new Error(msg); }
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const variants = read('js/game/arcade-variants.js');
const menu = read('js/render/render-menu-screens.js');
const fx = read('js/render/render-fx.js');
const focus = read('js/game/tutorial-focus.js');
const readme = read('README.md');
const install = read('docs/INSTALLATION.md');
const changelog = read('docs/CHANGELOG.md');
assert(version.includes('VERSION: "1.9.8"'), 'version marker must be 1.5.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must be BCBSDC2-1.9.8');
assert(build.includes('BUILD_CHANNEL: "admin-terpmatch-scroll-audit"'), 'build channel missing');
assert(variants.includes('replace(/^(?:mode|submenu):/i, "")'), 'arcade mode resolver must strip mode/submenu prefixes');
for (const target of ['mode:arcade_classic','mode:arcade_bud_bunker','mode:arcade_bug_hunter','mode:arcade_tutorial']) {
  assert(read('js/config/config-ui.js').includes(`target: "${target}"`), `arcade button target missing: ${target}`);
}
assert(menu.includes('wrapTooltipText') && menu.includes('bodyLines') && menu.includes('Math.min(canvasH - boxH - 14'), 'tooltip overflow handling missing');
assert(fx.includes('textMaxW') && fx.includes('resolveButtonLines') && fx.includes('ellipsize') && fx.includes('buttonLines.length'), 'mobile button text overflow handling missing');
assert(focus.includes('FOCUS_ZOOM_SECONDS = 3.0'), 'tutorial focus must use three second zoom');
assert(focus.includes('popupVisible') && (focus.includes('NEUES OBJEKT WIRD ERKLÄRT') || focus.includes('ZOOM-IN: OBJEKT WIRD ERKLÄRT')), 'tutorial popup must appear after zoom prelude');
assert(focus.includes('Number(active.age || 0) < FOCUS_ZOOM_SECONDS') || focus.includes('FOCUS_FALL_SECONDS + FOCUS_ZOOM_SECONDS'), 'tutorial focus must block dismiss until zoom completed');
assert(readme.includes('Zum Home-Bildschirm') && install.includes('Zum Home-Bildschirm'), 'mobile fullscreen home-screen instruction missing');
assert(changelog.includes('BCBSDCR1.5.0_mobile-menu-overflow-tutorial-tooltips_patch_notes.md'), 'changelog missing 1.5.0 patch note');
console.log('mobile-menu-tutorial-tooltips-150-smoke ok');
