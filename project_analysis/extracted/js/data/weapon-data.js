/**
 * data/weapon-data.js
 * -----------------------------------------------------------------------------
 * Waffen-, Drone-, Projektil- und Degrade-Datenzugriff.
 *
 * Der statische Balancing-/Visual-Block liegt hier. CombatSystem kann weiter
 * eigene Runtime-Leveltabellen bereitstellen; diese Datei liefert die stabilen
 * Config-Quellen und Lookup-Helfer.
 */
(function attachWeaponData(global) {
  "use strict";

  /** Treffer-/Zeit-basierte Waffen-Degradation fuer CONFIG.WEAPON_DEGRADE. */
  const WEAPON_DEGRADE = {
  enabled: true,
  minLevel: 1,
  hitChance: 0.14,
  hitCooldown: 4,
  maxLossPerHit: 1,
  maxLossPerDecayTick: 1,
  shieldBlocksDowngrade: true,
  brackets: [
    {
      minLevel: 1,
      maxLevel: 3,
      weaponTimer: 24,
      downgradeTimer: 6
    },
    {
      minLevel: 4,
      maxLevel: 6,
      weaponTimer: 21,
      downgradeTimer: 5
    },
    {
      minLevel: 7,
      maxLevel: 9,
      weaponTimer: 18,
      downgradeTimer: 4.5
    },
    {
      minLevel: 10,
      maxLevel: 12,
      weaponTimer: 15,
      downgradeTimer: 4
    },
    {
      minLevel: 13,
      maxLevel: 14,
      weaponTimer: 12,
      downgradeTimer: 3.5
    },
    {
      minLevel: 15,
      maxLevel: 15,
      weaponTimer: 8,
      downgradeTimer: 3
    }
  ]
};

  /** Visual-/Metadaten fuer CONFIG.gameplay.weapons/drones/projectiles/impacts. */
  const GAMEPLAY_WEAPON_VISUALS = {
  weapons: {
    base: {
      mountOffset: {
        x: 0,
        y: -14
      },
      barrelLength: 10,
      barrelWidth: 3
    },
    levels: {
      L0: {
        ingameName: "Starter Pod",
        codename: "UNARMED",
        label: "Starter Pod",
        barrels: 0,
        spread: 0,
        color: "#94a3b8",
        kind: "none"
      },
      L1: {
        ingameName: "Seed Popper Gun",
        codename: "SPG1",
        label: "Seed Popper Gun - SPG1",
        barrels: 1,
        spread: 0,
        color: "#65ff7a",
        kind: "bullet"
      },
      L2: {
        ingameName: "Resin Tapper Machine Gun",
        codename: "ResT MG",
        label: "Resin Tapper Machine Gun - ResT MG",
        barrels: 2,
        spread: 8,
        color: "#00E5FF",
        kind: "machine"
      },
      L3: {
        ingameName: "Sticky Needle Laser",
        codename: "SNL",
        label: "Sticky Needle Laser",
        barrels: 2,
        spread: 8,
        color: "#B026FF",
        kind: "laser"
      },
      L4: {
        ingameName: "Nug Cannon",
        codename: "NUG",
        label: "Nug Cannon",
        barrels: 2,
        spread: 12,
        color: "#FFD700",
        kind: "rocket"
      },
      L5: {
        ingameName: "Bud Splitter",
        codename: "BSP",
        label: "Bud Splitter",
        barrels: 4,
        spread: 16,
        color: "#FFD700",
        kind: "cluster"
      },
      L6: {
        ingameName: "Flame Ball Purger",
        codename: "FPG",
        label: "Flame Ball Purger",
        barrels: 4,
        spread: 18,
        color: "#FF7A4F",
        kind: "fire",
        projectileMode: "flameballs",
        burnImpact: true
      },
      L7: {
        ingameName: "Plasma Blaster",
        codename: "PLB",
        label: "Plasma Blaster",
        barrels: 3,
        spread: 12,
        color: "#7DF8FF",
        kind: "plasma"
      },
      L8: {
        ingameName: "Pollen Shredder",
        codename: "PSH",
        label: "Pollen Shredder",
        barrels: 2,
        spread: 18,
        color: "#D7DDE4",
        kind: "missile"
      },
      L9: {
        ingameName: "Spore Breaker",
        codename: "SPB",
        label: "Spore Breaker",
        barrels: 3,
        spread: 14,
        color: "#8F7DFF",
        kind: "implosion"
      },
      L10: {
        ingameName: "Atomizer Trichome Blaster",
        codename: "ATB",
        label: "Atomizer Trichome Blaster - ATB",
        barrels: 3,
        spread: 18,
        color: "#C2F5FF",
        kind: "atomizer"
      },
      L11: {
        ingameName: "Singularity Gun",
        codename: "Terpene Cycler",
        label: "Singularity Gun - Terpene Cycler",
        barrels: 1,
        spread: 0,
        color: "#C8A0FF",
        kind: "singularity"
      },
      L12: {
        ingameName: "Tezla Arc",
        codename: "TA",
        label: "Tezla Arc",
        barrels: 3,
        spread: 14,
        color: "#5EE9FF",
        kind: "tesla"
      },
      L13: {
        ingameName: "Graviton Pulse Cannon",
        codename: "GPC",
        alias: "Plasma Pruner",
        label: "Graviton Pulse Cannon - GPC Plasma Pruner",
        barrels: 2,
        spread: 10,
        color: "#A0FF80",
        kind: "graviton"
      },
      L14: {
        ingameName: "Beneficial Nanite Swarm Launcher",
        codename: "BeNS",
        label: "Beneficial Nanite Swarm Launcher - BeNS",
        barrels: 3,
        spread: 20,
        color: "#86FFD2",
        kind: "nanite"
      },
      L15: {
        ingameName: "Reality Eraser",
        codename: "RE",
        label: "Reality Eraser",
        barrels: 1,
        spread: 0,
        color: "#FFD6FF",
        kind: "reality"
      }
    },
    style: {
      tipGlow: true,
      glowColor: "#00E5FF",
      glowBlur: 6
    }
  },
  drones: {
    baseRadius: 8,
    orbitRadius: 28,
    types: {
      atk: {
        label: "ATK Drone",
        color: "#4FB6FF",
        core: "#8EDCFF",
        max: 3,
        role: "attack"
      },
      def: {
        label: "DEF Drone",
        color: "#39FF14",
        core: "#86EFAC",
        max: 2,
        role: "defense"
      },
      magnet: {
        label: "Magnet Drone",
        color: "#00E5FF",
        core: "#B9F7FF",
        max: 1,
        role: "collector"
      },
      antiPest: {
        label: "Anti-Pest Drone",
        color: "#FFB84F",
        core: "#FFE7A8",
        max: 1,
        role: "anti-pest"
      }
    },
    animation: {
      idlePulse: 0.1,
      alarmPulse: 0.4,
      rotationSpeed: 0.002
    }
  },
  projectiles: {
    baseSpeed: 6,
    radius: 2,
    types: {
      basic: {
        color: "#00E5FF",
        glow: 6
      },
      heavy: {
        color: "#FFD700",
        glow: 10
      },
      enemy: {
        color: "#FF3B3B",
        glow: 8
      }
    },
    trail: {
      length: 6,
      fade: true
    }
  },
  impacts: {
    types: {
      hit: {
        radius: 6,
        color: "#00E5FF",
        particles: 6
      },
      crit: {
        radius: 10,
        color: "#FFD700",
        particles: 10
      },
      enemy: {
        radius: 8,
        color: "#FF3B3B",
        particles: 8
      }
    },
    particle: {
      lifetime: 300,
      speed: 2,
      size: 2
    }
  }
};

  /** Liefert die vom CombatSystem gepflegte Weapon-Level-Tabelle. */
  function levels() {
    return global.CombatSystem?.WEAPON_LEVELS || {};
  }

  /** Liefert die gameplay.weapons-Definitionen aus CONFIG oder dem statischen Fallback. */
  function gameplayWeapons() {
    return global.CONFIG?.gameplay?.weapons || GAMEPLAY_WEAPON_VISUALS.weapons || {};
  }

  /** Stabile Liste aller bekannten Weapon-Keys. */
  function weaponKeys() {
    return Object.keys(gameplayWeapons());
  }

  /** Findet eine Waffe ueber ihren gameplay-Key. */
  function byKey(key) {
    const normalized = String(key || "").trim();
    return gameplayWeapons()[normalized] || null;
  }

  /** Liefert die Balancing-Konfiguration fuer ein konkretes Waffenlevel. */
  function levelConfig(level) {
    const table = levels();
    return table[level] || table[String(level)] || null;
  }

  /** Kompakte Arsenal-Statistik fuer UI, Doku und Smoke-Tests. */
  function summary() {
    return Object.freeze({
      weaponCount: weaponKeys().length,
      weaponKeys: weaponKeys(),
      levelCount: Object.keys(levels()).length,
      degradeEnabled: (global.CONFIG?.WEAPON_DEGRADE || WEAPON_DEGRADE).enabled !== false,
      droneTypeCount: Object.keys(GAMEPLAY_WEAPON_VISUALS.drones?.types || {}).length
    });
  }

  global.BCBSDCWeaponData = Object.freeze({
    WEAPON_DEGRADE,
    GAMEPLAY_WEAPON_VISUALS,
    get levels() { return levels(); },
    get gameplayWeapons() { return gameplayWeapons(); },
    weaponKeys,
    byKey,
    levelConfig,
    summary
  });
})(window);
