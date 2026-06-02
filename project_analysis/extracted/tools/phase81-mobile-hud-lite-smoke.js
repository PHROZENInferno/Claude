#!/usr/bin/env node
const fs = require("fs");
const hud = [
  "js/render/hud/hud-assets.js",
  "js/render/hud/hud-primitives.js",
  "js/render/hud/hud-panel.js",
  "js/render/hud/hud-overlay-canvas.js",
  "js/render/hud/hud-main.js",
  "js/render/render-hud.js"
].map((file) => fs.readFileSync(file, "utf8")).join("\n");
const release = fs.readFileSync("tools/release-smoke.js", "utf8");
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
assert(/separate mobile HUD path/.test(hud), "mobile lite HUD path note missing");
assert(/mobileLite === true/.test(hud), "mobileLite branch missing");
assert(/mobileStaticBottom/.test(hud), "mobile cropped HUD cache height missing");
assert(/const dpr = mobileHud \? 1/.test(hud), "mobile HUD DPR cap missing");
assert(/mobile uses the Drone value panel/.test(hud), "mobile LED cluster skip note missing");
assert(/panelMap = \(mobileHud/.test(hud), "mobile-specific panel map missing");
assert(/hud-static-overlay-once-1\.5\.5/.test(hud), "mobile lite cache key missing");
assert(/phase81-mobile-hud-lite-smoke/.test(release), "release smoke must include phase81 check");
console.log("phase81 mobile hud lite smoke ok");
