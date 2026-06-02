#!/usr/bin/env node
const fs = require('fs');
const assert = require('assert');
const build = fs.readFileSync('js/config/config-build.js', 'utf8');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'version 1.9.7 expected');
const arcade = fs.readFileSync('js/game/arcade-mode.js', 'utf8');
['phaseBudRain', 'phaseHeavyDrop', 'phaseInvisibleDrops', 'phaseGlitchDrops', 'heavyDrops', 'glitchDrops'].forEach((needle) => {
  assert(arcade.includes(needle), `arcade missing ${needle}`);
});
assert(/chance:\s*options\.chance \?\? 0\.16/.test(arcade), 'modifier splash default chance reduced');
const fx = fs.readFileSync('js/systems/fx-system.js', 'utf8');
['phasebudrain', 'phaseheavydrop', 'phaseinvisibledrops', 'phaseglitchdrops', 'dropheavy', 'dropglitch', 'enemymega'].forEach((needle) => {
  assert(fx.includes(needle), `fx palettes/styles missing ${needle}`);
});
assert(/accentA:\s*"#050505"[\s\S]*accentB:\s*"#FF7A00"/.test(fx), 'black/orange palette missing');
assert(/enemymega:[\s\S]*(#FF3B3B|#ff3b3b)[\s\S]*(#FF7A00|#ff7a00)/.test(fx), 'enemy red/orange palette missing');
const content = fs.readFileSync('js/data/content.js', 'utf8');
['BUD RAIN!', 'HEAVY DROP!', 'INVISIBLE DROPS!', 'GLITCH DROPS!', 'HEAVY ENEMY!'].forEach((needle) => {
  assert(content.includes(needle), `content missing ${needle}`);
});
console.log('phase68 phase splash palettes smoke ok');
