#!/usr/bin/env node
/* 1.9.8:8 guard: enemy sprite facing/orientation metadata and renderer correction. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const token = 'BCBSDC2-1.9.8-attract-ads-fullplay-r10';
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sw = read('service-worker.js');
assert(version.includes('PATCH_VERSION: "1.9.8:10"'), 'src/version patch must be 1.9.8:8');
assert(version.includes(`CODE_CACHE_VERSION: "${token}"`), 'src/version r6 cache token missing');
assert(build.includes('BUILD_CHANNEL: "attract-ads-fullplay-audit"') || build.includes('BUILD_CHANNEL: "mobile-help-layout-audit"'), 'current/legacy build channel missing');
assert(build.includes(`CODE_CACHE_VERSION: "${token}"`), 'config-build r6 cache token missing');
assert(sw.includes(token), 'service worker r6 cache token missing');

const enemySource = read('js/data/enemy-data.js');
const sandbox = { window: {}, console, Object, Array, Number, String, Math };
sandbox.global = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(enemySource, sandbox, { filename: 'js/data/enemy-data.js' });
const data = sandbox.window.BCBSDCEnemyData;
assert(data, 'BCBSDCEnemyData export missing');
const facing = data.ENEMY_ASSET_FACING_BY_NR;
assert(facing, 'ENEMY_ASSET_FACING_BY_NR missing');
const expected = {
  1:'U',2:'U',3:'U',4:'U',5:'O',6:'U',7:'O',8:'U',9:'O',10:'U',11:'O',12:'O',
  25:'L',26:'L',27:'LROU',28:'R',29:'L',30:'L',31:'L',32:'L',33:'L',34:'L',35:'L',36:'L',
  37:'U',38:'U',39:'U',40:'U',41:'U',42:'U',43:'U',44:'U',45:'U',
  46:'L',47:'U',48:'U',49:'U',50:'U',51:'L',52:'L',53:'L',
  54:'LROU',55:'LROU',56:'LRU',57:'LRU',58:'LROU',59:'LRU',60:'LROU',61:'LU',62:'LRU',63:'LRU',64:'LROU',
  65:'U',66:'U',67:'U'
};
for (const [nr, code] of Object.entries(expected)) {
  assert.strictEqual(data.enemyAssetFacingFor(Number(nr)), code, `E${nr} facing must be ${code}`);
  assert.deepStrictEqual(data.enemyAssetFacingCodes(code), Array.from(new Set(code.split(''))), `E${nr} facing code normalization failed`);
}
for (let nr = 1; nr <= 12; nr += 1) {
  const entry = data.ENEMY_ASSET_MAPPING.find((item) => Number(item.nr) === nr);
  assert(entry, `E${nr} mapping missing`);
  assert.strictEqual(entry.frames[0], `assets/img/enemy/E${nr}_1.png`, `E${nr} must use uppercase primary frame path`);
  assert(entry.fallbackFrames && entry.fallbackFrames.includes(`assets/img/enemy/e${nr}_1.png`), `E${nr} lowercase fallback missing`);
  const type = data.byAssetNr(nr);
  assert(type && type.assetFacing === expected[nr], `active E${nr} type must carry assetFacing`);
  assert(Array.isArray(type.assetFacingCodes) && type.assetFacingCodes.includes(expected[nr][0]), `active E${nr} type must carry assetFacingCodes`);
}
for (const nr of [46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,65,66,67]) {
  const type = data.byAssetNr(nr);
  assert(type && type.assetFacing === expected[nr], `active E${nr} type must carry facing ${expected[nr]}`);
}

const entities = read('js/entities/enemies.js');
const spawn = read('js/systems/spawn-system.js');
for (const body of [entities, spawn]) {
  assert(body.includes('assetFacing: type.assetFacing'), 'spawned enemies must copy assetFacing');
  assert(body.includes('assetFacingCodes: Array.isArray(type.assetFacingCodes)'), 'spawned enemies must copy assetFacingCodes');
  assert(body.includes('assetFacingPrimary'), 'spawned enemies must copy assetFacingPrimary');
}

const gfx = read('js/gfx/enemy-gfx.js');
assert(gfx.includes('ENEMY_FACING_ANGLE'), 'renderer facing angle table missing');
assert(gfx.includes('pickEnemyMotionFacing'), 'renderer must derive motion direction');
assert(gfx.includes('applyEnemyFacingTransform'), 'renderer facing transform missing');
assert(gfx.includes('ctx.scale(-1, 1)') && gfx.includes('ctx.scale(1, -1)') && gfx.includes('ctx.rotate(targetAngle - nativeAngle)'), 'renderer must mirror and rotate sprites');

const device = read('js/data/device-data.js');
assert(device.includes('ENEMY_FRAME_SERIES_1986'), 'device-data must expose 1.9.8:8 frame series marker');
assert(device.includes('enemySpriteFacingLegend') && device.includes('enemySpriteFacing'), 'device-data facing metadata missing');
assert(device.includes('1: "U"') && device.includes('54: "LROU"') && device.includes('61: "LU"') && device.includes('64: "LROU"'), 'device-data facing values missing');
assert(device.includes('assets/img/enemy/E1_1.png') && device.includes('assets/img/enemy/e1_1.png'), 'E1 uppercase primary and legacy fallback path logic missing');

const configGameplay = read('js/config/config-gameplay.js');
assert(configGameplay.includes('ENEMY_ASSET_FACING_BY_NR'), 'config-gameplay must expose facing map');

const docs = read('docs/BCBSDCR1.9.8_r6_enemy_orientation_patch_notes.md') + read('docs/GAMEPLAY.md') + read('docs/PRELOAD_AND_ASSETS.md');
assert(docs.includes('Enemy Facing') && docs.includes('L = links') && docs.includes('E1-E12'), 'orientation documentation missing');
console.log('enemy-facing-orientation-1986-smoke ok');
