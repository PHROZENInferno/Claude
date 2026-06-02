#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const combat = fs.readFileSync(path.join(root, 'js/systems/combat-system.js'), 'utf8');
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
assert(/function\s+pointSegmentDistanceSq\s*\(/.test(combat), 'swept projectile segment distance helper missing');
assert(/function\s+getProjectileEnemyHitRadius\s*\(/.test(combat), 'enemy projectile hit radius helper missing');
assert(/Math\.max\(0,\s*24\s*-\s*es\)\s*\*\s*0\.55/.test(combat), 'small enemy assist missing');
assert(/es\s*<=\s*18\s*\?\s*17\s*:\s*es\s*<=\s*24\s*\?\s*16/.test(combat), 'small enemy minimum hit body missing');
assert(/pointSegmentDistanceSq\(ex,\s*ey,\s*ax,\s*ay,\s*bx,\s*by\)/.test(combat), 'projectile collision must use swept segment, not only current point');
assert(!/const\s+hitRadius\s*=\s*es\s*\*\s*0\.48\s*\+\s*projectile\.size/.test(combat), 'old too-tight enemy hit radius still active');
console.log('pixi-small-enemy-hitbox-19818-smoke: ok');
