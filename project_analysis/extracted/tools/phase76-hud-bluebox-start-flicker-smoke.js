#!/usr/bin/env node
const fs = require('fs');
const assert = require('assert');
const hud = [
  "js/render/hud/hud-assets.js",
  "js/render/hud/hud-primitives.js",
  "js/render/hud/hud-panel.js",
  "js/render/hud/hud-overlay-canvas.js",
  "js/render/hud/hud-main.js",
  "js/render/render-hud.js"
].map((file) => fs.readFileSync(file, "utf8")).join("\n");
const overlays = fs.readFileSync('js/render/render-overlays.js', 'utf8');
const release = fs.readFileSync('tools/release-smoke.js', 'utf8');

assert(/Keine globale blaue Top-Box/.test(hud), 'HUD must document removal of the global blue background frame');
assert(!/const framePad[\s\S]*Utils\.roundRect\(staticCtx, frameX/.test(hud), 'global static HUD frame must not be drawn behind panels');
assert(!/Fine top telemetry rails/.test(hud), 'global top telemetry rails must be removed');
assert(/hud-static-overlay-once-1\.5\.5/.test(hud), 'HUD static cache key must invalidate after blue-box removal');
assert(/drawStableGameStartButton/.test(overlays), 'Tap-to-start must use the stable non-animated start button');
assert(/Der Button nutzte[\s\S]*animierten Shader-Overlay-Scanlines/.test(overlays), 'Tap-to-start flicker cause must be documented');
assert(/this\.getLayoutSize/.test(overlays) && !/const canvas = this\.canvas;[\s\S]*canvas\.width \* 0\.45/.test(overlays), 'start overlay must use layout coordinates, not raw canvas pixel dimensions');
assert(!/this\.drawSciFiButton\(app\.ui\.gameStartButton/.test(overlays), 'start overlay must not call animated SciFiButton anymore');
assert(/phase76-hud-bluebox-start-flicker-smoke/.test(release), 'release smoke must include phase76 check');
console.log('phase76 hud bluebox start flicker smoke ok');
