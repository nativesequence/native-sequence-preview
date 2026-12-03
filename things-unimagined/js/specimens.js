// Specimens: one small, real model per collection, drawn in canvas 2D inside its vitrine. The pointer is a condition
// in each model (a mass, a hawk, a charge, a pacemaker), so moving over a card changes what it shows. With no
// pointer, a slow "ghost" visitor moves through each model so the front card is never still (except in Calm).
// Each collection has its own palette; the ground is a painterly wash of it with film grain. Also here: the coloured
// particle sky behind the ring, and the streaked surroundings of a vitrine opened full screen.
// No text is ever drawn here: names and live quantities are HTML.

export const MODELS = {
  c01: { name: 'Gravitational lensing', verb: 'Bend light', act: 'Move the mass', line: 'A mass bends the light of the stars behind it into arcs and rings. The pointer is the mass.' },
  c02: { name: 'Phyllotaxis', verb: 'Turn', act: 'Change the angle', line: 'Each seed turns a fixed angle from the last. Move sideways to change the angle: at the golden angle, about 137.5°, the seeds pack most evenly.' },
  c03: { name: 'Flocking', verb: 'Scatter', act: 'Move the hawk', line: 'Each bird follows three rules: keep apart, match its neighbours, stay close. No bird leads. The pointer is a hawk.' },
  c04: { name: 'An excitable medium', verb: 'Fire', act: 'Fire the cells', line: 'A cell fires when its neighbours push it past a threshold, then must recover before it can fire again. Media like this carry the travelling waves and spirals seen in nerve and heart tissue. Touch to fire.' },
  c05: { name: 'Growth by chance', verb: 'Grow', act: 'Guide the growth', line: 'Wandering particles stick where they first touch the cluster. The branching it builds has been used to model how cities spread. It grows toward the pointer.' },
  c06: { name: 'Field lines', verb: 'Pull', act: 'Move your charge', line: 'Lines of force run from positive to negative charge. The pointer carries a charge; click to flip its sign.' },
  c07: { name: 'Circle inversion', verb: 'Invert', act: 'Move the circle', line: 'Inside the circle each point swaps with its mirror across the rim. Every straight line comes back as a circle.' },
};

// a, b: the collection's two main colours; c: its accent; bg: the deep ground
export const PALETTES = {
  c01: { a: [118, 142, 255], b: [214, 104, 255], c: [255, 198, 122], bg: [11, 9, 30] },
  c02: { a: [70, 222, 204], b: [255, 206, 104], c: [160, 128, 255], bg: [5, 22, 26] },
  c03: { a: [168, 240, 104], b: [255, 118, 140], c: [96, 226, 176], bg: [9, 24, 14] },
  c04: { a: [168, 116, 255], b: [86, 214, 255], c: [255, 138, 216], bg: [17, 9, 30] },
  c05: { a: [255, 168, 78], b: [255, 96, 122], c: [255, 232, 164], bg: [27, 13, 9] },
  c06: { a: [76, 196, 255], b: [255, 88, 200], c: [204, 255, 240], bg: [5, 13, 30] },
  c07: { a: [255, 120, 208], b: [118, 222, 255], c: [204, 162, 255], bg: [20, 8, 26] },
};

const GOLDEN = 137.50776;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const rgb = (c) => `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
// a colour between two, in 8 steps (so glow sprites stay few)
const mix = (p, q, t) => { const k = Math.round(clamp(t, 0, 1) * 8) / 8; return rgb([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]); };
const WHITE = [255, 255, 255];

const sprites = {};
function glow(c) {
  if (sprites[c]) return sprites[c];
  const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(0.16, `rgba(${c},0.6)`); gr.addColorStop(0.45, `rgba(${c},0.13)`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (sprites[c] = s);
}
let grainTile = null;
function grain() { // film grain: a tile of soft noise, drawn at a new offset each frame
  if (grainTile) return grainTile;
  const s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'); const d = g.createImageData(128, 128); const R = rng(99);
  for (let i = 0; i < d.data.length; i += 4) { const v = R() < 0.5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.round(R() * 34); }
  g.putImageData(d, 0, 0); return (grainTile = s);
}
// the painterly ground: the palette as soft washes and specks on its deep colour, larger than the card so it can drift
function nebula(pal, w, h, R) {
  const W = Math.round(w * 1.2), H = Math.round(h * 1.2), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = `rgb(${rgb(pal.bg)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const cols = [pal.a, pal.b, pal.c, pal.a, pal.b, pal.a, pal.b];
  cols.forEach((col, i) => { const x = W * (0.1 + R() * 0.8), y = H * (0.05 + R() * 0.75), r = Math.max(W, H) * (0.22 + R() * 0.34); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb(col)},${(i === 2 ? 0.16 : 0.26) + R() * 0.12})`); gr.addColorStop(1, `rgba(${rgb(col)},0)`); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  for (let i = 0; i < 260; i++) { const col = cols[i % 3], r = 0.4 + R() * 1.6; g.fillStyle = `rgba(${rgb(col)},${0.08 + R() * 0.3})`; g.beginPath(); g.arc(R() * W, R() * H, r, 0, 6.2832); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  const v = g.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.25, W / 2, H * 0.45, Math.max(W, H) * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}

export function createSpecimen(canvas, mode, { seed = 7, caption = true, radius = 0 } = {}) {
  const ctx = canvas.getContext('2d');
  const R = rng(seed * 7919 + mode.charCodeAt(2));
  const pal = PALETTES[mode], A = pal.a, B = pal.b, C = pal.c, sA = rgb(A), sB = rgb(B), sC = rgb(C);
  let w = 1, h = 1, dpr = 1, t = 0, model = null, foot = null, neb = null;
  const P = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, on: false, ph: R() * 6.28 }; // the pointer, in card fractions
  let q = '';

  // a darker foot where the card's words sit (the card in the ring only)
  function makeFoot() {
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const f = g.createLinearGradient(0, h * 0.48, 0, h);
    f.addColorStop(0, 'rgba(6,6,8,0)'); f.addColorStop(0.55, 'rgba(6,6,8,0.62)'); f.addColorStop(1, 'rgba(6,6,8,0.9)'); g.fillStyle = f; g.fillRect(0, h * 0.48, w, h * 0.52);
    return c;
  }
  function ground() { // the wash drifts a little against the pointer: depth you can feel
    const ox = w * (0.1 - (P.x - 0.5) * 0.09) + Math.sin(t * 0.07) * w * 0.02, oy = h * (0.1 - (P.y - 0.5) * 0.07);
    ctx.drawImage(neb, -ox, -oy, w * 1.2, h * 1.2);
  }
  function layer() { const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; }

  // ------------------------------------------------------------------ 01 gravitational lensing (point-mass lens equation)
  function lens() {
    const stars = [], n0 = Math.round(700 * clamp((w * h) / 120000, 1, 1.8));
    for (let i = 0; i < n0; i++) { const m = Math.pow(R(), 3.2), r = R(); stars.push({ x: (R() * 1.5 - 0.25) * w, y: (R() * 1.3 - 0.15) * h, m, z: 0.4 + R() * 0.6, col: r < 0.55 ? mix(A, WHITE, 0.6) : r < 0.8 ? mix(C, WHITE, 0.4) : mix(B, WHITE, 0.4) }); }
    // background galaxies are extended: a cloud of points each, so the lens bends them into visible arcs
    const ng = Math.round(26 * clamp((w * h) / 120000, 1, 1.5));
    for (let g = 0; g < ng; g++) {
      const gx = (R() * 1.5 - 0.25) * w, gy = (R() * 1.1 - 0.05) * h, r = 5 + R() * 11, e = 0.35 + R() * 0.5, a = R() * 3.14, z = 0.3 + R() * 0.3, col = mix(g % 3 ? B : C, WHITE, 0.25);
      for (let i = 0; i < 60; i++) { const rr = r * Math.sqrt(-Math.log(1 - R() * 0.95)) * 0.6, th = R() * 6.2832, u = Math.cos(th) * rr, v = Math.sin(th) * rr * e; stars.push({ x: gx + u * Math.cos(a) - v * Math.sin(a), y: gy + u * Math.sin(a) + v * Math.cos(a), m: 0.1 + R() * 0.22, z, col, gal: 1 }); }
    }
    return {
      step(dt) { for (const s of stars) { s.x += dt * 5 * s.z; if (s.x > 1.25 * w) s.x -= 1.5 * w; } },
      draw() {
        ground();
        const Lx = P.x * w, Ly = P.y * h, E = Math.min(w, h) * 0.21, E2 = E * E;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35; ctx.drawImage(glow(sA), Lx - E * 1.4, Ly - E * 1.4, E * 2.8, E * 2.8);
        let bright = 0;
        ctx.lineCap = 'round';
        for (const s of stars) {
          const dx = s.x - Lx, dy = s.y - Ly, b = Math.hypot(dx, dy) || 1e-3, u = b / E, root = Math.sqrt(b * b + 4 * E2);
          const tp = (b + root) / 2, tm = (root - b) / 2, phi = Math.atan2(dy, dx);
          const mu = (u * u + 2) / (u * Math.sqrt(u * u + 4)), mp = (mu + 1) / 2, mm = (mu - 1) / 2;
          if (mp > 1.5 && !s.gal) bright++;
          const img = (r, ang, mag) => {
            const a = clamp((0.2 + s.m * 0.9) * Math.sqrt(mag), 0, 1); if (a < 0.03) return;
            const span = clamp(((0.6 + s.m * 2.2) * (mag - 0.6)) / r, 0, 1.6);
            const x = Lx + Math.cos(ang) * r, y = Ly + Math.sin(ang) * r;
            if (span < 0.02) { const sz = 1.8 + s.m * 10; ctx.globalAlpha = a; ctx.drawImage(glow(s.col), x - sz / 2, y - sz / 2, sz, sz); return; }
            ctx.globalAlpha = a; ctx.strokeStyle = `rgb(${s.col})`; ctx.lineWidth = 0.8 + s.m * 1.8;
            ctx.beginPath(); ctx.arc(Lx, Ly, r, ang - span / 2, ang + span / 2); ctx.stroke();
            if (mag > 2.2) { ctx.globalAlpha = a * 0.4; ctx.lineWidth = 5 + s.m * 5; ctx.stroke(); }
          };
          img(tp, phi, mp);
          if (mm > 0.04) img(tm, phi + Math.PI, mm);
        }
        ctx.globalAlpha = 0.4; ctx.strokeStyle = `rgb(${sC})`; ctx.lineWidth = 0.8; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.arc(Lx, Ly, E, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1; ctx.drawImage(glow(mix(C, WHITE, 0.5)), Lx - 9, Ly - 9, 18, 18);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `${bright} stars brightened`;
      },
    };
  }

  // ------------------------------------------------------------------ 02 phyllotaxis (Vogel's model: r = c√k, θ = k·α)
  function phyllo() {
    const N = 560; let a = GOLDEN, spin = 0;
    return {
      step(dt) {
        const target = P.on ? GOLDEN + (P.x - 0.5) * 7 : GOLDEN + 2.6 * Math.pow(Math.sin(t * 0.21 + P.ph), 3);
        a += (target - a) * Math.min(1, dt * 5); spin += dt * 0.06;
      },
      draw() {
        ground();
        const cx = w * 0.5, cy = h * 0.42, c = (Math.min(w, h * 0.82) * 0.5) / Math.sqrt(N), rad = (a * Math.PI) / 180, s = Math.min(w, h * 0.8) / 290;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.3; ctx.drawImage(glow(sA), cx - w * 0.4, cy - w * 0.4, w * 0.8, w * 0.8);
        for (let k = 1; k <= N; k++) {
          const r = c * Math.sqrt(k), th = k * rad + spin, x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r;
          const f = Math.sqrt(k / N), sz = (3 + f * 14) * s, arm = k % 21 === 0;
          ctx.globalAlpha = arm ? 1 : 0.45 + 0.45 * (1 - f * 0.5);
          ctx.drawImage(glow(arm ? mix(C, WHITE, 0.3) : mix(A, B, f)), x - sz / 2, y - sz / 2, sz, sz);
        }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `${a.toFixed(2)}° per seed${Math.abs(a - GOLDEN) < 0.04 ? ' · golden' : ''}`;
      },
    };
  }

  // ------------------------------------------------------------------ 03 flocking (separation, alignment, cohesion)
  function flock() {
    const N = Math.round(clamp((w * h) / 560, 160, 380)), B_ = []; const [L, g] = layer();
    for (let i = 0; i < N; i++) { const a = R() * 6.28; B_.push({ x: R() * w, y: R() * h * 0.85, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 }); }
    return {
      step(dt) {
        const hx = P.x * w, hy = P.y * h, vmax = 78, vmin = 34;
        for (const b of B_) {
          let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
          for (const o of B_) {
            if (o === b) continue;
            let dx = o.x - b.x, dy = o.y - b.y;
            if (dx > w / 2) dx -= w; else if (dx < -w / 2) dx += w; if (dy > h / 2) dy -= h; else if (dy < -h / 2) dy += h;
            const d2 = dx * dx + dy * dy; if (d2 > 1600) continue;
            n++; ax += o.vx; ay += o.vy; cx += dx; cy += dy; if (d2 < 196) { sx -= (dx / (d2 + 1)) * 14; sy -= (dy / (d2 + 1)) * 14; }
          }
          if (n) { b.vx += ((ax / n - b.vx) * 1.6 + (cx / n) * 1.1 + sx * 26) * dt; b.vy += ((ay / n - b.vy) * 1.6 + (cy / n) * 1.1 + sy * 26) * dt; }
          const dx = b.x - hx, dy = b.y - hy, d2 = dx * dx + dy * dy; // the hawk
          if (d2 < 7000) { const k = ((1 - d2 / 7000) * 900 * dt) / Math.sqrt(d2 + 1); b.vx += dx * k; b.vy += dy * k; }
          const v = Math.hypot(b.vx, b.vy) || 1, s = clamp(v, vmin, vmax); b.vx *= s / v; b.vy *= s / v;
          b.x = (b.x + b.vx * dt + w) % w; b.y = (b.y + b.vy * dt + h) % h;
        }
        // trails, coloured by heading: the layer fades a little every step
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${clamp(dt * 6, 0.05, 0.5)})`; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineWidth = 1.6;
        for (const b of B_) { const v = Math.hypot(b.vx, b.vy) || 1, hd = (Math.atan2(b.vy, b.vx) / 6.2832 + 0.5); g.strokeStyle = `rgba(${mix(A, B, Math.abs(hd * 2 - 1))},0.8)`; g.beginPath(); g.moveTo(b.x - (b.vx / v) * 8, b.y - (b.vy / v) * 8); g.lineTo(b.x, b.y); g.stroke(); }
      },
      draw() {
        ground(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(L, 0, 0, w, h);
        const s = glow(mix(C, WHITE, 0.4)); ctx.globalAlpha = 0.75; for (const b of B_) ctx.drawImage(s, b.x - 4, b.y - 4, 8, 8);
        if (P.on) { ctx.globalAlpha = 0.9; ctx.drawImage(glow(sB), P.x * w - 14, P.y * h - 14, 28, 28); }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `${N} birds, no leader`;
      },
    };
  }

  // ------------------------------------------------------------------ 04 excitable medium (Barkley's reaction-diffusion model)
  // u is excitation, v recovery: u_t = u(1 - u)(u - (v + b)/a)/eps + laplacian(u), v_t = u - v. A cell fires when its
  // neighbours push it past a threshold, then must recover; broken fronts curl into spirals.
  function excitable() {
    const gw = Math.round(clamp(w / 2.6, 112, 220)), gh = Math.round((gw * h) / w), n = gw * gh, Aa = 0.8, Bp = 0.05, EPS = 0.02, H = 0.55, DT = 0.02;
    let u = new Float32Array(n), v = new Float32Array(n), u2 = new Float32Array(n);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; if (y > gh * 0.42 && y < gh * 0.42 + 5 && x > gw * 0.5) u[i] = 1; if (y >= gh * 0.42 + 5 && x > gw * 0.5) v[i] = Aa * 0.6; }
    const img = document.createElement('canvas'); img.width = gw; img.height = gh; const ig = img.getContext('2d'); const data = ig.createImageData(gw, gh);
    const blur = document.createElement('canvas'); blur.width = Math.ceil(gw / 4); blur.height = Math.ceil(gh / 4); const bg = blur.getContext('2d');
    let firing = 0, pace = 0;
    const fire = (fx, fy, r = 3) => { const cx = Math.round(fx * gw), cy = Math.round(fy * gh); for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && y >= 0 && x < gw && y < gh && (x - cx) ** 2 + (y - cy) ** 2 <= r * r && v[y * gw + x] < 0.25) u[y * gw + x] = 1; };
    function sub() {
      const k = 1 / (H * H);
      for (let y = 0; y < gh; y++) {
        const ym = (y ? y - 1 : 1) * gw, yp = (y < gh - 1 ? y + 1 : gh - 2) * gw, yr = y * gw;
        for (let x = 0; x < gw; x++) {
          const i = yr + x, uu = u[i], lap = u[yr + (x ? x - 1 : 1)] + u[yr + (x < gw - 1 ? x + 1 : gw - 2)] + u[ym + x] + u[yp + x] - 4 * uu;
          const th = (v[i] + Bp) / Aa; const nu = uu + DT * ((uu * (1 - uu) * (uu - th)) / EPS + lap * k);
          u2[i] = nu < 0 ? 0 : nu > 1 ? 1 : nu; v[i] += DT * (uu - v[i]);
        }
      }
      const t_ = u; u = u2; u2 = t_;
    }
    return {
      fire,
      step(dt) {
        pace += dt;
        if (P.on) fire(P.x, P.y, 2); else if (pace > 3) { pace = 0; fire(P.x, P.y, 4); }
        const steps = Math.round(clamp(dt * 60, 1, 3) * 8); for (let s = 0; s < steps; s++) sub();
      },
      draw() {
        const d = data.data; firing = 0;
        for (let i = 0; i < n; i++) {
          const uu = u[i], vv = Math.min(1, v[i] * 1.6), o = i * 4; if (uu > 0.5) firing++;
          const lead = uu * Math.max(0, 1 - v[i] * 2.4), body = uu - lead; // the advancing edge, the excited body, the recovering tail
          const sum = lead + body + vv * 0.5 + 1e-4;
          d[o] = (C[0] * lead + A[0] * body + B[0] * vv * 0.5) / sum; d[o + 1] = (C[1] * lead + A[1] * body + B[1] * vv * 0.5) / sum; d[o + 2] = (C[2] * lead + A[2] * body + B[2] * vv * 0.5) / sum;
          d[o + 3] = Math.min(255, body * 150 + lead * 255 + vv * 70);
        }
        ig.putImageData(data, 0, 0);
        ground(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        bg.clearRect(0, 0, blur.width, blur.height); bg.drawImage(img, 0, 0, blur.width, blur.height);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(blur, 0, 0, w, h); ctx.globalAlpha = 0.95; ctx.drawImage(img, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `${Math.round((firing / n) * 100)}% of cells firing`;
      },
    };
  }

  // ------------------------------------------------------------------ 05 diffusion-limited aggregation
  function dla() {
    const cs = clamp(w / 112, 2.6, 4.5), gw = Math.floor(w / cs), gh = Math.floor(h / cs), occ = new Uint8Array(gw * gh);
    const [L, g] = layer(); let n = 0, rmax = 2, fade = 0; const cx = Math.floor(gw / 2), cy = Math.floor(gh * 0.45), recent = [];
    const walkers = [];
    function reset() { occ.fill(0); g.clearRect(0, 0, w, h); n = 0; rmax = 2; recent.length = 0; stick(cx, cy); }
    function stick(x, y) {
      occ[y * gw + x] = 1; n++; rmax = Math.max(rmax, Math.hypot(x - cx, y - cy));
      g.fillStyle = `rgba(${mix(A, B, (Math.sin(n / 160) + 1) / 2)},${0.65 + 0.35 * R()})`; g.fillRect(x * cs, y * cs, cs * 0.9, cs * 0.9); // growth rings of colour
      recent.push({ x, y, t }); if (recent.length > 70) recent.shift();
    }
    function spawn() {
      if (P.on && R() < 0.75) { const a = R() * 6.28, r = 3 + R() * 6; return { x: Math.round(P.x * gw + Math.cos(a) * r), y: Math.round(P.y * gh + Math.sin(a) * r) }; }
      const a = R() * 6.28, r = rmax + 5; return { x: Math.round(cx + Math.cos(a) * r), y: Math.round(cy + Math.sin(a) * r) };
    }
    reset(); for (let i = 0; i < 80; i++) walkers.push(spawn());
    const near = (x, y) => occ[y * gw + x + 1] || occ[y * gw + x - 1] || occ[(y + 1) * gw + x] || occ[(y - 1) * gw + x];
    return {
      step(dt) {
        if (fade > 0) { fade -= dt; if (fade <= 0) reset(); return; }
        let budget = Math.round(26000 * Math.min(dt, 0.05) * 20);
        while (budget > 0) for (let i = 0; i < walkers.length && budget > 0; i++) {
          const p = walkers[i]; budget--;
          const r = R(); if (r < 0.25) p.x++; else if (r < 0.5) p.x--; else if (r < 0.75) p.y++; else p.y--;
          const far = Math.hypot(p.x - cx, p.y - cy) > rmax * 2.2 + 20 && !P.on;
          if (p.x < 1 || p.y < 1 || p.x >= gw - 1 || p.y >= gh - 1 || far) { walkers[i] = spawn(); continue; }
          if (occ[p.y * gw + p.x]) { walkers[i] = spawn(); continue; }
          if (near(p.x, p.y)) { stick(p.x, p.y); walkers[i] = spawn(); if (rmax > Math.min(gw, gh) * 0.47 || n > gw * gh * 0.2) { fade = 1.6; break; } }
        }
      },
      draw() {
        ground(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (fade > 0 ? fade / 1.6 : 1) * 0.35; ctx.drawImage(L, -2, -2, w + 4, h + 4); // a soft bloom under the cluster
        ctx.globalAlpha = fade > 0 ? fade / 1.6 : 1; ctx.drawImage(L, 0, 0, w, h);
        const s = glow(mix(C, WHITE, 0.3)); for (const r of recent) { const a = clamp(1 - (t - r.t) / 2.5, 0, 1); if (a <= 0) continue; ctx.globalAlpha = a; ctx.drawImage(s, r.x * cs - 7, r.y * cs - 7, 14, 14); }
        ctx.globalAlpha = 0.8; ctx.drawImage(glow(sC), cx * cs - 12, cy * cs - 12, 24, 24);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `${group(n)} particles joined`;
      },
    };
  }

  // ------------------------------------------------------------------ 06 electric field lines (Coulomb's law)
  function field() {
    let sign = 1;
    const fixed = [{ x: 0.27, y: 0.3, q: 1 }, { x: 0.74, y: 0.56, q: -1 }];
    return {
      flip() { sign = -sign; },
      step() {},
      draw() {
        ground();
        const C_ = [...fixed.map((c) => ({ x: c.x * w, y: c.y * h, q: c.q })), { x: P.x * w, y: P.y * h, q: sign }];
        const E = (x, y) => { let ex = 0, ey = 0; for (const c of C_) { const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy + 30, d3 = d2 * Math.sqrt(d2); ex += (c.q * dx) / d3; ey += (c.q * dy) / d3; } return [ex, ey]; };
        const lines = [], stepL = Math.max(3.2, Math.min(w, h) / 120);
        for (const c of C_) if (c.q > 0) for (let k = 0; k < 18; k++) {
          const a = (k / 18) * 6.2832 + 0.09; let x = c.x + Math.cos(a) * 6, y = c.y + Math.sin(a) * 6; const pts = [x, y];
          for (let s = 0; s < 320; s++) {
            const [ex, ey] = E(x, y), l = Math.hypot(ex, ey) || 1, mx = x + (ex / l) * stepL * 0.5, my = y + (ey / l) * stepL * 0.5, [fx, fy] = E(mx, my), m = Math.hypot(fx, fy) || 1;
            x += (fx / m) * stepL; y += (fy / m) * stepL; pts.push(x, y);
            if (x < -40 || y < -40 || x > w + 40 || y > h + 40) break;
            if (C_.some((o) => o.q < 0 && (x - o.x) ** 2 + (y - o.y) ** 2 < 36)) break;
          }
          lines.push(pts);
        }
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const path = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
        lines.forEach((p, i) => { ctx.strokeStyle = `rgba(${mix(A, B, (i % 18) / 17)},0.4)`; ctx.lineWidth = 1.1; path(p); });
        ctx.setLineDash([1.5, 17]); ctx.lineDashOffset = -t * 34; ctx.strokeStyle = `rgba(${mix(C, WHITE, 0.3)},0.95)`; ctx.lineWidth = 2.6; for (const p of lines) path(p);
        ctx.setLineDash([]);
        for (const c of C_) { const me = c === C_[2]; const sz = me ? 40 : 34; ctx.globalAlpha = 1; ctx.drawImage(glow(me ? mix(C, WHITE, 0.3) : c.q > 0 ? sA : sB), c.x - sz / 2, c.y - sz / 2, sz, sz); if (c.q < 0) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgb(${rgb(pal.bg)})`; ctx.beginPath(); ctx.arc(c.x, c.y, 3.4, 0, 6.2832); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; } }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        q = `Your charge: ${sign > 0 ? '+1' : '−1'}`;
      },
    };
  }

  // ------------------------------------------------------------------ 07 circle inversion (p → c + r²(p − c)/|p − c|²)
  function inversion() {
    const s = Math.max(24, Math.min(w, h) / 12);
    return {
      step() {},
      draw() {
        ground();
        const cx = P.x * w, cy = P.y * h, r = Math.min(w, h) * 0.27, r2 = r * r, ox = (t * 7) % s, oy = (t * 4) % s;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.arc(cx, cy, r, 0, 6.2832, true); ctx.clip('evenodd');
        ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 0.9;
        ctx.strokeStyle = `rgba(${sA},0.28)`; ctx.beginPath(); for (let x = ox - s; x < w + s; x += s) { ctx.moveTo(x, 0); ctx.lineTo(x, h); } ctx.stroke();
        ctx.strokeStyle = `rgba(${sB},0.28)`; ctx.beginPath(); for (let y = oy - s; y < h + s; y += s) { ctx.moveTo(0, y); ctx.lineTo(w, y); } ctx.stroke();
        ctx.restore();
        // inside: each grid line x = a becomes the circle through the centre with radius r²/(2|a − cx|)
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.clip();
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${sC},0.16)`); g.addColorStop(1, `rgba(${sA},0.05)`); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1;
        for (let k = -60; k <= 60; k++) {
          const ax = ox + k * s - cx, ay = oy + k * s - cy;
          for (const [d, vert] of [[ax, true], [ay, false]]) {
            if (Math.abs(d) < 0.5) continue; const rr = r2 / (2 * Math.abs(d)), sg = Math.sign(d); if (rr < 3) continue;
            ctx.strokeStyle = `rgba(${Math.abs(k) % 5 === 0 ? mix(C, WHITE, 0.3) : vert ? sA : sB},${clamp((rr - 3) / 90, 0.03, 0.85).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(vert ? cx + sg * rr : cx, vert ? cy : cy + sg * rr, rr, 0, 6.2832); ctx.stroke();
          }
        }
        ctx.restore();
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${mix(C, WHITE, 0.3)},0.85)`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = 0.3; ctx.strokeStyle = `rgba(${sA},1)`; ctx.lineWidth = 9; ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        q = 'Lines return as circles';
      },
    };
  }

  const MAKE = { c01: lens, c02: phyllo, c03: flock, c04: excitable, c05: dla, c06: field, c07: inversion };
  function ghost() { // a slow visitor, so an untouched model still shows what it does
    P.tx = 0.5 + 0.26 * Math.cos(t * 0.29 + P.ph); P.ty = 0.4 + 0.16 * Math.sin(t * 0.41 + P.ph * 1.7);
  }
  function finish() {
    if (caption) ctx.drawImage(foot, 0, 0, w, h);
    const gt = grain(); ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = ctx.createPattern(gt, 'repeat'); const ox = (t * 977) % 128, oy = (t * 613) % 128; ctx.translate(-ox, -oy); ctx.fillRect(ox, oy, w, h); ctx.restore();
    if (radius) { ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, w, h, radius) : ctx.rect(0, 0, w, h); ctx.fill(); ctx.restore(); }
  }

  const api = {
    palette: pal,
    resize(cw, ch, d) {
      if (Math.round(cw) === w && Math.round(ch) === h && d === dpr && model) return;
      w = Math.max(40, Math.round(cw)); h = Math.max(40, Math.round(ch)); dpr = d;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      foot = makeFoot(); neb = nebula(pal, w, h, rng(seed * 31 + mode.charCodeAt(2))); model = MAKE[mode]();
    },
    point(x, y) { if (x == null) { P.on = false; return; } P.on = true; P.tx = clamp(x, -0.1, 1.1); P.ty = clamp(y, -0.1, 1.1); },
    // keyboard: move the pointer by a step, from wherever the model's pointer is now
    nudge(dx, dy) { if (!P.on) { P.tx = P.x; P.ty = P.y; } P.on = true; P.tx = clamp(P.tx + dx, 0, 1); P.ty = clamp(P.ty + dy, 0, 1); },
    poke(x, y) { if (x != null) api.point(x, y); if (model.flip) model.flip(); if (model.fire) model.fire(x ?? P.x, y ?? P.y, 5); },
    frame(dt, { still = false } = {}) {
      if (!model) return;
      dt = clamp(dt, 0, 0.05); t += dt;
      if (!P.on && !still) ghost();
      const k = still ? 1 : 1 - Math.pow(0.0005, dt); P.x += (P.tx - P.x) * k; P.y += (P.ty - P.y) * k;
      model.step(dt); model.draw(); finish();
    },
    warm(seconds) { if (!model) return; for (let s = 0; s < seconds; s += 1 / 30) { t += 1 / 30; if (!P.on) ghost(); P.x += (P.tx - P.x) * 0.2; P.y += (P.ty - P.y) * 0.2; model.step(1 / 30); } model.draw(); finish(); },
    get quantity() { return q; },
  };
  return api;
}

// ---------------------------------------------------------------------------------------------- the sky behind the ring
// Coloured clouds of particles in the front collection's palette; they part around the pointer and drift with it.
export function createSky(canvas) {
  const ctx = canvas.getContext('2d'); const R = rng(4242);
  let w = 1, h = 1, t = 0, cur = null, prev = null, mixK = 1;
  const P = { x: -1e4, y: -1e4, on: false, px: 0, py: 0 };
  let parts = [];
  function build() {
    parts = []; const clumps = [[0.12, 0.55, 0], [0.3, 0.9, 1], [0.86, 0.45, 1], [0.7, 0.95, 0], [0.5, 0.12, 2], [0.05, 0.15, 2], [0.95, 0.1, 0]];
    for (const [cx, cy, slot] of clumps) {
      const n = 110, sx = w * (0.08 + R() * 0.08), sy = h * (0.12 + R() * 0.1);
      for (let i = 0; i < n; i++) {
        const g1 = Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R()), g2 = Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
        const z = R(); parts.push({ x: cx * w + g1 * sx, y: cy * h + g2 * sy, z, s: z > 0.97 ? 18 + R() * 26 : 2 + R() * 7 * z, a: z > 0.97 ? 0.12 : 0.25 + R() * 0.6, slot: R() < 0.8 ? slot : (slot + 1 + Math.floor(R() * 2)) % 3, ph: R() * 6.28, dx: 0, dy: 0 });
      }
    }
  }
  function sprite(pal, slot) { return glow(rgb([pal.a, pal.b, pal.c][slot])); }
  function draw() {
    ctx.clearRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter';
    const pass = (pal, k) => {
      if (!pal || k <= 0.01) return;
      const sp = [sprite(pal, 0), sprite(pal, 1), sprite(pal, 2)];
      for (const p of parts) {
        const x = p.x + p.dx + Math.sin(t * 0.13 + p.ph) * 8 * (0.3 + p.z) + P.px * (p.z - 0.5) * 40, y = p.y + p.dy + Math.cos(t * 0.11 + p.ph) * 6 * (0.3 + p.z) + P.py * (p.z - 0.5) * 24;
        ctx.globalAlpha = p.a * k; ctx.drawImage(sp[p.slot], x - p.s, y - p.s, p.s * 2, p.s * 2);
      }
    };
    pass(prev, 1 - mixK); pass(cur, mixK);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  return {
    resize(cw, ch) { w = Math.max(1, Math.round(cw)); h = Math.max(1, Math.round(ch)); canvas.width = Math.ceil(w / 2); canvas.height = Math.ceil(h / 2); ctx.setTransform(0.5, 0, 0, 0.5, 0, 0); build(); draw(); }, // soft by nature: half resolution
    palette(pal) { if (pal === cur) return; prev = cur; cur = pal; mixK = prev ? 0 : 1; },
    point(x, y) { if (x == null) { P.on = false; return; } P.on = true; P.x = x; P.y = y; },
    // returns true while something is still moving
    frame(dt, { still = false } = {}) {
      t += still ? 0 : dt; let moving = false;
      if (mixK < 1) { mixK = still ? 1 : Math.min(1, mixK + dt * 1.4); moving = true; }
      const tx = P.on ? P.x / w - 0.5 : 0, ty = P.on ? P.y / h - 0.5 : 0; P.px += (tx - P.px) * (still ? 1 : Math.min(1, dt * 3)); P.py += (ty - P.py) * (still ? 1 : Math.min(1, dt * 3));
      for (const p of parts) { // particles near the pointer move aside and drift back
        let fx = -p.dx * 0.8, fy = -p.dy * 0.8;
        if (P.on) { const dx = p.x + p.dx - P.x, dy = p.y + p.dy - P.y, d2 = dx * dx + dy * dy; if (d2 < 22000) { const k = (1 - d2 / 22000) * 2600 / Math.sqrt(d2 + 40); fx += dx * k * 0.02; fy += dy * k * 0.02; } }
        p.dx += fx * (still ? 1 : dt) * 3; p.dy += fy * (still ? 1 : dt) * 3;
      }
      draw(); return moving;
    },
  };
}

// ----------------------------------------------------------------------- the surroundings of a vitrine opened full screen
// The live model, smeared sideways into long streaks of its own colour, with fine horizontal grain.
export function createStreaks(canvas) {
  const ctx = canvas.getContext('2d'); const tiny = document.createElement('canvas'); tiny.width = 6; tiny.height = 96; const tg = tiny.getContext('2d');
  const mid = document.createElement('canvas'); mid.width = 48; mid.height = 192; const mg = mid.getContext('2d');
  let w = 1, h = 1, lines = null;
  function makeLines() { const c = document.createElement('canvas'); c.width = 8; c.height = 4; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(0, 0, 8, 1); g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(0, 2, 8, 1); return ctx.createPattern(c, 'repeat'); }
  return {
    resize(cw, ch) { w = Math.max(1, Math.round(cw)); h = Math.max(1, Math.round(ch)); canvas.width = w; canvas.height = h; lines = makeLines(); },
    frame(src, bg) {
      if (!src || !src.width) return;
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${rgb(bg)})`; ctx.fillRect(0, 0, w, h);
      tg.drawImage(src, 0, 0, 6, 96); mg.drawImage(src, 0, 0, 48, 192);
      ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 0.95; ctx.drawImage(tiny, -w * 0.05, -h * 0.05, w * 1.1, h * 1.1);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; ctx.drawImage(mid, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = lines; ctx.fillRect(0, 0, w, h);
      const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    },
  };
}
