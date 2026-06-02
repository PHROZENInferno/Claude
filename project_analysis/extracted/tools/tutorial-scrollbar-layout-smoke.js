#!/usr/bin/env node
/* 1.4.9 guard: Anleitung detail scrollbars stay outside content boxes. */
const fs = require('fs');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const hub = fs.readFileSync('js/gfx/screen-hub-layout-gfx.js', 'utf8');
const tutorial = fs.readFileSync('js/gfx/screen-tutorial-gfx.js', 'utf8');
const build = fs.readFileSync('src/version.js', 'utf8');

assert(/VERSION:\s*"1\.9\.8"/.test(build), 'src build marker must be 1.9.7');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'client build marker must be BCBSDC2-1.9.8');

assert(/scrollbarOutside\s*===\s*true|scrollBarOutside\s*===\s*true/.test(hub), 'drawScrollBar must support outside scrollbars');
assert(/scrollbarOutsideGap/.test(hub), 'drawScrollBar must support outside scrollbar gap');
assert(/scrollbarMaxX/.test(hub), 'drawScrollBar must support max-x clamping for panel-safe rails');
assert(/outside \? "rgba\(255,255,255,0\.075\)"/.test(hub), 'outside scrollbar rail style missing');

assert(/desktopMaxW\s*=\s*Math\.min\(900/.test(tutorial), 'tutorial detail popup must use widened desktop panel');
assert(/popupScrollGap\s*=\s*isMobile \? 6 : 12/.test(tutorial), 'tutorial popup must reserve a visual gap before the scrollbar rail');
assert(/popupScrollTrackW\s*=\s*isMobile \? 5 : 6/.test(tutorial), 'tutorial popup scrollbar track width must be explicit');
assert(/scrollbarOutside:\s*true/.test(tutorial), 'tutorial viewports must mark scrollbar as outside content');
assert(/contentRect:\s*\{ x: viewport\.x, y: viewport\.y, w: viewport\.w, h: viewport\.h \}/.test(tutorial), 'scroll hit areas must preserve contentRect');
assert(/drawScrollBar\(ctx, viewport, clamped, maxScroll\)/.test(tutorial), 'tutorial scrollbars must draw from viewport options');

console.log('tutorial-scrollbar-layout-smoke ok');
