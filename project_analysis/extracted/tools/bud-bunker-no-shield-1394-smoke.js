#!/usr/bin/env node
/* Current-version guard: Bud Hunter is now Bud Bunker and Bud Bunker has no shield drops. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const build = read('js/config/config-build.js');
const variants = read('js/game/arcade-variants.js');
const menu = read('js/config/config-ui.js');
const hall = read('js/gfx/screen-flame-gfx.js');
const router = read('js/input/input-menu-router.js');
const serverConfig = read('server/config.php');
const serverModes = read('server/modes.php');

assertCurrentBuild(read, assert);
assert(/bud_bunker:\s*Object\.freeze/.test(variants), 'canonical bud_bunker variant missing');
assert(/label:\s*"Bud Bunker"/.test(variants), 'Bud Bunker label missing');
assert(/menuMode:\s*"arcade_bud_bunker"/.test(variants), 'Bud Bunker menu mode missing');
assert(variants.includes('bud_bunker_desktop') && variants.includes('bud_bunker_mobile'), 'Bud Bunker score buckets missing');
assert(variants.includes('bud_hunter: "bud_bunker"') && variants.includes('arcade_bud_hunter: "bud_bunker"'), 'legacy Bud Hunter aliases must map to Bud Bunker');
assert(/allowShieldDrops:\s*false/.test(variants), 'Bud Bunker must explicitly disable shields');
const utilityMatch = variants.match(/const UTILITY_ITEM_TYPES = new Set\(\[([\s\S]*?)\]\);/);
assert(utilityMatch, 'UTILITY_ITEM_TYPES set missing');
assert(!utilityMatch[1].includes('\"shield\"'), 'Shield must not be in Bud Bunker utility item set');
assert(/blockedDropTypes:\s*\["pestcontrol",\s*"shield",\s*"weapons",\s*"drone"\]/.test(variants) || /key === "weapons" \|\| key === "drone" \|\| key === "shield"/.test(variants), 'allowsDropType must reject shield for Bud Bunker');
assert(menu.includes('BUD BUNKER') && menu.includes('mode:arcade_bud_bunker'), 'Play menu must expose Bud Bunker');
assert(!menu.includes('BUD HUNTER') && !hall.includes('BUD HUNTER'), 'Visible Bud Hunter label must be removed from menu/Hall of Flame');
assert(hall.includes('BUD BUNKER DESKTOP') && hall.includes('bud_bunker_mobile'), 'Hall of Flame must use Bud Bunker buckets');
assert(router.includes('arcade_bud_bunker') && router.includes('bud_hunter'), 'router must support new target and legacy keys');
assert((serverConfig.includes('bc_score_mode_allowed_modes()') || serverModes.includes("'bud_bunker_desktop'")) && serverModes.includes("'bud_bunker_mobile'"), 'server must allow Bud Bunker score modes');
console.log('arcade-submenu-ui-1394-smoke ok');
