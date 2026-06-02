#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`mobile-overflow-overlay-182-smoke failed: ${message}`);
    process.exit(1);
  }
}

const version = read('src/version.js');
assert(version.includes('VERSION: "1.9.8"'), 'src/version.js must expose 1.9.8');
assert(version.includes('CLIENT_VERSION: "BCBSDC2-1.9.8"'), 'client version must expose BCBSDC2-1.9.8');
assert(version.includes('bcbsdc-1.9.8-admin-terpmatch-scroll-audit'), '1.9.8 build hash missing');


const guard = read('js/ui/dialog-guard.js');
assert(guard.includes('dialog-guard-v1.9.8'), 'dialog guard 1.9.8 marker missing');
assert(guard.includes('function normalizeRect'), 'dialog guard normalizeRect missing');
assert(guard.includes('function rectsOverlap'), 'dialog guard overlap check missing');
assert(guard.includes('function fitText'), 'dialog guard text fitting missing');

const gameover = read('js/render/render-gameover-screen.js');
assert(gameover.includes('drawRowsInSection'), 'game over section row clipping missing');
assert(gameover.includes('sectionClip'), 'game over section clip marker missing');
assert(gameover.includes('buttonBlock'), 'game over footer/button collision guard missing');
assert(gameover.includes('Game-Over-Dialog hat einen eigenen Scrollbereich'), 'game over 1.9.7 layout marker missing');

const settings = read('js/gfx/screen-settings-gfx.js');
assert(settings.includes('fitSettingsLabel'), 'settings slider label fitting missing');
assert(settings.includes('normalizePanelRect(app.ui.settingsPanel'), 'settings dialog clamp missing');

const flame = read('js/gfx/screen-flame-gfx.js');
assert(flame.includes('Rekord-Kacheln kuerzen'), 'hall record plaque overflow guard missing');
assert(flame.includes('function estimateHallScrollAreaWidth'), 'hall scroll area estimate missing');
assert(flame.includes('function getHallBoardGrid'), 'hall board grid layout guard missing');
assert(flame.includes('function getRecordPlaqueLayout'), 'record plaque layout guard missing');
assert(flame.includes('function drawRecordPlaques'), 'record plaque grid renderer missing');
assert(flame.includes('ctx.textBaseline = "top"'), 'record plaque text baseline must be deterministic');
assert(flame.includes('ctx.clip();'), 'record plaque text must be clipped');

const daily = read('js/gfx/screen-daily-gfx.js');
assert(daily.includes('safePanelW') && daily.includes('safePanelH'), 'daily info panel safe sizing missing');

const profile = read('js/gfx/screen-profile-gfx.js');
assert(profile.includes('ultraCompactStats'), 'ultra compact profile stats mode missing');
assert(profile.includes('statsGridBottomLimit'), 'stats grid must reserve action/footer space');
assert(profile.includes('badgeAllowedBottom'), 'badges must be bounded above action buttons');
assert(profile.includes('const btnH = compact ? 36 : 38;'), 'social nav buttons must keep >=36px mobile target');
assert(profile.includes('const socialBackH = compact ? 40 : 34;'), 'social back button must be tall enough on mobile');

const button = read('js/gfx/button-gfx.js');
assert(button.includes('function fitButtonLabel'), 'fallback button label fitting missing');
assert(button.includes('fallback buttons clip and fit labels'), 'fallback button overflow-hardening marker missing');
assert(button.includes('ctx.clip();'), 'fallback button text must be clipped inside button rect');

const fx = read('js/render/render-fx.js');
assert(fx.includes('Bending button labels are fitted'), 'bending button label fitting marker missing');
assert(fx.includes('textMaxW'), 'bending button label max-width guard missing');

function estimateHallScrollAreaWidth(width, height) {
  const mobileShell = width < 520 || height < 720;
  const pad = mobileShell ? Math.max(8, Math.min(16, width * 0.028)) : Math.max(14, Math.min(30, width * 0.035));
  return Math.max(10, width - pad * 2);
}

function hallBoardGrid(boardCount, mobile, areaW, gap) {
  const count = Math.max(0, Number(boardCount || 0));
  const safeGap = Math.max(0, Number(gap || 0));
  const safeAreaW = Math.max(1, Number(areaW || 1));
  const columns = mobile ? 1 : Math.max(1, Math.min(count || 1, safeAreaW < 680 ? 2 : 3));
  const rows = Math.max(1, Math.ceil(Math.max(1, count) / columns));
  const cardW = mobile ? Math.max(1, safeAreaW - 8) : Math.max(1, (safeAreaW - safeGap * (columns - 1) - 8) / columns);
  return { columns, rows, cardW };
}

function recordPlaqueLayout(areaW, mobile, gap) {
  const safeAreaW = Math.max(1, Number(areaW || 1));
  const safeGap = Math.max(8, Number(gap || 8));
  const columns = safeAreaW < 340 ? 1 : (mobile || safeAreaW < 760 ? 2 : 4);
  const rows = Math.ceil(4 / columns);
  const w = Math.max(1, (safeAreaW - safeGap * (columns - 1) - 8) / columns);
  const h = columns === 1 ? 60 : (mobile ? 58 : 56);
  const rowGap = columns === 1 ? 10 : (mobile ? 12 : 10);
  const totalH = rows * h + Math.max(0, rows - 1) * rowGap;
  return { columns, rows, w, h, gap: safeGap, rowGap, totalH };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function recordRects(panelW, panelH) {
  const mobile = panelW < 760;
  const gap = mobile ? 12 : 14;
  const areaW = estimateHallScrollAreaWidth(panelW, panelH);
  const layout = recordPlaqueLayout(areaW, mobile, gap);
  return Array.from({ length: 4 }, (_, index) => {
    const row = Math.floor(index / layout.columns);
    const col = index % layout.columns;
    return {
      x: col * (layout.w + layout.gap),
      y: row * (layout.h + layout.rowGap),
      w: layout.w,
      h: layout.h,
      layout
    };
  });
}

for (const [w, h] of [[320, 480], [360, 640], [390, 844], [430, 932], [760, 600], [768, 1024], [860, 800], [1024, 600], [1280, 720]]) {
  const mobile = w < 760;
  const gap = mobile ? 12 : 14;
  const areaW = estimateHallScrollAreaWidth(w, h);
  const boards = hallBoardGrid(6, mobile, areaW, gap);
  const boardTotalW = boards.columns * boards.cardW + Math.max(0, boards.columns - 1) * gap;
  assert(boardTotalW <= areaW + 0.5, `hall board grid horizontal overflow at ${w}x${h}`);
  assert(boards.cardW >= (mobile ? 240 : 170), `hall board card too narrow at ${w}x${h}`);

  const rects = recordRects(w, h);
  const layout = rects[0].layout;
  const plaqueTotalW = layout.columns * layout.w + Math.max(0, layout.columns - 1) * layout.gap;
  assert(plaqueTotalW <= areaW + 0.5, `record plaques overflow horizontally at ${w}x${h}`);
  assert(layout.w >= (layout.columns === 4 ? 176 : layout.columns === 2 ? 130 : 240), `record plaque too narrow at ${w}x${h}`);
  assert(layout.totalH >= layout.rows * layout.h, `record plaque total height invalid at ${w}x${h}`);
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      assert(!rectsOverlap(rects[i], rects[j]), `record plaques overlap at ${w}x${h}: ${i}/${j}`);
    }
  }
}

function statsLayout(width, height, actionCount) {
  const w = width;
  const h = height;
  const compactStats = w < 620 || h < 640;
  const ultraCompactStats = compactStats && h < 520;
  const statsSafeMargin = compactStats ? Math.max(10, Math.min(18, Math.min(w, h) * 0.032)) : 18;
  const statsBackReserve = compactStats ? Math.max(62, Math.min(82, h * 0.13)) : 76;
  const panelW = Math.min(760, Math.max(280, Math.min(w - statsSafeMargin * 2, w * 0.90)));
  const statsAvailableH = Math.max(310, h - statsSafeMargin * 2 - statsBackReserve);
  const panelH = Math.min(compactStats ? statsAvailableH : 520, Math.max(compactStats ? 340 : 420, h * (compactStats ? 0.78 : 0.72)));
  const x = Math.round(w * 0.5 - panelW / 2);
  const y = Math.round(Math.max(statsSafeMargin, Math.min(h - statsBackReserve - panelH - statsSafeMargin * 0.35, h * 0.5 - panelH / 2 - (compactStats ? 8 : 12))));
  const actionH = compactStats ? 36 : 38;
  const actionGap = compactStats ? 7 : 9;
  const stackActions = compactStats && actionCount > 2;
  const actionRows = stackActions ? Math.ceil(actionCount / 2) : 1;
  const reservedBack = ultraCompactStats ? 46 : (compactStats ? 50 : 52);
  const actionBlockH = actionRows * actionH + Math.max(0, actionRows - 1) * actionGap;
  const actionY = Math.round(y + panelH - reservedBack - actionBlockH);
  const gridY = y + (ultraCompactStats ? 148 : (compactStats ? 184 : 224));
  const cols = 3;
  const statsRows = Math.ceil(6 / cols);
  const cellGap = compactStats ? 6 : 12;
  const statsGridBottomLimit = Math.max(gridY + 64, actionY - (compactStats ? 9 : 14));
  const rawCellH = Math.floor((statsGridBottomLimit - gridY - Math.max(0, statsRows - 1) * cellGap) / Math.max(1, statsRows));
  const cellH = compactStats ? Math.max(38, Math.min(58, rawCellH)) : 74;
  const gridBottom = gridY + statsRows * cellH + Math.max(0, statsRows - 1) * cellGap;
  const actionBottom = actionY + actionBlockH;
  return { x, y, panelW, panelH, gridY, gridBottom, actionY, actionBottom, panelBottom: y + panelH, actionH };
}

for (const [w, h] of [[320, 480], [320, 568], [360, 640], [390, 844], [430, 932], [768, 1024], [1024, 600]]) {
  for (const actionCount of [2, 3, 4]) {
    const r = statsLayout(w, h, actionCount);
    assert(r.x >= -0.5 && r.x + r.panelW <= w + 0.5, `stats panel horizontal overflow at ${w}x${h}/${actionCount}`);
    assert(r.y >= 8 && r.panelBottom <= h - 44, `stats panel vertical/back overlap at ${w}x${h}/${actionCount}`);
    assert(r.actionH >= 36, `mobile action touch target too small at ${w}x${h}/${actionCount}`);
    assert(r.gridBottom <= r.actionY - 4, `stats grid overlaps actions at ${w}x${h}/${actionCount}`);
    assert(r.actionBottom <= r.panelBottom - 38, `actions overlap stats footer/back reserve at ${w}x${h}/${actionCount}`);
  }
}


function gameOverLayout(width, height, buttonCount) {
  const isMobile = true;
  const canvasW = width;
  const canvasH = height;
  const compactGameOver = isMobile || canvasW < 700 || canvasH < 620;
  const shortGameOver = compactGameOver && canvasH < 520;
  const margin = compactGameOver ? (shortGameOver ? 10 : 14) : 26;
  const panelW = Math.max(280, Math.min(canvasW - margin * 2, compactGameOver ? 760 : 980));
  const panelH = Math.max(280, Math.min(canvasH - margin * 2, compactGameOver ? canvasH - margin * 2 : 700));
  const panelY = Math.round((canvasH - panelH) * 0.5);
  const columns = compactGameOver && !(shortGameOver && canvasW > canvasH + 80) ? 1 : 2;
  const headerH = compactGameOver ? (shortGameOver ? 96 : 132) : 142;
  const footerH = compactGameOver ? (shortGameOver ? 204 : 222) : 146;
  const sectionGap = compactGameOver ? (shortGameOver ? 10 : 12) : 16;
  const contentH = Math.max(30, panelH - headerH - footerH);
  const sectionH = columns === 1 ? (shortGameOver ? 154 : 170) : Math.max(136, Math.floor((contentH - sectionGap) / 2));
  const contentFullH = columns === 1 ? sectionH * 3 + sectionGap * 2 : sectionH * 2 + sectionGap;
  const contentMaxScroll = Math.max(0, Math.ceil(contentFullH - contentH));
  const footerStart = panelY + panelH - footerH;
  const contentY = panelY + headerH;
  const gap = isMobile ? 8 : 12;
  const rh = isMobile ? 44 : 52;
  const availableButtonW = columns === 1 ? Math.max(1, panelW - 48) : panelW - 44;
  const rw = columns === 1 ? Math.min(178, Math.floor((availableButtonW - gap) / 2)) : 220;
  const buttonRows = columns === 1 ? Math.ceil(buttonCount / 2) : 1;
  const totalButtonsH = buttonRows * rh + (buttonRows - 1) * gap;
  const ry = panelY + panelH - totalButtonsH - (isMobile ? 14 : 20);
  const statusY = Math.min(panelY + panelH - footerH + 48, ry - (isMobile ? 54 : 68));
  return { panelW, panelH, headerH, footerH, contentH, contentY, footerStart, contentMaxScroll, ry, statusY, totalButtonsH, rw, columns };
}

for (const [w, h] of [[320, 480], [320, 568], [360, 640], [390, 844], [430, 932]]) {
  for (const buttonCount of [3, 4]) {
    const r = gameOverLayout(w, h, buttonCount);
    assert(r.panelW <= w && r.panelH <= h, `game over panel overflow at ${w}x${h}/${buttonCount}`);
    assert(r.contentY + r.contentH <= r.footerStart + 1, `game over content viewport overlaps footer at ${w}x${h}/${buttonCount}`);
    assert(r.contentMaxScroll >= 0, `game over content scroll invalid at ${w}x${h}/${buttonCount}`);
    assert(r.statusY + 43 <= r.ry - 8, `game over status overlaps buttons at ${w}x${h}/${buttonCount}`);
    assert(r.rw >= 112 && r.totalButtonsH <= 96, `game over button block too narrow/tall at ${w}x${h}/${buttonCount}`);
  }
}

console.log('mobile-overflow-overlay-182-smoke ok');
