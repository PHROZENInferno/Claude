/**
 * gfx/screen-shop-gfx.js
 * -----------------------------------------------------------------------------
 * Shop-Hub und Weapon-Guide-Daten.
 *
 * Phase 6 trennt die Hub-Screen-Zeichnung in fachliche Module. Alle Module
 * schreiben bewusst in BudGfxScreenParts, damit BudGfxInfo/BudGfx ihre
 * bisherigen öffentlichen Funktionsnamen behalten.
 */
(function (global) {
  "use strict";
  const parts = global.BudGfxScreenParts = global.BudGfxScreenParts || {};
  const getLayoutSizeFromContext = parts.getLayoutSizeFromContext || ((ctx) => global.BudFX?.getLayoutSizeFromContext?.(ctx) || { w: 960, h: 600 });
  const uiPathKey = parts.uiPathKey || ((value, fallback = "rect") => String(value || fallback).replace(/[^a-zA-Z0-9_$]+/g, "_").replace(/^_+|_+$/g, "") || fallback);
  const applyDynamicDebugRect = parts.applyDynamicDebugRect || ((app, rect) => rect);
  const drawDialogButton = (...args) => parts.drawDialogButton?.(...args);
  const drawHubTitle = (...args) => parts.drawHubTitle?.(...args);
  const getInfoButtonColumns = (...args) => parts.getInfoButtonColumns?.(...args);
  const getHubFooterHeight = (...args) => parts.getHubFooterHeight?.(...args);
  const drawHubScrollShell = (...args) => parts.drawHubScrollShell?.(...args);
  const beginHubScrollClip = (...args) => parts.beginHubScrollClip?.(...args);
  const endHubScrollClip = (...args) => parts.endHubScrollClip?.(...args);
  const drawHubFooterButtons = (...args) => parts.drawHubFooterButtons?.(...args);
  const drawSectionHeader = (...args) => parts.drawSectionHeader?.(...args);
  const drawSmallText = (...args) => parts.drawSmallText?.(...args);
  const drawPanel = (...args) => parts.drawPanel?.(...args);
  const fitText = (...args) => parts.fitText?.(...args);
  const drawProductUniverse = (...args) => parts.drawProductUniverse?.(...args);

function getWeaponGuideMap() {
  return {
    L0: {
      codename: "Starter Pod",
      fireMode: "unbewaffneter Catch-Modus",
      role: "Basis / Sammeln / Ausweichen",
      description: "Der Starter Pod ist die reine BudCatcher-Grundform. Kein Auto-Fire, keine Hardpoints, volle Konzentration auf Movement, Drops und saubere Chains.",
      profile: "Basis-Pod ohne aktive Waffe"
    },
    L1: {
      codename: "SPG1",
      ingameName: "Seed Popper Gun",
      label: "Seed Popper Gun - SPG1",
      fireMode: "einzelner Seed-Popper-Schuss",
      role: "Starter-Clear / erste Lane-Kontrolle",
      description: "Seed Popper Gun - SPG1 ist der erste bewaffnete Pod-Ausbau. Das System setzt auf klare Einzelschuesse, sauberes Timing und eine direkte Trefferlinie fuer fruehe Pest-Wellen.",
      profile: "praeziser Starter-Schuss fuer fruehe Gegnerlinien"
    },
    L2: {
      codename: "ResT MG",
      ingameName: "Resin Tapper Machine Gun",
      label: "Resin Tapper Machine Gun - ResT MG",
      fireMode: "schnelle Resin-MG-Doppelsalve",
      role: "Dauerfeuer / frueher DPS-Aufbau",
      description: "Resin Tapper Machine Gun - ResT MG steigert die Kadenz und legt zwei Hardpoints auf den Pod. Das Setup ist fuer stabile Damage-Lines und schnelle Reaktion auf seitliche Bedrohungen gebaut.",
      profile: "fruehes Dauerfeuer mit zwei stabilen Linien"
    },
    L3: {
      codename: "SNL",
      ingameName: "Sticky Needle Laser",
      label: "Sticky Needle Laser",
      fireMode: "klebrige Needle-Laser-Paare",
      role: "Praezision / hohe Projektilgeschwindigkeit",
      description: "Sticky Needle Laser bringt schnelle, scharfe Energiekanäle ins Arsenal. Ideal, wenn Gegner enger durch Lanes fallen und du direkte, gut lesbare Treffer brauchst.",
      profile: "schneller Needle-Laser fuer praezise Midrange-Kontrolle"
    },
    L4: {
      codename: "NUG",
      ingameName: "Nug Cannon",
      label: "Nug Cannon",
      fireMode: "schwere Nug-Sprengkoerper",
      role: "Splash / harte Einzelgruppen",
      description: "Nug Cannon verschiebt das Arsenal in Richtung Explosivdruck. Die Waffe ist langsamer, aber deutlich wirkungsvoller gegen Gruppen und harte Zielpunkte.",
      profile: "schwere Splash-Waffe fuer gruppierte Gegner"
    },
    L5: {
      codename: "BSP",
      ingameName: "Bud Splitter",
      label: "Bud Splitter",
      fireMode: "vierlaeufiger Split-Burst",
      role: "Lane-Splitting / Schwarmkontrolle",
      description: "Bud Splitter verteilt Druck ueber mehrere Hardpoints und eignet sich besonders fuer hektische Screens, in denen einzelne Linien nicht mehr reichen.",
      profile: "Split-System fuer breit verteilte Combat-Lanes"
    },
    L6: {
      codename: "FPG",
      ingameName: "Flame Ball Purger",
      label: "Flame Ball Purger",
      fireMode: "vier geworfene Flammenbälle",
      role: "Burn-Impact / mittlere Lane-Kontrolle",
      description: "Flame Ball Purger wirft echte Flammenball-Projektile. Jeder Treffer erzeugt Burn-/Ash-Impact statt einer festen Flammensäule.",
      profile: "Flammenball-Salve mit Verbrennen-Impact"
    },
    L7: {
      codename: "PLB",
      ingameName: "Plasma Blaster",
      label: "Plasma Blaster",
      fireMode: "stabilisierte Plasma-Salven",
      role: "Midrange-Clear / Energiedruck",
      description: "Plasma Blaster verbindet direkte Kontrolle mit sichtbarer Energiewucht. Kompakte Plasma-Salven halten mehrere Winkel sauber offen.",
      profile: "energetisches Midrange-Arsenal mit klarer Salvenstruktur"
    },
    L8: {
      codename: "PSH",
      ingameName: "Pollen Shredder",
      label: "Pollen Shredder",
      fireMode: "schwere Shredder-Raketen",
      role: "Elite-Clear / Zielpriorisierung",
      description: "Pollen Shredder ist die High-Value-Loesung fuer harte Ziele und dichte Gegnerballungen. Weniger Hektik, mehr Impact pro Treffer.",
      profile: "schweres Shredder-System fuer priorisierte Ziele"
    },
    L9: {
      codename: "SPB",
      ingameName: "Spore Breaker",
      label: "Spore Breaker",
      fireMode: "komprimierende Spore-Break-Impulse",
      role: "Kontrolle / Verdichtung / Setup-Waffe",
      description: "Spore Breaker strukturiert chaotische Screens neu. Die Waffe stoert Formationen, öffnet Raeume und gibt taktischen Runs mehr Kontrolle.",
      profile: "kontrollierende Tech-Waffe gegen verdichtete Pest-Wellen"
    },
    L10: {
      codename: "ATB",
      ingameName: "Atomizer Trichome Blaster",
      label: "Atomizer Trichome Blaster - ATB",
      fireMode: "mehrlaeufige Trichom-Partikel-Salve",
      role: "High-Density-Clear / Arcade-Overdrive",
      description: "Atomizer Trichome Blaster - ATB fuehlt sich wie reiner Arcade-Overdrive an: mehr Laeufe, mehr sichtbarer Output, mehr Screen-Kontrolle im Chaos.",
      profile: "High-Output-Partikelsetup fuer dichte Combat-Phasen"
    },
    L11: {
      codename: "Terpene Cycler",
      ingameName: "Singularity Gun",
      label: "Singularity Gun - Terpene Cycler",
      fireMode: "kompakter Singularitaetsstoß",
      role: "Bossdruck / punktueller Vernichter",
      description: "Singularity Gun - Terpene Cycler ist ein Endgame-Werkzeug mit maximaler Präsenz auf einer Achse und konzentrierter Schwerkraft-Wucht.",
      profile: "punktuelle High-End-Waffe mit extremer Präsenz"
    },
    L12: {
      codename: "TA",
      ingameName: "Tezla Arc",
      label: "Tezla Arc",
      fireMode: "elektrische Arc-Kettenentladung",
      role: "Chain-Clear / Crowd Control",
      description: "Tezla Arc liefert harte Kettenentladungen und eine markante Arcade-Signatur. Stark gegen Gruppen, die eng genug fuer elektrischen Transfer stehen.",
      profile: "elektrischer Chain-Clear mit markantem Arc-FX"
    },
    L13: {
      codename: "GPC",
      ingameName: "Graviton Pulse Cannon",
      alias: "Plasma Pruner",
      label: "Graviton Pulse Cannon - GPC Plasma Pruner",
      fireMode: "gravitative Pulse-Lanzen",
      role: "Advanced-Control / Spätphasen-Dominanz",
      description: "Graviton Pulse Cannon - GPC Plasma Pruner spielt sich mächtig, technisch und kontrolliert. Das System unterwirft Gegnerwellen mit schwerem Druck und sauberer Dominanz.",
      profile: "schwere Grav-Waffe fuer dominante Spaetphasen"
    },
    L14: {
      codename: "BeNS",
      ingameName: "Beneficial Nanite Swarm Launcher",
      label: "Beneficial Nanite Swarm Launcher - BeNS",
      fireMode: "autonome Beneficial-Nanite-Schwarm-Saettigung",
      role: "Screen-Control / Support-Overrun",
      description: "Beneficial Nanite Swarm Launcher - BeNS hebt das Arsenal in eine lebendige Tech-Schwarm-Phase und saettigt den Raum mit intelligentem Druck.",
      profile: "autonomes Schwarmsystem fuer chaotische Endgame-Runs"
    },
    L15: {
      codename: "RE",
      ingameName: "Reality Eraser",
      label: "Reality Eraser",
      fireMode: "singulaerer Endgame-Strahl",
      role: "ultimativer Finisher",
      description: "Reality Eraser ist die finale Eskalationsstufe des Pods. Visuell, thematisch und spielerisch markiert sie das obere Ende des Arsenals.",
      profile: "ultimatives Apex-Arsenal fuer finale Dominanz"
    }
  };
}

function drawShopHub(ctx, app, x, y, w, h, t, cfg) {
  drawHubTitle(ctx, x, y, w, "InfernoHarvest Shop Hub", "Product Universe", "Gear, grow culture and arcade traffic in one loop.");
  const mobile = w < 700;
  const contentH = mobile ? 430 : Math.max(300, h - 190);
  const footerButtons = [
    ["SHOP ÖFFNEN", "shop_external"], ["HALL OF FLAME", "hall"], ["PLAY GAME", "play"], ["INFERNO HUB", "credits"]
  ];
  const footerColumns = getInfoButtonColumns(footerButtons, w, w < 520 ? 2 : undefined);
  const footerH = getHubFooterHeight(footerButtons, w, footerColumns);
  const shell = drawHubScrollShell(ctx, app, "shop", x, y, w, h, contentH, footerH);
  const area = shell.area;
  const scroll = shell.scroll;
  beginHubScrollClip(ctx, area, scroll);
  drawProductUniverse(ctx, app, area.x, area.y, area.w - 8, Math.max(280, contentH - 54), true);
  drawSmallText(ctx, `Shop Page: ${cfg.SHOP_URL || "https://www.InfernoHarvest.com/shop/"}`, area.x + 8, area.y + Math.max(280, contentH - 34), area.w - 24, "#d7fff4", 13, 2);
  endHubScrollClip(ctx, area, scroll);
  drawHubFooterButtons(ctx, app, x, y, w, h, footerButtons, footerColumns);
}

  Object.assign(parts, {
    getWeaponGuideMap,
    drawShopHub
  });

  global.BudGfxScreenRefresh?.();
})(window);
