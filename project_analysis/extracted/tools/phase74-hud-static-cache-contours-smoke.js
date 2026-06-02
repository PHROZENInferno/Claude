#!/usr/bin/env node
const fs = require('fs');
const assert = require('assert');
const hud = fs.readFileSync('js/render/hud/hud-main.js','utf8') + '\n' + fs.readFileSync('js/render/hud/hud-overlay-canvas.js','utf8') + '\n' + fs.readFileSync('js/render/hud/hud-panel.js','utf8');
const loader = fs.readFileSync('js/boot/loader.js','utf8');

assert(!/js\/render\/hud-cache\.js/.test(loader), 'old loader hud-cache module must stay removed');
assert(!/BCBSDCHudCache/.test(hud), 'old HUD cache facade must stay removed');
assert(/hud-static-overlay-once-1\.5\.5/.test(hud), 'one-shot static HUD contour cache key missing');
assert(/Only the HUD outputs \(values, timers, LEDs\) are refreshed live/.test(hud), 'static vs dynamic HUD update split missing');
assert(/buildHudStatic\(staticCtx\)/.test(hud), 'static HUD must be drawn into cache context only');
assert(/_presentHudStaticOverlay/.test(hud) && /drawImage\(hudStatic\.canvas/.test(hud), 'cached static HUD must be presented through overlay drawImage');
assert(/gameplayHudReady/.test(hud), 'HUD must still be gated until real gameplay starts');
assert(/35% transparent/.test(hud) && /dark glass skin behind each panel/.test(hud), 'HUD 35% transparency background note missing');
assert(!/fillRect\(r\.x, r\.y, r\.w, topBandH\)/.test(hud), 'top HUD background band must not be filled');
assert(!/fillStyle = 'rgba\(0,0,0,0\.34\)'/.test(hud), 'timer background boxes must not be filled');
assert(/contour-only HUD panels/.test(hud) && /Edge notches \/ contour teeth/.test(hud), 'upgraded contour panel details missing');
console.log('phase74 hud static cache contours smoke ok');
