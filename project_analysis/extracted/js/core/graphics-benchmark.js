// core/graphics-benchmark.js
// Ernsthafter Ingame-Grafikbenchmark: Warmup, Baseline, CPU/VFX, Pixi/GPU-Shader-Stress und Empfehlung.
(function attachGraphicsBenchmark(global) {
  "use strict";

  const state = { running: false, lastResult: null, phase: "idle" };

  function now() { return global.performance?.now?.() || Date.now(); }

  function recommend(score, isMobile) {
    if (isMobile) {
      if (score >= 57) return "ultra";
      if (score >= 53) return "high";
      if (score >= 47) return "medium";
      return "low";
    }
    if (score >= 58) return "ultra";
    if (score >= 54) return "high";
    if (score >= 48) return "medium";
    return "low";
  }

  function sampleStats(samples) {
    const arr = samples.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
    if (!arr.length) return { avgFps: 0, minFps: 0, p1Fps: 0, p5Fps: 0, p95Ms: 0, maxMs: 0, frames: 0 };
    const sum = arr.reduce((a, b) => a + b, 0);
    const q = (pct) => arr[Math.max(0, Math.min(arr.length - 1, Math.floor((arr.length - 1) * pct)))] || arr[0];
    const avgMs = sum / arr.length;
    return {
      avgFps: +(1000 / avgMs).toFixed(1),
      minFps: +(1000 / arr[arr.length - 1]).toFixed(1),
      p1Fps: +(1000 / q(0.99)).toFixed(1),
      p5Fps: +(1000 / q(0.95)).toFixed(1),
      p95Ms: +q(0.95).toFixed(2),
      maxMs: +arr[arr.length - 1].toFixed(2),
      frames: arr.length
    };
  }

  function spawnStressFx(app, tick, intensity) {
    if (!app || !global.BCBSDCVFX) return;
    const w = Number(app.playRect?.w || app.renderer?.canvas?.width || global.innerWidth || 960);
    const h = Number(app.playRect?.h || app.renderer?.canvas?.height || global.innerHeight || 600);
    const x0 = Number(app.playRect?.x || 0);
    const y0 = Number(app.playRect?.y || 0);
    const count = Math.max(1, Math.floor(intensity));
    for (let n = 0; n < count; n += 1) {
      const k = tick * 7 + n * 13;
      const x = x0 + w * (0.12 + ((k * 37) % 76) / 100);
      const y = y0 + h * (0.16 + ((k * 29) % 66) / 100);
      const kind = k % 8;
      if (kind === 0) global.BCBSDCVFX.emit?.(app, "shader.heatField", { x, y, radius: 70, strength: 1.15, life: 0.32 });
      else if (kind === 1) global.BCBSDCVFX.emit?.(app, "shader.electricChains", { x, y, radius: 76, strength: 1.05, life: 0.28, vx: 1, vy: 0 });
      else if (kind === 2) global.BCBSDCVFX.emit?.(app, "shader.portalWarp", { x, y, radius: 92, strength: 1.0, life: 0.44 });
      else if (kind === 3) global.BCBSDCVFX.emit?.(app, "shader.shockwaveRipple", { x, y, radius: 110, strength: 1.0, life: 0.40 });
      else if (kind === 4) global.BCBSDCVFX.emit?.(app, "wind.cornerField", { x, y, radius: 130, strength: 0.95, life: 0.50, vx: (n % 2 ? -1 : 1) * 240, vy: 130, rot: (n % 2 ? 2.4 : 0.72) });
      else if (kind === 5) global.BCBSDCVFX.emit?.(app, "impact.blast", { x, y, radius: 46, strength: 1.1, life: 0.42 });
      else if (kind === 6) global.BCBSDCVFX.emit?.(app, "arc.chain", { x, y, radius: 68, strength: 1.1, life: 0.32 });
      else global.BCBSDCVFX.emit?.(app, "shader.flamethrowerColumn", { x, y, radius: 42, stretch: 6.8, strength: 1.0, life: 0.16, rot: -Math.PI / 2 });
    }
  }

  function runPhase(app, label, durationMs, intensity) {
    state.phase = label;
    if (app) {
      app.ui ||= {};
      app.ui.benchmarkMessage = `BENCH ${label.toUpperCase()}...`;
    }
    const samples = [];
    const start = now();
    let last = start;
    let tick = 0;
    return new Promise((resolve) => {
      function frame(tRaw) {
        const t = Number(tRaw || now());
        const dt = Math.max(0.1, t - last);
        last = t;
        if (t > start + 80) samples.push(dt);
        if (intensity > 0 && tick % 2 === 0) spawnStressFx(app, tick, intensity);
        tick += 1;
        if (t - start < durationMs) return global.requestAnimationFrame(frame);
        resolve(Object.assign({ label, durationMs: Math.round(t - start) }, sampleStats(samples)));
      }
      global.requestAnimationFrame(frame);
    });
  }

  async function run(app = global.BCBSDCAppState, options = {}) {
    if (state.running) return state.lastResult || { running: true };
    state.running = true;
    const isMobile = !!app?.device?.isMobile;
    const oldMessage = app?.ui?.benchmarkMessage || "";
    const oldBudget = app?.vfxBudget ? Object.assign({}, app.vfxBudget) : null;
    if (app) {
      app.ui ||= {};
      app.ui.benchmarkMessage = "BENCH WARMUP...";
      app.vfxBudget ||= {};
      app.vfxBudget.maxGpuShaders = Math.max(Number(app.vfxBudget.maxGpuShaders || 0), isMobile ? 10 : 26);
      app.vfxBudget.gpuShaders = app.vfxBudget.gpuShaders !== false;
      app.vfxBudget.shaderFx = app.vfxBudget.shaderFx !== false;
      app.vfxBudget.pixiVfx = true;
    }
    const mobileScale = isMobile ? 0.70 : 1;
    const baseDuration = Math.max(2200, Math.min(8500, Number(options.durationMs || (isMobile ? 4400 : 5600))));
    try {
      const phases = [];
      phases.push(await runPhase(app, "warmup", Math.round(baseDuration * 0.14), 0));
      phases.push(await runPhase(app, "baseline", Math.round(baseDuration * 0.20), 0));
      phases.push(await runPhase(app, "pixi-vfx", Math.round(baseDuration * 0.30), 2.2 * mobileScale));
      phases.push(await runPhase(app, "gpu-shader", Math.round(baseDuration * 0.36), 3.1 * mobileScale));
      const scored = phases.filter((p) => p.label !== "warmup");
      const score = +(scored.reduce((sum, p) => sum + (p.avgFps * (p.label === "gpu-shader" ? 0.42 : p.label === "pixi-vfx" ? 0.36 : 0.22)), 0)).toFixed(1);
      const recommendedMode = recommend(score, isMobile);
      const result = {
        version: global.BCBSDC_VERSION || "dev",
        score,
        avgFps: score,
        recommendedMode,
        phases,
        renderProfile: app?.renderProfile?.id || "unknown",
        gpuShadersActive: !!global.BCBSDC_GPU_SHADERS_ACTIVE,
        gpuShaderCount: global.BCBSDCGpuShaderLayer?.state?.shaderCount || 0,
        pixiActive: !!global.BCBSDC_PIXI_SOURCE && global.BCBSDC_PIXI_SOURCE !== "unavailable"
      };
      state.lastResult = result;
      if (app) {
        app.ui ||= {};
        app.ui.benchmarkResult = result;
        app.ui.benchmarkMessage = `BENCH ${score} FPS -> ${String(recommendedMode).toUpperCase()}`;
      }
      return result;
    } catch (err) {
      if (app) app.ui.benchmarkMessage = "BENCHMARK FEHLER";
      throw err;
    } finally {
      state.running = false;
      state.phase = "idle";
      if (app && oldBudget) app.vfxBudget = Object.assign(app.vfxBudget || {}, oldBudget);
      if (app && !state.lastResult && oldMessage) app.ui.benchmarkMessage = oldMessage;
    }
  }

  global.BCBSDCGraphicsBenchmark = { state, run, recommend };
})(window);
