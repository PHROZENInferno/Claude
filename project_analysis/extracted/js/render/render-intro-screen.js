/**
 * render/render-intro-screen.js
 * -----------------------------------------------------------------------------
 * Intro-/Loading-Screen inklusive Riss-Progressbar.
 *
 * Phase 6 Screen-Renderer-Split: Diese Datei erweitert Renderer.prototype mit
 * einer fachlich abgegrenzten Screen-Gruppe. Die Render-Pipeline ruft weiterhin
 * dieselben Methodennamen auf.
 */
(function (global) {
  "use strict";
  const Renderer = global.Renderer;
  if (!Renderer) throw new Error("Renderer must be loaded before render/render-intro-screen.js");


function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(Number(r) || 0, w * 0.5, h * 0.5));
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, rr);
    return;
  }
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
}

function fitIntroText(ctx, text, maxWidth) {
  const raw = String(text || "");
  if (!raw) return "";
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let out = raw;
  while (out.length > 3 && ctx.measureText(out + "…").width > maxWidth) out = out.slice(0, -1);
  return out.length > 3 ? out + "…" : raw.slice(0, 3);
}

function drawIntroInstallHint(renderer, app, hint, canvasW, canvasH) {
  if (!hint?.show) {
    if (app?.ui) {
      app.ui.pwaInstallButton = null;
      app.ui.pwaInstallHintRect = null;
    }
    return;
  }
  const ctx = renderer.ctx;
  const UI = window.UI || {};
  const start = UI.startButton || app?.ui?.startButton || { x: canvasW * 0.5 - 150, y: canvasH - 76, w: 300, h: 56 };
  const safe = app?.device?.safeArea || app?.safeArea || { top: 0, right: 0, bottom: 0, left: 0 };
  const safeTop = Math.max(0, Number(safe.top || 0));
  const safeLeft = Math.max(0, Number(safe.left || 0));
  const safeRight = Math.max(0, Number(safe.right || 0));
  const contentW = Math.max(1, canvasW - safeLeft - safeRight);
  const mobile = !!(app?.device?.isMobile || canvasW < 720 || canvasH < 720);
  const lineH = mobile ? 14 : 16;
  const titleH = mobile ? 18 : 20;
  const canButton = !!hint.buttonEnabled && !!hint.buttonLabel;
  const buttonH = canButton ? (mobile ? 30 : 32) : 0;
  const lines = Array.isArray(hint.lines) ? hint.lines.slice(0, 3) : [];
  const desiredH = 16 + titleH + 6 + Math.max(1, lines.length) * lineH + (canButton ? buttonH + 10 : 4);
  const maxH = Math.max(62, Math.min(138, Number(start.y || canvasH) - safeTop - 18));
  const cardH = Math.max(64, Math.min(desiredH, maxH));
  const cardW = Math.round(Math.max(260, Math.min(contentW - 20, mobile ? canvasW * 0.9 : 520)));
  const x = Math.round(safeLeft + (contentW - cardW) * 0.5);
  const y = Math.round(Math.max(safeTop + 10, Number(start.y || canvasH) - cardH - (mobile ? 9 : 14)));

  app.ui ||= {};
  app.ui.pwaInstallHintRect = { x, y, w: cardW, h: cardH };
  app.ui.pwaInstallButton = null;

  ctx.save();
  ctx.shadowColor = "rgba(0,255,180,0.38)";
  ctx.shadowBlur = 18;
  roundRectPath(ctx, x, y, cardW, cardH, 16);
  ctx.fillStyle = "rgba(4, 14, 22, 0.82)";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "rgba(120,255,220,0.72)";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = mobile ? "800 13px Arial" : "800 15px Arial";
  ctx.fillStyle = "rgba(235,255,250,0.96)";
  const title = fitIntroText(ctx, hint.title, cardW - 28);
  ctx.fillText(title, x + cardW * 0.5, y + 15);

  ctx.font = mobile ? "700 10.5px Arial" : "700 12px Arial";
  ctx.fillStyle = "rgba(205,245,240,0.88)";
  const textMaxW = cardW - 28;
  const firstLineY = y + 35;
  const maxLines = canButton ? Math.max(1, Math.floor((cardH - 56 - buttonH) / lineH)) : Math.max(1, Math.floor((cardH - 42) / lineH));
  lines.slice(0, maxLines).forEach((line, idx) => {
    ctx.fillText(fitIntroText(ctx, line, textMaxW), x + cardW * 0.5, firstLineY + idx * lineH);
  });

  if (canButton) {
    const bw = Math.round(Math.max(126, Math.min(190, cardW - 34)));
    const bh = buttonH;
    const bx = Math.round(x + (cardW - bw) * 0.5);
    const by = Math.round(y + cardH - bh - 8);
    const button = {
      id: "pwa:install",
      key: "pwa:install",
      gateId: "pwa_install",
      x: bx,
      y: by,
      w: bw,
      h: bh,
      visible: true,
      label: hint.buttonLabel,
      labelKey: "intro.pwa.install",
      fallbackLabel: "INSTALLIEREN"
    };
    app.ui.pwaInstallButton = button;
    const hot = app?.pointer?.hoverId === "pwa:install";
    const down = app?.pointer?.downId === "pwa:install";
    if (typeof renderer.drawSciFiButton === "function") {
      renderer.drawSciFiButton(button, hint.buttonLabel, down ? "hit" : hot ? "hover" : "normal");
    } else {
      roundRectPath(ctx, bx, by, bw, bh, 12);
      ctx.fillStyle = down ? "rgba(0,255,170,0.36)" : hot ? "rgba(0,255,170,0.25)" : "rgba(0,255,170,0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(170,255,230,0.82)";
      ctx.stroke();
      ctx.font = mobile ? "900 11px Arial" : "900 12px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(fitIntroText(ctx, hint.buttonLabel, bw - 18), bx + bw * 0.5, by + bh * 0.5);
    }
  }
  ctx.restore();
}

Renderer.prototype.renderIntro = function renderIntro(app) {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const frame = typeof this.resetMainCanvasState === "function"
      ? this.resetMainCanvasState({ clear: false })
      : { width: canvas.width, height: canvas.height };
    const canvasW = Math.max(1, Number(frame?.width || canvas.width));
    const canvasH = Math.max(1, Number(frame?.height || canvas.height));

    /**
     * Voller Canvas-State-Reset.
     *
     * 1.3.93: erfolgt ueber resetMainCanvasState(), damit der DPR-Transform nach
     * dem Reset erhalten bleibt und der Intro-Startbutton in CSS-Pixeln liegt.
     */

    this.drawIntroBackground(app);

    /**
     * Leichte Abdunklung über dem Hintergrund.
     */
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(0, 0, canvasW, canvasH);

const barW = Math.max(240, Math.min(760, canvasW * 0.74) * 0.68);
const barH = 54;
const barX = (canvasW - barW) * 0.5;
const bottomMargin = Math.max(18, Math.round(canvasH * 0.03));
const barY = canvasH - barH - bottomMargin;

if (!app.readyToStart) {
  const p = Utils.clamp(app.loadingProgress, 0, 1);

  /**
   * Mittellinie des Risses.
   * Die Füllung folgt exakt dieser Linie.
   */
  const spine = [
    { x: 0.00, y: 0.62 },
    { x: 0.08, y: 0.42 },
    { x: 0.16, y: 0.48 },
    { x: 0.24, y: 0.34 },
    { x: 0.33, y: 0.52 },
    { x: 0.43, y: 0.38 },
    { x: 0.54, y: 0.46 },
    { x: 0.64, y: 0.30 },
    { x: 0.73, y: 0.54 },
    { x: 0.84, y: 0.36 },
    { x: 0.93, y: 0.44 },
    { x: 1.00, y: 0.22 }
  ];

  const upper = [
    { x: 0.00, y: 0.50 },
    { x: 0.07, y: 0.18 },
    { x: 0.15, y: 0.36 },
    { x: 0.24, y: 0.10 },
    { x: 0.34, y: 0.42 },
    { x: 0.45, y: 0.22 },
    { x: 0.55, y: 0.48 },
    { x: 0.66, y: 0.16 },
    { x: 0.76, y: 0.38 },
    { x: 0.88, y: 0.12 },
    { x: 1.00, y: 0.30 }
  ];

  const lower = [
    { x: 1.00, y: 0.30 },
    { x: 0.94, y: 0.72 },
    { x: 0.84, y: 0.58 },
    { x: 0.73, y: 0.90 },
    { x: 0.62, y: 0.62 },
    { x: 0.50, y: 0.84 },
    { x: 0.39, y: 0.56 },
    { x: 0.28, y: 0.88 },
    { x: 0.17, y: 0.64 },
    { x: 0.08, y: 0.82 },
    { x: 0.00, y: 0.50 }
  ];

  function sx(pt) {
    return barX + pt.x * barW;
  }

  function sy(pt) {
    return barY + pt.y * barH;
  }

  function traceOuterCrack() {
    ctx.beginPath();
    ctx.moveTo(sx(upper[0]), sy(upper[0]));

    for (let i = 1; i < upper.length; i++) {
      ctx.lineTo(sx(upper[i]), sy(upper[i]));
    }

    for (let i = 0; i < lower.length; i++) {
      ctx.lineTo(sx(lower[i]), sy(lower[i]));
    }

    ctx.closePath();
  }

  function getTotalLength(points) {
    let len = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const ax = sx(points[i]);
      const ay = sy(points[i]);
      const bx = sx(points[i + 1]);
      const by = sy(points[i + 1]);

      len += Math.hypot(bx - ax, by - ay);
    }

    return len;
  }

  function getPointAtProgress(points, progress) {
    const total = getTotalLength(points);
    const target = total * progress;

    let walked = 0;

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];

      const ax = sx(a);
      const ay = sy(a);
      const bx = sx(b);
      const by = sy(b);

      const segLen = Math.hypot(bx - ax, by - ay);

      if (walked + segLen >= target) {
        const local = (target - walked) / Math.max(0.0001, segLen);

        return {
          x: ax + (bx - ax) * local,
          y: ay + (by - ay) * local,
          index: i
        };
      }

      walked += segLen;
    }

    const last = points[points.length - 1];

    return {
      x: sx(last),
      y: sy(last),
      index: points.length - 2
    };
  }

  function traceFilledSpine(points, progress) {
    const head = getPointAtProgress(points, progress);

    ctx.beginPath();
    ctx.moveTo(sx(points[0]), sy(points[0]));

    for (let i = 1; i <= head.index; i++) {
      ctx.lineTo(sx(points[i]), sy(points[i]));
    }

    ctx.lineTo(head.x, head.y);

    return head;
  }

  /**
   * Dunkle Rissform.
   */
  ctx.save();
  ctx.shadowColor = "rgba(0, 255, 190, 0.35)";
  ctx.shadowBlur = 18;

  ctx.fillStyle = "rgba(4, 10, 16, 0.92)";
  traceOuterCrack();
  ctx.fill();

  ctx.restore();

  /**
   * Außenkontur.
   */
  ctx.strokeStyle = "rgba(170, 245, 255, 0.85)";
  ctx.lineWidth = 2.5;
  traceOuterCrack();
  ctx.stroke();

  /**
   * Füllung folgt dem Risswinkel.
   */
  ctx.save();

  traceOuterCrack();
  ctx.clip();

  const head = getPointAtProgress(spine, p);

  ctx.shadowColor = "rgba(0, 255, 180, 0.95)";
  ctx.shadowBlur = 22;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const energy = ctx.createLinearGradient(barX, barY, barX + barW, barY + barH);
  energy.addColorStop(0.00, "#caffff");
  energy.addColorStop(0.25, "#37f5ff");
  energy.addColorStop(0.55, "#00ff9a");
  energy.addColorStop(0.80, "#ffe866");
  energy.addColorStop(1.00, "#ff7a00");

  /**
   * Breiter Energiekörper.
   */
  ctx.strokeStyle = energy;
  ctx.lineWidth = barH * 0.4;
  traceFilledSpine(spine, p);
  ctx.stroke();

  /**
   * Heller Innenkern.
   */
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = barH * 0.08;
  traceFilledSpine(spine, p);
  ctx.stroke();

  /**
   * Kleine Nebenzweige im gefüllten Bereich.
   */
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = "rgba(120,255,220,0.9)";
  ctx.lineWidth = 1.4;

  for (let i = 1; i < spine.length - 1; i++) {
    if (spine[i].x > p) continue;

    const px = sx(spine[i]);
    const py = sy(spine[i]);
    const dir = i % 2 === 0 ? -1 : 1;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(
      px + barW * 0.045,
      py + dir * barH * 0.28
    );
    ctx.stroke();
  }

  ctx.restore();

  /**
   * Echte Spitze sitzt auf dem aktuellen Punkt der Risslinie.
   */
  if (p > 0.02 && p < 0.995) {
    ctx.save();
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 26;
    ctx.fillStyle = "#ffffff";

    ctx.beginPath();
    ctx.arc(head.x, head.y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Prozenttext.
   */
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 16px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 6;
  ctx.fillText(`${Math.round(p * 100)}%`, canvasW * 0.5, barY - 12);

  const labelRaw = String(app?.loading?.label || "Loading").replace(/\s+/g, " ").trim();
  const maxChars = canvasW < 520 ? 34 : 56;
  const label = labelRaw.length > maxChars ? labelRaw.slice(0, maxChars - 1) + "…" : labelRaw;
  const dots = ".".repeat((Math.floor((performance.now ? performance.now() : Date.now()) / 420) % 3) + 1);
  ctx.font = canvasW < 520 ? "700 11px Arial" : "700 13px Arial";
  ctx.fillStyle = "rgba(210,250,255,0.88)";
  ctx.fillText(`${label}${p < 0.995 ? dots : ""}`, canvasW * 0.5, barY + barH + 14);
  ctx.shadowBlur = 0;

  return;
}
   /**
 * ---------------------------------------------------------------------------
 * INTRO STARTBUTTON
 * ---------------------------------------------------------------------------
 * Nach der Ladephase wird der Startbutton als Gate-Button gezeichnet.
 *
 * Wichtig:
 * - updateHover() setzt aktuell hoverId = "start".
 * - pointer.downId wird ebenfalls "start".
 * - UI.startButton.id ist aber "start:start".
 *
 * Deshalb prüfen wir hier bewusst beide Varianten:
 * - "start"
 * - UI.startButton.id
 *
 * Außerdem muss updateGateButtonVisualState() aufgerufen werden,
 * sonst bekommt der Gate-Cache nie gateHover/clickFlash-Werte.
 */
if (app.scene === (window.Scenes?.INTRO || "intro") && app.readyToStart) {
const startHot =
  app.pointer.hoverId === "start" ||
  app.pointer.hoverId === UI.startButton.id;

const startDown =
  app.pointer.downId === "start" ||
  app.pointer.downId === UI.startButton.id;

const state = startDown
  ? "hit"
  : startHot
    ? "hover"
    : "normal";


const installHint = window.BCBSDCPWAInstall?.getIntroHint?.(app) || null;
drawIntroInstallHint(this, app, installHint, canvasW, canvasH);

/**
 * Gate-Hover-/Click-Werte weich animieren.
 * Ohne diesen Aufruf bleibt der Intro-Button visuell immer im Normalzustand.
 */
this.updateGateButtonVisualState(
  UI.startButton,
  startHot,
  startDown
);

this.drawSciFiButton(
  UI.startButton,
  UI.startButton.label || "Start Game",
  state
);

}
  };

})(window);
