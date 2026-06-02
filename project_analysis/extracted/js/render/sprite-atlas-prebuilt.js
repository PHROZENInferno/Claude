/**
 * js/render/sprite-atlas-prebuilt.js
 * -----------------------------------------------------------------------------
 * 1.9.8 hotfix-r27: Prebuilt-Atlas-Loader-Stub.
 *
 * Konzept:
 *   - Eine externe Toolchain (z. B. TexturePacker, free-tex-packer-cli) erzeugt
 *     pro Atlas-Gruppe eine PNG plus eine JSON-Frame-Map:
 *
 *       assets/atlases/atlas_hud.png
 *       assets/atlases/atlas_hud.json   <- { meta: {...}, frames: { "hud_panel-buds.png": { frame: {x,y,w,h}, ...}, ... } }
 *       assets/atlases/atlas_drone.png + .json
 *       assets/atlases/atlas_enemy.png + .json
 *       ...
 *
 *   - Beim Boot laedt dieser Loader die JSON+PNG Paare asynchron,
 *     baut eine Frame-Lookup-Map auf und stellt eine `getFrame(key)`-API bereit,
 *     die das Source-Image + den Region-Rect liefert.
 *
 *   - Renderer-Code kann dann optional pruefen, ob ein Asset im Atlas liegt
 *     und stattdessen `drawImage(atlas, sx, sy, sw, sh, dx, dy, dw, dh)`
 *     zeichnen, statt ein einzelnes PNG zu laden.
 *
 *   - Solange das Build-Tool noch nicht ausgefuehrt wurde, sind keine
 *     Atlanten im assets/atlases/-Ordner und der Loader bleibt inert. Das
 *     vorhandene Runtime-Atlas-System (sprite-atlas.js) bleibt unveraendert.
 *
 * Build-Pipeline (Stub-Anleitung):
 *   1. `npm i -g free-tex-packer-cli`
 *   2. `free-tex-packer-cli --project tools/atlas-projects/hud.ftpp -o assets/atlases/`
 *   3. wiederholen pro Atlas-Gruppe
 *   4. `tools/build_atlas_manifest.sh` aktualisiert ATLAS_MANIFEST mit den
 *      tatsaechlich vorhandenen JSONs.
 *
 * Public API (window.BCBSDCAtlasPrebuilt):
 *   load(manifestUrl?)        - laedt Atlas-Manifest + alle aktiven Atlanten
 *   getFrame(key)             - liefert { atlasKey, source, region:{x,y,w,h}, sourceSize, trim } oder null
 *   hasFrame(key)             - bool
 *   atlasList()               - Liste der aktiven Atlanten + Status
 *   isReady()                 - true wenn mind. ein Atlas geladen
 *   stats()                   - Diagnostics-Objekt
 */
(function attachPrebuiltAtlas(global) {
  "use strict";

  const VERSION = "atlas-prebuilt-v1.9.8-r27";
  const DEFAULT_MANIFEST = "assets/atlases/manifest.json";
  const FRAME_MAP = new Map();
  const ATLAS_MAP = new Map();
  let manifestLoaded = false;
  let activeLoad = null;
  let lastError = null;

  function cacheBuster() {
    const v = global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CLIENT_VERSION || "BCBSDC2";
    return encodeURIComponent(String(v));
  }

  function fetchJson(url) {
    return fetch(url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + cacheBuster(), { credentials: "same-origin" })
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status + " for " + url);
        return res.json();
      });
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image load failed: " + url));
      img.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "v=" + cacheBuster();
    });
  }

  /**
   * Indexes a single TexturePacker-style JSON definition into the frame map.
   * Compatible with the common "hash" format ({ frames: { "key.png": {...} } }).
   */
  function indexAtlas(atlasKey, image, json) {
    const frames = json?.frames || {};
    let inserted = 0;
    for (const key of Object.keys(frames)) {
      const frame = frames[key] || {};
      const region = frame.frame || frame.rect || null;
      if (!region) continue;
      const entry = {
        atlasKey,
        source: image,
        region: {
          x: Math.round(Number(region.x) || 0),
          y: Math.round(Number(region.y) || 0),
          w: Math.round(Number(region.w || region.width) || 0),
          h: Math.round(Number(region.h || region.height) || 0)
        },
        sourceSize: frame.sourceSize || null,
        trim: frame.spriteSourceSize || null,
        rotated: !!frame.rotated
      };
      if (entry.region.w <= 0 || entry.region.h <= 0) continue;
      // Index by both bare key (e.g. "hud_panel-buds.png") and by path-style
      // (e.g. "assets/img/hud/hud_panel-buds.png") so callers can use either.
      FRAME_MAP.set(key, entry);
      FRAME_MAP.set(key.toLowerCase(), entry);
      const path = `assets/img/${atlasKey.replace(/^atlas_/, "")}/${key}`;
      FRAME_MAP.set(path, entry);
      FRAME_MAP.set(path.toLowerCase(), entry);
      inserted += 1;
    }
    ATLAS_MAP.set(atlasKey, { image, frames: inserted, json: json?.meta || null });
    return inserted;
  }

  async function load(manifestUrl) {
    if (activeLoad) return activeLoad;
    activeLoad = (async () => {
      const url = manifestUrl || DEFAULT_MANIFEST;
      let manifest;
      try {
        manifest = await fetchJson(url);
      } catch (err) {
        lastError = err;
        manifestLoaded = false;
        return false;
      }
      const atlases = Array.isArray(manifest?.atlases) ? manifest.atlases : [];
      if (!atlases.length) {
        manifestLoaded = true;
        return false;
      }
      // Atlanten parallel laden, Fehler tolerieren.
      const jobs = atlases.map(async (entry) => {
        const atlasKey = String(entry?.key || "");
        const imageUrl = String(entry?.image || "");
        const jsonUrl = String(entry?.frames || "");
        if (!atlasKey || !imageUrl || !jsonUrl) return false;
        try {
          const [image, json] = await Promise.all([loadImage(imageUrl), fetchJson(jsonUrl)]);
          indexAtlas(atlasKey, image, json);
          return true;
        } catch (err) {
          lastError = err;
          return false;
        }
      });
      const results = await Promise.all(jobs);
      manifestLoaded = true;
      return results.some(Boolean);
    })();
    return activeLoad;
  }

  function getFrame(key) {
    if (!key) return null;
    const raw = String(key);
    return FRAME_MAP.get(raw) || FRAME_MAP.get(raw.toLowerCase()) || null;
  }

  function hasFrame(key) {
    return getFrame(key) != null;
  }

  function atlasList() {
    const out = [];
    for (const [k, v] of ATLAS_MAP.entries()) {
      out.push({ key: k, frames: v.frames, ready: !!v.image });
    }
    return out;
  }

  function isReady() {
    return ATLAS_MAP.size > 0;
  }

  function stats() {
    return {
      manifestLoaded,
      atlasCount: ATLAS_MAP.size,
      frameCount: FRAME_MAP.size,
      lastError: lastError ? String(lastError.message || lastError) : null
    };
  }

  /**
   * Hilfsfunktion fuer Renderer-Adapter: zeichnet eine Frame aus dem Atlas
   * an Zielposition. Liefert true, wenn gezeichnet wurde.
   *
   *   const ok = BCBSDCAtlasPrebuilt.draw(ctx, "hud_panel-buds.png", dx, dy, dw, dh);
   */
  function draw(ctx, key, dx, dy, dw, dh) {
    const f = getFrame(key);
    if (!f || !ctx || typeof ctx.drawImage !== "function") return false;
    ctx.drawImage(f.source, f.region.x, f.region.y, f.region.w, f.region.h, dx, dy, dw, dh);
    return true;
  }

  global.BCBSDCAtlasPrebuilt = Object.freeze({
    VERSION,
    DEFAULT_MANIFEST,
    load,
    getFrame,
    hasFrame,
    atlasList,
    isReady,
    stats,
    draw
  });

  // Optional auto-load: wird beim Boot getriggert, falls die Manifest-Datei
  // existiert. Fehler sind tolerant (legt schliesslich nur den Stub-Cache an).
  if (global.document?.readyState === "complete") {
    load().catch(() => {});
  } else if (global.document?.addEventListener) {
    global.document.addEventListener("DOMContentLoaded", () => { load().catch(() => {}); }, { once: true });
  }
})(window);
