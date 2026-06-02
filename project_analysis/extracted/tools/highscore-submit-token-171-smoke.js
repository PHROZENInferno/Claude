#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const anti = read('js/systems/anticheat-system.js');
const api = read('js/services/api-client.js');
const render = read('js/render/render-gameover-screen.js');
assert(/Client validation is advisory only/.test(anti), 'client validation must be advisory, not a silent hard block');
assert(!/if \(!validation\.ok\) \{[\s\S]{0,180}return;[\s\S]{0,60}\}\s*\n\s*app\.run\.scoreSubmitted = true;/.test(anti), 'invalid local plausibility must not return before submit');
assert(/payload\.clientValidationOk = false;[\s\S]*payload\.clientValidationFlags = validation\.flags\.slice\(\)/.test(anti), 'submit payload must preserve local validation flags');
assert(/try \{[\s\S]*request\("\/api\/highscores\/submit"[\s\S]*\} finally \{\s*scoreSubmitInFlight = false;\s*\}/.test(api), 'submit in-flight guard must reset in finally');
assert(/highscoreSubmitWarning/.test(render), 'game-over screen must render submit warning feedback');
assert(/function makeRunFromSubmitPayload/.test(api) && /canSubmitGlobalScore/.test(api), 'api client must recover/validate online run token before submit');
assert(/app\.run\.serverRun/.test(read('js/systems/systems.js')), 'startRun must store server run token snapshot on app.run');
assert(/tokenState/.test(render) && /submitVisible[\s\S]*tokenState/.test(render), 'game-over submit button must not show without publishable token');
console.log('highscore-submit-token-171-smoke ok');
