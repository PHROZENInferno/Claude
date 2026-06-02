#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function resolveBuildMarker() {
  const versionFile = read('src/version.js');
  const version = (versionFile.match(/\bVERSION:\s*"([^"]+)"/) || [])[1];
  const client = (versionFile.match(/\bCLIENT_VERSION:\s*"([^"]+)"/) || [])[1];
  assert(version, 'src/version.js missing VERSION marker');
  assert(client, 'src/version.js missing CLIENT_VERSION marker');
  return { version, client };
}
const { version, client } = resolveBuildMarker();
const versionFile = read('src/version.js');
assert(versionFile.includes(`VERSION: "${version}"`), `src/version.js must contain active version ${version}`);
assert(versionFile.includes(`CLIENT_VERSION: "${client}"`), `src/version.js must contain active client ${client}`);
const requiredDocs = [
  'README.md',
  'docs/INSTALLATION.md',
  'docs/CHANGELOG.md',
  'docs/API.md',
  'docs/ARCHITECTURE.md',
  'docs/SECURITY.md',
  'docs/GAMEPLAY.md',
  'docs/PRELOAD_AND_ASSETS.md',
  'docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md',
  'docs/OPTIMIZATION_AUDIT.md',
  'docs/DOCUMENTATION_AUDIT.md',
  'docs/PROJECT_FILE_INVENTORY.md',
  'sql/README.md'
];
for (const rel of requiredDocs) {
  const body = read(rel);
  assert(body.includes(version) && body.includes(client), `${rel} missing active version/client ${version} / ${client}`);
}
const changelog = read('docs/CHANGELOG.md');
const patchFiles = fs.readdirSync(root).filter(f => /^BCBSDCR.*\.md$/.test(f)).sort();
// Patch notes are optional in compact release packages; if present, each must be imported.
for (const file of patchFiles) {
  assert(changelog.includes('Import: `' + file + '`') || changelog.includes(file), 'changelog missing patch note ' + file);
}
assert(changelog.includes('1.4.0') && changelog.includes('HUD-Timer-Overlap-Fix'), 'changelog missing 1.4.0 HUD timer section');
const fods = read('docs/BCBSDC2_0.0502_Spielsystem_Einzellisten.fods');
assert(fods.includes('Revision_1_4_2') && fods.includes('Docs_Audit_1_4_2'), 'FODS missing 1.4.2 docs audit sheets');
const inventory = read('docs/PROJECT_FILE_INVENTORY.md');
assert(inventory.includes('docs/CHANGELOG.md') && inventory.includes('service-worker.js'), 'file inventory missing expected files');
console.log(`documentation-sync-142-smoke ok: ${version} / ${client}`);
