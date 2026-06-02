/**
 * debug-audio.js - SFX/BGM-Browser, Audio-Trace und SFX-Limitierung
 * -----------------------------------------------------------------------------
 * Phase 7 Debug-Refactor. Dieses Modul ist absichtlich als klassisches Browser-
 * Script gehalten, damit alle Debug-Funktionen in der bestehenden Script-Order
 * direkt aufeinander zugreifen koennen. Die oeffentliche Fassade bleibt
 * window.BudDebug in js/debug/debug.js.
 */
"use strict";

/**
 * ---------------------------------------------------------------------------
 * AUDIO DEBUG / TRACE
 * ---------------------------------------------------------------------------
 */

function getCallerTrace() {
  try {
    const stack = new Error().stack || "";

    return stack
      .split("\n")
      .slice(3, 9)
      .map((line) => line.trim().replace(window.location.origin, ""))
      .filter(Boolean)
      .join(" <= ");
  } catch (_) {
    return "trace unavailable";
  }
}

function pushAudioEvent(appOrState, entry, blocked = false) {
  const ed = getEditorState(appOrState);
  const audioDebug = ed.audioDebug;
  const list = blocked ? audioDebug.blocked : audioDebug.events;

  list.unshift({
    ts: nowMs(),
    time: new Date().toLocaleTimeString(),
    ...entry
  });

  while (list.length > audioDebug.traceLimit) {
    list.pop();
  }
}

function countTotalActiveSfx(audioDebug) {
  let total = 0;

  for (const n of audioDebug.activeSfx.values()) {
    total += n;
  }

  return total;
}

/**
 * SFX-Start markieren und begrenzen.
 *
 * Rückgabe:
 * true  = darf abgespielt werden
 * false = blockiert
 */
function markSfxStart(appOrState, name, source) {
  const ed = getEditorState(appOrState);
  const dbg = ed.audioDebug;
  const sfx = safeText(name, "unknown");
  const t = nowMs();

  const same = dbg.activeSfx.get(sfx) || 0;
  const total = countTotalActiveSfx(dbg);
  const lastAt = dbg.lastSfxAt.get(sfx) || 0;

  if (t - lastAt < dbg.minRepeatMs) {
    pushAudioEvent(
      appOrState,
      {
        type: "SFX_BLOCK_REPEAT",
        name: sfx,
        source,
        trace: getCallerTrace()
      },
      true
    );

    return false;
  }

  if (same >= dbg.maxSameSfx || total >= dbg.maxTotalSfx) {
    pushAudioEvent(
      appOrState,
      {
        type: "SFX_BLOCK_LIMIT",
        name: sfx,
        source,
        activeSame: same,
        activeTotal: total,
        trace: getCallerTrace()
      },
      true
    );

    return false;
  }

  dbg.activeSfx.set(sfx, same + 1);
  dbg.lastSfxAt.set(sfx, t);

  pushAudioEvent(appOrState, {
    type: "SFX_PLAY",
    name: sfx,
    source,
    activeSame: same + 1,
    activeTotal: total + 1,
    trace: getCallerTrace()
  });

  /**
   * Fallback-Freigabe.
   * Falls dein Audio-System keine echte End-Callback-Struktur hat,
   * wird der aktive SFX nach 1.4 s wieder abgebaut.
   */
  setTimeout(() => {
    const cur = dbg.activeSfx.get(sfx) || 0;

    if (cur <= 1) {
      dbg.activeSfx.delete(sfx);
    } else {
      dbg.activeSfx.set(sfx, cur - 1);
    }
  }, 1400);

  return true;
}

function callSfx(appOrState, name, volume = 0.7) {
  const audio = window.BCBSDCAudio;

  if (!audio) {
    setStatus(appOrState, "BCBSDCAudio missing", "error");
    return null;
  }

  if (typeof audio.playSFX === "function") {
    const allowed = markSfxStart(appOrState, name, "BudDebug.callSfx");

    if (!allowed) {
      setStatus(appOrState, `SFX blocked: ${name}`, "warning", 1.6);
      return null;
    }

    return audio.playSFX(name, {
      volume,
      debugSource: "BudDebug.callSfx"
    });
  }

  setStatus(appOrState, "No SFX play method found", "error");
  return null;
}

function stopCurrentSfx(appOrState) {
  const ed = getEditorState(appOrState);
  const dbg = ed.audioDebug;
  const audio = window.BCBSDCAudio;

  if (typeof dbg.currentSfxStopper === "function") {
    try {
      dbg.currentSfxStopper();
    } catch (_) {}
  }

  /**
   * Verschiedene mögliche API-Namen unterstützen.
   */
  if (audio?.stopSFX && dbg.currentSfxName) audio.stopSFX(dbg.currentSfxName);
  if (audio?.stopSfx && dbg.currentSfxName) audio.stopSfx(dbg.currentSfxName);
  if (audio?.stopSound && dbg.currentSfxName) audio.stopSound(dbg.currentSfxName);
  if (audio?.stopAllSfx) audio.stopAllSfx();
  if (audio?.stopAllSFX) audio.stopAllSFX();

  dbg.currentSfxName = null;
  dbg.currentSfxStopper = null;
  ed.sfxPlaying = false;

  setStatus(appOrState, "SFX stopped", "ok");
}

function toggleCurrentSfx(appOrState) {
  const ed = getEditorState(appOrState);
  const dbg = ed.audioDebug;
  const sfx = ed.sfxList[ed.sfxIndex] || "collect1";

  if (ed.sfxPlaying && dbg.currentSfxName === sfx) {
    stopCurrentSfx(appOrState);
    return;
  }

  const play = () => {
    const result = callSfx(appOrState, sfx, 0.6);

    if (!result) {
      ed.sfxPlaying = false;
      return;
    }

    dbg.currentSfxName = sfx;
    dbg.currentSfxStartedAt = nowMs();
    dbg.currentSfxStopper =
      result && typeof result.stop === "function" ? () => result.stop() : null;

    ed.sfxPlaying = true;

    setStatus(appOrState, `Play SFX: ${sfx}`, "ok");
  };

  if (window.BCBSDCAudio?.unlockFromUserGesture) {
    window.BCBSDCAudio.unlockFromUserGesture().then?.(play);
  } else {
    play();
  }
}

/**
 * ---------------------------------------------------------------------------
 * BGM DEBUG
 * ---------------------------------------------------------------------------
 */

function stopDebugBgm() {
  const audio = window.BCBSDCAudio;

  /**
   * Verschiedene mögliche Audio-API-Namen unterstützen.
   * Keine doppelten Calls mehr.
   */
  audio?.stopIntroBGM?.();
  audio?.stopBGM?.();
  audio?.stopBgm?.();
  audio?.stopMusic?.();
  audio?.stopFallbackDrone?.();
}

function playDebugBgm(track) {
  const audio = window.BCBSDCAudio;

  if (!audio) return false;

  /**
   * Erst bevorzugte API verwenden.
   * Danach alternative API.
   * Kein doppeltes startBGM mehr.
   */
  if (typeof audio.setBgmTrack === "function") {
    audio.setBgmTrack(track, {
      loop: true,
      volume: 0.4,
      debugSource: "BudDebug.playDebugBgm"
    });
    return true;
  }

  if (typeof audio.startBGM === "function") {
    audio.startBGM(track, {
      loop: true,
      volume: 0.4,
      debugSource: "BudDebug.playDebugBgm"
    });
    return true;
  }

  if (typeof audio.playBGM === "function") {
    audio.playBGM(track, {
      loop: true,
      volume: 0.4,
      debugSource: "BudDebug.playDebugBgm"
    });
    return true;
  }

  return false;
}

function toggleBgm(app) {
  const ed = getEditorState(app);
  const track = ed.bgmTracks[ed.bgmIndex] || "menu1";

  if (ed.bgmPlaying) {
    stopDebugBgm();

    ed.bgmPlaying = false;

    setStatus(app, "BGM stopped", "ok");
    return;
  }

  const play = () => {
    const ok = playDebugBgm(track);

    ed.bgmPlaying = !!ok;

    setStatus(
      app,
      ok ? `BGM playing: ${track}` : "No BGM play method found",
      ok ? "ok" : "error"
    );
  };

  if (window.BCBSDCAudio?.unlockFromUserGesture) {
    window.BCBSDCAudio.unlockFromUserGesture().then?.(play);
  } else {
    play();
  }
}

function nextBgm(app) {
  const ed = getEditorState(app);

  ed.bgmIndex = (ed.bgmIndex + 1) % ed.bgmTracks.length;

  const track = ed.bgmTracks[ed.bgmIndex];

  playDebugBgm(track);

  ed.bgmPlaying = true;

  setStatus(app, `Next BGM: ${track}`, "ok");
}

function prevBgm(app) {
  const ed = getEditorState(app);

  ed.bgmIndex = (ed.bgmIndex - 1 + ed.bgmTracks.length) % ed.bgmTracks.length;

  const track = ed.bgmTracks[ed.bgmIndex];

  playDebugBgm(track);

  ed.bgmPlaying = true;

  setStatus(app, `Prev BGM: ${track}`, "ok");
}
