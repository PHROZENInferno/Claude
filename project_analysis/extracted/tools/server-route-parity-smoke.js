#!/usr/bin/env node
/*
 * 1.4.9 server route parity guard.
 * Ensures gameplay-critical client routes exist in both SQL and JSON/file flows
 * and that SQL-runtime failure can fall back to JSON for those routes.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const apiPath = path.join(root, 'server/api.php');
const api = fs.readFileSync(apiPath, 'utf8');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function countRoute(route) {
  const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return (api.match(new RegExp(`['\"]${escaped}['\"]`, 'g')) || []).length;
}

function hasRoute(route) {
  return countRoute(route) > 0;
}

function sliceBetween(startNeedle, endNeedle) {
  const start = api.indexOf(startNeedle);
  const end = api.indexOf(endNeedle, start + startNeedle.length);
  assert(start >= 0 && end > start, `Cannot slice ${startNeedle} .. ${endNeedle}`);
  return api.slice(start, end);
}

const sqlStart = api.indexOf('if (bc_sql_enabled()) {');
const sqlEnd = api.indexOf("bc_log_security('sql_runtime_exception'", sqlStart);
assert(sqlStart >= 0 && sqlEnd > sqlStart, 'Cannot locate SQL route block');
const sqlBlock = api.slice(sqlStart, sqlEnd);
const fallbackBlock = sliceBetween('$jsonFallbackPaths = [', '$safeSocialFallbackPaths = [');
const safeSocialBlock = sliceBetween('$safeSocialFallbackPaths = [', '// Social GET endpoints');
const jsonBlock = api.slice(api.indexOf('try {', api.indexOf('if (bc_sql_enabled()) {') + 1));

const groups = [
  {
    name: 'session start',
    aliases: ['/api/sessions/start', '/sessions/start'],
    requireFallback: true,
  },
  {
    name: 'session refresh',
    aliases: ['/api/sessions/refresh', '/sessions/refresh'],
    requireFallback: true,
  },
  {
    name: 'session verify',
    aliases: ['/api/sessions/verify', '/sessions/verify'],
    requireFallback: true,
  },
  {
    name: 'run start',
    aliases: ['/api/runs/start', '/runs/start'],
    requireFallback: true,
  },
  {
    name: 'highscore submit',
    aliases: ['/api/highscores/submit', '/highscores/submit'],
    requireFallback: true,
  },
  {
    name: 'run end submit alias',
    aliases: ['/api/runs/end', '/runs/end'],
    requireFallback: true,
  },
  {
    name: 'friends list',
    aliases: ['/api/friends/list', '/friends/list'],
    requireFallback: true,
    requireSafeSocialFallback: true,
  },
];

for (const group of groups) {
  for (const route of group.aliases) {
    assert(hasRoute(route), `${group.name}: missing route alias ${route}`);
    assert(sqlBlock.includes(route), `${group.name}: SQL block missing ${route}`);
    assert(jsonBlock.includes(route), `${group.name}: JSON/file block missing ${route}`);
    if (group.requireFallback) {
      assert(fallbackBlock.includes(route) || safeSocialBlock.includes(route), `${group.name}: SQL->JSON fallback list missing ${route}`);
    }
    if (group.requireSafeSocialFallback) {
      assert(safeSocialBlock.includes(route), `${group.name}: safe social fallback missing ${route}`);
      assert(api.includes('bc_social_fallback_friends_list'), `${group.name}: fallback handler missing`);
    }
  }
}

assert(api.includes('bc_sql_create_run') && api.includes('bc_create_run'), 'run start SQL/JSON handlers are not both present');
assert(api.includes('bc_sql_submit_highscore') && api.includes('bc_highscore_soft_reject_payload'), 'highscore SQL/JSON soft-submit handlers are incomplete');
assert(api.includes('bc_sql_create_server_session') && api.includes('bc_create_server_session'), 'session start SQL/JSON handlers are not both present');
assert(api.includes('bc_sql_social_friends_list') && api.includes('bc_social_fallback_friends_list'), 'friends list SQL/fallback handlers are not both present');

console.log('server-route-parity-smoke ok');
