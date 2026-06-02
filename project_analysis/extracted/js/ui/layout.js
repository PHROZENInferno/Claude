// ui/layout.js - responsive layout + project-rect helpers
(function (global) {
  "use strict";
  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before layout.js");

  Object.assign(UI, {
    /**
       * ---------------------------------------------------------------------------
       * applyDebugLockedRect(target, previous)
       * ---------------------------------------------------------------------------
       * Ãbernimmt x/y/w/h und wichtige Metadaten aus einem vorherigen UI-Objekt,
       * wenn dieses aus project-config.json oder dem Debug-Editor gesperrt wurde.
       * Dadurch zerstÃ¶rt updateLayout() gespeicherte Anpassungen nicht.
       */
      applyDebugLockedRect(target, previous, path = "") {
        if (!target || !previous || !previous.debugLocked) return target;

        // Responsive Core-UI darf nach Resize keine alten absoluten Debug-Locks übernehmen.
        // Genau diese Locks haben Menübuttons/Dialoge auf anderen Displays aus dem Viewport geschoben.
        const key = path || target.path || target.id || "";
        if (this.shouldIgnoreFixedProjectRect(key)) {
          target.debugLocked = false;
          target.debugScaled = false;
          return target;
        }

        // Der Intro-Startbutton wird jedes Layout-Update frisch aus project-config.json
        // proportional skaliert. Alte, bereits skalierte Runtime-Rechtecke duerfen ihn
        // nach einem Resize nicht wieder absolut ueberschreiben.
        if (key === "ui.startButton" && target.debugScaled) return target;

        if (this.applyProjectRelativeRect(target, key, previous)) return target;

        if (Number.isFinite(previous.x)) target.x = previous.x;
        if (Number.isFinite(previous.y)) target.y = previous.y;
        if (Number.isFinite(previous.w)) target.w = previous.w;
        if (Number.isFinite(previous.h)) target.h = previous.h;

        target.debugLocked = true;
        target.debugGenerated = !!previous.debugGenerated;

        if (previous.kind != null) target.kind = previous.kind;
        if (previous.screen != null) target.screen = previous.screen;
        if (previous.skin != null) target.skin = previous.skin;
        if (previous.action != null) target.action = previous.action;
        if (previous.visible != null) target.visible = previous.visible;
        if (previous.enabled != null) target.enabled = previous.enabled;
        if (Number.isFinite(previous.zIndex)) target.zIndex = previous.zIndex;

        return target;
      },
    /**
     * ---------------------------------------------------------------------------
     * getConfig()
     * ---------------------------------------------------------------------------
     * Holt CONFIG sicher ab.
     *
     * Wichtig:
     * Wenn CONFIG.MENU fehlt, wird eine klare Warnung ausgegeben.
     * Dadurch sieht man sofort, ob die Script-Reihenfolge oder die Config-Struktur
     * falsch ist.
     */
    getConfig() {
      const cfg = window.CONFIG || null;

      if (!cfg) {
        window.BCBSDCConsole.warn("[UI] window.CONFIG fehlt. Prüfe Script-Reihenfolge: config.js muss vor ui.js geladen werden.");
      }

      if (cfg && !cfg.MENU) {
        window.BCBSDCConsole.warn("[UI] CONFIG.MENU fehlt. Prüfe config.js: MENU muss direkt in CONFIG liegen.");
      }

      if (cfg?.MENU && !cfg.MENU.submenus) {
        window.BCBSDCConsole.warn("[UI] CONFIG.MENU.submenus fehlt. Untermenüs können nicht aus Config gebaut werden.");
      }

      return {
        ui: cfg?.UI_LAYOUT || {},
        menu: cfg?.MENU || {}
      };
    },
    /**
     * ---------------------------------------------------------------------------
     * getSafeAreaInsets(app)
     * ---------------------------------------------------------------------------
     * Liefert die aktuell vom Mobile-Fullscreen-Modul gemessenen Safe-Area-Inset-
     * Werte. Canvas bleibt fullscreen; UI/HUD/Hitboxen werden innerhalb der
     * sicheren Inhaltsfläche positioniert.
     */
    getSafeAreaInsets(app) {
      const mfSafe = window.BCBSDCMobileFullscreen?.getSafeArea?.() || null;
      const appSafe = app?.device?.safeArea || app?.safeArea || null;
      const pick = (key) => {
        const value = Number(mfSafe?.[key] ?? appSafe?.[key] ?? app?.device?.[`safeArea${key[0].toUpperCase()}${key.slice(1)}`] ?? 0);
        return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
      };
      return {
        top: pick("top"),
        right: pick("right"),
        bottom: pick("bottom"),
        left: pick("left")
      };
    },

    getSafeLayoutRect(width, height, app) {
      const safe = this.getSafeAreaInsets(app);
      const w = Math.max(1, Math.round(Number(width) || 1));
      const h = Math.max(1, Math.round(Number(height) || 1));
      const x = Math.min(w - 1, safe.left);
      const y = Math.min(h - 1, safe.top);
      const right = Math.min(w - 1, safe.right);
      const bottom = Math.min(h - 1, safe.bottom);
      return {
        x,
        y,
        w: Math.max(1, w - x - right),
        h: Math.max(1, h - y - bottom),
        safe
      };
    },

    /**
       * ---------------------------------------------------------------------------
       * getFixedProjectLayoutRect(path)
       * ---------------------------------------------------------------------------
       * Liefert fest gespeicherte UI-Positionen aus project-config.json.
       * Diese Werte haben Vorrang vor responsiven Fallback-Berechnungen.
       */
      getFixedProjectLayoutRect(path) {
        const layout = window.BCBSDC_PROJECT_CONFIG?.layout || {};
        const key = this.normalizeUiPath(path);
        let rect = layout[String(path || "")] || null;
        if (!rect && key) {
          const matchKey = Object.keys(layout).find((k) => this.normalizeUiPath(k) === key);
          if (matchKey) rect = layout[matchKey];
        }

        if (!rect) return null;
        if (!Number.isFinite(Number(rect.x)) || !Number.isFinite(Number(rect.y))) return null;
        if (!Number.isFinite(Number(rect.w)) || !Number.isFinite(Number(rect.h))) return null;

        return {
          x: Math.round(Number(rect.x)),
          y: Math.round(Number(rect.y)),
          w: Math.round(Number(rect.w)),
          h: Math.round(Number(rect.h)),
          rx: Number(rect.rx),
          ry: Number(rect.ry),
          rw: Number(rect.rw),
          rh: Number(rect.rh),
          anchor: rect.anchor || "",
          reference: rect.reference || "",
          debugLocked: !!rect.debugLocked
        };
      },
    normalizeUiPath(path) {
        return String(path || "").trim().toLowerCase();
      },
    /**
       * ---------------------------------------------------------------------------
       * getResponsiveProjectDesignSize()
       * ---------------------------------------------------------------------------
       * Ermittelt die Design-Auflösung für alte Debug-/Project-Rects.
       *
       * Wichtig:
       * Die aktuelle Project-Config enthält baseWidth/baseHeight = 900x600, aber
       * gespeicherte UI-Koordinaten bis ca. x=3120/y=1200. Deshalb wird hier aus
       * den vorhandenen Layoutwerten eine realistische Designfläche abgeleitet.
       */
      getResponsiveProjectDesignSize() {
        const project = window.BCBSDC_PROJECT_CONFIG || {};
        const game = project.game || {};
        const layout = project.layout || {};

        let designW = Number(game.designWidth || game.editorWidth || game.viewportWidth || game.baseWidth || 0);
        let designH = Number(game.designHeight || game.editorHeight || game.viewportHeight || game.baseHeight || 0);

        let maxRight = 0;
        let maxBottom = 0;

        Object.values(layout).forEach((rect) => {
          if (!rect) return;
          const x = Number(rect.x);
          const y = Number(rect.y);
          const w = Number(rect.w);
          const h = Number(rect.h);
          if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) return;
          if (w <= 0 || h <= 0) return;
          maxRight = Math.max(maxRight, x + w);
          maxBottom = Math.max(maxBottom, y + h);
        });

        if (maxRight > designW * 1.25) designW = maxRight;
        if (maxBottom > designH * 1.25) designH = maxBottom;

        // Häufiger ultrawide Editor-Stand aus der aktuellen Config: 3120x1200.
        if (designW > 2500 && designW < 3300) designW = 3120;
        if (designH > 1050 && designH < 1300) designH = 1200;

        return {
          w: Math.max(1, Math.round(designW || 1920)),
          h: Math.max(1, Math.round(designH || 1080))
        };
      },
    isResponsiveDialogPath(path) {
        const key = this.normalizeUiPath(path);
        return (
          key.startsWith("ui.profile") ||
          key.startsWith("ui.settings") ||
          key.startsWith("ui.tutorialpopup") ||
          key.startsWith("ui.dialogs.campaign:loadout:")
        );
      },
    /**
       * ---------------------------------------------------------------------------
       * shouldIgnoreFixedProjectRect(path)
       * ---------------------------------------------------------------------------
       * Menübuttons werden ab jetzt immer responsiv berechnet.
       * Der Intro-Startbutton darf dagegen aus project-config.json kommen und wird
       * proportional skaliert, weil er explizit im Editor positioniert wurde.
       */
      shouldIgnoreFixedProjectRect(path) {
        const key = String(path || "");
        if (this.isResponsiveDialogPath(key)) return true;
        return (
          key === "ui.backButton" ||
          key === "ui.titleExitButton" ||
          key === "ui.gameStartButton" ||
          key === "ui.profileStatsBack" ||
          key.startsWith("ui.titleButtons.") ||
          key.startsWith("ui.subButtons.") ||
          key.startsWith("ui.dailyButtonRects.") ||
          key.startsWith("ui.dailyHudRects.")
        );
      },
    getProjectAnchorRect(path) {
        const rawKey = String(path || "");
        const key = this.normalizeUiPath(rawKey);
        const ui = this._activeApp?.ui || {};
        const overlay = () => ({ x: 0, y: 0, w: Math.max(1, Number(this._layoutWidth || window.innerWidth || 1)), h: Math.max(1, Number(this._layoutHeight || window.innerHeight || 1)) });
        const profileDialog = ui.profileDialog || ui.profiledialog || overlay();
        const profileStatsDialog = ui.profileStatsDialog || ui.profilestatsdialog || overlay();
        const settingsPanel = ui.settingsPanel || ui.settingspanel || overlay();
        const tutorialDialog = ui.tutorialPopupDialog || ui.tutorialpopupdialog || overlay();
        const campaignLoadoutRoot = ui["dialogs.campaign:loadout:root.rect"] || ui["dialogs.campaign:loadout:root"]?.rect || ui["dialogs.campaign:loadout:root"] || overlay();

        if (key === "ui.profiledialog" || key === "ui.profilestatsdialog" || key === "ui.settingspanel" || key === "ui.tutorialpopupdialog" || key === "ui.dialogs.campaign:loadout:root.rect") return overlay();
        if (key.startsWith("ui.dialogs.campaign:loadout:") && key !== "ui.dialogs.campaign:loadout:root.rect") return campaignLoadoutRoot;
        if (key.startsWith("ui.profile") && key !== "ui.profilestatsback" && key !== "ui.profilestatsdialog" && key !== "ui.profilestatsclose") return profileDialog;
        if (key === "ui.profilestatsclose") return profileStatsDialog;
        if (key === "ui.settingsclose" || key.startsWith("ui.settingcontrolrects.")) return settingsPanel;
        if (key === "ui.tutorialpopupclose" || key === "ui.tutorialpopupscrollarea") return tutorialDialog;
        return null;
      },
    applyProjectRelativeRect(target, path, rect) {
        if (this.isResponsiveDialogPath(path)) return false;
        const anchor = this.getProjectAnchorRect(path);
        if (!target || !rect || !anchor || anchor.w <= 0 || anchor.h <= 0) return false;

        const rx = Number(rect.rx);
        const ry = Number(rect.ry);
        const rw = Number(rect.rw);
        const rh = Number(rect.rh);
        if (!Number.isFinite(rx) || !Number.isFinite(ry)) return false;

        target.x = Math.round(anchor.x + rx * anchor.w);
        target.y = Math.round(anchor.y + ry * anchor.h);
        if (Number.isFinite(rw) && rw > 0) target.w = Math.max(1, Math.round(rw * anchor.w));
        if (Number.isFinite(rh) && rh > 0) target.h = Math.max(1, Math.round(rh * anchor.h));
        target.rx = rx;
        target.ry = ry;
        if (Number.isFinite(rw)) target.rw = rw;
        if (Number.isFinite(rh)) target.rh = rh;
        target.anchor = rect.anchor || "overlay";
        target.reference = rect.reference || "project_relative";
        target.debugLocked = rect.debugLocked !== false;
        target.debugRuntimeEdited = true;
        return true;
      },
    applyFixedProjectRect(target, path) {
        const rect = this.getFixedProjectLayoutRect(path);
        if (!target || !rect) return target;

        if (this.applyProjectRelativeRect(target, path, rect)) return target;

        // 0x0-Locks sind Export-Artefakte und dürfen kein berechnetes Layout killen.
        if (rect.w <= 0 || rect.h <= 0) return target;

        // Haupt-/Submenü/Back bleiben vollständig responsive; Start darf aus Config kommen.
        if (this.shouldIgnoreFixedProjectRect(path)) return target;

        const currentW = Math.max(1, Number(this._layoutWidth || 0));
        const currentH = Math.max(1, Number(this._layoutHeight || 0));
        const design = this.getResponsiveProjectDesignSize();

        const sx = currentW / design.w;
        const sy = currentH / design.h;
        const s = Math.min(sx, sy);

        // Positionen folgen der Fläche; Größen bleiben proportional/uniform.
        target.w = Math.max(1, Math.round(rect.w * s));
        target.h = Math.max(1, Math.round(rect.h * s));
        target.x = Math.round(rect.x * sx);
        target.y = Math.round(rect.y * sy);

        // Exportierte Debug-Positionen duerfen responsive skaliert, aber nicht
        // versehentlich komplett ausserhalb der aktuellen Canvas-Flaeche landen.
        const pad = 8;
        if (Number.isFinite(currentW) && Number.isFinite(currentH)) {
          target.x = Math.max(pad, Math.min(target.x, Math.max(pad, currentW - target.w - pad)));
          target.y = Math.max(pad, Math.min(target.y, Math.max(pad, currentH - target.h - pad)));
        }

        target.debugLocked = rect.debugLocked;
        target.debugScaled = true;
        target.debugDesignWidth = design.w;
        target.debugDesignHeight = design.h;
        return target;
      },
    /**
       * ---------------------------------------------------------------------------
       * updateLayout(width, height, app)
       * ---------------------------------------------------------------------------
       * Orchestriert das responsive Canvas-UI-Layout.
       *
       * Phase 7 trennt die fachlichen Berechnungen:
       * - updateMenuLayout() kommt aus menu-layout.js.
       * - updateCampaignLayout() kommt aus campaign-layout.js.
       * - updateDialogLayout()/updateProfileDialogLayout() kommt aus dialogs.js.
       *
       * layout.js bleibt damit nur noch Core-Fassade und Project-Rect-Helfer.
       */
      updateLayout(width, height, app) {
        width = Math.max(1, Math.round(Number(width) || window.innerWidth || 960));
        height = Math.max(1, Math.round(Number(height) || window.innerHeight || 600));
        this._layoutWidth = width;
        this._layoutHeight = height;
        this._activeApp = app || null;
        this._safeArea = this.getSafeAreaInsets(app);
        this._safeRect = this.getSafeLayoutRect(width, height, app);
        if (app) {
          app.ui ||= {};
          app.ui.safeArea = { ...this._safeArea };
          app.ui.safeRect = { x: this._safeRect.x, y: this._safeRect.y, w: this._safeRect.w, h: this._safeRect.h };
        }

        const context = this.updateMenuLayout?.(width, height, app) || this.getConfig();

        /** Campaign-Layout ist ein separater Extension-Point. */
        this.updateCampaignLayout?.(width, height, app, context);

        /** Dialog-/Profil-/Settings-Layouts werden nach dem Menue synchronisiert. */
        this.updateDialogLayout?.(width, height, app, context);

        window.BCBSDCMobileDialogCheck?.validateOnScreen?.(app, width, height);

        return this;
      }
  });
})(window);
