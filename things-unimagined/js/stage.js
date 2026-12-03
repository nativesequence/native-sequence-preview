// Persistent GPU Stage: unified WebGL2 canvas (with WebGPU hardware telemetry probe in main.js).
// Draws two 3D particle formations at true relative sizes across 62 powers of ten, an optional
// 10× closer refractive inspection lens under the pointer, an aperture iris clip for Exhibit 001,
// and a post-processing pass upgraded with Prototype A's radial velocity chromatic split,
// iridescent lens rim halo, subtle interactive liquid cursor glow, scale dust, filmic tone map,
// and blue-noise-like perceptual dither. Recovers from context loss & adapts quality dynamically.
import { STRUCTURES, pairAt, OBSERVED_FLOOR } from './realms.js';
import { MOTION, TINT, ACCENT, GAIN } from './formations.js';

const VS = `#version 300 es
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB;
uniform float uSplit, uScaleA, uScaleB, uFadeA, uFadeB, uTime, uAspect, uSize, uGain, uPx;
uniform int uMotA, uMotB; uniform vec3 uTintA, uTintB, uAccA, uAccB; uniform vec2 uRot, uShift; uniform float uZoom;
out vec3 vCol; out float vA;
float h01(uint h){ h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16; return float(h) / 4294967295.0; }
vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c*p.x + s*p.z, p.y, -s*p.x + c*p.z); }
vec3 move(vec3 p, int m, float r, float t, inout float a){
  if (m == 1) a *= 0.55 + 0.45 * sin(t * (2.0 + 3.0 * r) + r * 40.0);
  else if (m == 2) p.x = fract(p.x * 0.5 + 0.5 + t * 0.05 * (0.7 + r)) * 2.0 - 1.0;
  else if (m == 3) { float rr = max(length(p.xz), 0.04); p = rotY(p, t * 0.02 * pow(rr, -1.5)); }
  else if (m == 4) { float ph = fract(t * 1.08); float beat = exp(-ph * 10.0) * 0.07 + step(0.2, ph) * exp(-(ph - 0.2) * 12.0) * 0.04; p *= 1.0 + beat; a *= 1.0 + beat * 4.0; }
  else if (m == 5) p = rotY(p, t * 0.03);
  return p;
}
void main(){
  uint id = uint(gl_VertexID);
  float r1 = h01(id * 2u + 1u), r2 = h01(id * 2u + 7u);
  bool inB = r1 < uSplit;
  vec4 s = inB ? aB : aA;
  float a = inB ? uFadeB : uFadeA;
  vec3 p = move(s.xyz, inB ? uMotB : uMotA, r2, uTime, a) * (inB ? uScaleB : uScaleA);
  p = rotY(p, uRot.x);
  float cp = cos(uRot.y), sp = sin(uRot.y); p = vec3(p.x, cp * p.y - sp * p.z, sp * p.y + cp * p.z);
  float dz = 3.2 - p.z;
  if (dz < 0.25 || a < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; return; }
  float f = 3.0 / dz;
  gl_Position = vec4(p.x * f / uAspect * 0.94 * uZoom + uShift.x, p.y * f * 0.94 * uZoom + uShift.y, 0.0, 1.0);
  bool acc = s.w >= 2.0;
  float b = acc ? 1.0 : s.w;
  gl_PointSize = clamp(uSize * uPx * (0.7 + 0.72 * b) * f * (acc ? 2.3 : 1.0), 1.0, 14.0 * uPx);
  vCol = acc ? (inB ? uAccB : uAccA) * 2.3 : (inB ? uTintB : uTintA);
  vA = a * (acc ? 1.0 : b) * uGain * min(1.0, f * 0.92);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vA; uniform vec4 uLens; out vec4 o;
void main(){
  if (uLens.w > 0.5) { float d = distance(gl_FragCoord.xy, uLens.xy); if ((uLens.w < 1.5 && d < uLens.z) || (uLens.w > 1.5 && d > uLens.z)) discard; }
  float d = length(gl_PointCoord - 0.5) * 2.0; float k = pow(max(0.0, 1.0 - d), 1.6);
  o = vec4(vCol * vA * k, 1.0);
}`;

const PVS = `#version 300 es
out vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const PFS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uRes, uShift;
uniform float uVel, uTime, uDust, uZoom, uExpo;
uniform vec3 uBg;
uniform vec4 uLens, uClip, uPtr;
out vec4 o;

float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dust(vec2 p){
  float acc = 0.0;
  for (int k = 0; k < 4; k++) {
    float ph = fract(-uZoom + float(k) * 0.25), sc = exp2(ph * 4.0);
    vec2 q = p * 26.0 / sc + float(k) * 13.7; vec2 c = floor(q), f = fract(q) - 0.5;
    float h = h2(c + float(k) * 3.1); vec2 off = vec2(h2(c + 1.7), h2(c + 9.2)) - 0.5;
    float rq = 1.3 * 26.0 / (sc * uRes.y) * 2.0;
    acc += smoothstep(rq, 0.0, length(f - off * 0.7)) * step(0.82, h) * sin(ph * 3.14159) * (0.5 + h);
  }
  return acc;
}

void main(){
  if (uClip.w > 0.5 && distance(gl_FragCoord.xy, uClip.xy) > uClip.z) { o = vec4(uBg, 1.0); return; }
  vec2 c = vec2(0.5) + uShift * 0.5, d = vUv - c;
  float s = clamp(uVel, -1.0, 1.0) * 0.092;
  float ca = abs(s) * 0.14;
  vec3 acc = vec3(0.0); float ws = 0.0;
  for (int i = 0; i < 9; i++) {
    float k = float(i) / 8.0; float w = 1.0 - k * 0.6;
    vec2 uvBase = c + d * (1.0 - s * k);
    vec3 samp;
    if (ca > 0.0008) {
      samp.r = texture(uScene, uvBase + d * ca).r;
      samp.g = texture(uScene, uvBase).g;
      samp.b = texture(uScene, uvBase - d * ca).b;
    } else {
      samp = texture(uScene, uvBase).rgb;
    }
    acc += samp * w; ws += w;
  }
  vec3 col = acc / ws;
  vec2 p = d * vec2(uRes.x / uRes.y, 1.0);
  col += vec3(0.92, 0.91, 0.87) * dust(p) * uDust * 0.36;

  // Subtle iridescent liquid cursor sheen (Prototype A inspired, restrained for gallery clarity)
  if (uPtr.z > 0.005) {
    vec2 pUv = vec2(uPtr.x, 1.0 - uPtr.y);
    vec2 pd = (vUv - pUv) * vec2(uRes.x / uRes.y, 1.0);
    float dist = length(pd);
    float halo = exp(-dist * 7.5) * uPtr.z * 0.11;
    vec3 irid = 0.5 + 0.5 * cos(uTime * 1.4 + dist * 16.0 + vec3(0.0, 1.9, 3.8));
    col += mix(vec3(0.78, 0.85, 0.35), irid, 0.45) * halo;
  }

  col = vec3(1.0) - exp(-col * uExpo);

  // Chromatic iridescent lens rim (10x magnifier)
  if (uLens.w > 0.0) {
    float dd = distance(gl_FragCoord.xy, uLens.xy);
    float rim = smoothstep(2.4, 0.0, abs(dd - uLens.z));
    float outer = smoothstep(14.0, 0.0, abs(dd - uLens.z)) * 0.28;
    float ang = atan(gl_FragCoord.y - uLens.y, gl_FragCoord.x - uLens.x);
    vec3 chroma = 0.5 + 0.5 * cos(ang * 2.0 + uTime * 1.2 + vec3(0.0, 2.1, 4.2));
    col += mix(vec3(0.78, 0.85, 0.35), chroma, 0.35) * (rim * 0.95 + outer) * uLens.w;
  }

  col *= mix(0.5, 1.0, smoothstep(1.22, 0.28, length(p)));
  col += (h2(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.028;
  o = vec4(uBg + col, 1.0);
}`;

const SIGNAL = [0.78, 0.85, 0.35];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createStage(canvas, { count = 49152, dprCap = 1.75, allowSoftware = false, workerURL } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: !allowSoftware });
  if (!gl) return null;
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  if (!allowSoftware && /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer)) {
    const x = gl.getExtension('WEBGL_lose_context');
    if (x) x.loseContext();
    return null;
  }
  const cache = new Map();
  const readyAt = new Map(), used = new Map(), KEEP = 14;
  let res = {}, lost = false, W = 1, H = 1, q = 1, drawCount = count;
  const pending = new Set();

  function compile(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }
  function build() {
    const half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    res = { pts: compile(VS, FS), post: compile(PVS, PFS), vbo: new Map(), vao: gl.createVertexArray(), empty: gl.createVertexArray(), half };
    res.tex = gl.createTexture();
    res.fbo = gl.createFramebuffer();
    sizeTargets();
  }
  function sizeTargets() {
    gl.bindTexture(gl.TEXTURE_2D, res.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, res.half ? gl.RGBA16F : gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, res.half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, res.tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && res.half) { res.half = false; sizeTargets(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  let worker = null;
  try {
    worker = new Worker(workerURL || new URL('./formations.js', import.meta.url), { type: 'module' });
    worker.onmessage = (ev) => { accept(ev.data.id, ev.data.a); };
    worker.onerror = () => { worker = null; for (const id of [...pending]) { pending.delete(id); request(id); } };
  } catch { worker = null; }
  function accept(id, a) { pending.delete(id); cache.set(id, a); readyAt.set(id, performance.now()); }
  function request(id) {
    if (cache.has(id) || pending.has(id)) return;
    pending.add(id);
    if (worker) worker.postMessage({ id, N: count });
    else if (window.requestIdleCallback) requestIdleCallback(() => import('./formations.js').then((m) => accept(id, m.makeFormation(id, count))), { timeout: 250 });
    else setTimeout(() => import('./formations.js').then((m) => accept(id, m.makeFormation(id, count))), 16);
  }
  function formation(id) {
    used.set(id, performance.now());
    if (!cache.has(id)) { request(id); return null; }
    if (!res.vbo.has(id)) {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, cache.get(id), gl.STATIC_DRAW);
      res.vbo.set(id, b);
    }
    return res.vbo.get(id);
  }
  function evict() {
    if (cache.size <= KEEP) return;
    const old = [...used.entries()].filter(([id]) => cache.has(id)).sort((a, b) => a[1] - b[1]).slice(0, cache.size - KEEP);
    for (const [id] of old) {
      cache.delete(id); readyAt.delete(id);
      const b = res.vbo.get(id);
      if (b && !lost) gl.deleteBuffer(b);
      res.vbo.delete(id);
    }
  }
  const appear = (id) => Math.min(1, (performance.now() - (readyAt.get(id) || 0)) / 450);
  function prefetch(e) {
    const [i] = pairAt(e);
    for (const k of [i + 1, i + 2, i - 1, i + 3, i - 2, i + 4]) {
      const t = STRUCTURES[k];
      if (t) { request(t.id); used.set(t.id, performance.now() - 1); }
    }
    evict();
  }
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; build(); for (const id of cache.keys()) readyAt.set(id, performance.now()); });
  build();

  function resize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap) * q;
    W = Math.max(1, Math.round(cssW * dpr));
    H = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; if (!lost) sizeTargets(); }
  }

  function drawPair(e, lens) {
    const [i, j] = pairAt(e), A = STRUCTURES[i], B = STRUCTURES[j], u = res.pts.u;
    const sA = 10 ** (A.e - e), sB = 10 ** (B.e - e);
    const split = i === j ? 0 : smooth(A.e, B.e, e);
    const fade = (s) => smooth(0.0012, 0.03, s) * (1 - smooth(4, 16, s));
    const bA = formation(A.id), bB = formation(B.id);
    prefetch(e);
    if (!bA && !bB) return;
    gl.bindVertexArray(res.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, bA || bB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bB || bA); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.uniform1f(u.uSplit, split); gl.uniform1f(u.uScaleA, sA); gl.uniform1f(u.uScaleB, sB);
    gl.uniform1f(u.uFadeA, bA ? fade(sA) * appear(A.id) * (GAIN[A.id] || 1) : 0);
    gl.uniform1f(u.uFadeB, bB ? fade(sB) * appear(B.id) * (GAIN[B.id] || 1) : 0);
    gl.uniform1i(u.uMotA, MOTION[A.id]); gl.uniform1i(u.uMotB, MOTION[B.id]);
    gl.uniform3fv(u.uTintA, TINT[A.id]); gl.uniform3fv(u.uTintB, TINT[B.id]);
    gl.uniform3fv(u.uAccA, ACCENT[A.id] || SIGNAL); gl.uniform3fv(u.uAccB, ACCENT[B.id] || SIGNAL);
    gl.uniform4fv(u.uLens, lens);
    gl.drawArrays(gl.POINTS, 0, drawCount);
  }

  let ft = 16.7, last = 0, settle = 0;
  const LEVELS = [1, 0.8, 0.62, 0.48];
  let level = 0;
  function govern(now) {
    if (last) ft = ft * 0.95 + Math.min(100, now - last) * 0.05;
    last = now; settle++;
    if (settle > 20 && ft > 22 && level < LEVELS.length - 1) { level++; settle = 0; apply(); }
    else if (settle > 240 && ft < 13 && level > 0) { level--; settle = 0; apply(); }
  }
  function apply() {
    q = LEVELS[level];
    drawCount = Math.floor(count * (level >= 2 ? 0.55 : level === 1 ? 0.8 : 1));
    resize(canvas.clientWidth, canvas.clientHeight);
  }

  function render(st) {
    if (lost) return;
    govern(performance.now());
    const u = res.pts.u, aspect = W / H, px = W / Math.max(1, canvas.clientWidth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, res.fbo); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(res.pts.p);
    gl.uniform1f(u.uTime, st.time); gl.uniform1f(u.uAspect, aspect);
    gl.uniform2f(u.uRot, st.yaw, st.pitch); gl.uniform2f(u.uShift, st.shiftX || 0, st.shiftY || 0);
    gl.uniform1f(u.uZoom, st.zoom || 1);
    gl.uniform1f(u.uSize, Math.min(W, H) < 700 * px ? 1.7 : 2.1); gl.uniform1f(u.uPx, px);
    gl.uniform1f(u.uGain, 0.16 * Math.sqrt(49152 / drawCount) * st.intensity);
    const L = st.lens;
    const lx = L ? L.x * px : 0, ly = L ? H - L.y * px : 0, lr = L ? L.r * px : 0;
    drawPair(st.e, L ? [lx, ly, lr, 1] : [0, 0, 0, 0]);
    if (L) {
      const qx = (L.x / canvas.clientWidth) * 2 - 1, qy = 1 - (L.y / canvas.clientHeight) * 2;
      gl.uniform2f(u.uShift, 10 * (st.shiftX || 0) - 9 * qx, 10 * (st.shiftY || 0) - 9 * qy);
      drawPair(st.e - 1, [lx, ly, lr, 2]);
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    const pu = res.post.u; gl.useProgram(res.post.p); gl.bindVertexArray(res.empty);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, res.tex); gl.uniform1i(pu.uScene, 0);
    gl.uniform2f(pu.uRes, W, H); gl.uniform2f(pu.uShift, st.shiftX || 0, st.shiftY || 0);
    gl.uniform1f(pu.uVel, st.vel); gl.uniform1f(pu.uTime, st.time);
    const unobserved = 1 - smooth(OBSERVED_FLOOR - 1.5, OBSERVED_FLOOR, st.e);
    gl.uniform1f(pu.uDust, (1 - 0.6 * unobserved) * st.intensity);
    gl.uniform1f(pu.uZoom, st.e * 0.5); gl.uniform1f(pu.uExpo, 1.52);
    gl.uniform3fv(pu.uBg, st.bg);
    const C = st.clip;
    gl.uniform4f(pu.uClip, C ? C.cx * px : 0, C ? H - C.cy * px : 0, C ? C.r * px : 0, C ? 1 : 0);
    gl.uniform4f(pu.uLens, lx, ly, lr, L ? 1 : 0);
    const P = st.ptr || [0.5, 0.5, 0, 0];
    gl.uniform4f(pu.uPtr, P[0], P[1], P[2], P[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    gl, renderer, resize, render,
    get quality() { return { level, frameMs: +ft.toFixed(1), points: drawCount, scale: q }; },
    get lost() { return lost; },
    loseForTest: () => gl.getExtension('WEBGL_lose_context'),
  };
}
