#!/usr/bin/env node
/* 1.4.9 guard: #xxxx player-name suffix stays internal except Profile name detail. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const policy = read('js/ui/player-name.js');
assert(policy.includes('numeric #xxxx suffix is an internal disambiguator'), 'player-name policy must document internal #xxxx handling');
['stripTag','cleanName','profileName','profileTag','displayName','internalName','nameDetail','publicScoreName'].forEach((fn) => {
  assert(new RegExp(`function\\s+${fn}\\s*\\(`).test(policy), `player-name policy missing ${fn}()`);
});
assert(/function\s+displayName[\s\S]*?return\s+cleanName/.test(policy), 'displayName must return a clean/public name');
assert(/function\s+internalName[\s\S]*?#/.test(policy), 'internalName must preserve internal #tag identity');
assert(/function\s+nameDetail[\s\S]*?"#"/.test(policy), 'nameDetail must expose #tag separately for Profile page');

const profileService = read('js/services/profile-service.js');
assert(/Public\/UI display name deliberately omits the internal #xxxx suffix/.test(profileService), 'profile service must document public display name rule');
assert(/displayName:\s*buildDisplayName/.test(profileService), 'profiles must build displayName through public name policy');
assert(/internalDisplayName:\s*buildInternalName/.test(profileService), 'profiles must retain internalDisplayName');
assert(/nameDetail:\s*buildNameDetail/.test(profileService), 'profiles must retain separate nameDetail');
assert(!/function\s+buildDisplayName[\s\S]{0,240}return\s+`\$\{[^`]+\}#/.test(profileService), 'buildDisplayName must not append #tag');

const menu = read('js/ui/menu-layout.js');
assert(/BCBSDCPlayerNames\?\.profileName/.test(menu), 'menu must use profileName without #tag');
assert(!/PLAYER:\s*`?\$\{[^}]+\}#/.test(menu), 'menu must not render fused Name#Tag');

const flame = read('js/gfx/screen-flame-gfx.js');
assert(/publicScoreName/.test(flame), 'leaderboards must use publicScoreName');
assert(/replace\(\/\\s\*#\\s\*\\d\{4,8\}/.test(flame), 'leaderboard fallback must strip #xxxx');

const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(/Name detail/.test(profileGfx), 'Profile page must label separate name detail');
assert(/profileDetail/.test(profileGfx), 'Profile page must render profileDetail helper');
assert(/visibleName/.test(profileGfx), 'Profile social rows must use visibleName helper');

const inputProfile = read('js/input/input-profile-router.js');
assert(/visibleName/.test(inputProfile), 'profile router must sanitize incoming display names');

console.log('name-policy-1390-smoke ok');
