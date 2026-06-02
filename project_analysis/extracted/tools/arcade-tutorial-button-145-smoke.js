#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const menu = read('js/config/config-ui.js');
const variants = read('js/game/arcade-variants.js');
const router = read('js/input/input-menu-router.js');
const serverModes = read('server/modes.php');

const arcadeBlock = (menu.match(/arcade:\s*\[[\s\S]*?\n\s*\],\n\n\s*daily:/) || [])[0];
assert(arcadeBlock, 'arcade submenu block missing');
for (const required of ['CLASSIC', 'BUD BUNKER', 'BUG HUNTER', 'TUTORIAL']) {
  assert(arcadeBlock.includes(`\"${required}\"`), `Arcade submenu missing label fallback ${required}`);
}
for (const required of [
  'target: "mode:arcade_tutorial"',
  'gateId: "menu_arcade_tutorial"'
]) {
  assert(arcadeBlock.includes(required), `Arcade submenu missing ${required}`);
}
assert(
  arcadeBlock.indexOf('\"TUTORIAL\"') > arcadeBlock.indexOf('\"BUG HUNTER\"'),
  'Tutorial button must sit below Classic, Bud Bunker and Bug Hunter'
);
assert(variants.includes('menuMode: "arcade_tutorial"'), 'arcade tutorial variant missing');
assert(variants.includes('tutorial_desktop') && variants.includes('tutorial_mobile'), 'tutorial score buckets missing');
assert(router.includes('core.openModeWithProfile("arcade_tutorial")'), 'legacy router fallback must start tutorial mode');
assert(serverModes.includes("'arcade_tutorial' => 'tutorial_desktop'") && serverModes.includes("'tutorial_mobile'"), 'server mode registry must accept tutorial score modes');
console.log('arcade-tutorial-button|tutorial-focus-freeze-145-smoke ok');
