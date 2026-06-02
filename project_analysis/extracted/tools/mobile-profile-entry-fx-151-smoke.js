#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'version marker must be 1.5.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must be BCBSDC2-1.9.8');

const dialogs = read('js/ui/dialogs.js');
assert(dialogs.includes('mobileProfileActions'), 'profile dialog must define mobileProfileActions');
assert(dialogs.includes('dialogFullW'), 'mobile profile actions must use full-width layout');
assert(dialogs.includes('CREATE/SELECT/LOGIN-Texte'), 'mobile profile overflow rationale missing');

const profileRouter = read('js/input/input-profile-router.js');
assert(/app\.scene\s*=\s*Scenes\.PROFILE_SELECT;/.test(profileRouter), 'zero-local profile flow must open PROFILE_SELECT');
assert(!profileRouter.includes('app.scene = Scenes.PROFILE_CREATE;\n        core.relayoutUI();\n        core.setProfileCreateInputFocus(true);'), 'openProfileSelect must not force create when no profiles exist');

const profileGfx = read('js/gfx/screen-profile-gfx.js');
assert(profileGfx.includes('Noch kein lokaler Player vorhanden'), 'empty local profile guidance missing');
assert(profileGfx.includes('CREATE NEW PLAYER'), 'create-new-player label missing');
assert(profileGfx.includes('E-Mail oder Player-Nickname + Passwort'), 'login guidance must mention email/player nickname + password');

const renderFx = read('js/render/render-fx.js');
assert(renderFx.includes('if (app.device?.isMobile) return;'), 'mobile menu fall fx must not start');
assert(renderFx.includes('if (app?.device?.isMobile) {'), 'mobile menu fall ghost list must clear');
assert(renderFx.includes('!this._app?.device?.isMobile'), 'mobile drawSciFiButton must bypass bending fx');

const overlays = read('js/render/render-overlays.js');
assert(overlays.includes('this._app?.device?.isMobile') && overlays.includes('this.drawSciFiButton(button, label, state)'), 'mobile dialog buttons must bypass bending fx');

const pointer = read('js/input/input-pointer-router.js');
assert(pointer.includes('Mobile-Safe-Fallback für Tutorial-Detailpopups'), 'tutorial detail close mobile fallback missing');
assert(pointer.includes('core.app.settings.video.menuFx = 0;'), 'mobile settings menuFx toggle must force off');

const settings = read('js/gfx/screen-settings-gfx.js');
assert(settings.includes('MENU FX: OFF (MOBILE)'), 'settings must show mobile menu-fx lock');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('BCBSDCR1.5.1_mobile-profile-entry-fx-detailpages_patch_notes.md'), 'changelog missing 1.5.1 patch note');
console.log('mobile-profile-entry-fx-151-smoke OK');
