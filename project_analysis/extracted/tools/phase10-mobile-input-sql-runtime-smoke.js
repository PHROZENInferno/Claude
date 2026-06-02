#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const { scriptsFromHtml: resolveBootScriptsFromHtml } = require('./boot-script-list');
function scriptsFromHtml(htmlFile = 'index.html') {
  return resolveBootScriptsFromHtml(root, htmlFile);
}
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));
const mustContain = (rel, pattern, label) => assert(pattern.test(read(rel)), `${rel} must contain ${label}`);
const scriptsFrom = (file) => scriptsFromHtml(path.basename(file));

for (const rel of [
  'js/input/dom-inputs.js',
  'server/sql_runtime/core.php',
  'server/sql_runtime/profiles_sessions.php',
  'server/sql_runtime/rewards_runs.php',
  'server/sql_runtime/accounts.php',
  'server/sql_runtime/admin.php'
]) {
  assert(exists(rel), `${rel} missing`);
}

for (const indexFile of ['index.html', 'index.debug.html', 'index.php']) {
  const scripts = scriptsFrom(path.join(root, indexFile));
  assert(scripts.includes('js/input/input.js'), `${indexFile} must load input.js`);
  assert(scripts.includes('js/input/dom-inputs.js'), `${indexFile} must load dom-inputs.js`);
  assert(scripts.indexOf('js/input/input.js') < scripts.indexOf('js/input/dom-inputs.js'), `${indexFile} must load dom-inputs.js after input.js`);
  assert(scripts.indexOf('js/input/dom-inputs.js') < scripts.indexOf('js/input/pointer-input.js'), `${indexFile} must load dom-inputs.js before pointer-input.js`);
  assert(scripts.indexOf('js/input/dom-inputs.js') < scripts.indexOf('js/input/keyboard-input.js'), `${indexFile} must load dom-inputs.js before keyboard-input.js`);
}

mustContain('js/input/dom-inputs.js', /one-time-code[\s\S]*input\.type = meta\.type[\s\S]*inputMode[\s\S]*ensureAccountDomInputs/, 'real DOM account inputs with mobile metadata');
mustContain('js/input/dom-inputs.js', /sanitizeAccountValue[\s\S]*field === "code"[\s\S]*replace\(\/\\D\/g[\s\S]*field === "email"/, 'field-specific input sanitizing');
mustContain('js/input/dom-inputs.js', /keydown[\s\S]*event\.stopPropagation\(\)[\s\S]*focusNextAccountDomField/, 'keyboard-router dedupe and tab cycling');
mustContain('css/mobile.css', /\.bc-dom-input[\s\S]*position:\s*fixed[\s\S]*caret-color:\s*#39ff14[\s\S]*touch-action:\s*manipulation/, 'mobile DOM input CSS overlay');
mustContain('js/input/pointer-input.js', /getAccountFieldAtPoint[\s\S]*activateAccountDomField/, 'canvas pointerdown fallback focus');
mustContain('js/render/render-pipeline.js', /syncAccountDomInputs/, 'per-frame DOM input sync');

mustContain('server/sql_runtime.php', /SQL Runtime Facade[\s\S]*sql_runtime\/core\.php[\s\S]*profiles_sessions\.php[\s\S]*rewards_runs\.php[\s\S]*accounts\.php[\s\S]*admin\.php/, 'facade includes all SQL runtime modules');
mustContain('server/sql_runtime/rewards_runs.php', /function bc_sql_find_and_consume_run[\s\S]*function bc_sql_submit_highscore/, 'run and highscore SQL functions in rewards_runs module');
mustContain('server/sql_runtime/accounts.php', /function bc_sql_account_bind_start[\s\S]*function bc_sql_account_login/, 'account SQL functions in accounts module');
assert(read('server/sql_runtime.php').split(/\r?\n/).length < 80, 'sql_runtime.php facade should stay small');

mustContain('js/config/config-build.js', /VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/, '1.9.7 build identifiers');
mustContain('server/config.php', /'api_version'\s*=>\s*bcbsdc_app_version\(\)[\s\S]*'client_version_min_submit'\s*=>\s*bcbsdc_client_version\(\)/, 'dynamic server version gate');
console.log('phase10 mobile input sql runtime smoke ok');

/* Source baseline: 1.4.9 */

// Active client: BCBSDC2-1.9.8
