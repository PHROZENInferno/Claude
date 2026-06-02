#!/usr/bin/env node
/*
 * 1.4.9 system stability guard.
 * Keeps DPR frame-state, GameCore/RAF ownership, MobileFullscreen snapshot reads
 * and debug build diagnostics wired after future refactors.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const context = read('js/render/render-context.js');
const pipeline = read('js/render/render-pipeline.js');
const gameLoop = read('js/core/game-loop-core.js');
const mobile = read('js/core/mobile-fullscreen.js');
const layout = read('js/render/render-layout.js');
const canvasManager = read('js/render/canvas-manager.js');
const runState = read('js/game/run-state.js');
const debugOverlay = read('js/debug/debug-overlay.js');
const apiClient = read('js/services/api-client.js');
const diagnostics = read('js/core/build-diagnostics.js');
const loader = read('js/boot/loader.js') + '\n' + read('js/boot/loader-manifest.js');

assert(context.includes('Renderer.prototype.resetMainCanvasState'), 'render context missing resetMainCanvasState()');
assert(/ctx\.setTransform\(dpr,\s*0,\s*0,\s*dpr,\s*0,\s*0\)/.test(context), 'resetMainCanvasState does not restore DPR transform');
assert(context.includes('ctx.__bcbsdcLogicalWidth') && context.includes('ctx.__bcbsdcDpr'), 'logical canvas debug markers missing');

assert(pipeline.includes('resetMainCanvasState({ clear: false })'), 'render pipeline does not use central DPR reset');
assert(pipeline.includes('debugMeta.logicalWidth') && pipeline.includes('debugMeta.dpr'), 'render pipeline does not publish logical debug metrics');
assert(pipeline.includes('BCBSDCBuildDiagnostics?.snapshot'), 'render pipeline does not attach build diagnostics to debug meta');

assert(gameLoop.includes('if (global.BCBSDCGameCore)') && gameLoop.includes('GameCore owns subsystem beginFrame hooks'), 'GameLoopCore missing GameCore ownership guard');
const coreBranch = gameLoop.slice(gameLoop.indexOf('if (global.BCBSDCGameCore)'), gameLoop.indexOf('return dt;', gameLoop.indexOf('if (global.BCBSDCGameCore)')));
assert(coreBranch.includes('} else {'), 'GameLoopCore does not isolate legacy Quality/VFX calls in else branch');
assert(coreBranch.indexOf('BCBSDCQualityProfile') > coreBranch.indexOf('} else {'), 'QualityProfile can still run in GameCore branch');
assert(coreBranch.indexOf('BCBSDCVFX') > coreBranch.indexOf('} else {'), 'VFX beginFrame can still run in GameCore branch');

assert(mobile.includes('function snapshot()') && mobile.includes('getState: snapshot'), 'MobileFullscreen snapshot/getState export missing');
assert(!/BCBSDCMobileFullscreen\?\.sync/.test(layout), 'render layout still calls MobileFullscreen.sync()');
assert(!/BCBSDCMobileFullscreen\?\.sync/.test(canvasManager), 'canvas manager resize still calls MobileFullscreen.sync()');
assert(/BCBSDCMobileFullscreen\?\.getState/.test(canvasManager), 'canvas manager does not read MobileFullscreen snapshot');
assert(!/BCBSDCMobileFullscreen\?\.sync/.test(runState), 'run-state viewport metrics still call MobileFullscreen.sync()');
assert(/BCBSDCMobileFullscreen\?\.getState/.test(layout), 'render layout does not read MobileFullscreen snapshot');

assert(loader.includes('js/core/build-diagnostics.js'), 'build diagnostics not loaded');
assert(diagnostics.includes('manifestHref') && diagnostics.includes('apiStatus') && diagnostics.includes('gitHash'), 'build diagnostics snapshot incomplete');
assert(debugOverlay.includes('BUILD / API') && debugOverlay.includes('Git/ZIP') && debugOverlay.includes('Manifest'), 'debug overlay missing build/API section');
assert(apiClient.includes('function getDebugInfo()') && apiClient.includes('lastApiMeta'), 'API client debug info missing');

console.log('system-stability-1388-smoke ok');
