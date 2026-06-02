#!/usr/bin/env node
/* 1.4.9 guard: iPhone fullscreen shell, trusted-gesture audio unlock and wider pod edge travel. */
const fs = require('fs');
function read(p){ return fs.readFileSync(p, 'utf8'); }
function assert(cond, msg){ if(!cond){ console.error(`mobile-ios-audio-fullscreen-podedge-1392-smoke failed: ${msg}`); process.exit(1); } }

const version = read('src/version.js');
const build = read('js/config/config-build.js');
const mobileFs = read('js/core/mobile-fullscreen.js');
const audioMix = read('js/audio/audio-mix.js');
const inputPointer = read('js/input/input-pointer-router.js');
const inputActions = read('js/input/input-actions.js');
const gameLoop = read('js/game/game-loop.js');
const touchInput = read('js/input/touch-input.js');
const deviceData = read('js/data/device-data.js');
const mobileCfg = read('js/config/config-mobile.js');
const css = read('css/mobile.css');

assert(/VERSION:\s*"1\.9\.8"/.test(version), 'src version must be 1.9.7');
assert(/CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(version), 'client version must be 1.9.7');
assert(/VERSION:\s*"1\.9\.8"[\s\S]*CLIENT_VERSION:\s*"BCBSDC2-1\.9\.8"/.test(build), 'config build identifiers must be 1.9.7');

assert(/function\s+isAppleTouchDevice/.test(mobileFs), 'MobileFullscreen must detect Apple touch devices');
assert(/function\s+applyFallbackShell/.test(mobileFs), 'MobileFullscreen fallback shell helper missing');
assert(/function\s+primeFromGesture/.test(mobileFs), 'MobileFullscreen gesture prime helper missing');
assert(/preferShellOnIOS\s*!==\s*false/.test(mobileFs), 'iOS must prefer shell fallback');
assert(/return\s+true;[\s\S]*native-blocked-shell/.test(mobileFs) || /native-blocked-shell[\s\S]*return\s+true;/.test(mobileFs), 'fallback shell should count as fullscreen-like success');
assert(/bc-ios-fullscreen-shell/.test(css), 'iOS fullscreen shell CSS missing');

assert(/markAudioUserGesture\s*=\s*function\s+markAudioUserGesture\(event/.test(audioMix), 'audio gesture must record the original trusted event');
assert(/isAppleTouchAudioDevice/.test(audioMix), 'audio must detect Apple touch devices');
assert(/recentTrustedGesture/.test(audioMix), 'audio must allow recent trusted touch gesture fallback');
assert(/payload\?\.event/.test(audioMix), 'EventBus audio unlock must receive payload event');

assert(inputPointer.indexOf('intro:start-immediate') >= 0, 'intro must emit immediate user gesture');
assert(inputPointer.indexOf('core.requestFullscreenFromGesture?.(event, "intro:start-immediate")') >= 0, 'intro must request fullscreen shell immediately');
assert(inputPointer.indexOf('game:start-immediate') >= 0, 'game start must emit immediate user gesture/fullscreen');
assert(/return\s+true;/.test(inputActions) && /bc-pwa-fullscreen-mode/.test(inputActions), 'input fallback fullscreen should return success');

assert(/podEdgeHalfFactor:\s*0\.18/.test(deviceData), 'desktop/base pod half factor should keep pod near gameplay edge');
assert(/podEdgeOverflowRatio:\s*0\.035/.test(deviceData), 'desktop/base pod edge overflow ratio must be bounded');
assert(/touchEdgeExtensionRatio:\s*0\.095/.test(mobileCfg), 'mobile touch edge extension must allow edge travel');
assert(/preferShellOnIOS:\s*true/.test(mobileCfg), 'mobile config must prefer shell on iOS');
assert(/podEdgeOverflowRatio:\s*0\.105/.test(mobileCfg), 'mobile pod edge overflow ratio must allow edge travel');
assert(/Math\.max\(-maxOut,\s*halfW \* safeFactor - overflow\)/.test(gameLoop), 'game-loop clamp must allow negative effective half width');
assert(/hardLeft[\s\S]*hardRight/.test(gameLoop), 'game-loop clamp must cap against visible viewport bounds');
assert(/Math\.max\(-maxOut,\s*halfW \* Math\.max/.test(touchInput), 'touch mapper must mirror extended pod edge clamp');

console.log('mobile-ios-audio-fullscreen-podedge-1392-smoke ok');
