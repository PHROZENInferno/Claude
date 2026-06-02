#!/usr/bin/env node
/* Current-version guard: Bud Bunker drop balance and Bug Hunter rare support drops. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const build = read('js/config/config-build.js');
const variants = read('js/game/arcade-variants.js');
const spawn = read('js/systems/spawn-system.js');
const drops = read('js/systems/drop-system.js');
const hud = read('js/render/hud/hud-main.js');

assertCurrentBuild(read, assert);

assert(/blockedDropTypes:\s*\["pestcontrol",\s*"shield",\s*"weapons",\s*"drone"\]/.test(variants), 'Bud Bunker must block Pest Control, shield, weapons and drones');
assert(/budBunkerNegativeBias:\s*1\.95/.test(variants), 'Bud Bunker negative bud bias missing');
assert(/weights\.pestcontrol\s*=\s*0/.test(variants), 'Bud Bunker must zero Pest Control weight');
assert(/weights\.moldBud \*= bias/.test(variants), 'Bud Bunker must boost Mold Bud');
assert(/weights\.infectedBud \*= bias \* 1\.25/.test(variants), 'Bud Bunker must boost Infected Bud');
assert(/weights\.blackBud \*= bias \* 1\.55/.test(variants), 'Bud Bunker must boost Black Bud');

assert(/bugHunterSupportDrops:\s*true/.test(variants), 'Bug Hunter support-drop mode missing');
assert(/bugHunterDropSpawnChance:\s*0\.14/.test(variants), 'Bug Hunter support drops must be rare');
assert(/dropWaveSizeMul:\s*0\.32/.test(variants), 'Bug Hunter drop wave size must be reduced');
assert(/dropWavePauseMul:\s*2\.85/.test(variants), 'Bug Hunter drop wave pause must be extended');
assert(/maxDropsMul:\s*0\.22/.test(variants), 'Bug Hunter max support drops must be capped');
assert(/key === "shield" \|\| key === "weapons" \|\| key === "uvLaser"/.test(variants), 'Bug Hunter may only allow shield, weapons and UV Laser drops');
assert(/weights\.shield\s*=\s*0\.70/.test(variants), 'Bug Hunter shield weight missing');
assert(/weights\.weapons\s*=\s*0\.42/.test(variants), 'Bug Hunter weapon weight missing');
assert(/weights\.uvLaser\s*=\s*0\.055/.test(variants), 'Bug Hunter UV Laser must be much rarer than shield/weapon');

assert(/function shouldSpawnArcadeSupportDrop/.test(spawn), 'Bug Hunter support-drop rarity gate missing in spawner');
assert(/bugHunterDropSpawnChance/.test(spawn), 'Spawner must use bugHunterDropSpawnChance');
assert(/variantWaveSizeMul/.test(spawn), 'Spawner must scale wave size per arcade variant');
assert(/variantWavePauseMul/.test(spawn), 'Spawner must scale wave pause per arcade variant');
assert(/variantMaxDropsMul/.test(spawn), 'Spawner must scale max drops per arcade variant');
assert(/allowsDropType\?\.\(app, type\) === false/.test(drops), 'Drop collector must no-op disallowed stale/forced drops');
assert(/showShield:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bug Hunter HUD should show rare shield status');
assert(/showSpecial:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bug Hunter HUD should show rare UV/special status');
console.log('app-start-fullscreen-community-1398-smoke ok');
