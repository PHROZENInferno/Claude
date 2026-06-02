#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));
const marker = read('src/version.js');
const ACTIVE_VERSION = (marker.match(/\bVERSION:\s*["']([^"']+)/) || [])[1] || '1.9.8';
const ACTIVE_CLIENT = (marker.match(/\bCLIENT_VERSION:\s*["']([^"']+)/) || [])[1] || `BCBSDC2-${ACTIVE_VERSION}`;

function parseManifest(rel) {
  const body = read(rel);
  const first = body.replace(/^\uFEFF/, '').trimStart()[0];
  assert.strictEqual(first, '{', `${rel} must start with a JSON object, not HTML/PHP output`);
  const data = JSON.parse(body);
  assert.strictEqual(data.name, 'BudCatcher BudStorm - Drop Control', `${rel} name mismatch`);
  assert(data.short_name && data.short_name.length <= 20, `${rel} short_name missing/too long`);
  assert(data.id && data.scope && data.start_url, `${rel} must contain id, scope and start_url`);
  assert(['fullscreen', 'standalone', 'minimal-ui'].includes(data.display), `${rel} display should be installable`);
  assert(/^#000000$/i.test(data.background_color), `${rel} background_color must be #000000`);
  assert(/^#000000$/i.test(data.theme_color), `${rel} theme_color must be #000000`);
  assert.strictEqual(data.version, ACTIVE_VERSION, `${rel} build version missing`);
  assert.strictEqual(data.x_client_version, ACTIVE_CLIENT, `${rel} client version missing`);
  assert(Array.isArray(data.icons), `${rel} icons must be an array`);
  const sizes = new Set(data.icons.map((icon) => String(icon.sizes || '')));
  assert(sizes.has('192x192'), `${rel} must include a 192x192 icon`);
  assert(sizes.has('512x512'), `${rel} must include a 512x512 icon`);
  assert(sizes.has('180x180'), `${rel} must include the iOS apple-touch 180x180 asset`);
  for (const icon of data.icons) {
    assert.strictEqual(icon.type, 'image/png', `${rel} icon ${icon.src} must be image/png`);
    const src = String(icon.src || '').split('?')[0];
    assert(src && exists(src), `${rel} icon asset missing: ${src}`);
  }
  return data;
}

parseManifest('manifest.json');
parseManifest('manifest.webmanifest');

for (const rel of ['index.html', 'index.debug.html', 'index.php']) {
  const html = read(rel);
  assert(/<meta\s+name=["']viewport["'][^>]*viewport-fit=cover/i.test(html), `${rel} must use viewport-fit=cover`);
  assert(/apple-mobile-web-app-status-bar-style["'][^>]*black-translucent/i.test(html), `${rel} keeps black-translucent status bar`);
  assert(/<meta\s+name=["']theme-color["']\s+content=["']#000000["']/i.test(html), `${rel} theme-color must match manifest`);
  assert(/<link\s+rel=["']manifest["']\s+href=["']manifest\.json/i.test(html), `${rel} should link static manifest.json`);
  assert(!/<link\s+rel=["']manifest["']\s+href=["']manifest\.webmanifest/i.test(html), `${rel} must not link manifest.webmanifest directly`);
  assert(/<link\s+rel=["']apple-touch-icon["'][^>]*sizes=["']180x180["']/i.test(html), `${rel} must expose apple-touch-icon`);
}

const htaccess = read('.htaccess');
assert(/ForceType\s+application\/manifest\+json/i.test(htaccess), '.htaccess must force manifest content type');
assert(/Cache-Control[^\n]+no-store/i.test(htaccess), '.htaccess must no-store manifests during active development');

const mobileCss = read('css/mobile.css');
assert(/--bc-safe-top:\s*env\(safe-area-inset-top,\s*0px\)/.test(mobileCss), 'css/mobile.css safe top var missing');
assert(/--bc-vh:\s*100dvh/.test(mobileCss), 'css/mobile.css dynamic viewport fallback missing');
assert(/#gameCanvas[\s\S]*position:\s*fixed[\s\S]*inset:\s*0/.test(mobileCss), 'game canvas must be fixed fullscreen');

const mobileFullscreen = read('js/core/mobile-fullscreen.js');
assert(/paddingTop:\s*["']env\(safe-area-inset-top, 0px\)["']/.test(mobileFullscreen), 'safe-area probe missing top inset');
assert(/writeCssVars[\s\S]*--bc-safe-top[\s\S]*writeAppDevice/.test(mobileFullscreen), 'safe-area sync to CSS/app missing');
assert(/visualViewport[\s\S]*addEventListener\?\.\(["']resize/.test(mobileFullscreen), 'visualViewport resize listener missing');

const layout = read('js/ui/layout.js');
assert(/getSafeAreaInsets\(app\)[\s\S]*getSafeLayoutRect\(width, height, app\)/.test(layout), 'UI layout safe-area helpers missing');

const runState = read('js/game/run-state.js');
assert(/safeLeft[\s\S]*safeRight[\s\S]*safeTop[\s\S]*safeBottom[\s\S]*playRect/.test(runState), 'playRect must account for safe-area insets');

console.log('manifest-installability-smoke ok');
