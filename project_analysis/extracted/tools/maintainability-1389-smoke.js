#!/usr/bin/env node
/*
 * Current-version maintainability guard.
 * Validates HUD split, hotpath facades, EventBus input actions, centralized
 * audio unlock and threshold/event based quality-profile application.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel) { if (!fs.existsSync(path.join(root, rel))) throw new Error(`${rel} missing`); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }

assertCurrentBuild(read, assert);

const hudModules = [
  'js/render/hud/hud-assets.js',
  'js/render/hud/hud-primitives.js',
  'js/render/hud/hud-panel.js',
  'js/render/hud/hud-overlay-canvas.js',
  'js/render/hud/hud-main.js'
];
hudModules.forEach(exists);
const loader = read('js/boot/loader.js') + '\n' + read('js/boot/loader-manifest.js');
assert(hudModules.every((rel) => loader.includes(rel)), 'loader must load HUD renderer modules');
const hudStub = read('js/render/render-hud.js');
assert(/__hudRendererModules/.test(hudStub), 'render-hud.js must be compatibility marker');
assert(hudStub.split(/\r?\n/).length < 40, 'render-hud.js should stay as slim compatibility stub');
assert(/drawHud\s*=\s*function/.test(read('js/render/hud/hud-main.js')), 'hud-main must own drawHud');
assert(/_ensureHudOverlayCanvas/.test(read('js/render/hud/hud-overlay-canvas.js')), 'hud overlay module missing overlay canvas');

['js/systems/hotpaths/spawn-hotpath.js','js/systems/hotpaths/drop-hotpath.js','js/systems/hotpaths/combat-hotpath.js'].forEach(exists);
const systems = read('js/systems/systems.js');
assert(/BCBSDCSpawnHotpath\?\.update/.test(systems), 'Systems.updateRun must use spawn hotpath facade');
assert(/BCBSDCDropHotpath\?\.update/.test(systems), 'Systems.updateRun must use drop hotpath facade');
assert(/BCBSDCCombatHotpath\?\.updateWeapons/.test(systems), 'Systems.updateRun must use combat hotpath facade');
assert(loader.includes('js/systems/hotpaths/spawn-hotpath.js'), 'loader must load spawn hotpath');

const bus = read('js/core/event-bus.js');
assert(/emitAsync/.test(bus) && /once\(type, fn\)/.test(bus), 'EventBus must support async input actions');
const inputActions = read('js/input/input-actions.js');
assert(/system\.userGesture/.test(inputActions), 'input-actions must define system.userGesture');
assert(/ui\.click/.test(inputActions) && /ui\.hover/.test(inputActions), 'input-actions must route UI audio actions');
const inputRouter = read('js/input/input-router.js');
assert(/emitUserGesture\?\.\(event, "canvas:pointerdown"\)/.test(inputRouter), 'pointerdown must emit system.userGesture');
assert(/emitUserGesture\?\.\(event, "keyboard:keydown"\)/.test(inputRouter), 'keydown must emit system.userGesture');
assert(!/unlockFromUserGesture/.test(read('js/input/input-pointer-router.js')), 'input pointer router must not directly unlock audio');

for (const rel of ['js/systems/boss-system.js', 'js/systems/spawn-system.js', 'js/systems/weapon-system.js']) {
  assert(!/unlockFromUserGesture/.test(read(rel)), `${rel} must not directly unlock audio; use system.userGesture`);
}

const audioMix = read('js/audio/audio-mix.js');
assert(/BCBEventBus\.on\("system\.userGesture"/.test(audioMix), 'audio unlock must listen to system.userGesture');
const bindBlock = audioMix.slice(audioMix.indexOf('BudCatcherAudioEngine.prototype.bindUnlockHandlers'), audioMix.indexOf('BudCatcherAudioEngine.prototype.initAudioMixState'));
assert(!/addEventListener\((?:"|')(?:pointerdown|touchstart|mousedown|keydown|click)/.test(bindBlock), 'audio must not bind raw DOM gesture events');
assert(!/unlockFromUserGesture/.test(read('js/audio/sfx.js').match(/playFallbackSFX[\s\S]*?\n  \};/)?.[0] || ''), 'fallback SFX must not initiate unlock');

const quality = read('js/core/quality-profile.js');
assert(/beginFrame/.test(quality) && /shouldApply/.test(quality) && /markDirty/.test(quality), 'quality profile must expose event/threshold API');
assert(/MIN_REAPPLY_MS/.test(quality) && /adaptiveBucket/.test(quality), 'quality profile must be threshold-based');
assert(/beginFrame: \(target\) => global\.BCBSDCQualityProfile\?\.beginFrame\?\.\(target\)/.test(systems), 'GameCore quality hook must use beginFrame, not raw apply');

console.log('maintainability-1389-smoke ok');
