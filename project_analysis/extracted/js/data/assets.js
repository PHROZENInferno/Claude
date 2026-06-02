/**
 * data/assets.js
 * -----------------------------------------------------------------------------
 * Asset-Loader und Asset-Katalog für BudCatcher BudStorm Drop Control.
 *
 * Zuständigkeiten:
 * - Bildpfade normalisieren, ohne absolute CDN-/Data-URLs zu zerstören.
 * - mehrere Fallback-Kandidaten pro Asset testen.
 * - Content.manifest.images als lesbaren Katalog verfügbar machen.
 * - Legacy-API window.Data.loadImages(...) stabil halten.
 *
 * Backend-Aufrufe liegen seit Phase 2/3 in services/api-client.js. Diese Datei
 * enthält bewusst keine API-Kommunikation mehr.
 */

/**
 * Initialisiert das zentrale Asset-Manifest.
 *
 * Das Manifest wurde aus content.js ausgelagert, weil es kein Textinhalt ist,
 * sondern ein Datenkatalog für Preload, adaptive Hintergründe und Asset-Tests.
 * Die Funktionen `pickAspectKey` und `makeBgCandidates` bleiben global über
 * `window.BCBSDC_BG` verfügbar, damit Renderer und Smoke-Tools die bisherige
 * API weiterhin nutzen können.
 */
(function attachContentManifest(){
  const ASPECT_PRESETS = [
    { key: "20x9", ratio: 20 / 9 },
    { key: "16x9", ratio: 16 / 9 },
    { key: "4x3", ratio: 4 / 3 },
    { key: "1x1", ratio: 1 },
    { key: "9x16", ratio: 9 / 16 }
  ];

  function pickAspectKey(width = window.innerWidth || 16, height = window.innerHeight || 9) {
    const safeW = Math.max(1, Number(width) || 16);
    const safeH = Math.max(1, Number(height) || 9);
    const ratio = safeW / safeH;
    let best = ASPECT_PRESETS[0];
    let bestDist = Infinity;
    for (const preset of ASPECT_PRESETS) {
      const dist = Math.abs(preset.ratio - ratio);
      if (dist < bestDist) {
        best = preset;
        bestDist = dist;
      }
    }
    return best.key;
  }

  function makeBgCandidates(kind = "menu", width, height) {
    const aspectKey = pickAspectKey(width, height);
    const prefix = kind === "intro" ? "intro_bg" : "menu_bg";
    const legacyPrefix = kind === "intro" ? "intro-bg" : "menu-bg";
    const dir = "../assets/img/backgnd/";
    const candidates = [
      `${dir}${prefix}_${aspectKey}.png`,
      `${dir}${prefix}_${aspectKey.replace(/x/g, ':')}.png`,
      `${dir}${legacyPrefix}_${aspectKey}.png`,
      `${dir}${legacyPrefix}_${aspectKey.replace(/x/g, ':')}.png`,
      `${dir}${prefix}.png`,
      `${dir}${legacyPrefix}.png`
    ];
    return [...new Set(candidates)];
  }

  window.BCBSDC_BG = Object.assign({}, window.BCBSDC_BG, {
    pickAspectKey,
    makeBgCandidates
  });

  const introCandidates = makeBgCandidates("intro");
  const menuCandidates = makeBgCandidates("menu");

  window.Content = Object.assign({}, window.Content, {
    manifest: {
      images: [
        { key: "fallbackBg", src: CONFIG.FALLBACK_BG },
        { key: "introBg", src: introCandidates },
        { key: "menuBg", src: menuCandidates },
        { key: "modesBg", src: menuCandidates },
        { key: "scoresBg", src: menuCandidates },
        { key: "settingsBg", src: menuCandidates },
        { key: "tutorialBg", src: menuCandidates },
        { key: "shopBg", src: menuCandidates },
        { key: "titleExitSign", src: ["/BCBSDC/assets/img/content/content_exit.png", "assets/img/content/content_exit.png", "../assets/img/content/content_exit.png"] },
        { key: "campaignMain", src: CONFIG.CAMPAIGN_UI.mainImage },
        { key: "campaignTop", src: CONFIG.CAMPAIGN_UI.splitOverlay?.top },
        { key: "campaignCenter", src: CONFIG.CAMPAIGN_UI.splitOverlay?.center },
        { key: "campaignBottom", src: CONFIG.CAMPAIGN_UI.splitOverlay?.bottom },
        { key: "campaignDisplay1", src: CONFIG.CAMPAIGN_UI.messageDisplays?.top?.image },
        { key: "campaignDisplay2", src: CONFIG.CAMPAIGN_UI.messageDisplays?.bottom?.image },
        { key: "campaignButton1", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[0]?.image },
        { key: "campaignButton2", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[1]?.image },
        { key: "campaignButton3", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[2]?.image },
        { key: "campaignButton4", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[3]?.image },
        { key: "campaignButton5", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[4]?.image },
        { key: "campaignButton6", src: CONFIG.CAMPAIGN_UI.chapterButtons?.[5]?.image },
        { key: "campaignChapter1", src: CONFIG.CAMPAIGN_UI.chapters[0].image },
        { key: "campaignChapter2", src: CONFIG.CAMPAIGN_UI.chapters[1].image },
        { key: "campaignChapter3", src: CONFIG.CAMPAIGN_UI.chapters[2].image },
        { key: "campaignChapter4", src: CONFIG.CAMPAIGN_UI.chapters[3].image },
        { key: "campaignChapter5", src: CONFIG.CAMPAIGN_UI.chapters[4].image },
        { key: "campaignChapter6", src: CONFIG.CAMPAIGN_UI.chapters[5].image },
        { key: "campaignLoadoutSkin16x9", src: ["/BCBSDC/assets/img/content/content_loadout-horizontal.png", "assets/img/content/content_loadout-horizontal.png", "../assets/img/content/content_loadout-horizontal.png"] },
        { key: "campaignLoadoutSkin9x16", src: ["/BCBSDC/assets/img/content/content_loadout-vertical.png", "assets/img/content/content_loadout-vertical.png", "../assets/img/content/content_loadout-vertical.png"] },
        { key: "gameOverlay", src: CONFIG.GAME_OVERLAY },
        { key: "hudTopFull", src: "../assets/img/hud/hud_top-full.png" },
        { key: "hudTopOnly", src: ["assets/img/hud/hud_top-only-alt.png", "../assets/img/hud/hud_top-only-alt.png", "assets/img/hud/hud_top-only.png", "../assets/img/hud/hud_top-only.png"] },
        { key: "hudFrameLeft", src: "../assets/img/hud/hud_frame-left.png" },
        { key: "hudFrameRight", src: "../assets/img/hud/hud_frame-right.png" },
        { key: "hudFrameBottom", src: "../assets/img/hud/hud_frame-bottom.png" },
        { key: "hudBudsPanel", src: "../assets/img/hud/hud_panel-buds.png" },
        { key: "hudKilledPanel", src: "../assets/img/hud/hud_panel-killed.png" },
        { key: "hudLevelPanel", src: "../assets/img/hud/hud_panel-level.png" },
        { key: "hudZeitPanel", src: "../assets/img/hud/hud_panel-time.png" },
        { key: "hudLebenSchildPanel", src: "../assets/img/hud/hud_panel-life-shield.png" },
        { key: "hudWaffePanel", src: "../assets/img/hud/hud_panel-weapon.png" },
        { key: "hudSpecialPanel", src: "../assets/img/hud/hud_panel-special.png" },
        { key: "hudDronesLevelBar", src: "../assets/img/hud/hud_bar-drones-level.png" },
        { key: "hudComboBar", src: "../assets/img/hud/hud_bar-combo.png" },
        { key: "hudLeftCannon", src: "../assets/img/hud/hud_cannon-left.png" },
        { key: "hudRightCannon", src: "../assets/img/hud/hud_cannon-right.png" },
        { key: "parallaxBg", src: CONFIG.PARALLAX_BG },
        { key: "parallaxMobilePortraitBg", src: CONFIG.RENDERER?.parallax?.mobilePortrait?.asset || "" },
        { key: "pod0", src: CONFIG.gameplay.podSprites?.pod0 },
        { key: "pod1", src: CONFIG.gameplay.podSprites?.pod1 },
        { key: "pod2", src: CONFIG.gameplay.podSprites?.pod2 },
        { key: "pod3", src: CONFIG.gameplay.podSprites?.pod3 },
        { key: "pod4", src: CONFIG.gameplay.podSprites?.pod4 },
        { key: "pod5", src: CONFIG.gameplay.podSprites?.pod5 },
        { key: "pod6", src: CONFIG.gameplay.podSprites?.pod6 },
        { key: "pod7", src: CONFIG.gameplay.podSprites?.pod7 },
        { key: "pod8", src: CONFIG.gameplay.podSprites?.pod8 },
        { key: "pod9", src: CONFIG.gameplay.podSprites?.pod9 },
        { key: "pod10", src: CONFIG.gameplay.podSprites?.pod10 },
        { key: "pod11", src: CONFIG.gameplay.podSprites?.pod11 },
        { key: "pod12", src: CONFIG.gameplay.podSprites?.pod12 },
        { key: "pod13", src: CONFIG.gameplay.podSprites?.pod13 },
        { key: "pod14", src: CONFIG.gameplay.podSprites?.pod14 },
        { key: "pod15", src: CONFIG.gameplay.podSprites?.pod15 },
        { key: "flame1", src: CONFIG.gameplay.projectileSprites?.flame1 },
        { key: "flame2", src: CONFIG.gameplay.projectileSprites?.flame2 },
        { key: "flame3", src: CONFIG.gameplay.projectileSprites?.flame3 },
        { key: "flame4", src: CONFIG.gameplay.projectileSprites?.flame4 },
        { key: "flame5", src: CONFIG.gameplay.projectileSprites?.flame5 },
        { key: "flame6", src: CONFIG.gameplay.projectileSprites?.flame6 },
        { key: "flame7", src: CONFIG.gameplay.projectileSprites?.flame7 },
        { key: "flame8", src: CONFIG.gameplay.projectileSprites?.flame8 },
        { key: "flame9", src: CONFIG.gameplay.projectileSprites?.flame9 },
        { key: "flame10", src: CONFIG.gameplay.projectileSprites?.flame10 },
        { key: "flame11", src: CONFIG.gameplay.projectileSprites?.flame11 },
        { key: "flame12", src: CONFIG.gameplay.projectileSprites?.flame12 },
        { key: "flame13", src: CONFIG.gameplay.projectileSprites?.flame13 },
        { key: "flame14", src: CONFIG.gameplay.projectileSprites?.flame14 },
        { key: "flame15", src: CONFIG.gameplay.projectileSprites?.flame15 },
        { key: "flame16", src: CONFIG.gameplay.projectileSprites?.flame16 },
        { key: "bens1", src: CONFIG.gameplay.projectileSprites?.bens1 },
        { key: "bens2", src: CONFIG.gameplay.projectileSprites?.bens2 },
        { key: "bens3", src: CONFIG.gameplay.projectileSprites?.bens3 },
        { key: "bens4", src: CONFIG.gameplay.projectileSprites?.bens4 },
        { key: "bens5", src: CONFIG.gameplay.projectileSprites?.bens5 },
        { key: "bens6", src: CONFIG.gameplay.projectileSprites?.bens6 },
        { key: "bens7", src: CONFIG.gameplay.projectileSprites?.bens7 },
        { key: "bens8", src: CONFIG.gameplay.projectileSprites?.bens8 },
        { key: "bens9", src: CONFIG.gameplay.projectileSprites?.bens9 },
        { key: "bens10", src: CONFIG.gameplay.projectileSprites?.bens10 },
        { key: "bens11", src: CONFIG.gameplay.projectileSprites?.bens11 },
        { key: "bens12", src: CONFIG.gameplay.projectileSprites?.bens12 },
        { key: "bens13", src: CONFIG.gameplay.projectileSprites?.bens13 },
        { key: "bens14", src: CONFIG.gameplay.projectileSprites?.bens14 },
        { key: "bens15", src: CONFIG.gameplay.projectileSprites?.bens15 },
        { key: "bens16", src: CONFIG.gameplay.projectileSprites?.bens16 },
        { key: "atkDroneIdle", src: CONFIG.gameplay.droneSprites?.atkIdle },
        { key: "atkDroneAttack", src: CONFIG.gameplay.droneSprites?.atkAttack },
        { key: "defDroneIdle", src: CONFIG.gameplay.droneSprites?.defIdle },
        { key: "defDroneAttack", src: CONFIG.gameplay.droneSprites?.defAttack },
        { key: "magnetDroneIdle", src: CONFIG.gameplay.droneSprites?.magnetIdle },
        { key: "magnetDroneAttack", src: CONFIG.gameplay.droneSprites?.magnetAttack },
        { key: "antiPestDroneIdle", src: CONFIG.gameplay.droneSprites?.antiPestIdle },
        { key: "antiPestDroneAttack", src: CONFIG.gameplay.droneSprites?.antiPestAttack },
        { key: "atkDroneEx1", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[0] },
        { key: "atkDroneEx2", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[1] },
        { key: "atkDroneEx3", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[2] },
        { key: "atkDroneEx4", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[3] },
        { key: "atkDroneEx5", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[4] },
        { key: "atkDroneEx6", src: CONFIG.gameplay.droneSprites?.atkExplosion?.[5] },
        { key: "defDroneEx1", src: CONFIG.gameplay.droneSprites?.defExplosion?.[0] },
        { key: "defDroneEx2", src: CONFIG.gameplay.droneSprites?.defExplosion?.[1] },
        { key: "defDroneEx3", src: CONFIG.gameplay.droneSprites?.defExplosion?.[2] },
        { key: "defDroneEx4", src: CONFIG.gameplay.droneSprites?.defExplosion?.[3] },
        { key: "defDroneEx5", src: CONFIG.gameplay.droneSprites?.defExplosion?.[4] },
        { key: "defDroneEx6", src: CONFIG.gameplay.droneSprites?.defExplosion?.[5] },
        { key: "enemySpider", src: CONFIG.gameplay.enemySprites?.spinnenmilbe },
        { key: "enemyGrief", src: CONFIG.gameplay.enemySprites?.trauermuecke },
        { key: "enemyWorm", src: CONFIG.gameplay.enemySprites?.raupe },
        { key: "enemyFly", src: CONFIG.gameplay.enemySprites?.weisseFliege },
        { key: "enemyThrips", src: CONFIG.gameplay.enemySprites?.thripse },
        { key: "enemyNew1", src: CONFIG.gameplay.enemySprites?.enemyNew1 },
        { key: "enemyNew2", src: CONFIG.gameplay.enemySprites?.enemyNew2 },
        { key: "enemyNew3", src: CONFIG.gameplay.enemySprites?.enemyNew3 },
        { key: "enemyNew4", src: CONFIG.gameplay.enemySprites?.enemyNew4 },
        { key: "enemyNew5", src: CONFIG.gameplay.enemySprites?.enemyNew5 },
        { key: "enemyNew6", src: CONFIG.gameplay.enemySprites?.enemyNew6 },
        { key: "enemyNew7", src: CONFIG.gameplay.enemySprites?.enemyNew7 },
        { key: "enemyNew8", src: CONFIG.gameplay.enemySprites?.enemyNew8 },
        { key: "enemyNew9", src: CONFIG.gameplay.enemySprites?.enemyNew9 },
        { key: "itemBud", src: CONFIG.gameplay.itemSprites.bud },
        { key: "itemPrimeBud", src: CONFIG.gameplay.itemSprites.primeBud },
        { key: "itemGoldenBud", src: CONFIG.gameplay.itemSprites.goldenBud },
        { key: "itemCrystalBud", src: CONFIG.gameplay.itemSprites.crystalBud },
        { key: "itemGiantBud", src: CONFIG.gameplay.itemSprites.giantBud || CONFIG.gameplay.itemSprites.goldenBud || CONFIG.gameplay.itemSprites.bud },
        { key: "itemDryBud", src: CONFIG.gameplay.itemSprites.dryBud },
        { key: "itemMoldBud", src: CONFIG.gameplay.itemSprites.moldBud },
        { key: "itemInfectedBud", src: CONFIG.gameplay.itemSprites.infectedBud },
        { key: "itemShield", src: CONFIG.gameplay.itemSprites.shield },
        { key: "itemMedikit", src: CONFIG.gameplay.itemSprites.medikit },
        { key: "itemLaser", src: CONFIG.gameplay.itemSprites.uvLaser },
        { key: "itemPestcontrol", src: CONFIG.gameplay.itemSprites.pestcontrol },
        { key: "itemSystemClean", src: CONFIG.gameplay.itemSprites.systemClean },
        { key: "itemVacMag", src: CONFIG.gameplay.itemSprites.vacMag },
        { key: "itemWeapons", src: CONFIG.gameplay.itemSprites.weapons },
        { key: "itemDrone", src: CONFIG.gameplay.itemSprites.drone },
        { key: "itemComboSpark", src: CONFIG.gameplay.itemSprites.comboSpark },
        { key: "itemSeedCache", src: CONFIG.gameplay.itemSprites.seedCache },
        { key: "itemTerpShard", src: CONFIG.gameplay.itemSprites.terpShard },
        { key: "itemNeroTerpBooster", src: CONFIG.gameplay.itemSprites.neroTerpBooster },
        { key: "itemBlackBud", src: CONFIG.gameplay.itemSprites.blackBud },
        { key: "itemGlitchDrop", src: CONFIG.gameplay.itemSprites.glitchDrop },
        { key: "vfxVacMagWhirlpool", src: "assets/vfx/vfx_vacmag-whirlpool.png", preloadPhase: "loadingBarCore", domain: "vfx" },
        { key: "ad1", src: "assets/img/ads/ad_01.png", preloadPhase: "menuIdle", domain: "ads" },
        { key: "ad2", src: "assets/img/ads/ad_02.png", preloadPhase: "menuIdle", domain: "ads" },
        { key: "ad3", src: "assets/img/ads/ad_03.png", preloadPhase: "menuIdle", domain: "ads" },
        { key: "ad4", src: "assets/img/ads/ad_04.png", preloadPhase: "menuIdle", domain: "ads" },
        { key: "ad5", src: "assets/img/ads/ad_05.png", preloadPhase: "menuIdle", domain: "ads" },
        { key: "ad6", src: "assets/img/ads/ad_06.png", preloadPhase: "menuIdle", domain: "ads" }

      ]
    }
  });
})();


/**
 * Ergaenzt alle Enemy-Sprite-Keys aus CONFIG.gameplay.enemySprites in das
 * Bildmanifest. Dadurch werden die E##_##-Frame-Serien nicht mehr als zweite
 * harte Liste in Content.manifest gepflegt.
 */
(function attachEnemySpriteManifest(global) {
  "use strict";
  const images = global.Content?.manifest?.images;
  if (!Array.isArray(images)) return;
  const sprites = global.CONFIG?.gameplay?.enemySprites || {};
  const seen = new Set(images.map((asset) => String(asset?.key || "")));
  Object.entries(sprites).forEach(([key, src]) => {
    const spriteKey = String(key || "").trim();
    if (!spriteKey || seen.has(spriteKey) || !src) return;
    if (!/^enemy|spinnenmilbe|trauermuecke|raupe|weisseFliege|thripse/i.test(spriteKey)) return;
    images.push({ key: spriteKey, src, preloadPhase: "loadingBarCore", domain: "enemy" });
    seen.add(spriteKey);
  });
})(window);


/**
 * Ergaenzt Boss-Sprites als eigenstaendige Manifest-Assets.
 *
 * Warum separat?
 * CONFIG.BOSSES.definitions enthaelt nur Sprite-Keys fuer Animationen. Der
 * Renderer greift spaeter direkt mit diesen Keys auf app.assets zu. Deshalb
 * muessen alle Boss-Frames im Manifest stehen, sonst landet der Boss trotz
 * korrekter Definition im Fallback-Kreis. Die Pfadquelle bleibt
 * CONFIG.gameplay.enemySprites, seit 1.3.4 aber mit assets/img/endboss/.
 */
(function attachBossSpriteManifest(global) {
  "use strict";
  const images = global.Content?.manifest?.images;
  if (!Array.isArray(images)) return;

  const sprites = global.CONFIG?.gameplay?.enemySprites || {};
  const definitions = global.CONFIG?.BOSSES?.definitions || {};
  const seen = new Set(images.map((asset) => String(asset?.key || "")));

  function addFrame(frameKey) {
    const key = String(frameKey || "").trim();
    if (!key || seen.has(key)) return;
    const src = sprites[key];
    if (!src) return;
    images.push({ key, src, preloadPhase: "loadingBarCore", domain: "boss" });
    seen.add(key);
  }

  Object.values(definitions).forEach((definition) => {
    const groups = definition?.sprites || {};
    ["idle", "attack", "damage", "dead"].forEach((groupKey) => {
      const frames = groups[groupKey];
      if (Array.isArray(frames)) frames.forEach(addFrame);
      else addFrame(frames);
    });
  });
})(window);


/**
 * Baut abgeleitete Asset-Indizes aus `Content.manifest.images`.
 *
 * Diese Indizes dienen nicht als zweite Quelle der Wahrheit. Sie sind nur
 * vorberechnete Sichten für Tests, Dokumentation, Debug-Tools und spätere
 * Loader-Optimierungen. Dadurch bleibt das Manifest linear lesbar, während
 * häufige Abfragen trotzdem ohne wiederholtes Filtern möglich sind.
 */
(function attachBCBSDCAssetIndex(global) {
  "use strict";

  /** Liefert das aktuelle Bildmanifest als defensiv kopierbares Array. */
  function getManifest() {
    return Array.isArray(global.Content?.manifest?.images) ? global.Content.manifest.images : [];
  }

  /** Erzeugt einen stabilen Nachschlageindex `key -> Asset-Eintrag`. */
  function indexByKey(images) {
    return images.reduce((index, asset) => {
      const key = String(asset?.key || "").trim();
      if (key) index[key] = asset;
      return index;
    }, {});
  }

  /** Gruppiert Asset-Einträge über semantische Key-Präfixe. */
  function groupByDomain(images) {
    return images.reduce((groups, asset) => {
      const key = String(asset?.key || "misc");
      const domain = key
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .split(/[^a-z0-9]+/i)[0]
        .toLowerCase() || "misc";
      (groups[domain] ||= []).push(asset);
      return groups;
    }, {});
  }

  const images = getManifest();
  const byKey = Object.freeze(indexByKey(images));
  const byDomain = groupByDomain(images);

  for (const key of Object.keys(byDomain)) {
    byDomain[key] = Object.freeze(byDomain[key].slice());
  }

  global.BCBSDCAssetIndex = Object.freeze({
    /** Vollständige, unveränderte Manifest-Reihenfolge. */
    all: Object.freeze(images.slice()),
    /** Direkter Zugriff auf einzelne Assets über deren Manifest-Key. */
    byKey,
    /** Semantische Gruppen wie `campaign`, `item`, `hud`, `daily`. */
    byDomain: Object.freeze(byDomain),
    /** Campaign-/Kapitelbilder für Kampagnen- und Doku-Screens. */
    campaign: Object.freeze(images.filter((asset) => /^campaign/i.test(String(asset?.key || "")))),
    /** HUD- und Interface-nahe Assets. */
    hud: Object.freeze(images.filter((asset) => /^(?:hud|ui|button)/i.test(String(asset?.key || "")))),
    /** Daily-/Minigame-nahe Assets, soweit über Keys erkennbar. */
    minigame: Object.freeze(images.filter((asset) => /daily|pest|sorter|terp|minigame/i.test(String(asset?.key || ""))))
  });
})(window);

(function attachAssetData(global) {
  "use strict";

  /** Normalisiert lokale Pfade und lässt externe URLs unverändert. */
  function normalizeImageSrc(src) {
    const raw = String(src || "").trim();
    if (!raw) return "";
    if (/^(?:https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
    if (raw.startsWith("bcbsdc/assets/")) return raw.replace(/^bcbsdc\//, "");
    if (raw.startsWith("/BCBSDC/")) return raw.slice(1);
    return raw;
  }

  /** Wandelt einen Einzelpfad oder eine Kandidatenliste in eine bereinigte Liste. */
  function normalizeCandidates(candidates) {
    return (Array.isArray(candidates) ? candidates : [candidates])
      .map(normalizeImageSrc)
      .filter(Boolean)
      .filter((src, index, list) => list.indexOf(src) === index);
  }

  function markImmutableImageHints(img) {
    if (!img) return img;
    // 1.9.8 hotfix-r27: improve image decode pipeline.
    //   loading="eager" + decoding="async" -> browser decodes off the main thread.
    //   fetchPriority: low for non-critical assets; callers can override.
    try { img.loading = "eager"; } catch (_) {}
    try { img.decoding = "async"; } catch (_) {}
    try { img.fetchPriority = "low"; } catch (_) {}
    try { img.crossOrigin = "anonymous"; } catch (_) {}
    return img;
  }

  function decodeImage(img) {
    if (!img || !img.decode || !img.complete || Number(img.naturalWidth || img.width || 0) <= 0) return Promise.resolve(false);
    return img.decode().then(() => true).catch(() => false);
  }

  /** Testet Kandidaten sequentiell und beendet beim ersten erfolgreich geladenen Bild. */
  async function loadImageCandidates(candidates, img) {
    const list = normalizeCandidates(candidates);
    for (const src of list) {
      const ok = await new Promise((resolve) => {
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = src;
      });
      if (ok) {
        // 1.9.8 hotfix-r27: explicit decode after load. Returns once the
        // image is decoded into GPU memory, preventing the first-paint
        // jank that happens when the browser decodes lazily on first draw.
        try { await decodeImage(img); } catch (_) {}
        return { ok: true, src };
      }
    }
    return { ok: false, src: list[list.length - 1] || "" };
  }

  /** Aktuelles Content-Manifest als Array; bleibt leer, bis content.js geladen ist. */
  function manifestImages() {
    return Array.isArray(global.Content?.manifest?.images) ? global.Content.manifest.images : [];
  }

  /** Liefert ein Manifest-Asset anhand seines stabilen Keys. */
  function findManifestAsset(key) {
    const normalized = String(key || "").trim();
    return manifestImages().find((asset) => String(asset.key || "") === normalized) || null;
  }

  /** Gruppiert Assets anhand des Key-Präfixes vor dem ersten Großbuchstaben/Zahlwechsel. */
  function groupManifestAssets() {
    return manifestImages().reduce((groups, asset) => {
      const key = String(asset.key || "misc");
      const group = key.match(/^[a-z]+/i)?.[0] || "misc";
      (groups[group] ||= []).push(asset);
      return groups;
    }, {});
  }

  global.BCBSDCAssetData = Object.freeze({
    normalizeImageSrc,
    normalizeCandidates,
    loadImageCandidates,
    manifestImages,
    findManifestAsset,
    groupManifestAssets
  });

  global.Data = Object.assign(global.Data || {}, {
    /**
     * Lädt eine Liste von Bildern vor.
     *
     * Erwartetes Format:
     * [
     *   { key: "player", src: "assets/img/pod/pod_skin-default.png" },
     *   { key: "bug", src: ["primary.png", "fallback.png"] }
     * ]
     *
     * @param {Array<{key:string, src:string|string[]}>} imageList zu ladende Assets
     * @param {(loaded:number,total:number,item:object|null)=>void} onProgress Fortschrittscallback
     * @returns {Promise<Record<string, HTMLImageElement>>} geladene Image-Objekte pro key
     */
    async loadImagesQueued(imageList = [], onProgress, options = {}) {
      const result = options.target && typeof options.target === "object" ? options.target : {};
      const list = Array.isArray(imageList) ? imageList.filter(Boolean) : [];
      if (!list.length) {
        onProgress?.(1, 1, null);
        return result;
      }

      const concurrency = Math.max(1, Math.min(8, Math.floor(Number(options.concurrency || 4))));
      const yieldEvery = Math.max(1, Math.floor(Number(options.yieldEvery || 2)));
      let loaded = 0;
      let index = 0;
      const total = list.length;

      const frameYield = global.BCB?.boot?.preload?.yieldFrame || (() => new Promise((resolve) => setTimeout(resolve, 0)));

      async function worker() {
        while (index < list.length) {
          const item = list[index++];
          try {
            if (item && item.key && item.src) {
              const img = markImmutableImageHints(new Image());
              img.decoding = "async";
              result[item.key] = img;
              const loadedImage = await loadImageCandidates(item.src, img);
              if (!loadedImage.ok) {
                global.BCBSDCConsole?.warn?.("[DATA] Bild konnte nicht geladen werden:", item.src);
              }
              await decodeImage(img);
            }
          } finally {
            loaded += 1;
            onProgress?.(loaded, total, item);
            if (loaded % yieldEvery === 0) await frameYield();
          }
        }
      }

      await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, () => worker()));
      return result;
    },

    async loadImages(imageList = [], onProgress) {
      const result = {};

      if (!Array.isArray(imageList) || imageList.length === 0) {
        onProgress?.(1, 1, null);
        return result;
      }

      let loaded = 0;
      const total = imageList.length;

      await Promise.all(
        imageList.map((item) => new Promise(async (resolve) => {
          const finish = () => {
            loaded += 1;
            onProgress?.(loaded, total, item);
            resolve();
          };

          if (!item || !item.key || !item.src) {
            finish();
            return;
          }

          const img = markImmutableImageHints(new Image());
          img.decoding = "async";
          result[item.key] = img;

          const loadedImage = await loadImageCandidates(item.src, img);
          if (!loadedImage.ok) {
            global.BCBSDCConsole?.warn?.("[DATA] Bild konnte nicht geladen werden:", item.src);
          }
          await decodeImage(img);
          finish();
        }))
      );

      return result;
    }
  });
})(window);
