#!/usr/bin/env node
/* 1.9.8-r4 guard: TerpMatch layout constants and canonical Enemy E## frame mapping. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`terpmatch-enemy-mapping-198-smoke failed: ${message}`);
    process.exit(1);
  }
}

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sw = read('service-worker.js');
assert(version.includes('CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"'), 'src/version cache token must be r5');
assert(build.includes('CODE_CACHE_VERSION: "BCBSDC2-1.9.8-attract-ads-fullplay-r10"'), 'config-build cache token must be r5');
assert(sw.includes('BCBSDC2-1.9.8-attract-ads-fullplay-r10'), 'service worker cache token must be r5');

const terp = read('js/game/daily-terpmatch.js');
assert(/TERP_CARD_SCALE_198_R7_PORTRAIT\s*=\s*0\.80/.test(terp) && /TERP_CARD_SCALE_198_R7_LANDSCAPE\s*=\s*0\.84/.test(terp), 'TerpMatch card scale must be 0.80 portrait / 0.84 landscape');
assert(/const hudY = sy\(portrait \? 0\.128 : 0\.180\)/.test(terp), 'TerpMatch HUD must be moved down');

const enemyData = read('js/data/enemy-data.js');
assert(enemyData.includes('ENEMY_ASSET_MAPPING'), 'central enemy asset mapping missing');
assert(enemyData.includes('nr: 54') && enemyData.includes('whitefly_swarm') && enemyData.includes('enemyWhiteflySwarm'), 'E54 whitefly swarm mapping missing');
assert(enemyData.includes('nr: 50') && enemyData.includes('fungus_gnat') && enemyData.includes('enemyFungusGnat'), 'E50 Trauermuecke mapping missing');
assert(enemyData.includes('nr: 51') && enemyData.includes('leaf_miner_fly') && enemyData.includes('enemyLeafMinerFly'), 'E51 Minierfliege mapping missing');
for (const nr of [1,2,3,4,5,6,7,8,9,10,11,12,44,46,47,48,49,50,51,54,65,66,67]) {
  assert(enemyData.includes(`nr: ${nr}`), `enemy asset mapping missing nr ${nr}`);
}

const device = read('js/data/device-data.js');
['enemyWhiteflySwarm1','enemyWhiteflySwarm2','enemyWhiteflySwarm3'].forEach((key) => assert(device.includes(key), `${key} missing in device enemySprites`));
assert(device.includes('assets/img/enemy/E54_1.png') && device.includes('assets/img/enemy/E54_2.png') && device.includes('assets/img/enemy/E54_3.png'), 'E54 frame paths missing');
assert(device.includes('weisseFliegeSchwarm'), 'legacy whitefly swarm key missing');

const assets = read('js/data/assets.js');
assert(assets.includes('attachEnemySpriteManifest') && assets.includes('Object.entries(sprites)'), 'dynamic enemy sprite manifest missing');
const entities = read('js/entities/enemies.js');
const spawn = read('js/systems/spawn-system.js');
assert(entities.includes('spriteFrames: Array.isArray(type.spriteFrames)') && spawn.includes('spriteFrames: Array.isArray(type.spriteFrames)'), 'spawned enemies must carry spriteFrames');
const gfx = read('js/gfx/enemy-gfx.js');
assert(gfx.includes('pickEnemySprite') && gfx.includes('enemy?.spriteFrames'), 'enemy renderer must animate spriteFrames');
console.log('terpmatch-enemy-mapping-198-smoke ok');
