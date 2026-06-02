#!/usr/bin/env node
const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8')}
function assert(c,m){if(!c) throw new Error(m)}
const admin = read('admin.html');
const api = read('server/api.php');
const sqlAdmin = read('server/sql_runtime/admin.php');
const storage = read('server/storage.php');
const tutorial = read('js/game/tutorial-focus.js');
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.5.8');
for (const fn of ['bc_sql_admin_player_detail','bc_sql_admin_player_create','bc_sql_admin_account_reset_password','bc_sql_admin_account_ban','bc_sql_admin_account_update']) assert(sqlAdmin.includes(`function ${fn}`), `SQL admin function missing: ${fn}`);
for (const fn of ['bc_admin_player_detail','bc_admin_player_create','bc_admin_account_reset_password','bc_admin_account_ban','bc_admin_account_update']) assert(storage.includes(`function ${fn}`), `JSON admin function missing: ${fn}`);
for (const route of ['/api/admin/player/detail','/api/admin/player/create','/api/admin/account/reset-password','/api/admin/account/ban','/api/admin/account/update']) assert(api.includes(route), `API route missing: ${route}`);
for (const ui of ['adminCreatePlayer','adminResetPassword','adminBanAccount','adminDeleteAccount','playerDetailHtml']) assert(admin.includes(`function ${ui}`) || admin.includes(`async function ${ui}`), `admin UI function missing: ${ui}`);
assert(!/verified_ms = COALESCE\(verified_ms, :now\), updated_ms = :now/.test(sqlAdmin), 'reset-password must not reuse :now placeholder');
assert(sqlAdmin.includes(':verified_now') && sqlAdmin.includes(':updated_now'), 'reset-password must use distinct PDO placeholders');
assert(tutorial.includes('if (y < centerY) return false;'), 'tutorial scan must wait until entity reaches 50% gameplay field height');
assert(tutorial.includes('const targetY = rectY + rectH * 0.50;'), 'tutorial focus must target gameplayfield vertical center');
assert(tutorial.includes('entry.playRect || st.playRect'), 'tutorial overlay must use stored gameplay playRect');
console.log('admin-password-reset-tutorial-field-center-157 ok');
