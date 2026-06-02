/**
 * input/input-settings-router.js
 * -----------------------------------------------------------------------------
 * Phase 6 Router-Split: Settings-, AV- und Slider-Routing. Dieses Modul registriert szenenspezifische
 * Input-Funktionen am gemeinsamen BCBSDCInputCore. Dadurch bleibt die
 * öffentliche API stabil, während große Pointer-/Menü-/Profil-Flows in
 * fachliche Dateien getrennt sind.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-settings-router.js");

  core.define("isSettingsScreen", function isSettingsScreen() {
      const key = String(core.app?.menu?.selectedMain || "");
      const settingsKey = key === "avsetup" || key === "controls" || key === "gamepad_select";
      if (!settingsKey) return false;
      if (core.app?.scene === Scenes.TITLE) return true;
      return core.app?.scene === Scenes.GAME && !!core.app?.run?.paused && !!core.app?.state?.pauseSettingsOpen;
    
  });

  core.define("setDeepSetting", function setDeepSetting(path, value) {
      const parts = String(path || "").split(".");
      if (parts.length !== 2) return;
      core.app.settings ||= {};
      core.app.settings[parts[0]] ||= {};
      core.app.settings[parts[0]][parts[1]] = value;
      window.BCBSDCSettings?.save?.();
    
  });

  core.define("applySliderFromPointer", function applySliderFromPointer(control, x) {
      if (!control || control.type !== "slider") return false;
      const ratio = Math.max(0, Math.min(1, (x - control.x) / Math.max(1, control.w)));
      const value = control.min + ratio * (control.max - control.min);
      core.setDeepSetting(control.path, Math.round(value * 100) / 100);
      return true;
    
  });

  core.define("findSettingControl", function findSettingControl(x, y) {
      const controls = core.app?.ui?.settingControls || [];
      for (let i = controls.length - 1; i >= 0; i -= 1) {
        const c = controls[i];
        if (core.hitRect(c, x, y)) return c;
      }
      return null;
    
  });


})(window);
