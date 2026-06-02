/**
 * daily-render.js
 * -----------------------------------------------------------------------------
 * Daily-UI/Rendering: Buttons, Skins, Questlisten, Canvas-Helfer und globale Daily-Panels.
 *
 * Hinweis zur Architektur:
 * Die frühere Daily-Datei war eine IIFE mit gemeinsamem Closure-Scope.
 * Für den Refactor registriert jedes Fachmodul seine Funktionen auf
 * window.BCBSDCDailyCore. Die Funktionen werden in diesem Core-Scope erzeugt,
 * damit bestehende interne Aufrufe ohne API-Bruch funktionieren.
 */
(function attachDailyModule(window) {
  const core = window.BCBSDCDailyCore = window.BCBSDCDailyCore || {};
  // Absichtlich kein strict mode: with(core) bildet den ehemaligen Closure-Scope nach.
  with (core) {
    /** @function dailyButtonPathKey - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.dailyButtonPathKey = function dailyButtonPathKey(id) {
        const key = String(id || "button").trim().replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "");
        return key || "button";
      }

    /** @function applyDailyButtonDebugLayout - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.applyDailyButtonDebugLayout = function applyDailyButtonDebugLayout(app, rect, path, prevList = []) {
        if (!rect) return rect;

        const previous = Array.isArray(prevList)
          ? prevList.find((item) => item && item.id && item.id === rect.id)
          : null;

        /**
         * Minigame-Buttons werden in jedem Daily.render()-Frame neu erzeugt.
         * Ohne Übernahme des letzten debugLocked-Rects springt der Button beim
         * nächsten Frame zurück und ist im F4-Editor faktisch nicht editierbar.
         */
        if (app?.useDebugLayout && previous?.debugLocked && previous.w > 0 && previous.h > 0) {
          rect.x = previous.x;
          rect.y = previous.y;
          rect.w = previous.w;
          rect.h = previous.h;
          rect.debugLocked = true;
        }

        // 1.9.8: TerpMatch uses skin-aware runtime co-ordinates. Stale project
        // or cached debug rects must not pull HUD/buttons back to the old 1.9.6
        // desktop positions unless the F4 editor explicitly locked this rect.
        const runtimeOnlyTerp = rect.screen === "daily" && rect.mode === "terpmatch";
        if (runtimeOnlyTerp && !rect.debugLocked) return rect;

        if (window.UI?.applyFixedProjectRect) {
          window.UI.applyFixedProjectRect(rect, path);
        }

        return rect;
      }

    /** @function button - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.button = function button(app, id, label, x, y, w, h, enabled = true) {
        app.ui = app.ui || {};
        app.ui.dailyButtons = app.ui.dailyButtons || [];
        app.ui.dailyButtonRects = app.ui.dailyButtonRects || {};
        const i = app.ui.dailyButtons.length;
        const pathKey = dailyButtonPathKey(id);
        const path = `ui.dailyButtonRects.${pathKey}`;
        const legacyPath = `ui.dailyButtons.${i}`;
        const b = {
          id,
          label,
          x,
          y,
          w,
          h,
          enabled,
          kind: "button",
          screen: "daily",
          mode: state.mode
        };

        applyDailyButtonDebugLayout(app, b, path, state._prevDailyButtons);
        if (!b.debugLocked && legacyPath !== path) {
          applyDailyButtonDebugLayout(app, b, legacyPath, state._prevDailyButtons);
        }

        app.ui.dailyButtonRects[pathKey] = b;
        app.ui.dailyButtons.push(b);
        return b;
      }

    /** @function dailyHudRect - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.dailyHudRect = function dailyHudRect(app, id, label, x, y, w, h) {
        app.ui = app.ui || {};
        app.ui.dailyHudRects = app.ui.dailyHudRects || {};
        const pathKey = dailyButtonPathKey(id);
        const path = `ui.dailyHudRects.${pathKey}`;
        const r = {
          id,
          label,
          x,
          y,
          w,
          h,
          enabled: true,
          visible: true,
          kind: "hud",
          screen: "daily",
          mode: state.mode
        };

        applyDailyButtonDebugLayout(app, r, path, state._prevDailyHudRects);
        app.ui.dailyHudRects[pathKey] = r;
        return r;
      }

    /** @function dailyFitText - 1.9.7: shared canvas text fitting for Daily HUD/buttons. */
    core.dailyFitText = function dailyFitText(ctx, text, maxW, font) {
        const raw = String(text ?? "");
        ctx.save();
        if (font) ctx.font = font;
        if (ctx.measureText(raw).width <= Math.max(1, maxW)) { ctx.restore(); return raw; }
        let out = raw;
        while (out.length > 1 && ctx.measureText(`${out.slice(0, -1)}…`).width > Math.max(1, maxW)) out = out.slice(0, -1);
        ctx.restore();
        return out.length > 1 ? `${out.slice(0, -1)}…` : "…";
      }

    /** @function dailyTextFont - 1.9.7: scales Daily text to its target box instead of using fixed mobile-breaking sizes. */
    core.dailyTextFont = function dailyTextFont(ctx, text, maxW, maxPx, minPx = 8, weight = "900", family = "Arial") {
        let px = Math.max(minPx, Math.floor(Number(maxPx || minPx)));
        const raw = String(text ?? "");
        while (px > minPx) {
          ctx.font = `${weight} ${px}px ${family}`;
          if (ctx.measureText(raw).width <= Math.max(1, maxW)) break;
          px -= 1;
        }
        return `${weight} ${px}px ${family}`;
      }

    /** @function shrinkAndRaiseButton - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.shrinkAndRaiseButton = function shrinkAndRaiseButton(btn, scale = 0.9, raisePx = 12) {
        if (!btn || btn.debugLocked) return btn;
        const nextW = btn.w * scale;
        const nextH = btn.h * scale;
        btn.x += (btn.w - nextW) * 0.5;
        btn.y += (btn.h - nextH) * 0.5 - raisePx;
        btn.w = nextW;
        btn.h = nextH;
        return btn;
      }

    /** @function drawSkinnedButton - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawSkinnedButton = function drawSkinnedButton(ctx, skinImg, srcRect, dstRect, label, enabled = true, hover = false) {
        ctx.save();
        ctx.globalAlpha = enabled ? 1 : 0.75;
        const hasSkin = !!(skinImg && skinImg.complete && skinImg.naturalWidth > 0 && skinImg.naturalHeight > 0);
        if (hasSkin) {
          if (hover) {
            ctx.shadowColor = "rgba(255,255,255,0.9)";
            ctx.shadowBlur = 18;
          }
          if (srcRect) ctx.drawImage(skinImg, srcRect.x, srcRect.y, srcRect.w, srcRect.h, dstRect.x, dstRect.y, dstRect.w, dstRect.h);
          else ctx.drawImage(skinImg, dstRect.x, dstRect.y, dstRect.w, dstRect.h);
          if (hover) {
            ctx.strokeStyle = "rgba(255,255,255,0.95)";
            ctx.lineWidth = 2;
            round(ctx, dstRect.x, dstRect.y, dstRect.w, dstRect.h, 12);
            ctx.stroke();
          }
        } else {
          round(ctx, dstRect.x, dstRect.y, dstRect.w, dstRect.h, 12);
          ctx.fillStyle = 'rgba(12,24,30,0.88)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(57,255,20,0.55)';
          ctx.stroke();
        }

        if (!hasSkin) {
          ctx.save();
          round(ctx, dstRect.x + 6, dstRect.y + 4, Math.max(0, dstRect.w - 12), Math.max(0, dstRect.h - 8), 10);
          ctx.clip();
          ctx.fillStyle = '#eafff6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          let fontSize = Math.max(10, Math.min(15, Math.floor(dstRect.h * 0.34)));
          do {
            ctx.font = `900 ${fontSize}px Arial`;
            if (ctx.measureText(String(label)).width <= Math.max(20, dstRect.w - 20) || fontSize <= 10) break;
            fontSize -= 1;
          } while (fontSize > 10);
          ctx.fillText(label, dstRect.x + dstRect.w / 2, dstRect.y + dstRect.h / 2);
          ctx.restore();
        }
        ctx.restore();
      }

    /** @function drawImageButton - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawImageButton = function drawImageButton(ctx, img, btn, hover = false) {
        if (drawSpriteSafe(ctx, img, btn.x, btn.y, btn.w, btn.h)) {
          if (hover) {
            ctx.save();
            ctx.shadowColor = "rgba(255,255,255,0.9)";
            ctx.shadowBlur = 16;
            ctx.strokeStyle = "rgba(255,255,255,0.95)";
            ctx.lineWidth = 2;
            round(ctx, btn.x, btn.y, btn.w, btn.h, 12);
            ctx.stroke();
            ctx.restore();
          }
          return true;
        }
        return false;
      }

    /** @function drawButton - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawButton = function drawButton(ctx, b, hover) {
        ctx.save();
        ctx.globalAlpha = b.enabled === false ? 0.42 : 1;
        const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
        g.addColorStop(0, hover ? "rgba(57,255,20,0.34)" : "rgba(8,18,20,0.95)");
        g.addColorStop(1, hover ? "rgba(0,229,255,0.22)" : "rgba(0,229,255,0.08)");
        ctx.fillStyle = g;
        round(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
        ctx.shadowColor = hover ? "#39FF14" : "transparent";
        ctx.shadowBlur = hover ? 16 : 0;
        ctx.strokeStyle = hover ? "#ffffff" : "#39FF14";
        ctx.lineWidth = 2;
        round(ctx, b.x, b.y, b.w, b.h, 14); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#eafff6";
        const labelFont = dailyTextFont(ctx, b.label, Math.max(18, b.w - 16), Math.max(10, Math.min(15, b.h * 0.34)), 8, "900");
        ctx.font = labelFont;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.save();
        round(ctx, b.x + 5, b.y + 4, Math.max(2, b.w - 10), Math.max(2, b.h - 8), 10);
        ctx.clip();
        ctx.fillText(dailyFitText(ctx, b.label, Math.max(18, b.w - 16), labelFont), b.x + b.w / 2, b.y + b.h / 2);
        ctx.restore();
        ctx.restore();
      }

    /** @function round - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.round = function round(ctx, x, y, w, h, r) {
        if (window.Utils?.roundRect) return window.Utils.roundRect(ctx, x, y, w, h, r);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
        else {
          ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
        }
        return ctx;
      }

    /** @function render - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.render = function render(app, ctx, time) {
        app.ui = app.ui || {};
        state._prevDailyButtons = Array.isArray(app.ui.dailyButtons) ? app.ui.dailyButtons.slice() : [];
        state._prevDailyHudRects = app.ui.dailyHudRects && typeof app.ui.dailyHudRects === "object" ? Object.values(app.ui.dailyHudRects) : [];

        /**
         * dailyButtonRects/dailyHudRects werden absichtlich vor dailyButtons angelegt. Der F4-
         * Collector läuft app.ui in Property-Reihenfolge ab und sieht dadurch den
         * stabilen id-basierten Pfad zuerst, nicht den mode-abhängigen Array-Index.
         */
        delete app.ui.dailyButtonRects;
        delete app.ui.dailyHudRects;
        delete app.ui.dailyButtons;
        app.ui.dailyButtonRects = {};
        app.ui.dailyHudRects = {};
        app.ui.dailyButtons = [];

        const w = ctx.canvas.width;
        const h = ctx.canvas.height;
        const t = (time || performance.now()) * 0.001;
        ctx.save();
        const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, 40, w * 0.5, h * 0.5, Math.max(w, h));
        bg.addColorStop(0, "#0d2522");
        bg.addColorStop(0.55, "#061012");
        bg.addColorStop(1, "#020406");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(57,255,20,0.055)";
        for (let i = 0; i < 30; i += 1) {
          const xLine = (i * 97 + t * 32) % w;
          ctx.fillRect(xLine, 0, 2, h);
        }
        drawFx(ctx, w, h);

        const skinModes = new Set(["spin", "pesttrapper", "terpmatch"]);
        const useEmbeddedFrame = skinModes.has(state.mode);
        let panelW = Math.min(1180, w * (useEmbeddedFrame ? 0.94 : 0.92));
        let panelH = Math.min(2020, h * (useEmbeddedFrame ? 0.92 : 0.84));

        let x = (w - panelW) / 2;
        let y = (h - panelH) / 2;
        if (state.mode === "pesttrapper" || state.mode === "terpmatch" || state.mode === "spin") {
          const layoutW = Number(app?.renderer?.layoutWidth || ctx.canvas.width || w);
          const layoutH = Number(app?.renderer?.layoutHeight || ctx.canvas.height || h);
          const portrait = layoutH > layoutW;
          const targetAspect = portrait ? (9 / 16) : (16 / 9);
          const maxW = w * (portrait ? 0.96 : 0.94);
          const maxH = h * (portrait ? 0.95 : 0.9);
          panelW = Math.min(maxW, maxH * targetAspect);
          panelH = Math.min(maxH, panelW / targetAspect);
          x = (w - panelW) / 2;
          y = (h - panelH) / 2;
        }
        if (!useEmbeddedFrame) {
          ctx.fillStyle = "rgba(4,12,14,0.92)";
          round(ctx, x, y, panelW, panelH, 24); ctx.fill();
          ctx.shadowColor = "rgba(57,255,20,0.55)";
          ctx.shadowBlur = 22;
          ctx.strokeStyle = "#39FF14"; ctx.lineWidth = 2;
          round(ctx, x, y, panelW, panelH, 24); ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 30px Sport, Urban, Arial";
          const titles = { quests: "DAILY QUESTS", pesttrapper: "PEST TRAPPER", budsorter: "BUD SORTER", terpmatch: "TERP MATCH", spin: "DAILY SPIN" };
          ctx.fillText(titles[state.mode] || titles.spin, w / 2, y + 48);
          ctx.fillStyle = "rgba(0,229,255,0.75)";
          ctx.font = "800 12px Arial";
          ctx.fillText(`UTC DAY ${todayKey()}  •  PLAYER ${playerId()}`, w / 2, y + 69);
        }

        if (state.mode === "quests") renderQuests(app, ctx, x, y, panelW, panelH, t);
        else if (state.mode === "pesttrapper") renderPest(app, ctx, x, y, panelW, panelH, t);
        else if (state.mode === "budsorter") renderSorter(app, ctx, x, y, panelW, panelH, t);
        else if (state.mode === "terpmatch") renderTerp(app, ctx, x, y, panelW, panelH, t);
        else renderSpin(app, ctx, x, y, panelW, panelH, t);

        if (state.mode !== "terpmatch") {
          let back;
          if (state.mode === "pesttrapper") {
            back = button(app, "daily:back", "BACK", x + panelW * (870 / 2719), y + panelH * (850 / 1045), panelW * (220 / 2719), panelH * (40 / 1045), true);
          } else {
            back = button(app, "daily:back", "BACK", x + 28, y + panelH - 58, 128, 40, true);
          }
          if (!drawImageButton(ctx, getCachedImage(MINIGAME_BACK_BUTTON), back, app.pointer?.hoverId === back.id)) drawButton(ctx, back, app.pointer?.hoverId === back.id);
        }

        if (state.toast && state.toast.until > performance.now()) {
          ctx.fillStyle = "rgba(0,0,0,0.78)";
          round(ctx, w / 2 - 300, y + panelH - 108, 600, 40, 18); ctx.fill();
          ctx.strokeStyle = "rgba(57,255,20,0.4)";
          round(ctx, w / 2 - 300, y + panelH - 108, 600, 40, 18); ctx.stroke();
          ctx.fillStyle = "#39FF14";
          ctx.font = "900 15px Arial";
          ctx.fillText(state.toast.text, w / 2, y + panelH - 82);
        }
        ctx.restore();
      }

    /** @function drawFx - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawFx = function drawFx(ctx, w, h) {
        ctx.save();
        for (const f of state.fx) {
          const a = Math.max(0, 1 - f.age / f.life);
          ctx.globalAlpha = a;
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(f.nx * w, f.ny * h, f.size * (0.75 + a), 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

    /** @function renderQuests - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.renderQuests = function renderQuests(app, ctx, x, y, panelW, panelH, t) {
        const { data } = profileDay();
        const quests = dailyQuests();
        ctx.textAlign = "left";
        ctx.fillStyle = "#bdfcff";
        ctx.font = "700 15px Arial";
        ctx.fillText("Tagesfortschritt wird aus Arcade-/Daily-Runs, Pest Trapper, Bud Sorter und Terp Match addiert.", x + 46, y + 92);

        let ty = y + 128;
        for (const q of quests) {
          const progress = questProgress(q, data);
          const done = progress >= q.target;
          const claimed = !!data.quests[q.id]?.claimed;
          const glow = done ? 0.14 + Math.sin(t * 5) * 0.05 : 0.04;
          ctx.fillStyle = done ? `rgba(57,255,20,${glow})` : "rgba(255,255,255,0.055)";
          round(ctx, x + 38, ty, panelW - 76, 78, 16); ctx.fill();
          ctx.strokeStyle = done ? "rgba(57,255,20,0.55)" : "rgba(255,255,255,0.10)";
          round(ctx, x + 38, ty, panelW - 76, 78, 16); ctx.stroke();
          ctx.fillStyle = done ? "#39FF14" : "#ffffff";
          ctx.font = "900 17px Arial";
          ctx.fillText(`${done ? "✓ " : ""}${q.title}  ${Math.floor(progress)}/${q.target}`, x + 58, ty + 26);
          ctx.fillStyle = "#cbe7df";
          ctx.font = "600 13px Arial";
          ctx.fillText(q.text, x + 58, ty + 48);
          const barW = panelW - 330;
          drawProgressBar(ctx, x + 58, ty + 58, barW, 8, Math.min(1, progress / q.target), done ? "#39FF14" : "#00E5FF");
          const b = button(app, `daily:quest:${q.id}`, claimed ? "CLAIMED" : done ? "CLAIM" : "LOCKED", x + panelW - 190, ty + 20, 122, 38, done && !claimed);
          drawButton(ctx, b, app.pointer?.hoverId === b.id);
          ty += 92;
        }

        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(255,239,122,0.92)";
        ctx.font = "800 13px Arial";
        ctx.fillText("Full-Clear-Bonus wird automatisch beim letzten Quest-Claim ausgezahlt.", x + panelW / 2, y + panelH - 84);
      }

    /** @function drawArena - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawArena = function drawArena(ctx, arena, t, color) {
        ctx.fillStyle = "rgba(7,18,14,0.93)";
        round(ctx, arena.x, arena.y, arena.w, arena.h, 18); ctx.fill();
        ctx.strokeStyle = color.replace(")", ",0.45)").startsWith("rgba") ? color : color;
        ctx.globalAlpha = 0.52;
        round(ctx, arena.x, arena.y, arena.w, arena.h, 18); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,0.035)";
        for (let i = 0; i < 12; i += 1) {
          const px = arena.x + ((i * 91 + t * 20) % arena.w);
          ctx.fillRect(px, arena.y + 12, 1.5, arena.h - 24);
        }
      }

    /** @function drawProgressBar - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawProgressBar = function drawProgressBar(ctx, x, y, w, h, pct, color) {
        ctx.fillStyle = "rgba(0,0,0,0.48)";
        round(ctx, x, y, w, h, h / 2); ctx.fill();
        ctx.fillStyle = color;
        round(ctx, x, y, w * Math.max(0, Math.min(1, pct)), h, h / 2); ctx.fill();
      }

    /** @function tierButtonLabel - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.tierButtonLabel = function tierButtonLabel(claimedTier, availableTier) {
        if (!availableTier) return "LOCKED";
        if (tierRank(claimedTier) >= tierRank(availableTier)) return `${claimedTier.toUpperCase()} OK`;
        return `CLAIM ${availableTier.toUpperCase()}`;
      }

  }
})(window);
