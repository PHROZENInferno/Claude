const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8');}
const config = read('server/config.php');
const anticheat = read('server/anticheat.php');
const sql = read('server/sql_runtime/rewards_runs.php');
const api = read('server/api.php');
const version = read('src/version.js');
const required = [
  [config, "'require_bound_account_for_global_submit' => true", 'config requires bound submit'],
  [anticheat, 'function bc_global_submit_auth_status', 'global submit auth helper'],
  [anticheat, 'guest_session_not_publishable', 'guest session rejection'],
  [anticheat, 'active_bound_account_required', 'active bound account check'],
  [sql, 'sql_global_run_local_only_unbound', 'sql start local-only for unbound'],
  [sql, 'sql_global_submit_rejected_unbound', 'sql submit unbound reject'],
  [sql, "anticheat_status = 'valid'", 'sql public list clean filter'],
  [sql, 'EXISTS (SELECT 1 FROM accounts', 'sql public list bound account filter'],
  [api, 'global_submit_rejected_unbound', 'json fallback unbound reject'],
  [api, "bc_json_player_has_active_bound_account", 'json public list bound filter'],
  [api, 'anticheat_flagged_not_published', 'json flagged not published'],
  [version, '1.9.8:20', 'patch version r20'],
  [version, 'secure-bound-highscore-r20', 'cache/build marker r20'],
];
const missing = required.filter(([txt, needle]) => !txt.includes(needle)).map(([, , label]) => label);
if (missing.length) {
  console.error('bound-account-highscore-security-19820-smoke failed:', missing.join(', '));
  process.exit(1);
}
console.log('bound-account-highscore-security-19820-smoke ok');
