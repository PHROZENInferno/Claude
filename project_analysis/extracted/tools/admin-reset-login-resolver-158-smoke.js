#!/usr/bin/env node
const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8')}
function assert(x,m){if(!x)throw new Error(m)}
const version=read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.9.7');
const sqlAccounts=read('server/sql_runtime/accounts.php');
assert(sqlAccounts.includes('account_public_id = :id') && sqlAccounts.includes('player_public_id = :id'), 'login resolver must accept immutable account/player identifiers');
assert(sqlAccounts.includes('LIMIT 250'), 'nickname candidate cap must be widened');
assert(!sqlAccounts.includes('p.display_name') && sqlAccounts.includes('LOWER(p.player_name) = :needle_name'), 'login resolver must use real players.player_name schema only');
const sqlAdmin=read('server/sql_runtime/admin.php');
assert(sqlAdmin.includes('function bc_sql_admin_resolve_account_ids'), 'admin SQL account resolver missing');
assert(sqlAdmin.includes('accountsUpdated') && sqlAdmin.includes('same-player account rows'), 'admin reset must update linked same-player candidates');
assert(sqlAdmin.includes("account_status = 'active'") && sqlAdmin.includes("online_status = 'offline'"), 'admin reset must activate account and clear online state');
const storage=read('server/storage.php');
assert(storage.includes('bc_account_find_candidates_by_identifier') && storage.includes("$parts['needle'] === strtolower($accountId)"), 'fallback login resolver must accept account id');
assert(storage.includes('accountsUpdated') && storage.includes('$targetPlayerIds'), 'fallback admin reset must update same-player candidates');
const admin=read('admin.html');
assert(admin.includes("const VERSION='1.9.8'") && admin.includes('Aktualisierte Accounts'), 'admin UI must show reset update count');
console.log('admin-reset-login-resolver-158-smoke compatibility OK');
