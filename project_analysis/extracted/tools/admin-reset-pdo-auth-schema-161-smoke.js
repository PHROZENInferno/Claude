#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){return fs.readFileSync(path.join(root, rel), 'utf8');}
function assert(cond,msg){if(!cond){console.error('FAIL:',msg);process.exit(1);}}
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.9.8');
const accounts = read('server/sql_runtime/accounts.php');
assert(!accounts.includes('p.display_name'), 'login resolver must not reference nonexistent players.display_name');
assert(accounts.includes(':needle_name_account') && accounts.includes(':needle_name_player'), 'login resolver must use unique PDO placeholders for account/player nickname checks');
assert(accounts.includes(':needle_compact_account') && accounts.includes(':needle_compact_player') && accounts.includes(':needle_compact_display'), 'login resolver must use unique compact placeholders');
const admin = read('server/sql_runtime/admin.php');
assert(admin.includes('bc_sql_admin_resolve_account_ids'), 'admin reset must use account resolver');
assert(admin.includes(':verified_now') && admin.includes(':updated_now'), 'admin password reset must use unique timestamp placeholders');
const social = read('server/sql_runtime/social.php');
assert(social.includes(':me_out') && social.includes(':me_in') && social.includes(':peer_in') && social.includes(':peer_out'), 'social thread query must avoid duplicate named PDO placeholders');
assert(social.includes(':created_now,:updated_now'), 'friend request insert must avoid duplicate :now placeholders');
assert(social.includes(':pid_a OR player_b_public_id = :pid_b'), 'friends list must avoid duplicate :pid placeholders');
for (const rel of ['server/sql_runtime/accounts.php','server/sql_runtime/admin.php','server/sql_runtime/social.php']) {
  const body = read(rel);
  const prepareRe = /prepare\((['"])([\s\S]*?)\1/g;
  let m;
  while ((m = prepareRe.exec(body))) {
    const sql = m[2];
    const names = sql.match(/:[A-Za-z_][A-Za-z0-9_]*/g) || [];
    const seen = new Set();
    for (const name of names) {
      assert(!seen.has(name), `${rel} repeats named placeholder ${name} inside one prepared SQL string`);
      seen.add(name);
    }
  }
}
console.log('admin-reset-pdo-auth-schema-161-smoke OK');
