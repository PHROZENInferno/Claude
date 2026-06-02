/**
 * js/config/config_language.js
 * -----------------------------------------------------------------------------
 * Robust language controller for the canvas runtime.
 * 1.9.7: hard language-switch restart path.
 */
(function installBCBSDCLanguage(global) {
  "use strict";

  const STORAGE_KEY = "bcbsdc_language_v2";
  const LEGACY_STORAGE_KEYS = Object.freeze([
    "bcbsdc_language_v2",
    "bcbsdc_language_v1",
    "bcbsdc_language",
    "BCBSDC_LANGUAGE_CODE",
    "budcatcher_language"
  ]);
  const COOKIE_KEY = "bcbsdc_lang";
  const FALLBACK = "de";
  const planned = Object.freeze([
    { code: "de", label: "Deutsch", nativeLabel: "Deutsch", flag: "🇩🇪", short: "DE", htmlLang: "de", available: true },
    { code: "en", label: "English", nativeLabel: "English", flag: "🇬🇧", short: "EN", htmlLang: "en", available: true },
    { code: "pt", label: "Português", nativeLabel: "Português", flag: "🇵🇹", short: "PT", htmlLang: "pt", available: true },
    { code: "zh", label: "Mandarin", nativeLabel: "中文", flag: "🇨🇳", short: "中文", htmlLang: "zh-Hans", available: true },
    { code: "nl", label: "Dutch", nativeLabel: "Nederlands", flag: "🇳🇱", short: "NL", htmlLang: "nl", available: true }
  ]);

  function packs() {
    return global.BCBSDC_LANGUAGE_PACKS || {};
  }

  // 1.9.8 hotfix-r26: Lazy-Load fuer Sprachpakete.
  // Nur das Default-Pack (de) wird mit dem Boot mitgeladen. Andere Sprachen
  // werden erst auf Anforderung ueber loadPack(code) ueber ein <script>-Tag
  // nachgereicht. Damit spart der initiale Boot ~600 KB Strings pro Sprache.
  const LAZY_LOAD_INFLIGHT = Object.create(null);
  const LAZY_LOAD_FAILED = Object.create(null);

  function languagePackUrl(code) {
    const root = "js/config/config_strings_" + encodeURIComponent(String(code || "")) + ".js";
    const version = global.BCBSDC_CODE_CACHE_VERSION || global.BCBSDC_CODE_VERSION || global.BCBSDC_CLIENT_VERSION || global.BCBSDC_ASSET_VERSION || "BCBSDC2";
    return root + (root.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(String(version));
  }

  function loadPack(code) {
    const target = normalize(code);
    if (target === FALLBACK) return Promise.resolve(true);
    if (packs()[target]) return Promise.resolve(true);
    if (LAZY_LOAD_FAILED[target]) return Promise.resolve(false);
    if (LAZY_LOAD_INFLIGHT[target]) return LAZY_LOAD_INFLIGHT[target];

    LAZY_LOAD_INFLIGHT[target] = new Promise((resolve) => {
      try {
        const script = global.document?.createElement?.("script");
        if (!script || !global.document?.head) {
          delete LAZY_LOAD_INFLIGHT[target];
          LAZY_LOAD_FAILED[target] = true;
          resolve(false);
          return;
        }
        script.src = languagePackUrl(target);
        script.async = true;
        script.defer = false;
        script.onload = function onLoadLanguagePack() {
          delete LAZY_LOAD_INFLIGHT[target];
          if (!packs()[target]) {
            LAZY_LOAD_FAILED[target] = true;
            resolve(false);
            return;
          }
          clearTranslationCaches();
          resolve(true);
        };
        script.onerror = function onErrorLanguagePack() {
          delete LAZY_LOAD_INFLIGHT[target];
          LAZY_LOAD_FAILED[target] = true;
          try { global.BCBSDCConsole?.warn?.("[Language] Failed to load pack", target); } catch (_) {}
          resolve(false);
        };
        global.document.head.appendChild(script);
      } catch (_) {
        delete LAZY_LOAD_INFLIGHT[target];
        LAZY_LOAD_FAILED[target] = true;
        resolve(false);
      }
    });

    return LAZY_LOAD_INFLIGHT[target];
  }

  function descriptorFor(code) {
    return planned.find((item) => item.code === code) || planned[0];
  }

  function normalize(code) {
    let raw = String(code || FALLBACK).trim().toLowerCase();
    raw = raw.replace(/^['"]+|['"]+$/g, "");
    if (!raw) raw = FALLBACK;
    if (raw === "ptes" || raw === "pt_es" || raw === "br" || raw === "pt-br" || raw === "pt_br") raw = "pt";
    if (raw === "cn" || raw === "zh-cn" || raw === "zh_cn" || raw === "mandarin" || raw === "chinese" || raw === "中文") raw = "zh";
    if (raw === "holland" || raw === "dutch" || raw === "netherlands" || raw === "nederland" || raw === "nederlands") raw = "nl";
    return planned.some((item) => item.code === raw) ? raw : FALLBACK;
  }

  function storeByName(name) {
    try { return global[name] || null; } catch (_) { return null; }
  }

  function readStore(store) {
    if (!store || typeof store.getItem !== "function") return "";
    for (const key of LEGACY_STORAGE_KEYS) {
      try {
        const value = store.getItem(key);
        if (value !== undefined && value !== null && String(value).trim()) return String(value).trim();
      } catch (_) {}
    }
    return "";
  }

  function writeStore(store, code) {
    if (!store || typeof store.setItem !== "function") return;
    for (const key of LEGACY_STORAGE_KEYS) {
      try { store.setItem(key, code); } catch (_) {}
    }
  }

  function readCookie() {
    try {
      const doc = global.document;
      const raw = String(doc?.cookie || "");
      if (!raw) return "";
      const needle = `${COOKIE_KEY}=`;
      const part = raw.split(/;\s*/).find((item) => item.indexOf(needle) === 0);
      return part ? decodeURIComponent(part.slice(needle.length)) : "";
    } catch (_) {
      return "";
    }
  }

  function writeCookie(code) {
    try {
      if (!global.document) return;
      global.document.cookie = `${COOKIE_KEY}=${encodeURIComponent(code)}; path=/; max-age=31536000; SameSite=Lax`;
    } catch (_) {}
  }

  function readUrlLanguage() {
    try {
      const search = String(global.location?.search || "");
      const hash = String(global.location?.hash || "");
      const combined = `${search}${hash ? `&${hash.replace(/^#\??/, "")}` : ""}`;
      if (!combined || typeof URLSearchParams !== "function") return "";
      const params = new URLSearchParams(combined.replace(/^\?/, ""));
      return params.get("lang") || params.get("language") || params.get("sprache") || "";
    } catch (_) {
      return "";
    }
  }

  function readInitialLanguage() {
    const candidates = [
      readUrlLanguage(),
      readStore(storeByName("localStorage")),
      readStore(storeByName("sessionStorage")),
      readCookie(),
      global.BCBSDC_LANGUAGE_CODE,
      global.CONFIG?.LANGUAGE_CODE
    ];
    for (const candidate of candidates) {
      const raw = String(candidate || "").trim();
      if (!raw) continue;
      return normalize(raw);
    }
    return FALLBACK;
  }

  let selected = normalize(readInitialLanguage());

  let fragmentEntries = null;
  const FORCED_FRAGMENT_KEYS = Object.freeze([
    "Score", "Zeit", "Combo", "Punkte", "Treffer", "korrekt", "Paare",
    "Run beendet:", "Heute bereits abgeholt:", "Claim erfolgreich:",
    "Spin Reward:", "Bereit zum Claim:", "Falsch:", "gehört zu", "claimed:"
  ]);

  function clearTranslationCaches() {
    fragmentEntries = null;
  }

  function escapeRegExp(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function isFragmentSafeKey(key) {
    const raw = String(key || "");
    if (raw.length < 4) return false;
    if (FORCED_FRAGMENT_KEYS.indexOf(raw) >= 0) return true;
    if (/\$\{|\{[^}]+\}/.test(raw)) return false;
    if (/^(assets\/|js\/|server\/|sql\/|tools\/|mailto:|https?:)/i.test(raw)) return false;
    if (/\.(png|jpg|jpeg|webp|gif|mp3|wav|ogg|mp4|webm|json|php|js|css|html)(\?|$)/i.test(raw)) return false;
    if (/^\[[A-Z0-9 _-]+\]/.test(raw)) return false;
    if (/^[a-z0-9_.:#$-]+$/i.test(raw) && raw.indexOf(" ") < 0) return false;
    return /[A-Za-zÄÖÜäöüß\u4e00-\u9fff]|\s|[.,:;!?]/.test(raw);
  }

  function buildFragmentEntries() {
    const active = activePack();
    const de = fallbackPack();
    const out = [];
    const strings = de.strings || {};
    for (const key of Object.keys(strings)) {
      if (!isFragmentSafeKey(key)) continue;
      const translated = active.strings?.[key];
      if (translated === undefined || translated === null) continue;
      const from = String(key);
      const to = String(translated);
      if (!to || to === from) continue;
      out.push({
        from,
        to,
        re: new RegExp(escapeRegExp(from), "g")
      });
    }
    out.sort((a, b) => b.from.length - a.from.length);
    return out;
  }

  function translateFragments(value) {
    const raw = String(value || "");
    if (!raw || selected === FALLBACK) return raw;
    if (!fragmentEntries) fragmentEntries = buildFragmentEntries();
    let out = raw;
    for (const entry of fragmentEntries) {
      if (!entry || !entry.from || !entry.to) continue;
      if (entry.re.test(out)) {
        entry.re.lastIndex = 0;
        out = out.replace(entry.re, entry.to);
      } else {
        entry.re.lastIndex = 0;
      }
    }
    return out;
  }

  function activePack() {
    return packs()[selected] || packs()[FALLBACK] || { code: FALLBACK, strings: {} };
  }

  function fallbackPack() {
    return packs()[FALLBACK] || { code: FALLBACK, strings: {} };
  }

  const DYNAMIC_PATTERNS = Object.freeze({
    en: [
      [/^Score\s+(.+?)\s+•\s+Zeit\s+(.+?)\s+•\s+Combo\s+(.+)$/i, "Score $1 • Time $2 • Combo $3"],
      [/^Bestwert verbessert um\s+(.+)$/i, "Best improved by $1"],
      [/^Bester Score bisher:\s+(.+)$/i, "Best score so far: $1"],
      [/^LEVEL\s+(.+)$/i, "LEVEL $1"],
      [/^Name detail\s+(.+)$/i, "Name detail $1"],
      [/^FROM\s+(.+)$/i, "FROM $1"],
      [/^TO\s+(.+)$/i, "TO $1"],
      [/^SEARCH:\s+(.+)$/i, "SEARCH: $1"]
    ],
    pt: [
      [/^Score\s+(.+?)\s+•\s+Zeit\s+(.+?)\s+•\s+Combo\s+(.+)$/i, "Pontuação $1 • Tempo $2 • Combo $3"],
      [/^Bestwert verbessert um\s+(.+)$/i, "Recorde melhorado em $1"],
      [/^Bester Score bisher:\s+(.+)$/i, "Melhor pontuação até agora: $1"],
      [/^LEVEL\s+(.+)$/i, "NÍVEL $1"],
      [/^Name detail\s+(.+)$/i, "Detalhe do nome $1"],
      [/^FROM\s+(.+)$/i, "DE $1"],
      [/^TO\s+(.+)$/i, "PARA $1"],
      [/^SEARCH:\s+(.+)$/i, "BUSCA: $1"]
    ],
    zh: [
      [/^Score\s+(.+?)\s+•\s+Zeit\s+(.+?)\s+•\s+Combo\s+(.+)$/i, "分数 $1 • 时间 $2 • 连击 $3"],
      [/^Bestwert verbessert um\s+(.+)$/i, "最佳成绩提升 $1"],
      [/^Bester Score bisher:\s+(.+)$/i, "目前最佳分数：$1"],
      [/^LEVEL\s+(.+)$/i, "等级 $1"],
      [/^Name detail\s+(.+)$/i, "名称详情 $1"],
      [/^FROM\s+(.+)$/i, "来自 $1"],
      [/^TO\s+(.+)$/i, "发给 $1"],
      [/^SEARCH:\s+(.+)$/i, "搜索：$1"]
    ],
    nl: [
      [/^Score\s+(.+?)\s+•\s+Zeit\s+(.+?)\s+•\s+Combo\s+(.+)$/i, "Score $1 • Tijd $2 • Combo $3"],
      [/^Bestwert verbessert um\s+(.+)$/i, "Beste score verbeterd met $1"],
      [/^Bester Score bisher:\s+(.+)$/i, "Beste score tot nu toe: $1"],
      [/^LEVEL\s+(.+)$/i, "LEVEL $1"],
      [/^Name detail\s+(.+)$/i, "Naamdetail $1"],
      [/^FROM\s+(.+)$/i, "VAN $1"],
      [/^TO\s+(.+)$/i, "AAN $1"],
      [/^SEARCH:\s+(.+)$/i, "ZOEKEN: $1"]
    ]
  });

  function applyDynamicPatterns(text) {
    const source = String(text || "");
    const list = DYNAMIC_PATTERNS[selected] || [];
    for (const pair of list) {
      const pattern = pair[0];
      const replacement = pair[1];
      if (pattern.test(source)) return source.replace(pattern, replacement);
    }
    return source;
  }

  function currentDescriptor() {
    return descriptorFor(selected);
  }

  function translate(key, fallback) {
    const k = String(key || "");
    const fb = fallback === undefined || fallback === null ? "" : String(fallback);
    if (!k) return selected === FALLBACK ? fb : translateFragments(applyDynamicPatterns(fb));

    const active = activePack();
    const de = fallbackPack();
    const hasActive = Object.prototype.hasOwnProperty.call(active.strings || {}, k);
    const hasFallback = Object.prototype.hasOwnProperty.call(de.strings || {}, k);
    const value = hasActive ? active.strings[k] : (hasFallback ? de.strings[k] : undefined);

    if (value !== undefined && value !== null) {
      const out = String(value);
      if (selected === FALLBACK) return out;
      if (out && out !== k) return out;
      const source = fb && fb !== k ? fb : k;
      return translateFragments(applyDynamicPatterns(source));
    }

    const source = fb || k;
    return selected === FALLBACK ? source : translateFragments(applyDynamicPatterns(source));
  }

  function translateLiteral(value) {
    if (typeof value !== "string") return value;
    return translate(value, value);
  }

  function applyDocumentLanguage(code) {
    try {
      const desc = descriptorFor(code);
      if (global.document?.documentElement) global.document.documentElement.lang = desc.htmlLang || code || FALLBACK;
    } catch (_) {}
  }

  function refreshButtonObject(obj, seen) {
    if (!obj || typeof obj !== "object") return;
    if (seen.has(obj)) return;
    seen.add(obj);

    const labelKey = typeof obj.labelKey === "string" ? obj.labelKey.trim() : "";
    if (labelKey) obj.label = translate(labelKey, obj.fallbackLabel || obj.defaultLabel || obj.label || labelKey);

    const descriptionKey = typeof obj.descriptionKey === "string" ? obj.descriptionKey.trim() : "";
    if (descriptionKey) obj.description = translate(descriptionKey, obj.fallbackDescription || obj.defaultDescription || obj.description || descriptionKey);

    const tooltipKey = typeof obj.tooltipKey === "string" ? obj.tooltipKey.trim() : "";
    if (tooltipKey) obj.tooltip = translate(tooltipKey, obj.fallbackTooltip || obj.defaultTooltip || obj.fallbackDescription || obj.description || tooltipKey);

    if (Array.isArray(obj)) {
      for (const item of obj) refreshButtonObject(item, seen);
      return;
    }

    for (const key of Object.keys(obj)) {
      const value = obj[key];
      if (value && typeof value === "object") refreshButtonObject(value, seen);
    }
  }

  function refreshRuntimeLabels() {
    const seen = new WeakSet();
    try { refreshButtonObject(global.BCBSDC_CONFIG_SECTIONS?.ui?.MENU, seen); } catch (_) {}
    try { refreshButtonObject(global.CONFIG?.MENU, seen); } catch (_) {}
    try { refreshButtonObject(global.UI, seen); } catch (_) {}
    try { refreshButtonObject(global.BCBSDCGameRuntime?.app?.ui, seen); } catch (_) {}
    try { refreshButtonObject(global.app?.ui, seen); } catch (_) {}
  }

  function requestRuntimeRelayout() {
    try { global.BCBSDCInputCore?.relayoutUI?.(); } catch (_) {}
    try {
      const renderer = global.BCBSDCGameRuntime?.renderer || global.app?.core?.renderer || null;
      renderer?.updateUILayout?.(global.BCBSDCGameRuntime?.app || global.app || global.BCBSDCAppState || null);
    } catch (_) {}
  }

  function persistLanguage(code) {
    writeStore(storeByName("localStorage"), code);
    writeStore(storeByName("sessionStorage"), code);
    writeCookie(code);
  }

  function buildIntroReloadUrl() {
    try {
      if (typeof URL !== "function") return `index.html?lang=${encodeURIComponent(selected)}`;
      const url = new URL("index.html", global.location?.href || "./index.html");
      url.searchParams.set("lang", selected);
      url.searchParams.set("bc_i18n", String(Date.now()));
      url.hash = "";
      return url.href;
    } catch (_) {
      return `index.html?lang=${encodeURIComponent(selected)}`;
    }
  }

  function markReloadPending(target) {
    try { global.sessionStorage?.setItem?.("bcbsdc_language_reload_pending", JSON.stringify({ code: selected, target: String(target || ""), at: Date.now() })); } catch (_) {}
    try { global.localStorage?.setItem?.("bcbsdc_language_reload_pending", String(selected)); } catch (_) {}
    try { if (global.document?.documentElement) global.document.documentElement.setAttribute("data-bcbsdc-language-reload", selected); } catch (_) {}
    global.__BCBSDC_LANGUAGE_RELOAD_ACTIVE = true;
  }

  function requestServiceWorkerFreshen() {
    try {
      const controller = global.navigator?.serviceWorker?.controller;
      controller?.postMessage?.({ type: "BCBSDC_LANGUAGE_SWITCH", code: selected, version: global.BCBSDC_CLIENT_VERSION || global.CONFIG?.CLIENT_VERSION || "" });
    } catch (_) {}
  }

  function performHardIntroReload(target) {
    const loc = global.location || null;
    if (!loc || !target) return false;
    if (global.__BCBSDC_LANGUAGE_RELOAD_NAVIGATING) return true;
    global.__BCBSDC_LANGUAGE_RELOAD_NAVIGATING = true;

    try {
      // assign() creates a real top-level navigation in Safari/PWA shells where
      // replace() can be deferred until the next app resume. The URL carries the
      // selected language and a cache-buster, so the boot reader can hydrate the
      // correct pack immediately.
      if (typeof loc.assign === "function") {
        loc.assign(target);
        return true;
      }
    } catch (_) {}

    try {
      if (typeof loc.replace === "function") {
        loc.replace(target);
        return true;
      }
    } catch (_) {}

    try {
      loc.href = target;
      return true;
    } catch (_) {}

    try {
      if (typeof loc.reload === "function") {
        loc.reload();
        return true;
      }
    } catch (_) {}

    global.__BCBSDC_LANGUAGE_RELOAD_NAVIGATING = false;
    return false;
  }

  function requestIntroReload(options = {}) {
    if (options?.reloadIntro !== true) return false;
    if (global.__BCBSDC_DISABLE_LANGUAGE_RELOAD) return false;
    const loc = global.location || null;
    if (!loc) return false;
    const target = buildIntroReloadUrl();
    markReloadPending(target);
    requestServiceWorkerFreshen();

    // 1.9.7: Sprachwechsel ist ein echter Restart-Pfad. Nicht nur Labels live
    // umsetzen, sondern sofort auf die Intro-Seite mit lang=<code> neu booten.
    if (options?.deferReload === true) {
      const delay = Math.max(0, Number(options.reloadDelayMs ?? 0));
      try { global.setTimeout?.(() => performHardIntroReload(target), delay); return true; } catch (_) { return performHardIntroReload(target); }
    }
    return performHardIntroReload(target);
  }

  function reloadWithLanguage(code, options = {}) {
    const next = normalize(code || selected);
    selected = packs()[next] ? next : FALLBACK;
    clearTranslationCaches();
    persistLanguage(selected);
    global.BCBSDC_LANGUAGE_CODE = selected;
    global.BCBSDC_SELECTED_LANGUAGE = selected;
    if (global.CONFIG) global.CONFIG.LANGUAGE_CODE = selected;
    applyDocumentLanguage(selected);
    return requestIntroReload({ ...options, reloadIntro: true });
  }

  function setLanguage(code, options = {}) {
    const next = normalize(code);
    const packAvailable = !!packs()[next];
    selected = (packAvailable || next === FALLBACK) ? next : FALLBACK;

    // 1.9.8 hotfix-r26: Wenn das Sprachpaket noch nicht geladen ist, async
    // laden und beim Empfang die Labels erneut aktualisieren. Bis dahin bleibt
    // FALLBACK aktiv, der Rest des Flows laeuft unveraendert.
    if (next !== FALLBACK && !packAvailable && next !== selected) {
      // Lazy-Load und beim Erfolg nochmal setLanguage rufen (ohne Reload).
      loadPack(next).then((ok) => {
        if (!ok) return;
        // Re-apply once the pack is in memory.
        selected = next;
        clearTranslationCaches();
        persistLanguage(selected);
        global.BCBSDC_LANGUAGE_CODE = selected;
        global.BCBSDC_SELECTED_LANGUAGE = selected;
        if (global.CONFIG) global.CONFIG.LANGUAGE_CODE = selected;
        applyDocumentLanguage(selected);
        refreshRuntimeLabels();
        try { global.dispatchEvent?.(new CustomEvent("bcbsdc:language-change", { detail: { code: selected, descriptor: currentDescriptor(), lazyLoaded: true } })); } catch (_) {}
        if (options?.relayout !== false) requestRuntimeRelayout();
      });
    }

    clearTranslationCaches();
    persistLanguage(selected);

    global.BCBSDC_LANGUAGE_CODE = selected;
    global.BCBSDC_SELECTED_LANGUAGE = selected;
    if (global.CONFIG) global.CONFIG.LANGUAGE_CODE = selected;
    applyDocumentLanguage(selected);
    refreshRuntimeLabels();

    const descriptor = currentDescriptor();
    global.BCBSDC_LANGUAGE_PENDING_NOTICE = descriptor.available ? "" : translate("language.notice.pending", "Sprachpaket geplant. Deutsch bleibt aktiv.");

    if (options?.relayout !== false) requestRuntimeRelayout();

    try { global.dispatchEvent?.(new CustomEvent("bcbsdc:language-change", { detail: { code: selected, descriptor } })); } catch (_) {}
    requestIntroReload(options);
    return selected;
  }

  function availableLanguages() {
    // 1.9.8 hotfix-r26: Mit Lazy-Loading werden nur das Default-Pack und
    // bereits angeforderte Pakete geladen. Damit der Sprach-Selector
    // trotzdem alle geplanten Sprachen zeigt, behandeln wir "available:true"
    // als ausreichend; der eigentliche Pack-Load passiert in setLanguage().
    return planned.filter((item) => item.available !== false);
  }

  function listLoadedLanguages() {
    return planned.filter((item) => item.available !== false && !!packs()[item.code]);
  }

  function cycleLanguage(options = {}) {
    const list = availableLanguages();
    const idx = list.findIndex((item) => item.code === selected);
    const next = list[(idx < 0 ? 0 : idx + 1) % Math.max(1, list.length)] || planned[0];
    return setLanguage(next.code, options);
  }

  function getFlag() {
    return currentDescriptor().flag || "🇩🇪";
  }

  function getShortCode() {
    const d = currentDescriptor();
    return String(d.short || d.code || FALLBACK).toUpperCase();
  }

  function getLabel() {
    const d = currentDescriptor();
    return d.nativeLabel || d.label || d.code.toUpperCase();
  }

  function isActivePackAvailable() {
    return !!packs()[selected];
  }

  const api = Object.freeze({
    STORAGE_KEY,
    LEGACY_STORAGE_KEYS,
    FALLBACK,
    planned,
    get code() { return selected; },
    get descriptor() { return currentDescriptor(); },
    get activeAvailable() { return isActivePackAvailable(); },
    t: translate,
    text: translate,
    literal: translateLiteral,
    setLanguage,
    cycleLanguage,
    availableLanguages,
    listLoadedLanguages,
    loadPack,
    refreshRuntimeLabels,
    requestIntroReload,
    buildIntroReloadUrl,
    getFlag,
    getShortCode,
    getLabel
  });

  global.BCBSDCLanguage = api;
  global.__bcText = translate;
  global.__bcLiteral = translateLiteral;

  function installBrowserDialogLocalization() {
    if (global.__bcbsdcBrowserDialogsLocalized) return;
    const wrapDialog = (name) => {
      const raw = global[name];
      if (typeof raw !== "function") return;
      global[name] = function localizedBrowserDialog(message, ...args) {
        return raw.call(this, translateLiteral(message), ...args);
      };
    };
    wrapDialog("alert");
    wrapDialog("confirm");
    wrapDialog("prompt");
    global.__bcbsdcBrowserDialogsLocalized = true;
  }

  installBrowserDialogLocalization();

  // Canvas-level safety net: legacy direct fillText/strokeText calls use the
  // currently selected language without changing gameplay logic.
  const proto = global.CanvasRenderingContext2D && global.CanvasRenderingContext2D.prototype;
  if (proto && !proto.__bcbsdcLanguagePatched) {
    const rawFillText = proto.fillText;
    const rawStrokeText = proto.strokeText;
    const rawMeasureText = proto.measureText;
    if (typeof rawMeasureText === "function") {
      proto.measureText = function patchedMeasureText(text) {
        return rawMeasureText.call(this, translateLiteral(text));
      };
    }
    proto.fillText = function patchedFillText(text, x, y, maxWidth) {
      const out = translateLiteral(text);
      return arguments.length >= 4 ? rawFillText.call(this, out, x, y, maxWidth) : rawFillText.call(this, out, x, y);
    };
    proto.strokeText = function patchedStrokeText(text, x, y, maxWidth) {
      const out = translateLiteral(text);
      return arguments.length >= 4 ? rawStrokeText.call(this, out, x, y, maxWidth) : rawStrokeText.call(this, out, x, y);
    };
    proto.__bcbsdcLanguagePatched = true;
  }

  setLanguage(selected, { relayout: false, source: "boot" });
})(window);
