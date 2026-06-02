/**
 * profile.js
 * -----------------------------------------------------------------------------
 * BudCatcher BudStorm - Drop Control
 * Lokale Save-Slot-/Profilverwaltung.
 *
 * WICHTIGE SICHERHEITSREGEL:
 * Diese Datei speichert nur lokale Identität und Save-Slot-Daten.
 *
 * NICHT vertrauenswürdig lokal:
 * - XP
 * - Seeds
 * - Terps
 * - Skills
 * - Premium-Währung
 * - Unlocks
 * - Campaign-Fortschritt
 *
 * Diese Werte müssen immer vom Server kommen.
 */

window.PlayerProfile = (() => {
  "use strict";

  /**
   * localStorage-Key für alle lokalen Profile.
   */
  const STORAGE_KEY = "bcbsdc_profiles_v1";

  /**
   * localStorage-Key für das zuletzt aktive Profil.
   */
  const ACTIVE_KEY = "bcbsdc_active_profile_v1";

  /**
   * Local security marker for profiles that are known to be bound to an account.
   * This is not trusted for rewards/progress; it is only a client-side UX guard
   * that prevents accidental local SELECT bypass before the server is reached.
   */
  const PROTECTED_KEY = "bcbsdc_protected_profiles_v1";

  /**
   * Maximale lokale Save-Slots.
   * Mehr Slots machen die Auswahl unübersichtlich.
   */
  const MAX_PROFILES = 6;

  /**
   * Maximale Länge des Grower-Namens.
   */
  const MAX_NAME_LEN = 12;

  /**
   * Einheitlicher Zeitgeber.
   */
  function now() {
    return Date.now();
  }

  const NamePolicy = window.BCBSDCPlayerNames || null;


  /**
   * Sicherer JSON-Parser.
   * Verhindert Crashs bei kaputtem localStorage-Inhalt.
   */
  function safeParseJson(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }


  function protectedMap() {
    const raw = safeParseJson(localStorage.getItem(PROTECTED_KEY) || "{}", {});
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  }

  function protectedKeysFor(profile) {
    if (!profile || typeof profile !== "object") return [];
    const keys = [];
    const playerId = String(profile.playerId || "").trim();
    const playerName = String(profile.playerName || profile.name || "").trim().toLowerCase();
    const playerTag = String(profile.playerTag || profile.tag || "").replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0");
    if (playerId) keys.push(`id:${playerId}`);
    if (playerName && playerTag) keys.push(`name:${playerName}#${playerTag}`);
    return keys;
  }

  function isProfileProtected(profile) {
    if (!profile || typeof profile !== "object") return false;
    if (profile.protected === true || profile.passwordProtected === true || profile.linked === true || profile.guest === false || !!profile.accountId || !!profile.accountPublicId) return true;
    const map = protectedMap();
    return protectedKeysFor(profile).some((key) => map[key] === true);
  }

  function markProfileProtected(profile) {
    if (!profile || typeof profile !== "object") return false;
    const keys = protectedKeysFor(profile);
    if (!keys.length) return false;
    const map = protectedMap();
    keys.forEach((key) => { map[key] = true; });
    try { localStorage.setItem(PROTECTED_KEY, JSON.stringify(map)); } catch {}
    return true;
  }

  function unmarkProfileProtected(profile) {
    if (!profile || typeof profile !== "object") return false;
    const keys = protectedKeysFor(profile);
    if (!keys.length) return false;
    const map = protectedMap();
    keys.forEach((key) => { delete map[key]; });
    try { localStorage.setItem(PROTECTED_KEY, JSON.stringify(map)); } catch {}
    return true;
  }

  /**
   * Entfernt ungültige/fremde Profildaten aus einem Profilobjekt.
   *
   * Wichtig:
   * Hier werden bewusst KEINE Progressionswerte übernommen.
   * Das Profil bleibt nur Identität + lokale Slot-Metadaten.
   */
  function normalizeProfile(profile) {
    if (!profile || typeof profile !== "object") return null;

    const playerId = String(profile.playerId || "").trim();
    const playerName = cleanName(profile.playerName || profile.name || "Grower") || "Grower";
    const playerTag = String(profile.playerTag || profile.tag || makeTag())
      .replace(/[^\d]/g, "")
      .slice(0, 4)
      .padStart(4, "0");

    if (!playerId) return null;

    return {
      playerId,
      playerName,
      playerTag,
      displayName: buildDisplayName(playerName, playerTag),
      nameDetail: buildNameDetail(playerName, playerTag),
      internalDisplayName: buildInternalName(playerName, playerTag),

      /**
       * Guest-Profil:
       * Noch nicht mit echtem Login/Account verknüpft.
       */
      guest: profile.guest !== false,

      /**
       * linked wird später true, wenn ein Account verbunden ist.
       */
      linked: profile.linked === true || profile.protected === true || profile.passwordProtected === true || isProfileProtected(profile),
      protected: profile.protected === true || profile.passwordProtected === true || profile.linked === true || profile.guest === false || isProfileProtected(profile),
      accountId: String(profile.accountId || profile.accountPublicId || "").trim(),
      accountPublicId: String(profile.accountPublicId || profile.accountId || "").trim(),

      createdAt: Number(profile.createdAt || now()),
      updatedAt: Number(profile.updatedAt || now()),
      lastUsedAt: Number(profile.lastUsedAt || profile.updatedAt || profile.createdAt || 0)
    };
  }



  /**
   * Entfernt doppelte lokale Save-Slots.
   *
   * Fix 1.3.23:
   * In älteren Builds konnten während Guest-Sync/Server-ID-Übernahme mehrere
   * optisch gleiche Guest-Slots entstehen. Es werden jetzt bevorzugt die
   * zuletzt genutzten/aktualisierten Einträge behalten.
   */
  function dedupeProfiles(profiles) {
    if (!Array.isArray(profiles)) return [];

    const byPlayerId = new Map();
    profiles.map(normalizeProfile).filter(Boolean).forEach((profile) => {
      const current = byPlayerId.get(profile.playerId);
      const currentStamp = Number(current?.lastUsedAt || current?.updatedAt || current?.createdAt || 0);
      const nextStamp = Number(profile.lastUsedAt || profile.updatedAt || profile.createdAt || 0);
      if (!current || nextStamp >= currentStamp) byPlayerId.set(profile.playerId, profile);
    });

    const byVisibleGuestSlot = new Map();
    Array.from(byPlayerId.values()).forEach((profile) => {
      const key = profile.linked
        ? `linked:${profile.playerId}`
        : `guest:${String(profile.playerName || '').toLowerCase()}#${String(profile.playerTag || '')}`;
      const current = byVisibleGuestSlot.get(key);
      const currentStamp = Number(current?.lastUsedAt || current?.updatedAt || current?.createdAt || 0);
      const nextStamp = Number(profile.lastUsedAt || profile.updatedAt || profile.createdAt || 0);
      if (!current || nextStamp >= currentStamp) byVisibleGuestSlot.set(key, profile);
    });

    return Array.from(byVisibleGuestSlot.values())
      .sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0))
      .slice(0, MAX_PROFILES);
  }
  /**
   * Lädt lokale Profile.
   *
   * Zusätzlich:
   * - ungültige Profile werden verworfen
   * - Profile werden nach letzter Nutzung sortiert
   * - maximale Slotanzahl wird begrenzt
   */
  function loadProfiles() {
    const rawProfiles = safeParseJson(
      localStorage.getItem(STORAGE_KEY) || "[]",
      []
    );

    if (!Array.isArray(rawProfiles)) return [];

    const clean = dedupeProfiles(rawProfiles);

    // Persistiert die Reparatur sofort, damit defekte alte LocalStorage-Stände
    // nicht bei jedem Öffnen erneut drei gleiche Guest-Slots anzeigen.
    if (clean.length !== rawProfiles.length) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch {}
    }

    return clean;
  }

  /**
   * Speichert lokale Profile.
   *
   * Auch hier wird normalisiert, damit keine manipulierten Progressionsdaten
   * versehentlich lokal weitergetragen werden.
   */
  function saveProfiles(profiles) {
    const clean = dedupeProfiles(profiles);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  }

  /**
   * Erzeugt eine lokale Player-ID.
   *
   * crypto.randomUUID() wird bevorzugt.
   * Fallback ist nur für ältere Browser gedacht.
   */
  function makePlayerId() {
    if (
      typeof window !== "undefined" &&
      window.crypto &&
      typeof window.crypto.randomUUID === "function"
    ) {
      return window.crypto.randomUUID();
    }

    return (
      "pending_guest_" +
      Math.random().toString(16).slice(2) +
      "_" +
      now().toString(36)
    );
  }

  /**
   * Erzeugt einen vierstelligen sichtbaren Tag.
   *
   * Der Tag muss nicht global einzigartig sein.
   * Echte Identität ist playerId.
   */
  function makeTag() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  /**
   * Bereinigt Spielernamen.
   *
   * Erlaubt:
   * - Buchstaben/Zahlen/_
   * - Leerzeichen
   * - Bindestrich
   * - deutsche Umlaute
   */
  function cleanName(name) {
    if (NamePolicy?.cleanName) return NamePolicy.cleanName(name, "Grower").slice(0, MAX_NAME_LEN);
    return String(name || "")
      .replace(/\s*#\s*\d{4,8}\s*$/, "")
      .trim()
      .replace(/[^\w äöüÄÖÜß-]/g, "")
      .replace(/\s+/g, " ")
      .slice(0, MAX_NAME_LEN);
  }

  /**
   * Baut den sichtbaren Namen.
   */
  function buildDisplayName(name, tag) {
    // Public/UI display name deliberately omits the internal #xxxx suffix.
    return cleanName(name) || "Grower";
  }

  function buildInternalName(name, tag) {
    const playerName = cleanName(name) || "Grower";
    const playerTag = String(tag || "0000").replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0");
    return `${playerName}#${playerTag}`;
  }

  function buildNameDetail(name, tag) {
    const playerTag = String(tag || "0000").replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0");
    return `#${playerTag}`;
  }

  /**
   * Prüft, ob ein lokales Profil existiert.
   */
  function profileExists(playerId) {
    return loadProfiles().some((p) => p.playerId === playerId);
  }

  /**
   * Erstellt ein neues lokales Guest-Profil.
   *
   * Wichtig:
   * Hier werden KEINE XP/Seeds/Skills erstellt.
   * Server-Sync erzeugt danach den echten Serverstand.
   */
  function createProfile(name) {
    const profiles = loadProfiles();

    if (profiles.length >= MAX_PROFILES) {
      return {
        ok: false,
        error: "Maximale Anzahl lokaler Profile erreicht."
      };
    }

    const playerName = cleanName(name) || "Grower";

    if (profiles.some((p) => String(p.playerName || "") === playerName)) {
      return {
        ok: false,
        error: "duplicate_name",
        message: "Name bereits vergeben!"
      };
    }

    const playerTag = makeTag();

    const profile = normalizeProfile({
      playerId: makePlayerId(),
      playerName,
      playerTag,
      guest: true,
      linked: false,
      createdAt: now(),
      updatedAt: now(),
      lastUsedAt: now()
    });

    profiles.push(profile);
    saveProfiles(profiles);
    setActiveProfile(profile.playerId);

    return {
      ok: true,
      profile
    };
  }

  /**
   * Setzt ein Profil als aktives lokales Profil.
   */
  function setActiveProfile(playerId) {
    const profiles = loadProfiles();
    const found = profiles.find((p) => p.playerId === playerId);

    if (!found) {
      return {
        ok: false,
        error: "Profil nicht gefunden."
      };
    }

    const stamp = now();

    const updated = profiles.map((p) =>
      p.playerId === playerId
        ? { ...p, lastUsedAt: stamp, updatedAt: stamp }
        : p
    );

    saveProfiles(updated);
    localStorage.setItem(ACTIVE_KEY, playerId);

    return {
      ok: true,
      profile: updated.find((p) => p.playerId === playerId)
    };
  }

  /**
   * Meldet das aktive Profil ab, ohne lokale Profile zu löschen.
   */
  function clearActiveProfile() {
    localStorage.removeItem(ACTIVE_KEY);
    return { ok: true };
  }

  /**
   * Gibt das aktive lokale Profil zurück.
   */
  function getActiveProfile() {
    const playerId = localStorage.getItem(ACTIVE_KEY);

    if (!playerId) return null;

    return loadProfiles().find((p) => p.playerId === playerId) || null;
  }

  /**
   * Sucht ein Profil anhand playerId.
   */
  function getProfile(playerId) {
    return loadProfiles().find((p) => p.playerId === playerId) || null;
  }

  /**
   * Benennt ein lokales Profil um.
   *
   * Hinweis:
   * Der Server übernimmt den neuen Namen erst beim nächsten profile/sync.
   */
  function renameProfile(playerId, newName) {
    const playerName = cleanName(newName);

    if (!playerName) {
      return {
        ok: false,
        error: "Ungültiger Name."
      };
    }

    const profiles = loadProfiles();
    let changed = null;

    const updated = profiles.map((p) => {
      if (p.playerId !== playerId) return p;

      changed = normalizeProfile({
        ...p,
        playerName,
        displayName: buildDisplayName(playerName, p.playerTag),
        nameDetail: buildNameDetail(playerName, p.playerTag),
        internalDisplayName: buildInternalName(playerName, p.playerTag),
        updatedAt: now()
      });

      return changed;
    });

    if (!changed) {
      return {
        ok: false,
        error: "Profil nicht gefunden."
      };
    }

    saveProfiles(updated);

    return {
      ok: true,
      profile: changed
    };
  }

  /**
   * Löscht ein lokales Profil.
   *
   * Wichtig:
   * Das löscht nur den lokalen Save-Slot.
   * Ein eventuell vorhandenes Serverprofil bleibt davon unberührt.
   */
  function deleteProfile(playerId) {
    const profiles = loadProfiles();
    const filtered = profiles.filter((p) => p.playerId !== playerId);

    if (filtered.length === profiles.length) {
      return {
        ok: false,
        error: "Profil nicht gefunden."
      };
    }

    saveProfiles(filtered);

    if (localStorage.getItem(ACTIVE_KEY) === playerId) {
      localStorage.removeItem(ACTIVE_KEY);
    }

    return {
      ok: true
    };
  }

  /**
   * Übernimmt die serverseitige Player-ID und Anzeige-Daten nach /profiles/sync.
   * Damit bleiben Guest-Profile lokal auswählbar, aber die echte playerId kommt vom Server.
   */
  function updateFromServer(oldPlayerId, serverProfile) {
    if (!serverProfile || !serverProfile.playerId) {
      return { ok: false, error: "Serverprofil ohne playerId." };
    }

    const profiles = loadProfiles();
    const stamp = now();
    const oldId = String(oldPlayerId || "").trim();
    const serverId = String(serverProfile.playerId || "").trim();
    const base = profiles.find((p) => p.playerId === oldId)
      || profiles.find((p) => p.playerId === serverId)
      || null;

    const changed = normalizeProfile({
      ...(base || {}),
      playerId: serverId,
      playerName: serverProfile.playerName || base?.playerName || "Grower",
      playerTag: serverProfile.playerTag || base?.playerTag || makeTag(),
      displayName: buildDisplayName(serverProfile.playerName || serverProfile.displayName || base?.playerName || "Grower", serverProfile.playerTag || base?.playerTag || "0000"),
      nameDetail: buildNameDetail(serverProfile.playerName || serverProfile.displayName || base?.playerName || "Grower", serverProfile.playerTag || base?.playerTag || "0000"),
      internalDisplayName: buildInternalName(serverProfile.playerName || serverProfile.displayName || base?.playerName || "Grower", serverProfile.playerTag || base?.playerTag || "0000"),
      guest: serverProfile.guest !== false,
      linked: serverProfile.linked === true || serverProfile.guest === false || !!serverProfile.accountId || !!serverProfile.accountPublicId,
      protected: serverProfile.linked === true || serverProfile.guest === false || !!serverProfile.accountId || !!serverProfile.accountPublicId,
      accountId: serverProfile.accountId || serverProfile.accountPublicId || base?.accountId || "",
      accountPublicId: serverProfile.accountPublicId || serverProfile.accountId || base?.accountPublicId || "",
      createdAt: base?.createdAt || stamp,
      updatedAt: stamp,
      lastUsedAt: stamp
    });

    if (changed?.linked || changed?.protected || changed?.guest === false) markProfileProtected(changed);

    const updated = profiles.filter((p) => p.playerId !== oldId && p.playerId !== serverId);
    updated.push(changed);

    saveProfiles(updated);
    if (!localStorage.getItem(ACTIVE_KEY) || localStorage.getItem(ACTIVE_KEY) === oldId) {
      localStorage.setItem(ACTIVE_KEY, serverId);
    }
    return { ok: true, profile: changed };
  }

  /**
   * Entfernt alle lokalen Profile.
   *
   * Debug-/Reset-Funktion.
   * Nicht für normales Gameplay verwenden.
   */
  function clearAllProfiles() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ACTIVE_KEY);
    localStorage.removeItem(PROTECTED_KEY);
  }

  /**
   * Prüft, ob noch ein neuer lokaler Slot angelegt werden darf.
   */
  function canCreateProfile() {
    return loadProfiles().length < MAX_PROFILES;
  }

  return {
    MAX_PROFILES,
    MAX_NAME_LEN,

    loadProfiles,
    saveProfiles,
    dedupeProfiles,

    createProfile,
    setActiveProfile,
    clearActiveProfile,
    getActiveProfile,
    getProfile,
    renameProfile,
    deleteProfile,
    updateFromServer,
    clearAllProfiles,
    isProfileProtected,
    markProfileProtected,
    unmarkProfileProtected,

    profileExists,
    canCreateProfile,
    cleanName,
    buildDisplayName,
    buildNameDetail,
    buildInternalName,
    makeTag
  };
})();