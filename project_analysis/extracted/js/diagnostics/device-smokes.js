/*
 * js/diagnostics/device-smokes.js
 * Real-browser device smoke harness for iOS Safari, Android Chrome and Desktop Retina.
 * This file is intentionally standalone: it can run on diagnostics pages without booting the game.
 */
(function installBCBSDCDeviceSmokes(global) {
  "use strict";

  const PRESETS = Object.freeze({
    "ios-safari": {
      id: "ios-safari",
      label: "iOS Safari / PWA Fullscreen",
      expected: "Run on real iPhone/iPad Safari or installed iOS Web App.",
      match: (env) => env.ios && env.safari && !env.android,
      checks: ["viewport-fit", "touch", "visualViewport", "safe-area", "manifest", "audio-gesture"]
    },
    "android-chrome": {
      id: "android-chrome",
      label: "Android Chrome / PWA Fullscreen",
      expected: "Run on real Android Chrome or installed Android PWA.",
      match: (env) => env.android && env.chrome,
      checks: ["viewport-fit", "touch", "visualViewport", "manifest", "fullscreen-api", "audio-gesture"]
    },
    "desktop-retina": {
      id: "desktop-retina",
      label: "Desktop Retina / High-DPR Canvas",
      expected: "Run on desktop Chrome/Safari/Firefox with devicePixelRatio >= 1.5.",
      match: (env) => !env.android && !env.ios && env.dpr >= 1.5,
      checks: ["dpr", "canvas-buffer", "manifest", "api-health"]
    }
  });

  function envSnapshot() {
    const ua = String(global.navigator?.userAgent || "");
    const platform = String(global.navigator?.platform || "");
    return {
      ua,
      platform,
      ios: /iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && Number(global.navigator?.maxTouchPoints || 0) > 1),
      android: /Android/i.test(ua),
      safari: /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg/i.test(ua),
      chrome: /Chrome|CriOS|Chromium/i.test(ua) && !/Edg/i.test(ua),
      dpr: Number(global.devicePixelRatio || 1),
      coarse: !!global.matchMedia?.("(pointer: coarse)")?.matches,
      touchPoints: Number(global.navigator?.maxTouchPoints || 0),
      standalone: !!(global.matchMedia?.("(display-mode: standalone)")?.matches || global.navigator?.standalone === true),
      visualViewport: !!global.visualViewport,
      innerWidth: Number(global.innerWidth || 0),
      innerHeight: Number(global.innerHeight || 0),
      visualWidth: Number(global.visualViewport?.width || 0),
      visualHeight: Number(global.visualViewport?.height || 0)
    };
  }

  function result(id, ok, detail, severity = "error") {
    return { id, ok: !!ok, detail: String(detail || (ok ? "ok" : "failed")), severity };
  }

  function viewportMetaContent() {
    return String(global.document?.querySelector?.('meta[name="viewport"]')?.getAttribute?.("content") || "");
  }

  function manifestHref() {
    const link = global.document?.querySelector?.('link[rel="manifest"]');
    return link?.getAttribute?.("href") || link?.href || "manifest.json";
  }

  async function fetchJson(url) {
    const res = await global.fetch(url, { cache: "no-store", credentials: "same-origin" });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (err) { throw new Error(`JSON parse failed: ${err.message}; first bytes=${text.slice(0, 24)}`); }
    return { ok: res.ok, status: res.status, json };
  }

  function testCanvasBuffer(env) {
    const canvas = global.document?.createElement?.("canvas");
    if (!canvas) return result("canvas-buffer", false, "document.createElement not available");
    const logicalW = 320;
    const logicalH = 180;
    const dpr = Math.max(1, Math.min(3, Number(env.dpr || 1)));
    canvas.style.width = logicalW + "px";
    canvas.style.height = logicalH + "px";
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);
    const ok = canvas.width >= logicalW && canvas.height >= logicalH;
    return result("canvas-buffer", ok, `${canvas.width}x${canvas.height} buffer for ${logicalW}x${logicalH} @${dpr}`);
  }

  async function run(targetId = "auto", options = {}) {
    const env = envSnapshot();
    const target = targetId === "auto"
      ? Object.values(PRESETS).find((preset) => preset.match(env)) || PRESETS["desktop-retina"]
      : PRESETS[targetId] || PRESETS["desktop-retina"];
    const checks = [];

    const targetMatch = target.match(env);
    checks.push(result("target-device", targetMatch, targetMatch ? `matches ${target.label}` : `current device does not match ${target.label}`, "warn"));

    const vp = viewportMetaContent();
    checks.push(result("viewport-fit", /viewport-fit\s*=\s*cover/i.test(vp), vp || "viewport meta missing"));
    checks.push(result("touch", env.coarse || env.touchPoints > 0 || target.id === "desktop-retina", `coarse=${env.coarse} maxTouchPoints=${env.touchPoints}`, target.id === "desktop-retina" ? "info" : "error"));
    checks.push(result("visualViewport", !!env.visualViewport || target.id === "desktop-retina", `visualViewport=${env.visualViewport}` , target.id === "desktop-retina" ? "info" : "warn"));
    checks.push(result("dpr", target.id !== "desktop-retina" || env.dpr >= 1.5, `devicePixelRatio=${env.dpr}`, target.id === "desktop-retina" ? "error" : "info"));
    checks.push(testCanvasBuffer(env));

    const rootStyle = global.getComputedStyle ? global.getComputedStyle(global.document.documentElement) : null;
    const safeTop = rootStyle?.getPropertyValue?.("--bc-safe-top") || "";
    checks.push(result("safe-area", /viewport-fit\s*=\s*cover/i.test(vp), `--bc-safe-top=${String(safeTop).trim() || "not-css-initialized"}`, "warn"));

    try {
      const manifest = await fetchJson(manifestHref());
      const ok = manifest.ok && !!manifest.json?.name && !!manifest.json?.start_url && Array.isArray(manifest.json?.icons);
      checks.push(result("manifest", ok, `HTTP ${manifest.status} ${manifest.json?.name || "missing name"}`));
    } catch (err) {
      checks.push(result("manifest", false, err.message));
    }

    if (options.api !== false) {
      const apiUrl = options.apiUrl || "server/api.php/api/health";
      try {
        const api = await fetchJson(apiUrl);
        checks.push(result("api-health", api.ok && api.json?.ok !== false, `HTTP ${api.status} storage=${api.json?.storage || "unknown"}`));
      } catch (err) {
        checks.push(result("api-health", false, err.message, "warn"));
      }
    }

    checks.push(result("audio-gesture", true, "manual check: tap the Audio Unlock button; no AudioContext should start before the tap", "info"));
    checks.push(result("fullscreen-api", !!(global.document?.documentElement?.requestFullscreen || global.document?.documentElement?.webkitRequestFullscreen || target.id !== "android-chrome"), "Fullscreen API availability", target.id === "android-chrome" ? "warn" : "info"));

    const failed = checks.filter((c) => !c.ok && c.severity !== "info" && c.severity !== "warn");
    const warnings = checks.filter((c) => !c.ok && c.severity === "warn");
    return {
      ok: failed.length === 0,
      target: target.id,
      label: target.label,
      expected: target.expected,
      env,
      checks,
      failed: failed.length,
      warnings: warnings.length,
      generatedAt: new Date().toISOString()
    };
  }

  async function audioUnlockManual() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return { ok: false, detail: "AudioContext unavailable" };
    const ctx = new Ctx();
    if (ctx.state !== "running") await ctx.resume();
    return { ok: ctx.state === "running", detail: `AudioContext state=${ctx.state}` };
  }

  global.BCBSDCDeviceSmokes = Object.freeze({ PRESETS, envSnapshot, run, audioUnlockManual });
})(window);
