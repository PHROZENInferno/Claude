#!/usr/bin/env node
/*
 * Shared boot script resolver for loader-only smoke tests.
 * Supports the 1.4.9 block-based loader manifest and the older inline
 * BOOT_SCRIPTS fallback used by historical builds.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function read(root, rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function parseInlineArray(loader, name) {
  const match = loader.match(new RegExp(`var\\s+${name}\\s*=\\s*(\\[[\\s\\S]*?\\]);`));
  if (!match) return [];
  return JSON.parse(match[1]);
}

function resolveLoaderManifest(root) {
  const loader = read(root, 'js/boot/loader.js');
  const manifestMatch = loader.match(/var\s+MANIFEST_SCRIPT\s*=\s*["']([^"']+)["']/);
  if (manifestMatch) {
    const rel = manifestMatch[1];
    const code = read(root, rel);
    const ctx = { window: {} };
    vm.createContext(ctx);
    vm.runInContext(code, ctx, { filename: rel });
    const manifest = ctx.window.BCBSDC_LOADER_MANIFEST;
    if (!manifest || !Array.isArray(manifest.blocks)) throw new Error('Invalid loader manifest: ' + rel);
    return manifest;
  }
  return {
    blocks: [{ id: 'legacy-inline', scripts: parseInlineArray(loader, 'BOOT_SCRIPTS') }],
    debugBlocks: [{ id: 'legacy-debug', scripts: parseInlineArray(loader, 'DEBUG_SCRIPTS') }]
  };
}

function flattenBlocks(blocks) {
  const out = [];
  for (const block of Array.isArray(blocks) ? blocks : []) {
    for (const script of Array.isArray(block && block.scripts) ? block.scripts : []) {
      if (script) out.push(script);
    }
  }
  return out;
}

function runtimeScripts(root, includeDebug = false) {
  const manifest = resolveLoaderManifest(root);
  return flattenBlocks(manifest.blocks).concat(includeDebug ? flattenBlocks(manifest.debugBlocks) : []);
}

function scriptsFromHtml(root, htmlFile = 'index.html') {
  const html = read(root, htmlFile);
  const direct = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split('?')[0]);
  if (direct.length === 1 && direct[0] === 'js/boot/loader.js') {
    return runtimeScripts(root, /debug/i.test(htmlFile));
  }
  return direct;
}

module.exports = { resolveLoaderManifest, flattenBlocks, runtimeScripts, scriptsFromHtml };
