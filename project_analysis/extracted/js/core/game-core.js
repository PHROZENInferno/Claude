// core/game-core.js
// Phase A: isolierter Game-Core als stabile Fassade zwischen Boot, Systems, Renderer und spaeterem WebGL/Godot-Port.
(function attachGameCore(global) {
  "use strict";

  const CORE_VERSION = "phase-a-core-isolation";

  function nowMs() {
    return (global.performance && performance.now) ? performance.now() : Date.now();
  }

  function createFrameState() {
    return {
      frame: 0,
      now: 0,
      dt: 1 / 60,
      rawDt: 1 / 60,
      fps: 60,
      fixedAccumulator: 0,
      fixedStep: 1 / 60,
      maxSubSteps: 4
    };
  }

  function ensure(app) {
    if (!app) return null;
    app.core ||= {
      version: CORE_VERSION,
      createdAt: Date.now(),
      frame: createFrameState(),
      systems: [],
      renderer: null,
      quality: null,
      paused: false
    };
    app.core.frame ||= createFrameState();
    app.core.systems ||= [];
    return app.core;
  }

  function setRenderer(app, renderer) {
    const core = ensure(app);
    if (!core) return null;
    core.renderer = renderer || null;
    return core.renderer;
  }

  function registerSystem(app, id, hooks = {}) {
    const core = ensure(app);
    if (!core || !id) return null;
    const existing = core.systems.find((entry) => entry.id === id);
    if (existing) {
      existing.hooks = Object.assign(existing.hooks || {}, hooks || {});
      existing.enabled = hooks.enabled !== false;
      return existing;
    }
    const entry = {
      id: String(id),
      enabled: hooks.enabled !== false,
      order: Number.isFinite(Number(hooks.order)) ? Number(hooks.order) : 100,
      hooks: Object.assign({}, hooks)
    };
    core.systems.push(entry);
    core.systems.sort((a, b) => a.order - b.order || String(a.id).localeCompare(String(b.id)));
    return entry;
  }

  function runHook(app, name, ...args) {
    const core = ensure(app);
    if (!core) return;
    const systems = core.systems || [];
    for (let i = 0; i < systems.length; i += 1) {
      const entry = systems[i];
      if (!entry || entry.enabled === false) continue;
      const fn = entry.hooks && entry.hooks[name];
      if (typeof fn !== "function") continue;
      try {
        fn(app, ...args);
      } catch (err) {
        global.BCBSDCConsole?.warn?.(`[GAMECORE] system ${entry.id}.${name} failed`, err);
      }
    }
  }

  function beginFrame(app, ts, dt, fps) {
    const core = ensure(app);
    if (!core) return null;
    const frame = core.frame;
    frame.frame += 1;
    frame.now = Number.isFinite(Number(ts)) ? Number(ts) : nowMs();
    frame.rawDt = Number.isFinite(Number(dt)) ? Number(dt) : 1 / 60;
    frame.dt = Math.min(0.1, Math.max(0, frame.rawDt));
    frame.fps = Number.isFinite(Number(fps)) ? Number(fps) : frame.fps;
    frame.fixedAccumulator = Math.min(0.25, Number(frame.fixedAccumulator || 0) + frame.dt);

    app.frameId = frame.frame;
    app.gameLoop ||= {};
    app.gameLoop.frame = frame.frame;
    app.gameLoop.now = frame.now;
    app.gameLoop.dt = frame.dt;
    app.gameLoop.fps = frame.fps;

    runHook(app, "beginFrame", frame);
    return frame;
  }

  function update(app, dt) {
    const core = ensure(app);
    if (!core) return;
    runHook(app, "preUpdate", dt);

    const fixedStep = Math.max(1 / 120, Math.min(1 / 20, Number(core.frame.fixedStep || 1 / 60)));
    let steps = 0;
    while (core.frame.fixedAccumulator >= fixedStep && steps < core.frame.maxSubSteps) {
      runHook(app, "fixedUpdate", fixedStep);
      core.frame.fixedAccumulator -= fixedStep;
      steps += 1;
    }

    runHook(app, "postUpdate", dt);
  }

  function render(app, renderer, ts) {
    const core = ensure(app);
    if (!core || !renderer || typeof renderer.render !== "function") return;
    core.renderer = renderer;
    runHook(app, "preRender", renderer, ts);
    renderer.render(app, ts);
    runHook(app, "postRender", renderer, ts);
  }

  function reset(app) {
    const core = ensure(app);
    if (!core) return;
    core.frame = createFrameState();
    runHook(app, "reset");
  }

  global.BCBSDCGameCore = { CORE_VERSION, ensure, setRenderer, registerSystem, runHook, beginFrame, update, render, reset };
})(window);
