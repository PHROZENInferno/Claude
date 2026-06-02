/**
 * admin/js/admin-sections.js
 * BCBSDC 1.9.8 Admin module registry and account-status helpers.
 * The root admin.html intentionally loads this file before its legacy shell so
 * the Admin UI has real module-owned sections instead of one flat nav list.
 */
(function installAdminSections(global) {
  "use strict";
  // Legacy smoke marker PATCH_VERSION = "1.9.8:10"

  const VERSION = "1.9.8";
  const PATCH_VERSION = "1.9.8:25";
  const CLIENT_VERSION = "BCBSDC2-1.9.8";

  const sections = Object.freeze([
    Object.freeze({
      id: "players",
      label: "Spielerverwaltung",
      hint: "Accounts, Bindung, Aktivierung, Online-Status, Moderation",
      tabs: Object.freeze(["dashboard", "projectStats", "players", "social", "moderation", "logs"])
    }),
    Object.freeze({
      id: "game-events",
      label: "Spiel- und Eventverwaltung",
      hint: "Balance, Drops, Spawns, Events, Items, Badges, Backups",
      tabs: Object.freeze(["game", "drops", "spawns", "progression", "features", "items", "badges", "backups"])
    }),
    Object.freeze({
      id: "dev-editor",
      label: "Spiel Dev Editor",
      hint: "Sprites, Assets, FODS, Backgrounds, Entities, Raw Config",
      tabs: Object.freeze(["sprites", "spriteTool", "fods", "assets", "backgrounds", "content", "enemies", "bosses", "drones", "projectiles", "pods", "raw"])
    })
  ]);

  function clean(value) {
    return String(value == null ? "" : value).trim();
  }

  function idSetForPlayer(player) {
    const out = new Set();
    if (!player || typeof player !== "object") return out;
    [
      player.playerId,
      player.player_id,
      player.publicId,
      player.public_id,
      player.id,
      player.accountPlayerId,
      player.account_player_id,
      player.boundPlayerId,
      player.bound_player_id
    ].forEach((value) => { const v = clean(value); if (v) out.add(v); });
    return out;
  }

  function idSetForAccount(account) {
    const out = new Set();
    if (!account || typeof account !== "object") return out;
    [
      account.playerId,
      account.player_id,
      account.playerPublicId,
      account.player_public_id,
      account.publicPlayerId,
      account.boundPlayerId,
      account.bound_player_id,
      account.profileId,
      account.profile_id
    ].forEach((value) => { const v = clean(value); if (v) out.add(v); });
    return out;
  }

  function isDeletedAccount(account) {
    return clean(account?.accountStatus || account?.status).toLowerCase() === "deleted";
  }

  function isActivatedAccount(account) {
    if (!account || isDeletedAccount(account)) return false;
    if (account.activated === true || account.activated === 1 || account.activated === "1") return true;
    const status = clean(account.accountStatus || account.status).toLowerCase();
    return status === "active" || status === "verified" || status === "activated";
  }

  function isOnlineAccount(account) {
    if (!account || isDeletedAccount(account)) return false;
    const status = clean(account.onlineStatus || account.online_status || account.presence || account.sessionStatus).toLowerCase();
    if (["online", "active", "present", "live"].includes(status)) return true;
    if (account.online === true || account.isOnline === true || account.sessionActive === true) return true;
    const lastSeen = Number(account.lastSeenAt || account.last_seen_ms || account.lastSeenMs || account.updatedAt || 0);
    return Number.isFinite(lastSeen) && lastSeen > 0 && Date.now() - lastSeen < 5 * 60 * 1000;
  }

  function accountsForPlayer(player, accounts) {
    const keys = idSetForPlayer(player);
    if (!keys.size) return [];
    return (Array.isArray(accounts) ? accounts : []).filter((account) => {
      if (!account || isDeletedAccount(account)) return false;
      const accountKeys = idSetForAccount(account);
      for (const key of accountKeys) if (keys.has(key)) return true;
      return false;
    });
  }

  function playerSummary(player, data) {
    const accounts = accountsForPlayer(player, data?.accounts || []);
    const bound = accounts.length > 0;
    const activated = accounts.some(isActivatedAccount);
    const online = accounts.some(isOnlineAccount);
    return { accounts, bound, activated, online, total: accounts.length };
  }

  function overview(data) {
    const accounts = (Array.isArray(data?.accounts) ? data.accounts : []).filter((account) => !isDeletedAccount(account));
    const total = accounts.length;
    const online = accounts.filter(isOnlineAccount).length;
    const activated = accounts.filter(isActivatedAccount).length;
    const bound = accounts.filter((account) => idSetForAccount(account).size > 0).length;
    const dashboard = data?.dashboard || {};
    return {
      total: total || Number(dashboard.accounts || 0) || 0,
      online: online || Number(dashboard.onlineAccounts || dashboard.accountsOnline || 0) || 0,
      activated: activated || Number(dashboard.activatedAccounts || 0) || 0,
      bound: bound || Number(dashboard.boundAccounts || 0) || 0
    };
  }

  global.BCBSDC_ADMIN_SECTIONS = sections;
  global.BCBSDCAdminSections = Object.freeze({ VERSION, PATCH_VERSION, CLIENT_VERSION, sections });
  global.BCBSDCAdminStatusHelpers = Object.freeze({
    overview,
    playerSummary,
    accountsForPlayer,
    isOnlineAccount,
    isActivatedAccount,
    idSetForPlayer,
    idSetForAccount
  });
})(window);
