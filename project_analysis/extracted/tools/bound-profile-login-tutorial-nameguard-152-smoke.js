#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg){ if(!cond) throw new Error(msg); }
const version = read('src/version.js');
const build = read('js/config/config-build.js');
const profileRouter = read('js/input/input-profile-router.js');
const pointerRouter = read('js/input/input-pointer-router.js');
const profileService = read('js/services/profile-service.js');
const profileGfx = read('js/gfx/screen-profile-gfx.js');
const tutorial = read('js/game/tutorial-focus.js');
const sqlProfiles = read('server/sql_runtime/profiles_sessions.php');
const sqlCore = read('server/sql_runtime/core.php');
const changelog = read('docs/CHANGELOG.md');
assert(version.includes('VERSION: "1.9.8"'), 'version marker must be 1.5.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must be BCBSDC2-1.9.8');
assert(build.includes('BUILD_CHANNEL: "admin-terpmatch-scroll-audit"'), 'build channel missing');
assert(profileRouter.includes('isPasswordProtectedProfile') && profileRouter.includes('openPasswordLoginForProfile'), 'protected profile helpers missing');
assert(profileRouter.includes('Dieses Profil ist gebunden. Passwort eingeben.') && profileRouter.includes('return false;'), 'startWithSelectedProfile must gate protected local profiles');
assert(pointerRouter.includes('core.isPasswordProtectedProfile?.(row.profile)') && pointerRouter.includes('core.openPasswordLoginForProfile?.(row.profile'), 'profile row selection must open password login');
assert(profileService.includes('error: "duplicate_name"') && profileService.includes('Name bereits vergeben!'), 'local exact duplicate name guard missing');
assert(profileGfx.includes('app.profileCreateError') && profileGfx.includes('Login required'), 'profile UI must show duplicate/protected state');
assert(tutorial.includes('FOCUS_APPROACH_TO_CENTER = 0.40') && tutorial.includes('FOCUS_FALL_SECONDS') && tutorial.includes('FOCUS_ZOOM_SECONDS = 3.0'), 'tutorial 40% fall + 3s zoom missing');
assert(sqlProfiles.includes('bc_sql_assert_bound_profile_session') && sqlProfiles.includes('bound_profile_login_required'), 'SQL bound profile session guard missing');
assert(sqlCore.includes('duplicate_exact_name') && sqlCore.includes('Name bereits vergeben!'), 'SQL exact duplicate name guard missing');
assert(changelog.includes('BCBSDCR1.5.4_password-only-bind-login-repair_patch_notes.md'), 'changelog missing 1.5.4 patch note');
console.log('password-only-bind-login-repair-152-smoke OK');
