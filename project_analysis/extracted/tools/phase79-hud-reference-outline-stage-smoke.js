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
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
assert(/_hudPanelPath/.test(hud) && /_hudSeg/.test(hud) && /_hudDot/.test(hud) && /_hudRoundRectPath/.test(hud), "reference outline helper methods missing");
assert(/reference model/.test(hud) && /symbiont HUD reference shapes/.test(hud), "reference alignment/icon note missing");
assert(/segmented neon rails/.test(hud) && /side nodes/.test(hud), "reference outline detail notes missing");
assert(/\['level', levelRect, 'Stage'(?:, true)?\]/.test(hud), "HUD Stage label missing");
assert(/HUD Stage/.test(hud), "debug HUD Stage rect label missing");
console.log("phase79 hud reference outline stage smoke ok");
