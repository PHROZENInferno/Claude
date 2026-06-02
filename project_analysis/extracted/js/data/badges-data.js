/**
 * badges.js
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control
 * Badge-/Reward-System.
 *
 * Wichtig:
 * - Clientseitige Badge-Awards sind Anzeige-/UX-Feedback.
 * - XP/Seeds/Terps aus Badges sind Reward-Vorschlaege und muessen fuer
 *   produktive Events serverseitig validiert/gespeichert werden.
 */
window.BudBadges = (() => {
  "use strict";

  const registry = window.BCBSDCBadgeRegistry || {};
  const STORAGE_KEY = "bcbsdc_badges_v1";
  const RARITY_ORDER = registry.RARITY_ORDER || { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };
  const BADGES = Array.isArray(registry.BADGES) ? registry.BADGES.slice() : [];


  function safeParse(raw, fallback) {
    try { return JSON.parse(raw) ?? fallback; } catch { return fallback; }
  }

  function getPlayerId(app) {
    return String(window.Player?.get?.()?.playerId || app?.profile?.playerId || app?.selectedProfile?.playerId || "guest");
  }

  function loadLedger(playerId) {
    const all = safeParse(localStorage.getItem(STORAGE_KEY) || "{}", {});
    const record = all[playerId] || {};
    return {
      unlocked: Array.isArray(record.unlocked) ? record.unlocked : [],
      rewards: record.rewards && typeof record.rewards === "object" ? record.rewards : { xp: 0, seeds: 0, terps: 0 },
      updatedAt: Number(record.updatedAt || 0)
    };
  }

  function saveLedger(playerId, ledger) {
    const all = safeParse(localStorage.getItem(STORAGE_KEY) || "{}", {});
    all[playerId] = {
      unlocked: Array.from(new Set(ledger.unlocked || [])),
      rewards: ledger.rewards || { xp: 0, seeds: 0, terps: 0 },
      updatedAt: Date.now()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  function snapshot(app) {
    const p = window.Player?.get?.() || {};
    const run = app?.run || {};
    const combat = app?.combat || {};
    const stats = p.stats || {};
    return {
      xp: Math.max(Number(p.totalXp || 0), Number(stats.lifetimeXp || 0), Number(p.xp || 0)),
      seeds: Math.max(Number(p.seeds || 0), Number(run.seedDrops || 0)),
      terps: Math.max(Number(p.terps || 0), Number(run.terpDrops || 0)),
      level: Math.max(Number(p.level || 1), Number(run.level || 1)),
      dropsCollected: Math.max(Number(stats.totalBuds || 0), Number(run.dropsCollected || 0)),
      comboMax: Math.max(Number(stats.bestCombo || 0), Number(run.comboMax || 0)),
      enemiesKilled: Math.max(Number(stats.totalKills || 0), Number(run.enemiesKilled || run.scoreKills || 0)),
      weaponLevel: Number(combat.weaponLevel || 0),
      droneCount: Array.isArray(combat.drones) ? combat.drones.length : 0
    };
  }

  function passes(condition, state) {
    if (!condition || typeof condition !== "object") return false;
    const value = Number(state[condition.metric] || 0);
    const target = Number(condition.value || 0);
    if (condition.op === ">=") return value >= target;
    if (condition.op === "===") return value === target;
    return false;
  }

  function evaluate(app, reason = "runtime") {
    const playerId = getPlayerId(app);
    const ledger = loadLedger(playerId);
    const unlocked = new Set(ledger.unlocked);
    const state = snapshot(app);
    const fresh = [];

    for (const badge of BADGES) {
      if (unlocked.has(badge.id)) continue;
      if (!passes(badge.condition, state)) continue;
      unlocked.add(badge.id);
      fresh.push({ ...badge, reason, unlockedAt: Date.now() });
      const reward = badge.reward || {};
      ledger.rewards.xp = Number(ledger.rewards.xp || 0) + Number(reward.xp || 0);
      ledger.rewards.seeds = Number(ledger.rewards.seeds || 0) + Number(reward.seeds || 0);
      ledger.rewards.terps = Number(ledger.rewards.terps || 0) + Number(reward.terps || 0);
    }

    if (fresh.length) {
      ledger.unlocked = Array.from(unlocked);
      saveLedger(playerId, ledger);
      app.badges = app.badges || {};
      app.badges.lastUnlocks = fresh;
      app.badges.toastUntil = performance.now() + 3600;
      app.badges.ledger = ledger;
      if (typeof app.flashWhite === "number") app.flashWhite = Math.max(app.flashWhite, 0.25);
      if (window.Systems?.spawnFloatText && app.net) {
        const top = fresh[0];
        window.Systems.spawnFloatText(app, app.net.x, app.net.y - 96, `BADGE: ${top.title}`, "#FFD700", 16);
      }
    }

    return fresh;
  }

  function getRegistry() { return BADGES.slice(); }
  function getById(id) { return BADGES.find((b) => b.id === id) || null; }
  function getRarityDistribution() {
    return BADGES.reduce((acc, b) => { acc[b.rarity] = (acc[b.rarity] || 0) + 1; return acc; }, {});
  }

  return Object.freeze({
    BADGES,
    RARITY_ORDER,
    evaluate,
    getRegistry,
    getById,
    loadLedger,
    getRarityDistribution
  });
})();
