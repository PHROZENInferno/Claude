#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };

const expected = '[13, 23, 31, 43, 53, 61, 71, 83, 97, 101, 113, 117, 123]';
const version = read('src/version.js');
const build = read('js/config/config-build.js');
assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.8');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be BCBSDC2-1.9.8');
assert(build.includes('BUILD_CHANNEL: "admin-terpmatch-scroll-audit"'), 'build channel must identify 1.9.8 ladder patch');
assert(build.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), 'build hash must identify 1.9.8 ladder patch');

for (const rel of ['js/data/boss-data.js', 'js/game/arcade-mode.js', 'js/game/progression.js', 'js/game/game-loop.js', 'js/systems/systems.js']) {
  const src = read(rel);
  assert(src.includes(expected), `${rel} must use legacy stage ladder with level 13 first`);
  assert(!src.includes('[13, 18, 34, 50, 66, 82, 98, 114, 130, 146, 162, 178]'), `${rel} must not keep slow 1.9.2 ladder`);
}

const sqlSchema = read('sql/001_create_schema.sql');
assert(/CREATE TABLE IF NOT EXISTS highscores[\s\S]*client_version VARCHAR\(40\) NULL/.test(sqlSchema), 'SQL highscores schema must store client_version');
const sqlRuns = read('server/sql_runtime/rewards_runs.php');
assert(/INSERT INTO highscores[\s\S]*client_version[\s\S]*:client_version/.test(sqlRuns), 'SQL submit must insert highscore client_version');
assert(/'clientVersion'\s*=>\s*\(string\)\(\$row\['client_version'\]/.test(sqlRuns), 'SQL top list must expose highscore clientVersion');
const fileApi = read('server/api.php');
assert(/'clientVersion'\s*=>\s*\$score\['clientVersion'\]/.test(fileApi), 'file-storage highscore entry must store clientVersion');
const anticheat = read('server/anticheat.php');
assert(/'clientVersion'\s*=>\s*bc_clean_string/.test(anticheat), 'score payload must normalize clientVersion');
console.log('arcade-stage-legacy-highscore-version-193-smoke OK');
