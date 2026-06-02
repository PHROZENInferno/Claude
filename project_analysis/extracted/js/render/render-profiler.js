/**
 * render/render-profiler.js
 * -----------------------------------------------------------------------------
 * Lightweight Canvas-2D-Profiling fuer Overdraw, Shadow/Glow, Textmessungen und
 * Gradient-Erzeugung. Aktiviert sich nur im Debugmodus oder via
 * CONFIG.RENDERER.profileCanvas = true.
 */
(function attachRenderProfiler(global) {
  "use strict";

  const PROFILE_VERSION = "render-profile-v1.3.5";
  const WRAPPED = Symbol("bcbsdcProfilerWrapped");

  function enabled(app) {
    return !!(global.BCBSDC_DEBUG || app?.debugMode || app?.state?.debugMode || global.CONFIG?.RENDERER?.profileCanvas);
  }

  function emptyStats() {
    return { frame: 0, drawCalls: 0, drawImage: 0, fills: 0, strokes: 0, overdrawArea: 0, shadowOps: 0, measureText: 0, text: 0, gradients: 0, lastFrameMs: 0 };
  }

  const profiler = {
    version: PROFILE_VERSION,
    stats: emptyStats(),
    beginFrame(app, ctx) {
      if (!enabled(app) || !ctx) return false;
      this.install(ctx);
      this.stats = emptyStats();
      this.stats.frame = (app?._renderProfileFrame || 0) + 1;
      if (app) app._renderProfileFrame = this.stats.frame;
      this._start = performance.now();
      ctx.__bcbsdcProfilerStats = this.stats;
      return true;
    },
    endFrame(app, ctx) {
      if (!ctx?.__bcbsdcProfilerStats) return;
      ctx.__bcbsdcProfilerStats.lastFrameMs = performance.now() - (this._start || performance.now());
      if (app) app.renderProfile = { ...ctx.__bcbsdcProfilerStats };
      ctx.__bcbsdcProfilerStats = null;
    },
    install(ctx) {
      if (!ctx || ctx[WRAPPED]) return;
      const proto = Object.getPrototypeOf(ctx);
      const wrap = (name, fn) => {
        const original = proto[name];
        if (typeof original !== "function" || original.__bcbsdcWrapped) return;
        const patched = function (...args) {
          const s = this.__bcbsdcProfilerStats;
          if (s) fn(s, args, this);
          return original.apply(this, args);
        };
        patched.__bcbsdcWrapped = true;
        proto[name] = patched;
      };
      wrap("drawImage", (s, args) => { s.drawCalls++; s.drawImage++; const w = Number(args[args.length - 2] || 0); const h = Number(args[args.length - 1] || 0); if (w > 0 && h > 0) s.overdrawArea += w * h; });
      wrap("fill", (s) => { s.drawCalls++; s.fills++; });
      wrap("stroke", (s) => { s.drawCalls++; s.strokes++; });
      wrap("fillRect", (s, args, ctx) => { s.drawCalls++; s.fills++; s.overdrawArea += Math.max(0, Number(args[2] || 0) * Number(args[3] || 0)); if (Number(ctx.shadowBlur || 0) > 0) s.shadowOps++; });
      wrap("strokeRect", (s, args, ctx) => { s.drawCalls++; s.strokes++; if (Number(ctx.shadowBlur || 0) > 0) s.shadowOps++; });
      wrap("fillText", (s, args, ctx) => { s.drawCalls++; s.text++; if (Number(ctx.shadowBlur || 0) > 0) s.shadowOps++; });
      wrap("strokeText", (s, args, ctx) => { s.drawCalls++; s.text++; if (Number(ctx.shadowBlur || 0) > 0) s.shadowOps++; });
      wrap("measureText", (s) => { s.measureText++; });
      wrap("createLinearGradient", (s) => { s.gradients++; });
      wrap("createRadialGradient", (s) => { s.gradients++; });
      try { ctx[WRAPPED] = true; } catch (_) {}
    }
  };

  global.BCBSDCRenderProfiler = profiler;
})(window);
