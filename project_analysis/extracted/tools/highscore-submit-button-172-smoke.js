const fs = require('fs');
const assert = require('assert');
const read = (p) => fs.readFileSync(p, 'utf8');

const render = read('js/render/render-gameover-screen.js');
const anti = read('js/systems/anticheat-system.js');
const api = read('js/services/api-client.js');
const flame = read('js/gfx/screen-flame-gfx.js');
const version = read('src/version.js');

assert(version.includes('VERSION: "1.9.8"') && version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'active version must be 1.9.7');
assert(render.includes('const submitPossible = !!app.run?.highscoreEligible') && render.includes('tokenState?.ok === true') && render.includes('!submitPending'), 'submit button must require eligibility, token ok and no pending/inflight state');
assert(render.includes('if (submitVisible && !submitDone) buttons.push'), 'submit button must only be created when submitVisible is true');
assert(render.includes('mainStatus') && render.includes('detailStatus') && render.includes('fitGameOverText(ctx, `TRUST:'), 'game-over status must be split and fitted to avoid text overlap');
assert(anti.includes('const ready = !!app.run.highscoreEligible') && anti.includes('app.run.highscoreSubmitReady = false;') && anti.includes('app.run.highscoreSubmitInFlight = true;'), 'submit handler must preflight before in-flight submit');
assert(api.includes('const hasExplicitPayload = payload && typeof payload === "object" && Object.keys(payload).length > 0;') && api.includes('const run = hasExplicitPayload ? makeRunFromSubmitPayload(payload) : currentRun;'), 'API submit-state check must not hide missing app run token behind stale currentRun');
assert(api.includes('queued: false') && api.includes('der Submit-Button darf ohne Token nicht aktiv sein'), 'missing run token must be a hard visible error, not a silent local queue');
assert(flame.includes('const rowH = w < 230 ? 42 : 40;') && flame.includes('because the marker can collide with score/name columns') && flame.includes('fitText(ctx, title'), 'leaderboard rows/titles must be fitted and profile label must not overlap narrow boards');
console.log('highscore-submit-button-172-smoke ok');
