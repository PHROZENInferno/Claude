/**
 * daily-core.js
 * -----------------------------------------------------------------------------
 * Daily-Core, Persistence, Reward-Sync, Quest-Normalisierung und Shared-FX. Dieses Modul hält den gemeinsamen State und die Closure-Brücke für die gesplitteten Daily-Features.
 *
 * Hinweis zur Architektur:
 * Die frühere Daily-Datei war eine IIFE mit gemeinsamem Closure-Scope.
 * Für den Refactor registriert jedes Fachmodul seine Funktionen auf
 * window.BCBSDCDailyCore. Die Funktionen werden in diesem Core-Scope erzeugt,
 * damit bestehende interne Aufrufe ohne API-Bruch funktionieren.
 */
(function attachDailyModule(window) {
  const DAILY_DATA = window.BCBSDCDailyData || {};
  const core = window.BCBSDCDailyCore = window.BCBSDCDailyCore || {};
  core.DAILY_DATA = DAILY_DATA;
  core.STORE_KEY = DAILY_DATA.STORE_KEY || "bcbsdc_daily_v3";
  core.LEGACY_STORE_KEY = DAILY_DATA.LEGACY_STORE_KEY || "bcbsdc_daily_v2";
  core.DAY_MS = DAILY_DATA.DAY_MS || 86400000;
  core.PEST_DURATION = DAILY_DATA.PEST_DURATION || 45;
  core.SORTER_DURATION = DAILY_DATA.SORTER_DURATION || 60;
  core.TERP_DURATION = DAILY_DATA.TERP_DURATION || 90;
  core.SPIN_DURATION = DAILY_DATA.SPIN_DURATION || 10.0;
  core.TAU = DAILY_DATA.TAU || Math.PI * 2;
  core.DAILY_UI_VERSION = DAILY_DATA.DAILY_UI_VERSION || "v0.11";
  core.DAILY_BALANCE_VERSION = DAILY_DATA.DAILY_BALANCE_VERSION || "daily-reward-curve-legacy";
  core.DAILY_REWARD_CURVES = DAILY_DATA.DAILY_REWARD_CURVES || {};
  core.BUD_SORTER_ENABLED = DAILY_DATA.BUD_SORTER_ENABLED === true;
  core.TERP_MATCH_PAIR_COUNT = DAILY_DATA.TERP_MATCH_PAIR_COUNT || 8;
  core.TERP_SKIN_LANDSCAPE = DAILY_DATA.TERP_SKIN_LANDSCAPE || "assets/img/minigame/minigame_terpmatch-horizontal.png";
  core.TERP_SKIN_PORTRAIT = DAILY_DATA.TERP_SKIN_PORTRAIT || "assets/img/minigame/minigame_terpmatch-vertical.png";
  core.TERP_SKIN_BG = DAILY_DATA.TERP_SKIN_BG || (DAILY_DATA.TERP_SKIN_LANDSCAPE || "assets/img/minigame/minigame_terpmatch-horizontal.png");
  core.TERP_CARD_BACK = DAILY_DATA.TERP_CARD_BACK || "assets/img/minigame/minigame_terpmatch-card.png";
  core.MINIGAME_BACK_BUTTON = DAILY_DATA.MINIGAME_BACK_BUTTON || "assets/img/minigame/minigame_button-back.png";
  core.MINIGAME_START_BUTTON = DAILY_DATA.MINIGAME_START_BUTTON || "assets/img/minigame/minigame_button-start.png";
  core.MINIGAME_LOCKED_BUTTON = DAILY_DATA.MINIGAME_LOCKED_BUTTON || "assets/img/minigame/minigame_button-locked.png";
  core.DAILY_SPIN_TITLE = DAILY_DATA.DAILY_SPIN_TITLE || "assets/img/minigame/minigame_daily-spin.png";
  core.SPIN_BG_LANDSCAPE = DAILY_DATA.SPIN_BG_LANDSCAPE || "assets/img/minigame/minigame_wheel-off-horizontal.png";
  core.SPIN_BG_PORTRAIT = DAILY_DATA.SPIN_BG_PORTRAIT || "assets/img/minigame/minigame_wheel-off-vertical.png";
  core.SPIN_WHEEL_SKIN = DAILY_DATA.SPIN_WHEEL_SKIN || "assets/img/minigame/minigame_wheel-on-horizontal.png";
  core.PEST_BG_LANDSCAPE = DAILY_DATA.PEST_BG_LANDSCAPE || "assets/img/minigame/minigame_pesttrapper-horizontal.png";
  core.PEST_BG_PORTRAIT = DAILY_DATA.PEST_BG_PORTRAIT || "assets/img/minigame/minigame_pesttrapper-vertical.png";
  core.PEST_BUTTONS_LANDSCAPE = DAILY_DATA.PEST_BUTTONS_LANDSCAPE || "assets/img/minigame/minigame_pesttrapper-full-horizontal.png";
  core.PEST_BUTTONS_PORTRAIT = DAILY_DATA.PEST_BUTTONS_PORTRAIT || "assets/img/minigame/minigame_pesttrapper-full-vertical.png";
  core.TERP_BUTTONS_LANDSCAPE = DAILY_DATA.TERP_BUTTONS_LANDSCAPE || "assets/img/minigame/minigame_terpmatch-full-horizontal.png";
  core.TERP_BUTTONS_PORTRAIT = DAILY_DATA.TERP_BUTTONS_PORTRAIT || "assets/img/minigame/minigame_terpmatch-full-vertical.png";
  core.PEST_ITEM_SPRITES = DAILY_DATA.PEST_ITEM_SPRITES || [];
  core.imageCache = new Map();
  core.REWARDS = DAILY_DATA.REWARDS || {};
  core.QUEST_POOL = DAILY_DATA.QUEST_POOL || [];
  core.SORTER_ITEMS = DAILY_DATA.SORTER_ITEMS || [];
  core.SORTER_BINS = DAILY_DATA.SORTER_BINS || [];
  core.TERP_PAIRS = DAILY_DATA.TERP_PAIRS || [];
  core.state = core.state || {
    mode: "spin",
    spin: { spinning: false, angle: 0, elapsed: 0, duration: core.SPIN_DURATION, startAngle: 0, targetAngle: 0, selected: -1, pointerTickIndex: -1, clickTickCooldown: 0, message: "" },
    pest: { active: false, timeLeft: core.PEST_DURATION, score: 0, hits: 0, misses: 0, lives: 3, targets: [], spawn: 0, finished: false, rewardClaimed: false, combo: 0, message: "", arena: null },
    sorter: { active: false, timeLeft: core.SORTER_DURATION, score: 0, correct: 0, wrong: 0, streak: 0, item: null, itemTime: 0, finished: false, message: "" },
    terp: { active: false, timeLeft: core.TERP_DURATION, score: 0, matches: 0, moves: 0, wrong: 0, selected: [], cards: [], revealTimer: 0, finished: false, message: "", showGuideUntil: 0 },
    fx: [],
    toast: null
  };
  // Absichtlich kein strict mode: with(core) bildet den ehemaligen Closure-Scope nach.
  with (core) {
    /** @function getCachedImage - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.getCachedImage = function getCachedImage(src) {
        if (!src) return null;
        const known = imageCache.get(src);
        if (known) return known;
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        imageCache.set(src, img);
        return img;
      }

    /** @function drawSpriteSafe - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.drawSpriteSafe = function drawSpriteSafe(ctx, img, x, y, w, h) {
        if (!img || !img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return false;
        ctx.drawImage(img, x, y, w, h);
        return true;
      }

    /** @function todayKey - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.todayKey = function todayKey(offsetDays = 0) {
        return new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10);
      }

    /** @function playerId - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.playerId = function playerId() {
        return String(window.Player?.get?.()?.playerId || window.PlayerProfile?.getActiveProfile?.()?.playerId || "guest");
      }

    /** @function readStore - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.readStore = function readStore() {
        try {
          const current = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
          if (Object.keys(current).length) return current;
          return JSON.parse(localStorage.getItem(LEGACY_STORE_KEY) || "{}");
        } catch { return {}; }
      }

    /** @function writeStore - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.writeStore = function writeStore(store) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {}
      }

    /** @function hash - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.hash = function hash(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i += 1) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return h >>> 0;
      }

    /** @function rand - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.rand = function rand(seed) {
        let t = seed >>> 0;
        return () => {
          t += 0x6D2B79F5;
          let r = Math.imul(t ^ (t >>> 15), 1 | t);
          r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
          return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
        };
      }

    /** @function profileDay - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.profileDay = function profileDay(store = readStore()) {
        const pid = playerId();
        const day = todayKey();
        store[pid] = store[pid] && typeof store[pid] === "object" ? store[pid] : {};
        store[pid][day] = normalizeDay(store[pid][day]);
        return { store, pid, day, data: store[pid][day] };
      }

    /** @function normalizeDay - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.normalizeDay = function normalizeDay(raw) {
        const q = dailyQuests();
        const data = raw && typeof raw === "object" ? raw : {};
        data.spin = data.spin && typeof data.spin === "object" ? data.spin : { claimed: false, reward: null };
        data.quests = data.quests && typeof data.quests === "object" ? data.quests : {};
        data.metrics = data.metrics && typeof data.metrics === "object" ? data.metrics : { buds: 0, kills: 0, score: 0, combo: 0, seconds: 0, pestTrap: 0, budSorter: 0, terpMatch: 0 };
        data.pest = data.pest && typeof data.pest === "object" ? data.pest : { best: 0, claimedTier: "" };
        data.sorter = data.sorter && typeof data.sorter === "object" ? data.sorter : { best: 0, bestCorrect: 0, claimedTier: "" };
        data.terp = data.terp && typeof data.terp === "object" ? data.terp : { best: 0, bestMatches: 0, claimedTier: "" };

        for (const quest of q) {
          data.quests[quest.id] = data.quests[quest.id] && typeof data.quests[quest.id] === "object"
            ? data.quests[quest.id]
            : { claimed: false };
        }
        for (const key of ["buds", "kills", "score", "combo", "seconds", "pestTrap", "budSorter", "terpMatch"]) {
          data.metrics[key] = Math.max(0, Number(data.metrics[key] || 0));
        }
        return data;
      }

    /** @function dailyQuests - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.dailyQuests = function dailyQuests() {
        const r = rand(hash(`${todayKey()}|questpool`));
        const pool = QUEST_POOL.slice();
        const out = [];
        while (out.length < 4 && pool.length) {
          const idx = Math.floor(r() * pool.length);
          out.push(pool.splice(idx, 1)[0]);
        }
        return out;
      }

    /** @function chooseSpinReward - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.chooseSpinReward = function chooseSpinReward() {
        const { data } = profileDay();
        if (data.spin.reward) return data.spin.reward;
        const r = rand(hash(`${playerId()}|${todayKey()}|spin`));
        const total = REWARDS.spin.reduce((sum, item) => sum + item.weight, 0);
        let pick = r() * total;
        for (const item of REWARDS.spin) {
          pick -= item.weight;
          if (pick <= 0) return { ...item };
        }
        return { ...REWARDS.spin[0] };
      }



    /** @function dailyModeKey - normalisiert Daily-Quellen fuer Reward-Kurven und Server. */
    core.dailyModeKey = function dailyModeKey(mode = state.mode) {
        const clean = String(mode || "spin").toLowerCase();
        if (clean === "pesttapper") return "pesttrapper";
        if (clean === "sorter") return "budsorter";
        if (clean === "terp") return "terpmatch";
        if (clean === "quests") return "quest";
        return clean;
      }

    /** @function curveForMode - liefert die kanonische Daily-Kurve. */
    core.curveForMode = function curveForMode(mode) {
        const key = dailyModeKey(mode);
        return DAILY_REWARD_CURVES[key] || (key === "quest" ? DAILY_REWARD_CURVES.quests : null) || null;
      }

    /** @function tierForModeScore - zentrale Tier-Ermittlung aus data/daily-data.js. */
    core.tierForModeScore = function tierForModeScore(mode, metrics = {}) {
        const curve = curveForMode(mode);
        const thresholds = curve?.thresholds || {};
        const score = Math.max(0, Number(metrics.score || 0));
        const matches = Math.max(0, Number(metrics.matches || 0));
        if (thresholds.gold && score >= Number(thresholds.gold.score || 0) && matches >= Number(thresholds.gold.matches || 0)) return "gold";
        if (thresholds.silver && score >= Number(thresholds.silver.score || 0) && matches >= Number(thresholds.silver.matches || 0)) return "silver";
        if (thresholds.bronze && score >= Number(thresholds.bronze.score || 0) && matches >= Number(thresholds.bronze.matches || 0)) return "bronze";
        return "";
      }

    /** @function subtractReward - berechnet Upgrade-Deltas aus kumulativen Tierwerten. */
    core.subtractReward = function subtractReward(next = {}, prev = {}) {
        return {
          xp: Math.max(0, Number(next.xp || 0) - Number(prev.xp || 0)),
          seeds: Math.max(0, Number(next.seeds || 0) - Number(prev.seeds || 0)),
          terps: Math.max(0, Number(next.terps || 0) - Number(prev.terps || 0))
        };
      }

    /** @function tierReward - kanonischer Tier-Reward als Delta vom zuletzt geclaimten Tier. */
    core.tierReward = function tierReward(mode, tier, fromTier = "") {
        const key = dailyModeKey(mode);
        const curve = curveForMode(key);
        const cumulative = curve?.cumulativeRewards || {};
        const target = cumulative[tier] || null;
        if (!target) return null;
        const prev = cumulative[fromTier] || {};
        const delta = subtractReward(target, prev);
        return {
          id: `${key}_${tier}`,
          rewardId: `${key}_${tier}`,
          label: target.label || `${key} ${tier}`,
          type: "tier",
          mode: key,
          tier,
          fromTier: fromTier || "",
          balanceVersion: DAILY_BALANCE_VERSION,
          xp: delta.xp,
          seeds: delta.seeds,
          terps: delta.terps
        };
      }

    /** @function normalizeReward - haertet lokale Rewards vor Server-Sync und Offline-Fallback. */
    core.normalizeReward = function normalizeReward(reward, context = {}) {
        const raw = reward && typeof reward === "object" ? reward : {};
        const mode = dailyModeKey(context.mode || raw.mode || state.mode);
        if (mode === "spin") {
          const id = raw.id || raw.rewardId || "";
          const match = (REWARDS.spin || []).find((item) => item.id === id || item.label === raw.label) || raw;
          return { ...match, id: match.id || id, rewardId: match.id || id || "spin_reward", mode: "spin", balanceVersion: DAILY_BALANCE_VERSION };
        }
        if (mode === "quest" || mode === "quests") {
          const q = context.fullClear || raw.id === "quest_full_clear" || raw.rewardId === "quest_full_clear" ? REWARDS.questFull : REWARDS.quest;
          const rewardId = context.rewardId || raw.rewardId || raw.id || q.id || "quest_daily";
          return { ...q, id: rewardId, rewardId, mode: "quest", balanceVersion: DAILY_BALANCE_VERSION };
        }
        if (["pesttrapper", "budsorter", "terpmatch"].includes(mode) && (raw.tier || context.tier)) {
          return tierReward(mode, raw.tier || context.tier, raw.fromTier || context.fromTier || "") || raw;
        }
        return { ...raw, mode, rewardId: raw.rewardId || raw.id || raw.label || "daily_reward", balanceVersion: DAILY_BALANCE_VERSION };
      }

    /** @function rewardKey - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.rewardKey = function rewardKey(reward) {
        const mode = dailyModeKey(reward?.mode || state.mode);
        const label = String(reward?.rewardId || reward?.id || reward?.label || reward?.type || "reward").toLowerCase().replace(/[^a-z0-9_-]+/g, "_");
        const tier = reward?.tier ? `|${reward.tier}` : "";
        return `${playerId()}|${todayKey()}|${mode}|${label}${tier}`;
      }

    /** @function syncRewardToServer - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.syncRewardToServer = function syncRewardToServer(reward) {
        const safeReward = normalizeReward(reward);
        if (!safeReward || !window.BCBSDC_API?.applyDailyReward) return;
        const p = window.Player?.get?.();
        const oldPlayerId = p?.playerId || playerId();
        const key = rewardKey(safeReward);
        window.BCBSDC_API.applyDailyReward({
          playerId: p?.playerId || playerId(),
          rewardKey: key,
          reward: {
            id: safeReward.id || safeReward.rewardId || "",
            rewardId: safeReward.rewardId || safeReward.id || "",
            label: safeReward.label || "Daily Reward",
            type: safeReward.type || "mixed",
            mode: safeReward.mode || dailyModeKey(state.mode),
            tier: safeReward.tier || "",
            fromTier: safeReward.fromTier || "",
            balanceVersion: safeReward.balanceVersion || DAILY_BALANCE_VERSION,
            amount: Number(safeReward.amount || 0),
            xp: Number(safeReward.xp || (safeReward.type === "xp" ? safeReward.amount : 0) || 0),
            seeds: Number(safeReward.seeds || (safeReward.type === "seeds" ? safeReward.amount : 0) || 0),
            terps: Number(safeReward.terps || (safeReward.type === "terps" ? safeReward.amount : 0) || 0),
            buff: safeReward.buff || ""
          },
          source: `daily_${safeReward.mode || dailyModeKey(state.mode)}`,
          day: todayKey()
        }).then((res) => {
          if (res?.ok && res.profile) {
            window.Player?.applyServerData?.(res.profile);
            window.PlayerProfile?.updateFromServer?.(oldPlayerId, res.profile);
          }
        }).catch(() => {});
      }

    /** @function addPlayerReward - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.addPlayerReward = function addPlayerReward(reward, context = {}) {
        reward = normalizeReward(reward, context);
        const p = window.Player?.get?.();
        if (!p || !reward) return;

        if (window.Player?.applyLocalReward) {
          window.Player.applyLocalReward(reward);
        } else {
          const xp = Number(reward.xp || (reward.type === "xp" ? reward.amount : 0) || 0);
          const seeds = Number(reward.seeds || (reward.type === "seeds" ? reward.amount : 0) || 0);
          const terps = Number(reward.terps || (reward.type === "terps" ? reward.amount : 0) || 0);
          p.seeds = Math.max(0, Number(p.seeds || 0) + seeds);
          p.terps = Math.max(0, Number(p.terps || 0) + terps);
          p.xp = Math.max(0, Number(p.xp || 0) + xp);
          p.totalXp = Math.max(0, Number(p.totalXp || 0) + xp);
          p.stats = p.stats && typeof p.stats === "object" ? p.stats : {};
          p.stats.lifetimeXp = Math.max(0, Number(p.stats.lifetimeXp || 0) + xp);
        }

        const current = window.Player?.get?.() || p;
        current.daily = current.daily && typeof current.daily === "object" ? current.daily : {};
        current.daily.lastLoginDay = todayKey();
        current.daily.completedTasks = Array.isArray(current.daily.completedTasks) ? current.daily.completedTasks : [];
        if (reward.buff) {
          current.daily.startBuffs = current.daily.startBuffs && typeof current.daily.startBuffs === "object" ? current.daily.startBuffs : {};
          current.daily.startBuffs[reward.buff] = Math.max(Number(current.daily.startBuffs[reward.buff] || 0), Number(reward.amount || 1));
        }
        window.Player?.saveLocalProgress?.();
        syncRewardToServer(reward);
      }

    /** @function rewardText - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.rewardText = function rewardText(reward) {
        if (!reward) return "";
        const xp = Number(reward.xp || (reward.type === "xp" ? reward.amount : 0) || 0);
        const seeds = Number(reward.seeds || (reward.type === "seeds" ? reward.amount : 0) || 0);
        const terps = Number(reward.terps || (reward.type === "terps" ? reward.amount : 0) || 0);
        const parts = [];
        if (xp) parts.push(`${xp} XP`);
        if (seeds) parts.push(`${seeds} Seeds`);
        if (terps) parts.push(`${terps} Terps`);
        if (reward.buff) parts.push(`Buff: ${reward.buff}`);
        return parts.join(" + ") || reward.label || "Reward";
      }

    /** @function open - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.open = function open(app, mode) {
        const clean = String(mode || "spin").toLowerCase();
        state.mode = clean === "quests" ? "quests"
          : clean === "pesttrapper" || clean === "pesttapper" ? "pesttrapper"
          : (clean === "budsorter" || clean === "sorter") && BUD_SORTER_ENABLED ? "budsorter"
          : clean === "terpmatch" || clean === "terp" ? "terpmatch"
          : "spin";
        app.scene = window.Scenes?.DAILY || "daily";
        app.menu = app.menu || {};
        app.menu.selectedMain = `daily_${state.mode}`;
        app.gameplayStarted = false;
        state.spin.message = "";
        state.toast = null;
        if (state.mode === "pesttrapper") resetPest(false);
        if (state.mode === "budsorter") resetSorter(false);
        if (state.mode === "terpmatch") resetTerp(false);
      }

    /** @function recordProgress - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.recordProgress = function recordProgress(payload = {}) {
        const { store, pid, day, data } = profileDay();
        const metrics = data.metrics;
        metrics.buds += Math.max(0, Number(payload.buds || payload.budsCollected || 0));
        metrics.kills += Math.max(0, Number(payload.kills || payload.pestsKilled || 0));
        metrics.score += Math.max(0, Number(payload.score || 0));
        metrics.seconds += Math.max(0, Number(payload.seconds || payload.durationSeconds || 0));
        metrics.combo = Math.max(metrics.combo, Math.max(0, Number(payload.combo || payload.comboMax || 0)));
        metrics.pestTrap += Math.max(0, Number(payload.pestTrap || 0));
        metrics.budSorter += Math.max(0, Number(payload.budSorter || 0));
        metrics.terpMatch += Math.max(0, Number(payload.terpMatch || 0));
        store[pid][day] = data;
        writeStore(store);
      }

    /** @function questProgress - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.questProgress = function questProgress(quest, data) {
        const value = Math.max(0, Number(data.metrics?.[quest.metric] || 0));
        return Math.min(quest.target, value);
      }

    /** @function claimQuest - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.claimQuest = function claimQuest(id) {
        const { store, pid, day, data } = profileDay();
        const quest = dailyQuests().find((q) => q.id === id);
        if (!quest) return;
        const entry = data.quests[quest.id] || { claimed: false };
        if (entry.claimed) return;
        if (questProgress(quest, data) < quest.target) return;
        entry.claimed = true;
        data.quests[quest.id] = entry;
        store[pid][day] = data;
        writeStore(store);
        addPlayerReward(REWARDS.quest, { mode: "quest", rewardId: `quest_${quest.id}` });
        toast(`Quest claimed: ${rewardText(REWARDS.quest)}`, 1800);
        burstFx(0.75, 0.5, 16, "#39FF14");

        const quests = dailyQuests();
        const full = quests.every((q) => data.quests[q.id]?.claimed);
        if (full && !data.fullClearClaimed) {
          data.fullClearClaimed = true;
          store[pid][day] = data;
          writeStore(store);
          addPlayerReward(REWARDS.questFull, { mode: "quest", fullClear: true, rewardId: "quest_full_clear" });
          toast(`Full Clear Bonus: ${rewardText(REWARDS.questFull)}`, 2400);
          burstFx(0.5, 0.5, 44, "#00E5FF");
        }
      }

    /** @function tierRank - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.tierRank = function tierRank(tier) {
        return tier === "gold" ? 3 : tier === "silver" ? 2 : tier === "bronze" ? 1 : 0;
      }

    /** @function toast - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.toast = function toast(text, ms = 1800) {
        state.toast = { text, until: performance.now() + ms };
      }

    /** @function burstFx - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.burstFx = function burstFx(nx, ny, count, color) {
        for (let i = 0; i < count; i += 1) {
          const a = Math.random() * TAU;
          const s = 0.08 + Math.random() * 0.28;
          state.fx.push({ nx, ny, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.8 + Math.random() * 0.6, age: 0, color, size: 2 + Math.random() * 5 });
        }
      }

    /** @function updateFx - registriert aus dem ehemaligen daily-mode.js-Monolith. */
    core.updateFx = function updateFx(dt) {
        for (const f of state.fx) {
          f.age += dt;
          f.nx += f.vx * dt;
          f.ny += f.vy * dt;
          f.vy += 0.18 * dt;
        }
        state.fx = state.fx.filter((f) => f.age < f.life);
      }

  }
})(window);
