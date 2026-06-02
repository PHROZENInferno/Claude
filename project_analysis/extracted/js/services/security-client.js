// security module
/**
 * security.js
 * Zentrale Runtime-Absicherung + Debug-Gate
 */

(() => {
  'use strict';

  const HOST_WHITELIST = /^(localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0)$/;

  function isLocalRuntime() {
    const host = String(window.location.hostname || '').toLowerCase();
    const protocol = String(window.location.protocol || '').toLowerCase();

    return protocol === 'file:' || HOST_WHITELIST.test(host);
  }

  function isDebugBuild() {
    return window.BCBSDC_DEBUG === true;
  }

  function isDebugAllowed() {
    const params = new URLSearchParams(window.location.search);

    /**
     * Harte Publish-Sperre:
     * Wenn index.php BCBSDC_DEBUG=false ausgibt, sind Debug-HUD,
     * Debug-Editor, Hotkeys und Projekt-Config-Speichern aus.
     */
    if (!isDebugBuild()) return false;

    /**
     * In einem Debug-Build kann debug=0 gezielt deaktivieren.
     */
    if (params.get("debug") === "0") return false;

    return true;
  }

  function applySecurity(app) {
    if (!app) return;

    // Debug nur erlauben wenn erlaubt
    if (!isDebugAllowed()) {
      app.state.debugMode = false;
    }

    // Hardening Flags
    app.security = {
      debugAllowed: isDebugAllowed(),
      isLocal: isLocalRuntime(),
      timestamp: Date.now()
    };
  }

  window.BudSecurity = Object.freeze({
    applySecurity,
    isDebugAllowed,
    isDebugBuild,
    isLocalRuntime
  });
})();
