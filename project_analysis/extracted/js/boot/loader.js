(function bootBCBSDCLoader(global) {
  "use strict";

  var VERSION_FALLBACK = "BCBSDC2-loader";
  var ROOT = "";
  var MANIFEST_SCRIPT = "js/boot/loader-manifest.js";

  var status = global.BCBSDC_LOADER_STATUS = {
    mode: "manifest-block-loader",
    manifestScript: MANIFEST_SCRIPT,
    startedAt: Date.now(),
    completedAt: 0,
    css: [],
    optional: [],
    blocks: [],
    errors: []
  };

  function currentVersion() {
    // 1.9.7 hardening: PHP entrypoints used to reach this loader before
    // src/version.js defined BCBSDC_CLIENT_VERSION. In that case all dynamic JS
    // was requested with ?v=BCBSDC2-loader and old service-worker/browser caches
    // could keep stale TerpMatch/Hub render modules. Prefer an explicit cache
    // token, then code/client version, and finally the asset version before the
    // legacy fallback.
    var existing = global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CODE_VERSION || global.BCBSDC_CLIENT_VERSION || global.BCBSDC_ASSET_VERSION || VERSION_FALLBACK;
    if (global.BCBSDC_DEBUG === true) return String(existing) + "-" + Date.now();
    return String(existing);
  }

  function withVersion(path) {
    if (!path || /^(https?:)?\/\//i.test(path) || /^data:/i.test(path)) return path;
    var v = encodeURIComponent(currentVersion());
    return ROOT + path + (path.indexOf("?") >= 0 ? "&" : "?") + "v=" + v;
  }

  function ensureCanvas() {
    var canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "gameCanvas";
      document.body.appendChild(canvas);
    }
    return canvas;
  }

  function loadCss(path) {
    return new Promise(function (resolve) {
      if ([].some.call(document.styleSheets || [], function (sheet) { return sheet.href && sheet.href.indexOf(path) >= 0; })) {
        status.css.push({ path: path, loaded: true, skipped: true });
        resolve(true);
        return;
      }
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = withVersion(path);
      link.onload = function () { status.css.push({ path: path, loaded: true }); resolve(true); };
      link.onerror = function () { status.css.push({ path: path, loaded: false }); resolve(false); };
      document.head.appendChild(link);
    });
  }

  function loadGameFonts() {
    if (!document.fonts || typeof document.fonts.load !== "function") return Promise.resolve(false);
    var families = ["Broken", "Urban", "Sport"];
    var jobs = [];
    families.forEach(function (family) {
      jobs.push(document.fonts.load('900 32px "' + family + '"'));
      jobs.push(document.fonts.load('800 24px "' + family + '"'));
    });
    return Promise.allSettled(jobs).then(function () {
      if (document.fonts && document.fonts.ready) return document.fonts.ready;
      return true;
    }).then(function () {
      global.BCBSDC_FONTS_READY = true;
      return true;
    }).catch(function () {
      global.BCBSDC_FONTS_READY = false;
      return false;
    });
  }

  function loadScript(path, target) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = withVersion(path);
      script.async = false;
      script.defer = false;
      script.onload = function () {
        if (target) target.loaded = true;
        resolve(true);
      };
      script.onerror = function () {
        var err = new Error("Script load failed: " + path);
        if (target) {
          target.loaded = false;
          target.error = err.message;
        }
        reject(err);
      };
      document.body.appendChild(script);
    });
  }

  function loadOptionalScript(path) {
    return new Promise(function (resolve) {
      if (!path) { resolve(false); return; }
      var item = { path: path, loaded: false };
      status.optional.push(item);
      var script = document.createElement("script");
      script.src = withVersion(path);
      script.async = false;
      script.defer = false;
      script.onload = function () { item.loaded = true; resolve(true); };
      script.onerror = function () { item.loaded = false; resolve(false); };
      document.head.appendChild(script);
    });
  }

  async function loadPixiOptional(manifest) {
    var scripts = (manifest && manifest.optional && manifest.optional.pixi) || [];
    if (global.PIXI || global.BCBSDC_DISABLE_PIXI === true) return !!global.PIXI;
    for (var i = 0; i < scripts.length; i += 1) {
      var ok = await loadOptionalScript(scripts[i]);
      if (ok && global.PIXI) {
        global.BCBSDC_PIXI_SOURCE = scripts[i];
        return true;
      }
    }
    global.BCBSDC_PIXI_SOURCE = "unavailable";
    return false;
  }

  function normalizeBlocks(blocks) {
    return Array.isArray(blocks) ? blocks.map(function (block, idx) {
      return {
        id: String(block && block.id || ("block-" + idx)),
        required: block?.required !== false,
        scripts: Array.isArray(block && block.scripts) ? block.scripts.slice() : []
      };
    }) : [];
  }

  async function loadManifest() {
    var entry = { id: "loader-manifest", required: true, scripts: [MANIFEST_SCRIPT], startedAt: Date.now(), completedAt: 0, loaded: false };
    status.blocks.push(entry);
    await loadScript(MANIFEST_SCRIPT, entry);
    entry.loaded = true;
    entry.completedAt = Date.now();
    var manifest = global.BCBSDC_LOADER_MANIFEST || null;
    if (!manifest || !Array.isArray(manifest.blocks)) {
      throw new Error("Invalid loader manifest: BCBSDC_LOADER_MANIFEST.blocks missing");
    }
    status.manifestVersion = manifest.version || "unknown";
    global.BCBSDC_LOADER_MANIFEST_ACTIVE = manifest;
    return manifest;
  }

  async function loadBlock(block) {
    var entry = {
      id: block.id,
      required: block.required !== false,
      scripts: block.scripts.map(function (path) { return { path: path, loaded: false }; }),
      startedAt: Date.now(),
      completedAt: 0,
      loaded: false
    };
    status.blocks.push(entry);
    try {
      for (var i = 0; i < entry.scripts.length; i += 1) {
        await loadScript(entry.scripts[i].path, entry.scripts[i]);
      }
      entry.loaded = true;
      entry.completedAt = Date.now();
      return true;
    } catch (err) {
      entry.completedAt = Date.now();
      status.errors.push({ block: block.id, message: String(err && err.message || err) });
      if (entry.required !== false) throw err;
      return false;
    }
  }

  function paintBootError(error) {
    var canvas = ensureCanvas();
    var ctx = canvas.getContext("2d");
    canvas.width = global.innerWidth || 960;
    canvas.height = global.innerHeight || 600;
    ctx.fillStyle = "#100";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ff8080";
    ctx.font = "700 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText("BCBSDC LOADER ERROR", canvas.width / 2, canvas.height * 0.42);
    ctx.font = "14px Arial";
    ctx.fillText(String(error && error.message || error).slice(0, 180), canvas.width / 2, canvas.height * 0.5);
  }

  async function boot() {
    global.BCBSDC_DEBUG = global.BCBSDC_DEBUG === true;
    global.BCBSDC_BACKEND_URL = global.BCBSDC_BACKEND_URL || "server/api.php";
    global.BCBSDC_ASSET_VERSION = global.BCBSDC_ASSET_VERSION || VERSION_FALLBACK;
    global.BCBSDC_BOOT_MODE = "game-canvas-loader";

    ensureCanvas();
    var manifest = await loadManifest();
    var css = Array.isArray(manifest.css) ? manifest.css : [];
    for (var i = 0; i < css.length; i += 1) await loadCss(css[i]);
    await loadGameFonts();
    await loadPixiOptional(manifest);

    var blocks = normalizeBlocks(manifest.blocks);
    for (var j = 0; j < blocks.length; j += 1) await loadBlock(blocks[j]);

    if (global.BCBSDC_DEBUG === true) {
      var debugBlocks = normalizeBlocks(manifest.debugBlocks || []);
      for (var d = 0; d < debugBlocks.length; d += 1) await loadBlock(debugBlocks[d]);
    }

    if (global.BCBSDCAssetPipeline && typeof global.BCBSDCAssetPipeline.collectFromGlobals === "function") {
      global.BCBSDCAssetPipeline.collectFromGlobals();
    }
    status.completedAt = Date.now();
    status.durationMs = status.completedAt - status.startedAt;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { boot().catch(paintBootError); }, { once: true });
  } else {
    boot().catch(paintBootError);
  }
})(window);
