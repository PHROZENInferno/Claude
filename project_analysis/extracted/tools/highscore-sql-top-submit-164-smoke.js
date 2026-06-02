#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }
const rewards = read('server/sql_runtime/rewards_runs.php');
assert(!rewards.includes('(:periodStartMs = 0 OR created_ms >= :periodStartMs)'), 'SQL top query must not reuse :periodStartMs twice with native PDO prepares');
assert(rewards.includes(':periodStartMsZero') && rewards.includes(':periodStartMsFilter'), 'SQL top query must use unique PDO placeholders for period filter');
assert(/function\s+bc_sql_highscore_top/.test(rewards), 'SQL highscore top function missing');
assert(/INSERT INTO highscores[\s\S]*:mode/.test(rewards), 'SQL submit must insert highscore mode');
assert(/SELECT id, run_id FROM highscores WHERE mode = :mode/.test(rewards), 'SQL submit rank check must use persisted mode');
const api = read('js/services/api-client.js');
assert(api.includes('mode: payload.mode || currentRun.mode'), 'submitScore must preserve payload score mode over run fallback');
assert(api.includes('scoreMode: payload.mode || currentRun.mode'), 'submitScore must send explicit scoreMode');
assert(api.includes('arcadeVariant: payload.arcadeVariant || currentRun.arcadeVariant || ""'), 'submitScore must preserve arcade variant');
const gameOver = read('js/render/render-gameover-screen.js');
assert(gameOver.includes('submitAccepted') && gameOver.includes('submitRejected'), 'Game over screen must distinguish accepted vs locally queued/rejected submit');
console.log('OK highscore SQL top/submit regression smoke 1.6.7');
