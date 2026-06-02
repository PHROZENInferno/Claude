#!/usr/bin/env node
const fs = require("fs");
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
const hud = [
  "js/render/hud/hud-assets.js",
  "js/render/hud/hud-primitives.js",
  "js/render/hud/hud-panel.js",
  "js/render/hud/hud-overlay-canvas.js",
  "js/render/hud/hud-main.js",
  "js/render/render-hud.js"
].map((file) => fs.readFileSync(file, "utf8")).join("\n");
const drops = fs.readFileSync("js/systems/drop-system.js", "utf8");
const combat = fs.readFileSync("js/systems/combat-system.js", "utf8");
const proj = fs.readFileSync("js/gfx/projectile-gfx.js", "utf8");
assert(/35% transparent/.test(hud), "HUD background transparency note missing");
assert(/symbiont HUD reference shapes/.test(hud), "HUD exact reference icon note missing");
assert(/centerX = podX;/.test(drops) && /centerY = podY;/.test(drops), "upgrade bubble must stay on pod");
assert(/transformOrigin = `\$\{podX\} \$\{podY\}`/.test(drops), "upgrade zoom must target pod direction");
assert(/beamBurst/.test(combat) && /beamLength/.test(combat) && /beamWidth/.test(combat), "L1 green beam burst meta missing");
assert(/shape === "beamBurst"/.test(proj), "projectile renderer beamBurst shape missing");
console.log("phase80 hud icons upgrade burst smoke ok");
