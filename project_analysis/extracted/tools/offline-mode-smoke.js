#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { read, concat, renderFiles, inputFiles } = require('./refactor-paths');

const root = path.resolve(__dirname, '..');
const data = read(root, 'js/services/api-client.js');
const systems = fs.readFileSync(path.join(root, 'js/systems/systems.js'), 'utf8');
const renderer = concat(root, renderFiles);
const input = concat(root, inputFiles);
const utils = fs.readFileSync(path.join(root, 'server/utils.php'), 'utf8');
const api = fs.readFileSync(path.join(root, 'server/api.php'), 'utf8');
const sql = [
  'server/sql_runtime.php',
  'server/sql_runtime/rewards_runs.php',
].map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
const config = fs.readFileSync(path.join(root, 'server/config.php'), 'utf8');

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

assert(/OFFLINE_QUEUE_KEY\s*=\s*"bcbsdc_pending_runs_v1"/.test(data), 'client must define pending offline run queue');
assert(/function queueOfflineScore/.test(data), 'client must queue offline scores');
assert(/makeLocalRun/.test(data) && /localOnly:\s*true/.test(data), 'client must create local-only offline runs');
assert(/flushPendingScores/.test(data), 'client must expose pending-run flush/status handling');
assert(/getApiStatus/.test(data), 'client must expose api status for UI gates');
assert(/app\.run\.offlineLocal/.test(systems), 'runtime must mark local/offline runs');
assert(/applyLocalRunResult/.test(systems), 'offline campaign/training progress must be saved locally');
assert(/run_submit_verified/.test(systems), 'verified badge path must be separate from local/offline path');
assert(/Offline \/ lokal gespeichert/.test(renderer), 'gameover UI must show offline/local saved status');
assert(/OFFLINE \/ LOKAL/.test(renderer), 'HUD must show offline/local status');
assert(/Daily Challenges brauchen Online-Verbindung/.test(input), 'daily challenges must be online-gated');
assert(/Events\/Daily laufen nur online/.test(input), 'events must be online-gated');
assert(/bc_require_submit_client_version/.test(utils), 'server must expose submit version gate');
assert(/client_version_min_submit/.test(config), 'server config must define minimum submit client version');
assert(/offlineLocal/.test(api) && /offline_local_not_publishable/.test(api), 'JSON API must reject offline/local global publish');
assert(/offlineLocal/.test(sql) && /offline_local_not_publishable/.test(sql), 'SQL API must reject offline/local global publish');

console.log('offline-mode-smoke ok');
