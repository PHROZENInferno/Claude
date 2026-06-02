// render/gpu-shader-layer.js
// Lightweight GPU/WebGL shader overlay for Shadertoy-style VFX. Pixi/Canvas remain fallback renderers.
(function attachGpuShaderLayer(global) {
  "use strict";

  const CANVAS_ID = "gpuShaderCanvas";
  const state = {
    ready: false,
    failed: false,
    reason: "not-started",
    canvas: null,
    gl: null,
    program: null,
    buffer: null,
    attrs: Object.create(null),
    uniforms: Object.create(null),
    width: 0,
    height: 0,
    lastRenderAt: 0,
    shaderCount: 0
  };

  const VERT = `
    attribute vec2 aPos;
    uniform vec2 uResolution;
    uniform vec2 uCenter;
    uniform vec2 uSize;
    uniform float uRot;
    varying vec2 vUv;
    void main() {
      vec2 p = aPos * 0.5 * uSize;
      float c = cos(uRot);
      float s = sin(uRot);
      vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
      vec2 px = uCenter + rp;
      vec2 clip = (px / uResolution) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aPos;
    }
  `;

  const FRAG = `
    precision mediump float;
    varying vec2 vUv;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uLife;
    uniform float uType;
    uniform float uSeed;
    uniform float uPower;
    uniform vec4 uColor;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }

    float ring(float d, float r, float w) {
      return smoothstep(w, 0.0, abs(d - r));
    }

    vec4 shieldBubble(vec2 uv) {
      // 1.3.84: stronger shield bubble aura, still glow/film based rather than
      // a hard outline contour.
      vec2 p = uv * vec2(0.96, 1.06);
      float d = length(p);
      float a = atan(p.y, p.x);
      float wob = sin(a * 6.0 + uTime * 1.55 + uSeed) * 0.021 + noise(uv * 3.8 + uTime * 0.20) * 0.017;
      float dw = d + wob;
      float shell = smoothstep(1.05, 0.14, dw);
      float outerFade = smoothstep(1.16, 0.84, dw) * smoothstep(0.50, 0.96, dw);
      float edgeAura = pow(max(0.0, outerFade), 0.92);
      float rimHalo = ring(dw, 0.96, 0.085) * 0.48;
      float softFilm = shell * smoothstep(0.94, 0.14, dw) * 0.082;
      float highlight = smoothstep(0.32, 0.0, length(uv - vec2(-0.30, -0.34))) * 0.22;
      float caustic = pow(sin(a * 9.0 - uTime * 2.2 + noise(uv * 5.0) * 2.0) * 0.5 + 0.5, 4.0) * shell * 0.10;
      vec3 edgeCol = mix(uColor.rgb, vec3(0.74, 1.0, 1.0), 0.78);
      vec3 col = mix(uColor.rgb * 0.56, edgeCol, edgeAura + rimHalo + highlight * 0.6);
      col = mix(col, vec3(1.0), highlight * 0.35 + caustic * 0.18);
      float alpha = (edgeAura * 1.38 + rimHalo + softFilm + highlight * 0.18 + caustic) * uLife * uPower;
      return vec4(col, alpha * uColor.a);
    }

    vec4 heatField(vec2 uv) {
      float n = noise(vec2(uv.x * 5.0 + uTime * 1.4, uv.y * 12.0 - uTime * 2.0));
      float bands = sin((uv.y + n * 0.22) * 18.0 + uTime * 4.0) * 0.5 + 0.5;
      float envelope = smoothstep(1.1, 0.08, length(uv * vec2(0.85, 1.55)));
      float alpha = envelope * bands * 0.22 * uLife * uPower;
      vec3 col = mix(vec3(1.0, 0.38, 0.05), vec3(1.0, 0.88, 0.45), n);
      return vec4(col, alpha * uColor.a);
    }

    vec4 shockwave(vec2 uv) {
      float d = length(uv);
      float r = mix(0.20, 0.95, 1.0 - uLife);
      float core = ring(d, r, 0.035 + (1.0 - uLife) * 0.02);
      float chroma = ring(d, r + 0.025, 0.016);
      float haze = ring(d, r - 0.045, 0.06) * 0.22;
      vec3 col = uColor.rgb * core + vec3(0.2, 0.95, 1.0) * chroma * 0.5 + vec3(1.0, 0.35, 0.9) * chroma * 0.35;
      return vec4(col + uColor.rgb * haze, (core * 0.85 + chroma * 0.45 + haze) * uLife * uColor.a);
    }

    vec4 portalWarp(vec2 uv) {
      float d = length(uv);
      float a = atan(uv.y, uv.x);
      float swirl = sin(a * 5.0 - d * 10.0 + uTime * 3.4 + uSeed) * 0.5 + 0.5;
      float vortex = smoothstep(0.95, 0.08, d) * swirl;
      float rim = ring(d, 0.62 + sin(uTime + uSeed) * 0.035, 0.055);
      float hole = smoothstep(0.20, 0.35, d);
      vec3 col = mix(vec3(0.04, 0.0, 0.10), uColor.rgb, vortex + rim);
      float alpha = (vortex * 0.24 + rim * 0.74) * hole * uLife * uPower;
      return vec4(col, alpha * uColor.a);
    }

    float boltLine(vec2 uv, float off, float phase) {
      float y = sin(uv.x * 14.0 + phase) * 0.055 + sin(uv.x * 31.0 + phase * 1.7) * 0.025 + off;
      return smoothstep(0.045, 0.0, abs(uv.y - y)) * smoothstep(1.05, -0.75, abs(uv.x));
    }

    vec4 electricChains(vec2 uv) {
      float b = 0.0;
      b += boltLine(uv, 0.0, uTime * 9.0 + uSeed);
      b += boltLine(uv, 0.18, uTime * 7.4 + uSeed * 1.7) * 0.55;
      b += boltLine(uv, -0.16, uTime * 8.7 + uSeed * 2.1) * 0.48;
      float spark = pow(max(0.0, 1.0 - length(uv * vec2(1.4, 2.3))), 7.0);
      vec3 col = mix(uColor.rgb, vec3(1.0), 0.44);
      return vec4(col, (b * 0.78 + spark * 0.42) * uLife * uColor.a);
    }

    vec4 glitchBars(vec2 uv) {
      vec2 p = uv * 0.5 + 0.5;
      float row = floor(p.y * 46.0 + uSeed);
      float gate = step(0.70, hash(vec2(row, floor(uTime * 20.0))));
      float bar = gate * smoothstep(0.028, 0.0, abs(fract(p.y * 46.0 + uTime * 2.0) - 0.5));
      float side = step(0.04, p.x) * step(p.x, 0.92 + hash(vec2(row, uSeed)) * 0.12);
      vec3 col = mix(vec3(1.0,0.10,0.9), vec3(0.0,0.95,1.0), hash(vec2(row, uSeed + 3.0)));
      return vec4(col, bar * side * 0.34 * uLife * uColor.a);
    }

    vec4 bgPulse(vec2 uv) {
      float d = length(uv * vec2(uResolution.x / max(1.0, uResolution.y), 1.0));
      float glow = smoothstep(1.15, 0.0, d) * 0.11;
      float ringv = ring(d, 0.48 + (1.0 - uLife) * 0.48, 0.05) * 0.24;
      return vec4(uColor.rgb, (glow + ringv) * uLife * uColor.a);
    }

    vec4 windField(vec2 uv) {
      float n = noise(uv * vec2(3.5, 11.0) + vec2(uTime * 1.25, uSeed));
      float bands = sin((uv.x * 5.0 + uv.y * 13.0 + n * 2.6 - uTime * 7.8)) * 0.5 + 0.5;
      float fast = sin((uv.x * 11.0 + uv.y * 3.0 - uTime * 13.0 + uSeed)) * 0.5 + 0.5;
      float core = pow(bands, 4.0) * 0.58 + pow(fast, 8.0) * 0.42;
      float mask = smoothstep(1.25, -0.55, uv.x) * smoothstep(1.18, -0.95, abs(uv.y));
      float edgeCurl = ring(abs(uv.y), 0.62 + n * 0.18, 0.08) * 0.28;
      float alpha = (core * 0.34 + edgeCurl) * mask * uLife * uPower;
      vec3 col = mix(uColor.rgb, vec3(1.0), 0.38 + fast * 0.18);
      return vec4(col, alpha * uColor.a);
    }

    vec4 videoBubble(vec2 uv) {
      float d = length(uv);
      float rim = ring(d, 0.78 + sin(uTime * 2.0 + uSeed) * 0.018, 0.045);
      float feather = smoothstep(0.96, 0.62, d) * 0.16;
      float gloss = smoothstep(0.20, 0.0, length(uv - vec2(-0.33, -0.32))) * 0.60;
      float liquid = ring(length(uv + vec2(0.18, 0.08)), 0.36, 0.018) * 0.30;
      vec3 col = mix(uColor.rgb, vec3(1.0, 0.98, 0.82), gloss + liquid);
      return vec4(col, (rim * 0.75 + feather + gloss * 0.22 + liquid) * uLife * uColor.a);
    }

    vec4 auraRing(vec2 uv) {
      float d = length(uv);
      float a = atan(uv.y, uv.x);
      float pulse = sin(a * 10.0 + uTime * 4.0 + uSeed) * 0.5 + 0.5;
      float rim = ring(d, 0.68, 0.07) * (0.55 + pulse * 0.45);
      float core = smoothstep(0.7, 0.0, d) * 0.13;
      return vec4(uColor.rgb, (rim + core) * uLife * uColor.a);
    }

    vec4 vacMagSuction(vec2 uv) {
      // VAC-MAG v1.5.5: flow-field water-whirlpool shader.
      // The angular phase is advected by invR = 1 / r, so apparent velocity
      // increases toward the suction center instead of using the old bubble aura.
      vec2 p = uv * vec2(0.98, 1.02);
      float r = length(p);
      float safeR = max(r, 0.045);
      float invR = min(9.0, 1.0 / safeR);
      float a = atan(p.y, p.x);
      float t = uTime * (0.56 + uPower * 0.08) + uSeed * 0.003;

      float disk = smoothstep(1.12, 0.14, r);
      float edge = smoothstep(1.15, 0.78, r) * smoothstep(0.44, 0.98, r);
      float rim = ring(r, 0.92 + sin(t * 1.7) * 0.018, 0.082) * (0.72 + edge * 0.35);

      float curl = a * 8.0 + log(safeR) * 5.6 - t * (2.05 + invR * 0.88) + noise(p * 4.2 + t * 0.17) * 1.35;
      float arm = pow(sin(curl) * 0.5 + 0.5, 3.0);
      float fineCurl = a * 17.0 + log(safeR) * 9.4 - t * (3.25 + invR * 1.22);
      float fine = pow(sin(fineCurl) * 0.5 + 0.5, 7.0);
      float spiralMask = disk * smoothstep(1.08, 0.12, r);
      float waterBands = (arm * 0.74 + fine * 0.30) * spiralMask;
      float foam = pow(max(0.0, waterBands), 1.15) * (0.62 + invR * 0.045);
      float throat = smoothstep(0.34, 0.035, r);
      float hollow = smoothstep(0.018, 0.15, r);
      float spray = noise(vec2(a * 4.0, r * 9.0) + t) * edge * 0.18;

      vec3 deep = vec3(0.00, 0.025, 0.095);
      vec3 water = vec3(0.02, 0.38, 0.86);
      vec3 cyan = vec3(0.16, 0.90, 1.0);
      vec3 whiteFoam = vec3(0.88, 1.0, 1.0);
      vec3 col = mix(deep, water, edge * 0.56 + waterBands * 0.62);
      col = mix(col, cyan, rim * 0.42 + foam * 0.24 + spray);
      col = mix(col, whiteFoam, foam * 0.34 + fine * edge * 0.12);
      col = mix(col, deep * 0.55, throat * 0.54);

      float alpha = (rim * 0.98 + edge * 0.48 + foam * 0.56 + spray + throat * 0.22) * disk * hollow;
      return vec4(col, alpha * uLife * uPower * uColor.a);
    }

    vec4 flameColumn(vec2 uv) {
      // One continuous stylized flamethrower column. Local y runs along the beam.
      vec2 p = uv;
      float along = p.y * 0.5 + 0.5;
      float taper = mix(0.40, 0.95, smoothstep(0.0, 0.65, along)) * (1.0 - smoothstep(0.80, 1.06, along) * 0.35);
      float wob = sin(along * 18.0 + uTime * 8.0 + uSeed) * 0.075 + noise(vec2(along * 5.0, uTime * 2.0 + uSeed)) * 0.10;
      float x = abs(p.x + wob * (0.22 + along * 0.18));
      float body = smoothstep(taper, 0.02, x) * smoothstep(1.04, -0.02, along) * smoothstep(-0.10, 0.06, along);
      float core = smoothstep(taper * 0.34, 0.0, x) * smoothstep(0.94, 0.08, along);
      float tongues = pow(max(0.0, sin(along * 34.0 - uTime * 12.0 + noise(p * 5.0) * 4.0) * 0.5 + 0.5), 2.0);
      float smoke = smoothstep(0.50, 0.05, x) * smoothstep(0.58, 1.05, along) * (0.28 + noise(p * 4.0 + uTime * 0.8) * 0.32);
      vec3 hot = vec3(1.0, 0.95, 0.46);
      vec3 mid = vec3(1.0, 0.32, 0.04);
      vec3 dark = vec3(0.55, 0.08, 0.00);
      vec3 col = mix(dark, mid, body);
      col = mix(col, hot, core * 0.95 + tongues * body * 0.26);
      float alpha = (body * (0.46 + tongues * 0.20) + core * 0.42 + smoke * 0.13) * uLife * uPower;
      return vec4(col, alpha * uColor.a);
    }

    void main() {
      vec2 uv = vUv;
      vec4 col;
      if (uType < 1.5) col = shieldBubble(uv);
      else if (uType < 2.5) col = heatField(uv);
      else if (uType < 3.5) col = shockwave(uv);
      else if (uType < 4.5) col = portalWarp(uv);
      else if (uType < 5.5) col = electricChains(uv);
      else if (uType < 6.5) col = glitchBars(uv);
      else if (uType < 7.5) col = bgPulse(uv);
      else if (uType < 8.5) col = windField(uv);
      else if (uType < 9.5) col = videoBubble(uv);
      else if (uType < 10.5) col = auraRing(uv);
      else if (uType < 11.5) col = flameColumn(uv);
      else col = vacMagSuction(uv);
      gl_FragColor = col;
    }
  `;

  function cfg(app) {
    const root = global.CONFIG || {};
    const renderer = root.RENDERER || root.renderer || {};
    const shader = renderer.gpuShaders || root.GPU_SHADERS || {};
    const profile = app?.renderProfile || {};
    return Object.assign({
      enabled: true,
      maxDesktop: 34,
      maxMobile: 10,
      zIndex: 3,
      additive: true
    }, shader, {
      profile
    });
  }

  function parseColor(input, fallback = [0.6, 0.92, 1.0, 1.0]) {
    const s = String(input || "").trim();
    const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hex) {
      let h = hex[1];
      if (h.length === 3) h = h.split("").map((c) => c + c).join("");
      return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, 1];
    }
    const rgba = s.match(/rgba?\(([^)]+)\)/i);
    if (rgba) {
      const p = rgba[1].split(",").map((v) => Number(String(v).trim()));
      return [(p[0] || 0) / 255, (p[1] || 0) / 255, (p[2] || 0) / 255, p.length > 3 && Number.isFinite(p[3]) ? Math.max(0, Math.min(1, p[3])) : 1];
    }
    return fallback;
  }

  function typeForFx(fx) {
    const shape = String(fx?.shape || "");
    const preset = String(fx?.preset || fx?.type || "");
    if (/shieldAura|shaderShieldBubble/.test(shape) || /shield\.bubble|shader\.shield/.test(preset)) return 1;
    if (/heat|flame|fireTrail|fireImpact|shaderHeat/.test(shape) || /heat|flamethrower|fire/.test(preset)) return 2;
    if (/shockwave|blastImpact|shaderShockwave/.test(shape) || /shockwave|blast/.test(preset)) return 3;
    if (/vacMagSuction|shaderVacMag/.test(shape) || /vacMag|vac\.mag|shader\.vacMag/.test(preset)) return 12;
    if (/portal|magicField|magicImpact|vortexTrail|shaderPortal/.test(shape) || /portal|warp|reality|singularity|implosion|vortex|magic/.test(preset)) return 4;
    if (/arc|electric|energyTrail|energyImpact|shaderElectric/.test(shape) || /electric|tesla|plasma|energy/.test(preset)) return 5;
    if (/screenGlitch|shaderGlitch/.test(shape) || /glitch/.test(preset)) return 6;
    if (/backgroundPulse|shaderBg/.test(shape) || /bgPulse/.test(preset)) return 7;
    if (/wind|weatherAtmosphere|shaderWind/.test(shape) || /wind|weather/.test(preset)) return 8;
    if (/videoBubble|shaderVideo/.test(shape) || /videoBubble/.test(preset)) return 9;
    if (/flamethrowerColumn|shaderFlamethrowerColumn/.test(shape) || /flamethrowerColumn|shader\.flamethrower/.test(preset)) return 11;
    if (/comboAura|aura|shaderAura/.test(shape) || /aura/.test(preset)) return 10;
    return 0;
  }

  function compile(gl, type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader) || "shader compile failed";
      gl.deleteShader(shader);
      throw new Error(info);
    }
    return shader;
  }

  function createProgram(gl) {
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program) || "program link failed";
      gl.deleteProgram(program);
      throw new Error(info);
    }
    return program;
  }

  function ensureCanvas(mainCanvas, options) {
    let canvas = global.document?.getElementById?.(CANVAS_ID);
    if (!canvas) {
      canvas = global.document?.createElement?.("canvas");
      if (!canvas) return null;
      canvas.id = CANVAS_ID;
      canvas.setAttribute?.("aria-hidden", "true");
      const parent = mainCanvas?.parentNode || global.document?.body;
      if (parent && mainCanvas?.nextSibling) parent.insertBefore(canvas, mainCanvas.nextSibling);
      else parent?.appendChild?.(canvas);
    }
    const style = canvas.style || (canvas.style = {});
    style.position = "fixed";
    style.inset = "0";
    style.width = "100%";
    style.height = "100%";
    style.pointerEvents = "none";
    style.touchAction = "none";
    style.zIndex = String(options?.zIndex ?? 3);
    style.mixBlendMode = options?.additive === false ? "normal" : "screen";
    return canvas;
  }

  function syncSize(renderer) {
    const main = renderer?.canvas;
    const canvas = state.canvas;
    if (!main || !canvas || !state.gl) return false;
    const w = Number(main.width || main.clientWidth || global.innerWidth || 960);
    const h = Number(main.height || main.clientHeight || global.innerHeight || 600);
    if (state.width !== w || state.height !== h || canvas.width !== w || canvas.height !== h) {
      state.width = w;
      state.height = h;
      canvas.width = w;
      canvas.height = h;
      state.gl.viewport(0, 0, w, h);
    }
    return true;
  }

  function init(app, renderer) {
    if (state.ready || state.failed) return state.ready;
    const options = cfg(app);
    if (!options.enabled || global.BCBSDC_DISABLE_GPU_SHADERS === true) {
      state.reason = "disabled";
      return false;
    }
    if (app?.vfxBudget?.gpuShaders === false || app?.renderProfile?.shaderFx === false) {
      state.reason = "profile-disabled";
      return false;
    }
    try {
      const canvas = ensureCanvas(renderer?.canvas, options);
      if (!canvas) throw new Error("gpu shader canvas unavailable");
      const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false, depth: false, stencil: false }) || canvas.getContext("experimental-webgl", { alpha: true });
      if (!gl) throw new Error("webgl unavailable");
      const program = createProgram(gl);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      state.canvas = canvas;
      state.gl = gl;
      state.program = program;
      state.buffer = buffer;
      state.attrs.aPos = gl.getAttribLocation(program, "aPos");
      ["uResolution", "uCenter", "uSize", "uRot", "uTime", "uLife", "uType", "uSeed", "uPower", "uColor"].forEach((name) => {
        state.uniforms[name] = gl.getUniformLocation(program, name);
      });
      gl.useProgram(program);
      gl.enableVertexAttribArray(state.attrs.aPos);
      gl.vertexAttribPointer(state.attrs.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      syncSize(renderer);
      state.ready = true;
      state.reason = "ready";
      global.BCBSDC_GPU_SHADERS_ACTIVE = true;
      return true;
    } catch (err) {
      state.failed = true;
      state.reason = err?.message || String(err);
      global.BCBSDC_GPU_SHADERS_ACTIVE = false;
      return false;
    }
  }

  function rectForFx(fx, type, renderer) {
    const W = Math.max(1, state.width || renderer?.canvas?.width || global.innerWidth || 960);
    const H = Math.max(1, state.height || renderer?.canvas?.height || global.innerHeight || 600);
    if (type === 6 || type === 7) return { x: W * 0.5, y: H * 0.5, w: W, h: H, rot: 0 };
    if (type === 8 && (String(fx.shape || "").indexOf("weather") >= 0 || String(fx.preset || "").indexOf("weather") >= 0)) {
      return { x: W * 0.5, y: H * 0.5, w: W * 1.2, h: H * 1.1, rot: -0.12 };
    }
    const r = Math.max(8, Number(fx.radius || 32));
    const stretch = Math.max(1, Number(fx.stretch || 1));
    let w = r * 2.2;
    let h = r * 2.2;
    if (type === 11) { w = r * 2.35; h = r * Math.max(3.5, stretch); }
    if (type === 12) { w = r * 2.75 * stretch; h = r * 2.25 * stretch; }
    if (type === 2) { w = r * 2.9 * stretch; h = r * 1.25; }
    if (type === 5) { w = r * 2.4 * stretch; h = r * 1.1; }
    if (type === 8) { w = r * 3.3 * stretch; h = r * 1.6; }
    return { x: Number(fx.x || W * 0.5), y: Number(fx.y || H * 0.5), w, h, rot: Number(fx.rot || 0) };
  }

  function drawFx(fx, type, renderer) {
    const gl = state.gl;
    const life = Math.max(0, Math.min(1, Number(fx.life || 0) / Math.max(0.001, Number(fx.maxLife || fx.life || 1))));
    const rect = rectForFx(fx, type, renderer);
    const color = parseColor(fx.color);
    color[3] *= Math.max(0, Math.min(1, Number(fx.alpha ?? 1)));
    gl.uniform2f(state.uniforms.uResolution, state.width, state.height);
    gl.uniform2f(state.uniforms.uCenter, rect.x, rect.y);
    gl.uniform2f(state.uniforms.uSize, rect.w, rect.h);
    gl.uniform1f(state.uniforms.uRot, rect.rot || 0);
    gl.uniform1f(state.uniforms.uTime, (global.performance?.now?.() || Date.now()) / 1000);
    gl.uniform1f(state.uniforms.uLife, life);
    gl.uniform1f(state.uniforms.uType, type);
    gl.uniform1f(state.uniforms.uSeed, Number(fx.seed || 0));
    gl.uniform1f(state.uniforms.uPower, Math.max(0.25, Math.min(3.5, Number(fx.power || 1))));
    gl.uniform4f(state.uniforms.uColor, color[0], color[1], color[2], color[3]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function render(app, renderer) {
    if (!app || !renderer) return false;
    const options = cfg(app);
    const budget = app?.vfxBudget || {};
    if (!options.enabled || budget.gpuShaders === false || global.BCBSDC_DISABLE_GPU_SHADERS === true) return false;
    if (!state.ready && !init(app, renderer)) return false;
    if (!syncSize(renderer)) return false;
    const list = app?.vfx?.transient;
    if (!Array.isArray(list)) return false;

    const gl = state.gl;
    gl.useProgram(state.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer);
    gl.enableVertexAttribArray(state.attrs.aPos);
    gl.vertexAttribPointer(state.attrs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, state.width, state.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const maxConfigured = Number(budget.maxGpuShaders || (app.device?.isMobile ? options.maxMobile : options.maxDesktop) || 16);
    const max = Math.max(0, Math.min(maxConfigured, list.length));
    let drawn = 0;
    for (let i = 0; i < list.length && drawn < max; i += 1) {
      const fx = list[i];
      const type = typeForFx(fx);
      if (!type) continue;
      drawFx(fx, type, renderer);
      drawn += 1;
    }
    state.shaderCount = drawn;
    state.lastRenderAt = global.performance?.now?.() || Date.now();
    return drawn > 0;
  }

  function destroy() {
    try { state.gl?.deleteProgram?.(state.program); } catch (_) {}
    try { state.gl?.deleteBuffer?.(state.buffer); } catch (_) {}
    try { state.canvas?.remove?.(); } catch (_) {}
    state.ready = false;
    state.failed = false;
    state.reason = "destroyed";
    state.canvas = null;
    state.gl = null;
    state.program = null;
    state.buffer = null;
    state.attrs = Object.create(null);
    state.uniforms = Object.create(null);
    global.BCBSDC_GPU_SHADERS_ACTIVE = false;
  }

  global.BCBSDCGpuShaderLayer = { state, init, render, destroy, typeForFx, parseColor };
})(window);
