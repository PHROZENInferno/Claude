/* 1.4.9 guard: Profile logout click path, account bind/login copy, and AV settings two-column layout. */
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ throw new Error(msg); } }
const pointer = read('js/input/input-pointer-router.js');
const profile = read('js/input/input-profile-router.js');
const gfxProfile = read('js/gfx/screen-profile-gfx.js');
const settings = read('js/gfx/screen-settings-gfx.js');
const api = read('js/services/api-client.js');

assert(/profileLogout[\s\S]*hitRect\(core\.app\.ui\.profileLogout, x, y\)[\s\S]*await core\.logoutActiveProfile\(core\.app\)/.test(pointer), 'PROFILE_STATS logout button must be routed to logoutActiveProfile');
assert(/core\.define\("logoutActiveProfile",\s*async function logoutActiveProfile/.test(profile), 'logoutActiveProfile must be async so server logout can complete');
assert(/BCBSDC_API\?\.logoutAccount\?\.\(/.test(profile), 'logoutActiveProfile must call API logoutAccount');
assert(/PlayerProfile\.clearActiveProfile/.test(profile) && /Player\.clear/.test(profile), 'logoutActiveProfile must clear active local profile/player state');
assert(/logoutResult\?\.offline \? "Lokal abgemeldet/.test(profile), 'offline logout must still clear local session with visible message');
assert(/async function logoutAccount/.test(api) && /localStorage\.removeItem\(SESSION_STORAGE_KEY\)/.test(api), 'API logout must clear stored session');
assert(/Name oder E-Mail/.test(gfxProfile), 'Login dialog must keep playernick-or-email identifier copy');
assert(/E-Mail.*Passwort/.test(gfxProfile) && /BIND NOW/.test(gfxProfile), 'Bind dialog must keep email/password bind action');
assert(/const desktopColumns = !compact && panel\.w >= 760/.test(settings), 'AV settings must enable desktop two-column layout');
assert(/drawSectionTitle\("AUDIO"/.test(settings) && /drawSectionTitle\("VIDEO"/.test(settings), 'AV settings must render separate Audio and Video sections');
console.log('profile-account-logout-settings smoke ok');
