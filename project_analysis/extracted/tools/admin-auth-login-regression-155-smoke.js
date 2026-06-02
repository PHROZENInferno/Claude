#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname, '..');
const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
const accounts = fs.readFileSync(path.join(root, 'server/sql_runtime/accounts.php'), 'utf8');
const storage = fs.readFileSync(path.join(root, 'server/storage.php'), 'utf8');
const version = fs.readFileSync(path.join(root, 'src/version.js'), 'utf8');
const build = fs.readFileSync(path.join(root, 'js/config/config-build.js'), 'utf8');
const changelog = fs.readFileSync(path.join(root, 'docs/CHANGELOG.md'), 'utf8');

assert(admin.includes("const VERSION='1.9.8'"), 'admin static version marker missing');
assert(admin.includes("const CLIENT_VERSION='BCBSDC2-1.9.8'"), 'admin static client marker missing');
assert(!admin.includes('<?') && !admin.includes('bcbsdc_h(') && !admin.includes('json_encode(bcbsdc'), 'admin.html must not contain unparsed PHP');
assert(admin.includes("const API='server/api.php'"), 'admin API base must not contain query before route path');
assert(admin.includes("function apiUrl(p)") && admin.includes("return API+path+sep+'v='"), 'admin API calls must append cache bust after route path');
assert(admin.includes("get('/api/admin/session')"), 'admin login/session route missing');
assert(admin.includes('X-Moderator-Password') && admin.includes('X-Admin-Password'), 'moderator/admin auth headers missing');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker not 1.5.8');
assert(build.includes('BUILD_CHANNEL: "admin-terpmatch-scroll-audit"'), 'build channel missing');
assert(accounts.includes('bc_sql_account_password_matches_and_migrate') && accounts.includes('sql_account_password_hash_legacy_migrated'), 'SQL legacy password migration missing');
assert(storage.includes('bc_account_password_matches_and_migrate') && storage.includes('account_password_hash_legacy_migrated'), 'storage legacy password migration missing');
assert(changelog.includes('BCBSDCR1.5.8_admin-reset-login-resolver_patch_notes.md') || changelog.includes('BCBSDCR1.5.8_admin-auth-login-regression-fix_patch_notes.md'), 'changelog missing 1.5.8 patch note');
console.log('admin-auth-login-regression-155-smoke OK');
