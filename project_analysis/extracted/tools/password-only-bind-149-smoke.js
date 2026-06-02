#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const profileRouter = read('js/input/input-profile-router.js');
assert(profileRouter.includes('bindMethod === "email_password" ? "email_password" : "player_password"'), 'client must default bind flow to player_password');
assert(profileRouter.includes('Playername#Tag wurde mit Passwort gebunden.'), 'client must complete password-only bind without code scene');
assert(profileRouter.includes('email: bindMethod === "email_password" ? email : ""'), 'client must not send fake email for player-password bind');

const gfx = read('js/gfx/screen-profile-gfx.js');
assert(gfx.includes('PLAYER#TAG + PASS'), 'bind dialog must expose player-tag password option');
assert(gfx.includes('E-MAIL + PASS'), 'bind dialog must expose email-password option');
assert(gfx.includes('Playername + interne #ID mit Passwort binden.'), 'bind dialog must explain player-tag bind');

const dom = read('js/input/dom-inputs.js');
assert(dom.includes('bindMethod === "email_password") ? ["email", "password"] : ["password"]'), 'DOM inputs must hide email in player-password bind');

const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('profileAccountBindPlayerMode'), 'pointer router must hit player bind mode');
assert(pointer.includes('profileAccountBindEmailMode'), 'pointer router must hit email bind mode');

const sql = read('server/sql_runtime/accounts.php');
assert(sql.includes("$playerBind = $bindMethod === 'player_password' || $email === '';"), 'SQL bind must support password-only mode');
assert(sql.includes("hash('sha256', 'player-password:' . $playerId)"), 'SQL bind must derive deterministic player-password account key');
assert(sql.includes("'passwordOnly' => true"), 'SQL password-only bind must return passwordOnly flag');
assert(sql.includes("LOWER(CONCAT(player_name, '#', COALESCE(player_tag, '0000')))"), 'SQL login must accept Player#Tag identifier');

const storage = read('server/storage.php');
assert(storage.includes("$playerBind = $bindMethod === 'player_password' || $email === '';"), 'fallback bind must support password-only mode');
assert(storage.includes("'passwordOnly' => true"), 'fallback password-only bind must return passwordOnly flag');
assert(storage.includes('$tagIdentifier'), 'fallback login must accept Player#Tag identifier');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('BCBSDCR1.4.9_password-only-bind_patch_notes.md'), 'changelog must reference 1.4.9 patch note');
console.log('password-only-bind-149-smoke ok');
