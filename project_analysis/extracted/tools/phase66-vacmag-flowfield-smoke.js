#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel){ return fs.existsSync(path.join(root, rel)); }
function assert(ok, msg){ if (!ok) throw new Error(msg); }

assert(exists('assets/vfx/vacmag-whirlpool.png'), 'vacmag whirlpool png asset missing');
const assets = read('js/data/assets.js');
assert(/vfxVacMagWhirlpool/.test(assets) && /assets\/vfx\/vacmag-whirlpool\.png/.test(assets), 'vacmag whirlpool missing from preload manifest');
const pipeline = read('js/data/asset-pipeline.js');
assert(/"vfx\.vacMagWhirlpool"\s*:\s*"assets\/vfx\/vacmag-whirlpool\.png"/.test(pipeline), 'vacmag whirlpool missing from pixi asset pipeline');

const drop = read('js/systems/drop-system.js');
assert(/function applyVacMagFlowField/.test(drop), 'vacmag flow-field helper missing');
assert(/range\s*\/\s*softDist/.test(drop), 'vacmag flow field does not use inverse radius');
assert(/radialSpeed[\s\S]*tangentialSpeed/.test(drop), 'vacmag radial/tangential velocities missing');
assert(!/pullStrength\s*=\s*300\s*\+\s*normalized\s*\*\s*540/.test(drop), 'old linear vacmag pull still present');

const fx = read('js/gfx/fx-gfx.js');
assert(/Wasserstrudel-PNG als Ingame-Asset/.test(fx), 'canvas vacmag png integration missing');
assert(/drawImage\(whirl/.test(fx), 'canvas vacmag does not draw whirlpool png');
assert(/invRadius\s*=\s*radius\s*\/\s*Math\.max\(inner, r\)/.test(fx), 'canvas vacmag flow samples missing inverse radius');

const shader = read('js/render/gpu-shader-layer.js');
assert(/VAC-MAG v1\.5\.5: flow-field water-whirlpool shader/.test(shader), 'gpu vacmag flow-field shader missing');
assert(/invR\s*=\s*min\(9\.0,\s*1\.0\s*\/\s*safeR\)/.test(shader), 'gpu vacmag shader missing 1/r velocity term');
assert(/stronger shield bubble aura/.test(shader), 'gpu shield aura boost missing');

const pixi = read('js/render/pixi-vfx-layer.js');
assert(/shape === "vacMagSuction"/.test(pixi), 'pixi vacmag suction branch missing');
assert(/vfx\.vacMagWhirlpool/.test(pixi), 'pixi vacmag does not use whirlpool texture');

const vfx = read('js/systems/vfx-subsystem.js');
assert(/"shader\.vacMagSuction"/.test(vfx), 'vfx preset shader.vacMagSuction missing');
assert(/reiner Wasserstrudel\/Flow-Field/.test(vfx), 'vfx emitter not updated to flow-field wording');
assert(/shield bubble aura boosted/.test(vfx), 'shield aura event boost missing');

console.log('phase66 vacmag flowfield smoke ok');
