/**
 * menu-fx.js - Title-/Menu-Idle-FX, Sterne, LEDs, Flares und Flicker
 * -----------------------------------------------------------------------------
 * Phase 7 Ambient-FX-Refactor. Die Funktionen bleiben klassische Browser-
 * Script-Bindings, damit die bestehende BudAmbientFX-Fassade ohne Build-Step
 * weiter funktioniert.
 */
"use strict";

function initMenuIdleFx(w, h) {
const safeW = Math.max(1, Number(w) || 1);
const safeH = Math.max(1, Number(h) || 1);

menuStars.length = 0;
menuLeds.length = 0;
menuFlares.length = 0;
menuFlickers.length = 0;

/**
 * Hintergrundsterne.
 */
for (let i = 0; i < 70; i += 1) {
  menuStars.push({
    x: rnd() * safeW,
    y: rnd() * safeH,
    r: 0.6 + rnd() * 1.8,
    phase: rnd() * Math.PI * 2,
    speed: 0.35 + rnd() * 1.25,
    alpha: 0.05 + rnd() * 0.45
  });
}

/**
 * LED-Spots.
 * Positionen bewusst relativ, damit es mit 16:9 / 20:9 / 4:3 skaliert.
 */
const ledPoints = [
  [0.8, 0.84, "#5ee9ff"],
  [0.28, 0.55, "#5dff74"],
	[0.24, 0.8, "#5dff74"],
  [0.20, 0.3, "#ff9c3b"],
  [0.25, 0.81, "#ff2bc4"],
  [0.63, 0.79, "#ffe07a"]
];

for (const p of ledPoints) {
  menuLeds.push({
    x: p[0] * safeW,
    y: p[1] * safeH,
    color: p[2],
    radius: 18 + rnd() * 18,
    phase: rnd() * Math.PI * 2,
    speed: 0.75 + rnd() * 1.4
  });
}

/**
 * Lensflare-Lichtquellen.
 */
menuFlares.push({
  x: safeW * 0.31,
  y: safeH * 0.38,
  color: "#ffe0fa",
  phase: rnd() * Math.PI * 2,
  speed: 0.35
});

menuFlares.push({
  x: safeW * 0.57,
  y: safeH * 0.52,
  color: "#fee9ff",
  phase: rnd() * Math.PI * 3,
  speed: 0.48
});

/**
 * Kleine technische Flicker-Flächen.
 *
const flickerRects = [
  [0.15, 0.52, 4, 1],
  [0.33, 0.22, 3, 1],
  [0.67, 0.25, 5, 1],
  [0.83, 0.57, 4, 1],
  [0.48, 0.79, 6, 1]
];

for (const r of flickerRects) {
  menuFlickers.push({
    x: r[0] * safeW,
    y: r[1] * safeH,
    w: r[2],
    h: r[3],
    phase: rnd() * Math.PI * 2,
    speed: 8 + rnd() * 18,
    color: pick(["#5ee9ff", "#5dff74", "#ffe06a", "#ff9c3b"])
  });
}*/

menuIdleReady = true;
}

function updateMenuIdleFx(dt, now, w, h) {
menuIdleTime += Math.max(0, dt || 0);

if (!menuIdleReady || menuStars.length <= 0) {
  initMenuIdleFx(w, h);
}
}

function drawMenuStars(ctx, t) {
ctx.save();
ctx.globalCompositeOperation = "screen";

for (const s of menuStars) {
  const pulse = 0.5 + Math.sin(t * s.speed + s.phase) * 0.5;
  const a = s.alpha * (0.35 + pulse * 0.65);

  ctx.globalAlpha = a;
  ctx.fillStyle = "#ffffff";

  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r + pulse * 0.7, 0, Math.PI * 2);
  ctx.fill();
}

ctx.restore();
}

function drawMenuLedPulse(ctx, led, t) {
const pulse = 0.5 + Math.sin(t * led.speed + led.phase) * 0.5;
const r = led.radius * (0.75 + pulse * 0.65);

ctx.save();
ctx.globalCompositeOperation = "screen";

const g = ctx.createRadialGradient(led.x, led.y, 0, led.x, led.y, r);

g.addColorStop(0, hexToRgba(led.color, 0.55 * pulse));
g.addColorStop(0.35, hexToRgba(led.color, 0.20 * pulse));
g.addColorStop(1, "rgba(0,0,0,0)");

ctx.fillStyle = g;
ctx.globalAlpha = 1;

ctx.beginPath();
ctx.arc(led.x, led.y, r, 0, Math.PI * 2);
ctx.fill();

ctx.restore();
}

function drawMenuLensFlare(ctx, flare, t) {
const pulse = 0.5 + Math.sin(t * flare.speed + flare.phase) * 0.5;

ctx.save();
ctx.globalCompositeOperation = "screen";
ctx.globalAlpha = 0.55 + pulse * 0.25;

const core = ctx.createRadialGradient(flare.x, flare.y, 0, flare.x, flare.y, 120 + pulse * 80);

core.addColorStop(0, hexToRgba(flare.color, 0.32));
core.addColorStop(0.2, hexToRgba(flare.color, 0.12));
core.addColorStop(1, "rgba(0,0,0,0)");

ctx.fillStyle = core;
ctx.beginPath();
ctx.arc(flare.x, flare.y, 120 + pulse * 80, 0, Math.PI * 2);
ctx.fill();

/**
 * Horizontale Flare-Line.
 */
const lineW = 170 + pulse * 120;
const lg = ctx.createLinearGradient(flare.x - lineW, flare.y, flare.x + lineW, flare.y);

lg.addColorStop(0, "rgba(0,0,0,0)");
lg.addColorStop(0.5, hexToRgba(flare.color, 0.22));
lg.addColorStop(1, "rgba(0,0,0,0)");

ctx.strokeStyle = lg;
ctx.lineWidth = 1.5 + pulse * 1.5;

ctx.beginPath();
ctx.moveTo(flare.x - lineW, flare.y);
ctx.lineTo(flare.x + lineW, flare.y);
ctx.stroke();

ctx.restore();
}

function drawMenuSupernova(ctx, w, h, t) {
const cx = w * 0.5;
const cy = h * 0.46;
const pulse = 0.5 + Math.sin(t * 0.42) * 0.5;
const rot = t * 0.08;

ctx.save();
ctx.globalCompositeOperation = "screen";

const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 210 + pulse * 80);

g.addColorStop(0, `rgba(255,180,80,${0.10 + pulse * 0.08})`);
g.addColorStop(0.25, `rgba(120,90,255,${0.055 + pulse * 0.04})`);
g.addColorStop(1, "rgba(0,0,0,0)");

ctx.fillStyle = g;
ctx.beginPath();
ctx.arc(cx, cy, 210 + pulse * 80, 0, Math.PI * 2);
ctx.fill();

for (let i = 0; i < 9; i += 1) {
  const a = rot + (i / 9) * Math.PI * 2;
  const len = 90 + pulse * 70 + Math.sin(t * 0.7 + i) * 20;

  const x2 = cx + Math.cos(a) * len;
  const y2 = cy + Math.sin(a) * len * 0.62;

  const ray = ctx.createLinearGradient(cx, cy, x2, y2);
  ray.addColorStop(0, `rgba(255,200,90,${0.15 + pulse * 0.08})`);
  ray.addColorStop(1, "rgba(0,0,0,0)");

  ctx.strokeStyle = ray;
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

ctx.restore();
}

function drawMenuFlickers(ctx, t) {
ctx.save();
ctx.globalCompositeOperation = "screen";

for (const f of menuFlickers) {
  const raw = Math.sin(t * f.speed + f.phase);
  const active = raw > 0.82 || raw < -0.96;

  if (!active) continue;

  ctx.globalAlpha = 0.18 + rnd() * 0.18;
  ctx.fillStyle = f.color;
  ctx.shadowColor = f.color;
  ctx.shadowBlur = 8;

  ctx.fillRect(f.x - f.w * 0.5, f.y - f.h * 0.5, f.w, f.h);
}

ctx.restore();
}

function drawMenuIdleFx(ctx, state, now, w, h) {
if (!ctx) return;

const safeW = Math.max(1, Number(w) || ctx.canvas.width || 1);
const safeH = Math.max(1, Number(h) || ctx.canvas.height || 1);
const t = menuIdleTime || (Number(now) || 0) * 0.001;

if (!menuIdleReady) {
  initMenuIdleFx(safeW, safeH);
}

ctx.save();

drawMenuSupernova(ctx, safeW, safeH, t);
drawMenuStars(ctx, t);

for (const led of menuLeds) {
  drawMenuLedPulse(ctx, led, t);
}

for (const flare of menuFlares) {
  drawMenuLensFlare(ctx, flare, t);
}

drawMenuFlickers(ctx, t);

ctx.restore();
}

function resetMenuIdleFx() {
menuIdleReady = false;
menuIdleTime = 0;
menuStars.length = 0;
menuLeds.length = 0;
menuFlares.length = 0;
menuFlickers.length = 0;
}

function hexToRgba(hex, alpha) {
const clean = String(hex || "#ffffff").replace("#", "");

const r = parseInt(clean.substring(0, 2), 16) || 255;
const g = parseInt(clean.substring(2, 4), 16) || 255;
const b = parseInt(clean.substring(4, 6), 16) || 255;

return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha || 0)).toFixed(3)})`;
}

/**
 * ---------------------------------------------------------------------------
 * NANITE ORBIT
 * ---------------------------------------------------------------------------
 */

/**
 * Nanite-Orbiter initialisieren.
 */
