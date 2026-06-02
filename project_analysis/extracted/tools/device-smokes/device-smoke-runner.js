(function installBCBSDCDeviceSmoke(global) {
  "use strict";

  const BUILD_CLIENT = "BCBSDC2-1.9.8";
  const TARGETS = {
    "ios-safari": {
      label: "iOS Safari",
      expect: "iOS/iPadOS Safari, preferably installed/standalone once and normal Safari once.",
      auto(ua) { return /iPad|iPhone|iPod/.test(ua) && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua); },
      checks: { touch: true, visualViewport: true, dprMin: 2, fullscreenMayBeMissing: true }
    },
    "android-chrome": {
      label: "Android Chrome",
      expect: "Android Chrome, normal tab and PWA/standalone if installed.",
      auto(ua) { return /Android/i.test(ua) && /Chrome|Chromium/i.test(ua) && !/EdgA|OPR/i.test(ua); },
      checks: { touch: true, visualViewport: true, dprMin: 1.5, fullscreen: true }
    },
    "desktop-retina": {
      label: "Desktop Retina",
      expect: "Desktop browser on high-DPI/Retina display.",
      auto(ua) { return !/Android|iPad|iPhone|iPod|Mobile/i.test(ua); },
      checks: { touch: false, visualViewport: false, dprMin: 1.5, fullscreen: true }
    }
  };

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  let target = params.get("target") || "auto";
  const report = { target, generatedAt: "", checks: [], manual: {}, environment: {} };

  function detectTarget() {
    if (target !== "auto" && TARGETS[target]) return target;
    const ua = navigator.userAgent;
    return Object.keys(TARGETS).find((key) => TARGETS[key].auto(ua)) || "desktop-retina";
  }

  function add(id, label, pass, details = "", warn = false) {
    const state = pass ? "pass" : (warn ? "warn" : "fail");
    report.checks.push({ id, label, state, pass: !!pass, details });
  }

  async function fetchJson(path) {
    try {
      const res = await fetch(path + (path.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(BUILD_CLIENT) + "&smoke=" + Date.now(), { cache: "no-store", credentials: "same-origin" });
      return { ok: res.ok, status: res.status, json: await res.json() };
    } catch (err) {
      return { ok: false, status: 0, error: String(err && err.message || err), json: null };
    }
  }

  function testCanvasDpr() {
    const dpr = Math.max(1, global.devicePixelRatio || 1);
    const canvas = document.createElement("canvas");
    canvas.style.width = "128px";
    canvas.style.height = "80px";
    canvas.width = Math.round(128 * dpr);
    canvas.height = Math.round(80 * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ok: canvas.width >= 128 && canvas.height >= 80 && !!ctx, width: canvas.width, height: canvas.height, dpr };
  }

  async function runAuto() {
    const key = detectTarget();
    const cfg = TARGETS[key];
    report.target = key;
    report.generatedAt = new Date().toISOString();
    report.checks = [];
    report.environment = {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      dpr: global.devicePixelRatio || 1,
      innerWidth,
      innerHeight,
      visualViewport: global.visualViewport ? { width: global.visualViewport.width, height: global.visualViewport.height, scale: global.visualViewport.scale } : null,
      maxTouchPoints: navigator.maxTouchPoints || 0,
      standalone: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
      online: navigator.onLine
    };

    const uaOk = cfg.auto(navigator.userAgent);
    add("target-ua", `${cfg.label}: Zielgerät erkannt`, uaOk, cfg.expect, key === "desktop-retina");
    add("viewport-fit", "viewport-fit=cover aktiv", /viewport-fit=cover/.test(document.querySelector('meta[name="viewport"]')?.content || ""), document.querySelector('meta[name="viewport"]')?.content || "missing");
    add("visual-viewport", "VisualViewport API", cfg.checks.visualViewport ? !!global.visualViewport : true, cfg.checks.visualViewport ? "mobile viewport sync benötigt" : "desktop optional", !cfg.checks.visualViewport);
    add("dpr", `DPR >= ${cfg.checks.dprMin}`, (global.devicePixelRatio || 1) >= cfg.checks.dprMin, `dpr=${global.devicePixelRatio || 1}`, key === "desktop-retina");
    add("touch", "Touch/Pointer-Basis", cfg.checks.touch ? (navigator.maxTouchPoints || 0) > 0 : true, `maxTouchPoints=${navigator.maxTouchPoints || 0}`, !cfg.checks.touch);
    add("fullscreen-api", "Fullscreen API vorhanden", cfg.checks.fullscreen ? !!document.documentElement.requestFullscreen : true, cfg.checks.fullscreenMayBeMissing ? "iOS Safari kann requestFullscreen einschränken" : "requestFullscreen", !!cfg.checks.fullscreenMayBeMissing);
    add("audio-api", "AudioContext API vorhanden", !!(global.AudioContext || global.webkitAudioContext), "kein Auto-Start: manueller Gesture-Button nötig");
    const c = testCanvasDpr();
    add("canvas-dpr", "Canvas DPR Buffer/Transform", c.ok, `${c.width}×${c.height} @ ${c.dpr}`);
    const manifest = await fetchJson("../manifest.json");
    add("manifest-json", "manifest.json gültig", manifest.ok && manifest.json?.version === "1.9.8" && manifest.json?.x_client_version === BUILD_CLIENT, `${manifest.status} / ${manifest.json?.version || manifest.error || "no json"}`);
    render();
  }

  async function runGestureChecks() {
    const manual = { at: new Date().toISOString() };
    manual.pointerEvent = "PointerEvent" in global;
    manual.lastActivation = navigator.userActivation ? { isActive: navigator.userActivation.isActive, hasBeenActive: navigator.userActivation.hasBeenActive } : null;
    try {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC) {
        const ctx = new AC();
        if (ctx.state !== "running") await ctx.resume();
        manual.audioContextState = ctx.state;
        await ctx.close?.();
      } else {
        manual.audioContextState = "unsupported";
      }
    } catch (err) {
      manual.audioError = String(err && err.message || err);
    }
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        manual.fullscreen = !!document.fullscreenElement;
        await document.exitFullscreen?.();
      } else {
        manual.fullscreen = "unsupported";
      }
    } catch (err) {
      manual.fullscreenError = String(err && err.message || err);
    }
    report.manual = manual;
    render();
  }

  function render() {
    const results = $("results");
    const selected = detectTarget();
    $("targetSelect").value = target === "auto" ? "auto" : selected;
    const cards = report.checks.map((c) => `<div class="card ${c.state}"><h2>${c.label}</h2><p><code>${c.state.toUpperCase()}</code></p><p>${String(c.details || "").replace(/[<>&]/g, (ch) => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[ch]))}</p></div>`);
    if (report.manual && Object.keys(report.manual).length) {
      cards.push(`<div class="card ${report.manual.audioContextState === 'running' ? 'pass' : 'warn'}"><h2>Manual Gesture</h2><p>Audio: <code>${report.manual.audioContextState || report.manual.audioError || 'not run'}</code></p><p>Fullscreen: <code>${report.manual.fullscreen ?? report.manual.fullscreenError ?? 'not run'}</code></p></div>`);
    }
    results.innerHTML = cards.join("");
    $("report").textContent = JSON.stringify(report, null, 2);
  }

  $("rerun")?.addEventListener("click", runAuto);
  $("gesture")?.addEventListener("click", runGestureChecks);
  $("copy")?.addEventListener("click", async () => {
    const text = JSON.stringify(report, null, 2);
    try { await navigator.clipboard.writeText(text); } catch { prompt("Report kopieren:", text); }
  });
  $("targetSelect")?.addEventListener("change", (ev) => {
    target = ev.target.value;
    const url = new URL(location.href);
    url.searchParams.set("target", target);
    history.replaceState(null, "", url);
    runAuto();
  });

  runAuto();
})(window);

/* Source baseline: 1.4.9 */
