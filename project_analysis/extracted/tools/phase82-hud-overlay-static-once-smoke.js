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
const pipeline = fs.readFileSync("js/render/render-pipeline.js", "utf8");
assert(/_ensureHudOverlayCanvas/.test(hud), "HUD overlay canvas helper missing");
assert(/_presentHudStaticOverlay/.test(hud), "static HUD overlay presenter missing");
assert(/_beginHudDynamicOverlay/.test(hud), "dynamic HUD overlay updater missing");
assert(/bcbsdc-hud-\$\{safeKind\}-overlay/.test(hud), "HUD overlay canvas ID template missing");
assert(/static HUD artwork is painted to a DOM overlay only when the cache key changes/.test(hud), "static-once overlay note missing");
assert(/gameplay canvas no longer re-blits the HUD frame every frame/i.test(hud), "no per-frame static blit note missing");
assert(/hud-static-overlay-once-1\.5\.5/.test(hud), "1.4.9 HUD overlay cache key missing");
assert(/dynamicOverlayCtx/.test(hud), "dynamic overlay routing missing");
assert(/hudOverlayActive/.test(pipeline) && /_hideHudOverlay/.test(pipeline), "render pipeline must hide HUD overlay outside active gameplay");
console.log("phase82 hud overlay static-once smoke ok");
