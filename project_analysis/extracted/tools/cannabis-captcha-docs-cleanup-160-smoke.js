#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel){ return fs.existsSync(path.join(root, rel)); }
function assert(cond, msg){ if(!cond) throw new Error(msg); }

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'active version must be 1.9.8');

const rootMd = fs.readdirSync(root).filter(f => f.endsWith('.md')).sort();
assert(rootMd.length === 1 && rootMd[0] === 'README.md', 'only README.md may remain in project root');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('BCBSDCR1.6.7') && changelog.includes('Cannabis Captcha'), 'changelog missing 1.6.7 entry or captcha history');
assert(changelog.includes('Root-MD-Archivimport bis 1.6.7') || changelog.includes('Root-MD-Archivimport bis 1.6.2'), 'changelog missing root markdown archive import');
assert(changelog.includes('Import aus `BCBSDCR1.5.9_sql-schema-auth-security-antibot_patch_notes.md`'), 'changelog must contain imported root patch notes');

for (const rel of ['docs/API.md','docs/SECURITY.md','docs/INSTALLATION.md','docs/ARCHITECTURE.md','docs/PRELOAD_AND_ASSETS.md','docs/RUNTIME_DIAGNOSTICS_AND_DEVICE_SMOKES.md','docs/DOCUMENTATION_AUDIT.md','docs/PROJECT_FILE_INVENTORY.md']) {
  const body = read(rel);
  assert(body.includes('1.9.8 / BCBSDC2-1.9.8') || body.includes('1.6.7'), `${rel} missing current documentation/version context`);
}

for (const rel of ['server/captcha.php','server/captcha_new.php','server/captcha_render.php','server/captcha_verify.php']) assert(exists(rel), `${rel} missing`);
const captcha = read('server/captcha.php');
assert(captcha.includes('Cannabis-Blätter') && captcha.includes('Blüten') && captcha.includes('Trichome') && captcha.includes('Blattfinger'), 'captcha task labels missing');
assert(captcha.includes('answer_hash') && captcha.includes('password_verify'), 'captcha answer must be hashed and verified server-side');
assert(captcha.includes('Cache-Control: no-store'), 'captcha render must be no-store');
assert(captcha.includes('bc_require_captcha_payload') && captcha.includes('bc_require_admin_captcha'), 'captcha requirement helpers missing');

const api = read('server/api.php');
assert(api.includes('/api/captcha/new') && api.includes('/api/captcha/render') && api.includes('/api/captcha/verify'), 'captcha API routes missing');

const accounts = read('server/sql_runtime/accounts.php');
assert(/function bc_sql_account_bind_start[\s\S]*bc_require_captcha_payload\(\$payload, 'account_auth'\)/.test(accounts), 'SQL account bind/create must require captcha');
assert(!accounts.includes('p.display_name'), 'SQL account resolver must not guess players.display_name');
assert(accounts.includes('LOWER(p.player_name) = :needle_name_player'), 'SQL account resolver must use players.player_name with unique PDO placeholder');

const storage = read('server/storage.php');
assert(/function bc_account_bind_start[\s\S]*bc_require_captcha_payload\(\$payload, 'account_auth'\)/.test(storage), 'fallback account bind/create must require captcha');
const adminAuth = read('server/admin_auth.php');
assert(adminAuth.includes('bc_require_admin_captcha'), 'admin auth must require captcha');

const apiClient = read('js/services/api-client.js');
assert(apiClient.includes('captchaNew') && apiClient.includes('captchaVerify') && apiClient.includes('captchaRenderUrl'), 'client captcha API helpers missing');
const profileRouter = read('js/input/input-profile-router.js');
assert(profileRouter.includes('loadAccountCaptcha') && profileRouter.includes('captchaAnswer'), 'profile account captcha UI state missing');
const dialogs = read('js/ui/dialogs.js');
assert(dialogs.includes('profileAccountCaptchaImage') && dialogs.includes('compactDialog'), 'mobile captcha dialog layout missing');
const admin = read('admin.html');
assert(admin.includes('captchaBox') && admin.includes('inputmode="numeric"') && admin.includes('X-BCBSDC-Captcha-Token'), 'admin captcha UI/header missing');

for (const rel of ['assets/captcha/cannabis-leaf.svg','assets/captcha/cannabis-bud.svg','assets/captcha/trichome.svg','assets/captcha/leaf-fingers.svg']) assert(exists(rel), `${rel} missing`);
console.log('cannabis-captcha-docs-cleanup-160-smoke OK');
