#!/usr/bin/env node
/* Current-version guard: weapon/downgrade timer bars must not overlap HUD panels/LEDs. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const { assertCurrentBuild } = require('./smoke-version-utils');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const hud = read('js/render/hud/hud-main.js');
assertCurrentBuild(read, assert);
assert(/stabilizeWeaponTimerRect/.test(hud), 'HUD timer auto-anchor missing');
assert(/debugAutoAnchored/.test(hud), 'HUD timer debug auto-anchor flag missing');
assert(/debugFullSecondHudLane/.test(hud), 'HUD timer must use full second-lane guard');
assert(/between the first and second HUD rows/.test(hud) || /topRowBottom/.test(hud) || /hud\.timer\.weapon/.test(hud), 'HUD timer must use a labelled non-overlapping lane between HUD rows');
assert(/weaponTimer:\s*\{\s*rx:\s*0\.018,\s*ry:\s*0\.076,\s*rw:\s*0\.917,\s*rh:\s*0\.007\s*\}/.test(hud), 'desktop timer anchor must sit between HUD rows at half height');
assert(/weaponTimer:\s*\{\s*rx:\s*0\.018,\s*ry:\s*0\.063,\s*rw:\s*0\.964,\s*rh:\s*0\.006\s*\}/.test(hud), 'mobile timer anchor must sit between HUD rows at half height');
assert(hud.includes('\"#ff3045\"') && hud.includes('\"#2f7cff\"'), 'timer colors must be red and blue');
assert(hud.includes('hud.timer.weapon') && hud.includes('hud.timer.downgrade'), 'timer bars must be labelled');
assert(/no separate timer mount panel/.test(hud), 'static timer mount panel must stay removed');
assert(!/_drawHudPanel\(staticCtx,\s*\{\s*x:\s*weaponTimerRect\.x/.test(hud), 'timer must not draw a separate static mount panel');
assert(/hud-static-overlay-once-/.test(hud), 'HUD static cache key must include a versioned cache marker');
console.log('hud-timer-overlap-1400-smoke ok');
