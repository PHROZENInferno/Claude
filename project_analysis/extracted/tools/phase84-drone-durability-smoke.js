#!/usr/bin/env node
const fs = require('fs');
const src = fs.readFileSync('js/systems/drone-system.js', 'utf8');
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
assert(/hpMax:\s*1\.5[\s\S]*contactDamage:\s*0\.90/.test(src), 'atk drone hp/contact tuning not halved/doubled');
assert(/hpMax:\s*2\.5[\s\S]*contactDamage:\s*0\.70/.test(src), 'def drone hp/contact tuning not halved/doubled');
assert(/hpMax:\s*2[\s\S]*contactDamage:\s*0\.76/.test(src), 'magnet drone hp/contact tuning not halved/doubled');
assert(/hpMax:\s*1\.5[\s\S]*contactDamage:\s*0\.96/.test(src), 'antiPest drone hp/contact tuning not halved/doubled');
assert(/enemy\.isBoss \? 1\.70/.test(src), 'boss contact damage must be doubled');
console.log('phase84 drone durability smoke ok');
