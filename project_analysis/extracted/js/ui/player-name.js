/**
 * js/ui/player-name.js
 * -----------------------------------------------------------------------------
 * Player identity presentation policy.
 *
 * Rule since 1.3.93:
 * - The numeric #xxxx suffix is an internal disambiguator.
 * - Public/gameplay UI receives only the clean player name.
 * - The local player may see the suffix only on the Profiles page as a separate
 *   name detail, never fused into the display name.
 */
(function installBCBSDCPlayerNames(global) {
  "use strict";

  const TAG_RE = /\s*#\s*(\d{4,8})\s*$/;
  const MAX_NAME_LEN = 12;

  function raw(value) {
    return String(value ?? "").trim();
  }

  function stripTag(value) {
    return raw(value).replace(TAG_RE, "").trim();
  }

  function cleanName(value, fallback = "Grower") {
    const source = stripTag(value || fallback)
      .replace(/[^\w äöüÄÖÜß-]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_NAME_LEN);
    return source || fallback;
  }

  function tagFrom(value, fallback = "0000") {
    const explicit = raw(value).replace(/[^\d]/g, "").slice(0, 8);
    if (explicit) return explicit.slice(0, 4).padStart(4, "0");
    return raw(fallback).replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0") || "0000";
  }

  function tagFromDisplay(value, fallback = "0000") {
    const m = TAG_RE.exec(raw(value));
    return tagFrom(m ? m[1] : "", fallback);
  }

  function profileName(profile, fallback = "Grower") {
    if (!profile || typeof profile !== "object") return cleanName(fallback, fallback);
    return cleanName(profile.playerName || profile.name || stripTag(profile.displayName) || fallback, fallback);
  }

  function profileTag(profile, fallback = "0000") {
    if (!profile || typeof profile !== "object") return tagFrom("", fallback);
    return tagFrom(profile.playerTag || profile.tag || tagFromDisplay(profile.displayName, fallback), fallback);
  }

  function displayName(profileOrName, fallback = "Grower") {
    if (profileOrName && typeof profileOrName === "object") return profileName(profileOrName, fallback);
    return cleanName(profileOrName, fallback);
  }

  function internalName(profileOrName, tag = "0000") {
    if (profileOrName && typeof profileOrName === "object") {
      return profileName(profileOrName) + "#" + profileTag(profileOrName);
    }
    return cleanName(profileOrName) + "#" + profileTag({ playerTag: tag });
  }

  function nameDetail(profileOrName, tag = "0000") {
    if (profileOrName && typeof profileOrName === "object") {
      return "#" + profileTag(profileOrName);
    }
    return "#" + profileTag({ playerTag: tag });
  }

  function publicScoreName(entry, fallback = "Grower") {
    if (!entry || typeof entry !== "object") return cleanName(fallback, fallback);
    return cleanName(entry.playerName || entry.name || entry.displayName || fallback, fallback);
  }

  global.BCBSDCPlayerNames = Object.freeze({
    stripTag,
    cleanName,
    tagFrom,
    tagFromDisplay,
    profileName,
    profileTag,
    displayName,
    internalName,
    nameDetail,
    publicScoreName
  });
})(window);
