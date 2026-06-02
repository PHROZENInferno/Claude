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
assert(/_getHudFontStack/.test(hud), "HUD font stack helper missing");
assert(/_drawHudStaticLabel/.test(hud), "HUD static label renderer missing");
assert(/Labels\/Icons wird einmal in/.test(hud), "HUD static cache label note missing");
assert(/this\._drawHudStaticLabel\(staticCtx, panelRect, panelLabel, kind/.test(hud), "HUD static labels must be baked into cache");
assert(/drawPanelValue/.test(hud) && !/drawPanelText\(budsRect/.test(hud), "HUD must draw only dynamic values live");
assert(/"Sport", "Urban", Arial, sans-serif/.test(hud) && /"Urban", "Sport", Arial, sans-serif/.test(hud), "HUD must use project fonts");
console.log("phase78 hud font cache smoke ok");
