#!/usr/bin/env node
/* Hall of Flame board/record layout regression: record plaques must never overlap board rows. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`hall-flame-layout-196-smoke failed: ${message}`);
    process.exit(1);
  }
}

const source = read('js/gfx/screen-flame-gfx.js');
const windowStub = {
  BudGfxScreenParts: {},
  BudGfxScreenRefresh() {},
  BCBSDCPlayerNames: { publicScoreName(entry, fallback) { return entry?.name || fallback || 'Grower'; } }
};
vm.runInNewContext(source, {
  window: windowStub,
  console,
  Math,
  Number,
  String,
  Array,
  Object,
  Date,
  RegExp
}, { filename: 'js/gfx/screen-flame-gfx.js' });

const parts = windowStub.BudGfxScreenParts;
assert(typeof parts.estimateHallScrollAreaWidth === 'function', 'missing Hall scroll width estimator');
assert(typeof parts.getHallBoardGrid === 'function', 'missing dynamic board grid helper');
assert(typeof parts.getRecordPlaqueLayout === 'function', 'missing record plaque grid helper');
assert(typeof parts.drawHallNotice === 'function', 'missing Hall notice row helper');
assert(source.includes('Layout-Guard') && source.includes('grid.rows * listH + gap * grid.rows'), 'Hall renderer must advance by actual board rows');
assert(source.includes('drawHallNotice') && source.includes('hall.notice.boundAccount'), 'Hall notice must live in scroll content, not over the title');
assert(source.includes('getHallHeaderClearY') && source.includes('reserveHallHeaderSpace'), 'Hall scroll area must reserve title/header clearance');
assert(!source.includes('y + (w < 520 ? 64 : 74)'), 'old fixed header hint Y must not return');
assert(!source.includes('cy += listH * 2 + gap * 2'), 'old hard-coded two-row desktop offset must not return');

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function validate(width, height, boardCount) {
  const mobile = width < 760;
  const gap = mobile ? 12 : 14;
  const listH = mobile ? 408 : Math.max(260, Math.min(330, (height - 236) / 2));
  const areaW = parts.estimateHallScrollAreaWidth(width, height);
  const boardGrid = parts.getHallBoardGrid(boardCount, mobile, areaW, gap);
  const plaqueGrid = parts.getRecordPlaqueLayout(areaW, mobile, gap);
  const boardRows = mobile ? Math.max(1, boardCount) : Math.ceil(Math.max(1, boardCount) / boardGrid.columns);
  assert(boardGrid.rows === boardRows, `board row count mismatch ${width}x${height}/${boardCount}`);

  const noticeH = parts.getHallNoticeHeight(areaW, mobile);
  const boardStartY = noticeH + gap;
  const boardRects = [];
  if (mobile) {
    for (let i = 0; i < boardCount; i += 1) {
      boardRects.push({ x: 0, y: boardStartY + i * (listH + gap), w: areaW - 8, h: listH });
    }
  } else {
    for (let i = 0; i < boardCount; i += 1) {
      const row = Math.floor(i / boardGrid.columns);
      const col = i % boardGrid.columns;
      boardRects.push({ x: col * (boardGrid.cardW + gap), y: boardStartY + row * (listH + gap), w: boardGrid.cardW, h: listH });
    }
  }
  const recordY = boardStartY + (mobile
    ? boardCount * (listH + gap)
    : boardGrid.rows * listH + gap * boardGrid.rows);
  const boardBottom = boardRects.reduce((max, r) => Math.max(max, r.y + r.h), 0);
  assert(recordY >= boardBottom + Math.min(gap, 10), `record plaques overlap board rows at ${width}x${height}/${boardCount}`);

  const plaqueRects = [];
  for (let i = 0; i < 4; i += 1) {
    const row = Math.floor(i / plaqueGrid.columns);
    const col = i % plaqueGrid.columns;
    plaqueRects.push({ x: col * (plaqueGrid.w + plaqueGrid.gap), y: recordY + row * (plaqueGrid.h + plaqueGrid.rowGap), w: plaqueGrid.w, h: plaqueGrid.h });
  }
  for (let i = 0; i < plaqueRects.length; i += 1) {
    const a = plaqueRects[i];
    assert(a.x >= -0.01 && a.x + a.w <= areaW + 0.01, `plaque horizontal overflow at ${width}x${height}/${boardCount}`);
    for (let j = i + 1; j < plaqueRects.length; j += 1) {
      assert(!rectsOverlap(a, plaqueRects[j]), `record plaques overlap each other at ${width}x${height}/${boardCount}`);
    }
  }

  const trustedY = recordY + plaqueGrid.totalH + 18;
  const contentH = noticeH + gap + (mobile ? boardCount * (listH + gap) : boardGrid.rows * listH + gap * boardGrid.rows) + plaqueGrid.totalH + 46;
  assert(trustedY + 16 <= contentH, `status line outside scroll content at ${width}x${height}/${boardCount}`);
}

for (const size of [[320, 568], [360, 640], [390, 844], [430, 932], [760, 1024], [1024, 600], [1280, 720], [1440, 900]]) {
  for (const boardCount of [6, 8, 12]) validate(size[0], size[1], boardCount);
}

console.log('hall-flame-layout-196-smoke ok');
