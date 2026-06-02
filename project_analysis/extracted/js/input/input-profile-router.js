/**
 * input/input-profile-router.js
 * -----------------------------------------------------------------------------
 * Phase 6 Router-Split: Profile-, Account-, Login- und Statistik-Flows. Dieses Modul registriert szenenspezifische
 * Input-Funktionen am gemeinsamen BCBSDCInputCore. Dadurch bleibt die
 * öffentliche API stabil, während große Pointer-/Menü-/Profil-Flows in
 * fachliche Dateien getrennt sind.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-profile-router.js");
  const Names = global.BCBSDCPlayerNames || null;
  const visibleName = (value) => Names?.displayName?.(value, "Grower") || String(value || "Grower").replace(/\s*#\s*\d{4,8}\s*$/, "").trim() || "Grower";
  const visibleProfileName = (profile) => Names?.profileName?.(profile, "Grower") || visibleName(profile?.playerName || profile?.displayName || "Grower");
  const profileTag = (profile) => Names?.profileTag?.(profile, "0000") || String(profile?.playerTag || profile?.tag || "0000").replace(/[^\d]/g, "").slice(0, 4).padStart(4, "0");

  function profileLoginIdentifier(profile) {
    if (!profile) return "";
    const name = visibleProfileName(profile);
    const tag = profileTag(profile);
    return `${name}#${tag}`;
  }

  function isPasswordProtectedProfile(profile) {
    return !!(profile && (profile.linked === true || profile.protected === true || profile.passwordProtected === true || profile.guest === false || !!profile.accountId || !!profile.accountPublicId || profile.remoteOnly === true || global.PlayerProfile?.isProfileProtected?.(profile)));
  }

  async function refreshServerProtectionState(profile) {
    if (!profile?.playerId || !global.BCBSDC_API?.loadPublicProfile) return false;
    try {
      const res = await global.BCBSDC_API.loadPublicProfile(profile.playerId);
      const remote = res?.profile || null;
      const protectedRemote = !!(remote && (remote.linked === true || remote.guest === false || !!remote.accountId || !!remote.accountPublicId));
      if (protectedRemote) {
        const merged = { ...profile, ...remote, linked: true, protected: true, guest: false };
        global.PlayerProfile?.markProfileProtected?.(merged);
        global.PlayerProfile?.updateFromServer?.(profile.playerId, merged);
        return true;
      }
    } catch (err) {
      global.BCBSDCConsole?.warn?.("[PROFILE] protection lookup failed", err);
    }
    return false;
  }

  function hasUnlockedSessionForProfile(profile) {
    return !!(profile?.playerId && global.BCBSDC_API?.hasAuthenticatedSessionForPlayer?.(profile.playerId));
  }


  function captureReturnContext(app) {
    app = app || core.app || {};
    const scene = app.scene || Scenes.SUBMENU;
    return {
      scene,
      menu: {
        selectedMain: app.menu?.selectedMain || "play",
        activeSubmenu: app.menu?.activeSubmenu || app.menu?.selectedMain || "play",
        selectedSub: app.menu?.selectedSub || ""
      }
    };
  }

  function restoreReturnContext(app, fallbackMain = "play") {
    app = app || core.app || {};
    const returnContext = app.profileReturnContext || app.profileStatsReturnContext || null;
    const fallback = String(fallbackMain || "play");
    app.publicProfileView = null;
    app.publicProfileLoading = false;
    app.publicProfileReturnScene = "";
    app.scene = returnContext?.scene || Scenes.SUBMENU;
    app.menu = app.menu || {};
    if (returnContext?.menu) {
      app.menu.selectedMain = returnContext.menu.selectedMain || fallback;
      app.menu.activeSubmenu = returnContext.menu.activeSubmenu || app.menu.selectedMain || fallback;
      app.menu.selectedSub = returnContext.menu.selectedSub || "";
    } else {
      app.menu.selectedMain = fallback;
      app.menu.activeSubmenu = fallback;
      app.menu.selectedSub = "";
    }
    app.profileReturnContext = null;
    app.profileStatsReturnContext = null;
    if (app.scene === Scenes.TITLE && app.menu.selectedMain === "scores") core.ensureHallOfFlameLoad?.(false);
    if (app.scene === Scenes.TITLE && app.menu.selectedMain === "credits") core.refreshRuntimeStatus?.();
    core.relayoutUI();
    return true;
  }


  core.define("resetAccountDialog", function resetAccountDialog(mode = "") {
      core.app.accountDialog = {
        mode,
        email: "",
        password: "",
        identifier: "",
        code: "",
        captchaId: "",
        captchaAnswer: "",
        captchaQuestion: "",
        captchaImageUrl: "",
        captchaImage: null,
        captchaLoaded: false,
        message: "",
        error: "",
        pending: false,
        resendAt: 0,
        bindPlayerId: core.app.selectedProfile?.playerId || core.app.profile?.playerId || "",
        bindMethod: "player_password"
      };
      core.app.accountInputActive = mode === "login" ? "identifier" : "password";
      if (mode === "bind") core.loadAccountCaptcha?.();
    
  });


  core.define("loadAccountCaptcha", async function loadAccountCaptcha() {
      const dialog = core.app.accountDialog || (core.app.accountDialog = {});
      dialog.captchaAnswer = "";
      dialog.captchaLoaded = false;
      dialog.captchaQuestion = "Captcha wird geladen...";
      try {
        const res = await BCBSDC_API.captchaNew?.("account_auth");
        if (!res?.ok || !res.captchaId) throw new Error(res?.error || "Captcha nicht verfügbar");
        dialog.captchaId = res.captchaId;
        dialog.captchaQuestion = res.question || "Captcha beantworten";
        dialog.captchaImageUrl = res.renderUrl || BCBSDC_API.captchaRenderUrl?.(res.captchaId) || "";
        const img = new Image();
        img.onload = () => { dialog.captchaLoaded = true; core.relayoutUI?.(); };
        img.onerror = () => { dialog.captchaLoaded = false; };
        img.src = dialog.captchaImageUrl;
        dialog.captchaImage = img;
        core.syncAccountDomInputs?.(core.app, core.renderer);
      } catch (err) {
        dialog.captchaId = "";
        dialog.captchaQuestion = "Captcha konnte nicht geladen werden.";
        dialog.error = err?.message || "Captcha konnte nicht geladen werden.";
      }
  });

  core.define("requireAccountCaptcha", function requireAccountCaptcha(dialog) {
      dialog = dialog || core.app.accountDialog || {};
      if (!dialog.captchaId) return "Captcha neu laden.";
      if (!String(dialog.captchaAnswer || "").trim()) return "Captcha beantworten.";
      return "";
  });

  core.define("validateAccountPassword", function validateAccountPassword(password) {
      const value = String(password || "");
      if (value.length < 8) return "Passwort braucht mindestens 8 Zeichen.";
      if (!/[A-ZÄÖÜ]/.test(value)) return "Passwort braucht mindestens 1 Großbuchstaben.";
      if (!/[a-zäöüß]/.test(value)) return "Passwort braucht mindestens 1 Kleinbuchstaben.";
      if (!/[0-9]/.test(value)) return "Passwort braucht mindestens 1 Zahl.";
      if (!/[^A-Za-z0-9ÄÖÜäöüß]/.test(value)) return "Passwort braucht mindestens 1 Sonderzeichen.";
      return "";
    
  });

  core.define("validEmail", function validEmail(email) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
    
  });

  core.define("setAccountError", function setAccountError(message) {
      core.app.accountDialog = core.app.accountDialog || {};
      core.app.accountDialog.error = String(message || "Fehler.");
      core.app.accountDialog.message = "";
    
  });

  core.define("setAccountMessage", function setAccountMessage(message) {
      core.app.accountDialog = core.app.accountDialog || {};
      core.app.accountDialog.message = String(message || "");
      core.app.accountDialog.error = "";
    
  });

  core.define("isPasswordProtectedProfile", isPasswordProtectedProfile);
  core.define("hasUnlockedSessionForProfile", hasUnlockedSessionForProfile);
  core.define("captureProfileReturnContext", captureReturnContext);
  core.define("restoreProfileReturnContext", restoreReturnContext);

  core.define("openPasswordLoginForProfile", function openPasswordLoginForProfile(profile, message = "Passwortgeschütztes Profil. Bitte einloggen.") {
      if (!profile?.playerId) return false;
      core.app.selectedProfile = profile;
      core.resetAccountDialog("login");
      core.app.accountDialog.identifier = profileLoginIdentifier(profile);
      core.app.accountDialog.message = message;
      core.app.accountDialog.error = "";
      core.app.scene = Scenes.PROFILE_LOGIN;
      core.app.accountInputActive = "password";
      core.relayoutUI();
      core.activateAccountDomField?.("password", { focus: true });
      return true;
    
  });

  core.define("startRemoteProfile", async function startRemoteProfile(serverProfile, renderer) {
      if (!serverProfile?.playerId) {
        core.setAccountError("Serverprofil fehlt.");
        return;
      }

      const remoteProfile = {
        ...serverProfile,
        playerName: visibleName(serverProfile.playerName || serverProfile.name || serverProfile.displayName || "Grower"),
        playerTag: profileTag(serverProfile),
        displayName: visibleName(serverProfile.displayName || serverProfile.playerName || "Grower"),
        nameDetail: Names?.nameDetail?.(serverProfile) || `#${profileTag(serverProfile)}`,
        remoteOnly: true,
        linked: true,
        guest: false
      };

      core.app.selectedProfile = remoteProfile;
      Player.setProfile(remoteProfile);
      Player.applyServerData?.(serverProfile);
      core.app.player = Player.get();
      core.app.profile = remoteProfile;

      if (core.app.pendingGameMode === "profile") {
        core.openProfileStats(core.app, renderer);
        return;
      }

      core.app.profileReturnContext = null;
      const requestedMode = core.app.pendingGameMode || "arcade";
      if (window.BCBSDCArcadeModes?.isArcadeFamilyMode?.(requestedMode)) {
        window.BCBSDCArcadeModes.prepareAppForMode(core.app, requestedMode);
      } else {
        core.app.gameMode = requestedMode;
      }

      if (core.app.gameMode === "campaign") {
        core.openCampaignMain(core.app);
        return;
      }

      if (String(core.app.gameMode || requestedMode || "").startsWith("daily_")) {
        const dailyMode = String(core.app.gameMode || requestedMode).replace("daily_", "");
        window.BudDaily?.open?.(core.app, dailyMode);
        core.relayoutUI();
        return;
      }

      core.app.scene = Scenes.GAME;
      core.app.gameplayStarted = false;
      Systems.resetRun(core.app);

      if (core.app.gameMode === "daily_drop_control") {
        const d = new Date();
        const dayKey = d.toISOString().slice(0, 10);
        core.app.run.dailyMode = true;
        core.app.run.dailySeed = `daily-drop-${dayKey}`;
        core.app.run.dailyLabel = dayKey;
      }

      core.app.input.targetX = core.app.net.x;
      core.app.state.pointerX = core.app.net.x;
      core.app.input.velocity = 0;

      core.relayoutUI();
      core.playLevelParallaxIntroIfNeeded();
      return true;
    
  });

  core.define("startBindNow", async function startBindNow() {
      const dialog = core.app.accountDialog || {};
      const bindMethod = dialog.bindMethod === "email_password" ? "email_password" : "player_password";
      const email = String(dialog.email || "").trim();
      const password = String(dialog.password || "");
      if (bindMethod === "email_password" && !core.validEmail(email)) {
        core.setAccountError("Bitte gültige E-Mail eingeben oder PLAYER#TAG + PASS wählen.");
        return;
      }
      const passwordError = core.validateAccountPassword(password);
      if (passwordError) {
        core.setAccountError(passwordError);
        return;
      }
      const captchaError = core.requireAccountCaptcha(dialog);
      if (captchaError) {
        core.setAccountError(captchaError);
        return;
      }
      const profile = core.app.selectedProfile || core.app.profile || PlayerProfile.getActiveProfile?.();
      if (!profile?.playerId) {
        core.setAccountError("Kein lokales Profil zum Binden gewählt.");
        return;
      }
      dialog.pending = true;
      dialog.error = "";
      dialog.message = bindMethod === "email_password" ? "Sende Aktivierungscode..." : "Binde Playername#Tag...";
      core.relayoutUI();
      const res = await BCBSDC_API.bindAccountStart({
        playerId: profile.playerId,
        playerName: profile.playerName || profile.name || "Grower",
        playerTag: profile.playerTag || profile.tag || "0000",
        bindMethod,
        email: bindMethod === "email_password" ? email : "",
        password,
        captchaId: dialog.captchaId,
        captchaAnswer: dialog.captchaAnswer
      });
      dialog.pending = false;
      if (!res?.ok) {
        core.setAccountError(res?.error || "Bind fehlgeschlagen.");
        core.loadAccountCaptcha?.();
        return;
      }
      if (res.profile?.playerId) {
        const secureProfile = { ...profile, ...res.profile, linked: res.profile.linked === true || bindMethod === "player_password", protected: res.profile.linked === true || bindMethod === "player_password", guest: bindMethod === "player_password" ? false : res.profile.guest };
        if (secureProfile.linked || secureProfile.protected) PlayerProfile.markProfileProtected?.(secureProfile);
        PlayerProfile.updateFromServer?.(profile.playerId, secureProfile);
        core.app.selectedProfile = PlayerProfile.getProfile?.(secureProfile.playerId) || secureProfile;
        core.app.profile = core.app.selectedProfile;
      }
      if (res.session || res.sessionJwt || res.passwordOnly || res.bindMethod === "player_password") {
        if (res.profile) {
          Player.setProfile(core.app.selectedProfile);
          Player.applyServerData?.(res.profile);
          core.app.player = Player.get();
        }
        core.app.accountDialog = { ...dialog, bindMethod, message: "Playername#Tag wurde mit Passwort gebunden.", error: "", pending: false };
        core.app.scene = Scenes.PROFILE_CONFIRM;
        core.relayoutUI();
        return;
      }
      core.app.accountDialog = {
        ...dialog,
        mode: "bind_code",
        bindMethod,
        email,
        password,
        code: "",
        resendAt: Date.now() + 60000,
        message: res.devActivationCode ? `DEV CODE: ${res.devActivationCode}` : "Code wurde gesendet. Bitte E-Mail prüfen.",
        error: "",
        pending: false,
        bindPlayerId: res.profile?.playerId || profile.playerId
      };
      core.app.accountInputActive = "code";
      core.app.scene = Scenes.PROFILE_BIND_CODE;
      core.relayoutUI();
    
  });

  core.define("verifyBindCode", async function verifyBindCode() {
      const dialog = core.app.accountDialog || {};
      const code = String(dialog.code || "").replace(/\D/g, "").slice(0, 7);
      if (code.length !== 7) {
        core.setAccountError("Der Code muss 7-stellig sein.");
        return;
      }
      dialog.pending = true;
      dialog.error = "";
      dialog.message = "Prüfe Code...";
      const res = await BCBSDC_API.bindAccountVerify({
        playerId: dialog.bindPlayerId || core.app.selectedProfile?.playerId || "",
        email: dialog.email,
        code
      });
      dialog.pending = false;
      if (!res?.ok || !res.profile) {
        core.setAccountError(res?.error || "Code ungültig.");
        return;
      }
      const oldId = dialog.bindPlayerId || core.app.selectedProfile?.playerId || res.profile.playerId;
      const secureProfile = { ...res.profile, linked: true, protected: true, guest: false };
      PlayerProfile.markProfileProtected?.(secureProfile);
      PlayerProfile.updateFromServer?.(oldId, secureProfile);
      core.app.selectedProfile = PlayerProfile.getProfile?.(secureProfile.playerId) || secureProfile;
      Player.setProfile(core.app.selectedProfile);
      Player.applyServerData?.(res.profile);
      core.app.player = Player.get();
      core.app.profile = core.app.selectedProfile;
      core.app.accountDialog = { ...dialog, message: "Willkommen, Resident Player!", error: "", pending: false };
      core.app.scene = Scenes.PROFILE_CONFIRM;
      core.relayoutUI();
    
  });

  core.define("resendBindCode", async function resendBindCode() {
      const dialog = core.app.accountDialog || {};
      if ((dialog.resendAt || 0) > Date.now()) return;
      core.app.scene = Scenes.PROFILE_BIND;
      core.app.accountInputActive = "password";
      await core.startBindNow();
    
  });

  core.define("loginAccountNow", async function loginAccountNow(renderer) {
      const dialog = core.app.accountDialog || {};
      const identifier = String(dialog.identifier || "").trim();
      const password = String(dialog.password || "");
      if (identifier.length < 3) {
        core.setAccountError("Name oder E-Mail eingeben.");
        return;
      }
      if (!password) {
        core.setAccountError("Passwort eingeben.");
        return;
      }
      if (dialog.pending) return;
      dialog.pending = true;
      dialog.error = "";
      dialog.message = "Login läuft...";
      let res = null;
      try {
        if (!global.BCBSDC_API?.loginAccount) {
          throw new Error("Login-API nicht geladen.");
        }
        res = await global.BCBSDC_API.loginAccount({ identifier, password });
      } catch (err) {
        core.setAccountError(err?.message || "Login fehlgeschlagen.");
        return;
      } finally {
        dialog.pending = false;
      }
      if (!res?.ok || !res.profile) {
        core.setAccountError(res?.error || res?.message || "Login fehlgeschlagen.");
        return;
      }
      core.setAccountMessage("Login erfolgreich. Lade Profil...");
      const secureProfile = { ...res.profile, linked: true, protected: true, guest: false };
      PlayerProfile.markProfileProtected?.(secureProfile);
      PlayerProfile.updateFromServer?.(secureProfile.playerId, secureProfile);
      await core.startRemoteProfile(secureProfile, renderer);
    
  });

  core.define("openProfileStats", function openProfileStats(app, renderer) {
      app = app || core.app;
      if (!app.profileReturnContext && !app.profileStatsReturnContext && app.scene !== Scenes.PROFILE_STATS && app.scene !== Scenes.PROFILE_MESSAGES) {
        app.profileStatsReturnContext = captureReturnContext(app);
      }
      app.scene = Scenes.PROFILE_STATS;
      app.menu = app.menu || {};
      // Do not destroy the stored return menu. These values only mark the
      // active profile overlay; Back/Close restores the exact previous screen.
      app.menu.selectedMain = "profile_stats";
      app.menu.activeSubmenu = "";
      app.menu.selectedSub = "profile";
      core.relayoutUI();
    
  });


  core.define("logoutActiveProfile", async function logoutActiveProfile(app) {
      app = app || core.app;
      const active = app?.profile || app?.selectedProfile || window.Player?.get?.() || null;
      app.accountDialog = app.accountDialog || {};
      app.accountDialog.pending = true;
      app.accountDialog.message = "Logout läuft...";
      app.accountDialog.error = "";
      core.relayoutUI?.();

      let logoutResult = null;
      try {
        logoutResult = await window.BCBSDC_API?.logoutAccount?.({
          playerId: active?.playerId || "",
          accountId: active?.accountId || active?.accountPublicId || ""
        });
      } catch (err) {
        logoutResult = { ok: false, offline: true, error: err?.message || "Logout request failed" };
        window.BCBSDCConsole?.warn?.("[PROFILE] logout request failed; clearing local session anyway", err);
      }

      try { PlayerProfile.clearActiveProfile?.(); } catch (_) {}
      try { Player.clear?.(); } catch (_) {}
      app.profile = null;
      app.selectedProfile = null;
      app.player = null;
      app.publicProfileView = null;
      app.publicProfileLoading = false;
      app.socialView = null;
      app.socialToast = "";
      app.pendingGameMode = "profile";
      app.profileReturnContext = { scene: Scenes.SUBMENU, menu: { selectedMain: "play", activeSubmenu: "play", selectedSub: "" } };
      app.profiles = PlayerProfile.loadProfiles?.() || [];
      app.scene = Scenes.PROFILE_SELECT;
      app.menu = app.menu || {};
      app.menu.selectedMain = "play";
      app.menu.activeSubmenu = "play";
      app.menu.selectedSub = "";
      app.accountDialog = {
        mode: "",
        email: "",
        password: "",
        identifier: "",
        code: "",
        captchaId: "",
        captchaAnswer: "",
        captchaQuestion: "",
        captchaImageUrl: "",
        captchaImage: null,
        captchaLoaded: false,
        message: logoutResult?.offline ? "Lokal abgemeldet; Server wird beim nächsten Kontakt aktualisiert." : "Abgemeldet.",
        error: "",
        pending: false,
        resendAt: 0,
        bindPlayerId: ""
      };
      core.hideAccountDomInputs?.();
      core.relayoutUI();
      core.setProfileCreateInputFocus?.(false);
      return true;
  });

  core.define("openPlayerProfileEntry", function openPlayerProfileEntry(app, renderer) {
      const activeProfile = app?.profile || null;
      if (activeProfile?.playerId) {
        if (!app.profileReturnContext && !app.profileStatsReturnContext) {
          app.profileStatsReturnContext = captureReturnContext(app);
        }
        app.pendingGameMode = "profile";
        if (isPasswordProtectedProfile(activeProfile) && !hasUnlockedSessionForProfile(activeProfile)) {
          return core.openPasswordLoginForProfile(activeProfile, "Session abgelaufen oder nicht aktiv. Passwort eingeben.");
        }
        app.selectedProfile = activeProfile;
        app.profile = activeProfile;
        window.Player?.setProfile?.(activeProfile);
        core.openProfileStats(app, renderer || core.renderer);
        return true;
      }
      core.openProfileSelect(app, "profile");
      return true;
    
  });



  function socialRelationFromFriendsPayload(payload, targetId) {
    const id = String(targetId || "").trim();
    if (!id || !payload || typeof payload !== "object") return "none";
    const matches = (list) => Array.isArray(list) && list.some((item) => String(item?.peer?.playerId || item?.playerId || "") === id);
    if (matches(payload.friends)) return "accepted";
    if (matches(payload.outgoing)) return "pending_out";
    if (matches(payload.incoming)) return "pending_in";
    return "none";
  }

  async function refreshPublicProfileRelation(targetId) {
    const id = String(targetId || "").trim();
    if (!id || !window.BCBSDC_API?.loadFriends) return "none";
    const activeId = String(window.Player?.get?.()?.playerId || core.app.profile?.playerId || "");
    if (!activeId || activeId === id) return "self";
    try {
      const res = await window.BCBSDC_API.loadFriends();
      if (!res?.ok) return "none";
      return socialRelationFromFriendsPayload(res, id);
    } catch (err) {
      window.BCBSDCConsole?.warn?.("[SOCIAL] relation lookup failed", err);
      return "none";
    }
  }

  core.define("openPublicPlayerProfile", async function openPublicPlayerProfile(playerId, scoreEntry = null, renderer = null) {
      const id = String(playerId || "").trim();
      if (!id) return false;
      core.app.publicProfileReturnScene = core.app.scene;
      const fallbackProfile = {
        playerId: id,
        playerName: visibleName(scoreEntry?.name || scoreEntry?.displayName || "Grower"),
        displayName: visibleName(scoreEntry?.displayName || scoreEntry?.name || "Grower"),
        level: Number(scoreEntry?.level || 1),
        xp: 0,
        xpNext: 100,
        seeds: 0,
        terps: 0,
        publicView: true,
        socialRelationStatus: "none",
        stats: {
          bestScore: Number(scoreEntry?.score || 0),
          bestCombo: Number(scoreEntry?.combo || 0),
          totalKills: Number(scoreEntry?.kills || 0),
          totalBuds: Number(scoreEntry?.buds || 0),
          totalRuns: Number(scoreEntry?.runs || 0),
          playtimeMs: Number(scoreEntry?.timeMs || 0)
        },
        badges: { unlockedVerified: Array.isArray(scoreEntry?.badges) ? scoreEntry.badges : [] }
      };

      core.app.publicProfileView = fallbackProfile;
      core.app.publicProfileLoading = true;
      core.openProfileStats(core.app, renderer || core.renderer);

      try {
        const api = window.BCBSDC_API;
        if (api?.loadPublicProfile) {
          const res = await api.loadPublicProfile(id);
          if (res?.ok && res.profile) {
            const publicName = visibleProfileName(res.profile);
            core.app.publicProfileView = Object.assign({}, fallbackProfile, res.profile, {
              playerName: publicName,
              displayName: publicName,
              publicView: true,
              stats: Object.assign({}, fallbackProfile.stats || {}, res.profile.stats || {}),
              badges: Object.assign({}, fallbackProfile.badges || {}, res.profile.badges || {})
            });
          }
        }
        const relation = await refreshPublicProfileRelation(id);
        if (core.app.publicProfileView?.playerId === id) {
          core.app.publicProfileView.socialRelationStatus = relation;
        }
      } catch (err) {
        window.BCBSDCConsole?.warn?.("[PROFILE] public profile load failed", err);
      } finally {
        core.app.publicProfileLoading = false;
        core.relayoutUI();
      }
      return true;
    
  });


  core.define("openSocialMessages", async function openSocialMessages(box = "inbox", peerId = "") {
      core.app.socialView = core.app.socialView || {};
      core.app.socialView.box = box === "outbox" || box === "friends" || box === "search" ? box : "inbox";
      core.app.socialView.pending = true;
      core.app.socialView.error = "";
      if (core.app.socialView.box !== "search") {
        core.app.socialView.composePeerId = String(peerId || core.app.publicProfileView?.playerId || "");
      }
      core.app.scene = Scenes.PROFILE_MESSAGES;
      core.relayoutUI();
      try {
        const api = window.BCBSDC_API;
        let res;
        if (core.app.socialView.box === "friends") {
          res = await api?.loadFriends?.();
          if (!res?.ok) throw new Error(res?.error || "Freundesliste nicht verfügbar.");
          core.app.socialView = { ...core.app.socialView, pending: false, error: "", unread: res.unread || 0, friends: res.friends || [], incoming: res.incoming || [], outgoing: res.outgoing || [] };
        } else if (core.app.socialView.box === "search") {
          const query = String(core.app.socialView.searchQuery || peerId || "").trim();
          res = query ? await api?.searchPlayers?.(query, 12) : { ok: true, results: [] };
          if (!res?.ok) throw new Error(res?.error || "Spielersuche nicht verfügbar.");
          core.app.socialView = { ...core.app.socialView, pending: false, error: "", searchQuery: query, searchResults: res.results || [] };
        } else {
          res = await api?.loadMessages?.(core.app.socialView.box, 30);
          if (!res?.ok) throw new Error(res?.error || "Nachrichten nicht verfügbar.");
          core.app.socialView = { ...core.app.socialView, pending: false, error: "", unread: res.unread || 0, messages: res.messages || [] };
        }
      } catch (err) {
        core.app.socialView.pending = false;
        core.app.socialView.error = err?.message || "Social-System nicht erreichbar.";
      }
      core.relayoutUI();
  });


  function sanitizeSocialSearchQuery(value) {
      return String(value || "")
        .replace(/[\r\n\t]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 48);
  }

  core.define("searchSocialPlayers", async function searchSocialPlayers(query = "") {
      const clean = sanitizeSocialSearchQuery(query || core.app.socialView?.searchInput || core.app.socialView?.searchQuery || "");
      core.app.socialView = {
        ...(core.app.socialView || {}),
        box: "search",
        searchInput: clean,
        searchQuery: clean,
        pending: false,
        error: "",
        searchResults: clean ? (core.app.socialView?.searchResults || []) : []
      };
      core.app.scene = Scenes.PROFILE_MESSAGES;
      core.relayoutUI();
      core.activateSocialSearchDomInput?.({ focus: true });
  });

  core.define("submitSocialSearchFromInput", async function submitSocialSearchFromInput(query = "") {
      const inputValue = query || core.socialSearchDomInput?.value || core.app.socialView?.searchInput || core.app.socialView?.searchQuery || "";
      const clean = sanitizeSocialSearchQuery(inputValue);
      core.app.socialView = {
        ...(core.app.socialView || {}),
        box: "search",
        searchInput: clean,
        searchQuery: clean,
        pending: !!clean,
        error: clean ? "" : "Bitte Spielernamen eingeben.",
        searchResults: []
      };
      core.app.scene = Scenes.PROFILE_MESSAGES;
      core.relayoutUI();
      if (!clean) {
        core.activateSocialSearchDomInput?.({ focus: true });
        return;
      }
      await core.openSocialMessages("search", clean);
      core.activateSocialSearchDomInput?.({ focus: false });
  });

  core.define("composeSocialMessage", async function composeSocialMessage(peerId = "") {
      const target = String(peerId || core.app.socialView?.composePeerId || core.app.publicProfileView?.playerId || "").trim();
      if (!target) {
        core.app.socialView = { ...(core.app.socialView || {}), error: "Kein Empfänger gewählt." };
        core.relayoutUI();
        return;
      }
      const body = window.prompt("Nachricht schreiben (BBCode: [b] [i] [u] [code] [quote], keine Links/Anhänge):", "");
      if (body == null) return;
      const text = String(body || "").trim();
      if (!text) return;
      if (/\[(img|attach|file|video|audio|url)\b/i.test(text)) {
        core.app.socialView = { ...(core.app.socialView || {}), error: "Links, Bilder und Anhänge sind im Messaging deaktiviert." };
        core.relayoutUI();
        return;
      }
      core.app.socialView = { ...(core.app.socialView || {}), pending: true, error: "" };
      core.app.scene = Scenes.PROFILE_MESSAGES;
      core.relayoutUI();
      const res = await window.BCBSDC_API?.sendMessage?.(target, text.slice(0, 1000));
      if (!res?.ok) {
        core.app.socialView.pending = false;
        core.app.socialView.error = res?.error || "Nachricht konnte nicht gesendet werden.";
        core.relayoutUI();
        return;
      }
      await core.openSocialMessages("outbox", target);
  });

  core.define("requestSocialFriend", async function requestSocialFriend(peerId = "") {
      const target = String(peerId || core.app.publicProfileView?.playerId || "").trim();
      if (!target) return;
      const current = String(core.app.publicProfileView?.socialRelationStatus || "none").toLowerCase();
      let res;
      if (current === "accepted" || current === "friend" || current === "pending_out" || current === "outgoing") {
        res = await window.BCBSDC_API?.respondFriend?.(target, "cancel");
        core.app.socialToast = res?.ok ? "Friend relation cancelled." : (res?.error || "Friend cancel failed.");
        if (core.app.publicProfileView?.playerId === target) core.app.publicProfileView.socialRelationStatus = "none";
      } else if (current === "pending_in" || current === "incoming") {
        res = await window.BCBSDC_API?.respondFriend?.(target, "accept");
        core.app.socialToast = res?.ok ? "Friend accepted." : (res?.error || "Friend accept failed.");
        if (core.app.publicProfileView?.playerId === target) core.app.publicProfileView.socialRelationStatus = res?.ok ? "accepted" : current;
      } else {
        res = await window.BCBSDC_API?.requestFriend?.(target);
        core.app.socialToast = res?.ok ? "Friend request sent." : (res?.error || "Friend request failed.");
        if (core.app.publicProfileView?.playerId === target) core.app.publicProfileView.socialRelationStatus = res?.ok ? "pending_out" : current;
      }
      core.relayoutUI();
  });

  core.define("cancelSocialFriend", async function cancelSocialFriend(peerId = "") {
      const target = String(peerId || core.app.publicProfileView?.playerId || "").trim();
      if (!target) return;
      const res = await window.BCBSDC_API?.respondFriend?.(target, "cancel");
      core.app.socialToast = res?.ok ? "Friend relation cancelled." : (res?.error || "Friend cancel failed.");
      if (res?.ok && core.app.publicProfileView?.playerId === target) core.app.publicProfileView.socialRelationStatus = "none";
      core.relayoutUI();
  });

  core.define("respondSocialFriend", async function respondSocialFriend(peerId = "", action = "accept") {
      const target = String(peerId || "").trim();
      if (!target) return;
      const res = await window.BCBSDC_API?.respondFriend?.(target, action);
      core.app.socialToast = res?.ok ? `Friend ${action}.` : (res?.error || "Friend update failed.");
      await core.openSocialMessages("friends", target);
  });

  core.define("startWithSelectedProfile", async function startWithSelectedProfile(app, renderer) {
      if (!app.selectedProfile) return false;

      if (app.selectedProfile.remoteOnly) {
        await core.startRemoteProfile(app.selectedProfile, renderer);
        return true;
      }

      const protectedLocal = isPasswordProtectedProfile(app.selectedProfile);
      if (protectedLocal && !hasUnlockedSessionForProfile(app.selectedProfile)) {
        core.openPasswordLoginForProfile(app.selectedProfile, "Dieses Profil ist gebunden. Passwort eingeben.");
        return false;
      }
      if (!protectedLocal && !hasUnlockedSessionForProfile(app.selectedProfile)) {
        const protectedRemote = await refreshServerProtectionState(app.selectedProfile);
        if (protectedRemote) {
          core.openPasswordLoginForProfile(app.selectedProfile, "Passwortgeschütztes Profil. Passwort eingeben.");
          return false;
        }
      }
      global.BCBSDC_API?.touchAuthenticatedSessionActivity?.();

      Player.setProfile(app.selectedProfile);
      const synced = await Player.syncFromServer();
      if (!synced) {
        if (isPasswordProtectedProfile(app.selectedProfile)) {
          core.openPasswordLoginForProfile(app.selectedProfile, "Passwortgeschütztes Profil. Passwort eingeben.");
          return false;
        }
        core.setAccountError?.("Profil konnte nicht verifiziert werden.");
        return false;
      }

      PlayerProfile.setActiveProfile(app.selectedProfile.playerId);

      app.selectedProfile = PlayerProfile.getActiveProfile() || app.selectedProfile;
      app.player = Player.get();
      app.profile = app.selectedProfile;

      if (app.pendingGameMode === "profile") {
        core.openProfileStats(app, renderer);
        return;
      }

      app.profileReturnContext = null;
      const requestedMode = app.pendingGameMode || "arcade";
      if (window.BCBSDCArcadeModes?.isArcadeFamilyMode?.(requestedMode)) {
        window.BCBSDCArcadeModes.prepareAppForMode(app, requestedMode);
      } else {
        app.gameMode = requestedMode;
      }

      if (app.gameMode === "campaign") {
        core.openCampaignMain(app);
        return;
      }

      if (String(app.gameMode || requestedMode || "").startsWith("daily_")) {
        const dailyMode = String(app.gameMode || requestedMode).replace("daily_", "");
        window.BudDaily?.open?.(app, dailyMode);
        core.relayoutUI();
        return;
      }

      app.scene = Scenes.GAME;
      app.gameplayStarted = false;

      Systems.resetRun(app);

      if (app.gameMode === "daily_drop_control") {
        const d = new Date();
        const dayKey = d.toISOString().slice(0, 10);
        app.run.dailyMode = true;
        app.run.dailySeed = `daily-drop-${dayKey}`;
        app.run.dailyLabel = dayKey;
      }

      app.input.targetX = app.net.x;
      app.state.pointerX = app.net.x;
      app.input.velocity = 0;

      core.relayoutUI();
      core.playLevelParallaxIntroIfNeeded();
    
  });

  core.define("isPopupDialogScene", function isPopupDialogScene() {
      return (
        core.app.scene === Scenes.PROFILE_SELECT ||
        core.app.scene === Scenes.PROFILE_CREATE ||
        core.app.scene === Scenes.PROFILE_CONFIRM ||
        core.app.scene === Scenes.PROFILE_BIND ||
        core.app.scene === Scenes.PROFILE_BIND_CODE ||
        core.app.scene === Scenes.PROFILE_LOGIN
      );
    
  });

  core.define("closeProfileFlow", function closeProfileFlow(app, renderer) {
      core.hideAccountDomInputs?.();
      const returnContext = app.profileReturnContext || null;

      app.selectedProfile = null;
      app.profileInputName = "";
      core.setProfileCreateInputFocus(false);

      app.scene = returnContext?.scene || Scenes.SUBMENU;
      app.menu = app.menu || {};

      if (returnContext?.menu) {
        app.menu.selectedMain = returnContext.menu.selectedMain || "play";
        app.menu.activeSubmenu = returnContext.menu.activeSubmenu || app.menu.selectedMain || "play";
        app.menu.selectedSub = returnContext.menu.selectedSub || "";
      } else {
        app.menu.selectedMain = "play";
        app.menu.activeSubmenu = "play";
        app.menu.selectedSub = "";
      }

      app.profileReturnContext = null;

      core.relayoutUI();
    
  });

  core.define("openProfileSelect", function openProfileSelect(app, mode) {
      /**
       * Rücksprung- und Hintergrund-Kontext sichern.
       * Wichtig für Profile-Dialoge als Popup-Layer über PLAY/DAILY usw.
       */
      app.profileReturnContext = {
        scene: app.scene || Scenes.SUBMENU,
        menu: {
          selectedMain: app.menu?.selectedMain || "play",
          activeSubmenu: app.menu?.activeSubmenu || app.menu?.selectedMain || "play",
          selectedSub: app.menu?.selectedSub || ""
        }
      };

      app.pendingGameMode = mode;
      app.profiles = PlayerProfile.loadProfiles();
      app.selectedProfile = null;
      app.profileScrollY = 0;

      app.scene = Scenes.PROFILE_SELECT;
      core.setProfileCreateInputFocus(false);
      core.relayoutUI();
    
  });



  if (typeof window !== "undefined" && !window.__BCBSDC_PROFILE_SESSION_CLEAR_BOUND__) {
    window.__BCBSDC_PROFILE_SESSION_CLEAR_BOUND__ = true;
    window.addEventListener("bcbsdc:session-cleared", (event) => {
      const reason = String(event?.detail?.reason || "");
      if (!["inactive_60m", "expired"].includes(reason)) return;
      const app = core.app || window.BCBSDCAppState || window.app || null;
      if (!app) return;
      try { PlayerProfile.clearActiveProfile?.(); } catch (_) {}
      try { Player.clear?.(); } catch (_) {}
      app.profile = null;
      app.selectedProfile = null;
      app.player = null;
      app.pendingGameMode = app.pendingGameMode || "profile";
      app.accountDialog = {
        mode: "", email: "", password: "", identifier: "", code: "", captchaId: "", captchaAnswer: "",
        captchaQuestion: "", captchaImageUrl: "", captchaImage: null, captchaLoaded: false,
        message: "Aus Sicherheitsgründen nach 60 Minuten Inaktivität abgemeldet.", error: "", pending: false, resendAt: 0, bindPlayerId: ""
      };
      app.profiles = PlayerProfile.loadProfiles?.() || app.profiles || [];
      app.scene = Scenes.PROFILE_SELECT;
      core.hideAccountDomInputs?.();
      core.relayoutUI?.();
    });
  }

})(window);
