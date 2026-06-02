/**
 * daily-sorter.js
 * -----------------------------------------------------------------------------
 * Daily-Bud-Sorter-Feature: Sortierlogik, Tiering, Claim und Rendering.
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
    /** @function resetSorter - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.resetSorter = function resetSorter(startNow = true) {
        Object.assign(state.sorter, {
          active: startNow,
          timeLeft: SORTER_DURATION,
          score: 0,
          correct: 0,
          wrong: 0,
          streak: 0,
          item: null,
          itemTime: 0,
          finished: false,
          message: startNow ? "Sortiere jedes Item in die richtige Box." : ""
        });
        if (startNow) nextSorterItem();
      }

    /** @function nextSorterItem - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.nextSorterItem = function nextSorterItem() {
        const template = SORTER_ITEMS[Math.floor(Math.random() * SORTER_ITEMS.length)];
        state.sorter.item = { ...template, drift: Math.random() * TAU, scale: 0.94 + Math.random() * 0.18 };
        state.sorter.itemTime = Math.max(2.2, 4.5 - state.sorter.correct * 0.035);
      }

    /** @function finishSorter - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.finishSorter = function finishSorter() {
        state.sorter.active = false;
        state.sorter.finished = true;
        const { store, pid, day, data } = profileDay();
        data.sorter.best = Math.max(Number(data.sorter.best || 0), state.sorter.score);
        data.sorter.bestCorrect = Math.max(Number(data.sorter.bestCorrect || 0), state.sorter.correct);
        data.metrics.budSorter += state.sorter.correct;
        store[pid][day] = data;
        writeStore(store);
        state.sorter.message = `Run beendet: ${state.sorter.score} Punkte, ${state.sorter.correct} korrekt.`;
      }

    /** @function sorterTier - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.sorterTier = function sorterTier(score) {
        return tierForModeScore("budsorter", { score });
      }

    /** @function claimSorterReward - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.claimSorterReward = function claimSorterReward() {
        const { store, pid, day, data } = profileDay();
        const tier = sorterTier(Math.max(Number(data.sorter.best || 0), state.sorter.score));
        if (!tier || tierRank(data.sorter.claimedTier) >= tierRank(tier)) return;
        const reward = tierReward("budsorter", tier, data.sorter.claimedTier);
        if (!reward) return;
        data.sorter.claimedTier = tier;
        store[pid][day] = data;
        writeStore(store);
        addPlayerReward(reward);
        state.sorter.message = `${reward.label} claimed: ${rewardText(reward)}`;
        toast(state.sorter.message, 2200);
        burstFx(0.5, 0.55, 28, "#00E5FF");
      }

    /** @function sorterChoice - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.sorterChoice = function sorterChoice(kind) {
        if (!state.sorter.active || !state.sorter.item) return;
        const correct = state.sorter.item.kind === kind;
        if (correct) {
          state.sorter.correct += 1;
          state.sorter.streak += 1;
          state.sorter.score += 40 + Math.min(120, state.sorter.streak * 8) + Math.round(state.sorter.itemTime * 8);
          state.sorter.message = `Korrekt: ${state.sorter.item.label}. Streak x${state.sorter.streak}`;
          burstFx(0.5, 0.48, 10 + Math.min(20, state.sorter.streak), state.sorter.item.color);
        } else {
          state.sorter.wrong += 1;
          state.sorter.streak = 0;
          state.sorter.score = Math.max(0, state.sorter.score - 65);
          state.sorter.message = `Falsch: ${state.sorter.item.label} gehört zu ${state.sorter.item.kind.toUpperCase()}.`;
          burstFx(0.5, 0.48, 12, "#ff5b5b");
        }
        if (state.sorter.wrong >= 6) finishSorter(); else nextSorterItem();
      }

    /** @function renderSorter - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.renderSorter = function renderSorter(app, ctx, x, y, panelW, panelH, t) {
        const { data } = profileDay();
        const layoutW = Number(app?.renderer?.layoutWidth || ctx.canvas.width || panelW);
        const layoutH = Number(app?.renderer?.layoutHeight || ctx.canvas.height || panelH);
        const portrait = layoutH > layoutW;
        const sorterHud = dailyHudRect(app, "daily:sorter:hud:summary", "Sorter HUD", x + 46, y + 68, panelW - 92, 34);
        ctx.textAlign = "left";
        ctx.fillStyle = "#d7fff4";
        const sorterHudText = `Zeit: ${Math.ceil(state.sorter.timeLeft)}s   Score: ${state.sorter.score}   Korrekt: ${state.sorter.correct}   Wrong: ${state.sorter.wrong}/6   Streak: x${state.sorter.streak}   Best: ${data.sorter.best || 0}`;
        const sorterHudFont = dailyTextFont(ctx, sorterHudText, Math.max(40, sorterHud.w - 4), Math.max(9, Math.min(16, sorterHud.h * 0.46)), 8, "800");
        ctx.font = sorterHudFont;
        ctx.save();
        round(ctx, sorterHud.x, sorterHud.y, sorterHud.w, sorterHud.h, 10);
        ctx.clip();
        ctx.fillText(dailyFitText(ctx, sorterHudText, Math.max(40, sorterHud.w - 4), sorterHudFont), sorterHud.x, sorterHud.y + sorterHud.h * 0.72);
        ctx.restore();

        const arena = { x: x + 46, y: y + 118, w: panelW - 92, h: panelH - 254 };
        drawArena(ctx, arena, t, "#00E5FF");
        ctx.textAlign = "center";
        if (state.sorter.item) {
          const item = state.sorter.item;
          const cx = arena.x + arena.w / 2 + Math.sin(t * 2.2 + item.drift) * 38;
          const cy = arena.y + arena.h * 0.45 + Math.cos(t * 1.7 + item.drift) * 12;
          ctx.shadowColor = item.color;
          ctx.shadowBlur = 24;
          ctx.fillStyle = item.color;
          ctx.beginPath(); ctx.arc(cx, cy, 48 * item.scale, 0, TAU); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#061012";
          ctx.font = "900 34px Arial";
          ctx.fillText(item.icon, cx, cy + 12);
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 17px Arial";
          ctx.fillText(item.label, cx, cy + 78);
          drawProgressBar(ctx, cx - 110, cy + 94, 220, 9, Math.max(0, state.sorter.itemTime / 4.5), item.color);
        } else {
          ctx.fillStyle = "#bdfcff";
          ctx.font = "800 18px Arial";
          ctx.fillText("Start drücken und Items in die richtige Box sortieren.", arena.x + arena.w / 2, arena.y + arena.h / 2);
        }

        const binW = Math.min(164, (arena.w - 36) / 4);
        const by = y + panelH - 154;
        for (let i = 0; i < SORTER_BINS.length; i += 1) {
          const bx = arena.x + i * (binW + 12);
          const b = button(app, `daily:sorter:bin:${SORTER_BINS[i].id}`, SORTER_BINS[i].label, bx, by, binW, 48, state.sorter.active);
          drawButton(ctx, b, app.pointer?.hoverId === b.id);
          ctx.fillStyle = "#9fdacb";
          const hintFont = dailyTextFont(ctx, SORTER_BINS[i].hint, Math.max(12, binW - 8), 11, 7, "700");
          ctx.font = hintFont;
          ctx.fillText(dailyFitText(ctx, SORTER_BINS[i].hint, Math.max(12, binW - 8), hintFont), bx + binW / 2, by + 64);
        }

        ctx.fillStyle = "#39FF14";
        const sorterMessage = state.sorter.message || "Buds, Seeds, Terps und Waste korrekt trennen.";
        const sorterMsgFont = dailyTextFont(ctx, sorterMessage, Math.max(40, panelW - 36), 15, 8, "800");
        ctx.font = sorterMsgFont;
        ctx.fillText(dailyFitText(ctx, sorterMessage, Math.max(40, panelW - 36), sorterMsgFont), x + panelW / 2, y + panelH - 76);
        const bestScore = Math.max(data.sorter.best || 0, state.sorter.score);
        // 1.9.7: Sorter action buttons are responsive; fixed offsets could leave/overlap the panel on mobile.
        const actionGap = Math.max(8, Math.min(22, panelW * 0.045));
        const actionW = Math.max(82, Math.min(150, (panelW - 92 - actionGap) / 2));
        const actionH = Math.max(32, Math.min(40, panelH * 0.08));
        const actionY = y + panelH - actionH - 12;
        const start = button(app, "daily:sorter:start", BUD_SORTER_ENABLED ? (state.sorter.active ? "RUNNING" : "START") : "COMING SOON", x + panelW / 2 - actionGap * 0.5 - actionW, actionY, actionW, actionH, BUD_SORTER_ENABLED && !state.sorter.active);
        const claim = button(app, "daily:sorter:claim", tierButtonLabel(data.sorter.claimedTier, sorterTier(bestScore)), x + panelW / 2 + actionGap * 0.5, actionY, actionW, actionH, BUD_SORTER_ENABLED && !!sorterTier(bestScore) && tierRank(data.sorter.claimedTier) < tierRank(sorterTier(bestScore)));
        drawSkinnedButton(ctx, getCachedImage(MINIGAME_START_BUTTON), null, start, start.label, start.enabled, app.pointer?.hoverId === start.id);
        if (!claim.enabled) drawSkinnedButton(ctx, getCachedImage(MINIGAME_LOCKED_BUTTON), null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
        else drawSkinnedButton(ctx, getCachedImage(MINIGAME_START_BUTTON), null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
      }

  }
})(window);
