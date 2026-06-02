/** core/event-bus.js */
(function (global) {
  "use strict";

  const listeners = new Map();

  function bucket(type) {
    const key = String(type || "");
    if (!listeners.has(key)) listeners.set(key, new Set());
    return listeners.get(key);
  }

  function on(type, fn) {
    if (!type || typeof fn !== "function") return () => {};
    const set = bucket(type);
    set.add(fn);
    return () => set.delete(fn);
  }

  function once(type, fn) {
    const off = on(type, function onceListener(payload) {
      off();
      return fn(payload);
    });
    return off;
  }

  function emit(type, payload) {
    const set = listeners.get(String(type || ""));
    if (!set || !set.size) return [];
    const results = [];
    for (const fn of Array.from(set)) {
      try {
        results.push(fn(payload));
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[EventBus]", type, err);
      }
    }
    return results;
  }

  async function emitAsync(type, payload) {
    const results = emit(type, payload);
    const settled = [];
    for (const result of results) {
      try {
        settled.push(result && typeof result.then === "function" ? await result : result);
      } catch (err) {
        global.BCBSDCConsole?.warn?.("[EventBus] async", type, err);
        settled.push(false);
      }
    }
    return settled;
  }

  function clear(type) {
    if (!type) {
      listeners.clear();
      return;
    }
    listeners.delete(String(type));
  }

  global.BCBEventBus = { on, once, emit, emitAsync, clear, _listeners: listeners };
})(window);
