#!/usr/bin/env node
const { spawnSync } = require('child_process');
const path = require('path');

const checks = [
  'tools/highscore-submit-board-167-smoke.js',
  'tools/highscore-submit-token-171-smoke.js',
  'tools/bound-profile-auth-regression-166-smoke.js',
  'tools/auth-session-inactivity-163-smoke.js',
  'tools/admin-reset-pdo-auth-schema-161-smoke.js',
  'tools/cannabis-captcha-docs-cleanup-160-smoke.js',
  'tools/sql-schema-auth-security-antibot-159-smoke.js',
  'tools/version-consistency-smoke.js',
  'tools/manifest-installability-smoke.js',
  'tools/diagnostics-device-smoke.js',
  'tools/runtime-js-error-smoke.js',
  'tools/phase81-mobile-hud-lite-smoke.js',
  'tools/phase76-hud-bluebox-start-flicker-smoke.js',
  'tools/server-route-parity-smoke.js',
  'tools/social-fallback-smoke.js',
  'tools/hall-profile-social-search-176-smoke.js',
  'tools/submit-anticheat-daily-audit-177-smoke.js',
  'tools/mobile-ui-bound-highscore-178-smoke.js',
  'tools/maintenance-language-180-smoke.js',
  'tools/language-intro-flag-181-smoke.js',
  'tools/mobile-overflow-overlay-182-smoke.js',
  'tools/language-runtime-i18n-183-smoke.js',
  'tools/language-persistence-live-184-smoke.js',
  'tools/language-full-runtime-reload-185-smoke.js',
  'tools/audio-social-hud-shield-186-smoke.js',
  'tools/language-hard-restart-187-smoke.js',
  'tools/menu-music-continuity-188-smoke.js',
  'tools/death-heartbeat-hud-audio-189-smoke.js',
  'tools/arcade-stage-audio-190-smoke.js',
  'tools/mobile-vacmag-dialog-191-smoke.js',
  'tools/mobile-vacmag-pod-dialog-191-smoke.js',
  'tools/arcade-stage13-pwa-install-192-smoke.js',
  'tools/arcade-stage-legacy-highscore-version-193-smoke.js',
  'tools/admin-daily-runtime-stats-docs-194-smoke.js',
  'tools/mobile-asset-cache-name-hotpath-195-smoke.js',
  'tools/hall-flame-layout-196-smoke.js',
  'tools/project-layout-overlap-196-smoke.js',
  'tools/hall-terpmatch-tooltips-197-smoke.js',
  'tools/layout-runtime-hardening-197-smoke.js',
  'tools/admin-terpmatch-mobile-198-smoke.js',
  'tools/terpmatch-size-hud-198-smoke.js',
  'tools/terpmatch-enemy-mapping-198-smoke.js',
  'tools/project-stats-1984-smoke.js',
  'tools/flamethrower-smoke.js',
  'tools/enemy-progression-flameballs-1985-smoke.js',
  'tools/terpmatch-mobile-layout-1987-smoke.js',
  'tools/tutorial-mobile-help-layout-1988-smoke.js',
  'tools/enemy-facing-orientation-1986-smoke.js',
  'tools/attract-mode-1989-smoke.js',
  'tools/attract-ads-fullplay-19810-smoke.js',
  'tools/pi-gameplay-performance-19811-smoke.js',
  'tools/level-transition-spawn-reset-19812-smoke.js',
];

const root = path.resolve(__dirname, '..');
for (const rel of checks) {
  const abs = path.join(root, rel);
  const result = spawnSync(process.execPath, [abs], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
console.log('release-smoke ok');
