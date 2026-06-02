#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
const layout = read('js/ui/menu-layout.js');
const render = read('js/render/render-menu-screens.js');
const status = read('js/gfx/screen-status-gfx.js');
const credits = read('js/gfx/screen-credits-gfx.js');
const build = read('js/config/config-build.js');
const checks = [
  ['version 1.9.7', /1\.9\.8/.test(build) && /BCBSDC2-1\.9\.8/.test(build)],
  ['mobile profile icon layout', /iconOnly:\s*isMobileMenu/.test(layout) && /PLAYER: SELECT/.test(layout)],
  ['profile icon renderer', /const iconOnly/.test(render) && /ctx\.arc\(x \+ w \* 0\.5/.test(render)],
  ['build info clips mobile rows', /visibleRows/.test(status) && /ctx\.clip\(\)/.test(status)],
  ['credits mobile compact block', /tinyMobile/.test(credits) && /ctx\.clip\(\)/.test(credits)]
];
let failed = false;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'OK' : 'FAIL'} ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
