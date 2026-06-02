#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const mustContain = (rel, pattern, label) => {
  const text = read(rel);
  assert(pattern.test(text), `${rel} must contain ${label}`);
};

mustContain('js/config/config-gameplay.js', /FAN_GUSTS[\s\S]*unlockLevel:\s*3[\s\S]*force:\s*430[\s\S]*swingAmp/, 'level-3 oscillating fan gust config');
mustContain('js/systems/fx-system.js', /function updateFanGustVector[\s\S]*swingSpeed[\s\S]*applyFanGustToEntity[\s\S]*windShear/, 'oscillating fan vector physics');
mustContain('js/systems/drop-system.js', /drop\.x\s*\+=\s*drop\.vx\s*\*\s*dt[\s\S]*windSpin/, 'drop lateral wind physics');
mustContain('js/entities/drops.js', /vx:\s*0[\s\S]*windShear:\s*0/, 'drop entity wind state');
mustContain('js/gfx/fx-gfx.js', /function drawCinematicBubbles[\s\S]*createRadialGradient[\s\S]*drawFanGusts[\s\S]*lineCount/, 'cinematic bubbles and fan gust visuals');

mustContain('js/entities/enemies.js', /flight\s*=\s*\{[\s\S]*targetVx[\s\S]*maxAge[\s\S]*flightProfile/, 'enemy entity flight state');
mustContain('js/systems/enemy-system.js', /function pickFlightImpulse[\s\S]*targetY[\s\S]*function updateFlyBrain[\s\S]*flutterFall/, 'enemy flight brain');
mustContain('js/data/enemy-data.js', /ENEMY_BALANCE_VERSION\s*=\s*"enemy-balance-v1\.3\.6"[\s\S]*flightProfile[\s\S]*balanceComment/, 'enemy balance v1.3.6 flight profiles');

mustContain('js/systems/combat-system.js', /14:\s*\{[^\n]*interval:\s*0\.68[^\n]*damage:\s*7\.2[^\n]*splash:\s*24[^\n]*size:\s*10\.2/, 'L14 BeNS bigger slower nanites');
mustContain('js/systems/drop-system.js', /bubbleRim[\s\S]*radial-gradient\(circle at center[\s\S]*bubble\.append\(video, bubbleRim\)/, 'DOM cinematic alpha bubble rim');

mustContain('js/gfx/screen-tutorial-gfx.js', /itemEffects[\s\S]*Buff\/Debuff[\s\S]*Flugprofil[\s\S]*Schuss-Takt[\s\S]*SPIELER-TIPP/, 'tutorial effect lists and player tips');
mustContain('docs/GAMEPLAY.md', /Random-Schwenkventilator[\s\S]*Gegner-Flugverhalten 1\.3\.6[\s\S]*Arcade-Upgrade-Ideen/, 'gameplay docs for arcade upgrades');
mustContain('docs/CHANGELOG.md', /1\.3\.6[\s\S]*Windhazard[\s\S]*BeNS-Rebalance/, '1.3.6 changelog');

console.log('phase8-5 arcade gameplay smoke ok');
