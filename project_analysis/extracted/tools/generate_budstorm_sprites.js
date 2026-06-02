#!/usr/bin/env node
'use strict';

/**
 * BudStorm procedural sprite generator (code-only mode by default).
 *
 * Standard behavior: validates and prints the generation plan WITHOUT writing PNG files.
 * Optional behavior: pass --emit to actually export PNG assets.
 *
 * This keeps the repository clean when only generator code is requested.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const SIZE = 256;
const EMIT = process.argv.includes('--emit');

const categories = {
  pod: ['idle', 'move_left', 'move_right', 'damaged', 'shielded'],
  drops: ['normal_bud', 'golden_bud', 'crystal_bud', 'toxic_bud', 'energy_orb', 'plug_item'],
  enemies: ['thrips', 'mite', 'fungus_gnat', 'spore', 'toxic_bug', 'boss_bug'],
  fx: ['collect_fx', 'hit_fx', 'shield_fx', 'overdrive_fx', 'combo_fx', 'levelup_fx', 'explosion_fx']
};
const weaponStates = ['idle', 'shot', 'charge', 'cooldown'];
const frameCountByState = { idle: 4, move_left: 4, move_right: 4, shot: 6, charge: 6, cooldown: 4, collect_fx: 8, hit_fx: 6, explosion_fx: 10, overdrive_fx: 12 };

function ensureDir(dir) { fs.mkdirSync(dir, { recursive: true }); }
function backupIfExists(file) {
  if (!fs.existsSync(file)) return;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.copyFileSync(file, `${file}.bak-${stamp}`);
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function makeChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(w, h, rgba) {
  const rows = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    rows[y * (w * 4 + 1)] = 0;
    rgba.copy(rows, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', zlib.deflateSync(rows, { level: 9 })),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function canvas() { return { w: SIZE, h: SIZE, p: Buffer.alloc(SIZE * SIZE * 4, 0) }; }
function px(c, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const i = (y * c.w + x) * 4;
  const oa = c.p[i + 3] / 255;
  const na = a / 255;
  const outA = na + oa * (1 - na);
  if (outA < 1e-6) return;
  c.p[i] = Math.round((r * na + c.p[i] * oa * (1 - na)) / outA);
  c.p[i + 1] = Math.round((g * na + c.p[i + 1] * oa * (1 - na)) / outA);
  c.p[i + 2] = Math.round((b * na + c.p[i + 2] * oa * (1 - na)) / outA);
  c.p[i + 3] = Math.round(outA * 255);
}
function circle(c, cx, cy, rad, col, glow = 0) {
  const m = Math.ceil(rad + glow);
  for (let y = cy - m; y <= cy + m; y++) {
    for (let x = cx - m; x <= cx + m; x++) {
      const d = Math.hypot(x - cx, y - cy);
      let a = 0;
      if (d <= rad) a = col[3];
      else if (glow > 0 && d <= rad + glow) a = col[3] * (1 - (d - rad) / glow) * 0.45;
      if (a > 0.5) px(c, x, y, col[0], col[1], col[2], a);
    }
  }
}
function rect(c, x0, y0, x1, y1, col) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(c, x, y, ...col);
}

function drawPod(state, frame) {
  const c = canvas();
  const pulse = Math.sin((frame / 4) * Math.PI * 2) * 4;
  circle(c, 128, 150, 44, [35, 38, 44, 235], 6);
  circle(c, 128, 145, 30, [90, 95, 110, 180], 2);
  const neon = state === 'damaged' ? [255, 95, 40, 220] : [84, 255, 132, 210];
  circle(c, 128 + (state === 'move_left' ? -8 : state === 'move_right' ? 8 : 0), 154, 20 + Math.max(0, pulse), neon, 12);
  rect(c, 117, 106, 139, 119, [170, 100, 255, 180]);
  if (state === 'shielded') circle(c, 128, 150, 62, [130, 130, 255, 80], 8);
  if (state === 'damaged') for (let i = 0; i < 4; i++) circle(c, 103 + i * 12, 176, 4, [255, 110, 60, 180], 6);
  return c.p;
}
function drawWeapon(level, state, frame) {
  const c = canvas();
  const base = 70 + level * 20;
  circle(c, 128, 148, 28 + level * 2, [40, 44, 50, 225], 4);
  rect(c, 118, 90, 138, 146, [80, 86, 98, 220]);
  const glow = state === 'charge' ? 16 : state === 'shot' ? 12 : 8;
  circle(c, 128, 86, 10 + (frame % 3), [Math.min(255, base), 180, 255 - level * 20, 220], glow);
  if (state === 'cooldown') circle(c, 128, 120, 18, [255, 130, 60, 90], 4);
  return c.p;
}
function drawSimple(kind, frame, palette, rad = 30) {
  const c = canvas();
  const wobble = Math.sin((frame / 8) * Math.PI * 2) * 6;
  circle(c, 128, 128, rad + wobble * 0.2, [45, 45, 52, 210], 4);
  circle(c, 128, 128, rad * 0.55, palette, 12);
  if (kind.includes('toxic') || kind.includes('spore')) circle(c, 152, 108, 8, [120, 255, 110, 140], 10);
  if (kind.includes('golden')) circle(c, 106, 116, 6, [255, 220, 120, 160], 8);
  return c.p;
}

function save(category, name, state, level, frame, pixels) {
  const dir = path.join(ROOT, 'assets/generated', category);
  const filename = `${name}${state ? `_${state}` : ''}${level !== null ? `_L${level}` : ''}_f${String(frame).padStart(2, '0')}.png`;
  const out = path.join(dir, filename);
  if (!EMIT) return out;
  ensureDir(dir);
  backupIfExists(out);
  fs.writeFileSync(out, encodePNG(SIZE, SIZE, pixels));
  return out;
}

function run() {
  try {
    const plan = [];

    for (const s of categories.pod) {
      const count = frameCountByState[s] || 4;
      for (let f = 0; f < count; f++) plan.push(save('pod', 'player_pod', s, null, f, drawPod(s, f)));
    }
    for (let level = 0; level <= 6; level++) {
      for (const s of weaponStates) {
        const count = frameCountByState[s] || 4;
        for (let f = 0; f < count; f++) plan.push(save('weapons', 'weapon', s, level, f, drawWeapon(level, s, f)));
      }
    }

    const dropColors = {
      normal_bud: [84, 255, 132, 220], golden_bud: [255, 195, 70, 220], crystal_bud: [176, 255, 255, 210],
      toxic_bud: [115, 255, 96, 220], energy_orb: [120, 160, 255, 220], plug_item: [255, 120, 200, 220]
    };
    for (const d of categories.drops) for (let f = 0; f < 4; f++) plan.push(save('drops', d, 'idle', null, f, drawSimple(d, f, dropColors[d], 28)));

    const enemyColors = {
      thrips: [255, 120, 70, 210], mite: [200, 115, 255, 210], fungus_gnat: [140, 200, 255, 210],
      spore: [130, 255, 140, 200], toxic_bug: [95, 255, 105, 220], boss_bug: [255, 80, 110, 230]
    };
    for (const e of categories.enemies) for (let f = 0; f < 4; f++) plan.push(save('enemies', e, 'idle', null, f, drawSimple(e, f, enemyColors[e], e === 'boss_bug' ? 46 : 32)));

    const fxFrames = { collect_fx: 8, hit_fx: 6, shield_fx: 6, overdrive_fx: 12, combo_fx: 6, levelup_fx: 6, explosion_fx: 10 };
    const fxColors = {
      collect_fx: [84, 255, 132, 220], hit_fx: [255, 120, 75, 220], shield_fx: [130, 160, 255, 210], overdrive_fx: [255, 120, 220, 220],
      combo_fx: [255, 180, 60, 220], levelup_fx: [180, 110, 255, 220], explosion_fx: [255, 140, 75, 230]
    };
    for (const fx of categories.fx) {
      for (let f = 0; f < fxFrames[fx]; f++) {
        const c = canvas();
        const r = 20 + f * 6;
        circle(c, 128, 128, Math.min(105, r), fxColors[fx], 24);
        circle(c, 128, 128, Math.max(6, r * 0.45), [255, 255, 255, 90], 6);
        plan.push(save('fx', fx, 'active', null, f, c.p));
      }
    }

    if (!EMIT) {
      console.log(`[dry-run] Generator code OK. Planned sprites: ${plan.length}. No PNG files were written.`);
      return;
    }
    console.log(`BudStorm sprites generated: ${plan.length}`);
  } catch (e) {
    console.error('Sprite generation failed:', e.message);
    process.exitCode = 1;
  }
}

run();
