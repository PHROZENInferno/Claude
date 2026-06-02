/**
 * config/config-gameplay.js
 * -----------------------------------------------------------------------------
 * Gameplay-Config-Assembler.
 *
 * Die datenlastigen Kataloge liegen seit Phase 7 in data/*-data.js. Diese Datei
 * setzt nur noch die historische CONFIG-Form zusammen, damit bestehende Systeme
 * unveraendert weiter auf CONFIG.ENEMY_TYPES, CONFIG.DROP_TYPES,
 * CONFIG.WEAPON_DEGRADE und CONFIG.gameplay.* zugreifen koennen.
 */
(function attachGameplayConfig(global) {
  "use strict";

  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  const device = global.BCBSDCDeviceData || {};
  const enemies = global.BCBSDCEnemyData || {};
  const drops = global.BCBSDCDropData || {};
  const weapons = global.BCBSDCWeaponData || {};


  const FAN_GUSTS = {
    enabled: true,
    unlockLevel: 3,
    unlockMission: 3,
    firstCooldown: 2.2,
    minCooldown: 4.5,
    maxCooldown: 9.5,
    duration: 1.65,
    radius: 460,
    force: 430,
    dropForceMul: 1.18,
    enemyForceMul: 1.0,
    maxActive: 2,
    coneBase: 58,
    coneSpread: 0.48,
    cornerPadding: 26,
    swingAmp: 0.38,
    swingSpeedMin: 2.2,
    swingSpeedMax: 3.8,
    lineCount: 24,
    particleCount: 32,
    bossForceMul: 0.12
  };

  const gameplayVisuals = Object.assign(
    {},
    device.GAMEPLAY_VISUALS || {},
    {
      drops: drops.GAMEPLAY_DROP_KEYS || {},
      enemies: enemies.GAMEPLAY_ENEMY_LABELS || []
    },
    weapons.GAMEPLAY_WEAPON_VISUALS || {}
  );

  root.gameplay = Object.assign(root.gameplay || {}, {
    GAMEPLAY_PILLARS: device.GAMEPLAY_PILLARS || {},
    DEVICE_PROGRESSION: device.DEVICE_PROGRESSION || {},
    WEAPON_DEGRADE: weapons.WEAPON_DEGRADE || {},
    ENEMY_TYPES: enemies.ENEMY_TYPES || [],
    ENEMY_ASSET_MAPPING: enemies.ENEMY_ASSET_MAPPING || [],
    ENEMY_ASSET_MAPPING_BY_KEY: enemies.ENEMY_ASSET_MAPPING_BY_KEY || {},
    ENEMY_ASSET_FACING_BY_NR: enemies.ENEMY_ASSET_FACING_BY_NR || {},
    ENEMY_TAXONOMY: enemies.ENEMY_TAXONOMY || {},
    DROP_TYPES: drops.DROP_TYPES || {},
    gameplay: gameplayVisuals,
    GAMEPLAY: device.GAMEPLAY || {},
    vacMagRadius: 280,
    // 1.9.7: Mobile-VAC-MAG war optisch und physikalisch zu groß/stark.
    // Desktop bleibt unverändert, Mobile bekommt kleinere Reichweite und weniger Flow-Impulse.
    vacMagMobileRadius: 152,
    vacMagVisualRadius: 168,
    vacMagMobileVisualRadius: 64,
    vacMagMobileAlphaMul: 0.60,
    vacMagMobileFoamMul: 0.46,
    vacMagMobileFlowForceMul: 0.46,
    vacMagMobileFlowMaxStepMul: 0.52,
    vacMagFlowInnerRadius: 26,
    vacMagFlowRadialBase: 218,
    vacMagFlowTangentialBase: 318,
    vacMagFlowMaxMultiplier: 7.2,
    SCALE: device.SCALE || {},
    SPAWNER: device.SPAWNER || {},
    WAVES: device.WAVES || {},
    FAN_GUSTS
  });
})(window);
