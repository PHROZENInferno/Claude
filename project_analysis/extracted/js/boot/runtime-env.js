(function initRuntimeEnv(global) {
  var existing = global.BCBSDC_RUNTIME_ENV || {};
  var backend = existing.BACKEND_URL || global.BCBSDC_BACKEND_URL || "server";
  global.BCBSDC_RUNTIME_ENV = {
    BACKEND_URL: String(backend).replace(/\/+$/, "") || "server"
  };
  global.BCBSDC_BACKEND_URL = global.BCBSDC_RUNTIME_ENV.BACKEND_URL;

  var nativeConsole = global.console || {};
  function canLog() {
    return global.BCBSDC_DEBUG === true;
  }
  function bindConsoleMethod(name) {
    var fn = typeof nativeConsole[name] === "function" ? nativeConsole[name].bind(nativeConsole) : function () {};
    return function () {
      if (!canLog()) return;
      fn.apply(null, arguments);
    };
  }

  global.BCBSDCConsole = {
    log: bindConsoleMethod("log"),
    info: bindConsoleMethod("info"),
    warn: bindConsoleMethod("warn"),
    error: bindConsoleMethod("error"),
    debug: bindConsoleMethod("debug")
  };
})(window);
