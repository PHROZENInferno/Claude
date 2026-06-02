#!/usr/bin/env node
/* Current-version guard: pod edge travel stays near gameplay area and arcade HUD hides irrelevant panels. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
const build = read('js/config/config-build.js');
const device = read('js/data/device-data.js');
const mobile = read('js/config/config-mobile.js');
const loop = read('js/game/game-loop.js');
const touch = read('js/input/touch-input.js');
const hud = read('js/render/hud/hud-main.js');

assertCurrentBuild(read, assert);
assert(/BUILD_CHANNEL:\s*"[^"]+"/.test(build) || /buildMarker\.BUILD_CHANNEL/.test(build), 'build channel must be present or derived from build marker');

assert(/podEdgeHalfFactor:\s*0\.18/.test(device), 'desktop pod half factor must be modest, not full edge bypass');
assert(/podEdgeOverflowRatio:\s*0\.035/.test(device), 'desktop pod overflow ratio must stay small');
assert(/podEdgeVisibleHalfFactor:\s*0\.45/.test(device), 'desktop pod must keep a larger visible portion inside');
assert(/touchEdgeExtensionRatio:\s*0\.095/.test(mobile), 'mobile touch edge extension must allow edge travel');
assert(/podEdgeHalfFactor:\s*0\.02/.test(mobile), 'mobile pod half factor must allow closer edge travel');
assert(/podEdgeOverflowRatio:\s*0\.105/.test(mobile), 'mobile pod overflow ratio must allow closer edge travel');
assert(!/podEdgeOverflowRatio:\s*0\.24/.test(device), 'desktop 1.3.92 full-width pod overflow must not return');
assert(!/podEdgeOverflowRatio:\s*0\.14/.test(mobile), 'mobile 1.3.92 broad pod overflow must not return');
assert(loop.includes('const minX = Math.max(hardLeft, playRect.x + effectiveHalfW);'), 'game clamp must remain tied to playRect left');
assert(loop.includes('const maxX = Math.min(hardRight, playRect.x + playRect.w - effectiveHalfW);'), 'game clamp must remain tied to playRect right');
assert(/const minX = Math\.max\(safeLeft \+ visibleInset, Number\(playRect\.x/.test(touch), 'touch mapping must clamp to playRect left');
assert(/const maxX = Math\.min\(layoutW - safeRight - visibleInset, Number\(playRect\.x/.test(touch), 'touch mapping must clamp to playRect right plus bounded overflow');

assert(/const hudVariant = global\.BCBSDCArcadeModes\?\.resolve\?\.\(app\)\?\.key/.test(hud), 'HUD must resolve arcade variant');
assert(/showBuds:\s*hudVariant !== "bug_hunter"/.test(hud), 'Bug Hunter HUD must hide buds');
assert(/showKills:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bud Bunker HUD must hide kills');
assert(/showShield:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bud Bunker HUD must hide shield while Bug Hunter may show rare shield drops');
assert(/showWeapon:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bud Bunker HUD must hide weapon');
assert(/showDrones:\s*hudVariant === "classic"/.test(hud), 'Only Classic HUD may show drones');
assert(/showSpecial:\s*hudVariant !== "bud_bunker"/.test(hud), 'Bud Bunker HUD must hide special while Bug Hunter may show rare UV status');
assert(/hud-static-overlay-once-/.test(hud), 'HUD static cache key must include a versioned cache marker');
assert(/hudVariant,\s*this\.canvas\?\.width/.test(hud), 'HUD static cache key must include variant');
assert(/filter\(\(entry\) => entry\[3\] === true \|\| hudShow\(entry\[3\]\)\)/.test(hud), 'HUD static panel list must filter hidden mode panels');
assert(/if \(hudShow\('showWeaponTimer'\)\)/.test(hud), 'weapon timer must be hidden when mode disallows weapon');
console.log('podrange-arcade-hud-1397-smoke ok');
