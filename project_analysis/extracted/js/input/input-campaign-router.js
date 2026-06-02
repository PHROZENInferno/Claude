/**
 * input/input-campaign-router.js
 * -----------------------------------------------------------------------------
 * Phase 6 Router-Split: Campaign-Karte, Chapter-Auswahl und Loadout-Start. Dieses Modul registriert szenenspezifische
 * Input-Funktionen am gemeinsamen BCBSDCInputCore. Dadurch bleibt die
 * öffentliche API stabil, während große Pointer-/Menü-/Profil-Flows in
 * fachliche Dateien getrennt sind.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-campaign-router.js");

  core.define("getCampaignProgressLevel", function getCampaignProgressLevel(app) {
      const progress = app?.profile?.progress || app?.player?.progress || window.Player?.get?.()?.progress || {};
      const raw = Number(progress.campaignLevel || app?.campaignLevel || 1);
      const maxMission = Math.max(1, Math.floor(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130)));
      return Math.max(1, Math.min(maxMission, Math.floor(raw || 1)));
    
  });

  core.define("pushCampaignCrtMessage", function pushCampaignCrtMessage(app, text) {
      if (!app) return;
      if (!Array.isArray(app.campaignCrtMessages)) app.campaignCrtMessages = [];
      const msg = String(text || '').trim();
      if (!msg) return;
      app.campaignCrtMessages.push({ text: msg, at: Date.now() });
      if (app.campaignCrtMessages.length > 6) {
        app.campaignCrtMessages.splice(0, app.campaignCrtMessages.length - 6);
      }
    
  });

  core.define("openCampaignMain", function openCampaignMain(app) {
      app.gameMode = "campaign";
      app.scene = Scenes.CAMPAIGN_SELECT;
      app.campaignScreen = "main";
      app.campaignChapterIndex = 0;
      app.campaignLevel = core.getCampaignProgressLevel(app);
      app.gameplayStarted = false;
      app.audioGameplayStarted = false;
      app.ui = app.ui || {};
      app.ui.campaignStationButtons = [];
      core.pushCampaignCrtMessage(app, 'Campaign map online');
      core.relayoutUI();
    
  });

  core.define("openCampaignChapter", function openCampaignChapter(app, chapterIndex) {
      const cfg = window.CONFIG?.CAMPAIGN_UI || {};
      const chapters = cfg.chapters || [];
      const chapter = chapters.find((c) => Number(c.index) === Number(chapterIndex));
      if (!chapter) return false;

      const progressLevel = core.getCampaignProgressLevel(app);
      if (progressLevel < Number(chapter.firstMission || 1)) {
        app.campaignLockedNotice = {
          text: `${chapter.label || `Chapter ${chapter.index}`} ab Mission ${chapter.firstMission} freigeschaltet`,
          until: performance.now() + 1200
        };
        core.pushCampaignCrtMessage(app, `${chapter.label || `Chapter ${chapter.index}`} locked until mission ${chapter.firstMission}`);
        return false;
      }

      app.scene = Scenes.CAMPAIGN_SELECT;
      app.campaignScreen = "chapter";
      app.campaignChapterIndex = Number(chapter.index || 1);
      app.gameMode = "campaign";
      app.gameplayStarted = false;
      app.audioGameplayStarted = false;
      app.ui = app.ui || {};
      app.ui.campaignChapterButtons = [];
      app.campaignLoadout = app.campaignLoadout || {
        weaponSlots: [null, null, null],
        droneSlots: [null, null]
      };
      app.campaignLoadoutPicker = { active: false, type: "", slot: -1 };
      app.campaignPendingMission = 0;
      core.pushCampaignCrtMessage(app, `${chapter.label || `Chapter ${chapter.index}`} linked`);
      core.relayoutUI();
      return true;
    
  });

  core.define("openLoadoutPicker", function openLoadoutPicker(app, type, slot) {
      app.campaignLoadout = app.campaignLoadout || { weaponSlots: [null, null, null], droneSlots: [null, null] };
      app.campaignLoadoutPicker = { active: true, type, slot: Math.max(0, Number(slot) || 0) };
      app.ui ||= {};
      app.ui.activeDialogId = "campaign:loadout:root";
    
  });

  core.define("startCampaignMission", function startCampaignMission(app, mission) {
      const progressLevel = core.getCampaignProgressLevel(app);
      const maxMission = Math.max(1, Math.floor(Number(window.CONFIG?.CAMPAIGN_UI?.totalMissions || 130)));
      const safeMission = Math.max(1, Math.min(maxMission, Math.floor(Number(mission) || 1)));

      if (safeMission > progressLevel) {
        app.campaignLockedNotice = {
          text: `Mission ${safeMission} ist noch gesperrt`,
          until: performance.now() + 1200
        };
        core.pushCampaignCrtMessage(app, `Mission ${safeMission} locked`);
        return false;
      }

      app.profileReturnContext = null;
      app.pendingGameMode = "campaign";
      app.gameMode = "campaign";
      app.campaignLevel = safeMission;
      core.pushCampaignCrtMessage(app, `Mission ${safeMission} armed`);
      app.scene = Scenes.GAME;
      app.gameplayStarted = false;
      app.audioGameplayStarted = false;

      Systems.resetRun(app);
      Systems.configureCampaignRun?.(app);

      app.input.targetX = app.net.x;
      app.state.pointerX = app.net.x;
      app.input.velocity = 0;

      core.relayoutUI();
      core.playLevelParallaxIntroIfNeeded();
      return true;
    
  });


})(window);
