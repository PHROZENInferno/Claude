/**
 * daily-spin.js
 * -----------------------------------------------------------------------------
 * Daily-Spin-Feature: Start, Claim und Wheel-Rendering.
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
    /** @function startSpin - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.startSpin = function startSpin() {
        const { store, pid, day, data } = profileDay();
        if (data.spin.claimed) {
          state.spin.message = `Heute bereits abgeholt: ${rewardText(data.spin.reward)}`;
          return;
        }
        const reward = chooseSpinReward();
        const idx = Math.max(0, REWARDS.spin.findIndex((r) => r.label === reward.label));
        const seg = TAU / REWARDS.spin.length;
        // 1.4.3: the fixed indicator sits at the top and points down into the wheel.
        // Keep prize math aligned with that pointer.
        const pointerAngle = Math.PI * 1.5;
        const finalAngle = pointerAngle - (idx + 0.5) * seg;
        const currentMod = ((state.spin.angle % TAU) + TAU) % TAU;
        const finalMod = ((finalAngle % TAU) + TAU) % TAU;
        const delta = ((finalMod - currentMod) + TAU) % TAU;
        const extraTurns = 9 + (hash(`${pid}|${day}|spinturns`) % 4);

        Object.assign(state.spin, {
          spinning: true,
          selected: idx,
          elapsed: 0,
          duration: SPIN_DURATION,
          startAngle: state.spin.angle,
          targetAngle: state.spin.angle + extraTurns * TAU + delta,
          pointerTickIndex: Math.floor((((state.spin.angle % TAU) + TAU) % TAU) / seg),
          clickTickCooldown: 0,
          message: "Spin läuft... ca. 10 Sekunden bis Lock-In."
        });
        data.spin.reward = reward;
        store[pid][day] = data;
        writeStore(store);
        burstFx(0.5, 0.48, 18, "#39FF14");
      }

    /** @function claimSpin - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.claimSpin = function claimSpin() {
        const { store, pid, day, data } = profileDay();
        if (state.spin.spinning) return;
        if (data.spin.claimed) {
          state.spin.message = `Heute bereits abgeholt: ${rewardText(data.spin.reward)}`;
          return;
        }
        const reward = data.spin.reward || chooseSpinReward();
        data.spin.reward = reward;
        data.spin.claimed = true;
        store[pid][day] = data;
        writeStore(store);
        addPlayerReward(reward, { mode: "spin", rewardId: reward.id || reward.rewardId });
        state.spin.message = `Claim erfolgreich: ${rewardText(reward)}`;
        toast(`Spin Reward: ${rewardText(reward)}`, 2200);
        burstFx(0.5, 0.48, 38, "#ffef7a");
      }

    /** @function renderSpin - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.renderSpin = function renderSpin(app, ctx, x, y, panelW, panelH, t) {
        const { data } = profileDay();
        const bgSrc = panelW >= panelH ? SPIN_BG_LANDSCAPE : SPIN_BG_PORTRAIT;
        const bgImg = getCachedImage(bgSrc);
        if (!drawSpriteSafe(ctx, bgImg, x, y, panelW, panelH)) {
          const bg = ctx.createLinearGradient(x, y, x, y + panelH);
          bg.addColorStop(0, "rgba(8,24,28,0.95)");
          bg.addColorStop(1, "rgba(3,12,16,0.95)");
          ctx.fillStyle = bg;
          round(ctx, x, y, panelW, panelH, 24);
          ctx.fill();
        }
        const cx = x + panelW * 0.5;
        const cy = y + panelH * 0.48;
        const spinTitle = getCachedImage(DAILY_SPIN_TITLE);
        drawSpriteSafe(ctx, spinTitle, cx - panelW * 0.18, y + panelH * 0.04, panelW * 0.36, panelH * 0.11);
        const radius = Math.min(185, panelH * 0.27, panelW * 0.24);
        const seg = TAU / REWARDS.spin.length;

        ctx.save();
        ctx.strokeStyle = "rgba(57,255,20,0.16)";
        for (let r = radius + 18; r < radius + 70; r += 18) {
          ctx.beginPath(); ctx.arc(cx, cy, r + Math.sin(t * 2 + r) * 2, 0, TAU); ctx.stroke();
        }
        ctx.translate(cx, cy);
        ctx.rotate(state.spin.angle);
        for (let i = 0; i < REWARDS.spin.length; i += 1) {
          const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, radius);
          grad.addColorStop(0, "rgba(255,255,255,0.15)");
          grad.addColorStop(1, i % 2 ? "rgba(0,229,255,0.32)" : "rgba(57,255,20,0.30)");
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, i * seg, (i + 1) * seg);
          ctx.closePath();
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.stroke();
        }
        const wheelSkin = getCachedImage(SPIN_WHEEL_SKIN);
        if (wheelSkin && wheelSkin.complete && wheelSkin.naturalWidth > 0 && wheelSkin.naturalHeight > 0) {
          const size = radius * 2.12;
          ctx.drawImage(wheelSkin, -size / 2, -size / 2, size, size);
        }
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.fill();
        ctx.strokeStyle = "#ffef7a"; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "#ffef7a";
        ctx.font = "900 18px Sport, Urban, Arial";
        ctx.textAlign = "center";
        ctx.fillText("BCB", 0, 7);
        ctx.restore();

        // 1.4.3: clicker/indicator instead of an inverted prize triangle.
        // It is fixed, points down into the wheel and visually acts like a ratchet pointer.
        ctx.save();
        const pointerY = cy - radius - 18;
        ctx.shadowColor = "rgba(255,239,122,0.82)";
        ctx.shadowBlur = 12;
        const clickerGrad = ctx.createLinearGradient(cx, pointerY - 18, cx, pointerY + 36);
        clickerGrad.addColorStop(0, "#fff7b6");
        clickerGrad.addColorStop(0.54, "#ffef7a");
        clickerGrad.addColorStop(1, "#ff8f2a");
        ctx.fillStyle = clickerGrad;
        ctx.beginPath();
        ctx.moveTo(cx, pointerY + 32);
        ctx.lineTo(cx - 15, pointerY - 10);
        ctx.quadraticCurveTo(cx, pointerY - 20, cx + 15, pointerY - 10);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "rgba(0,0,0,0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.72)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, pointerY + 24);
        ctx.lineTo(cx, pointerY - 6);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#d7fff4";
        ctx.font = "700 16px Arial";
        ctx.textAlign = "center";
        ctx.fillText(data.spin.claimed ? "Heute bereits claimed." : "Ein kostenloser Spin pro Tag und Player.", cx, cy + radius + 36);
        if (state.spin.spinning) {
          const pct = Math.min(1, state.spin.elapsed / state.spin.duration);
          drawProgressBar(ctx, cx - 180, cy + radius + 24, 360, 10, pct, "#ffef7a");
        }
        ctx.fillStyle = "#39FF14";
        ctx.font = "800 15px Arial";
        ctx.fillText(state.spin.message || (data.spin.reward ? `Bereit zum Claim: ${rewardText(data.spin.reward)}` : "Drücke SPIN."), cx, cy + radius + 54);
        ctx.fillStyle = "rgba(215,255,244,0.85)";
        ctx.font = "700 11px Arial";
        ctx.fillText("Rewards im Wheel verteilt – per Spin anzeigen/claimen.", cx, cy + radius + 74);

        const spin = button(app, "daily:spin:start", data.spin.reward ? "CLAIM" : "SPIN", cx - 90, y + panelH - 126, 180, 46, !data.spin.claimed && !state.spin.spinning);
        drawButton(ctx, spin, app.pointer?.hoverId === spin.id);
      }

  }
})(window);
