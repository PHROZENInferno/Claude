#!/usr/bin/env node
const fs = require('fs');
const read = (p) => fs.readFileSync(p, 'utf8');
const sql = read('server/sql_runtime/rewards_runs.php');
const api = read('server/api.php');
const strings = {
  de: read('js/config/config_strings_de.js'),
  en: read('js/config/config_strings_en.js'),
  nl: read('js/config/config_strings_nl.js'),
  pt: read('js/config/config_strings_pt.js'),
  zh: read('js/config/config_strings_zh.js'),
};
const config = read('js/config/config-ui.js');
const version = read('src/version.js');
function assert(cond, msg) { if (!cond) throw new Error(msg); }
assert((version.includes('1.9.8:21') && version.includes('hall-flame-highscore-label-r21')) || (version.includes('1.9.8:22') && version.includes('highscore-display-r22')) || (version.includes('1.9.8:23') && version.includes('highscore-display-submit-layout-r23')) || (version.includes('1.9.8:24') && version.includes('version-hall-profile-return-r24')), 'version/cache marker r21/r22/r23/r24 missing');
assert(/bc_global_submit_auth_status/.test(api) && /Global highscores require a bound, logged-in account/.test(api), 'submit gate must remain account-bound');
assert(/function bc_sql_highscore_top/.test(sql), 'SQL top function missing');
const topBody = sql.slice(sql.indexOf('function bc_sql_highscore_top'), sql.indexOf('function bc_sql_public_player_profile_lookup'));
assert(!/EXISTS\s*\(SELECT 1 FROM accounts/i.test(topBody), 'Hall of Flame SQL display must not require matching account row');
const jsonTop = api.slice(api.indexOf("if ($path === '/api/highscores/top'"), api.indexOf('/**\n * -------------------------------------------------------------------------\n * PROFILE SYNC'));
assert(!/bc_json_player_has_active_bound_account/.test(jsonTop), 'Hall of Flame JSON display must not require matching account row');
for (const [name, txt] of Object.entries(strings)) {
  assert(/"menu\.bughunter\.label"\s*:\s*"BUG HUNTER"/.test(txt), `${name} bughunter label must be BUG HUNTER`);
  assert(!/"menu\.bughunter\.label"\s*:\s*"(BUGS|PRAGAS|猎虫)"/.test(txt), `${name} short/localized Bug Hunter label leaked`);
}
assert(/D\("menu\.bughunter\.label",\s*"BUG HUNTER"/.test(config), 'config-ui fallback label must be BUG HUNTER');
console.log('hall-flame-highscore-label-19821-smoke ok');
