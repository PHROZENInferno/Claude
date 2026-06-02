(() => {
  'use strict';

  const BASE_W = 2172;
  const BASE_H = 724;
  const HUD = {
    topY: 218,
    topH: 132,
    lowY: 364,
    lowH: 140
  };

  const panelsTop = [
    {x:  12, y:218, w:304, h:134, label:'BUDS',    icon:'bud',       color:'#36ff72', wide:true},
    {x: 332, y:222, w:252, h:126, label:'KILLS',   icon:'crosshair', color:'#ff793d'},
    {x: 596, y:222, w:234, h:126, label:'LEVEL',   icon:'chevrons',  color:'#fff047'},
    {x: 838, y:222, w:246, h:126, label:'TIME',    icon:'clock',     color:'#37eff6'},
    {x:1094, y:222, w:228, h:126, label:'LIVES',   icon:'heart',     color:'#ff5ea7'},
    {x:1334, y:222, w:238, h:126, label:'SHIELD',  icon:'shield',    color:'#55bfff'},
    {x:1590, y:222, w:268, h:126, label:'WEAPON',  icon:'rifle',     color:'#ff9639'},
    {x:1868, y:222, w:292, h:126, label:'SPECIAL', icon:'star',      color:'#bd72ff'}
  ];

  const panelsLower = [
    {x:  14, y:366, w:490, h:138, label:'',        icon:null,    color:'#41dfff', blank:true, grid:true},
    {x: 522, y:366, w:342, h:138, label:'DRONE',   icon:'drone', color:'#28f4ee'},
    {x: 884, y:366, w:294, h:138, label:'COMBO',   icon:'bolt',  color:'#ffec32'},
    {x:1190, y:366, w:572, h:138, label:'',        icon:null,    color:'#36baff', slots:true},
    {x:1778, y:366, w:382, h:138, label:'',        icon:null,    color:'#4abaff', blank:true, grid:true}
  ];

  const canvas = document.getElementById('hud');
  const ctx = canvas ? canvas.getContext('2d') : null;

  function hexToRgb(hex) {
    const h = hex.replace('#','');
    const n = parseInt(h.length === 3 ? h.split('').map(v => v + v).join('') : h, 16);
    return { r:(n >> 16) & 255, g:(n >> 8) & 255, b:n & 255 };
  }

  function rgba(hex, a) {
    const {r, g, b} = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function panelPath(ctx, x, y, w, h, cut = 24) {
    const c = Math.min(cut, w * 0.16, h * 0.35);
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fillPanelSkin(ctx, p) {
    const {x, y, w, h, color} = p;
    panelPath(ctx, x, y, w, h, 25);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.95)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0.00, 'rgba(1,7,10,.98)');
    bg.addColorStop(0.24, rgba(color, .16));
    bg.addColorStop(0.50, 'rgba(4,9,13,.96)');
    bg.addColorStop(0.77, 'rgba(16,13,27,.95)');
    bg.addColorStop(1.00, rgba(color, .13));
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    panelPath(ctx, x + 8, y + 8, w - 16, h - 16, 19);
    ctx.clip();

    const gloss = ctx.createLinearGradient(x, y, x + w, y + h);
    gloss.addColorStop(0, 'rgba(255,255,255,.13)');
    gloss.addColorStop(.18, 'rgba(255,255,255,.035)');
    gloss.addColorStop(.45, 'rgba(255,255,255,0)');
    gloss.addColorStop(.7, 'rgba(255,255,255,.025)');
    gloss.addColorStop(1, 'rgba(255,255,255,.08)');
    ctx.fillStyle = gloss;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = rgba(color, .12);
    ctx.beginPath();
    ctx.moveTo(x + w * .56, y + 15);
    ctx.lineTo(x + w * .92, y + 15);
    ctx.lineTo(x + w * .70, y + h - 18);
    ctx.lineTo(x + w * .40, y + h - 18);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.045)';
    ctx.lineWidth = 1;
    for (let yy = y + 25; yy < y + h - 18; yy += 22) {
      ctx.beginPath();
      ctx.moveTo(x + 18, yy);
      ctx.lineTo(x + w - 18, yy);
      ctx.stroke();
    }

    ctx.strokeStyle = rgba(color, .16);
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const sx = x + 22 + i * (w / 4.8);
      ctx.beginPath();
      ctx.moveTo(sx, y + h - 14);
      ctx.lineTo(sx + w * .18, y + 15);
      ctx.stroke();
    }
    ctx.restore();
  }

  function seg(ctx, x1, y1, x2, y2, color, lw = 3, alpha = 1, blur = 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = lw;
    ctx.shadowColor = rgba(color, .85);
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function dot(ctx, x, y, r, color, alpha = 1, blur = 8) {
    ctx.save();
    ctx.fillStyle = rgba(color, alpha);
    ctx.shadowColor = rgba(color, .85);
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSegmentedFrame(ctx, p) {
    const {x, y, w, h, color} = p;
    const c = 25;

    // dark outer gasket
    ctx.save();
    panelPath(ctx, x - 4, y - 4, w + 8, h + 8, c + 4);
    ctx.lineWidth = 11;
    ctx.strokeStyle = 'rgba(0,0,0,.85)';
    ctx.stroke();
    ctx.restore();

    // soft glow continuous ghost outline
    ctx.save();
    panelPath(ctx, x, y, w, h, c);
    ctx.shadowColor = rgba(color, .75);
    ctx.shadowBlur = 18;
    ctx.lineWidth = 5;
    ctx.strokeStyle = rgba(color, .45);
    ctx.stroke();
    ctx.restore();

    // broken neon frame, top/bottom
    const top = y + 8;
    const bot = y + h - 8;
    const left = x + 8;
    const right = x + w - 8;
    const topCuts = [
      [x + c,        x + w * .29],
      [x + w * .36,  x + w * .58],
      [x + w * .66,  x + w - c]
    ];
    const botCuts = [
      [x + c + 5,    x + w * .24],
      [x + w * .31,  x + w * .54],
      [x + w * .63,  x + w - c - 5]
    ];

    topCuts.forEach(([a,b],i) => seg(ctx, a, top, b, top, color, i === 1 ? 4 : 3, .98, 10));
    botCuts.forEach(([a,b],i) => seg(ctx, a, bot, b, bot, color, i === 2 ? 4 : 3, .92, 10));

    // beveled corner pieces
    seg(ctx, x + 9, y + c, x + c, y + 9, color, 4, .95, 12);
    seg(ctx, x + w - c, y + 9, x + w - 9, y + c, color, 4, .95, 12);
    seg(ctx, x + 9, y + h - c, x + c, y + h - 9, color, 4, .95, 12);
    seg(ctx, x + w - c, y + h - 9, x + w - 9, y + h - c, color, 4, .95, 12);

    // side broken rails
    seg(ctx, left, y + c + 3, left, y + h * .47, color, 3, .85, 8);
    seg(ctx, left, y + h * .59, left, y + h - c - 3, color, 3, .85, 8);
    seg(ctx, right, y + c + 3, right, y + h * .42, color, 3, .85, 8);
    seg(ctx, right, y + h * .56, right, y + h - c - 3, color, 3, .85, 8);

    // inner thin outline
    ctx.save();
    panelPath(ctx, x + 15, y + 15, w - 30, h - 30, 14);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = rgba(color, .64);
    ctx.shadowColor = rgba(color, .48);
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();

    // segmented inner corner brackets
    const ix = x + 21, iy = y + 21, iw = w - 42, ih = h - 42;
    const br = 20;
    seg(ctx, ix, iy + br, ix, iy + 3, color, 1.4, .65, 5);
    seg(ctx, ix, iy + 3, ix + br, iy + 3, color, 1.4, .65, 5);
    seg(ctx, ix + iw - br, iy + 3, ix + iw, iy + 3, color, 1.4, .65, 5);
    seg(ctx, ix + iw, iy + 3, ix + iw, iy + br, color, 1.4, .65, 5);
    seg(ctx, ix, iy + ih - br, ix, iy + ih - 3, color, 1.4, .65, 5);
    seg(ctx, ix, iy + ih - 3, ix + br, iy + ih - 3, color, 1.4, .65, 5);
    seg(ctx, ix + iw - br, iy + ih - 3, ix + iw, iy + ih - 3, color, 1.4, .65, 5);
    seg(ctx, ix + iw, iy + ih - br, ix + iw, iy + ih - 3, color, 1.4, .65, 5);

    // organic/symbiont micro traces
    const seed = Math.floor(x + y + w + h);
    for (let i = 0; i < 13; i++) {
      const t = ((i * 37 + seed) % 100) / 100;
      const px = x + 26 + t * (w - 52);
      const py = (i % 2 === 0) ? y + 18 + ((i * 11) % 9) : y + h - 19 - ((i * 7) % 9);
      const len = 10 + ((i * 5) % 16);
      seg(ctx, px, py, clamp(px + len, x + 25, x + w - 25), py, color, 1.2, .48, 4);
    }

    // small node lights
    dot(ctx, x + 22, y + h * .50, 6.2, color, .94, 13);
    dot(ctx, x + w - 22, y + h * .50, 6.2, color, .94, 13);

    const n = p.w > 360 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const dx = x + w - 78 + i * 10;
      if (dx < x + w - 22) dot(ctx, dx, y + h - 27, 2.2, color, .75, 7);
    }
  }

  function drawTopText(ctx, p) {
    const {x, y, w, label, color} = p;
    const fontSize = p.w < 240 ? 28 : 30;
    ctx.save();
    ctx.font = `900 ${fontSize}px Arial Black, Impact, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    const tx = x + (p.w > 280 ? 112 : 88);
    const ty = y + 52;
    ctx.strokeStyle = 'rgba(0,0,0,.85)';
    ctx.lineWidth = 6;
    ctx.strokeText(label, tx, ty);
    ctx.fillStyle = 'rgba(238,244,248,.98)';
    ctx.shadowColor = rgba(color, .45);
    ctx.shadowBlur = 8;
    ctx.fillText(label, tx, ty);
    ctx.restore();
  }

  function drawLowerText(ctx, p) {
    const {x, y, w, label, color} = p;
    if (!label) return;
    ctx.save();
    ctx.font = '900 29px Arial Black, Impact, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const tx = x + w * .57;
    const ty = y + 53;
    ctx.strokeStyle = 'rgba(0,0,0,.9)';
    ctx.lineWidth = 6;
    ctx.strokeText(label, tx, ty);
    ctx.fillStyle = 'rgba(238,244,248,.98)';
    ctx.shadowColor = rgba(color, .45);
    ctx.shadowBlur = 8;
    ctx.fillText(label, tx, ty);
    ctx.restore();
  }

  function drawBud(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = rgba(color, .9);
    ctx.shadowBlur = 18;
    ctx.fillStyle = rgba(color, .72);
    ctx.strokeStyle = rgba(color, 1);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.bezierCurveTo(24, -21, 30, 6, 0, 33);
    ctx.bezierCurveTo(-30, 6, -24, -21, 0, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 27);
    ctx.stroke();
    ctx.strokeStyle = rgba(color, .82);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-30, 0, 10, Math.PI * .65, Math.PI * 1.35);
    ctx.arc(30, 0, 10, Math.PI * 1.65, Math.PI * .35, true);
    ctx.stroke();
    ctx.restore();
  }

  function drawCrosshair(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(color, 1);
    ctx.shadowColor = rgba(color, .9);
    ctx.shadowBlur = 14;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-35, 0); ctx.lineTo(-13, 0);
    ctx.moveTo(13, 0); ctx.lineTo(35, 0);
    ctx.moveTo(0, -35); ctx.lineTo(0, -13);
    ctx.moveTo(0, 13); ctx.lineTo(0, 35);
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawChevrons(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = rgba(color, 1);
    ctx.shadowColor = rgba(color, .88);
    ctx.shadowBlur = 14;
    ctx.lineWidth = 8;
    for (let i = 0; i < 3; i++) {
      const yy = -24 + i * 18;
      ctx.beginPath();
      ctx.moveTo(-27, yy + 12);
      ctx.lineTo(0, yy - 6);
      ctx.lineTo(27, yy + 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawClock(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(color, 1);
    ctx.shadowColor = rgba(color, .9);
    ctx.shadowBlur = 15;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -16);
    ctx.moveTo(0, 0); ctx.lineTo(13, 9);
    ctx.stroke();
    ctx.fillStyle = rgba(color, 1);
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.shadowColor = rgba(color, .95);
    ctx.shadowBlur = 18;
    ctx.fillStyle = rgba(color, .84);
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 29);
    ctx.bezierCurveTo(-38, 5, -32, -24, -10, -24);
    ctx.bezierCurveTo(0, -24, 0, -14, 0, -14);
    ctx.bezierCurveTo(0, -14, 0, -24, 10, -24);
    ctx.bezierCurveTo(32, -24, 38, 5, 0, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawShield(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.shadowColor = rgba(color, .9);
    ctx.shadowBlur = 16;
    ctx.fillStyle = rgba(color, .62);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(28, -20);
    ctx.lineTo(21, 17);
    ctx.quadraticCurveTo(12, 28, 0, 35);
    ctx.quadraticCurveTo(-12, 28, -21, 17);
    ctx.lineTo(-28, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRifle(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = rgba(color, .95);
    ctx.shadowBlur = 16;
    ctx.fillStyle = rgba(color, .95);
    ctx.strokeStyle = rgba(color, 1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-38, -5);
    ctx.lineTo(8, -10);
    ctx.lineTo(10, -4);
    ctx.lineTo(36, -4);
    ctx.lineTo(36, 2);
    ctx.lineTo(7, 5);
    ctx.lineTo(-3, 12);
    ctx.lineTo(-15, 12);
    ctx.lineTo(-11, 4);
    ctx.lineTo(-38, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-47, -1, 12, 5);
    ctx.fillRect(8, 5, 13, 5);
    ctx.restore();
  }

  function drawStar(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(color, 1);
    ctx.fillStyle = rgba(color, .9);
    ctx.shadowColor = rgba(color, .95);
    ctx.shadowBlur = 18;
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const r1 = i % 2 === 0 ? 8 : 5;
      const r2 = i % 2 === 0 ? 35 : 26;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDrone(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rgba(color, 1);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.shadowColor = rgba(color, .9);
    ctx.shadowBlur = 15;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-35, -16); ctx.lineTo(-10, -5); ctx.lineTo(10, -5); ctx.lineTo(35, -16);
    ctx.moveTo(-35, 16); ctx.lineTo(-10, 5); ctx.lineTo(10, 5); ctx.lineTo(35, 16);
    ctx.stroke();
    ctx.lineWidth = 4;
    roundRectPath(ctx, -14, -8, 28, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-44, -18, 14, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(44, -18, 14, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(-44, 18, 14, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(44, 18, 14, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBolt(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.shadowColor = rgba(color, .95);
    ctx.shadowBlur = 18;
    ctx.fillStyle = rgba(color, .96);
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(5, -42);
    ctx.lineTo(-17, 4);
    ctx.lineTo(2, 4);
    ctx.lineTo(-7, 42);
    ctx.lineTo(25, -9);
    ctx.lineTo(6, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawIcon(ctx, type, x, y, size, color) {
    switch (type) {
      case 'bud':       return drawBud(ctx, x, y, size, color);
      case 'crosshair': return drawCrosshair(ctx, x, y, size, color);
      case 'chevrons':  return drawChevrons(ctx, x, y, size, color);
      case 'clock':     return drawClock(ctx, x, y, size, color);
      case 'heart':     return drawHeart(ctx, x, y, size, color);
      case 'shield':    return drawShield(ctx, x, y, size, color);
      case 'rifle':     return drawRifle(ctx, x, y, size, color);
      case 'star':      return drawStar(ctx, x, y, size, color);
      case 'drone':     return drawDrone(ctx, x, y, size, color);
      case 'bolt':      return drawBolt(ctx, x, y, size, color);
    }
  }

  function drawPanel(ctx, p) {
    fillPanelSkin(ctx, p);
    drawSegmentedFrame(ctx, p);

    if (p.grid) drawPanelGrid(ctx, p);
    if (p.slots) drawSlots(ctx, p);

    if (p.label) {
      if (p.y < 360) drawTopText(ctx, p);
      else drawLowerText(ctx, p);
    }

    if (p.icon) {
      const iconX = p.y < 360 ? p.x + (p.w > 280 ? 58 : 54) : p.x + 88;
      const iconY = p.y < 360 ? p.y + 72 : p.y + 82;
      const size  = p.icon === 'rifle' ? .86 : p.icon === 'drone' ? .78 : p.icon === 'bolt' ? .80 : .86;
      drawIcon(ctx, p.icon, iconX, iconY, size, p.color);
    }
  }

  function drawPanelGrid(ctx, p) {
    const {x, y, w, h, color} = p;
    ctx.save();
    panelPath(ctx, x + 12, y + 18, w - 24, h - 32, 14);
    ctx.clip();
    ctx.strokeStyle = rgba(color, .22);
    ctx.lineWidth = 1;
    for (let yy = y + 34; yy < y + h - 22; yy += 15) {
      ctx.beginPath();
      ctx.moveTo(x + 24, yy);
      ctx.lineTo(x + w - 24, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.055)';
    for (let xx = x + 42; xx < x + w - 24; xx += 82) {
      ctx.beginPath();
      ctx.moveTo(xx, y + 24);
      ctx.lineTo(xx, y + h - 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlots(ctx, p) {
    const {x, y, w, h, color} = p;
    const cy = y + h * .58;
    const start = x + 73;
    const gap = 73;

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      seg(ctx, start + i * gap + 24, cy, start + (i + 1) * gap - 24, cy, color, 2, .46, 5);
    }

    for (let i = 0; i < 7; i++) {
      const cx = start + i * gap;
      ctx.save();
      ctx.shadowColor = rgba(color, .88);
      ctx.shadowBlur = 13;
      ctx.lineWidth = 3;
      ctx.strokeStyle = rgba(color, .95);
      ctx.fillStyle = 'rgba(0,0,0,.82)';
      ctx.beginPath();
      ctx.arc(cx, cy, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    dot(ctx, x + 33, cy, 9, color, .85, 12);
    dot(ctx, x + w - 33, cy, 9, color, .85, 12);
    ctx.restore();
  }

  function drawBackbone(ctx) {
    ctx.save();
    // dark connector slab behind lower modules
    panelPath(ctx, 6, 356, 2158, 158, 28);
    ctx.fillStyle = 'rgba(2,5,9,.78)';
    ctx.shadowColor = 'rgba(0,0,0,.9)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fill();

    // subtle glass seam between rows
    ctx.shadowBlur = 0;
    const line = ctx.createLinearGradient(0, 354, BASE_W, 354);
    line.addColorStop(0, 'rgba(54,239,246,0)');
    line.addColorStop(.15, 'rgba(54,239,246,.45)');
    line.addColorStop(.45, 'rgba(255,236,50,.23)');
    line.addColorStop(.75, 'rgba(54,185,255,.43)');
    line.addColorStop(1, 'rgba(54,239,246,0)');
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, 360);
    ctx.lineTo(BASE_W - 16, 360);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(ctx, options = {}) {
    const x = options.x ?? 0;
    const y = options.y ?? 0;
    const w = options.width ?? BASE_W;
    const h = options.height ?? BASE_H;
    const scale = Math.min(w / BASE_W, h / BASE_H);

    ctx.save();
    ctx.translate(x + (w - BASE_W * scale) / 2, y + (h - BASE_H * scale) / 2);
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, BASE_W, BASE_H);

    drawBackbone(ctx);
    panelsTop.forEach(p => drawPanel(ctx, p));
    panelsLower.forEach(p => drawPanel(ctx, p));

    ctx.restore();
  }

  function render() {
    if (!ctx || !canvas) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawHud(ctx, {x:0, y:0, width:canvas.width, height:canvas.height});
  }

  // Export for game usage: drawSymbiontHUD(gameCtx, {x, y, width, height})
  window.drawSymbiontHUD = drawHud;

  render();
})();
