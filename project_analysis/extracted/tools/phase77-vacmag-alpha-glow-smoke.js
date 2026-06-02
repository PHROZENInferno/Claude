#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "js/gfx/fx-gfx.js"), "utf8");
function assert(cond, msg) { if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); } }
assert(/0\.29 \* fade/.test(src), "VAC-MAG sprite transparency fix missing");
assert(/50% transparenter/.test(src), "VAC-MAG transparency cause note missing");
assert(/dotR \* 3\.35/.test(src), "VAC-MAG foam glow radius uplift missing");
assert(/dotA \* 0\.86/.test(src), "VAC-MAG foam mid-glow boost missing");
console.log("phase77 vacmag alpha\/glow smoke ok");
