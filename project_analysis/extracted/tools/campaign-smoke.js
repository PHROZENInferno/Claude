const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { concat, configFiles, renderFiles } = require('./refactor-paths');
const root = path.join(__dirname, '..');
const sandbox = {
  window: {},
  document: { createElement: () => ({ getContext: () => ({}) }), getElementById: () => ({ getContext: () => ({}), style: {}, getBoundingClientRect: () => ({ width: 1280, height: 720 }) }) },
  Image: function Image(){ this.complete = true; this.naturalWidth = 100; this.naturalHeight = 100; },
  console,
  performance: { now: () => 0 },
  setTimeout, clearTimeout
};
sandbox.window = sandbox;
sandbox.global = sandbox;
sandbox.BCBSDC_RUNTIME_ENV = { BACKEND_URL: 'server/api.php' };
vm.createContext(sandbox);
vm.runInContext(concat(root, configFiles), sandbox, { filename: 'config-bundle' });
vm.runInContext(concat(root, renderFiles), sandbox, { filename: 'render-bundle' });
const Renderer = sandbox.Renderer;
const canvas = { getContext: () => ({}), style: {}, width: 1280, height: 720, getBoundingClientRect: () => ({ width: 1280, height: 720 }) };
const renderer = new Renderer(canvas);
const app = { campaignLevel: 0, ui: {}, assets: {}, renderer };
const rect = renderer.getCampaignImageRect({ w: 1280, h: 720 }, 1280, 720);
assert(rect && rect.w > 0 && rect.h > 0, 'campaign image rect must be computed');
assert(Array.isArray(sandbox.CONFIG.CAMPAIGN_UI?.chapters), 'campaign chapters must exist');
assert(sandbox.CONFIG.CAMPAIGN_UI.chapters.length >= 6, 'campaign needs six chapter buttons');
console.log('campaign-smoke-ok', app.campaignLevel, sandbox.CONFIG.CAMPAIGN_UI.chapters.length, Math.round(rect.w), Math.round(rect.h));
