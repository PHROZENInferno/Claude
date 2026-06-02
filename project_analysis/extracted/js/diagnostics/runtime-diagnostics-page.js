(function installRuntimeDiagnostics(global) {
  "use strict";

  const BUILD_CLIENT = "BCBSDC2-1.9.8";
  const $ = (id) => document.getElementById(id);
  const state = { report: null };

  function status(ok, warn = false) {
    return ok ? "ok" : (warn ? "warn" : "fail");
  }

  async function fetchText(path) {
    const url = path + (path.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(BUILD_CLIENT) + "&diag=" + Date.now();
    const started = performance.now();
    try {
      const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
      const text = await res.text();
      return { ok: res.ok, status: res.status, contentType: res.headers.get("content-type") || "", text, ms: Math.round(performance.now() - started), url };
    } catch (err) {
      return { ok: false, status: 0, contentType: "", text: "", error: String(err && err.message || err), ms: Math.round(performance.now() - started), url };
    }
  }

  function parseBuildMarker(text) {
    const get = (key) => ((text.match(new RegExp("\\b" + key + "\\s*:\\s*[\\\"]([^\\\"]+)[\\\"]")) || [])[1] || "");
    return {
      version: get("VERSION"),
      clientVersion: get("CLIENT_VERSION"),
      sourceVersion: get("SOURCE_VERSION"),
      buildHash: get("BUILD_HASH"),
      gitHash: get("GIT_HASH") || get("GIT_COMMIT"),
      channel: get("BUILD_CHANNEL")
    };
  }

  function parseLoaderManifest(text) {
    const scripts = Array.from(text.matchAll(/"(js\/[^"]+\.js|src\/version\.js)"/g)).map((m) => m[1]);
    const blocks = Array.from(text.matchAll(/id:\s*"([^"]+)"/g)).map((m) => m[1]);
    return { scripts: Array.from(new Set(scripts)), blocks, scriptCount: scripts.length };
  }

  function safeJson(text) {
    try { return JSON.parse(text); } catch (err) { return null; }
  }

  async function run() {
    const [versionFile, manifestJson, webmanifest, loaderManifest, health, info] = await Promise.all([
      fetchText("src/version.js"),
      fetchText("manifest.json"),
      fetchText("manifest.webmanifest"),
      fetchText("js/boot/loader-manifest.js"),
      fetchText("server/api.php/health"),
      fetchText("server/api.php/info")
    ]);

    const build = parseBuildMarker(versionFile.text || "");
    const manifest = safeJson(manifestJson.text || "");
    const webmanifestJson = safeJson(webmanifest.text || "");
    const loader = parseLoaderManifest(loaderManifest.text || "");
    const healthJson = safeJson(health.text || "");
    const infoJson = safeJson(info.text || "");
    const vv = global.visualViewport || null;
    const safeArea = getComputedStyle(document.documentElement);

    const report = {
      generatedAt: new Date().toISOString(),
      build,
      manifest: {
        activeLink: document.querySelector('link[rel="manifest"]')?.href || "manifest.json",
        manifestJson: { ok: manifestJson.ok && !!manifest, status: manifestJson.status, version: manifest?.version || "", clientVersion: manifest?.x_client_version || "" },
        webmanifest: { ok: webmanifest.ok && !!webmanifestJson, status: webmanifest.status, version: webmanifestJson?.version || "", clientVersion: webmanifestJson?.x_client_version || "" }
      },
      loader: {
        ok: loaderManifest.ok && loader.blocks.length > 0,
        manifestVersion: (loaderManifest.text.match(/version:\s*"([^"]+)"/) || [])[1] || "",
        blockCount: loader.blocks.length,
        blocks: loader.blocks,
        scriptCount: loader.scriptCount,
        liveStatus: global.BCBSDC_LOADER_STATUS || null
      },
      api: {
        health: { ok: !!healthJson?.ok, status: health.status, storage: healthJson?.storage || "unknown", version: healthJson?.version || "", error: healthJson?.error || health.error || "" },
        info: { ok: !!infoJson?.ok, status: info.status, storage: infoJson?.storage || infoJson?.mode || "unknown", version: infoJson?.version || infoJson?.api_version || "", error: infoJson?.error || info.error || "" }
      },
      device: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        standalone: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
        online: navigator.onLine,
        dpr: global.devicePixelRatio || 1,
        viewport: { width: innerWidth, height: innerHeight, visualWidth: vv?.width || null, visualHeight: vv?.height || null },
        safeAreaCss: {
          top: safeArea.getPropertyValue("--bc-safe-top") || "env(safe-area-inset-top)",
          right: safeArea.getPropertyValue("--bc-safe-right") || "env(safe-area-inset-right)",
          bottom: safeArea.getPropertyValue("--bc-safe-bottom") || "env(safe-area-inset-bottom)",
          left: safeArea.getPropertyValue("--bc-safe-left") || "env(safe-area-inset-left)"
        },
        features: {
          visualViewport: !!global.visualViewport,
          pointerEvent: "PointerEvent" in global,
          touch: navigator.maxTouchPoints || 0,
          requestFullscreen: !!document.documentElement.requestFullscreen,
          screenOrientation: !!screen.orientation,
          audioContext: !!(global.AudioContext || global.webkitAudioContext)
        }
      }
    };

    state.report = report;
    render(report);
  }

  function row(key, value, cls = "") {
    return `<dt>${key}</dt><dd${cls ? ` class="${cls}"` : ""}>${String(value ?? "").replace(/[<>&]/g, (ch) => ({'<':'&lt;','>':'&gt;','&':'&amp;'}[ch]))}</dd>`;
  }

  function section(title, rows) {
    return `<section><h2>${title}</h2><dl>${rows.join("")}</dl></section>`;
  }

  function render(report) {
    const diag = $("diagnostics");
    const manifestOk = report.manifest.manifestJson.ok && report.manifest.manifestJson.version === report.build.version;
    const loaderOk = report.loader.ok && report.loader.blockCount >= 8;
    diag.innerHTML = [
      section("Build-ID", [
        row("Version", report.build.version, status(report.build.version === "1.9.8")),
        row("Client", report.build.clientVersion, status(report.build.clientVersion === BUILD_CLIENT)),
        row("Build-Hash", report.build.buildHash || "missing", status(!!report.build.buildHash)),
        row("Git/ZIP", report.build.gitHash || "missing", status(!!report.build.gitHash)),
        row("Channel", report.build.channel || "")
      ]),
      section("Manifest", [
        row("active", report.manifest.activeLink),
        row("manifest.json", `${report.manifest.manifestJson.status} / ${report.manifest.manifestJson.version}`, status(manifestOk)),
        row("webmanifest", `${report.manifest.webmanifest.status} / ${report.manifest.webmanifest.version}`, status(report.manifest.webmanifest.ok, true))
      ]),
      section("Loader-Blöcke", [
        row("Status", loaderOk ? "ok" : "prüfen", status(loaderOk, true)),
        row("Version", report.loader.manifestVersion),
        row("Block count", report.loader.blockCount),
        row("Script count", report.loader.scriptCount),
        row("Blocks", report.loader.blocks.join(", "))
      ]),
      section("API", [
        row("Health", `${report.api.health.status} / ${report.api.health.storage}`, status(report.api.health.ok, true)),
        row("Info", `${report.api.info.status} / ${report.api.info.storage}`, status(report.api.info.ok, true)),
        row("Version", report.api.health.version || report.api.info.version || "unknown"),
        row("Error", report.api.health.error || report.api.info.error || "")
      ]),
      section("Device/Viewport", [
        row("DPR", report.device.dpr, status(report.device.dpr >= 1, true)),
        row("Viewport", `${report.device.viewport.width}×${report.device.viewport.height}`),
        row("VisualViewport", report.device.features.visualViewport ? "yes" : "no", status(report.device.features.visualViewport, true)),
        row("Standalone", report.device.standalone ? "yes" : "no", status(report.device.standalone, true)),
        row("Touch points", report.device.features.touch),
        row("Fullscreen API", report.device.features.requestFullscreen ? "yes" : "no", status(report.device.features.requestFullscreen, true)),
        row("AudioContext", report.device.features.audioContext ? "yes" : "no", status(report.device.features.audioContext, true))
      ])
    ].join("");
    $("jsonReport").textContent = JSON.stringify(report, null, 2);
  }

  $("runChecks")?.addEventListener("click", () => run());
  $("copyReport")?.addEventListener("click", async () => {
    const text = JSON.stringify(state.report || {}, null, 2);
    try { await navigator.clipboard.writeText(text); } catch { prompt("Report kopieren:", text); }
  });

  run();
})(window);

/* Source baseline: 1.4.0 */
