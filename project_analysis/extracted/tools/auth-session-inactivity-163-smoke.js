#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version must be 1.9.8');
assert(version.includes('PREVIOUS_VERSION: "1.9.7"'), 'previous version must be 1.9.7');

const api = read('js/services/api-client.js');
assert(api.includes('SESSION_LAST_ACTIVITY_KEY'), 'session last activity storage key missing');
assert(api.includes('AUTH_INACTIVITY_LIMIT_MS = 60 * 60 * 1000'), 'client inactivity limit must be 60 minutes');
assert(api.includes('saveSession(result, true)'), 'account login must persist authenticated session');
assert(/async function bindAccountStart[\s\S]*saveSession\(result\)/.test(api), 'password-only bind response session must be persisted');
assert(api.includes('hasAuthenticatedSessionForPlayer'), 'profile unlock helper missing');
assert(api.includes('clearStoredSession("active_logout")'), 'active logout must clear persisted session');
assert(!api.includes('__BCBSDC_ACCOUNT_LOGOUT_BEACON_BOUND__'), 'pagehide must not auto-logout authenticated accounts');
assert(api.includes('bcbsdc:session-cleared'), 'session clear event missing');

const profile = read('js/input/input-profile-router.js');
assert(profile.includes('hasUnlockedSessionForProfile'), 'profile router must check unlocked authenticated session');
assert(profile.includes('!hasUnlockedSessionForProfile(app.selectedProfile)'), 'selected bound profile must prompt only when no valid session exists');
assert(profile.includes('bcbsdc:session-cleared'), 'profile router must react to inactivity logout');
assert(profile.includes('60 Minuten Inaktivität'), 'user-facing inactivity logout message missing');

const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('!core.hasUnlockedSessionForProfile?.(row.profile)'), 'profile row selection must not prompt when valid session exists');

const config = read('server/config.php');
assert(config.includes("SESSION_TTL_SECONDS") && config.includes('?: 3600'), 'server default session ttl must be 3600 seconds');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('BCBSDCR1.6.7') && changelog.includes('60 Minuten Inaktivität'), 'changelog missing 1.6.7 auth session entry');
console.log('auth-session-inactivity-163-smoke OK');
