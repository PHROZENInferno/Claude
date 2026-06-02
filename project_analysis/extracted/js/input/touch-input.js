// input/touch-input.js - mobile/touch coordinate mapping
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before touch-input.js");

  core.define("mapGameplayPointerX", function mapGameplayPointerX(x) {
      if (!core.app?.device?.isMobile) return x;

      const playRect = core.app.playRect || core.app.core.renderer?.lastPlayRect || core.renderer?.lastPlayRect || core.renderer?.lastOverlayRect;
      if (!playRect || !Number.isFinite(Number(playRect.w)) || Number(playRect.w) <= 0) return x;

      const cfg = window.CONFIG?.MOBILE?.controls || {};
      const useFullViewport = cfg.touchUsesFullViewport !== false;
      const edgeExtension = Math.max(
        0,
        Number(cfg.touchEdgeExtensionPx || 0),
        Number(playRect.w || 0) * Number(cfg.touchEdgeExtensionRatio || 0)
      );

      const layoutW = Math.max(1, Number(core.renderer?.layoutWidth || core.renderer?.canvas?.clientWidth || window.innerWidth || playRect.w));
      const inputLeft = useFullViewport ? 0 - edgeExtension : Number(playRect.x || 0) - edgeExtension;
      const inputRight = useFullViewport ? layoutW + edgeExtension : Number(playRect.x || 0) + Number(playRect.w || 0) + edgeExtension;
      const span = Math.max(1, inputRight - inputLeft);
      const t = Math.max(0, Math.min(1, (Number(x) - inputLeft) / span));

      const halfW = Math.max(1, Number(core.app.net?.w || 112) * 0.5);
      const gameplayControl = window.CONFIG?.GAMEPLAY?.podControl || {};
      const mobilePortrait = !!core.app?.device?.isPortrait || Number(playRect.h || 0) > Number(playRect.w || 0);
      const readFinite = (value, fallback) => {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
      };
      const baseFactor = readFinite(gameplayControl.podEdgeHalfFactor, 0);
      const factor = mobilePortrait ? readFinite(cfg.podEdgeHalfFactor, baseFactor) : baseFactor;
      const overflowPx = Math.max(readFinite(gameplayControl.podEdgeOverflowPx, 0), readFinite(cfg.podEdgeOverflowPx, 0));
      const overflowRatio = Math.max(readFinite(gameplayControl.podEdgeOverflowRatio, 0), readFinite(cfg.podEdgeOverflowRatio, 0));
      const overflow = Math.max(0, overflowPx, Number(playRect.w || 0) * Math.max(0, overflowRatio));
      const maxOut = Math.max(0, Math.min(Number(playRect.w || 0) * 0.35, overflow || 0));
      const effectiveHalf = Math.max(-maxOut, halfW * Math.max(0, Math.min(1, factor)) - overflow);
      const visibleFactorBase = readFinite(gameplayControl.podEdgeVisibleHalfFactor, 0.35);
      const visibleFactorMobile = mobilePortrait ? readFinite(cfg.podEdgeVisibleHalfFactor, visibleFactorBase) : visibleFactorBase;
      const visibleInset = halfW * Math.max(0, Math.min(1, visibleFactorMobile));
      const safeLeft = Math.max(0, Number(core.app?.device?.safeAreaLeft || core.app?.device?.safeArea?.left || 0));
      const safeRight = Math.max(0, Number(core.app?.device?.safeAreaRight || core.app?.device?.safeArea?.right || 0));
      const minX = Math.max(safeLeft + visibleInset, Number(playRect.x || 0) + effectiveHalf);
      const maxX = Math.min(layoutW - safeRight - visibleInset, Number(playRect.x || 0) + Number(playRect.w || 0) - effectiveHalf);

      if (maxX <= minX) return Math.max(safeLeft + visibleInset, Math.min(layoutW - safeRight - visibleInset, Number(playRect.x || 0) + Number(playRect.w || 0) * 0.5));
      return minX + (maxX - minX) * t;
    
  });

})(window);
