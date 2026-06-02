#!/usr/bin/env node
/* Current-version guard: Arcade variants + device-split highscore buckets. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const build = read('js/config/config-build.js');
const loader = read('js/boot/loader-manifest.js');
const variants = read('js/game/arcade-variants.js');
const menu = read('js/config/config-ui.js');
const spawn = read('js/systems/spawn-system.js');
const systems = read('js/systems/systems.js');
const anticheat = read('js/systems/anticheat-system.js');
const hall = read('js/gfx/screen-flame-gfx.js');
const menuRouter = read('js/input/input-menu-router.js');
const profileRouter = read('js/input/input-profile-router.js');
const serverConfig = read('server/config.php');
const serverModes = read('server/modes.php');

assertCurrentBuild(read, assert);
assert(loader.includes('js/game/arcade-variants.js') && loader.indexOf('js/game/arcade-variants.js') < loader.indexOf('js/game/arcade-mode.js'), 'arcade-variants must load before arcade-mode');

for (const key of ['classic', 'bud_bunker', 'bug_hunter']) {
  assert(new RegExp(`${key}:`).test(variants), `variant ${key} must exist`);
}
for (const mode of ['classic_desktop','classic_mobile','bud_bunker_desktop','bud_bunker_mobile','bug_hunter_desktop','bug_hunter_mobile']) {
  assert(variants.includes(mode), `score bucket ${mode} missing`);
  assert(serverConfig.includes('bc_score_mode_allowed_modes()') || serverModes.includes(`'${mode}'`), `server allowed mode ${mode} missing`);
}
assert(/allowWeaponDrops:\s*false[\s\S]*allowDroneDrops:\s*false/.test(variants), 'hunter variants must disable weapon/drone drops');
assert(/startWeaponLevel:\s*1/.test(variants), 'bug hunter must start with weapon level 1');
assert(/filterDropWeights/.test(variants) && /allowsDropType/.test(variants) && /spawnRules/.test(variants), 'variant drop/spawn APIs missing');

assert(menu.includes('CLASSIC') && menu.includes('BUD BUNKER') && menu.includes('BUG HUNTER'), 'play menu must expose all arcade variants');
assert(menu.includes('mode:arcade_classic') && menu.includes('mode:arcade_bud_bunker') && menu.includes('mode:arcade_bug_hunter'), 'menu targets must use arcade variant modes');
assert(menuRouter.includes('leaderboardMeta.map') && menuRouter.includes('api.loadTopScores(board.key'), 'Hall of Flame loader must request variant/device boards');
assert(profileRouter.includes('BCBSDCArcadeModes.prepareAppForMode'), 'profile start must normalize arcade variant requests');

assert(spawn.includes('filterDropWeights?.(app, weights)'), 'spawn weights must be filtered by arcade variant');
assert(spawn.includes('allowsDropType?.(app, forcedType)'), 'forced drops must be rejected by variant rules');
assert(spawn.includes('const allowDrops = arcadeRules.allowDrops !== false'), 'updateSpawning must support no-drop variants');
assert(spawn.includes('const allowEnemies = arcadeRules.allowEnemies !== false'), 'updateSpawning must support no-enemy variants');
assert(spawn.includes('arcadeRules.enemyCooldownMul'), 'bug hunter enemy cadence must be adjustable');

assert(systems.includes('getRunScoreMode(app)') && systems.includes('arcadeVariant') && systems.includes('scoreDevice'), 'Systems must submit arcade score mode metadata');
assert(anticheat.includes('getRunScoreMode(app)') && anticheat.includes('arcadeVariant') && anticheat.includes('scoreDevice'), 'Anticheat submit must use score bucket metadata');
assert(hall.includes('getHallBoards') && hall.includes('leaderboardModes') && hall.includes('Separate Toplisten'), 'Hall of Flame must draw separate arcade/device boards');

console.log('arcade-variants-device-leaderboards compatibility smoke ok');
