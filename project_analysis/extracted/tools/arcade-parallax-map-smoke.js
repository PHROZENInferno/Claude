const fs = require('fs');
const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
const systems = fs.readFileSync('js/systems/systems.js', 'utf8');
const boss = fs.readFileSync('js/data/boss-data.js', 'utf8');
const level = fs.readFileSync('js/systems/level-system.js', 'utf8');
const combat = fs.readFileSync('js/systems/combat-system.js', 'utf8');
const expected = [
  'parallax1.png',
  'arcadeparallax3.png',
  'parallax5.png',
  'parallax10.png',
  'arcadeparallax2.png',
  'parallax4.png',
  'parallax6.png',
  'parallax7.png',
  'parallax8.png',
  'parallax12.png',
  'parallax13.png',
  'parallax9.png'
];
for (const name of expected) {
  assert(systems.includes(`assets/img/backgnd/${name}`), `systems rotation missing ${name}`);
  assert(boss.includes(`assets/img/backgnd/${name}`), `boss config missing ${name}`);
}
for (const name of ['parallax10_9x16.png','parallax12_9x16.png','parallax13_9x16.png']) {
  assert(systems.includes(name), `systems mobile override missing ${name}`);
  assert(boss.includes(name), `boss mobile override missing ${name}`);
}
assert(systems.includes('ARCADE_PARALLAX_ROTATION'), 'central arcade parallax rotation must exist');
assert(systems.includes('arcadeParallaxSlot'), 'slot state must be tracked');
assert(level.includes('parallaxSlot: shift.nextSlot'), 'level intro must pass parallax slot');
assert(combat.includes('options.parallaxSlot'), 'applyArcadeParallax must persist parallax slot');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(fs.readFileSync('js/config/config-build.js','utf8')), 'version 1.9.7');
console.log('arcade-parallax-map-smoke ok');
