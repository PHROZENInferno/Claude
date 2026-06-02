#!/usr/bin/env node
/* Current-version guard: boot manifest blocks, runtime diagnostics pages, device smoke harness and player-name suffix privacy. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel){ if (!fs.existsSync(path.join(root, rel))) throw new Error(rel + ' missing'); }
function assert(cond, msg){ if(!cond) throw new Error(msg); }
const { resolveLoaderManifest, flattenBlocks, runtimeScripts } = require('./boot-script-list');
const { assertCurrentBuild } = require('./smoke-version-utils');


exists('js/boot/loader-manifest.js');
const loader = read('js/boot/loader.js');
assert(/MANIFEST_SCRIPT\s*=\s*"js\/boot\/loader-manifest\.js"/.test(loader), 'loader must use central manifest file');
assert(!/var\s+BOOT_SCRIPTS\s*=/.test(loader), 'loader must not keep monolithic BOOT_SCRIPTS array');
assert(/loadBlock\(block\)/.test(loader), 'loader must load by manifest block');

const manifest = resolveLoaderManifest(root);
const blockIds = manifest.blocks.map((b) => b.id);
['boot-core','config-data','core-runtime','content-services','entities-game','gameplay-systems','gfx','audio','ui','renderer','input','game-entry'].forEach((id) => assert(blockIds.includes(id), `loader manifest block missing: ${id}`));
const activeBuild = assertCurrentBuild(read, assert, { manifest });
const scripts = flattenBlocks(manifest.blocks);
assert(scripts[0] === 'src/version.js', 'first runtime script must be src/version.js');
assert(scripts[scripts.length - 1] === 'js/game/game.js', 'last runtime script must be js/game/game.js');
assert(new Set(scripts).size === scripts.length, 'loader manifest contains duplicate runtime scripts');
scripts.concat(flattenBlocks(manifest.debugBlocks)).forEach(exists);
assert(scripts.includes('js/ui/player-name.js'), 'player-name presentation policy must load before profile-service');
assert(scripts.indexOf('js/ui/player-name.js') < scripts.indexOf('js/services/profile-service.js'), 'player-name policy must load before profile-service');
assert(scripts.includes('js/render/hud/hud-main.js') && scripts.includes('js/systems/hotpaths/spawn-hotpath.js'), 'refactor scripts must remain in manifest blocks');
assert(runtimeScripts(root).length === scripts.length, 'shared smoke helper must resolve loader-manifest script order');

['runtime-diagnostics.html','device-smokes.html','js/diagnostics/runtime-diagnostics.js','js/diagnostics/device-smokes.js'].forEach(exists);
const runtimeHtml = read('runtime-diagnostics.html');
assert(/viewport-fit=cover/.test(runtimeHtml), 'runtime diagnostics must keep viewport-fit=cover');
assert(runtimeHtml.includes(`js/diagnostics/runtime-diagnostics.js?v=${activeBuild.clientVersion}`), 'runtime diagnostics page must cache-bust diagnostics script with active client version');
assert(runtimeHtml.includes(`manifest.json?v=${activeBuild.clientVersion}`), 'runtime diagnostics page must reference active manifest version');
const diagJs = read('js/diagnostics/runtime-diagnostics.js');
assert(/Loader Manifest Blocks/.test(diagJs) && /Device \/ Viewport/.test(diagJs) && /manifestProbe/.test(diagJs) && /apiProbe/.test(diagJs), 'runtime diagnostics must show build, loader, device, manifest and API probes');
const deviceJs = read('js/diagnostics/device-smokes.js');
['ios-safari','android-chrome','desktop-retina'].forEach((target) => assert(deviceJs.includes(`"${target}"`), `device smoke target missing: ${target}`));
assert(/audioUnlockManual/.test(deviceJs) && /target-device/.test(deviceJs) && /canvas-buffer/.test(deviceJs), 'device-smokes must include manual audio, target and canvas checks');
const buildDiag = read('js/core/build-diagnostics.js');
assert(/loaderStatus/.test(buildDiag) && /deviceStatus/.test(buildDiag), 'build diagnostics must expose loader/device status');

const namePolicy = read('js/ui/player-name.js');
assert(/numeric #xxxx suffix is an internal disambiguator/.test(namePolicy), 'player-name policy must document #xxxx privacy');
assert(/function displayName/.test(namePolicy) && /function internalName/.test(namePolicy) && /function nameDetail/.test(namePolicy), 'player-name policy must separate display/internal/detail names');
const profileService = read('js/services/profile-service.js');
assert(/displayName:\s*buildDisplayName/.test(profileService), 'profile displayName must be built through policy');
assert(/internalDisplayName:\s*buildInternalName/.test(profileService), 'internal #tag name must remain available');
assert(/nameDetail:\s*buildNameDetail/.test(profileService), 'profile name detail must be available');
const menu = read('js/ui/menu-layout.js');
assert(/BCBSDCPlayerNames\?\.profileName/.test(menu), 'menu player button must use visible profile name without #tag');
const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(/Name detail/.test(profileGfx) && /profileDetail/.test(profileGfx), 'profiles page must show #tag only as name detail');
assert(!/PLAYER:\s*\$\{profileName\}#/.test(menu), 'menu must not append #tag to visible player button');

console.log('architecture-diagnostics-1390-smoke ok');
