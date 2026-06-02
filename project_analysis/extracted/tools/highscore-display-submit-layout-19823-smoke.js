#!/usr/bin/env node
const fs = require('fs');
const read = (p) => fs.readFileSync(p, 'utf8');
function assert(cond, msg) { if (!cond) throw new Error(msg); }

const version = read('src/version.js');
const sql = read('server/sql_runtime/rewards_runs.php');
const api = read('server/api.php');
const render = read('js/render/render-gameover-screen.js');
const anticheat = read('js/systems/anticheat-system.js');
const pointer = read('js/input/input-pointer-router.js');

assert((version.includes('1.9.8:23') && version.includes('highscore-display-submit-layout-r23')) || (version.includes('1.9.8:24') && version.includes('version-hall-profile-return-r24')), 'version/cache marker r23/r24 missing');

const topStart = sql.indexOf('function bc_sql_highscore_top');
const topEnd = sql.indexOf('function bc_sql_public_player_profile_lookup');
assert(topStart >= 0 && topEnd > topStart, 'SQL top function range missing');
const topBody = sql.slice(topStart, topEnd);
assert(/r19 working[\s\S]*display semantics/.test(topBody), 'SQL top must document r19 Hall display compatibility');
assert(!/WHERE\s+anticheat_status\s*=\s*\\'valid\\'/i.test(topBody), 'Hall display query must not be strict-valid only');
assert(!/EXISTS\s*\(SELECT 1 FROM accounts/i.test(topBody), 'Hall display must not require matching bound account row');
assert(/mode IN \('/.test(topBody) && /periodStartMsFilter/.test(topBody), 'Hall display must keep mode and period filtering');
assert(/SELECT id, run_id FROM highscores WHERE mode = :mode AND anticheat_status = 'valid'/.test(sql), 'submit rank path must keep current valid-only security ranking');

const jsonTopStart = api.indexOf("if ($path === '/api/highscores/top'");
const jsonTopEnd = api.indexOf('/**\n * -------------------------------------------------------------------------\n * PROFILE SYNC');
assert(jsonTopStart >= 0 && jsonTopEnd > jsonTopStart, 'JSON top handler range missing');
const jsonTop = api.slice(jsonTopStart, jsonTopEnd);
assert(/r23 Hall-of-Flame display compatibility/.test(jsonTop), 'JSON fallback must document r23 display compatibility');
assert(!/\$s\['risk'\]/.test(jsonTop) && !/\$s\['flags'\]/.test(jsonTop), 'JSON fallback must mirror r19 display semantics without extra risk/flags hiding');
assert(/bc_global_submit_auth_status/.test(api) && /Global highscores require a bound, logged-in account/.test(api), 'submit gate must remain account-bound');

assert(/const footerTop = panelY \+ panelH - footerH/.test(render), 'game-over footer top guard missing');
assert(/const statusBottom = buttonBlock\.y -/.test(render), 'submit status bottom must be anchored above buttons');
assert(/const drawStatusLine =/.test(render), 'submit status must use guarded line writer');
assert(/Utils\.roundRect\(ctx, teaseX, statusTop, teaseW, statusH/.test(render), 'submit status must have its own clipped panel');
assert(!/const statusY =/.test(render), 'old baseline-only submit status layout must not remain');

assert(/const ready = !!app\.run\.highscoreEligible/.test(anticheat) && /tokenState\.ok === true/.test(anticheat), 'current submit ready gate missing in anticheat system');
assert(/const ready = !!run\.highscoreEligible/.test(pointer) && /tokenState\.ok === true/.test(pointer), 'current submit ready gate missing in pointer handler');
console.log('highscore-display-submit-layout-19823-smoke ok');
