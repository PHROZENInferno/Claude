#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pixi = fs.readFileSync(path.join(root, 'js/render/pixi-vfx-layer.js'), 'utf8');
const version = fs.readFileSync(path.join(root, 'src/version.js'), 'utf8');
const build = fs.readFileSync(path.join(root, 'js/config/config-build.js'), 'utf8');
function assert(cond, msg) {
  if (!cond) {
    console.error('[pixi-shield-anchor-19816-smoke] FAIL:', msg);
    process.exit(1);
  }
}
assert(/PATCH_VERSION:\s*"1\.9\.8:16"/.test(version), 'src/version patch marker 1.9.8:16 missing');
assert(/CODE_CACHE_VERSION:\s*"BCBSDC2-1\.9\.8-pixi-shield-anchor-r16"/.test(build), 'config-build r16 cache token missing');
assert(/function resetDisplayTransform\(display\)[\s\S]*display\.pivot\?\.set\?\.\(0, 0\)[\s\S]*display\.position\?\.set\?\.\(0, 0\)/.test(pixi), 'Pixi display reset must clear both pivot and position');
assert(/function setRotationAround\(g, x, y, rot = 0\)[\s\S]*g\.pivot\?\.set\?\.\(px, py\)[\s\S]*g\.position\?\.set\?\.\(px, py\)/.test(pixi), 'rotation helper must anchor pivot and position together');
assert(/function fillEllipse\(g, x, y, rx, ry, rot, color, alpha\)[\s\S]*setRotationAround\(g, x, y, rot \|\| 0\)/.test(pixi), 'filled ellipses must not pivot to origin');
assert(/function strokeEllipse\(g, x, y, rx, ry, rot, width, color, alpha\)[\s\S]*setRotationAround\(g, x, y, rot \|\| 0\)/.test(pixi), 'stroked ellipses must not pivot to origin');
assert(/function renderShield\(app\)[\s\S]*const center = rotatedOffset\(Number\(net\.x \|\| 0\), Number\(net\.y \|\| 0\), 0, getPlayerPodFxOffsetY\(\), Number\(net\.angle \|\| 0\), podScale\)[\s\S]*fillRotatedEllipse\(center\.x, center\.y/.test(pixi), 'shield must be anchored to pod world center plus FX offset');
assert(/const g = getGameGraphic\(\);\s*setRotationAround\(g, center\.x, center\.y, Number\(net\.angle \|\| 0\)\);/.test(pixi), 'pod vector fallback must use the same world anchor transform');
console.log('[pixi-shield-anchor-19816-smoke] ok');
