#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error('FAIL:', msg); process.exit(1); } }
const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'active version must be 1.9.8');
const rewards = read('server/sql_runtime/rewards_runs.php');
assert(rewards.includes('AND (:periodStartMsZero = 0 OR created_ms >= :periodStartMsFilter)'), 'top query must use split period placeholders');
assert(rewards.includes("bindValue(':periodStartMsZero'") && rewards.includes("bindValue(':periodStartMsFilter'"), 'both period placeholders must be bound');
assert(!rewards.includes("bindValue(':periodStartMs',"), 'stale :periodStartMs bind must not remain');
const anti = read('js/systems/anticheat-system.js');
assert(anti.includes('result?.ok && result.accepted === true && result.entry'), 'submit handler must require accepted persisted entry');
assert(anti.includes('app.run.scoreSubmitted = false;') && anti.includes('app.run.highscoreCheckPending = false;'), 'submit handler must clear pending/retry state on failure');
const gameover = read('js/render/render-gameover-screen.js');
assert(gameover.includes('const buttons = [];') && gameover.includes('buttonCols = columns === 1 ? 2 : buttons.length'), 'mobile gameover buttons must use compact grid layout');
const flame = read('js/gfx/screen-flame-gfx.js');
assert(flame.includes('const rowH = w < 230 ? 42 : 40;') && flame.includes('LVL ${Math.max(0, Math.round(row.level || 0))}') && flame.includes('KILLS ${Math.max(0, Math.round(row.kills || 0))}') && flame.includes('BUDS ${Math.max(0, Math.round(row.buds || 0))}') && flame.includes('fitText(ctx, row.name') && flame.includes('because the marker can collide with score/name columns'), 'leaderboard rows must guard overflow/profile overlay');
console.log('OK highscore submit/board regression smoke 1.6.7');
