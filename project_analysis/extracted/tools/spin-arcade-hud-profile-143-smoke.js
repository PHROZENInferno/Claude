#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'version must be 1.9.7');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client must be BCBSDC2-1.9.8');

const spin = read('js/game/daily-spin.js');
assert(spin.includes('clicker/indicator') && spin.includes('quadraticCurveTo'), 'daily spin must draw clicker pointer');
assert(!spin.includes('ctx.moveTo(cx, cy - radius - 23)'), 'old inverted triangle must be removed');

const dailyRouter = read('js/game/daily-router.js');
assert(dailyRouter.includes('pointerTickIndex') && dailyRouter.includes('playSFX?.("click1"'), 'daily spin must tick on segment changes');

const menu = read('js/render/render-menu-screens.js');
assert(menu.includes('arcadeTooltip') && menu.includes('state === "hover" || state === "hit"'), 'arcade descriptions must be tooltip based');
assert(!menu.includes('ctx.fillText(out, btn.x + btn.w * 0.5, btn.y + btn.h + 5)'), 'always-visible arcade description text must be gone');

const layout = read('js/ui/menu-layout.js');
assert(layout.includes('arcadeSubmenuLayout') && layout.includes('gap + 18'), 'arcade submenu must have safer spacing');

const variants = read('js/game/arcade-variants.js');
assert(variants.includes('difficultyLevelStepMul') && variants.includes('difficultyTimeMul'), 'variant difficulty multipliers missing');
assert(/budBunkerNegativeBias:\s*1\.95/.test(variants), 'bud bunker negative pressure must be raised');
assert(/enemyCooldownMul:\s*0\.64/.test(variants), 'bug hunter enemy cooldown must be faster');

const level = read('js/systems/level-system.js');
assert(level.includes('difficultyLevelStepMul') && level.includes('difficultyLevelMul') && level.includes('difficultyTimeMul'), 'level system must consume variant difficulty multipliers');

const hud = read('js/render/hud/hud-main.js');
assert(hud.includes('debugFullSecondHudLane'), 'HUD timer must use second-row full lane');
assert(hud.includes('"#ff3045"') && hud.includes('"#2f7cff"'), 'HUD timer must use red weapon and blue downgrade colors');
assert(hud.includes('hud.timer.weapon') && hud.includes('hud.timer.downgrade'), 'HUD timer labels missing');

const profileService = read('js/services/profile-service.js');
assert(profileService.includes('function clearActiveProfile') && profileService.includes('clearActiveProfile,'), 'profile service needs clearActiveProfile');
const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(profileGfx.includes('profileLogout') && profileGfx.includes('"LOGOUT"'), 'profile stats needs LOGOUT button');
const profileInput = read('js/input/input-profile-router.js');
assert(profileInput.includes('logoutActiveProfile') && profileInput.includes('PlayerProfile.clearActiveProfile'), 'profile input needs logout route');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('1.4.3') && changelog.includes('BCBSDCR1.4.3_spin-arcade-hud-profile_patch_notes.md'), 'changelog missing 1.4.3 patch import');
console.log('spin-arcade-hud-profile-143-smoke ok');
