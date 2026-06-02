/**
 * daily-pesttrapper.js
 * -----------------------------------------------------------------------------
 * Daily-Pest-Trapper-Feature: Target-Spawn, Abschluss, Reward und Rendering.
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
    /** @function resetPest - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.resetPest = function resetPest(startNow = true) {
        Object.assign(state.pest, {
          active: startNow,
          timeLeft: PEST_DURATION,
          score: 0,
          hits: 0,
          misses: 0,
          lives: 3,
          targets: [],
          spawn: 0,
          finished: false,
          rewardClaimed: false,
          combo: 0,
          message: startNow ? "Fange Pests, verschone Buds und Nützlinge." : "",
          arena: null
        });
      }

    /** @function spawnPestTarget - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.spawnPestTarget = function spawnPestTarget(app) {
        const arena = state.pest.arena;
        if (!arena) return;
        const r = 24 + Math.random() * 16;
        const candidates = PEST_ITEM_SPRITES.filter((it) => it.role === "pest");
        const safeCandidates = PEST_ITEM_SPRITES.filter((it) => it.role !== "pest");
        const pickPool = Math.random() < 0.74 ? candidates : safeCandidates;
        const sprite = pickPool[Math.floor(Math.random() * pickPool.length)] || PEST_ITEM_SPRITES[0];
        const kind = sprite.role;
        state.pest.targets.push({
          id: `${Date.now()}_${Math.random()}`,
          kind,
          x: arena.x + 30 + Math.random() * Math.max(80, arena.w - 60),
          y: arena.y + 30 + Math.random() * Math.max(80, arena.h - 60),
          r,
          age: 0,
          ttl: kind === "pest" ? 1.55 : 1.25,
          pulse: Math.random() * TAU,
          sprite
        });
      }

    /** @function finishPest - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.finishPest = function finishPest() {
        state.pest.active = false;
        state.pest.finished = true;
        const { store, pid, day, data } = profileDay();
        data.pest.best = Math.max(Number(data.pest.best || 0), state.pest.score);
        data.metrics.pestTrap += state.pest.hits;
        store[pid][day] = data;
        writeStore(store);
        state.pest.message = `Run beendet: ${state.pest.score} Punkte, ${state.pest.hits} Treffer.`;
      }

    /** @function pestTier - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.pestTier = function pestTier(score) {
        return tierForModeScore("pesttrapper", { score });
      }

    /** @function claimPestReward - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.claimPestReward = function claimPestReward() {
        const { store, pid, day, data } = profileDay();
        const tier = pestTier(Math.max(Number(data.pest.best || 0), state.pest.score));
        if (!tier || data.pest.claimedTier === "gold" || tierRank(data.pest.claimedTier) >= tierRank(tier)) return;
        const reward = tierReward("pesttrapper", tier, data.pest.claimedTier);
        if (!reward) return;
        data.pest.claimedTier = tier;
        store[pid][day] = data;
        writeStore(store);
        addPlayerReward(reward);
        state.pest.rewardClaimed = true;
        state.pest.message = `${reward.label} claimed: ${rewardText(reward)}`;
        toast(state.pest.message, 2200);
        burstFx(0.5, 0.5, 28, tier === "gold" ? "#ffef7a" : "#39FF14");
      }

    /** @function renderPest - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.renderPest = function renderPest(app, ctx, x, y, panelW, panelH, t) {
        const { data } = profileDay();
        const layoutW = Number(app?.renderer?.layoutWidth || ctx.canvas.width || panelW);
        const layoutH = Number(app?.renderer?.layoutHeight || ctx.canvas.height || panelH);
        const portrait = layoutH > layoutW;
        const bgImg = getCachedImage(portrait ? PEST_BG_PORTRAIT : PEST_BG_LANDSCAPE);
        drawSpriteSafe(ctx, bgImg, x, y, panelW, panelH);

        const arena = portrait
          ? { x: x + panelW * (108 / 1152), y: y + panelH * (477 / 2048), w: panelW * (936 / 1152), h: panelH * (984 / 2048) }
          : { x: x + panelW * (302 / 2048), y: y + panelH * (348 / 1152), w: panelW * (1447 / 2048), h: panelH * (564 / 1152) };
        state.pest.arena = arena;

        const hudDefs = portrait
          ? [
            { key: "Zeit", val: `${Math.ceil(state.pest.timeLeft)}s`, x: 93, y: 323, w: 184, h: 116 },
            { key: "Score", val: `${state.pest.score}`, x: 280, y: 323, w: 166, h: 116 },
            { key: "Hits", val: `${state.pest.hits}`, x: 453, y: 323, w: 169, h: 116 },
            { key: "Combo", val: `x${state.pest.combo}`, x: 629, y: 323, w: 166, h: 116 },
            { key: "Misses", val: `${state.pest.misses}/${state.pest.lives}`, x: 804, y: 323, w: 168, h: 116 },
            { key: "Best", val: `${data.pest.best || 0}`, x: 974, y: 323, w: 166, h: 116 }
          ]
          : [
            { key: "Zeit", val: `${Math.ceil(state.pest.timeLeft)}s`, x: 319, y: 245, w: 220, h: 76 },
            { key: "Score", val: `${state.pest.score}`, x: 539, y: 245, w: 227, h: 76 },
            { key: "Hits", val: `${state.pest.hits}`, x: 772, y: 245, w: 229, h: 76 },
            { key: "Combo", val: `x${state.pest.combo}`, x: 1009, y: 245, w: 229, h: 76 },
            { key: "Misses", val: `${state.pest.misses}/${state.pest.lives}`, x: 1245, y: 245, w: 248, h: 76 },
            { key: "Best", val: `${data.pest.best || 0}`, x: 1505, y: 245, w: 226, h: 76 }
          ];
        for (const h of hudDefs) {
          const refW = portrait ? 1152 : 2048;
          const refH = portrait ? 2048 : 1152;
          const r = dailyHudRect(app, `daily:pest:hud:${h.key}`, `Pest ${h.key}`, x + panelW * (h.x / refW), y + panelH * (h.y / refH), panelW * (h.w / refW), panelH * (h.h / refH));
          // 1.9.7: Daily Pest HUD text scales to each skin field and is clipped per box.
          ctx.save();
          round(ctx, r.x + 1, r.y + 1, Math.max(2, r.w - 2), Math.max(2, r.h - 2), Math.max(4, r.h * 0.08));
          ctx.clip();
          ctx.textAlign = "center";
          ctx.fillStyle = "#9fe7db";
          const keyFont = dailyTextFont(ctx, h.key, Math.max(10, r.w * 0.88), Math.max(8, r.h * (portrait ? 0.20 : 0.30)), 7, "700");
          ctx.font = keyFont;
          ctx.fillText(dailyFitText(ctx, h.key, Math.max(10, r.w * 0.88), keyFont), r.x + r.w * 0.5, r.y + r.h * (portrait ? 0.293 : 0.342));
          ctx.fillStyle = "#ffffff";
          const valFont = dailyTextFont(ctx, h.val, Math.max(10, r.w * 0.88), Math.max(9, r.h * (portrait ? 0.34 : 0.42)), 8, "900");
          ctx.font = valFont;
          ctx.fillText(dailyFitText(ctx, h.val, Math.max(10, r.w * 0.88), valFont), r.x + r.w * 0.5, r.y + r.h * (portrait ? 0.707 : 0.763));
          ctx.restore();
        }

        for (const target of state.pest.targets) {
          const life = 1 - target.age / target.ttl;
          const pulse = 1 + Math.sin(t * 10 + target.pulse) * 0.08;
          const size = target.r * 2 * pulse;
          ctx.globalAlpha = Math.max(0.25, life);
          const img = getCachedImage(target?.sprite?.src);
          if (!drawSpriteSafe(ctx, img, target.x - size / 2, target.y - size / 2, size, size)) {
            ctx.fillStyle = target.kind === "pest" ? "#ff5b5b" : target.kind === "bud" ? "#39FF14" : "#00E5FF";
            ctx.beginPath(); ctx.arc(target.x, target.y, target.r * pulse, 0, TAU); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = "#39FF14";
        const pestMessage = state.pest.message || "Pests anklicken. Buds und Nützlinge kosten Punkte.";
        const pestMsgFont = dailyTextFont(ctx, pestMessage, Math.max(40, panelW * 0.82), Math.max(9, panelH * 0.024), 8, "800");
        ctx.font = pestMsgFont;
        ctx.textAlign = "center";
        const hintY = portrait ? y + panelH * (1454 / 2048) + 22 : y + panelH * (877 / 1152) + 22;
        ctx.fillText(dailyFitText(ctx, pestMessage, Math.max(40, panelW * 0.82), pestMsgFont), x + panelW / 2, hintY);

        const bestScore = Math.max(data.pest.best || 0, state.pest.score);
        const start = portrait
          ? button(app, "daily:pest:start", state.pest.active ? "RUNNING" : "START", x + panelW * (229 / 1152), y + panelH * (1670 / 2048), panelW * (707 / 1152), panelH * (145 / 2048), !state.pest.active)
          : button(app, "daily:pest:start", state.pest.active ? "RUNNING" : "START", x + panelW * (1220 / 2719), y + panelH * (840 / 1045), panelW * (270 / 2719), panelH * (50 / 1045), !state.pest.active);
        const claim = portrait
          ? button(app, "daily:pest:claim", tierButtonLabel(data.pest.claimedTier, pestTier(bestScore)), x + panelW * (246 / 1152), y + panelH * (1832 / 2048), panelW * (668 / 1152), panelH * (117 / 2048), !!pestTier(bestScore) && tierRank(data.pest.claimedTier) < tierRank(pestTier(bestScore)))
          : button(app, "daily:pest:claim", tierButtonLabel(data.pest.claimedTier, pestTier(bestScore)), x + panelW * (1630 / 2719), y + panelH * (850 / 1045), panelW * (220 / 2719), panelH * (40 / 1045), !!pestTier(bestScore) && tierRank(data.pest.claimedTier) < tierRank(pestTier(bestScore)));
        shrinkAndRaiseButton(start, 0.9, portrait ? 18 : 12);
        shrinkAndRaiseButton(claim, 0.9, portrait ? 18 : 12);
        drawSkinnedButton(ctx, getCachedImage(MINIGAME_START_BUTTON), null, start, start.label, start.enabled, app.pointer?.hoverId === start.id);
        if (!claim.enabled) drawSkinnedButton(ctx, getCachedImage(MINIGAME_LOCKED_BUTTON), null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
        else drawSkinnedButton(ctx, getCachedImage(MINIGAME_START_BUTTON), null, claim, claim.label, claim.enabled, app.pointer?.hoverId === claim.id);
      }

  }
})(window);
