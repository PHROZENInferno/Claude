#!/usr/bin/env node
'use strict';
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'version must be 1.9.8');
const hub = read('js/gfx/screen-hub-layout-gfx.js');
assert(hub.includes('Hall of Flame 1.9.7: bewusst clean') && hub.includes('Keine animierten Partikel') && hub.includes('return;'), 'Hall of Flame backdrop must bypass FX');
const flame = read('js/gfx/screen-flame-gfx.js');
assert(flame.includes('const rowH = w < 230 ? 42 : 40;'), 'leaderboard rows must be taller for details');
assert(flame.includes('LVL ${Math.max(0, Math.round(row.level || 0))}') && flame.includes('KILLS ${Math.max(0, Math.round(row.kills || 0))}') && flame.includes('BUDS ${Math.max(0, Math.round(row.buds || 0))}'), 'leaderboard rows must show level/kills/buds');
assert(flame.includes('app.ui.hallProfileRows.push') && flame.includes('playerId: row.playerId'), 'leaderboard player rows must stay clickable');
const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(profileGfx.includes('socialRelationLabel') && profileGfx.includes('WRITE MSG') && profileGfx.includes('CANCEL FRIEND'), 'public profile must show message and relation-aware friend button');
assert(profileGfx.includes('socialSearch') && profileGfx.includes('SEARCH PLAYERS BY NAME') && profileGfx.includes('social:search'), 'messenger must render player search results');
const profileInput = read('js/input/input-profile-router.js');
assert(profileInput.includes('searchSocialPlayers') && profileInput.includes('searchPlayers') && profileInput.includes('refreshPublicProfileRelation'), 'profile input router must support search and relation refresh');
const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('ui.socialSearch') && pointer.includes('row.player?.playerId') && pointer.includes('openPublicPlayerProfile(row.player.playerId'), 'pointer router must open profiles from search results');
const api = read('js/services/api-client.js');
assert(api.includes('async function searchPlayers') && api.includes('/api/profiles/search'), 'API client must expose player search');
const server = read('server/api.php');
assert(server.includes('/api/profiles/search') && server.includes('bc_sql_social_player_search') && server.includes('bc_public_player_profile_search'), 'server must expose SQL and JSON player search');
const social = read('server/sql_runtime/social.php');
assert(social.includes('function bc_sql_social_player_search') && social.includes("in_array($action, ['cancel', 'remove', 'unfriend', 'delete']"), 'SQL social must support search and friend cancellation');
console.log('hall-profile-social-search-176-smoke ok');
