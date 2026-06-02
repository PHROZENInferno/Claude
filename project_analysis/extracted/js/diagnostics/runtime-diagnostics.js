/*
 * js/diagnostics/runtime-diagnostics.js
 * Central runtime diagnostics page controller. Does not boot gameplay.
 */
(function installBCBSDCRuntimeDiagnostics(global) {
  "use strict";

  const $ = (id) => global.document.getElementById(id);
  const esc = (value) => String(value ?? "").replace(/[&<>'"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[ch]));

  function badge(ok, text) {
    return `<span class="badge ${ok ? "ok" : "bad"}">${esc(text || (ok ? "ok" : "fail"))}</span>`;
  }

  function section(title, body) {
    return `<section class="card"><h2>${esc(title)}</h2>${body}</section>`;
  }

  function kv(rows) {
    return `<dl class="kv">${rows.map(([k, v, ok]) => `<dt>${esc(k)}</dt><dd>${ok === undefined ? esc(v) : badge(ok, v)}</dd>`).join("")}</dl>`;
  }

  async function fetchText(url) {
    const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text, contentType: res.headers.get("content-type") || "" };
  }

  async function manifestProbe(url) {
    try {
      const res = await fetchText(url);
      let parsed = null;
      try { parsed = JSON.parse(res.text); } catch (err) { return { url, ok: false, status: res.status, error: `JSON parse: ${err.message}`, firstBytes: res.text.slice(0, 48), contentType: res.contentType }; }
      return { url, ok: res.ok && !!parsed.name && Array.isArray(parsed.icons), status: res.status, parsed, contentType: res.contentType };
    } catch (err) {
      return { url, ok: false, status: 0, error: err.message, contentType: "" };
    }
  }

  async function apiProbe() {
    const candidates = ["server/api.php/api/health", "server/api.php/health", "server/api.php/api/info"];
    const out = [];
    for (const url of candidates) {
      try {
        const res = await fetchText(url);
        let json = null;
        try { json = JSON.parse(res.text); } catch (_) {}
        out.push({ url, ok: res.ok && (!json || json.ok !== false), status: res.status, json, contentType: res.contentType });
        if (res.ok && json) break;
      } catch (err) {
        out.push({ url, ok: false, status: 0, error: err.message });
      }
    }
    return out;
  }

  function buildCard(diag) {
    const marker = global.BCBSDC_BUILD_MARKER || {};
    return section("Build", kv([
      ["Version", diag.version || marker.VERSION || "-"],
      ["Client", diag.clientVersion || marker.CLIENT_VERSION || "-"],
      ["Build Hash", diag.buildHash || "-"],
      ["Git / ZIP", diag.gitHash || "-"],
      ["Asset Version", diag.assetVersion || "-"],
      ["Build Date", diag.buildIso || diag.buildDate || "-"]
    ]));
  }

  function loaderCard(diag) {
    const loader = diag.loader || {};
    const blocks = Array.isArray(loader.blocks) ? loader.blocks : [];
    const rows = blocks.map((block) => `<tr><td>${esc(block.id)}</td><td>${esc(block.count)}</td><td>${badge(block.loaded, block.loaded ? "loaded" : (block.required ? "pending" : "optional"))}</td><td>${esc(block.durationMs || 0)}ms</td></tr>`).join("");
    return section("Loader Manifest Blocks", kv([
      ["Mode", loader.mode || "manifest-block-loader"],
      ["Manifest", loader.manifestScript || "js/boot/loader-manifest.js"],
      ["Manifest Version", loader.manifestVersion || "-"],
      ["Blocks", String(loader.blockCount || blocks.length)],
      ["Scripts", String(loader.scriptCount || 0)],
      ["Duration", loader.durationMs ? `${loader.durationMs}ms` : "not booted"]
    ]) + `<table><thead><tr><th>Block</th><th>Scripts</th><th>Status</th><th>ms</th></tr></thead><tbody>${rows || "<tr><td colspan=4>Not booted on diagnostics page.</td></tr>"}</tbody></table>`);
  }

  function deviceCard(diag) {
    const d = diag.device || {};
    const canvas = d.canvas || {};
    return section("Device / Viewport", kv([
      ["DPR", String(d.dpr || global.devicePixelRatio || 1)],
      ["Pointer", d.coarsePointer ? "coarse/touch" : "fine/mouse"],
      ["Standalone", d.standalone ? "yes" : "no"],
      ["Viewport", `${d.viewport?.innerWidth || global.innerWidth}×${d.viewport?.innerHeight || global.innerHeight}`],
      ["VisualViewport", d.viewport?.visualWidth ? `${Math.round(d.viewport.visualWidth)}×${Math.round(d.viewport.visualHeight)} scale ${d.viewport.scale}` : "unavailable"],
      ["Canvas CSS", canvas.cssWidth ? `${canvas.cssWidth}×${canvas.cssHeight}` : "not booted"],
      ["Canvas Buffer", canvas.bufferWidth ? `${canvas.bufferWidth}×${canvas.bufferHeight}` : "not booted"]
    ]) + `<p class="muted">UA: ${esc(d.userAgent || navigator.userAgent || "")}</p>`);
  }

  function manifestCard(probes) {
    return section("Manifest / PWA", probes.map((p) => `<div class="probe">${badge(p.ok, p.ok ? "ok" : "fail")} <b>${esc(p.url)}</b><br><span class="muted">HTTP ${esc(p.status)} ${esc(p.contentType || "")}</span>${p.error ? `<pre>${esc(p.error)}\n${esc(p.firstBytes || "")}</pre>` : `<pre>${esc(JSON.stringify({ name: p.parsed?.name, start_url: p.parsed?.start_url, display: p.parsed?.display, icons: p.parsed?.icons?.length, version: p.parsed?.version, x_client_version: p.parsed?.x_client_version }, null, 2))}</pre>`}</div>`).join(""));
  }

  function apiCard(probes) {
    return section("API", probes.map((p) => `<div class="probe">${badge(p.ok, p.ok ? "ok" : "warn")} <b>${esc(p.url)}</b><br><span class="muted">HTTP ${esc(p.status)} ${esc(p.contentType || "")}</span><pre>${esc(JSON.stringify(p.json || { error: p.error || "no json" }, null, 2))}</pre></div>`).join(""));
  }

  function smokeCard(result) {
    if (!result) return section("Device Smoke", `<p class="muted">Noch nicht ausgeführt.</p>`);
    const rows = result.checks.map((c) => `<tr><td>${esc(c.id)}</td><td>${badge(c.ok, c.ok ? "ok" : c.severity || "fail")}</td><td>${esc(c.detail)}</td></tr>`).join("");
    return section(`Device Smoke — ${result.label}`, kv([
      ["Target", result.target],
      ["Result", result.ok ? "pass" : "fail", result.ok],
      ["Warnings", String(result.warnings || 0)]
    ]) + `<p class="muted">${esc(result.expected)}</p><table><thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table>`);
  }

  async function render(target = "auto") {
    const out = $("diagnostics-output");
    if (!out) return;
    out.innerHTML = `<section class="card"><h2>Running…</h2><p class="muted">Runtime probes laufen.</p></section>`;
    const diag = global.BCBSDCBuildDiagnostics?.snapshot?.({}) || {};
    const activeManifest = diag.manifestHref || "manifest.json";
    const probes = await Promise.all([manifestProbe(activeManifest), manifestProbe("manifest.json"), manifestProbe("manifest.webmanifest")]);
    const api = await apiProbe();
    const smoke = await global.BCBSDCDeviceSmokes?.run?.(target, { apiUrl: "server/api.php/api/health" });
    out.innerHTML = [buildCard(diag), loaderCard(diag), deviceCard(diag), manifestCard(probes), apiCard(api), smokeCard(smoke)].join("\n");
  }

  function bind() {
    const target = $("device-target");
    $("run-diagnostics")?.addEventListener("click", () => render(target?.value || "auto"));
    $("clear-cache")?.addEventListener("click", async () => {
      const box = $("audio-result");
      const ok = await global.BCBSDCPWA?.clearCaches?.(false);
      if (box) box.textContent = ok ? "Caches cleared" : "Cache clear unavailable";
    });
    $("audio-unlock")?.addEventListener("click", async () => {
      const box = $("audio-result");
      try {
        const res = await global.BCBSDCDeviceSmokes?.audioUnlockManual?.();
        if (box) box.textContent = `${res.ok ? "OK" : "FAIL"}: ${res.detail}`;
      } catch (err) {
        if (box) box.textContent = `FAIL: ${err.message}`;
      }
    });
    render(target?.value || "auto");
  }

  if (global.document.readyState === "loading") global.document.addEventListener("DOMContentLoaded", bind, { once: true });
  else bind();
})(window);
