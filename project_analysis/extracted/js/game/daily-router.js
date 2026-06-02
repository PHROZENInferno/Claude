/**
 * daily-router.js
 * -----------------------------------------------------------------------------
 * Daily-Router: Update-Tick, Hit-Testing und Klickrouting in die Feature-Module.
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
    /** @function update - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.update = function update(app, dt) {
        const safeDt = Math.min(0.1, Math.max(0, Number(dt || 0)));
        updateFx(safeDt);

        if (state.spin.spinning) {
          state.spin.elapsed += safeDt;
          const t = Math.min(1, state.spin.elapsed / state.spin.duration);
          const eased = 1 - Math.pow(1 - t, 4);
          const wobble = Math.sin(t * Math.PI * 18) * (1 - t) * 0.035;
          state.spin.angle = state.spin.startAngle + (state.spin.targetAngle - state.spin.startAngle) * eased + wobble;
          // 1.4.3: fixed clicker at the top emits a light ratchet tick when wheel segments pass it.
          try {
            const rewards = Array.isArray(REWARDS.spin) ? REWARDS.spin : [];
            if (rewards.length > 0) {
              const seg = TAU / rewards.length;
              const mod = ((state.spin.angle % TAU) + TAU) % TAU;
              const tickIndex = Math.floor(mod / seg);
              state.spin.clickTickCooldown = Math.max(0, Number(state.spin.clickTickCooldown || 0) - safeDt);
              if (tickIndex !== state.spin.pointerTickIndex && state.spin.clickTickCooldown <= 0) {
                state.spin.pointerTickIndex = tickIndex;
                state.spin.clickTickCooldown = Math.max(0.025, 0.095 * (1 - t) + 0.022);
                const vol = 0.18 + Math.max(0, 1 - t) * 0.22;
                window.BCBSDCAudio?.playSFX?.("click1", { volume: vol });
              }
            }
          } catch (_) {}
          if (t >= 1) {
            state.spin.angle = state.spin.targetAngle;
            state.spin.spinning = false;
            state.spin.message = `Gewonnen: ${rewardText(chooseSpinReward())}. Jetzt claimen.`;
            burstFx(0.5, 0.48, 32, "#ffef7a");
          }
        }

        if (state.mode === "pesttrapper" && state.pest.active) {
          state.pest.timeLeft -= safeDt;
          state.pest.spawn -= safeDt;
          if (state.pest.spawn <= 0) {
            spawnPestTarget(app);
            state.pest.spawn = Math.max(0.22, 0.82 - state.pest.hits * 0.012);
          }
          for (const t of state.pest.targets) t.age += safeDt;
          const expired = state.pest.targets.filter((t) => t.age >= t.ttl);
          for (const t of expired) {
            if (t.kind === "pest") {
              state.pest.misses += 1;
              state.pest.combo = 0;
            }
          }
          state.pest.targets = state.pest.targets.filter((t) => t.age < t.ttl);
          if (state.pest.misses >= state.pest.lives || state.pest.timeLeft <= 0) finishPest();
        }

        if (state.mode === "budsorter" && state.sorter.active) {
          state.sorter.timeLeft -= safeDt;
          state.sorter.itemTime -= safeDt;
          if (state.sorter.itemTime <= 0) {
            state.sorter.wrong += 1;
            state.sorter.streak = 0;
            state.sorter.score = Math.max(0, state.sorter.score - 45);
            state.sorter.message = "Zu langsam – Item verfallen.";
            if (state.sorter.wrong >= 6) finishSorter(); else nextSorterItem();
          }
          if (state.sorter.timeLeft <= 0) finishSorter();
        }

        if (state.mode === "terpmatch" && state.terp.active) {
          state.terp.timeLeft -= safeDt;
          if (state.terp.revealTimer > 0) {
            state.terp.revealTimer -= safeDt;
            if (state.terp.revealTimer <= 0) {
              for (const idx of state.terp.selected) {
                if (state.terp.cards[idx] && !state.terp.cards[idx].matched) state.terp.cards[idx].open = false;
              }
              state.terp.selected = [];
            }
          }
          if (state.terp.timeLeft <= 0) finishTerp();
        }
      }

    /** @function hit - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.hit = function hit(app, x, y) {
        for (const b of app.ui?.dailyButtons || []) {
          if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.enabled === false ? "" : b.id;
        }
        if (state.mode === "pesttrapper" && state.pest.active) {
          for (let i = state.pest.targets.length - 1; i >= 0; i -= 1) {
            const target = state.pest.targets[i];
            const dx = x - target.x, dy = y - target.y;
            if (dx * dx + dy * dy <= target.r * target.r) return `daily:pest:target:${i}`;
          }
        }
        if (state.mode === "terpmatch" && state.terp.active) {
          const rects = state.terp.cardRects || [];
          for (let i = 0; i < rects.length; i += 1) {
            const r = rects[i];
            if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return `daily:terp:card:${i}`;
          }
        }
        return "";
      }

    /** @function handleClick - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.handleClick = function handleClick(app, id) {
        if (!id) return false;
        if (id === "daily:back") {
          app.scene = window.Scenes?.SUBMENU || "submenu";
          app.menu = app.menu || {};
          app.menu.selectedMain = "daily";
          app.menu.activeSubmenu = "daily";
          return true;
        }
        if (id === "daily:spin:start") {
          const { data } = profileDay();
          if (data.spin.reward) claimSpin(); else startSpin();
          return true;
        }
        if (id.startsWith("daily:quest:")) {
          claimQuest(id.replace("daily:quest:", ""));
          return true;
        }
        if (id === "daily:pest:start") { resetPest(true); return true; }
        if (id === "daily:pest:claim") { claimPestReward(); return true; }
        if (id.startsWith("daily:pest:target:")) {
          const idx = Number(id.split(":").pop());
          const target = state.pest.targets[idx];
          if (!target) return true;
          state.pest.targets.splice(idx, 1);
          if (target.kind === "pest") {
            state.pest.hits += 1;
            state.pest.combo += 1;
            state.pest.score += 25 + Math.max(0, Math.round((1 - target.age / target.ttl) * 20)) + Math.min(80, state.pest.combo * 4);
            state.pest.message = `Pest gefangen! Combo x${state.pest.combo}`;
            burstFx(target.x / (app?.renderer?.canvas?.width || window.innerWidth), target.y / (app?.renderer?.canvas?.height || window.innerHeight), 12, "#ff5b5b");
          } else {
            state.pest.score = Math.max(0, state.pest.score - 50);
            state.pest.misses += 1;
            state.pest.combo = 0;
            state.pest.message = target.kind === "bud" ? "Bud getroffen – Minus." : "Nützling getroffen – Minus.";
            burstFx(target.x / (app?.renderer?.canvas?.width || window.innerWidth), target.y / (app?.renderer?.canvas?.height || window.innerHeight), 10, "#00E5FF");
          }
          return true;
        }
        if (id === "daily:sorter:start") {
          if (!BUD_SORTER_ENABLED) {
            toast("Bud Sorter ist noch in Entwicklung.", 1800);
            return true;
          }
          resetSorter(true); return true;
        }
        if (id === "daily:sorter:claim") { claimSorterReward(); return true; }
        if (id.startsWith("daily:sorter:bin:")) { sorterChoice(id.replace("daily:sorter:bin:", "")); return true; }
        if (id === "daily:terp:start") { resetTerp(true); return true; }
        if (id === "daily:terp:guide") { preloadTerpGuideAssets?.(); state.terp.showGuideUntil = Number.POSITIVE_INFINITY; return true; }
        if (id === "daily:terp:guide:close") { state.terp.showGuideUntil = 0; return true; }
        if (id === "daily:terp:claim") { claimTerpReward(); return true; }
        if (id.startsWith("daily:terp:card:")) { pickTerpCard(Number(id.split(":").pop())); return true; }
        return false;
      }

  }
})(window);
