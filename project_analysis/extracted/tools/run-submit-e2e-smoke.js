#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { read } = require('./refactor-paths');

const root = path.resolve(__dirname, '..');
const data = read(root, 'js/services/api-client.js');
const systems = fs.readFileSync(path.join(root, 'js/systems/systems.js'), 'utf8');
const api = fs.readFileSync(path.join(root, 'server/api.php'), 'utf8');
const utils = fs.readFileSync(path.join(root, 'server/utils.php'), 'utf8');
const sql = [
  'server/sql_runtime.php',
  'server/sql_runtime/rewards_runs.php',
].map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

assert(/\/api\/runs\/start/.test(data), 'client must request run start token endpoint');
assert(/runId/.test(data), 'client submit payload must carry run token');
assert(/nonce/.test(data), 'client submit payload must carry nonce');
assert(/submitScore\(/.test(systems), 'runtime must expose run submit flow');
assert(/highscoreEligible/.test(systems), 'runtime must gate submit to eligible runs');
assert(/\/api\/highscores\/submit/.test(api), 'JSON API must expose highscore submit endpoint');
assert(/bc_find_and_consume_run/.test(api) || /consume_run/.test(api), 'JSON API must verify/consume run submit state server-side');
assert(/offline_local_not_publishable/.test(api), 'JSON API must reject offline-local publication');
assert(/bc_highscore_soft_reject_payload/.test(api) && /accepted'\s*=>\s*false/.test(utils) && /localOnly'\s*=>\s*true/.test(utils), 'expected JSON submit rejects must use application-level local-only payload helper');
assert(/short_run_not_publishable/.test(data), 'client must avoid global submit for too-short runs');
assert(/submit_not_publishable/.test(data), 'client must map expected submit rejects to local queue');
assert(/bc_sql_find_and_consume_run/.test(sql) || /consume_run/.test(sql), 'SQL API must verify/consume run submit state server-side');
assert(/offline_local_not_publishable/.test(sql), 'SQL API must reject offline-local publication');
assert(/bc_highscore_soft_reject_payload/.test(sql) && /accepted'\s*=>\s*false/.test(utils) && /localOnly'\s*=>\s*true/.test(utils), 'expected SQL submit rejects must use application-level local-only payload helper');

console.log('run-submit-e2e-smoke ok');
