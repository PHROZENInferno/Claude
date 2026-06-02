#!/usr/bin/env node
/* Project-wide layout-overlap regression for the 1.9.7 fix line. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
function assert(condition, message) {
  if (!condition) {
    console.error(`project-layout-overlap-196-smoke failed: ${message}`);
    process.exit(1);
  }
}

const campaign = read('js/render/render-campaign-screens.js');
assert(campaign.includes('Loadout panel may never exceed the visible campaign base'), 'campaign loadout panel clamp missing');
assert(campaign.includes('Responsive carousel/slot grid'), 'campaign responsive carousel grid missing');
assert(campaign.includes('Every visual element is clipped to its group box'), 'campaign group clipping marker missing');
assert(!campaign.includes('slotScaleW'), 'old fixed loadout slot scaling must not return');
assert(!campaign.includes('CHOOSE YOUR WEPAONS'), 'weapon title typo must not return');
assert(!campaign.includes('Utils.roundRect(ctx, 20, 18, 390, 46'), 'fixed chapter status plaque must not return');
assert(!campaign.includes('Utils.roundRect(ctx, 20, 18, 310, 46'), 'fixed campaign status plaque must not return');

const profile = read('js/gfx/screen-profile-gfx.js');
assert(profile.includes('listClip') && profile.includes('ctx.rect(listClip.x'), 'social list clip missing');
assert(profile.includes('maxFriendRows') && !profile.includes(')).slice(0, 8);'), 'social friends must be limited by visible list height');
assert(profile.includes('maxResultRows'), 'social search results must be limited by visible list height');

const tutorial = read('js/gfx/screen-tutorial-gfx.js');
assert(tutorial.includes('Tutorial card footer/detail guard'), 'tutorial card detail/footer guard missing');
assert(tutorial.includes('canDrawDetail') && tutorial.includes('thumbBottomY <= detailTop'), 'tutorial detail collision check missing');
assert(!tutorial.includes('const thumbSize = Math.max(28, Math.min(thumbMaxW, thumbMaxH))'), 'old forced tutorial thumb size must not return');

const settings = read('js/gfx/screen-settings-gfx.js');
assert(settings.includes('Benchmark result stays inside benchmark button'), 'settings benchmark result collision guard missing');
assert(!settings.includes('Math.min(controlsBtn.y - 3, benchBtn.y + benchBtn.h + 10)'), 'old benchmark gap rendering must not return');

const hub = read('js/gfx/screen-hub-layout-gfx.js');
assert(hub.includes('Plaque text is clipped and fitted defensively'), 'hub plaque clip/fitting missing');

const dailyRender = read('js/game/daily-render.js');
const dailyPest = read('js/game/daily-pesttrapper.js');
const dailySorter = read('js/game/daily-sorter.js');
const dailyTerp = read('js/game/daily-terpmatch.js');
assert(dailyRender.includes('dailyFitText') && dailyRender.includes('dailyTextFont'), 'daily shared text fitting helpers missing');
assert(dailyPest.includes('Daily Pest HUD text scales to each skin field'), 'daily pest HUD scaling missing');
assert(dailyTerp.includes('getTerpRenderLayout') && (dailyTerp.includes('HUD returned') || dailyTerp.includes('HUD inside painted frame')), 'daily terp safe layout / HUD frame correction missing');
assert(dailyTerp.includes('drawTerpGuideThumb') && dailyTerp.includes('icon only as fallback'), 'daily terp guide thumbnail fallback missing');
assert(dailyTerp.includes('x + (panelW - boardW) * 0.5'), 'daily terp deck board must be centered in panel');
assert(dailySorter.includes('Sorter action buttons are responsive'), 'daily sorter responsive action buttons missing');
assert(!dailyPest.includes('portrait ? "900 38px Arial" : "900 20px Arial"'), 'old pest fixed value font must not return');
assert(!dailyTerp.includes('portrait ? "900 44px Arial" : "900 25px Arial"'), 'old terp fixed value font must not return');
assert(!dailyTerp.includes('shrinkAndRaiseButton(back'), 'old terp post-layout button shifting must not return');
assert(!dailySorter.includes('panelW / 2 - 216'), 'old sorter fixed action offset must not return');

const dailyData = read('js/data/daily-data.js');
assert(!dailyData.includes('ptra pitem7.png'), 'daily minigame asset typo ptra pitem7 must not return');
assert(dailyData.includes('ptrapitem7.png'), 'daily minigame ptrapitem7 reference missing');
for (const rel of fs.readdirSync(path.join(root, 'js/config')).filter((f) => /^config_strings_.*\.js$/.test(f))) {
  const body = read(`js/config/${rel}`);
  assert(!body.includes('ptra pitem7.png'), `${rel} contains old ptrap item typo`);
  assert(!body.includes('CHOOSE YOUR WEPAONS'), `${rel} contains weapon title typo`);
}

function campaignLoadoutMetrics(width, height) {
  const base = { x: 0, y: 0, w: width, h: height };
  const compactView = base.w < 860 || base.h < 620;
  const usePortrait = base.h > base.w * 1.12;
  const skinAspect = usePortrait ? (941 / 1672) : (1465 / 1073);
  const maxW = base.w * (usePortrait ? 0.74 : 0.84);
  const maxH = base.h * (usePortrait ? 0.90 : 0.86);
  const panelMaxW = Math.max(1, Math.min(maxW, base.w - 8));
  const panelMinW = Math.min(panelMaxW, Math.max(260, Math.min(320, base.w - 12)));
  let panelW = Math.max(panelMinW, Math.min(panelMaxW, maxH * skinAspect));
  let panelH = panelW / skinAspect;
  if (panelH > maxH) {
    panelH = maxH;
    panelW = Math.min(panelMaxW, panelH * skinAspect);
  }
  panelW = Math.round(panelW);
  panelH = Math.round(panelH);
  const panelX = Math.round((base.w - panelW) * 0.5);
  const panelY = Math.round((base.h - panelH) * 0.5);
  const designW = usePortrait ? 941 : 1465;
  const designH = usePortrait ? 1672 : 1073;
  const sx = (v) => panelX + (v / designW) * panelW;
  const sy = (v) => panelY + (v / designH) * panelH;
  const sr = (x, y, w, h) => ({ x: Math.round(sx(x)), y: Math.round(sy(y)), w: Math.round((w / designW) * panelW), h: Math.round((h / designH) * panelH) });
  const startBase = usePortrait ? sr(184, 1426, 573, 146) : sr(413, 916, 636, 109);
  startBase.y = Math.min(panelY + panelH - startBase.h - 8, startBase.y + Math.round(startBase.h * 0.08));
  const yOffset = usePortrait ? Math.round(panelH * 0.02) : Math.round(panelH * 0.025);
  const weaponTop = (usePortrait ? sr(74, 183, 785, 488).y : sr(63, 140, 1344, 294).y) + yOffset;
  const droneTop = (usePortrait ? sr(72, 860, 789, 383).y : sr(64, 558, 1342, 259).y) + yOffset;
  const weaponBox = usePortrait ? sr(74, 183, 785, 488) : sr(63, 140, 1344, 294);
  weaponBox.y = weaponTop;
  weaponBox.h = Math.max(220, droneTop - weaponTop);
  const droneBox = usePortrait ? sr(72, 860, 789, 383) : sr(64, 558, 1342, 259);
  droneBox.y = droneTop;
  droneBox.h = Math.max(190, startBase.y - droneTop);
  const group = (kind, box, slotCount) => {
    const safeBox = { x: Math.round(box.x), y: Math.round(box.y), w: Math.max(64, Math.round(box.w)), h: Math.max(96, Math.round(box.h)) };
    const innerPad = Math.max(8, Math.min(compactView ? 14 : 18, safeBox.w * 0.045));
    const slotGap = Math.max(6, Math.min(kind === 'weapon' ? 16 : 18, safeBox.w * 0.026));
    const availableSlotW = Math.max(20, (safeBox.w - innerPad * 2 - slotGap * (slotCount - 1)) / slotCount);
    const desiredSlotW = compactView ? (kind === 'weapon' ? 86 : 104) : (kind === 'weapon' ? 132 : 150);
    const scaledSlotW = Math.round(Math.max(36, Math.min(desiredSlotW, availableSlotW)));
    const scaledSlotH = Math.round(Math.max(22, Math.min(compactView ? 54 : 70, safeBox.h * 0.19, scaledSlotW * (kind === 'weapon' ? 0.45 : 0.50))));
    const totalW = slotCount * scaledSlotW + (slotCount - 1) * slotGap;
    const slotY = Math.round(Math.min(safeBox.y + safeBox.h - scaledSlotH - innerPad, safeBox.y + safeBox.h * 0.74));
    return { safeBox, totalW, scaledSlotH, slotY, bottom: slotY + scaledSlotH };
  };
  return { panelX, panelY, panelW, panelH, base, startBase, weapon: group('weapon', weaponBox, 3), drone: group('drone', droneBox, 2) };
}

for (const [w, h] of [[300, 480], [320, 568], [360, 640], [390, 844], [430, 932], [760, 1024], [1024, 600], [1280, 720]]) {
  const m = campaignLoadoutMetrics(w, h);
  assert(m.panelX >= -0.5 && m.panelX + m.panelW <= w + 0.5, `campaign loadout panel horizontal spill at ${w}x${h}`);
  assert(m.panelY >= -0.5 && m.panelY + m.panelH <= h + 0.5, `campaign loadout panel vertical spill at ${w}x${h}`);
  for (const key of ['weapon', 'drone']) {
    const g = m[key];
    assert(g.totalW <= g.safeBox.w + 0.5, `${key} slot row wider than group at ${w}x${h}`);
    assert(g.bottom <= g.safeBox.y + g.safeBox.h + 0.5, `${key} slot row below group at ${w}x${h}`);
  }
}

function sorterActions(panelW, panelH) {
  const actionGap = Math.max(8, Math.min(22, panelW * 0.045));
  const actionW = Math.max(82, Math.min(150, (panelW - 92 - actionGap) / 2));
  const actionH = Math.max(32, Math.min(40, panelH * 0.08));
  const startX = panelW / 2 - actionGap * 0.5 - actionW;
  const claimX = panelW / 2 + actionGap * 0.5;
  return { actionGap, actionW, actionH, startX, claimX, right: claimX + actionW };
}
for (const [w, h] of [[300, 360], [320, 480], [360, 520], [760, 520], [1024, 600]]) {
  const panelW = Math.min(1180, w * 0.92);
  const panelH = Math.min(2020, h * 0.84);
  const a = sorterActions(panelW, panelH);
  assert(a.startX >= -0.01, `sorter start button leaves panel at ${w}x${h}`);
  assert(a.right <= panelW + 0.01, `sorter claim button leaves panel at ${w}x${h}`);
  assert(a.actionW >= 82 && a.actionH >= 32, `sorter action target too small at ${w}x${h}`);
}

function terpSafeLayout(panelW, panelH, portrait) {
  const sy = (v) => panelH * v;
  const sw = (v) => panelW * v;
  const hudY = sy(portrait ? 0.083 : 0.168);
  const hudH = sy(portrait ? 0.055 : 0.040);
  const boardTop = sy(portrait ? 0.205 : 0.245);
  const boardBottom = sy(portrait ? 0.755 : 0.785);
  const boardW = sw(portrait ? 0.835 : 0.720);
  const board = { x: (panelW - boardW) * 0.5, y: boardTop, w: boardW, h: Math.max(60, boardBottom - boardTop) };
  const controlH = Math.max(26, Math.min(sy(portrait ? 0.047 : 0.050), panelH * 0.058));
  const controlW = Math.max(72, Math.min(sw(portrait ? 0.230 : 0.150), panelW * 0.28));
  const controlGap = Math.max(8, Math.min(22, sw(portrait ? 0.028 : 0.044)));
  const totalControlsW = controlW * 3 + controlGap * 2;
  const controlY = sy(portrait ? 0.833 : 0.856);
  const controlX = (panelW - totalControlsW) * 0.5;
  const guideH = Math.max(22, Math.min(controlH * 0.64, sy(portrait ? 0.032 : 0.034)));
  const guideY = Math.min(panelH - guideH - sy(portrait ? 0.038 : 0.034), controlY + controlH + Math.max(6, controlGap * 0.45));
  const message = {
    y: Math.max(board.y + board.h + sy(0.012), controlY - sy(portrait ? 0.045 : 0.038)),
    h: Math.max(18, Math.min(sy(portrait ? 0.032 : 0.034), controlY - (board.y + board.h) - sy(0.014)))
  };
  return { hudY, hudH, board, controlY, controlH, guideY, guideH, message, controlsRight: controlX + totalControlsW };
}
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [1024, 600], [1280, 720]]) {
  const portrait = h > w;
  const targetAspect = portrait ? (9 / 16) : (16 / 9);
  const maxW = w * (portrait ? 0.96 : 0.94);
  const maxH = h * (portrait ? 0.95 : 0.9);
  const panelW = Math.min(maxW, maxH * targetAspect);
  const panelH = Math.min(maxH, panelW / targetAspect);
  const m = terpSafeLayout(panelW, panelH, portrait);
  assert(m.hudY >= 0 && m.hudY + m.hudH <= panelH * 0.24, `terp HUD outside top frame at ${w}x${h}`);
  assert(Math.abs((m.board.x + m.board.w / 2) - panelW / 2) <= 0.5, `terp board not centered at ${w}x${h}`);
  assert(m.message.y + m.message.h <= m.controlY - 1, `terp message overlaps controls at ${w}x${h}`);
  assert(m.guideY >= m.controlY + m.controlH - 0.5, `terp guide button overlaps control row at ${w}x${h}`);
  assert(m.controlsRight <= panelW + 0.5, `terp control row exceeds panel at ${w}x${h}`);
}


console.log('project-layout-overlap-196-smoke ok');
