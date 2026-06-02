#!/usr/bin/env node
const fs = require('fs');
function read(p){return fs.readFileSync(p,'utf8');}
function assert(cond,msg){if(!cond){console.error('FAIL:',msg);process.exit(1);}}
const version = read('src/version.js');
const input = read('js/input/input-profile-router.js');
const dom = read('js/input/dom-inputs.js');
const gfx = read('js/gfx/screen-profile-gfx.js');
const layout = read('js/ui/dialogs.js');
const ptr = read('js/input/input-pointer-router.js');
const sql = read('server/sql_runtime/accounts.php');
const storage = read('server/storage.php');
const admin = read('admin.html');
const security = read('docs/SECURITY.md');
const api = read('docs/API.md');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version marker must be 1.9.7');
assert(input.includes('if (mode === "bind") core.loadAccountCaptcha?.();'), 'captcha may load for bind/create only');
assert(!input.includes('if (mode === "login" || mode === "bind") core.loadAccountCaptcha?.();'), 'login must not load captcha');
assert(input.includes('BCBSDC_API.loginAccount({ identifier, password })'), 'login payload must not send captcha');
assert(!/function bc_sql_account_login\(array \$payload\): array\s*\{\s*if \(function_exists\('bc_require_captcha_payload'\)\)/s.test(sql), 'SQL login must not require captcha');
assert(!/function bc_account_login\(array \$payload\): array\s*\{\s*if \(function_exists\('bc_require_captcha_payload'\)\)/s.test(storage), 'JSON login must not require captcha');
assert(sql.includes('function bc_sql_account_bind_start') && /function bc_sql_account_bind_start[\s\S]*bc_require_captcha_payload\(\$payload, 'account_auth'\)/.test(sql), 'SQL account bind/create must require captcha');
assert(storage.includes('function bc_account_bind_start') && /function bc_account_bind_start[\s\S]*bc_require_captcha_payload\(\$payload, 'account_auth'\)/.test(storage), 'JSON account bind/create must require captcha');
assert(dom.includes('case scenes.PROFILE_LOGIN:\n        return ["identifier", "password"];'), 'login DOM fields must exclude captcha');
const loginBlock = gfx.match(/if \(app\.scene === Scenes\.PROFILE_LOGIN\) \{[\s\S]*?\n  \}/);
assert(loginBlock && !loginBlock[0].includes('drawAccountCaptcha'), 'login screen must not draw captcha');
assert(layout.includes('captchaStacked') && layout.includes('accountButtonsStacked'), 'captcha layout must have stacked mobile safeguards');
assert(ptr.includes('profileAccountCaptchaRefresh') && ptr.includes('loadAccountCaptcha'), 'captcha refresh must be clickable/touchable');
assert(admin.includes('overflow:hidden') && admin.includes('.captchaRow>*{min-width:0}'), 'admin captcha layout must prevent overflow');
assert(security.includes('Der normale Player-Login bleibt captcha-frei'), 'security docs must state captcha-free normal player login');
assert(api.includes('Der normale Account-/Player-Login sendet keine Captcha-Daten'), 'API docs must state login payload excludes captcha');
console.log('auth-session-inactivity-162-smoke ok');
