(function (global) {
  "use strict";
  const root = global.BCBSDC_CONFIG_SECTIONS || (global.BCBSDC_CONFIG_SECTIONS = {});
  root.audio = Object.assign(root.audio || {}, {
    /**
     * Audio routing belongs in config so track aliases, menu pools and UI sound
     * bindings can be audited without touching runtime code.
     */
    AUDIO_BGM_TRACKS: {
      beat1: "arcadeslow1",
      levelbegin: "arcadeslow1",
      arcadeslow1: "arcadeslow1",
      arcadeslow2: "arcadeslow2",
      beat2: "arcademid1",
      levelmid: "arcademid1",
      arcademid1: "arcademid1",
      arcademid2: "arcademid2",
      levelhigh: "arcadefast1",
      arcadefast1: "arcadefast1",
      arcadefast2: "arcadefast2",
      arcadefast3: "arcadefast3",
      arcadefast4: "arcadefast4",
      boss1: "boss1",
      boss2: "boss2",
      boss3: "boss3",
      boss4: "boss4",
      boss5: "boss5",
      beat5: "beat5",
      intro: "beat5",
      menu2: "menu2",
      menu4: "menu4",
      titlesong: "titlesong"
    },

    AUDIO_MENU_MUSIC_POOL: [
      "beat5",
      "menu2",
      "menu4"
    ],

    AUDIO_UI_SFX: {
      hover: "click1",
      click: "collect2"
    },

    AUDIO_UI_HOVER_COOLDOWN_MS: 45,
    AUDIO_DEATH_WARNING_HEARTBEAT: {
      key: "heart",
      src: "assets/audio/sfx_heartbeat.mp3",
      volume: 1.0,
      playbackRate: 1.0
    },
    AUDIO_CINEMATIC_VIDEO_VOLUME: 1.0,
    AUDIO_LEVEL_INTRO_VIDEO_VOLUME: 1.0,
    AUDIO_WEAPON_TRANSFORM_VIDEO_VOLUME: 1.0,
    AUDIO_WEAPON_TRANSFORM_SIBLING_VOLUME: 1.0,
    AUDIO_DRONE_SPAWN_SFX_POOL: ["assets/audio/sfx_mech_01.mp3", "assets/audio/sfx_drone_01.mp3", "assets/audio/sfx_drone_02.mp3"],
    AUDIO_UV_LASER_SFX_POOL: ["assets/audio/sfx_time-stop_01.mp3", "assets/audio/sfx_time-stop_02.mp3"],
    AUDIO_SFX_SPRITES: {
      // Set enabled:true after assets/audio/sfx_sprite.mp3 is generated and uploaded.
      // Keeping the manifest disabled avoids one failed sprite fetch before every
      // single-MP3 fallback on builds that do not ship the packed sprite yet.
      enabled: false,
      src: "assets/audio/sfx_sprite.mp3",
      sprites: {
        click1: { start: 0.00, duration: 0.18 },
        collect2: { start: 0.22, duration: 0.30 },
        medkit: { start: 0.56, duration: 0.42 },
        heart: { start: 1.02, duration: 0.62 },
        vac: { start: 1.70, duration: 0.46 },
        transform: { start: 2.20, duration: 0.70 },
        timestop1: { start: 2.96, duration: 0.62 },
        timestop2: { start: 3.62, duration: 0.62 },
        mech1: { start: 4.28, duration: 0.52 },
        drone1: { start: 4.84, duration: 0.44 },
        drone2: { start: 5.32, duration: 0.44 }
      }
    },
    AUDIO_MUSIC_BUS_TRIM: 0.50,
    AUDIO_SFX_BUS_TRIM: 1.0,
    AUDIO_PENDING_SFX_QUEUE_LIMIT: 8,
    AUDIO_PENDING_SFX_MAX_AGE_MS: 3500,
    AUDIO_DEFAULT_MUSIC_FALLBACK: "arcadeslow1"
  });
})(window);
