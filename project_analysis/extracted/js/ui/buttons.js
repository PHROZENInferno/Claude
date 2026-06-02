// ui/buttons.js - menu button construction
(function (global) {
  "use strict";
  const UI = global.UI;
  if (!UI) throw new Error("UI must be loaded before buttons.js");

  Object.assign(UI, {
    /**
     * ---------------------------------------------------------------------------
     * toTitleCase(value)
     * ---------------------------------------------------------------------------
     * Wandelt einfache Keys/Labels in TitleCase um.
     *
     * Beispiele:
     * - "arcade"   -> "Arcade"
     * - "ARCADE"   -> "Arcade"
     * - "campaign" -> "Campaign"
     *
     * Wichtig:
     * Diese Funktion ist nur für alte Gate-/Skin-Cache-Keys gedacht.
     */
    toTitleCase(value) {
      const s = String(value || "").trim();

      if (!s) return "";

      return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
    },
    /**
     * ---------------------------------------------------------------------------
     * toLegacyMenuLabel(value)
     * ---------------------------------------------------------------------------
     * Wandelt neue Config-Menükeys zurück auf alte Menülabels.
     *
     * Warum?
     * Alte Button-Skin-Keys können z. B. so aufgebaut sein:
     * - sub:Play:Arcade
     * - sub:Einstellungen:Audio / Video
     *
     * Die neue Menüstruktur nutzt dagegen:
     * - play
     * - settings
     */
    toLegacyMenuLabel(value) {
      const key = this.normalizeMenuKey(value);

      const labels = {
        play: "Play",
        daily: "Daily",
        settings: "Einstellungen",
        shop: "Shop",
        tutorial: "Anleitung",
        scores: "HighScores",
        quit: "Quit Game"
      };

      return labels[key] || this.toTitleCase(key);
    },
    /**
     * ---------------------------------------------------------------------------
     * buildButtonFromEntry()
     * ---------------------------------------------------------------------------
     * Erzeugt eine echte Canvas-Hitbox aus einem Menüeintrag.
     *
     * Wichtig:
     * - id ist die stabile Hitbox-ID für Input/Hover.
     * - gateId ist die bevorzugte Skin-ID aus CONFIG.MENU.
     * - skinKeys enthält neue UND alte Cache-Key-Varianten.
     *
     * Warum so viele skinKeys?
     * Dein altes Gate-System kann Buttons noch unter alten Namen gecacht haben:
     * - sub:Play:Arcade
     * - sub:play:Arcade
     * - sub:play:ARCADE
     * - menu_arcade
     *
     * Der Renderer nimmt später den ersten Cache-Key, der wirklich existiert.
     */
    buildButtonFromEntry(entry, prefix, x, y, w, h, menuKey = "") {
      const key = String(entry?.key || entry?.label || "unknown")
        .trim()
        .toLowerCase();

      const labelKey = String(entry?.labelKey || entry?.i18nKey || (key ? `menu.${key}.label` : "")).trim();
      const fallbackLabel = String(entry?.fallbackLabel || entry?.defaultLabel || entry?.baseLabel || entry?.label || key.toUpperCase()).trim();
      const label = String(global.BCBSDCLanguage?.t?.(labelKey, fallbackLabel) || fallbackLabel || key.toUpperCase()).trim();
      const skinLabel = String(fallbackLabel || entry?.label || key.toUpperCase()).trim();
      const descriptionKey = String(entry?.descriptionKey || "").trim();
      const fallbackDescription = String(entry?.fallbackDescription || entry?.description || "").trim();
      const description = descriptionKey
        ? String(global.BCBSDCLanguage?.t?.(descriptionKey, fallbackDescription) || fallbackDescription).trim()
        : String(entry?.description || "").trim();
      const tooltipKey = String(entry?.tooltipKey || (descriptionKey ? descriptionKey.replace(/\.description$/, ".tooltip") : "")).trim();
      const fallbackTooltip = String(entry?.fallbackTooltip || entry?.tooltip || fallbackDescription || description || "").trim();
      const tooltip = tooltipKey
        ? String(global.BCBSDCLanguage?.t?.(tooltipKey, fallbackTooltip) || fallbackTooltip).trim()
        : fallbackTooltip;
      const gateId = entry?.gateId || `${prefix}_${key}`;
      const target = entry?.target || key;

      /**
       * Normalisierte Varianten für Cache-Kompatibilität.
       */
      const normalizedMenuKey = this.normalizeMenuKey(menuKey);
      const legacyMenuLabel = this.toLegacyMenuLabel(menuKey);

      const titleKey = this.toTitleCase(key);
      const titleLabel = this.toTitleCase(skinLabel);

      /**
       * Beispiel:
       * key: "arcade"
       * label: "ARCADE"
       *
       * Varianten:
       * - arcade
       * - ARCADE
       * - Arcade
       */
      const keyVariants = [
        key,
        skinLabel,
        titleKey,
        titleLabel,
        skinLabel.toLowerCase()
      ].filter(Boolean);

      const skinKeys = [];

      /**
       * Primäre moderne IDs.
       */
      skinKeys.push(gateId);
      skinKeys.push(`${prefix}:${key}`);
      skinKeys.push(`${prefix}:${label}`);
      skinKeys.push(`${prefix}:${titleKey}`);
      skinKeys.push(`${prefix}_${key}`);

      /**
       * Menübezogene IDs.
       *
       * Beispiel neu:
       * - sub:play:arcade
       * - sub:play:ARCADE
       * - sub:play:Arcade
       *
       * Beispiel legacy:
       * - sub:Play:arcade
       * - sub:Play:ARCADE
       * - sub:Play:Arcade
       */
      if (normalizedMenuKey) {
        for (const variant of keyVariants) {
          skinKeys.push(`${prefix}:${normalizedMenuKey}:${variant}`);
        }
      }

      if (legacyMenuLabel) {
        for (const variant of keyVariants) {
          skinKeys.push(`${prefix}:${legacyMenuLabel}:${variant}`);
        }
      }

      /**
       * Spezielle Play-Fallbacks, weil Play-Menü aktuell der kritische Fall ist.
       */
      if (prefix === "sub") {
        for (const variant of keyVariants) {
          skinKeys.push(`sub:play:${variant}`);
          skinKeys.push(`sub:Play:${variant}`);
        }
      }

      /**
       * Häufige Gate-/Asset-Key-Varianten.
       */
      skinKeys.push(`menu_${key}`);
      skinKeys.push(`${prefix}_${key}`);
      skinKeys.push(key);
      skinKeys.push(label);
      skinKeys.push(titleKey);

      return {
        id: `${prefix}:${key}`,
        key,
        menuKey: normalizedMenuKey,

        gateId,
        label,
        labelKey,
        fallbackLabel,
        description,
        descriptionKey,
        fallbackDescription,
        tooltip,
        tooltipKey,
        fallbackTooltip,
        target,

        /**
         * Doppelte Einträge entfernen.
         */
        skinKeys: [...new Set(skinKeys.filter(Boolean))],

        /**
         * Debugfelder.
         * Renderer schreibt hier später rein, was tatsächlich getroffen wurde.
         */
        lastResolvedGateId: "",
        lastTriedGateIds: [],

        x,
        y,
        w,
        h
      };
    }
  });
})(window);
