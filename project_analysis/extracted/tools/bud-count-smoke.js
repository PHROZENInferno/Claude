#!/usr/bin/env node
/**
 * Bud Count Smoke
 * -----------------------------------------------------------------------------
 * Regression guard for scoreBuds: only real Bud catch events may increment the
 * anti-cheat/statistics bud counter. String reasons, Pest-Control score,
 * ComboSpark and Glitch score must not be counted as buds.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const scoring = read('js/systems/scoring-system.js');
assert(/function addScore\(app, amount, fromBud = false\)/.test(scoring), 'addScore signature missing');
assert(/if \(fromBud === true\) \{[\s\S]*scoreBuds \+= 1/.test(scoring), 'scoreBuds must increment only for strict true');
assert(!/if \(fromBud\) \{[\s\S]*scoreBuds \+= 1/.test(scoring), 'truthy fromBud must not increment scoreBuds');

const drops = read('js/systems/drop-system.js');
assert(/const BUD_SCORE_TYPES = new Set\(\["bud", "primeBud", "goldenBud", "crystalBud", "dryBud"\]\)/.test(drops), 'bud score type allow-list missing');
assert(/function isScoreBudDrop\(type\)[\s\S]*BUD_SCORE_TYPES\.has/.test(drops), 'bud allow-list helper missing');
assert(/addScore\?\.\(app, burstCount \* 2, false\)/.test(drops), 'pestcontrol score must not count as bud');
assert(/type === "glitchDrop"[\s\S]*addScore\?\.\(app, score, false\)/.test(drops), 'glitch positive score must not count as bud');
assert(/addScore\?\.\(app, value, isScoreBudDrop\(type\)\)/.test(drops), 'drop score must route through bud allow-list');

console.log('bud-count-smoke ok');
