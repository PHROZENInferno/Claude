/**
 * js/game/tutorial-focus.js
 * Runtime tutorial coach for arcade_tutorial.
 * Freezes gameplay on first-seen drops/items/enemies, drops the object into
 * the visible screen, slow-zooms for three seconds and only then renders
 * an explanation box below it.
 */
(function installTutorialFocus(global) {
  "use strict";

  const DROP_COPY = Object.freeze({
    bud: ["GREEN BUD", "Sammeln. Gibt Punkte, XP und hält die Chain sauber."],
    primeBud: ["PRIME BUD", "Seltener guter Drop. Mehr Punkte, mehr XP und Chance auf Seeds."],
    goldenBud: ["GOLDEN BUD", "Premium-Drop. Sehr viele Punkte, Seeds und Terp-Chance."],
    crystalBud: ["CRYSTAL BUD", "High-End-Drop. Sehr wertvoll, aber selten."],
    giantBud: ["GIANT BUD", "Großer Reward-Drop aus NERO TerpBooster-Bursts. Viel Score, breite Fallbahn."],
    dryBud: ["DRY BUD", "Schlechter Drop. Gibt kaum Wert und kann perfekte Chains brechen."],
    moldBud: ["MOLD BUD", "Gefährlich. Kostet Score und versaut saubere Runs."],
    infectedBud: ["INFECTED BUD", "Stärkerer Strafdrop. Meiden oder später mit Clean-Effekten kontrollieren."],
    medikit: ["MEDIKIT", "Aufheben, wenn du Leben verloren hast. Gibt +1 Leben."],
    shield: ["SHIELD CELL", "Aktiviert Schutz. Gut gegen Fehler bei steigendem Gegnerdruck."],
    vacMag: ["VAC-MAG", "Magnet-Buff. Zieht gute Buds besser in Richtung Pod."],
    pestcontrol: ["PEST CONTROL", "Notfall-Item. Räumt Bugs vom Screen."],
    systemClean: ["EPI CLEAN", "Reinigt gefährliche Mold-/Infected-Situationen."],
    uvLaser: ["UV LASER", "Spezialwaffe. Trifft Gegner mit starkem Strahl-Effekt."],
    weapons: ["WEAPON DROP", "Verbessert deine Schusskraft. Halte das Upgrade aktiv."],
    rapidFire: ["RAPID FIRE", "Erhöht kurzzeitig deine Feuerrate."],
    comboSpark: ["COMBO SPARK", "Hilft beim Chain-Aufbau und Combo-Druck."],
    seedCache: ["SEED CACHE", "Meta-Reward. Gibt Seeds direkt."],
    terpShard: ["TERP SHARD", "Seltene Terps für Event-/Elite-Fortschritt."],
    neroTerpBooster: ["NERO TERPBOOSTER", "Neues Spezialitem. Beim Einsammeln startet ein Giant-Bud-Drop-Burst."],
    blackBud: ["BLACK BUD", "Riskanter Drop. Nicht blind sammeln."],
    glitchDrop: ["GLITCH DROP", "Stördrop. Rechne mit unruhiger Bewegung und Risiko."]
  });

  const ENEMY_COPY = Object.freeze({
    whitefly: ["WEISSE FLIEGE", "Standard-Growbox-Flieger. Klein, früh sichtbar und ideal zum Üben von Vorhalten."],
    spiderMite: ["SPINNENMILBE", "Früher Cluster-Gegner. Kleine Ziele in Gruppen: ruhig zielen, Combo mitnehmen."],
    thrips: ["THRIPSE", "Schneller Fallgegner. Achte auf das seitliche Flattern."],
    fungusGnat: ["TRAUERMÜCKE", "Fliegt seitlich über den Screen. Früh erfassen, bevor sie Druck macht."],
    leafMiner: ["MINIERFLIEGE", "Schneller Flyby. Kurzes Zeitfenster, hoher Skillcheck."],
    caterpillar: ["RAUPE", "Schwerer Gegner. Größer, zäher und langsamer: konzentriert runterfeuern."],
    scaleInsect: ["SCHILDLAUS", "Dichter Cluster mit höherer Trägheit. Nicht in die Gruppe hineinfahren."],
    whiteflySwarm: ["WEISSE-FLIEGE-SCHWARM", "E54-Schwarm. Kleine Ziele in breiter Querlinie: nicht panisch nachjagen."],
    mealybug: ["WOLLLAUS", "Gleitflug. Bleibt länger präsent und blockiert Raum."],
    aphidSwarm: ["BLATTLAUSSCHWARM", "Viele kleine Ziele. Splash, Pest Control und ruhige Pod-Lanes nutzen."],
    crystalCarapace: ["CRYSTAL CARAPACE", "Mutierter Panzergegner. Langsam, aber zäh: früh fokussieren."],
    infernoMicrodrone: ["INFERNO MICRODRONE", "Mutierter Mini-Boss-Flyby. Hohe Priorität und sehr kurzes Schussfenster."],
    glasswingFlyby: ["GLASSWING FLYBY", "Horizontaler Flyby-Gegner. Vorhalten statt hinterherfahren."],
    jammerDrone: ["JAMMER DRONE", "Cyber-Drohne. Technischer Querflug, priorisiert abschießen."],
    nullSignalDrone: ["NULL SIGNAL DRONE", "Späte Cyber-Drohne. Ruhe behalten, UV/Drone-Support nutzen."]
  });

  const ENEMY_FAMILY_COPY = Object.freeze({
    standard_growbox: ["NORMALE GROWBOX-GEGNER", "Standard-Schädlinge aus der Growbox. Erst sichere Lanes halten, dann Gruppen ausdünnen und wieder Drops sammeln."],
    mutated: ["MUTIERTE GEGNER", "E1-E12: spätere Spezialgegner mit stärkerem Druck. Priorisiere sie früh, bevor sie den Screen blockieren."],
    organic: ["ORGANISCHE GEGNER", "E13-E24: Bio-/Infektionsdruck mit längerer Präsenz. Nicht in enge Lanes drücken lassen."],
    horizontal_flyby: ["HORIZONTALE FLYBY-GEGNER", "E25-E36: seitliche Skillchecks. Nicht chase'n, sondern vorhalten und die Mitte kontrollieren."],
    cyber_drone: ["CYBER-DRONE-GEGNER", "E55-E61: technische Flugziele mit hoher Priorität. UV Laser, Anti-Pest Drone und frühes Fokussieren helfen."],
    raider_special: ["RAIDER-SPEZIALGEGNER", "Sondergegner wie Hornissen-Raider. Kleine Gruppen, aber hoher Druck: Ruhe halten und Schusslinie vorhalten."]
  });

  function isTutorialRun(app) {
    const mode = String(app?.gameMode || app?.pendingGameMode || app?.run?.mode || app?.run?.scoreMode || "").toLowerCase();
    const variant = String(app?.run?.arcadeVariant || app?.arcadeVariant || "").toLowerCase();
    return mode.includes("tutorial") || variant === "tutorial" || app?.run?.tutorialRun === true;
  }

  function state(app) {
    if (!app) return null;
    const root = app.tutorialFocus || (app.tutorialFocus = {
      seen: {},
      queue: [],
      active: null,
      dismissed: 0,
      lastScanAt: 0
    });
    root.seen ||= {};
    root.queue ||= [];
    return root;
  }

  function entityKey(kind, entity) {
    if (kind === "drop") return String(entity?.type || entity?.key || "");
    return String(entity?.key || entity?.type || entity?.spriteKey || "");
  }

  function copyFor(kind, key, entity) {
    const table = kind === "drop" ? DROP_COPY : ENEMY_COPY;
    const cfg = kind === "drop" ? global.CONFIG?.DROP_TYPES?.[key] : global.BCBSDCEnemies?.getTypeByKey?.(key);
    const fallbackTitle = String(cfg?.label || entity?.label || key || (kind === "drop" ? "ITEM" : "ENEMY")).toUpperCase();
    const fallbackText = kind === "drop"
      ? String(cfg?.note || "Neuer Drop. Lies ihn, entscheide schnell und bewege den Pod bewusst.")
      : String(cfg?.flightProfile || "Neuer Gegner. Beobachte Bewegungsmuster, Tempo und sichere Schussfenster.");
    if (table[key]) return table[key];
    if (kind === "enemy") {
      const family = ENEMY_FAMILY_COPY[String(cfg?.taxonomy || "").trim()];
      if (family) {
        const assetNr = Number(cfg?.assetNr || entity?.assetNr || 0);
        return [fallbackTitle, `${assetNr ? `E${assetNr}: ` : ""}${cfg?.descriptionDe || fallbackText}. ${family[1]}`];
      }
    }
    return [fallbackTitle, fallbackText];
  }

  function makeEntry(app, kind, entity, playRect) {
    const key = entityKey(kind, entity);
    if (!key) return null;
    const copy = copyFor(kind, key, entity);
    const size = Math.max(42, Math.min(140, Number(entity?.size || 56) * (kind === "enemy" ? 2.2 : 1.7)));
    return {
      id: `${kind}:${key}`,
      kind,
      key,
      title: copy[0],
      text: copy[1],
      sourceId: entity?.id || "",
      spriteKey: entity?.spriteKey || (kind === "enemy" ? entity?.key : ""),
      color: entity?.color || global.CONFIG?.DROP_TYPES?.[key]?.color || "#39FF14",
      sourceX: Number(entity?.x || 0),
      sourceY: Number(entity?.y || 0),
      sourceSize: size,
      playRect: playRect ? { x: Number(playRect.x || 0), y: Number(playRect.y || 0), w: Number(playRect.w || 0), h: Number(playRect.h || 0) } : null,
      startedAt: performance.now(),
      age: 0
    };
  }

  function shouldExplain(kind, entity, playRect) {
    if (!entity || entity.collected || entity.isDying) return false;
    const x = Number(entity.x || 0);
    const y = Number(entity.y || 0);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (playRect) {
      const margin = kind === "enemy" ? 80 : 60;
      const left = Number(playRect.x || 0);
      const top = Number(playRect.y || 0);
      const width = Math.max(1, Number(playRect.w || 0));
      const height = Math.max(1, Number(playRect.h || 0));
      const centerY = top + height * 0.5;
      if (x < left - margin || x > left + width + margin) return false;
      if (y < top - margin || y > top + height + margin) return false;
      // 1.5.8: Do not freeze on first visibility. The live gameplay entity
      // must have fallen at least to 50% of the gameplay field height first.
      if (y < centerY) return false;
    }
    return true;
  }

  function scan(app, playRect) {
    const st = state(app);
    if (!st || st.active || st.queue.length || !isTutorialRun(app)) return null;
    const drops = app?.combat?.drops || [];
    for (const drop of drops) {
      const key = entityKey("drop", drop);
      const id = `drop:${key}`;
      if (!key || st.seen[id] || !shouldExplain("drop", drop, playRect)) continue;
      st.seen[id] = true;
      st.queue.push(makeEntry(app, "drop", drop, playRect));
      break;
    }
    if (!st.queue.length) {
      const enemies = app?.combat?.enemies || [];
      for (const enemy of enemies) {
        if (enemy?.isBoss) continue;
        const key = entityKey("enemy", enemy);
        const id = `enemy:${key}`;
        if (!key || st.seen[id] || !shouldExplain("enemy", enemy, playRect)) continue;
        st.seen[id] = true;
        st.queue.push(makeEntry(app, "enemy", enemy, playRect));
        break;
      }
    }
    if (!st.active && st.queue.length) {
      st.active = st.queue.shift();
      st.playRect = playRect ? { x: Number(playRect.x || 0), y: Number(playRect.y || 0), w: Number(playRect.w || 0), h: Number(playRect.h || 0) } : null;
      app.fx ||= {};
      app.fx.screenShake = Math.max(0, Number(app.fx.screenShake || 0));
      try { global.BCBSDCAudio?.playSFX?.("click", { volume: 0.42 }); } catch (_) {}
    }
    return st.active;
  }

  function update(app, dt, playRect) {
    const st = state(app);
    if (!st || !isTutorialRun(app)) return false;
    if (!st.active) scan(app, playRect);
    if (st.active) {
      st.playRect = playRect ? { x: Number(playRect.x || 0), y: Number(playRect.y || 0), w: Number(playRect.w || 0), h: Number(playRect.h || 0) } : st.playRect;
      st.active.age = Math.max(0, Number(st.active.age || 0) + Math.max(0, Number(dt || 0)));
      return true;
    }
    return false;
  }

  function dismiss(app) {
    const st = state(app);
    if (!st?.active) return false;
    st.active = null;
    st.dismissed = Math.max(0, Number(st.dismissed || 0)) + 1;
    return true;
  }

  const FOCUS_FALL_SECONDS = 1.15;
  const FOCUS_ZOOM_SECONDS = 3.0;
  const FOCUS_APPROACH_TO_CENTER = 0.40; // 1.9.7: fall phase approaches 40% toward center before zoom starts.

  function clamp(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function easeInOutCubic(t) {
    const p = clamp(t, 0, 1);
    return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  }

  function ellipsizeToFit(ctx, text, maxW) {
    const raw = String(text || "").trim();
    if (!raw || ctx.measureText(raw).width <= maxW) return raw;
    let out = raw;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxW) out = out.slice(0, -1);
    return `${out || raw.slice(0, 1)}…`;
  }

  function wrapTextLines(ctx, text, maxW, maxLines) {
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = word;
        if (lines.length >= maxLines) break;
      } else if (ctx.measureText(test).width > maxW) {
        lines.push(ellipsizeToFit(ctx, test, maxW));
        line = "";
        if (lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length > maxLines) lines.length = maxLines;
    if (words.length && lines.length === maxLines) {
      const joined = lines.join(" ");
      if (joined.length < String(text || "").trim().length) lines[lines.length - 1] = ellipsizeToFit(ctx, lines[lines.length - 1], maxW);
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
    const lines = wrapTextLines(ctx, text, maxW, maxLines);
    for (let i = 0; i < lines.length; i += 1) ctx.fillText(lines[i], x, y + i * lineH);
    return lines.length;
  }

  function drawSubject(ctx, app, entry, cx, cy, size) {
    const sprite = app?.assets?.[entry.spriteKey];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = entry.color || "#39FF14";
    ctx.shadowBlur = 28;
    if (sprite?.complete && sprite.naturalWidth > 0 && sprite.naturalHeight > 0) {
      if (!global.BCBSDCSpriteAtlas?.drawAsset?.(ctx, app, sprite, entry.spriteKey, -size * 0.5, -size * 0.5, size, size)) {
        ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
      }
    } else {
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.5);
      grad.addColorStop(0, entry.color || "#39FF14");
      grad.addColorStop(0.72, entry.color || "#39FF14");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawOverlay(ctx, app, canvasW, canvasH) {
    const st = state(app);
    const entry = st?.active;
    if (!entry || !isTutorialRun(app)) return false;
    const age = Math.max(0, Number(entry.age || 0));
    const fallT = clamp(age / FOCUS_FALL_SECONDS, 0, 1);
    const zoomT = clamp((age - FOCUS_FALL_SECONDS) / FOCUS_ZOOM_SECONDS, 0, 1);
    const fallEase = easeInOutCubic(fallT);
    const zoomEase = easeInOutCubic(zoomT);
    const popupVisible = zoomT >= 1;
    const targetSize = Math.max(110, Math.min(Math.min(canvasW, canvasH) * 0.30, Number(entry.sourceSize || 90) * 2.35));
    const focusRect = entry.playRect || st.playRect || null;
    const rectX = Number(focusRect?.x ?? 0);
    const rectY = Number(focusRect?.y ?? 0);
    const rectW = Math.max(1, Number(focusRect?.w ?? canvasW));
    const rectH = Math.max(1, Number(focusRect?.h ?? canvasH));
    const targetX = rectX + rectW * 0.5;
    // 1.5.8: vertical gameplayfield center, not raw canvas center.
    const targetY = rectY + rectH * 0.50;
    const baseSize = Math.max(32, Number(entry.sourceSize || 64) * 0.72);
    const subjectSize = Math.max(36, baseSize + (targetSize - baseSize) * zoomEase);
    const startX = clamp(Number(entry.sourceX || targetX), Math.max(0, rectX) + baseSize * 0.55 + 12, Math.min(canvasW, rectX + rectW) - baseSize * 0.55 - 12);
    const visibleStartY = clamp(Number(entry.sourceY || targetY), rectY, Math.min(targetY, rectY + rectH));
    const preZoomX = startX + (targetX - startX) * FOCUS_APPROACH_TO_CENTER;
    const preZoomY = targetY;
    const fallX = startX + (preZoomX - startX) * fallEase;
    const fallY = visibleStartY + (preZoomY - visibleStartY) * fallEase;
    const cx = fallX + (targetX - fallX) * zoomEase;
    const cy = fallY + (targetY - fallY) * zoomEase;
    const safePad = Math.max(14, Math.min(28, canvasW * 0.035));
    const boxW = Math.min(canvasW - safePad * 2, Math.max(260, Math.min(720, canvasW * 0.72)));
    const boxX = Math.max(safePad, Math.min(canvasW - boxW - safePad, (canvasW - boxW) * 0.5));
    const boxY = Math.min(canvasH - 150, targetY + targetSize * 0.55 + Math.max(16, canvasH * 0.025));
    const boxH = Math.max(116, Math.min(196, canvasH - boxY - safePad));

    ctx.save();
    ctx.fillStyle = "rgba(2,6,12,0.72)";
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.globalAlpha = 0.16 + Math.max(fallEase * 0.22, zoomEase * 0.44);
    ctx.strokeStyle = entry.color || "#39FF14";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, subjectSize * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawSubject(ctx, app, entry, cx, cy, subjectSize);

    if (!popupVisible) {
      ctx.fillStyle = "rgba(255,255,255,0.74)";
      ctx.font = `800 ${Math.max(11, Math.min(14, canvasW * 0.028))}px system-ui, -apple-system, Segoe UI, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fallT < 1 ? "OBJEKT HAT 50% SPIELFELDHÖHE ERREICHT …" : "ZOOM-IN: OBJEKT WIRD ERKLÄRT …", canvasW * 0.5, Math.min(canvasH - 34, targetY + targetSize * 0.62 + 18));
      ctx.restore();
      return true;
    }

    ctx.fillStyle = "rgba(4,10,18,0.94)";
    ctx.strokeStyle = entry.color || "#39FF14";
    ctx.lineWidth = 2;
    const r = 18;
    ctx.beginPath();
    ctx.moveTo(boxX + r, boxY);
    ctx.lineTo(boxX + boxW - r, boxY);
    ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
    ctx.lineTo(boxX + boxW, boxY + boxH - r);
    ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
    ctx.lineTo(boxX + r, boxY + boxH);
    ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
    ctx.lineTo(boxX, boxY + r);
    ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = entry.color || "#39FF14";
    const titleSize = Math.max(16, Math.min(22, boxW * 0.055));
    const bodySize = Math.max(13, Math.min(16, boxW * 0.039));
    const hintSize = Math.max(10, Math.min(12, boxW * 0.032));
    const lineH = Math.max(18, Math.floor(bodySize * 1.38));
    ctx.font = `800 ${titleSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(ellipsizeToFit(ctx, entry.title || "TUTORIAL", boxW - 44), boxX + boxW * 0.5, boxY + Math.max(30, titleSize + 14));

    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `600 ${bodySize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "left";
    const maxBodyLines = Math.max(2, Math.min(4, Math.floor((boxH - 84) / lineH)));
    const lines = drawWrappedText(ctx, entry.text || "", boxX + 22, boxY + Math.max(58, titleSize + 36), boxW - 44, lineH, maxBodyLines);
    ctx.fillStyle = "rgba(255,255,255,0.62)";
    ctx.font = `700 ${hintSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(ellipsizeToFit(ctx, "KLICKEN / TIPPEN / TASTE DRÜCKEN: WEITER", boxW - 30), boxX + boxW * 0.5, Math.min(boxY + boxH - 18, boxY + 78 + lines * lineH));
    ctx.restore();
    return true;
  }

  function handleDismissEvent(event) {
    const app = global.app || global.BCBSDCApp || null;
    const active = state(app)?.active;
    if (!active) return;
    if (Number(active.age || 0) < FOCUS_FALL_SECONDS + FOCUS_ZOOM_SECONDS) return;
    if (event?.type === "keydown" && ["F5", "F12"].includes(event.key)) return;
    if (dismiss(app)) {
      event?.preventDefault?.();
      event?.stopPropagation?.();
    }
  }

  if (!global.__BCBSDCTutorialFocusListeners) {
    global.__BCBSDCTutorialFocusListeners = true;
    global.addEventListener?.("pointerdown", handleDismissEvent, true);
    global.addEventListener?.("keydown", handleDismissEvent, true);
  }

  global.BCBSDCTutorialFocus = Object.freeze({
    isTutorialRun,
    update,
    scan,
    dismiss,
    drawOverlay
  });
})(window);
