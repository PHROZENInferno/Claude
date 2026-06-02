#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
const loader = read('js/boot/loader.js') + '\n' + read('js/boot/loader-manifest.js');
const gpu = read('js/render/gpu-shader-layer.js');
const profiles = read('js/render/render-profiles.js');
const vfx = read('js/systems/vfx-subsystem.js');
const adapter = read('js/render/canvas2d-renderer-adapter.js');
const checks = [
  ['loader includes gpu shader layer', loader.includes('js/render/gpu-shader-layer.js')],
  ['gpu layer exposes global API', /global\.BCBSDCGpuShaderLayer/.test(gpu)],
  ['gpu layer uses WebGL context', /getContext\("webgl"/.test(gpu)],
  ['shader shield bubble implemented', /shieldBubble\(vec2 uv\)/.test(gpu)],
  ['shader heat field implemented', /heatField\(vec2 uv\)/.test(gpu)],
  ['shader shockwave implemented', /shockwave\(vec2 uv\)/.test(gpu)],
  ['shader portal warp implemented', /portalWarp\(vec2 uv\)/.test(gpu)],
  ['shader electric chains implemented', /electricChains\(vec2 uv\)/.test(gpu)],
  ['gpu render called by backend', /BCBSDCGpuShaderLayer\?\.render/.test(adapter)],
  ['render profiles expose gpuShaders', /gpuShaders:\s*true/.test(profiles) && /maxGpuShaders/.test(profiles)],
  ['vfx shield shader preset exists', /"shader\.shieldBubble"/.test(vfx)],
  ['vfx portal shader preset exists', /"shader\.portalWarp"/.test(vfx)]
];
for (const [label, ok] of checks) {
  if (!ok) throw new Error('gpu-shader-layer-smoke failed: ' + label);
}
console.log('gpu-shader-layer-smoke ok');
