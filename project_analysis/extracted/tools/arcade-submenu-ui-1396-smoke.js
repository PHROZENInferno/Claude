#!/usr/bin/env node
/* Current-version guard: Arcade variants must live behind PLAY > ARCADE submenu. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const build = read('js/config/config-build.js');
const menu = read('js/config/config-ui.js');
const router = read('js/input/input-menu-router.js');
const pointer = read('js/input/input-pointer-router.js');
const loader = read('js/boot/loader-manifest.js');

assertCurrentBuild(read, assert, { loaderSource: loader });

const playBlock = (menu.match(/play:\s*\[[\s\S]*?\n\s*\],\n\n\s*arcade:/) || [])[0];
const arcadeBlock = (menu.match(/arcade:\s*\[[\s\S]*?\n\s*\],\n\n\s*daily:/) || [])[0];
assert(playBlock, 'play submenu block missing');
assert(arcadeBlock, 'arcade submenu block missing');
assert(playBlock.includes('menu.arcade.label') && playBlock.includes('\"ARCADE\"') && playBlock.includes('target: \"submenu:arcade\"'), 'PLAY submenu must contain ARCADE submenu entry');
for (const forbidden of ['target: "mode:arcade_classic"', 'target: "mode:arcade_bud_bunker"', 'target: "mode:arcade_bug_hunter"']) {
  assert(!playBlock.includes(forbidden), `PLAY submenu must not directly expose ${forbidden}`);
}
for (const required of ['CLASSIC', 'BUD BUNKER', 'BUG HUNTER']) {
  assert(arcadeBlock.includes(`\"${required}\"`), `Arcade submenu missing label fallback ${required}`);
}
for (const required of ['target: "mode:arcade_classic"', 'target: "mode:arcade_bud_bunker"', 'target: "mode:arcade_bug_hunter"']) {
  assert(arcadeBlock.includes(required), `Arcade submenu missing ${required}`);
}
assert(router.includes('ARCADE: "arcade"') && router.includes('selectedMain === "play" || selectedMain === "arcade"'), 'menu router must normalize/route arcade submenu legacy keys');
assert(pointer.includes('currentScreen === "daily" || currentScreen === "arcade"') && pointer.includes('core.openSubmenu("play")'), 'back button must return from arcade submenu to play submenu');
console.log('arcade-submenu-ui-1396-smoke ok');
