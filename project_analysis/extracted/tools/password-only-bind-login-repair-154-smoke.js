#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg){ if(!cond) throw new Error(msg); }
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const sqlAccounts = read('server/sql_runtime/accounts.php');
const storage = read('server/storage.php');
const changelog = read('docs/CHANGELOG.md');
assert(version.includes('VERSION: "1.9.8"'), 'version marker must be 1.5.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must be BCBSDC2-1.9.8');
assert(build.includes('BUILD_CHANNEL: "admin-terpmatch-scroll-audit"'), 'build channel missing');
assert(sqlAccounts.includes('bc_sql_account_is_player_password_bind'), 'SQL password-only bind detector missing');
assert(sqlAccounts.includes('bc_sql_account_repair_password_only_activation'), 'SQL self-healing activation repair missing');
assert(sqlAccounts.includes("hash('sha256', 'player-password:' . $playerId)"), 'SQL must detect synthetic player-password email hash');
assert(sqlAccounts.includes('bc_sql_account_password_matches_and_migrate($account, $password)') && sqlAccounts.includes('return bc_sql_account_repair_password_only_activation($account);'), 'SQL login must verify password before repairing activation');
assert(storage.includes('bc_account_is_player_password_bind'), 'fallback password-only bind detector missing');
assert(storage.includes('bc_account_repair_password_only_activation'), 'fallback self-healing activation repair missing');
assert(storage.includes('bc_account_password_matches_and_migrate($account, $password)') && storage.includes('return bc_account_repair_password_only_activation($account);'), 'fallback login must verify password before repair');
assert(changelog.includes('BCBSDCR1.5.4_password-only-bind-login-repair_patch_notes.md'), 'changelog missing 1.5.4 patch note');
console.log('password-only-bind-login-repair-154-smoke OK');
