#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
const build = read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(version.includes('ASSET_PACK_VERSION: "assetpack-core-2026-05-29"'), 'stable asset pack version missing in src/version.js');
assert(build.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), 'build hash must identify 1.9.8 patch');
assert(build.includes('assetpack-core-2026-05-29'), 'stable asset pack version missing in config-build.js');
assert(/\.(?:[^\n]*mp4\|webm|[^\n]*webm\|mp4)/.test(build) || build.includes('mp4|webm'), 'asset versioning must include video assets');

const index = read('index.html');
const debug = read('index.debug.html');
assert(index.includes('BCBSDC_CODE_VERSION = "BCBSDC2-1.9.8"'), 'index must expose code version separately');
assert(index.includes('BCBSDC_ASSET_VERSION = "assetpack-core-2026-05-29"'), 'index must expose stable asset version');
assert(debug.includes('BCBSDC_CODE_VERSION') && debug.includes('BCBSDC_ASSET_VERSION'), 'debug index must expose code and asset versions');

const loader = read('js/boot/loader.js');
assert(loader.includes('BCBSDC_CODE_VERSION') && loader.includes('BCBSDC_CLIENT_VERSION'), 'loader must version code through CODE/CLIENT version');
assert(!/BCBSDC_ASSET_VERSION\s*\|\|\s*global\.BCBSDC_CLIENT_VERSION/.test(loader), 'loader must not use ASSET_VERSION as primary code version');

const sw = read('service-worker.js');
assert(sw.includes('ASSET_CACHE') && sw.includes('bcbsdc-assets-'), 'service worker must have durable asset cache');
assert(sw.includes('assetpack-core-2026-05-29'), 'service worker asset cache version missing');
assert(sw.includes('function isPackAsset') && sw.includes('assets'), 'service worker must identify /assets/ requests');
assert(sw.includes("'video'") && /mp4\|webm/.test(sw), 'service worker must cache video assets');
assert(sw.includes('cacheFirst(request, isPackAsset(url) ? ASSET_CACHE : STATIC_CACHE)'), 'assets must route to asset cache');

const playerName = read('js/ui/player-name.js');
const profileService = read('js/services/profile-service.js');
const utils = read('server/utils.php');
assert(/MAX_NAME_LEN\s*=\s*12/.test(playerName) || /MAX_NAME_LEN:\s*12/.test(playerName), 'client player-name max must be 12');
assert(/MAX_NAME_LEN\s*=\s*12/.test(profileService) || /MAX_NAME_LEN:\s*12/.test(profileService), 'profile-service player-name max must be 12');
assert(utils.includes('function bc_player_name_max_len') && utils.includes('return 12;'), 'server player-name max helper must be 12');
assert(utils.includes('function bc_clean_player_name'), 'server clean player name helper missing');

const drop = read('js/systems/drop-system.js');
assert(drop.includes('function createDropCollisionContext'), 'drop collision context missing');
assert(drop.includes('CLEANABLE_DROP_TYPES') && drop.includes('VALUABLE_VANISH_DROP_TYPES'), 'drop hotpath sets missing');
assert(drop.includes('isDropCaughtByNet(app, drop, collisionContext)'), 'drop update must reuse collision context');

const spawn = read('js/systems/spawn-system.js');
assert(spawn.includes('spawnLoopCap') && spawn.includes('spawnLoopCount < spawnLoopCap'), 'spawn loop cap missing');

const sqlFacade = read('server/sql_runtime.php');
assert(sqlFacade.includes('function bc_sql_runtime_module_status'), 'SQL runtime module status helper missing');
assert(sqlFacade.includes('bc_sql_create_run') && sqlFacade.includes('bc_sql_create_server_session'), 'SQL runtime parity helper must use actual module function names');

const vac = path.join(root, 'assets/vfx/vacmag-whirlpool.png');
assert(fs.existsSync(vac), 'vacmag whirlpool asset missing');
assert(fs.statSync(vac).size < 400000, 'vacmag whirlpool PNG should be optimized below 400 KB');

for (const rel of ['docs/PRELOAD_AND_ASSETS.md', 'docs/OPTIMIZATION_AUDIT.md', 'docs/CHANGELOG.md', 'README.md']) {
  assert(read(rel).includes('1.9.7'), `${rel} must document 1.9.7`);
}

console.log('mobile-asset-cache-name-hotpath-195-smoke ok');
