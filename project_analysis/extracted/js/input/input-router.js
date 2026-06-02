/**
 * input/input-router.js
 * -----------------------------------------------------------------------------
 * Öffentliche InputSystem-Fassade. Die eigentlichen Routing-Bausteine werden in
 * input-*-router.js registriert; diese Datei bindet nur noch Canvas-, Keyboard-,
 * Wheel-, Pointer- und Gamepad-Listener und exportiert die Legacy-kompatible API.
 */
(function (global) {
  "use strict";
  const core = global.BCBSDCInputCore;
  if (!core) throw new Error("BCBSDCInputCore must be loaded before input-router.js");

  core.define("bind", function bind(nextApp, nextRenderer) {
      core.app = nextApp;
      core.renderer = nextRenderer;

      if (!core.app) {
        window.BCBSDCConsole.error("[InputSystem] app fehlt.");
        return;
      }

      if (!core.renderer || !core.renderer.canvas) {
        window.BCBSDCConsole.error("[InputSystem] renderer.canvas fehlt.");
        return;
      }

      const canvas = core.renderer.canvas;

      core.debugLog("[InputSystem] bind OK", canvas);

      /**
       * Canvas für Touch/Pointer vorbereiten.
       */
      canvas.style.touchAction = "none";
      canvas.style.pointerEvents = "auto";
      canvas.tabIndex = 0;

      core.updateCanvasCursorVisibility();

      canvas.addEventListener("pointermove", core.onPointerMove, { passive: false });
      canvas.addEventListener("wheel", (event) => {
        const attractWasActive = window.BCBSDCAttractMode?.isActive?.() === true;
        if (attractWasActive || window.BCBSDCAttractMode?.handleInput?.(event, "canvas:wheel")) {
          event.preventDefault?.();
          event.stopPropagation?.();
          return;
        }
        core.onWheel(event);
      }, { passive: false });

      const markTrustedGesture = (event, reason) => {
        try {
          core.emitUserGesture?.(event, reason, {
            eventType: event?.type || "",
            pointerType: event?.pointerType || (event?.touches ? "touch" : "")
          }).catch?.(() => {});
        } catch (_) {}
      };

      // iOS/Safari can miss PointerEvent audio unlock timing when another
      // gesture-gated action is started in the same tap. Capture touchstart too,
      // but still route everything through the semantic system.userGesture bus.
      canvas.addEventListener("touchstart", (event) => {
        markTrustedGesture(event, "canvas:touchstart");
      }, { passive: true, capture: true });
      canvas.addEventListener("mousedown", (event) => {
        markTrustedGesture(event, "canvas:mousedown");
      }, { passive: true, capture: true });
      canvas.addEventListener("click", (event) => {
        markTrustedGesture(event, "canvas:click");
      }, { passive: true, capture: true });

      canvas.addEventListener("pointerdown", (event) => {
        core.debugLog("[INPUT] pointerdown", event.clientX, event.clientY);
        const attractWasActive = window.BCBSDCAttractMode?.isActive?.() === true;
        core.emitUserGesture?.(event, "canvas:pointerdown").catch?.(() => {});
        if (attractWasActive || window.BCBSDCAttractMode?.handleInput?.(event, "canvas:pointerdown")) {
          event.preventDefault?.();
          event.stopPropagation?.();
          return;
        }

        canvas.focus();

        try {
          canvas.setPointerCapture(event.pointerId);
        } catch (_) {}

        core.onPointerDown(event);
        core.updateCanvasCursorVisibility();
      }, { passive: false });

      canvas.addEventListener("pointerup", (event) => {
        core.debugLog("[INPUT] pointerup", event.clientX, event.clientY);
        core.onPointerUp(event);
        core.updateCanvasCursorVisibility();
      }, { passive: false });

      canvas.addEventListener("pointerleave", () => {
        /**
         * Audio-Patch:
         * Beim Verlassen des Canvas Hover-Zustand und Hover-SFX-Merker löschen.
         * Dadurch spielt derselbe Button wieder click1.mp3,
         * wenn der Pointer später erneut auf ihn fährt.
         */
        core.commitHoverId("");

        core.app.pointer.downId = "";
        core.app.touch.active = false;
      });

      window.addEventListener("keydown", (event) => {
        core.debugLog("[INPUT] keydown", event.code);
        const attractWasActive = window.BCBSDCAttractMode?.isActive?.() === true;
        core.emitUserGesture?.(event, "keyboard:keydown").catch?.(() => {});
        if (attractWasActive || window.BCBSDCAttractMode?.handleInput?.(event, "keyboard:keydown")) {
          event.preventDefault?.();
          event.stopPropagation?.();
          return;
        }
        core.onKeyChange(event, true);
      });

      // Last-resort mobile capture for taps that land on transient overlays.
      // Audio still unlocks only through system.userGesture; no subsystem is
      // called directly from raw DOM events here.
      window.addEventListener("touchstart", (event) => {
        markTrustedGesture(event, "window:touchstart");
      }, { passive: true, capture: true });

      window.addEventListener("resize", () => core.invalidateCanvasRectCache?.(), { passive: true });

      window.addEventListener("keyup", (event) => {
        core.debugLog("[INPUT] keyup", event.code);
        core.onKeyChange(event, false);
      });

      window.addEventListener("gamepadconnected", core.refreshConnectedGamepads);
      window.addEventListener("gamepaddisconnected", core.refreshConnectedGamepads);
      core.refreshConnectedGamepads();
    
  });

  global.InputSystem = {
    bind(nextApp, nextRenderer) {
      return core.bind(nextApp, nextRenderer);
    },
    updateHover(x, y) {
      return core.updateHover(x, y);
    },
    syncCursorVisibility() {
      return core.updateCanvasCursorVisibility();
    },
    _core: core
  };

})(window);
