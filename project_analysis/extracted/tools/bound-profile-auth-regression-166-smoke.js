#!/usr/bin/env node
/* Regression guard for BCBSDCR1.6.7 bound local profile auth gating. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg){ if(!cond){ throw new Error(msg); } }
const version = read('src/version.js');
const profileService = read('js/services/profile-service.js');
const profileRouter = read('js/input/input-profile-router.js');
const profilesSql = read('server/sql_runtime/profiles_sessions.php');
const publicSql = read('server/sql_runtime/rewards_runs.php');
const api = read('server/api.php');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'active version must be 1.9.8');
assert(profileService.includes('PROTECTED_KEY') && profileService.includes('markProfileProtected') && profileService.includes('isProfileProtected'), 'profile service must persist local protected-profile markers');
assert(profileRouter.includes('refreshServerProtectionState') && profileRouter.includes('Passwortgeschütztes Profil. Passwort eingeben.'), 'profile router must re-check server protection before local SELECT');
assert(profileRouter.includes('PlayerProfile.markProfileProtected') && profileRouter.includes('await Player.syncFromServer()'), 'successful login/bind must mark protected and sync must gate before active profile is set');
assert(!/PlayerProfile\.setActiveProfile\(app\.selectedProfile\.playerId\);\s*\n\s*Player\.setProfile/.test(profileRouter), 'active profile must not be set before server sync/auth gate');
assert(profilesSql.includes('bc_sql_apply_bound_account_public_flags'), 'SQL profile sync must expose bound account flags schema-safely');
assert(publicSql.includes('bc_sql_apply_bound_account_public_flags'), 'public profile lookup must expose bound account flags for auth-gate refresh');
assert(api.includes('bc_sql_sync_player_profile') && api.includes('$payload'), 'SQL profile sync route must pass request context for session verification');
assert(!profileRouter.includes('players.display_name') && !profilesSql.includes('players.display_name') && !publicSql.includes('players.display_name'), 'must not reintroduce guessed players.display_name column');
console.log('OK bound profile auth regression smoke 1.6.7');
