#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const render = read('js/render/render-gameover-screen.js');
assert(/app\.run\?\.highscoreSubmitReady === true/.test(render), 'render gate must require explicit highscoreSubmitReady true');
assert(/app\.run\?\.verifiedRun === true/.test(render), 'render gate must require verified server run');
assert(/!submitRejected/.test(render), 'render gate must hide button after server reject');
assert(/tokenState\?\.ok === true/.test(render), 'render gate must require valid token preflight');
assert(/const submitVisible = submitPossible/.test(render), 'submit button visibility must be tied to full preflight');

const pointer = read('js/input/input-pointer-router.js');
assert(/run\.highscoreSubmitReady === true/.test(pointer), 'click handler must require explicit ready true');
assert(/run\.verifiedRun === true/.test(pointer), 'click handler must require verified run');
assert(/!rejected/.test(pointer), 'click handler must refuse rejected submit state');
assert(/tokenState\.ok === true/.test(pointer), 'click handler must require token preflight');

const ac = read('js/systems/anticheat-system.js');
assert(/app\.run\.verifiedRun === true/.test(ac), 'eligibility/submit must require verified run');
assert(/app\.run\.highscoreSubmitReady === true/.test(ac), 'submit must require explicit ready true');
assert(/markCurrentRunUsed/.test(ac), 'rejected submit must mark token used');
assert(/app\.run\.highscoreEligible = false/.test(ac), 'rejected/failed submit must disable eligibility');
assert(/app\.run\.serverRun\.used = true/.test(ac), 'submit result must mark mirrored serverRun used');

assert(/const browserOffline = typeof navigator !== "undefined" && navigator\.onLine === false/.test(ac), 'eligibility must use live browser offline state instead of stale cached API status');
assert(!/checkHighscoreEligibility[\s\S]*getApiStatus\?\.\(\)\?\.online === false/.test(ac), 'eligibility must not block verified submit on stale cached API offline status');

assert(/function recheckPreservedHighscoreEligibility/.test(ac), 'preserved server-run tokens must be rechecked after reconnect');
assert(/global\.addEventListener\?\.\("online"/.test(ac), 'browser online event must recheck preserved tokens');
assert(/bcbsdc:api-status/.test(ac) && /event\?\.detail\?\.online === true/.test(ac), 'API online status event must recheck preserved tokens');
assert(/app\.run\.localScoreSaved = false/.test(ac) && /app\.run\.syncState = "online"/.test(ac), 'recheck must clear stale local-pending markers for preserved tokens');

const api = read('js/services/api-client.js');
assert(/function markCurrentRunUsed/.test(api), 'api client must expose token-used marker');
assert(/currentRun\.used === true/.test(api), 'api preflight must reject already-used currentRun');
assert(/rejected:\s*true/.test(api), 'api rejected submit must return explicit rejected state');
assert(/queued:\s*false/.test(api), 'api rejected submit must not masquerade as queued local success');
assert(!/const queued = queueOfflineScore\(payload, result\?\.code/.test(api), 'server rejects must not be queued as local success');

const systems = read('js/systems/systems.js');
assert(/verified:\s*apiRun\?\.verified === true/.test(systems), 'serverRun mirror must carry verified flag');
assert(/used:\s*false/.test(systems), 'serverRun mirror must start as unused');

assert(/hasPublishableServerRun/.test(systems), 'endRun must preserve publishable server-run tokens for global submit');
assert(!/app\.run\.offlineLocal \|\| global\.BCBSDC_API\?\.getApiStatus\?\.\(\)\?\.online === false/.test(systems), 'endRun must not force localPending from stale cached API offline status');

console.log('highscore-submit-gate-174-smoke ok');
