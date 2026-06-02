/**
 * data/campaign-data.js
 * -----------------------------------------------------------------------------
 * Kanonisches Campaign-Datenmodul.
 *
 * Hintergrund:
 * Die Phase-2-Datei war nur ein dünner CONFIG-Proxy. Seit Phase 6 stellt dieses
 * Modul strukturierte, normalisierte Lesefunktionen bereit, damit Renderer,
 * Input-Router und Campaign-Mode nicht mehr direkt in CONFIG.CAMPAIGN_UI nach
 * Details wie Chapter-Buttons, Stationsknoten oder Asset-Pfaden graben müssen.
 *
 * Schreibzugriffe bleiben absichtlich außerhalb dieses Moduls. Campaign-Fort-
 * schritt, Unlocks und Run-State gehören weiterhin in Game-/Profile-Services.
 */
(function attachCampaignData(global) {
  "use strict";

  /** Liefert die aktuelle CONFIG-Instanz oder ein leeres Objekt für Smoke-Tests. */
  function config() {
    return global.CONFIG || {};
  }

  /** Sichere Number-Konvertierung mit Fallback, damit Editor-Daten robust bleiben. */
  function number(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  /** Stable Key für stationNodes: chapter1, chapter2, ... */
  function chapterNodeKey(chapterIndex) {
    return `chapter${Math.max(1, Math.floor(number(chapterIndex, 1)))}`;
  }

  /**
   * Ermittelt die Chapter-Konfiguration aus CONFIG.CAMPAIGN_UI.chapters.
   * Der Rückgabewert ist der Originaldatensatz, damit bestehende Renderer keine
   * Kopie synchron halten müssen.
   */
  function getChapter(chapterIndex) {
    const chapters = config().CAMPAIGN_UI?.chapters || [];
    return chapters.find((chapter) => Number(chapter.index) === Number(chapterIndex)) || null;
  }

  /** Liefert die Button-Konfiguration für den Campaign-Hauptscreen. */
  function getChapterButton(chapterIndex) {
    const buttons = config().CAMPAIGN_UI?.chapterButtons || [];
    return buttons.find((button) => Number(button.chapter) === Number(chapterIndex)) || null;
  }

  /**
   * Normalisiert raw stationNodes in ein stabiles Station-Array.
   * - levelIndex zählt nur echte Levelknoten hoch.
   * - specialIndex zählt Geschenk-/Sonderknoten hoch.
   * - absoluteLevel ist für lineare Campaign-Fortschritte vorbereitet.
   */
  function getStations(chapterIndex) {
    const ui = config().CAMPAIGN_UI || {};
    const nodes = ui.stationNodes?.[chapterNodeKey(chapterIndex)] || [];
    let levelIndex = 0;
    let specialIndex = 0;
    return nodes.map((node, index) => {
      const type = node?.type === "special" ? "special" : "level";
      if (type === "special") specialIndex += 1;
      if (type === "level") levelIndex += 1;
      const sequence = type === "special" ? specialIndex : levelIndex;
      return Object.freeze({
        id: `${chapterNodeKey(chapterIndex)}:${type}:${sequence}`,
        chapter: Math.max(1, Math.floor(number(chapterIndex, 1))),
        index,
        type,
        sequence,
        levelIndex: type === "level" ? levelIndex : 0,
        specialIndex: type === "special" ? specialIndex : 0,
        absoluteLevel: type === "level" ? ((Math.max(1, Math.floor(number(chapterIndex, 1))) - 1) * 20 + levelIndex) : 0,
        x: number(node?.x, 0),
        y: number(node?.y, 0),
        r: number(node?.r, 0.03),
        boss: Boolean(node?.boss),
        displayLabel: node?.displayLabel || ""
      });
    });
  }

  /** Findet den ersten Level-Knoten für eine lineare Campaign-Levelnummer. */
  function getStationByAbsoluteLevel(level) {
    const target = Math.max(1, Math.floor(number(level, 1)));
    const chapter = Math.max(1, Math.ceil(target / 20));
    return getStations(chapter).find((station) => station.absoluteLevel === target) || null;
  }

  /** Assetliste für Campaign-Preloading und Smoke-Reports. */
  function getAssetManifest() {
    const ui = config().CAMPAIGN_UI || {};
    const assets = [];
    const add = (key, src) => {
      const value = Array.isArray(src) ? src.filter(Boolean) : String(src || "").trim();
      if (Array.isArray(value) ? value.length : value) assets.push({ key, src: value });
    };
    add("campaign.main", ui.mainImage);
    add("campaign.overlay.top", ui.splitOverlay?.top);
    add("campaign.overlay.center", ui.splitOverlay?.center);
    add("campaign.overlay.bottom", ui.splitOverlay?.bottom);
    (ui.chapterButtons || []).forEach((button) => add(`campaign.button.${button.chapter}`, button.image));
    (ui.chapters || []).forEach((chapter) => add(`campaign.chapter.${chapter.index}`, chapter.image));
    return assets;
  }

  /** Kompakte Statistik für Debug/Docs. */
  function getSummary() {
    const ui = config().CAMPAIGN_UI || {};
    const chapters = ui.chapters || [];
    const stationCounts = chapters.map((chapter) => ({
      chapter: Number(chapter.index || 0),
      stations: getStations(chapter.index).length,
      levels: getStations(chapter.index).filter((station) => station.type === "level").length,
      specials: getStations(chapter.index).filter((station) => station.type === "special").length
    }));
    return Object.freeze({
      enabled: config().CAMPAIGN?.ENABLED !== false,
      startLevel: number(config().CAMPAIGN?.START_LEVEL, 1),
      maxLevel: number(config().CAMPAIGN?.MAX_LEVEL, 100),
      visibleChapterCount: number(ui.visibleChapterCount, chapters.length || 0),
      chapterCount: chapters.length,
      stationCounts,
      assetCount: getAssetManifest().length
    });
  }

  global.BCBSDCCampaignData = Object.freeze({
    get campaign() { return config().CAMPAIGN || {}; },
    get ui() { return config().CAMPAIGN_UI || {}; },
    get bosses() { return config().BOSSES || {}; },
    get chapters() { return config().CAMPAIGN_UI?.chapters || []; },
    get chapterButtons() { return config().CAMPAIGN_UI?.chapterButtons || []; },
    chapterNodeKey,
    getChapter,
    getChapterButton,
    getStations,
    getStationByAbsoluteLevel,
    getAssetManifest,
    getSummary
  });
})(window);
