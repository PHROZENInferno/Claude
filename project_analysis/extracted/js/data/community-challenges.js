// data/community-challenges.js
// 1.4.2: community-visible challenge hooks for score context and recurring runs.
(function installBCBSDCCommunityChallenges(global) {
  "use strict";
  const CHALLENGES = Object.freeze([
    { id: "daily_bud_bunker", title: "Daily Bud Bunker", mode: "bud_bunker", cadence: "daily", rule: "Nur Buds. Keine Waffen. Keine Shields. Reine Kontrolle." },
    { id: "daily_bug_hunter", title: "Daily Bug Hunter", mode: "bug_hunter", cadence: "daily", rule: "Nur Kills. Starte bewaffnet. Überlebe die Wellen." },
    { id: "weekend_classic_storm", title: "Weekend Classic Storm", mode: "classic", cadence: "weekend", rule: "Alles zählt. Sammeln, überleben, eskalieren." },
    { id: "one_weapon_challenge", title: "One-Weapon Challenge", mode: "bug_hunter", cadence: "rotating", rule: "Eine Waffenlinie, ein Seed, gleiche Chancen." },
    { id: "no_shield_challenge", title: "No-Shield Challenge", mode: "classic", cadence: "rotating", rule: "Kein Shield. Jeder Treffer zählt." },
    { id: "black_bud_rush", title: "Black Bud Rush", mode: "bud_bunker", cadence: "rotating", rule: "Mehr Black Buds, höhere Kontrolle, härtere Scores." }
  ]);
  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(date = new Date()) { return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`; }
  function weekKey(date = new Date()) {
    const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${pad(week)}`;
  }
  function stableSeed(id, cadence = "daily", date = new Date()) {
    const key = cadence === "weekend" || cadence === "weekly" ? weekKey(date) : dateKey(date);
    return `BCBSDC:${id}:${key}`;
  }
  function withSeed(challenge, date = new Date()) {
    return Object.freeze({ ...challenge, seed: stableSeed(challenge.id, challenge.cadence, date), seedDate: challenge.cadence === "weekend" || challenge.cadence === "weekly" ? weekKey(date) : dateKey(date) });
  }
  function list(date) { return CHALLENGES.map((challenge) => withSeed(challenge, date)); }
  function forMode(mode) {
    const key = global.BCBSDCArcadeModes?.normalizeVariant?.(mode) || String(mode || "classic");
    return CHALLENGES.filter((c) => c.mode === key).map((challenge) => withSeed(challenge));
  }
  global.BCBSDCCommunityChallenges = Object.freeze({ CHALLENGES, list, forMode, stableSeed, dateKey, weekKey, withSeed });
})(window);
