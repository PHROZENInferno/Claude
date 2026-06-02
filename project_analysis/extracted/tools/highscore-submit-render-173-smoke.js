#!/usr/bin/env node
const fs = require("fs");
const assert = require("assert");

const render = fs.readFileSync("js/render/render-gameover-screen.js", "utf8");
assert(render.includes("function fitGameOverText"), "game-over renderer must define a local text fitting helper");
assert(!/[^A-Za-z0-9_$]fitText\s*\(/.test(render), "game-over renderer must not call undefined free fitText()");
assert(render.includes("fitGameOverText(ctx, `TRUST: ${trustLabel}`") || (render.includes("drawStatusLine(`TRUST: ${trustLabel}`") && render.includes("fitGameOverText(ctx, text, statusTextW, font)")), "trust line must be fitted locally");

const anticheat = fs.readFileSync("js/systems/anticheat-system.js", "utf8");
assert(anticheat.includes("const ready = !!app.run.highscoreEligible"), "submit must use a single ready gate");
assert(anticheat.includes("app.run.offlineLocal !== true"), "submit gate must reject local/offline runs");
assert(anticheat.includes("tokenState.ok === true"), "submit gate must require a publishable run token");
assert(/app\.run\.scoreSubmitted\s*=\s*false;[\s\S]*?try \{[\s\S]*?submitScore/.test(anticheat), "scoreSubmitted must not be set before server submit returns");
assert(/result\?\.ok && result\.accepted === true[\s\S]*?app\.run\.scoreSubmitted = true/.test(anticheat), "scoreSubmitted must only become true after accepted global submit");

const pointer = fs.readFileSync("js/input/input-pointer-router.js", "utf8");
assert(pointer.includes("const ready = !!run.highscoreEligible"), "click handler must preflight the same ready gate");
assert(pointer.includes("tokenState.ok === true"), "click handler must require token before calling submitRunScore");


const flame = fs.readFileSync("js/gfx/screen-flame-gfx.js", "utf8");
assert(flame.includes("because the marker can collide with score/name columns"), "leaderboard rows must avoid PROFILE/score overlap text");
assert(flame.includes("const fitText = (ctx, text, maxW, font) =>"), "leaderboard renderer must have a safe fitText fallback");

console.log("highscore-submit-render-173-smoke ok");
