/** services/api-client.js - Backend API client. */
window.BCBSDC_API = (() => {
  if (!window.BCBSDC_BACKEND_URL) {
    window.BCBSDCConsole.error("[API] BACKEND_URL nicht gesetzt!");
  }

  const BACKEND_URL = String(window.CONFIG?.BACKEND_URL || window.BCBSDC_BACKEND_URL || "server").replace(/\/+$/, "");
  const SESSION_STORAGE_KEY = "bcbsdc_session_v1";
  const SESSION_LAST_ACTIVITY_KEY = "bcbsdc_session_last_activity_v1";
  const AUTH_INACTIVITY_LIMIT_MS = 60 * 60 * 1000;
  const OFFLINE_QUEUE_KEY = "bcbsdc_pending_runs_v1";
  const OFFLINE_STATUS_KEY = "bcbsdc_api_status_v1";

  function buildApiUrl(path) {
    const safePath = String(path || "");
    if (!safePath) return BACKEND_URL;
    if (/\.php$/i.test(BACKEND_URL)) {
      if (safePath.startsWith("/api/")) return `${BACKEND_URL}${safePath.replace("/api", "")}`;
      return `${BACKEND_URL}${safePath.startsWith("/") ? "" : "/"}${safePath}`;
    }
    return `${BACKEND_URL}${safePath}`;
  }

  let currentRun = null;
  let sessionState = null;
  let scoreSubmitInFlight = false;
  let lastScoreSubmitAt = 0;
  let lastApiMeta = {
    backendUrl: BACKEND_URL,
    status: "unknown",
    storage: "unknown",
    version: "",
    statusCode: 0,
    checkedAt: 0
  };


  function safeParse(raw, fallback) {
    try { return JSON.parse(raw); } catch { return fallback; }
  }

  function readPendingRuns() {
    try {
      const data = safeParse(localStorage.getItem(OFFLINE_QUEUE_KEY) || "[]", []);
      return Array.isArray(data) ? data.filter(Boolean).slice(-50) : [];
    } catch { return []; }
  }

  function writePendingRuns(items) {
    try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify((Array.isArray(items) ? items : []).slice(-50))); } catch {}
  }

  function getApiStatus() {
    const stored = safeParse(localStorage.getItem(OFFLINE_STATUS_KEY) || "{}", {});
    return {
      online: navigator.onLine !== false && stored.online !== false,
      status: stored.status || (navigator.onLine === false ? "offline" : "unknown"),
      checkedAt: Number(stored.checkedAt || 0),
      pendingRuns: readPendingRuns().filter((r) => r?.syncState === "pending").length
    };
  }

  function markApiStatus(status, extra = {}) {
    const next = { status, online: status === "online", checkedAt: Date.now(), ...extra };
    lastApiMeta = {
      ...lastApiMeta,
      status: next.status || status,
      statusCode: Number(next.statusCode || next.status || 0) || Number(extra.statusCode || 0) || lastApiMeta.statusCode || 0,
      checkedAt: next.checkedAt,
      storage: extra.storage || extra.sql || lastApiMeta.storage || "unknown",
      version: extra.version || lastApiMeta.version || ""
    };
    try { localStorage.setItem(OFFLINE_STATUS_KEY, JSON.stringify(next)); } catch {}
    window.dispatchEvent?.(new CustomEvent("bcbsdc:api-status", { detail: { ...next, pendingRuns: readPendingRuns().filter((r) => r?.syncState === "pending").length } }));
    return next;
  }

  function makeClientSeed() {
    try {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    } catch (_) {
      return `${Date.now().toString(36)}_${Math.random().toString(16).slice(2)}_${Math.random().toString(16).slice(2)}`;
    }
  }

  function clientVersionValue() {
    return window.CONFIG?.CLIENT_VERSION || window.BCBSDC_CLIENT_VERSION || window.CONFIG?.VERSION || "0.99";
  }

  function makeLocalRun(mode = "arcade") {
    const now = Date.now();
    return {
      runId: `local_${now.toString(36)}_${Math.random().toString(16).slice(2)}`,
      nonce: "",
      seed: makeClientSeed(),
      seedHash: "",
      serverProof: "",
      startedAt: now,
      clientStartedAt: now,
      mode,
      used: false,
      localOnly: true,
      verified: false
    };
  }

  function makeRunFromSubmitPayload(payload = {}) {
    const runId = String(payload.runId || payload.serverRunId || payload.serverRun?.runId || "").trim();
    const nonce = String(payload.nonce || payload.serverNonce || payload.serverRun?.nonce || "").trim();
    if (!runId || !nonce || /^local_/i.test(runId)) return null;
    return {
      runId,
      nonce,
      seed: String(payload.seed || payload.runSeed || payload.serverRun?.seed || ""),
      seedHash: String(payload.seedHash || payload.serverRun?.seedHash || ""),
      serverProof: String(payload.serverProof || payload.serverRun?.serverProof || ""),
      startedAt: Number(payload.startedAtClient || payload.clientStartedAt || payload.serverRun?.startedAt || Date.now()) || Date.now(),
      clientStartedAt: Number(payload.startedAtClient || payload.clientStartedAt || payload.serverRun?.clientStartedAt || Date.now()) || Date.now(),
      serverStartedAt: Number(payload.serverStartedAt || payload.serverRun?.serverStartedAt || 0) || 0,
      mode: payload.mode || payload.scoreMode || payload.serverRun?.mode || "arcade",
      runtimeMode: payload.runtimeMode || payload.serverRun?.runtimeMode || "arcade",
      arcadeVariant: payload.arcadeVariant || payload.serverRun?.arcadeVariant || "",
      scoreDevice: payload.scoreDevice || payload.serverRun?.scoreDevice || "",
      used: false,
      localOnly: false,
      verified: true,
      recoveredFromPayload: true
    };
  }

  function hasPublishableRunToken(run = currentRun) {
    return !!(run && run.runId && run.nonce && run.localOnly !== true && run.used !== true && !/^local_/i.test(String(run.runId || "")));
  }

  function markCurrentRunUsed(runId = "", reason = "used") {
    const id = String(runId || currentRun?.runId || "");
    if (currentRun && (!id || String(currentRun.runId || "") === id)) {
      currentRun.used = true;
      currentRun.usedReason = reason;
    }
  }

  function canSubmitGlobalScore(payload = null) {
    const hasExplicitPayload = payload && typeof payload === "object" && Object.keys(payload).length > 0;
    const run = hasExplicitPayload ? makeRunFromSubmitPayload(payload) : currentRun;
    if (!run || !run.runId || !run.nonce) {
      return {
        ok: false,
        code: "missing_run_token",
        error: "Kein aktiver Online-Run-Token für globale Highscore-Veröffentlichung."
      };
    }
    if (currentRun && String(currentRun.runId || "") === String(run.runId || "")) {
      if (currentRun.used === true) {
        return { ok: false, code: "run_already_used", error: "Dieser Run-Token wurde bereits verwendet oder vom Server abgelehnt. Starte eine neue Runde." };
      }
      if (currentRun.localOnly === true) {
        return { ok: false, code: "local_run", error: "Dieser Run ist nur lokal und kann nicht global veröffentlicht werden." };
      }
    }
    if (run.used === true) return { ok: false, code: "run_already_used", error: "Dieser Run-Token wurde bereits verwendet. Starte eine neue Runde." };
    if (run.localOnly === true || /^local_/i.test(String(run.runId || ""))) {
      return { ok: false, code: "local_run", error: "Dieser Run ist nur lokal und kann nicht global veröffentlicht werden." };
    }
    if (run.verified === false) {
      return { ok: false, code: "run_unverified", error: "Online-Run ist nicht serververifiziert; globaler Submit bleibt gesperrt." };
    }
    return { ok: true, run };
  }

  function queueOfflineScore(payload = {}, reason = "offline") {
    const run = currentRun || makeLocalRun(payload.mode || "arcade");
    const item = {
      localQueueId: `pending_${Date.now().toString(36)}_${Math.random().toString(16).slice(2)}`,
      syncState: "pending",
      reason,
      verified: false,
      localOnly: true,
      queuedAt: Date.now(),
      run: {
        runId: run.runId,
        mode: run.mode || payload.mode || "arcade",
        startedAt: run.startedAt || Date.now(),
        clientStartedAt: run.clientStartedAt || run.startedAt || Date.now(),
        seed: run.seed || "",
        localOnly: true,
        verified: false
      },
      payload: {
        ...payload,
        localOnly: true,
        offlineLocal: true,
        verified: false,
        clientVersion: clientVersionValue()
      }
    };
    const list = readPendingRuns();
    list.push(item);
    writePendingRuns(list);
    markApiStatus("offline", { lastQueuedAt: item.queuedAt });
    return item;
  }

  async function flushPendingScores() {
    const list = readPendingRuns();
    const pending = list.filter((item) => item?.syncState === "pending");
    if (!pending.length) return { ok: true, flushed: 0, pending: 0 };

    let flushed = 0;
    for (const item of pending) {
      // Offline/local runs bleiben absichtlich lokal. Ohne serverseitigen Run-Token
      // dürfen sie nie globale Highscores oder verifizierte Badges erzeugen.
      item.syncState = "localOnly";
      item.localOnly = true;
      item.verified = false;
      item.lastSyncAttemptAt = Date.now();
      item.syncMessage = "Offline-run remains local; global publish requires an online run token.";
      flushed += 1;
    }
    writePendingRuns(list);
    markApiStatus(navigator.onLine === false ? "offline" : "online", { lastFlushAt: Date.now() });
    return { ok: true, flushed, pending: 0, localOnly: flushed };
  }

  function isAuthenticatedSession(state = null) {
    const current = state || sessionState;
    return !!(current?.sessionJwt && current?.session && current.session.guest === false);
  }

  function clearStoredSession(reason = "cleared") {
    sessionState = null;
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(SESSION_LAST_ACTIVITY_KEY);
    } catch {}
    window.dispatchEvent?.(new CustomEvent("bcbsdc:session-cleared", { detail: { reason } }));
    return null;
  }

  function getStoredLastActivity() {
    try { return Number(localStorage.getItem(SESSION_LAST_ACTIVITY_KEY) || 0) || 0; }
    catch { return 0; }
  }

  function touchAuthenticatedSessionActivity() {
    if (!isAuthenticatedSession(sessionState)) return false;
    try { localStorage.setItem(SESSION_LAST_ACTIVITY_KEY, String(Date.now())); } catch {}
    return true;
  }

  function expireSessionIfInactive(state = null) {
    const current = state || sessionState;
    if (!current?.sessionJwt) return current || null;
    const now = Date.now();
    const expiresAt = Number(current.expiresAt || 0);
    if (expiresAt && expiresAt <= now) return clearStoredSession("expired");
    if (isAuthenticatedSession(current)) {
      const lastActive = getStoredLastActivity() || Number(current.savedAt || 0) || now;
      if (now - lastActive >= AUTH_INACTIVITY_LIMIT_MS) return clearStoredSession("inactive_60m");
    }
    return current;
  }

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      sessionState = raw ? JSON.parse(raw) : null;
    } catch {
      sessionState = null;
    }
    return expireSessionIfInactive(sessionState);
  }

  function saveSession(result, persist = true) {
    if (!result?.ok || !result.sessionJwt || !result.session) return null;

    sessionState = {
      sessionJwt: result.sessionJwt,
      session: result.session,
      playerId: result.session.playerId || "",
      accountId: result.session.accountId || result.session.accountPublicId || "",
      expiresAt: Number(result.session.expiresAt || 0),
      savedAt: Date.now(),
      ephemeral: persist === false
    };

    try {
      if (persist) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionState));
        if (sessionState.session?.guest === false) localStorage.setItem(SESSION_LAST_ACTIVITY_KEY, String(Date.now()));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.removeItem(SESSION_LAST_ACTIVITY_KEY);
      }
    } catch {}

    return sessionState;
  }

  function getSessionJwt() {
    if (!sessionState) loadStoredSession();
    else expireSessionIfInactive(sessionState);
    return sessionState?.sessionJwt || "";
  }

  function getSession() {
    if (!sessionState) loadStoredSession();
    else expireSessionIfInactive(sessionState);
    return sessionState;
  }

  function hasAuthenticatedSessionForPlayer(playerId = "") {
    const current = getSession();
    const pid = String(playerId || "").trim();
    return !!(pid && isAuthenticatedSession(current) && String(current.playerId || current.session?.playerId || "") === pid);
  }

  function isServerPlayerId(playerId) {
    return /^bcg_[a-f0-9]{32}$/.test(String(playerId || ""));
  }

  function getEffectivePlayerId(localPlayerId = "") {
    if (isServerPlayerId(localPlayerId)) return localPlayerId;
    return getSession()?.playerId || localPlayerId || "";
  }

  async function request(path, options = {}) {
    const controller = new AbortController();
    const timeoutMs = Number(options.timeoutMs || 8000);

    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const method = String(options.method || "GET").toUpperCase();
      const sessionJwt = getSessionJwt();

      const headers = {
        "Content-Type": "application/json",
        "X-BCBSDC-Client-Version": clientVersionValue(),
        "X-BCBSDC-Client-Time": String(Date.now()),
        ...(sessionJwt ? { Authorization: `Bearer ${sessionJwt}` } : {}),
        ...(options.headers || {})
      };

      const response = await fetch(buildApiUrl(path), {
        ...options,
        method,
        headers,
        signal: controller.signal,
        cache: "no-store",
        credentials: "same-origin"
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status >= 500 || response.status === 0) markApiStatus("offline", { statusCode: response.status });
        return {
          ok: false,
          status: response.status,
          error: data?.error || "Backend request failed",
          data
        };
      }

      if (data && typeof data === "object") {
        lastApiMeta = {
          ...lastApiMeta,
          backendUrl: BACKEND_URL,
          status: "online",
          statusCode: response.status,
          storage: data.storage || data.driver || data.sql || lastApiMeta.storage || "unknown",
          version: data.version || data.apiVersion || lastApiMeta.version || "",
          checkedAt: Date.now()
        };
      }
      markApiStatus("online", { statusCode: response.status, storage: lastApiMeta.storage, version: lastApiMeta.version });
      return data || { ok: true };
    } catch (error) {
      markApiStatus("offline", { error: error?.message || "Network error" });
      return {
        ok: false,
        offline: true,
        error: error?.name === "AbortError" ? "Request timeout" : error?.message || "Network error"
      };
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function startSession(payload = {}) {
    const result = await request("/api/sessions/start", {
      method: "POST",
      body: JSON.stringify({
        ...payload,
        clientVersion: payload.clientVersion || clientVersionValue()
      })
    });

    saveSession(result);
    return result;
  }

  async function refreshSession() {
    const result = await request("/api/sessions/refresh", {
      method: "POST",
      body: JSON.stringify({})
    });

    saveSession(result, sessionState?.ephemeral !== true);
    return result;
  }

  async function verifySession() {
    return request("/api/sessions/verify", {
      method: "POST",
      body: JSON.stringify({})
    });
  }

  async function ensureSession(payload = {}) {
    const current = getSession();
    const now = Date.now();

    if (current?.sessionJwt && current.expiresAt && current.expiresAt - now > 60000) {
      return { ok: true, ...current };
    }

    if (current?.sessionJwt) {
      const refreshed = await refreshSession();
      if (refreshed?.ok) return refreshed;
    }

    return startSession(payload);
  }

  function health() {
    return request("/api/health");
  }

  async function captchaNew(purpose = "account_auth") {
    return request(`/api/captcha/new?purpose=${encodeURIComponent(String(purpose || "account_auth"))}`, { method: "GET", timeoutMs: 8000 });
  }

  async function captchaVerify(payload = {}) {
    return request("/api/captcha/verify", {
      method: "POST",
      body: JSON.stringify(payload || {}),
      timeoutMs: 8000
    });
  }

  function captchaRenderUrl(captchaId = "") {
    return buildApiUrl(`/api/captcha/render?id=${encodeURIComponent(String(captchaId || ""))}&v=${encodeURIComponent(clientVersionValue())}`);
  }

  function loadTopScores(mode = "arcade", limit = 20, period = "all") {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(Number(limit) || 20)));
    const safePeriod = String(period || "all").replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "all";
    return request(
      `/api/highscores/top?mode=${encodeURIComponent(mode)}&limit=${encodeURIComponent(safeLimit)}&period=${encodeURIComponent(safePeriod)}`
    );
  }

  function hasExplicitDailySubmit(payload = {}) {
    const mode = String(payload.mode || payload.scoreMode || payload.runtimeMode || "").toLowerCase();
    const dailyMode = String(payload.dailyMode || payload.minigameMode || "").trim();
    const metrics = payload.dailyMetrics || payload.minigameMetrics || payload.daily || null;
    const metricsMode = metrics && typeof metrics === "object"
      ? String(metrics.mode || metrics.dailyMode || metrics.game || "").trim()
      : "";
    return mode === "daily" || mode.startsWith("daily_") || dailyMode !== "" || metricsMode !== "";
  }

  function sanitizeScoreSubmitPayload(payload = {}) {
    const clean = { ...(payload || {}) };
    if (!hasExplicitDailySubmit(clean)) {
      delete clean.dailyMetrics;
      delete clean.minigameMetrics;
      delete clean.daily;
      delete clean.dailyMode;
      delete clean.minigameMode;
      delete clean.dailyScore;
      delete clean.dailyDurationMs;
      delete clean.dailyAttempts;
    }
    return clean;
  }

  async function submitScore(payload = {}) {
    await ensureSession({ playerId: getEffectivePlayerId(payload.playerId || window.Player?.get?.()?.playerId || "") });

    const now = Date.now();
    const runtimeMs = currentRun?.clientStartedAt ? now - currentRun.clientStartedAt : (currentRun?.startedAt ? now - currentRun.startedAt : Math.max(0, Number(payload.timeMs || 0)));
    const minPublishRuntimeMs = Math.max(0, Number(window.CONFIG?.ANTICHEAT?.minRunMs || window.CONFIG?.ANTICHEAT?.min_run_ms || 3000));
    const payloadLocalOnly = payload?.localOnly === true || payload?.offlineLocal === true;
    if (!hasPublishableRunToken(currentRun)) {
      const recoveredRun = makeRunFromSubmitPayload(payload);
      if (recoveredRun) currentRun = recoveredRun;
    }

    if (payloadLocalOnly || !hasPublishableRunToken(currentRun)) {
      const reason = payloadLocalOnly ? "payload_local_only" : (currentRun?.localOnly ? "local_run" : "missing_run_token");
      return {
        ok: false,
        accepted: false,
        queued: false,
        localOnly: payloadLocalOnly || currentRun?.localOnly === true,
        verified: false,
        code: reason,
        error: reason === "missing_run_token"
          ? "Kein aktiver Online-Run-Token. Starte eine neue Online-Runde; der Submit-Button darf ohne Token nicht aktiv sein."
          : "Dieser Run ist lokal/offline und kann nicht global veröffentlicht werden."
      };
    }

    if (minPublishRuntimeMs > 0 && runtimeMs > 0 && runtimeMs < minPublishRuntimeMs) {
      const queued = queueOfflineScore(payload, "short_run_not_publishable");
      currentRun.used = true;
      return {
        ok: true,
        accepted: false,
        queued: true,
        localOnly: true,
        verified: false,
        queueId: queued.localQueueId,
        code: "short_run_not_publishable",
        error: "Run was too short for global highscore publication; saved locally."
      };
    }

    if (currentRun.used) {
      return {
        ok: false,
        error: "Dieser Run wurde bereits für einen Score verwendet."
      };
    }

    if (scoreSubmitInFlight) {
      return {
        ok: false,
        error: "Score-Submit läuft bereits."
      };
    }

    if (now - lastScoreSubmitAt < 1500) {
      return {
        ok: false,
        error: "Score-Submit zu schnell wiederholt."
      };
    }

    scoreSubmitInFlight = true;
    lastScoreSubmitAt = now;

    let result;
    try {
      const submitPayload = sanitizeScoreSubmitPayload({
        ...payload,

        runId: currentRun.runId,
        nonce: currentRun.nonce,
        seed: currentRun.seed || "",
        seedHash: currentRun.seedHash || "",
        serverProof: currentRun.serverProof || "",
        startedAtClient: currentRun.clientStartedAt || currentRun.startedAt || 0,
        mode: payload.mode || currentRun.mode,
        scoreMode: payload.mode || currentRun.mode,
        runtimeMode: payload.runtimeMode || currentRun.runtimeMode || "arcade",
        arcadeVariant: payload.arcadeVariant || currentRun.arcadeVariant || "",
        scoreDevice: payload.scoreDevice || currentRun.scoreDevice || "",
        playerId: getEffectivePlayerId(getEffectivePlayerId(payload.playerId || window.Player?.get?.()?.playerId || "")),

        runtimeMs,
        submittedAtClient: now,

        clientVersion: clientVersionValue(),
        userAgentHashHint: String(navigator.userAgent || "").slice(0, 80)
      });

      result = await request("/api/highscores/submit", {
        method: "POST",
        body: JSON.stringify(submitPayload)
      });
    } finally {
      scoreSubmitInFlight = false;
    }

    if (result?.ok && result.accepted !== false && result.rejected !== true && result.localOnly !== true) {
      currentRun.used = true;
    } else if (result?.offline || result?.status === 0) {
      const queued = queueOfflineScore(payload, "submit_offline");
      currentRun.used = true;
      return { ok: true, accepted: false, queued: true, localOnly: true, verified: false, queueId: queued.localQueueId, error: result.error || "offline" };
    } else if (result?.accepted === false || result?.rejected === true || result?.localOnly === true || [403, 409, 422, 426].includes(Number(result?.status || 0))) {
      // A server-side reject consumed the one-shot run token. Do not convert that
      // into a fake local queue success, otherwise the UI shows a second clickable
      // Submit path although global publication is already impossible for this run.
      markCurrentRunUsed(currentRun?.runId || payload.runId || "", result?.code || result?.data?.code || "submit_rejected");
      return {
        ok: false,
        accepted: false,
        rejected: true,
        queued: false,
        localOnly: false,
        verified: false,
        code: result?.code || result?.data?.code || "submit_not_publishable",
        flags: result?.flags || result?.data?.flags || [],
        error: result?.error || result?.data?.error || "Globaler Submit wurde vom Server abgelehnt."
      };
    }

    return result;
  }

  function loadPublicProfile(playerId) {
    const safePlayerId = String(playerId || "").trim();
    if (!safePlayerId) return Promise.resolve({ ok: false, error: "missing playerId" });
    return request(`/api/profiles/public?playerId=${encodeURIComponent(safePlayerId)}`);
  }

  async function searchPlayers(query = "", limit = 12) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    const safeQuery = String(query || "").trim().slice(0, 40);
    const safeLimit = Math.max(1, Math.min(25, Math.floor(Number(limit) || 12)));
    if (!safeQuery) return { ok: true, results: [] };
    return request(`/api/profiles/search?q=${encodeURIComponent(safeQuery)}&limit=${encodeURIComponent(safeLimit)}`);
  }


  async function loadMessages(box = "inbox", limit = 30) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    const safeBox = box === "outbox" ? "outbox" : "inbox";
    const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 30)));
    return request(`/api/messages/${safeBox}?limit=${encodeURIComponent(safeLimit)}`);
  }

  async function loadMessageThread(playerId, limit = 30) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 30)));
    return request(`/api/messages/thread?playerId=${encodeURIComponent(String(playerId || ""))}&limit=${encodeURIComponent(safeLimit)}`);
  }

  async function sendMessage(toPlayerId, body) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    return request("/api/messages/send", {
      method: "POST",
      body: JSON.stringify({ toPlayerId, body })
    });
  }

  async function markMessagesRead(payload = {}) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    return request("/api/messages/read", {
      method: "POST",
      body: JSON.stringify(payload || {})
    });
  }

  async function loadFriends() {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    return request("/api/friends/list");
  }

  async function requestFriend(targetPlayerId) {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    return request("/api/friends/request", {
      method: "POST",
      body: JSON.stringify({ targetPlayerId })
    });
  }

  async function respondFriend(targetPlayerId, action = "accept") {
    await ensureSession({ playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "") });
    return request("/api/friends/respond", {
      method: "POST",
      body: JSON.stringify({ targetPlayerId, action })
    });
  }

  function loadActiveEvents() {
    return request("/api/events/active");
  }

  function logEvents(events = []) {
    const list = Array.isArray(events) ? events : [events];
    if (!list.length) return Promise.resolve({ ok: true, accepted: 0 });
    return request("/api/events/log", {
      method: "POST",
      body: JSON.stringify({
        events: list.slice(0, 25),
        sessionId: getSession()?.session?.sid || "",
        playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "")
      })
    });
  }

  function pingRun(payload = {}) {
    if (!currentRun?.runId || currentRun.used) return Promise.resolve({ ok: false, error: "no_active_run" });
    return request("/api/runs/ping", {
      method: "POST",
      body: JSON.stringify({
        ...payload,
        runId: currentRun.runId,
        nonce: currentRun.nonce || '',
        sessionId: getSession()?.session?.sid || "",
        playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || "")
      })
    });
  }

  function abortRun(payload = {}) {
    if (!currentRun?.runId || !currentRun?.nonce || currentRun.used) {
      return Promise.resolve({ ok: false, error: "no_active_run" });
    }

    const now = Date.now();
    const runtimeMs = currentRun.clientStartedAt ? now - currentRun.clientStartedAt : (currentRun.startedAt ? now - currentRun.startedAt : 0);
    const body = {
      ...payload,
      runId: currentRun.runId,
      nonce: currentRun.nonce,
      mode: currentRun.mode,
      sessionId: getSession()?.session?.sid || "",
      playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || ""),
      clientDurationMs: payload.clientDurationMs ?? payload.durationMs ?? runtimeMs,
      reason: payload.reason || "aborted"
    };

    currentRun.used = true;

    return request("/api/runs/abort", {
      method: "POST",
      body: JSON.stringify(body)
    });
  }

  if (typeof window !== "undefined" && !window.__BCBSDC_ABORT_BEACON_BOUND__) {
    window.__BCBSDC_ABORT_BEACON_BOUND__ = true;
    window.addEventListener("pagehide", () => {
      try {
        if (!currentRun?.runId || !currentRun?.nonce || currentRun.used) return;
        const runtimeMs = currentRun.startedAt ? Date.now() - currentRun.startedAt : 0;
        const payload = {
          runId: currentRun.runId,
          nonce: currentRun.nonce,
          mode: currentRun.mode,
          sessionId: getSession()?.session?.sid || "",
          playerId: getEffectivePlayerId(window.Player?.get?.()?.playerId || ""),
          clientDurationMs: runtimeMs,
          reason: "pagehide"
        };
        const url = buildApiUrl("/api/runs/abort");
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        if (navigator.sendBeacon) navigator.sendBeacon(url, blob);
      } catch (_) {}
    });
  }

  async function startRun(payload = {}) {
    const mode = payload.mode || "arcade";
    const sessionResult = await ensureSession({ playerId: getEffectivePlayerId(payload.playerId || window.Player?.get?.()?.playerId || "") });
    if (sessionResult?.offline) {
      currentRun = makeLocalRun(mode);
      markApiStatus("offline", { reason: "session_unavailable" });
      return { ok: true, offline: true, localOnly: true, verified: false, ...currentRun };
    }

    scoreSubmitInFlight = false;
    lastScoreSubmitAt = 0;

    const startedAtClient = Date.now();
    const clientSeed = payload.seed || payload.clientSeed || makeClientSeed();

    const result = await request("/api/runs/start", {
      method: "POST",
      body: JSON.stringify({
        mode,
        arcadeVariant: payload.arcadeVariant || "",
        scoreDevice: payload.scoreDevice || "",
        runtimeMode: payload.runtimeMode || "arcade",
        challengeId: payload.challengeId || "",
        challengeSeed: payload.challengeSeed || "",
        challengeTitle: payload.challengeTitle || "",
        campaignLevel: Math.max(0, Math.floor(Number(payload.campaignLevel || 0))),
        clientVersion: clientVersionValue(),
        playerId: getEffectivePlayerId(getEffectivePlayerId(payload.playerId || window.Player?.get?.()?.playerId || "")),
        sessionId: getSession()?.session?.sid || "",
        seed: clientSeed,
        clientSeed,
        startedAtClient,
        viewport: {
          w: window.innerWidth,
          h: window.innerHeight,
          dpr: window.devicePixelRatio || 1
        }
      })
    });

    if (result?.ok === true && result.runId && result.nonce) {
      currentRun = {
        runId: result.runId,
        nonce: result.nonce,
        seed: result.seed || "",
        seedHash: result.seedHash || "",
        serverProof: result.serverProof || "",
        startChainHash: result.startChainHash || "",
        serverStartedAt: result.startedAt || 0,
        startedAt: startedAtClient,
        clientStartedAt: startedAtClient,
        mode: result.mode || mode,
        runtimeMode: result.runtimeMode || payload.runtimeMode || "arcade",
        arcadeVariant: result.arcadeVariant || payload.arcadeVariant || "",
        scoreDevice: result.scoreDevice || payload.scoreDevice || "",
        used: false,
        verified: result.verified === true
      };
    } else {
      currentRun = makeLocalRun(mode);
      markApiStatus(result?.offline ? "offline" : "offline", { reason: result?.error || "run_start_failed" });
      window.BCBSDCConsole.warn("[API] Anti-Cheat-Run konnte nicht gestartet werden; lokaler Offline-Run aktiv:", result);
      return { ok: true, offline: true, localOnly: true, verified: false, ...currentRun, startError: result?.error || "run_start_failed" };
    }

    return result;
  }

  function getCurrentRun() {
    return currentRun
      ? {
          runId: currentRun.runId,
          nonce: currentRun.nonce,
          startedAt: currentRun.startedAt,
          clientStartedAt: currentRun.clientStartedAt,
          serverStartedAt: currentRun.serverStartedAt,
          seed: currentRun.seed,
          seedHash: currentRun.seedHash,
          serverProof: currentRun.serverProof,
          mode: currentRun.mode,
          used: currentRun.used === true,
          localOnly: currentRun.localOnly === true,
          verified: currentRun.verified === true
        }
      : null;
  }

  function clearRun() {
    currentRun = null;
    scoreSubmitInFlight = false;
    lastScoreSubmitAt = 0;
  }

  async function syncProfile(payload) {
    await ensureSession(payload || {});

    const playerId = getEffectivePlayerId(payload?.playerId || "");

    return request("/api/profiles/sync", {
      method: "POST",
      body: JSON.stringify({
        ...(payload || {}),
        playerId,
        sessionId: getSession()?.session?.sid || ""
      })
    });
  }

  async function bindAccountStart(payload = {}) {
    await ensureSession({ playerId: payload.playerId || window.Player?.get?.()?.playerId || "" });
    const result = await request("/api/accounts/bind/start", {
      method: "POST",
      body: JSON.stringify({
        ...(payload || {}),
        sessionId: getSession()?.session?.sid || ""
      })
    });
    if (result?.ok && result.sessionJwt && result.session) saveSession(result);
    return result;
  }

  async function bindAccountVerify(payload = {}) {
    await ensureSession({ playerId: payload.playerId || window.Player?.get?.()?.playerId || "" });
    const result = await request("/api/accounts/bind/verify", {
      method: "POST",
      body: JSON.stringify({
        ...(payload || {}),
        sessionId: getSession()?.session?.sid || ""
      })
    });
    if (result?.ok && result.sessionJwt && result.session) saveSession(result);
    return result;
  }

  async function loginAccount(payload = {}) {
    const result = await request("/api/accounts/login", {
      method: "POST",
      body: JSON.stringify(payload || {})
    });
    if (result?.ok && result.sessionJwt && result.session) saveSession(result, true);
    return result;
  }

  async function logoutAccount(payload = {}) {
    const jwt = getSessionJwt();
    if (!jwt) return { ok: true, offline: false, reason: "no_session" };
    const result = await request("/api/accounts/logout", {
      method: "POST",
      body: JSON.stringify({ ...(payload || {}), sessionJwt: jwt })
    });
    clearStoredSession("active_logout");
    return result;
  }

  function sendLogoutBeacon() {
    const jwt = getSessionJwt();
    if (!jwt || !navigator?.sendBeacon) return false;
    try {
      const body = JSON.stringify({ sessionJwt: jwt, reason: "pagehide" });
      return navigator.sendBeacon(buildApiUrl("/api/accounts/logout"), new Blob([body], { type: "application/json" }));
    } catch {
      return false;
    }
  }


  async function applyDailyReward(payload = {}) {
    const activePlayerId = payload.playerId || window.Player?.get?.()?.playerId || "";
    await ensureSession({ playerId: getEffectivePlayerId(activePlayerId) });
    const playerId = getEffectivePlayerId(activePlayerId);

    return request("/api/rewards/daily/apply", {
      method: "POST",
      body: JSON.stringify({
        ...(payload || {}),
        playerId,
        sessionId: getSession()?.session?.sid || ""
      })
    });
  }

  function loadInfo() {
    return request("/api/info");
  }

  function loadProjectStats() {
    return request("/api/project/stats", { timeoutMs: 12000, headers: { "X-BCBSDC-Live-Stats": "1" } });
  }

  if (typeof window !== "undefined" && !window.__BCBSDC_AUTH_ACTIVITY_BOUND__) {
    window.__BCBSDC_AUTH_ACTIVITY_BOUND__ = true;
    const markActivity = () => touchAuthenticatedSessionActivity();
    ["pointerdown", "keydown", "touchstart", "mousedown", "visibilitychange"].forEach((eventName) => {
      window.addEventListener(eventName, markActivity, { passive: true });
    });
    window.setInterval(() => { if (getSession()) expireSessionIfInactive(sessionState); }, 60 * 1000);
  }


  function getDebugInfo() {
    const status = getApiStatus();
    return {
      backendUrl: BACKEND_URL,
      status: status.status || lastApiMeta.status || "unknown",
      online: status.online !== false,
      pendingRuns: status.pendingRuns || 0,
      storage: lastApiMeta.storage || "unknown",
      version: lastApiMeta.version || "",
      statusCode: lastApiMeta.statusCode || 0,
      checkedAt: lastApiMeta.checkedAt || status.checkedAt || 0
    };
  }

  return {
    BACKEND_URL,
    health,
    captchaNew,
    captchaVerify,
    captchaRenderUrl,

    startSession,
    refreshSession,
    verifySession,
    ensureSession,
    getSession,
    hasAuthenticatedSessionForPlayer,
    touchAuthenticatedSessionActivity,
    clearStoredSession,
    getApiStatus,
    getDebugInfo,
    listPendingRuns: readPendingRuns,
    flushPendingScores,

    startRun,
    getCurrentRun,
    canSubmitGlobalScore,
    markCurrentRunUsed,
    clearRun,
    abortRun,

    loadTopScores,
    loadPublicProfile,
    searchPlayers,
    loadMessages,
    loadMessageThread,
    sendMessage,
    markMessagesRead,
    loadFriends,
    requestFriend,
    respondFriend,
    submitScore,
    loadActiveEvents,
    logEvents,
    pingRun,
    syncProfile,
    bindAccountStart,
    bindAccountVerify,
    loginAccount,
    logoutAccount,
    applyDailyReward,
    loadInfo,
    loadProjectStats
  };
})();
