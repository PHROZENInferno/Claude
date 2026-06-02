#!/usr/bin/env node
/*
 * Project-wide version guard for BudCatcher/BudStorm.
 * Usage: node tools/version-consistency-smoke.js
 * This validates active runtime/build files against src/version.js and js/config/config-build.js.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
const marker = read('src/version.js');
const build = read('js/config/config-build.js');
const version = (marker.match(/\bVERSION:\s*\"([^\"]+)\"/) || build.match(/\bVERSION:\s*\"([^\"]+)\"/) || build.match(/var\s+version\s*=\s*\"([^\"]+)\"/) || [])[1];
const client = (marker.match(/\bCLIENT_VERSION:\s*\"([^\"]+)\"/) || build.match(/\bCLIENT_VERSION:\s*\"([^\"]+)\"/) || build.match(/var\s+clientVersion\s*=\s*\"([^\"]+)\"/) || [])[1];
if (!version || !client) throw new Error('Cannot resolve version/clientVersion from src/version.js or js/config/config-build.js');
const checks = [
  ['src/version.js', version, client],
  ['js/config/config-build.js', version, client],
  ['index.html', client],
  ['index.debug.html', client],
  ['README.md', version, client],
  ['docs/CHANGELOG.md', version, client],
  ['manifest.webmanifest', version, client],
  ['manifest.json', version, client],
  ['runtime-diagnostics.html', version, client],
  ['js/boot/loader-manifest.js', version, client],
  ['js/diagnostics/runtime-diagnostics-page.js', version, client],
  ['tools/device-smoke.html', version, client],
  ['tools/device-smokes/device-smoke-runner.js', version, client],
  ['tools/phase10-mobile-input-sql-runtime-smoke.js', version, client],
  ['tools/phase8-docs-daily-backend-smoke.js', version, client],
  ['tools/phase9-security-sql-smoke.js', version, client],
];
for (const [rel, ...needles] of checks) {
  const body = read(rel);
  for (const needle of needles) {
    if (!body.includes(needle) && !body.includes(needle.replace(/\./g, '\\.'))) {
      throw new Error(`${rel} missing active version ${needle}`);
    }
  }
}
const activeFiles = [
  'js/boot/preload.js',
  'js/systems/systems.js',
  'server/data/info.json',
  'server/data/runs.json',
  'server/data/sessions.json',
];
for (const rel of activeFiles) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue; // release zips intentionally omit mutable server/data runtime files
  const body = fs.readFileSync(file, 'utf8');
  if (/BCBSDC2-1\.3\.(?:4[0-7]|[0-3]\d)\b/.test(body) || /version:\s*"1\.3\.(?:4[0-7]|[0-3]\d)"/.test(body)) {
    throw new Error(`${rel} contains stale active runtime version`);
  }
}
console.log(`version-consistency ok: ${version} / ${client}`);
