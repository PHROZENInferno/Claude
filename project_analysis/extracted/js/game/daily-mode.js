/**
 * daily-mode.js
 * -----------------------------------------------------------------------------
 * Öffentliche Fassade für das Daily-System.
 *
 * Die frühere Daily-Monolithdatei wurde in fachliche Module zerlegt:
 * - daily-core.js: State, Storage, Rewards, Quests, Shared-FX
 * - daily-spin.js: Wheel/Spin
 * - daily-pesttrapper.js: Pest-Trapper-Minispiel
 * - daily-sorter.js: Bud-Sorter-Minispiel
 * - daily-terpmatch.js: Terp-Match-Minispiel
 * - daily-render.js: gemeinsames Rendering und Buttons
 * - daily-router.js: Update-, Hit- und Click-Routing
 *
 * window.BudDaily bleibt stabil, damit Renderer, Input-Router und Saves keine
 * API-Migration benötigen.
 */
(function attachBudDailyFacade(window) {
  "use strict";

  const core = window.BCBSDCDailyCore || {};

  function requireDailyFunction(name) {
    const fn = core[name];
    if (typeof fn !== "function") {
      throw new Error(`[BudDaily] Missing Daily module function: ${name}`);
    }
    return fn;
  }

  window.BudDaily = Object.freeze({
    open: (...args) => requireDailyFunction("open")(...args),
    render: (...args) => requireDailyFunction("render")(...args),
    update: (...args) => requireDailyFunction("update")(...args),
    hit: (...args) => requireDailyFunction("hit")(...args),
    handleClick: (...args) => requireDailyFunction("handleClick")(...args),
    recordProgress: (...args) => requireDailyFunction("recordProgress")(...args),
    get state() { return core.state; },
    get core() { return core; }
  });
})(window);
