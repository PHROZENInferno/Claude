#!/usr/bin/env node
const fs = require('fs');
const read = (p) => fs.readFileSync(p, 'utf8');
const version = read('src/version.js');
const sql = read('server/sql_runtime/rewards_runs.php');
const api = read('server/api.php');
const security = read('server/security.php');
const modes = read('server/modes.php');
function assert(cond, msg) { if (!cond) throw new Error(msg); }
assert((version.includes('1.9.8:22') && version.includes('highscore-display-r22')) || (version.includes('1.9.8:23') && version.includes('highscore-display-submit-layout-r23')) || (version.includes('1.9.8:24') && version.includes('version-hall-profile-return-r24')), 'version/cache marker r22/r23/r24 missing');
const topBody = sql.slice(sql.indexOf('function bc_sql_highscore_top'), sql.indexOf('function bc_sql_public_player_profile_lookup'));
assert(!/player_public_id IS NOT NULL/i.test(topBody), 'SQL top display must not hide valid rows with NULL player_public_id');
assert(/sql_runtime_top_fallback_json/.test(api), 'top endpoint must have explicit SQL-to-JSON display fallback');
assert(/Rate limit unavailable/.test(security) && /bc_storage_ensure_dir/.test(security), 'production rate limit must stay protected');
assert(/canonical === 'classic_desktop'[\s\S]*\$equiv\[\]\s*=\s*'arcade'/.test(modes), 'classic board must read legacy arcade rows');
assert(/bc_global_submit_auth_status/.test(api) && /Global highscores require a bound, logged-in account/.test(api), 'submit gate must remain account-bound');
console.log('highscore-display-recovery-19822-smoke ok');
