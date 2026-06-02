#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg) { if (!cond) { console.error('[pixi-low-power-profile-smoke] FAIL:', msg); process.exit(1); } }

const profiles = read('js/render/render-profiles.js');
const perf = read('js/core/performance-mode.js');

assert(/mobileLow:\s*\{[\s\S]*vfxRenderer:\s*"pixi"[\s\S]*pixiVfx:\s*true/.test(profiles), 'mobile LOW profile must keep Pixi active');
assert(/desktopPi:\s*\{[\s\S]*vfxRenderer:\s*"pixi"[\s\S]*pixiVfx:\s*true/.test(profiles), 'Raspberry Pi/SBC profile must keep Pixi active');
assert(/function\s+shouldKeepPixiGameplay/.test(perf), 'low-power performance caps need a Pixi preservation helper');
assert(/profile\.pixiVfx === true[\s\S]*profile\.vfxRenderer === "pixi"[\s\S]*app\?\.device\?\.isMobile === true[\s\S]*perf\?\.piLike === true/.test(perf), 'Pixi must be preserved for profile/mobile/Pi low-power cases');
assert(/pixiVfx:\s*keepPixiGameplay[\s\S]*vfxRenderer:\s*keepPixiGameplay \? "pixi" : "canvas2d"/.test(perf), 'low-power budget caps must not force Pixi off when it should stay active');

console.log('[pixi-low-power-profile-smoke] ok');
