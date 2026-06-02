#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'version must be 1.9.7');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must be BCBSDC2-1.9.8');
assert(version.includes('password-only-bind') || version.includes('mobile-menu-overflow-tutorial-tooltips') || version.includes('mobile-profile-entry-fx-detailpages') || version.includes('password-only-bind-login-repair') || version.includes('admin-auth-login-regression-fix') || version.includes('tutorial-focus-freeze') || version.includes('arcade-tutorial-button') || version.includes('sql-submit-release-hardening-hotfix') || version.includes('hall-profile-social-search') || version.includes('submit-anticheat-daily-audit-hotfix') || version.includes('mobile-ui-bound-highscore-hotfix') || version.includes('language-hard-restart') || version.includes('admin-terpmatch-scroll-audit'), 'active build channel must be arcade tutorial or later tutorial focus after 1.4.9');

const settings = read('js/gfx/screen-settings-gfx.js');
assert(settings.includes('preferredPanelH = key === "avsetup"'), 'settings dialog must use avsetup-specific preferred height');
assert(settings.includes('Math.min(compact ? 900 : 1040'), 'settings dialog must be wider than previous 860px cap');
assert(settings.includes('const needsScroll = max > 2'), 'settings dialog must detect real overflow before scrollbar');
assert(settings.includes('if (needsScroll) drawScrollBar'), 'settings dialog must draw scrollbar only when needed');
assert(settings.includes('scrollbarOutside: true'), 'settings scrollbar must be outside content area');
assert(settings.includes('scrollbarVisible: needsScroll'), 'settings scrollarea must expose visible state');
assert(settings.includes('if (app.ui.infoScrollArea.maxScroll > 2) drawScrollBar'), 'gamepad scrollbar must be overflow-only');
assert(!settings.includes('drawScrollBar(ctx, contentArea, scroll, contentArea.maxScroll);'), 'old unconditional content scrollbar draw must be gone');

const changelog = read('docs/CHANGELOG.md');
assert(changelog.includes('BCBSDCR1.4.5 – Settings Dialog Layout'), 'changelog missing historical 1.4.5 settings entry');
assert(changelog.includes('BCBSDCR1.4.5_settings-dialog-layout_patch_notes.md'), 'changelog missing settings patch import');

console.log('settings-dialog-layout-145-smoke ok');
