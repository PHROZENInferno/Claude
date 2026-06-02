#!/usr/bin/env node
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
const build = read('js/config/config-build.js');
if (!/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build)) throw new Error('version 1.9.7 expected');
const systems = read('js/systems/systems.js');
if (!/mobile \? mobileOffset : 3/.test(systems)) throw new Error('desktop pod bottom distance not halved');
const device = read('js/data/device-data.js');
if (!/visualOffsetY:\s*-5\b/.test(device)) throw new Error('pod visual offset not lowered');
const shader = read('js/render/gpu-shader-layer.js');
if (!/VAC-MAG v1\.5\.5: flow-field water-whirlpool shader/.test(shader)) throw new Error('vac-mag flow-field shader not updated');
const fx = read('js/gfx/fx-gfx.js');
if (!/bisherige weiche VacMag-Bubble-Look ist komplett entfernt/.test(fx)) throw new Error('old vac-mag canvas effect not removed');
if (/streamCount|ctx\.lineTo\(px, py\)|Orbitalbogen/.test(fx.match(/function drawVacMagVortex[\s\S]*?\n  \}/)?.[0] || '')) throw new Error('old vac-mag line drawing still present');
const vfx = read('js/systems/vfx-subsystem.js');
if (/arc\.chain[\s\S]{0,240}emitBackgroundPulse\(app, "vacMag"/.test(vfx)) throw new Error('vac-mag arc chain still emitted');
console.log('phase65/66 pod/vacmag flowfield smoke ok');
