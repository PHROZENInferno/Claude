#!/usr/bin/env node
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const result = spawnSync(process.execPath, [path.join(root, 'tools/balance-simulator.js'), '--duration', '30', '--runs', '2', '--seed', 'smoke', '--drones', 'atk,magnet', '--json'], {
  cwd: root,
  encoding: 'utf8'
});
if (result.status !== 0) {
  process.stderr.write(result.stderr || '');
  process.stderr.write(result.stdout || '');
  process.exit(result.status || 1);
}
const report = JSON.parse(result.stdout);
assert(report.summary.runs === 2, 'balance simulator must return two runs');
assert(report.summary.avgSpawnedDrops > 0, 'balance simulator must spawn drops');
assert(report.summary.dropsPerMinute > 0, 'balance simulator must report drops/min');
assert(Object.prototype.hasOwnProperty.call(report.summary, 'droneOverheatEvents'), 'balance simulator must expose drone heat metrics');
console.log('balance-simulator-smoke ok');
