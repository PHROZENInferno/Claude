// gfx/screen-profile-gfx.js
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const drawDialogButton = (...args) => parts.drawDialogButton?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const clampText = (...args) => (parts.clampText ? parts.clampText(...args) : String(args[1] || ""));
  const Names = global.BCBSDCPlayerNames || null;
  const visibleName = (profileOrName, fallback = "Grower") => Names?.displayName?.(profileOrName, fallback) || String(profileOrName || fallback).replace(/\s*#\s*\d{4,8}\s*$/, "").trim() || fallback;
  const profileName = (profile, fallback = "Grower") => Names?.profileName?.(profile, fallback) || visibleName(profile?.playerName || profile?.displayName || fallback, fallback);
  const profileDetail = (profile) => Names?.nameDetail?.(profile) || (profile?.playerTag ? `#${String(profile.playerTag).replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0")}` : "#0000");

  function normalizePanelRect(rect, w, h, pad = 10, minW = 260, minH = 180) {
    const bounds = { x: 0, y: 0, w: Math.max(1, Number(w || 1)), h: Math.max(1, Number(h || 1)) };
    if (global.BCBSDCDialogGuard?.normalizeRect) {
      return global.BCBSDCDialogGuard.normalizeRect(rect, bounds, { pad, minW, minH });
    }
    if (!rect) return rect;
    rect.w = Math.max(minW, Math.min(rect.w, bounds.w - pad * 2));
    rect.h = Math.max(minH, Math.min(rect.h, bounds.h - pad * 2));
    rect.x = Math.max(pad, Math.min(bounds.w - rect.w - pad, rect.x));
    rect.y = Math.max(pad, Math.min(bounds.h - rect.h - pad, rect.y));
    return rect;
  }

  function socialRelationLabel(status) {
    const value = String(status || "none").toLowerCase();
    if (value === "accepted" || value === "friend") return "CANCEL FRIEND";
    if (value === "pending_out" || value === "outgoing") return "CANCEL REQUEST";
    if (value === "pending_in" || value === "incoming") return "ACCEPT FRIEND";
    return "ADD FRIEND";
  }

  function socialRelationColor(status) {
    const value = String(status || "none").toLowerCase();
    if (value === "accepted" || value === "friend") return "#ff9f1c";
    if (value === "pending_out" || value === "outgoing") return "#ffd166";
    if (value === "pending_in" || value === "incoming") return "#39FF14";
    return "#39FF14";
  }


function drawProfileDialog(ctx, app) {
  if (
    app.scene !== Scenes.PROFILE_SELECT &&
    app.scene !== Scenes.PROFILE_CREATE &&
    app.scene !== Scenes.PROFILE_CONFIRM &&
    app.scene !== Scenes.PROFILE_BIND &&
    app.scene !== Scenes.PROFILE_BIND_CODE &&
    app.scene !== Scenes.PROFILE_LOGIN
  ) {
    return;
  }

  const d = app.ui.profileDialog;
  if (!d) return;

  ctx.save();

  /**
   * Nur abdunkeln, nicht komplett ersetzen:
   * Der Profile-Dialog liegt jetzt sichtbar über dem aktuellen Menü-Hintergrund.
   */
  const overlaySize = getLayoutSizeFromContext(ctx);
  // 1.9.7: Profil-/Login-Dialog defensiv in den sichtbaren Canvas-Bereich klemmen.
  normalizePanelRect(d, overlaySize.w, overlaySize.h, 8, 280, 220);
  ctx.fillStyle = "rgba(0,0,0,0.46)";
  ctx.fillRect(0, 0, overlaySize.w, overlaySize.h);

  ctx.fillStyle = "rgba(10,18,22,0.94)";
  Utils.roundRect(ctx, d.x, d.y, d.w, d.h, 22);
  ctx.fill();

  ctx.strokeStyle = "#39FF14";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, d.x, d.y, d.w, d.h, 22);
  ctx.stroke();

  const compactDialog = d.h < 360 || d.w < 520;
  const titleSize = compactDialog ? 21 : 28;

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${titleSize}px Arial`;
  ctx.fillText(
    app.scene === Scenes.PROFILE_CREATE
      ? "CREATE GROWER PROFILE"
      : app.scene === Scenes.PROFILE_CONFIRM
        ? "CONFIRM PROFILE"
        : app.scene === Scenes.PROFILE_BIND
          ? "BIND PLAYER ACCOUNT"
          : app.scene === Scenes.PROFILE_BIND_CODE
            ? "EMAIL ACTIVATION"
            : app.scene === Scenes.PROFILE_LOGIN
              ? "PLAYER LOGIN"
              : "CHOOSE SAVE SLOT",
    d.x + d.w / 2,
    d.y + (compactDialog ? 44 : 60)
  );

  drawDialogButton(ctx, app, app.ui.profileClose, "X", "#ff6a6a");

  if (app.scene === Scenes.PROFILE_SELECT) {
    drawProfileSelect(ctx, app, d);
    drawDialogButton(ctx, app, app.ui.profileBack, "BACK", "#00E5FF");
  }

  if (app.scene === Scenes.PROFILE_CREATE) {
    drawProfileCreate(ctx, app, d);
    drawDialogButton(ctx, app, app.ui.profileBack, "BACK", "#00E5FF");
  }

  if (app.scene === Scenes.PROFILE_CONFIRM) {
    drawProfileConfirm(ctx, app, d);
  }

  if (app.scene === Scenes.PROFILE_BIND || app.scene === Scenes.PROFILE_BIND_CODE || app.scene === Scenes.PROFILE_LOGIN) {
    drawAccountDialog(ctx, app, d);
  }

  ctx.restore();
}

function drawProfileSelect(ctx, app, d) {
  const profiles = app.profiles || [];

  const compactDialog = d.h < 360 || d.w < 520;
  const listX = d.x + (compactDialog ? 22 : 36);
  const listY = d.y + (compactDialog ? 68 : 92);
  const listW = d.w - (compactDialog ? 44 : 72);
  const buttonTop = app.ui.profileLogin ? app.ui.profileLogin.y : (app.ui.profileNew ? app.ui.profileNew.y : d.y + d.h - 72);
  const listH = Math.max(72, buttonTop - listY - (compactDialog ? 12 : 18));

  const rowH = compactDialog ? 54 : 62;
  const totalH = profiles.length * rowH;
  const maxScroll = Math.max(0, totalH - listH);

  app.profileScrollY = Math.max(0, Math.min(app.profileScrollY || 0, maxScroll));
  app.ui.profileRows = [];

  ctx.save();
  ctx.beginPath();
  ctx.rect(listX, listY, listW, listH);
  ctx.clip();

  if (!profiles.length) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#b8d8d0";
    ctx.font = `700 ${compactDialog ? 13 : 15}px Arial`;
    drawSmallText(ctx, "Noch kein lokaler Player vorhanden. Melde dich mit E-Mail oder Player-Nickname + Passwort an oder erstelle einen neuen Player.", listX + 10, listY + Math.max(12, listH * 0.22), listW - 20, "#b8d8d0", compactDialog ? 13 : 15, 4);
    ctx.restore();
  }

  profiles.forEach((p, i) => {
    const y = listY + i * rowH - app.profileScrollY;

    if (y + rowH < listY || y > listY + listH) return;

    const row = {
      x: listX,
      y,
      w: listW - 16,
      h: compactDialog ? 46 : 52,
      profile: p
    };

    app.ui.profileRows.push(row);

    ctx.fillStyle = "rgba(20,35,38,0.92)";
    Utils.roundRect(ctx, row.x, row.y, row.w, row.h, 14);
    ctx.fill();

    ctx.strokeStyle = "#00E5FF";
    ctx.lineWidth = 1.5;
    Utils.roundRect(ctx, row.x, row.y, row.w, row.h, 14);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#39FF14";
    ctx.font = `800 ${compactDialog ? 17 : 20}px Arial`;
    ctx.fillText(profileName(p), row.x + 18, row.y + (compactDialog ? 21 : 24));

    ctx.fillStyle = "#b8d8d0";
    ctx.font = `500 ${compactDialog ? 12 : 13}px Arial`;
    const protectionLabel = p.linked === true ? "Bound · Login required" : "Guest Save Slot";
    ctx.fillText(`Name detail ${profileDetail(p)} · ${protectionLabel}`, row.x + 18, row.y + (compactDialog ? 38 : 43));
  });

  ctx.restore();

  if (maxScroll > 0) {
    const barX = listX + listW - 8;
    const barY = listY;
    const barH = listH;
    const thumbH = Math.max(40, (listH / totalH) * barH);
    const thumbY = barY + (app.profileScrollY / maxScroll) * (barH - thumbH);

    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(barX, barY, 4, barH);

    ctx.fillStyle = "#39FF14";
    ctx.fillRect(barX - 1, thumbY, 6, thumbH);
  }

  drawDialogButton(ctx, app, app.ui.profileLogin, "LOGIN", "#00E5FF");
  drawDialogButton(ctx, app, app.ui.profileNew, "CREATE NEW PLAYER", "#39FF14");
}

function drawProfileCreate(ctx, app, d) {
  const compactDialog = d.h < 360 || d.w < 520;

  ctx.fillStyle = "#b8d8d0";
  ctx.font = `500 ${compactDialog ? 14 : 16}px Arial`;
  ctx.textAlign = "center";
  ctx.fillText("Enter your Grower Name", d.x + d.w / 2, d.y + (compactDialog ? 90 : 130));

  const input = app.ui.profileCreateInput;

  ctx.fillStyle = "rgba(0,0,0,0.55)";
  Utils.roundRect(ctx, input.x, input.y, input.w, input.h, 14);
  ctx.fill();

  ctx.strokeStyle = app.profileInputActive ? "#39FF14" : "#00E5FF";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, input.x, input.y, input.w, input.h, 14);
  ctx.stroke();

  // 1.9.7: Mobile/Desktop DOM-Input rendert Text + Caret sichtbar.
  // Canvas zeichnet nur Rahmen/Hintergrund, damit keine doppelten oder versetzten
  // Buchstaben ueber dem echten Eingabefeld liegen.

  if (app.profileCreateError) {
    ctx.fillStyle = "#ff6a6a";
    ctx.font = `800 ${compactDialog ? 13 : 15}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(String(app.profileCreateError).slice(0, 80), d.x + d.w / 2, input.y + input.h + (compactDialog ? 18 : 24));
  }

  drawDialogButton(ctx, app, app.ui.profileCreateStart, app.pendingGameMode && app.pendingGameMode !== "profile" ? "CREATE & PLAY" : "CREATE & SELECT", "#39FF14");
}

function drawProfileConfirm(ctx, app, d) {
  const p = app.selectedProfile;
  if (!p) return;

  const compactDialog = d.h < 360 || d.w < 520;

  ctx.fillStyle = "#39FF14";
  ctx.font = `800 ${compactDialog ? 23 : 30}px Arial`;
  ctx.textAlign = "center";
  ctx.fillText(profileName(p), d.x + d.w / 2, d.y + (compactDialog ? 104 : 142));
  ctx.fillStyle = "#8fb0aa";
  ctx.font = `700 ${compactDialog ? 12 : 14}px Arial`;
  ctx.fillText(`Name detail ${profileDetail(p)}`, d.x + d.w / 2, d.y + (compactDialog ? 124 : 164));

  const isGameStart = app.pendingGameMode && app.pendingGameMode !== "profile";

  ctx.fillStyle = "#b8d8d0";
  ctx.font = `500 ${compactDialog ? 14 : 16}px Arial`;
  ctx.fillText(isGameStart ? "Mit diesem Profil spielen?" : "Dieses Profil auswählen?", d.x + d.w / 2, d.y + (compactDialog ? 146 : 190));

  if (!p.linked) {
    drawDialogButton(ctx, app, app.ui.profileBind, "BIND", "#ffd166");
  } else {
    ctx.fillStyle = "#ffd166";
    ctx.font = `700 ${compactDialog ? 13 : 15}px Arial`;
    ctx.fillText("Resident Player", d.x + d.w / 2, d.y + (compactDialog ? 180 : 230));
  }
  drawDialogButton(ctx, app, app.ui.profileConfirmPlay, isGameStart ? "PLAY" : "SELECT", "#39FF14");
  drawDialogButton(ctx, app, app.ui.profileConfirmBack, "BACK", "#00E5FF");
}

function drawAccountInput(ctx, app, rect, value, placeholder, field, password = false) {
  if (!rect) return;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
  ctx.fill();
  ctx.strokeStyle = app.accountInputActive === field ? "#39FF14" : "#00E5FF";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
  ctx.stroke();
  // 1.9.7: Der echte DOM-Input rendert Text, Passwortpunkte, Placeholder und
  // Caret. Canvas-Text wurde absichtlich entfernt, weil er auf iOS/Android
  // gegen den Browser-Caret versetzt lief.
}

function drawSocialSearchInput(ctx, app, rect) {
  if (!rect) return;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
  ctx.fill();
  ctx.strokeStyle = app.socialSearchInputActive ? "#39FF14" : "#00E5FF";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 13);
  ctx.stroke();
  // 1.9.7: Spieler-Suche ist jetzt ein Canvas-Dialogfeld mit echtem DOM-Input.
  // Der DOM-Input rendert Text/Caret; Canvas zeichnet nur Rahmen und Buttonstil.
}


function drawAccountCaptcha(ctx, app) {
  const dialog = app.accountDialog || {};
  const imgRect = app.ui.profileAccountCaptchaImage;
  const inputRect = app.ui.profileAccountCaptchaInput;
  const refreshRect = app.ui.profileAccountCaptchaRefresh;
  if (!imgRect || !inputRect) return;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.52)";
  Utils.roundRect(ctx, imgRect.x, imgRect.y, imgRect.w, imgRect.h, 10);
  ctx.fill();
  const img = dialog.captchaImage;
  if (img && dialog.captchaLoaded && img.complete) {
    try { ctx.drawImage(img, imgRect.x, imgRect.y, imgRect.w, imgRect.h); } catch (_) {}
  } else {
    ctx.fillStyle = "#94b8a4";
    ctx.font = `700 ${imgRect.h < 32 ? 10 : 11}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText("CAPTCHA", imgRect.x + imgRect.w / 2, imgRect.y + imgRect.h * 0.62);
  }
  ctx.strokeStyle = "rgba(116,255,157,0.55)";
  ctx.lineWidth = 1.5;
  Utils.roundRect(ctx, imgRect.x, imgRect.y, imgRect.w, imgRect.h, 10);
  ctx.stroke();
  drawAccountInput(ctx, app, inputRect, dialog.captchaAnswer || "", "Anzahl", "captchaAnswer");
  if (refreshRect) drawDialogButton(ctx, app, refreshRect, "↻", "#00E5FF");
  const q = String(dialog.captchaQuestion || "Captcha beantworten");
  ctx.fillStyle = "#94b8a4";
  ctx.font = `600 ${imgRect.h < 32 ? 10 : 11}px Arial`;
  ctx.textAlign = "left";
  ctx.fillText(clampText(ctx, q, imgRect.w + inputRect.w + 8, ctx.font), imgRect.x, imgRect.y - 4);
  ctx.restore();
}

function drawAccountMessage(ctx, app, d) {
  const compactDialog = d.h < 360 || d.w < 520;
  const dialog = app.accountDialog || {};
  const msg = dialog.error || dialog.message || "";
  if (!msg) return;
  ctx.fillStyle = dialog.error ? "#ff6a6a" : "#b8d8d0";
  ctx.font = `600 ${compactDialog ? 12 : 14}px Arial`;
  ctx.textAlign = "center";
  const buttons = [app.ui?.profileAccountOk, app.ui?.profileAccountBack, app.ui?.profileAccountResend].filter(Boolean);
  const buttonYs = buttons.map((r) => Number(r.y || 0)).filter((n) => Number.isFinite(n) && n > 0);
  const firstButtonY = buttonYs.length ? Math.min(...buttonYs) : d.y + d.h - (compactDialog ? 96 : 112);
  const scene = app.scene;
  const fields = scene === Scenes.PROFILE_LOGIN
    ? [app.ui?.profileAccountIdentifierInput, app.ui?.profileAccountPasswordInput]
    : scene === Scenes.PROFILE_BIND_CODE
      ? [app.ui?.profileAccountCodeInput]
      : [app.ui?.profileAccountPasswordInput, app.ui?.profileAccountCaptchaInput, app.ui?.profileAccountCaptchaImage];
  const lastFieldBottom = fields.filter(Boolean).reduce((max, r) => Math.max(max, Number(r.y || 0) + Number(r.h || 0)), d.y + 70);
  const messageLimitY = Math.min(firstButtonY - (compactDialog ? 34 : 40), d.y + d.h - (compactDialog ? 122 : 140));
  const msgY = Math.round(Math.max(d.y + 70, Math.min(lastFieldBottom + 12, messageLimitY)));
  const clipRect = { x: d.x + 24, y: msgY - 8, w: d.w - 48, h: Math.max(18, firstButtonY - msgY - 8) };
  const restore = global.BCBSDCDialogGuard?.clip?.(ctx, clipRect, 8) || (() => {});
  drawSmallText(ctx, String(msg), d.x + 34, msgY, d.w - 68, ctx.fillStyle, compactDialog ? 12 : 14, 2);
  restore();
}

function drawAccountDialog(ctx, app, d) {
  const compactDialog = d.h < 360 || d.w < 520;
  const dialog = app.accountDialog || {};

  ctx.fillStyle = "#b8d8d0";
  ctx.font = `500 ${compactDialog ? 13 : 15}px Arial`;
  ctx.textAlign = "center";

  if (app.scene === Scenes.PROFILE_BIND) {
    const bindMethod = dialog.bindMethod === "email_password" ? "email_password" : "player_password";
    const profile = app.selectedProfile || app.profile || window.PlayerProfile?.getActiveProfile?.() || {};
    const identity = `${profileName(profile, "Grower")} ${profileDetail(profile) || "#0000"}`.trim();
    const toggleTop = Number(app.ui?.profileAccountBindPlayerMode?.y || (d.y + (compactDialog ? 74 : 102)));
    ctx.fillText(bindMethod === "email_password" ? "E-Mail + Passwort binden." : "Playername + interne #ID mit Passwort binden.", d.x + d.w / 2, Math.max(d.y + 46, toggleTop - 12));
    drawDialogButton(ctx, app, app.ui.profileAccountBindPlayerMode, "PLAYER#TAG + PASS", bindMethod === "player_password" ? "#39FF14" : "#00E5FF");
    drawDialogButton(ctx, app, app.ui.profileAccountBindEmailMode, "E-MAIL + PASS", bindMethod === "email_password" ? "#39FF14" : "#00E5FF");
    if (bindMethod === "email_password") {
      drawAccountInput(ctx, app, app.ui.profileAccountEmailInput, dialog.email || "", "E-Mail", "email");
    } else {
      const r = app.ui.profileAccountEmailInput;
      if (r) {
        ctx.fillStyle = "rgba(0,0,0,0.34)";
        Utils.roundRect(ctx, r.x, r.y, r.w, r.h, 13);
        ctx.fill();
        ctx.strokeStyle = "rgba(57,255,20,0.65)";
        ctx.lineWidth = 2;
        Utils.roundRect(ctx, r.x, r.y, r.w, r.h, 13);
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#39FF14";
        ctx.font = `800 ${r.h < 46 ? 15 : 17}px Arial`;
        ctx.fillText(clampText(ctx, identity, r.w - 32, ctx.font), r.x + 16, r.y + Math.round(r.h * 0.64));
      }
    }
    drawAccountInput(ctx, app, app.ui.profileAccountPasswordInput, dialog.password || "", "Passwort", "password", true);
    drawAccountCaptcha(ctx, app);
    drawAccountMessage(ctx, app, d);
    drawDialogButton(ctx, app, app.ui.profileAccountBack, "BACK", "#00E5FF");
    drawDialogButton(ctx, app, app.ui.profileAccountOk, dialog.pending ? "..." : "BIND NOW", "#39FF14");
    return;
  }

  if (app.scene === Scenes.PROFILE_BIND_CODE) {
    const codeInput = app.ui?.profileAccountCodeInput;
    ctx.fillText("7-stelligen Code aus der E-Mail eingeben.", d.x + d.w / 2, Math.max(d.y + 58, Number(codeInput?.y || d.y + 102) - 16));
    drawAccountInput(ctx, app, codeInput, dialog.code || "", "1234567", "code");
    const wait = Math.max(0, Math.ceil(((dialog.resendAt || 0) - Date.now()) / 1000));
    drawAccountMessage(ctx, app, d);
    drawDialogButton(ctx, app, app.ui.profileAccountResend, wait > 0 ? `CODE NOCHMAL SENDEN (${wait}s)` : "CODE NOCHMAL SENDEN", wait > 0 ? "#6f8f88" : "#ffd166");
    drawDialogButton(ctx, app, app.ui.profileAccountBack, "BACK", "#00E5FF");
    drawDialogButton(ctx, app, app.ui.profileAccountOk, dialog.pending ? "..." : "OK", "#39FF14");
    return;
  }

  if (app.scene === Scenes.PROFILE_LOGIN) {
    const firstInput = app.ui?.profileAccountIdentifierInput;
    ctx.fillText("Auf fremdem Rechner anmelden, ohne lokalen Slot anzulegen.", d.x + d.w / 2, Math.max(d.y + 58, Number(firstInput?.y || d.y + 104) - 16));
    drawAccountInput(ctx, app, firstInput, dialog.identifier || "", "Name oder E-Mail", "identifier");
    drawAccountInput(ctx, app, app.ui.profileAccountPasswordInput, dialog.password || "", "Passwort", "password", true);
    drawAccountMessage(ctx, app, d);
    drawDialogButton(ctx, app, app.ui.profileAccountBack, "BACK", "#00E5FF");
    drawDialogButton(ctx, app, app.ui.profileAccountOk, dialog.pending ? "..." : "LOGIN", "#39FF14");
  }
}


function drawPlayerStatsPage(ctx, app) {
  if (app.scene !== Scenes.PROFILE_STATS) return;

  const publicProfile = app.publicProfileView || null;
  const player = publicProfile || app.player || window.Player?.get?.() || null;
  const profile = publicProfile || app.profile || app.selectedProfile || null;
  const name = profileName(player || profile || {}, "Grower");
  const localNameDetail = !publicProfile ? profileDetail(player || profile || {}) : "";
  const level = Number(player?.level || 1);
  const xp = Number(player?.xp || 0);
  const xpNext = Math.max(1, Number(player?.xpNext || 100));
  const isPublicView = !!publicProfile?.publicView;
  const xpRatio = Math.max(0, Math.min(1, xp / xpNext));
  const stats = player?.stats || {};

  const { w, h } = getLayoutSizeFromContext(ctx);
  const compactStats = w < 620 || h < 640;
  const ultraCompactStats = compactStats && h < 520;
  const statsSafeMargin = compactStats ? Math.max(10, Math.min(18, Math.min(w, h) * 0.032)) : 18;
  const panelW = Math.min(760, Math.max(280, Math.min(w - statsSafeMargin * 2, w * 0.90)));
  const statsAvailableH = Math.max(310, h - statsSafeMargin * 2);
  const panelH = Math.min(compactStats ? statsAvailableH : 520, Math.max(compactStats ? 340 : 420, h * (compactStats ? 0.80 : 0.72)));
  const x = Math.round(w * 0.5 - panelW / 2);
  const y = Math.round(Math.max(statsSafeMargin, Math.min(h - statsSafeMargin - panelH, h * 0.5 - panelH / 2 - (compactStats ? 8 : 12))));
  const prevStatsDialog = app.ui.profileStatsDialog || null;
  app.ui.profileStatsDialog = applyDynamicDebugRect(app, {
    id: "profile:stats:dialog",
    x,
    y,
    w: panelW,
    h: panelH,
    kind: "dialog",
    label: "PLAYER STATS"
  }, "ui.profileStatsDialog", prevStatsDialog);
  const panel = normalizePanelRect(app.ui.profileStatsDialog, w, h, compactStats ? 8 : 12, 280, compactStats ? 300 : 340);

  ctx.save();
  /**
   * Stats ebenfalls als Menü-Overlay: Hintergrund bleibt erkennbar.
   */
  ctx.fillStyle = "rgba(0,0,0,0.50)";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(8,18,22,0.94)";
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.fill();

  ctx.strokeStyle = "#39FF14";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.stroke();

  const closeSize = compactStats ? 36 : 38;
  const prevStatsClose = app.ui.profileStatsClose || null;
  app.ui.profileStatsClose = applyDynamicDebugRect(app, {
    id: "profile:stats:close",
    x: Math.round(panel.x + panel.w - closeSize - 14),
    y: Math.round(panel.y + 14),
    w: closeSize,
    h: closeSize,
    kind: "button",
    screen: "profile",
    label: "X"
  }, "ui.profileStatsClose", prevStatsClose);
  drawDialogButton(ctx, app, app.ui.profileStatsClose, "X", "#ff6a6a");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  const titlePx = ultraCompactStats ? 22 : (compactStats ? 24 : 30);
  const titleY = panel.y + (ultraCompactStats ? 36 : (compactStats ? 44 : 56));
  const namePx = ultraCompactStats ? 18 : (compactStats ? 20 : 26);
  const nameY = panel.y + (ultraCompactStats ? 62 : (compactStats ? 74 : 90));
  const detailY = panel.y + (ultraCompactStats ? 78 : (compactStats ? 92 : 110));
  ctx.font = `900 ${titlePx}px Sport, Urban, Arial`;
  ctx.fillText(isPublicView ? "PLAYER PROFILE" : "PLAYER STATS", panel.x + panel.w / 2, titleY);

  ctx.fillStyle = "#39FF14";
  ctx.font = `800 ${namePx}px Arial`;
  ctx.fillText(clampText(ctx, name, panel.w - 42, `800 ${namePx}px Arial`), panel.x + panel.w / 2, nameY);
  if (localNameDetail) {
    ctx.fillStyle = "#8fb0aa";
    ctx.font = `700 ${compactStats ? 11 : 13}px Arial`;
    ctx.fillText(`Name detail ${localNameDetail}`, panel.x + panel.w / 2, detailY);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#b8d8d0";
  ctx.font = `700 ${ultraCompactStats ? 14 : 16}px Arial`;
  const statPad = compactStats ? Math.max(16, Math.min(26, panel.w * 0.075)) : 56;
  const levelY = panel.y + (ultraCompactStats ? 98 : (compactStats ? 120 : 148));
  ctx.fillText(`LEVEL ${level}`, panel.x + statPad, levelY);
  ctx.textAlign = "right";
  ctx.fillText(`${xp} / ${xpNext} XP`, panel.x + panel.w - statPad, levelY);
  ctx.textAlign = "left";

  const barX = panel.x + statPad;
  const barY = panel.y + (ultraCompactStats ? 112 : (compactStats ? 136 : 164));
  const barW = panel.w - statPad * 2;
  const barH = ultraCompactStats ? 20 : 24;

  ctx.fillStyle = "rgba(0,0,0,0.7)";
  Utils.roundRect(ctx, barX, barY, barW, barH, 12);
  ctx.fill();

  ctx.fillStyle = "#39FF14";
  Utils.roundRect(ctx, barX, barY, Math.max(8, barW * xpRatio), barH, 12);
  ctx.fill();

  const cells = isPublicView
    ? [
        ["BEST SCORE", stats.bestScore ?? 0],
        ["BEST COMBO", stats.bestCombo ?? stats.comboMax ?? 0],
        ["RUNS", stats.totalRuns ?? 0],
        ["KILLS", stats.totalKills ?? 0],
        ["BUDS", stats.totalBuds ?? 0],
        ["PLAYTIME", `${Math.round(Number(stats.playtimeMs || 0) / 60000)}m`]
      ]
    : [
        ["SEEDS", player?.seeds ?? 0],
        ["TERPS", player?.terps ?? 0],
        ["RUNS", stats.totalRuns ?? 0],
        ["BEST SCORE", stats.bestScore ?? 0],
        ["KILLS", stats.totalKills ?? 0],
        ["BUDS", stats.totalBuds ?? 0]
      ];

  const actionH = compactStats ? 36 : 38;
  const localNeedsBind = !isPublicView && profile?.playerId && profile.linked !== true;
  const actionCount = isPublicView ? 2 : (localNeedsBind ? 4 : 3);
  const actionGap = compactStats ? 7 : 9;
  const stackActions = compactStats && (panel.w < 520 || actionCount > 3) && actionCount > 2;
  const actionRows = stackActions ? Math.ceil(actionCount / 2) : 1;
  const profileBackH = compactStats ? 36 : 40;
  const profileBackW = Math.min(220, Math.max(150, panel.w - statPad * 2));
  app.ui.profileStatsBack = {
    id: "profile:stats:back",
    x: Math.round(panel.x + panel.w / 2 - profileBackW / 2),
    y: Math.round(panel.y + panel.h - profileBackH - (ultraCompactStats ? 8 : 12)),
    w: Math.round(profileBackW),
    h: profileBackH
  };
  const reservedBack = profileBackH + (ultraCompactStats ? 18 : (compactStats ? 22 : 28));
  const actionBlockH = actionRows * actionH + Math.max(0, actionRows - 1) * actionGap;
  const actionY = Math.round(panel.y + panel.h - reservedBack - actionBlockH);

  // 1.9.7: compact stats use a reserved action/footer zone and a bounded grid.
  const cols = compactStats ? 3 : 3;
  const statsRows = Math.ceil(cells.length / cols);
  const cellGap = compactStats ? 6 : 12;
  const gridY = panel.y + (ultraCompactStats ? 148 : (compactStats ? 184 : 224));
  const statsGridBottomLimit = Math.max(gridY + 64, actionY - (compactStats ? 9 : 14));
  const rawCellH = Math.floor((statsGridBottomLimit - gridY - Math.max(0, statsRows - 1) * cellGap) / Math.max(1, statsRows));
  const cellH = compactStats ? Math.max(38, Math.min(58, rawCellH)) : 74;
  const cellW = (panel.w - statPad * 2 - cellGap * (cols - 1)) / cols;

  for (let i = 0; i < cells.length; i += 1) {
    const cx = panel.x + statPad + (i % cols) * (cellW + cellGap);
    const cy = gridY + Math.floor(i / cols) * (cellH + cellGap);

    ctx.fillStyle = "rgba(15,32,36,0.92)";
    Utils.roundRect(ctx, cx, cy, cellW, cellH, 16);
    ctx.fill();

    ctx.strokeStyle = i < 2 ? "#00E5FF" : "rgba(57,255,20,0.52)";
    ctx.lineWidth = 1.5;
    Utils.roundRect(ctx, cx, cy, cellW, cellH, 16);
    ctx.stroke();

    const labelFontPx = compactStats ? Math.max(8, Math.min(10, Math.floor(cellH * 0.24))) : 12;
    const valueFontPx = compactStats ? Math.max(12, Math.min(17, Math.floor(cellH * 0.40))) : 22;
    ctx.fillStyle = "#8fb0aa";
    ctx.font = `700 ${labelFontPx}px Arial`;
    ctx.textAlign = "left";
    ctx.fillText(clampText(ctx, cells[i][0], cellW - 14, ctx.font), cx + 7, cy + Math.max(14, Math.round(cellH * 0.34)));

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${valueFontPx}px Arial`;
    ctx.fillText(clampText(ctx, String(cells[i][1]), cellW - 14, ctx.font), cx + 7, cy + Math.max(28, Math.round(cellH * 0.76)));
  }

  const badgeIds = (() => {
    const b = player?.badges || {};
    const localLedger = !isPublicView ? window.BudBadges?.loadLedger?.(profile?.playerId || player?.playerId || "guest") : null;
    return Array.from(new Set([]
      .concat(Array.isArray(b.unlockedVerified) ? b.unlockedVerified : [])
      .concat(Array.isArray(b.unlocked) ? b.unlocked : [])
      .concat(Array.isArray(localLedger?.unlocked) ? localLedger.unlocked : [])
    )).slice(0, 12);
  })();
  const badgeY = gridY + statsRows * (cellH + cellGap) + (compactStats ? 4 : 8);
  const badgeAllowedBottom = actionY - (compactStats ? 8 : 12);
  const badgeBlockH = compactStats ? 46 : 56;
  if (badgeIds.length && badgeY + badgeBlockH < badgeAllowedBottom) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd166";
    ctx.font = `900 ${compactStats ? 11 : 13}px Arial`;
    ctx.fillText(isPublicView ? "BADGES" : "UNLOCKED BADGES", panel.x + statPad, badgeY + 12);
    const iconSize = compactStats ? 22 : 28;
    const gap = compactStats ? 6 : 8;
    badgeIds.slice(0, Math.floor((panel.w - statPad * 2) / (iconSize + gap))).forEach((id, idx) => {
      const badge = window.BudBadges?.getById?.(id) || { title: id, rarity: "common", iconPath: "" };
      const bx = panel.x + statPad + idx * (iconSize + gap);
      const by = badgeY + (compactStats ? 20 : 24);
      ctx.fillStyle = "rgba(255,209,102,0.14)";
      Utils.roundRect(ctx, bx, by, iconSize, iconSize, 7);
      ctx.fill();
      ctx.strokeStyle = badge.rarity === "legendary" ? "#ffd166" : badge.rarity === "epic" ? "#d4a8ff" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      Utils.roundRect(ctx, bx, by, iconSize, iconSize, 7);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(9, Math.round(iconSize * 0.45))}px Arial`;
      ctx.textAlign = "center";
      ctx.fillText(String(idx + 1), bx + iconSize / 2, by + iconSize * 0.62);
    });
  } else if (app.publicProfileLoading) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#00E5FF";
    ctx.font = `800 ${compactStats ? 12 : 14}px Arial`;
    ctx.fillText("Lade Profil...", panel.x + panel.w / 2, panel.y + panel.h - (compactStats ? 54 : 62));
  }

  const actionW = stackActions
    ? Math.max(86, Math.floor((panel.w - statPad * 2 - actionGap) / 2))
    : Math.min(150, Math.max(compactStats ? 82 : 96, (panel.w - statPad * 2 - actionGap * Math.max(0, actionCount - 1)) / actionCount));
  const activePlayerId = window.Player?.get?.()?.playerId || app.profile?.playerId || "";
  const actionRect = (index, id) => {
    const col = stackActions ? index % 2 : index;
    const row = stackActions ? Math.floor(index / 2) : 0;
    return { id, x: panel.x + statPad + col * (actionW + actionGap), y: actionY + row * (actionH + actionGap), w: actionW, h: actionH };
  };

  app.ui.profileBindStats = null;
  app.ui.profileInbox = null;
  app.ui.profileOutbox = null;
  app.ui.profileMessage = null;
  app.ui.profileFriend = null;
  app.ui.profileLogout = null;

  if (isPublicView && profile?.playerId && profile.playerId !== activePlayerId) {
    app.ui.profileMessage = actionRect(0, "profile:message");
    app.ui.profileFriend = actionRect(1, "profile:friend");
    drawDialogButton(ctx, app, app.ui.profileMessage, "WRITE MSG", "#ffd166");
    drawDialogButton(ctx, app, app.ui.profileFriend, socialRelationLabel(profile.socialRelationStatus), socialRelationColor(profile.socialRelationStatus));
  } else {
    let idx = 0;
    if (localNeedsBind) {
      app.ui.profileBindStats = actionRect(idx++, "profile:stats:bind");
      drawDialogButton(ctx, app, app.ui.profileBindStats, "BIND", "#ffd166");
    }
    app.ui.profileInbox = actionRect(idx++, "profile:inbox");
    app.ui.profileOutbox = actionRect(idx++, "profile:outbox");
    app.ui.profileLogout = actionRect(idx++, "profile:logout");
    drawDialogButton(ctx, app, app.ui.profileInbox, "INBOX", "#ffd166");
    drawDialogButton(ctx, app, app.ui.profileOutbox, "OUTBOX", "#00E5FF");
    drawDialogButton(ctx, app, app.ui.profileLogout, "LOGOUT", "#ff6a6a");
  }
  drawDialogButton(ctx, app, app.ui.profileStatsBack, "BACK", "#00E5FF");
  ctx.restore();
}



function drawBbcodeLines(ctx, text, x, y, maxW, lineH, maxLines) {
  const raw = String(text || "")
    .replace(/\[(\/)?(b|i|u|code|quote)\]/gi, "")
    .replace(/\[color=[^\]]+\]/gi, "")
    .replace(/\[\/color\]/gi, "")
    .replace(/\[(img|attach|file|video|audio|url)[^\]]*\].*?\[\/\1\]/gis, "[blocked]");
  const paragraphs = raw.split(/\n+/);
  const words = [];
  paragraphs.forEach((part, idx) => {
    String(part || "").split(/\s+/).filter(Boolean).forEach((w) => words.push(w));
    if (idx < paragraphs.length - 1) words.push("\n");
  });
  const lines = [];
  let line = "";
  words.forEach((word) => {
    if (word === "\n") {
      if (line) lines.push(line);
      line = "";
      return;
    }
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((ln, idx) => ctx.fillText(clampText(ctx, ln, maxW, ctx.font), x, y + idx * lineH));
  return Math.min(lines.length, maxLines) * lineH;
}

function drawMessageRow(ctx, app, row, x, y, w, h, idx) {
  const incoming = row.direction !== "out";
  ctx.fillStyle = incoming ? "rgba(15,32,36,0.95)" : "rgba(26,38,28,0.95)";
  Utils.roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = incoming && !row.readAt ? "#ffd166" : "rgba(57,255,20,0.38)";
  ctx.lineWidth = 1.2;
  Utils.roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = incoming ? "#00E5FF" : "#39FF14";
  ctx.font = "800 12px Arial";
  const peer = visibleName(row.peer?.displayName || row.peer?.playerName || (incoming ? row.senderId : row.receiverId) || "Grower");
  ctx.fillText(clampText(ctx, `${incoming ? "FROM" : "TO"} ${peer}`, w - 24, ctx.font), x + 12, y + 20);
  ctx.fillStyle = "#d8f5ee";
  ctx.font = "500 13px Arial";
  drawBbcodeLines(ctx, row.body || "", x + 12, y + 42, w - 24, 16, Math.max(1, Math.floor((h - 50) / 16)));
  app.ui.socialRows = app.ui.socialRows || [];
  app.ui.socialRows[idx] = { id: `social:row:${idx}`, x, y, w, h, message: row };
}

function drawSocialMessagesPage(ctx, app) {
  if (app.scene !== Scenes.PROFILE_MESSAGES) return;
  const { w, h } = getLayoutSizeFromContext(ctx);
  const compact = w < 660 || h < 560;
  const socialMargin = compact ? 10 : 18;
  const panelW = Math.min(820, Math.max(300, Math.min(w - socialMargin * 2, w * 0.92)));
  const panelH = Math.min(compact ? h - socialMargin * 2 : 500, Math.max(360, h * 0.76));
  const x = Math.round(w * 0.5 - panelW / 2);
  const y = Math.round(Math.max(socialMargin, Math.min(h - socialMargin - panelH, h * 0.5 - panelH / 2 - 8)));
  app.ui.socialDialog = applyDynamicDebugRect(app, { id: "social:dialog", x, y, w: panelW, h: panelH, kind: "dialog", label: "MESSAGES" }, "ui.socialDialog", app.ui.socialDialog || null);
  const panel = normalizePanelRect(app.ui.socialDialog, w, h, compact ? 8 : 12, 300, compact ? 330 : 360);
  const state = app.socialView || { box: "inbox", messages: [] };

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.50)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(8,18,22,0.95)";
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.fill();
  ctx.strokeStyle = "#39FF14";
  ctx.lineWidth = 2;
  Utils.roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 24);
  ctx.stroke();

  const closeSize = compact ? 34 : 38;
  app.ui.socialClose = { id: "social:close", x: Math.round(panel.x + panel.w - closeSize - 14), y: Math.round(panel.y + 14), w: closeSize, h: closeSize };
  drawDialogButton(ctx, app, app.ui.socialClose, "X", "#ff6a6a");

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${compact ? 22 : 28}px Sport, Urban, Arial`;
  ctx.fillText("MESSAGES", panel.x + panel.w / 2, panel.y + (compact ? 42 : 54));

  const topY = panel.y + (compact ? 62 : 76);
  const pad = compact ? 18 : 34;
  const btnH = compact ? 36 : 38;
  const gap = 8;
  const navCols = compact ? (panel.w < 340 ? 2 : 3) : 5;
  const navRows = Math.ceil(5 / navCols);
  const btnW = Math.max(72, Math.floor((panel.w - pad * 2 - gap * (navCols - 1)) / navCols));
  const navRect = (index, id) => ({ id, x: panel.x + pad + (index % navCols) * (btnW + gap), y: topY + Math.floor(index / navCols) * (btnH + gap), w: btnW, h: btnH });
  app.ui.socialInbox = navRect(0, "social:inbox");
  app.ui.socialOutbox = navRect(1, "social:outbox");
  app.ui.socialFriends = navRect(2, "social:friends");
  app.ui.socialSearch = navRect(3, "social:search");
  app.ui.socialCompose = navRect(4, "social:compose");
  drawDialogButton(ctx, app, app.ui.socialInbox, `INBOX${Number(state.unread || 0) ? ` (${state.unread})` : ""}`, state.box === "inbox" ? "#39FF14" : "#00E5FF");
  drawDialogButton(ctx, app, app.ui.socialOutbox, "OUTBOX", state.box === "outbox" ? "#39FF14" : "#00E5FF");
  drawDialogButton(ctx, app, app.ui.socialFriends, "FRIENDS", state.box === "friends" ? "#39FF14" : "#00E5FF");
  drawDialogButton(ctx, app, app.ui.socialSearch, "SEARCH", state.box === "search" ? "#39FF14" : "#00E5FF");
  drawDialogButton(ctx, app, app.ui.socialCompose, "WRITE", "#ffd166");

  const listY = topY + navRows * btnH + (navRows - 1) * gap + (compact ? 10 : 14);
  const footerReserve = compact ? 86 : 78;
  const listH = Math.max(74, panel.y + panel.h - listY - footerReserve);
  const listClip = { x: panel.x + pad, y: listY, w: panel.w - pad * 2, h: listH };
  app.ui.socialRows = [];
  // 1.9.7: Social rows/search results are clipped to the list viewport; no spill into footer/back button.
  ctx.save();
  ctx.beginPath();
  ctx.rect(listClip.x, listClip.y, listClip.w, listClip.h);
  ctx.clip();
  if (state.pending) {
    ctx.fillStyle = "#00E5FF";
    ctx.font = "800 15px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Lade Social-Daten...", panel.x + panel.w / 2, listY + 42);
  } else if (state.error) {
    ctx.fillStyle = "#ff6a6a";
    ctx.font = "800 14px Arial";
    ctx.textAlign = "center";
    ctx.fillText(clampText(ctx, state.error, panel.w - pad * 2, ctx.font), panel.x + panel.w / 2, listY + 42);
  } else if (state.box === "search") {
    const query = String(state.searchQuery || "").trim();
    const draft = String(state.searchInput || query || "").trim();
    const results = Array.isArray(state.searchResults) ? state.searchResults : [];
    const formH = compact ? 38 : 42;
    const submitW = compact ? 86 : 116;
    const formGap = compact ? 8 : 10;
    app.ui.socialSearchInput = {
      id: "social:searchInput",
      x: panel.x + pad,
      y: listY,
      w: Math.max(120, panel.w - pad * 2 - submitW - formGap),
      h: formH
    };
    app.ui.socialSearchSubmit = {
      id: "social:searchSubmit",
      x: app.ui.socialSearchInput.x + app.ui.socialSearchInput.w + formGap,
      y: listY,
      w: submitW,
      h: formH
    };
    drawSocialSearchInput(ctx, app, app.ui.socialSearchInput);
    drawDialogButton(ctx, app, app.ui.socialSearchSubmit, "SEARCH", "#39FF14");

    const resultsY = listY + formH + (compact ? 12 : 16);
    const resultsH = Math.max(0, listH - formH - (compact ? 12 : 16));
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd166";
    ctx.font = "800 13px Arial";
    ctx.fillText(clampText(ctx, query ? `SEARCH: ${query}` : (draft ? `SEARCH: ${draft}` : "SEARCH PLAYERS BY NAME"), panel.w - pad * 2, ctx.font), panel.x + pad, resultsY + 16);
    if (!results.length) {
      ctx.fillStyle = "#8fb0aa";
      ctx.font = "700 14px Arial";
      ctx.textAlign = "center";
      ctx.fillText(query ? "Keine Treffer." : "Name eingeben und SEARCH drücken.", panel.x + panel.w / 2, resultsY + 52);
    }
    const rh = compact ? 48 : 56;
    const maxResultRows = Math.max(0, Math.floor(Math.max(0, resultsH - 26) / (rh + 8)));
    results.slice(0, maxResultRows).forEach((r, i) => {
      const ry = resultsY + 28 + i * (rh + 8);
      ctx.fillStyle = "rgba(15,32,36,0.92)";
      Utils.roundRect(ctx, panel.x + pad, ry, panel.w - pad * 2, rh, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,209,102,0.50)";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 14px Arial";
      ctx.textAlign = "left";
      ctx.fillText(clampText(ctx, visibleName(r.displayName || r.playerName || "Grower"), panel.w - pad * 2 - 24, ctx.font), panel.x + pad + 12, ry + 22);
      ctx.fillStyle = "rgba(223,250,255,0.72)";
      ctx.font = "800 11px Arial";
      const stats = r.stats || {};
      ctx.fillText(clampText(ctx, `LVL ${Number(r.level || 1)} · BEST ${Number(stats.bestScore || r.bestScore || 0)} · KILLS ${Number(stats.totalKills || r.kills || 0)} · BUDS ${Number(stats.totalBuds || r.buds || 0)}`, panel.w - pad * 2 - 24, ctx.font), panel.x + pad + 12, ry + 42);
      app.ui.socialRows[i] = { id: `social:search:${i}`, x: panel.x + pad, y: ry, w: panel.w - pad * 2, h: rh, player: r };
    });
  } else if (state.box === "friends") {
    const incoming = Array.isArray(state.incoming) ? state.incoming : [];
    const friends = Array.isArray(state.friends) ? state.friends : [];
    const rh = compact ? 44 : 52;
    const maxFriendRows = Math.max(0, Math.floor(listH / (rh + 8)));
    const rows = incoming.map((f) => ({ ...f, kind: "incoming" })).concat(friends.map((f) => ({ ...f, kind: "friend" }))).slice(0, maxFriendRows);
    if (!rows.length) {
      ctx.fillStyle = "#8fb0aa";
      ctx.font = "700 14px Arial";
      ctx.textAlign = "center";
      ctx.fillText("Noch keine Freunde oder offenen Anfragen.", panel.x + panel.w / 2, listY + 42);
    }
    rows.forEach((r, i) => {
      const ry = listY + i * (rh + 8);
      ctx.fillStyle = "rgba(15,32,36,0.92)";
      Utils.roundRect(ctx, panel.x + pad, ry, panel.w - pad * 2, rh, 14);
      ctx.fill();
      ctx.strokeStyle = r.kind === "incoming" ? "#ffd166" : "rgba(57,255,20,0.45)";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 14px Arial";
      ctx.textAlign = "left";
      ctx.fillText(clampText(ctx, `${visibleName(r.peer?.displayName || r.peer?.playerName || "Grower")} ${r.kind === "incoming" ? "wants friendship" : "friend"}`, panel.w - pad * 2 - 24, ctx.font), panel.x + pad + 12, ry + 28);
      app.ui.socialRows[i] = { id: `social:friend:${i}`, x: panel.x + pad, y: ry, w: panel.w - pad * 2, h: rh, friend: r };
    });
  } else {
    const messages = Array.isArray(state.messages) ? state.messages : [];
    if (!messages.length) {
      ctx.fillStyle = "#8fb0aa";
      ctx.font = "700 14px Arial";
      ctx.textAlign = "center";
      ctx.fillText(state.box === "outbox" ? "Noch keine gesendeten Nachrichten." : "Deine Inbox ist leer.", panel.x + panel.w / 2, listY + 42);
    }
    const rowH = compact ? 74 : 86;
    messages.slice(0, Math.max(0, Math.floor(listH / (rowH + 8)))).forEach((m, i) => {
      drawMessageRow(ctx, app, m, panel.x + pad, listY + i * (rowH + 8), panel.w - pad * 2, rowH, i);
    });
  }
  ctx.restore();

  const socialBackH = compact ? 40 : 34;
  const socialBackW = Math.min(220, Math.max(150, panel.w - pad * 2));
  app.ui.socialBack = {
    id: "social:back",
    x: Math.round(panel.x + panel.w / 2 - socialBackW / 2),
    y: Math.round(panel.y + panel.h - socialBackH - 10),
    w: socialBackW,
    h: socialBackH
  };
  ctx.textAlign = "center";
  ctx.fillStyle = "#8fb0aa";
  ctx.font = "700 11px Arial";
  const socialFooterText = compact ? "BBCode erlaubt · keine Links/Bilder/Anhänge" : "BBCode: [b] [i] [u] [code] [quote] — keine Links, Bilder oder Anhänge.";
  const socialFooterY = Math.round(Math.max(panel.y + panel.h - 72, app.ui.socialBack.y - 10));
  ctx.fillText(clampText(ctx, socialFooterText, panel.w - pad * 2, ctx.font), panel.x + panel.w / 2, socialFooterY);
  drawDialogButton(ctx, app, app.ui.socialBack, "BACK", "#00E5FF");
  ctx.restore();
}

  Object.assign(parts, {
    drawProfileDialog,
    drawProfileSelect,
    drawProfileCreate,
    drawProfileConfirm,
    drawAccountInput,
    drawAccountMessage,
    drawAccountDialog,
    drawPlayerStatsPage,
    drawSocialMessagesPage
  });

  global.BudGfxScreenRefresh?.();
})(window);
