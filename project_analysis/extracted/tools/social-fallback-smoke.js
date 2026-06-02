#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const bootstrap = read('server/bootstrap.php');
const fallback = read('server/social_fallback.php');
const api = read('server/api.php');

assert(/social_fallback\.php/.test(bootstrap), 'bootstrap must include social_fallback.php');
assert(/function\s+bc_social_fallback_friends_list[\s\S]*'friends'\s*=>\s*\[\][\s\S]*'incoming'\s*=>\s*\[\][\s\S]*'outgoing'\s*=>\s*\[\]/.test(fallback), 'friends/list fallback must return safe empty arrays');
assert(/function\s+bc_social_fallback_messages_list[\s\S]*'messages'\s*=>\s*\[\]/.test(fallback), 'messages fallback must return safe empty arrays');
assert(/socialAvailable'\s*=>\s*false/.test(fallback), 'fallback must explicitly flag socialAvailable=false');
assert(/bc_social_fallback_unavailable[\s\S]*503[\s\S]*social_unavailable/.test(fallback), 'write endpoints must fail as explicit social_unavailable');
assert(/\$jsonFallbackPaths[\s\S]*\/api\/friends\/list[\s\S]*\/friends\/list/.test(api), 'SQL exception fallback list must include friends/list');
assert(/if \(\$path === '\/api\/friends\/list'[\s\S]*bc_social_fallback_friends_list/.test(api), 'file/json route must serve friends/list fallback');
assert(/if \(\$path === '\/api\/messages\/inbox'[\s\S]*bc_social_fallback_messages_list\('inbox'/.test(api), 'file/json route must serve inbox fallback');
assert(/if \(\$path === '\/api\/messages\/send'[\s\S]*bc_social_fallback_unavailable\('messages\/send'\)/.test(api), 'messages/send must be explicit unavailable fallback');

console.log('social-fallback-smoke ok');
