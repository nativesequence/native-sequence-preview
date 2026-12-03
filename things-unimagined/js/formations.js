// Particle formations for the nineteen realms. Each returns N points as [x, y, z, b] in a unit volume:
// radius 1 is half the realm's characteristic length, so the canvas can draw every realm at its true
// relative size (10^(e_realm - e_view)). b is brightness; b >= 2 marks an accent point (Signal, or iron).
// All generators are deterministic from a seed. They are interpretations, except `electron`, which is an
// exact sample of the hydrogen 1s probability density.

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const TAU = Math.PI * 2;

function tools(r) {
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  const dir = () => { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; };
  const inBall = (R = 1) => { const d = dir(), k = R * Math.cbrt(r()); return [d[0] * k, d[1] * k, d[2] * k]; };
  return { gauss, dir, inBall };
}

// Points along a set of segments [[x0,y0,z0,x1,y1,z1,w]], weighted by length, with gaussian thickness.
function alongSegments(out, start, count, segs, thick, r, g, bright = () => 0.6 + 0.4 * r()) {
  let total = 0; const cum = segs.map((s) => (total += Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2]) * (s[6] || 1)));
  for (let i = 0; i < count; i++) {
    const k = r() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < k) lo = m + 1; else hi = m; }
    const s = segs[lo], t = r(), j = (i + start) * 4;
    out[j] = s[0] + (s[3] - s[0]) * t + g() * thick; out[j + 1] = s[1] + (s[4] - s[1]) * t + g() * thick; out[j + 2] = s[2] + (s[5] - s[2]) * t + g() * thick; out[j + 3] = bright();
  }
}

function web(out, N, seed, { nodes = 90, k = 3, radius = 1, bias = 0, centre = false }) {
  const r = rng(seed), { gauss, inBall } = tools(r);
  const P = Array.from({ length: nodes }, () => { const p = inBall(radius); const f = 1 - bias * r(); return [p[0] * f, p[1] * f, p[2] * f, 0.3 + r()]; });
  const segs = [], seen = new Set();
  P.forEach((p, i) => {
    P.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(1, k + 1).forEach(([j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`; if (seen.has(key)) return; seen.add(key);
      // a slight sag so filaments are not ruler-straight
      const q = P[j], m = [(p[0] + q[0]) / 2 + gauss() * 0.04, (p[1] + q[1]) / 2 + gauss() * 0.04, (p[2] + q[2]) / 2 + gauss() * 0.04];
      segs.push([p[0], p[1], p[2], m[0], m[1], m[2]], [m[0], m[1], m[2], q[0], q[1], q[2]]);
    });
  });
  const nNode = Math.floor(N * 0.28), nVoid = Math.floor(N * 0.07), nFil = N - nNode - nVoid;
  for (let i = 0; i < nNode; i++) { const p = P[Math.floor(r() * nodes)], s = 0.022 * p[3], j = i * 4; out[j] = p[0] + gauss() * s; out[j + 1] = p[1] + gauss() * s; out[j + 2] = p[2] + gauss() * s; out[j + 3] = 0.7 + 0.5 * r(); }
  alongSegments(out, nNode, nFil, segs, 0.011 * radius, r, gauss, () => 0.35 + 0.45 * r());
  for (let i = nNode + nFil; i < N; i++) { const p = inBall(radius), j = i * 4; out[j] = p[0]; out[j + 1] = p[1]; out[j + 2] = p[2]; out[j + 3] = 0.12 * r(); }
  if (centre) for (let i = 0; i < 40; i++) { const j = i * 4; out[j] = gauss() * 0.006; out[j + 1] = gauss() * 0.006; out[j + 2] = gauss() * 0.006; out[j + 3] = 2.5; }
}

function spiral(out, from, count, r, g, { cx = 0, cy = 0, cz = 0, R = 1, arms = 4, pitch = 0.22, tilt = 0, bulge = 0.12 }) {
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (let i = from; i < from + count; i++) {
    let x, y, z, b;
    if (r() < bulge) { x = g() * 0.09 * R; y = g() * 0.06 * R; z = g() * 0.09 * R; b = 0.8 + 0.4 * r(); }
    else {
      const rr = R * Math.min(1.1, -0.28 * Math.log(1 - r() * 0.97)); const arm = Math.floor(r() * arms);
      const th = Math.log(Math.max(rr, 0.02) / 0.05) / Math.tan(pitch) + (arm / arms) * TAU + g() * (r() < 0.7 ? 0.18 : 0.9);
      x = rr * Math.cos(th); z = rr * Math.sin(th); y = g() * 0.02 * R; b = 0.35 + 0.55 * r();
    }
    const j = i * 4; out[j] = cx + x; out[j + 1] = cy + y * ct - z * st; out[j + 2] = cz + y * st + z * ct; out[j + 3] = b;
  }
}

const GEN = {
  planck(out, N, r, { gauss, inBall }) {
    const B = Array.from({ length: 320 }, () => [...inBall(1), 0.015 + 0.11 * r() ** 2]);
    for (let i = 0; i < N; i++) { const b = B[Math.floor(r() * B.length)], d = tools(r).dir(), j = i * 4, k = b[3] * (0.92 + 0.08 * r()); out[j] = b[0] + d[0] * k; out[j + 1] = b[1] + d[1] * k; out[j + 2] = b[2] + d[2] * k; out[j + 3] = 0.3 + 0.7 * r(); }
  },
  neutrino(out, N, r, { gauss }) {
    const L = Array.from({ length: 460 }, () => { const a = r() * TAU, d = Math.sqrt(r()); return [d * Math.cos(a), d * Math.sin(a)]; });
    for (let i = 0; i < N; i++) { const l = L[Math.floor(r() * L.length)], j = i * 4; out[j] = r() * 2 - 1; out[j + 1] = l[0] + gauss() * 0.002; out[j + 2] = l[1] + gauss() * 0.002; out[j + 3] = 0.15 + 0.5 * r(); }
  },
  quarks(out, N, r, { gauss, inBall }) {
    const T = Array.from({ length: 720 }, () => { const c = inBall(0.95), a = r() * TAU; return [c, a]; });
    for (let i = 0; i < N; i++) {
      const [c, a] = T[Math.floor(r() * T.length)], q = Math.floor(r() * 3), j = i * 4, glue = r() < 0.35;
      const ang = a + (q * TAU) / 3, ang2 = a + (((q + 1) % 3) * TAU) / 3, R = 0.028;
      let x = Math.cos(ang) * R, y = Math.sin(ang) * R;
      if (glue) { const t = r(); x += (Math.cos(ang2) * R - x) * t; y += (Math.sin(ang2) * R - y) * t; }
      out[j] = c[0] + x + gauss() * (glue ? 0.004 : 0.003); out[j + 1] = c[1] + y + gauss() * (glue ? 0.004 : 0.003); out[j + 2] = c[2] + gauss() * 0.004; out[j + 3] = glue ? 0.25 + 0.2 * r() : 0.8 + 0.4 * r();
    }
  },
  electron(out, N, r, { dir }) {
    // Hydrogen 1s: P(r) is proportional to r^2 e^(-2r) (r in Bohr radii), a gamma distribution with shape 3, so
    // r = -(ln u1 + ln u2 + ln u3) / 2 is an exact sample. Radius 1 here is 2.17 Bohr radii (half of 0.23 nm).
    for (let i = 0; i < N; i++) { const rad = -(Math.log(1 - r()) + Math.log(1 - r()) + Math.log(1 - r())) / 2 / 2.17, d = dir(), j = i * 4; out[j] = d[0] * rad; out[j + 1] = d[1] * rad; out[j + 2] = d[2] * rad; out[j + 3] = 0.55 + 0.25 * r(); }
    for (let i = 0; i < 24; i++) { const j = i * 4; out[j] = out[j + 1] = out[j + 2] = 0; out[j + 3] = 2.2; } // the proton, drawn as a point
  },
  helix(out, N, r, { gauss }) {
    const R = 0.42, P = 1.25;
    for (let i = 0; i < N; i++) {
      const x = r() * 3.6 - 1.8, th = (x / P) * TAU, j = i * 4, kind = r();
      if (kind < 0.7) { const s = kind < 0.35 ? 0 : Math.PI * 0.75; out[j] = x + gauss() * 0.015; out[j + 1] = Math.cos(th + s) * R + gauss() * 0.02; out[j + 2] = Math.sin(th + s) * R + gauss() * 0.02; out[j + 3] = 0.7 + 0.4 * r(); }
      else { const xs = Math.round(x * 8.4) / 8.4, ths = (xs / P) * TAU, t = r(); const a = [Math.cos(ths) * R, Math.sin(ths) * R], b = [Math.cos(ths + Math.PI * 0.75) * R, Math.sin(ths + Math.PI * 0.75) * R]; out[j] = xs + gauss() * 0.01; out[j + 1] = a[0] + (b[0] - a[0]) * t; out[j + 2] = a[1] + (b[1] - a[1]) * t; out[j + 3] = 0.3 + 0.2 * r(); }
    }
  },
  machinery(out, N, r, { gauss }) {
    const C = [[0.32, 0.3, 0.25], [-0.32, 0.28, -0.25], [0.3, -0.3, -0.26], [-0.3, -0.3, 0.26]];
    for (let i = 0; i < N; i++) { const c = C[i & 3], j = i * 4; out[j] = c[0] + gauss() * 0.2; out[j + 1] = c[1] + gauss() * 0.2; out[j + 2] = c[2] + gauss() * 0.2; out[j + 3] = 0.35 + 0.5 * r(); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < 30; i++) { const j = (k * 30 + i) * 4, c = C[k]; out[j] = c[0] * 0.8 + gauss() * 0.01; out[j + 1] = c[1] * 0.8 + gauss() * 0.01; out[j + 2] = c[2] * 0.8 + gauss() * 0.01; out[j + 3] = 3.0; } // four iron atoms
  },
  cell(out, N, r, { gauss, dir, inBall }) {
    const O = Array.from({ length: 14 }, () => [...inBall(0.7), 0.03 + 0.06 * r()]);
    for (let i = 0; i < N; i++) {
      const k = r(), j = i * 4; let p, b;
      if (k < 0.45) { const d = dir(), w = 0.9 + 0.03 * Math.sin(d[0] * 7 + d[1] * 5) + gauss() * 0.008; p = [d[0] * w, d[1] * w * 0.92, d[2] * w]; b = 0.5 + 0.4 * r(); }
      else if (k < 0.7) { const d = dir(), w = 0.3 * (r() < 0.6 ? 1 : Math.cbrt(r())); p = [0.18 + d[0] * w, 0.05 + d[1] * w, d[2] * w]; b = 0.6 + 0.4 * r(); }
      else if (k < 0.88) { const o = O[Math.floor(r() * O.length)]; p = [o[0] + gauss() * o[3], o[1] + gauss() * o[3], o[2] + gauss() * o[3]]; b = 0.5 + 0.3 * r(); }
      else { p = inBall(0.88); b = 0.12 * r(); }
      out[j] = p[0]; out[j + 1] = p[1]; out[j + 2] = p[2]; out[j + 3] = b;
    }
  },
  neural(out, N, r, { gauss, inBall, dir }) {
    const segs = [], somas = Array.from({ length: 16 }, () => inBall(0.8));
    const grow = (p, d, len, depth) => {
      let q = p;
      for (let s = 0; s < len; s++) {
        const n = dir(); d = [d[0] * 0.82 + n[0] * 0.18, d[1] * 0.82 + n[1] * 0.18, d[2] * 0.82 + n[2] * 0.18]; const m = Math.hypot(...d); d = d.map((v) => v / m);
        const nq = [q[0] + d[0] * 0.035, q[1] + d[1] * 0.035, q[2] + d[2] * 0.035]; segs.push([...q, ...nq, 1 / (1 + depth)]); q = nq;
        if (depth < 4 && r() < 0.09) grow(q, d, Math.floor(len * 0.7), depth + 1);
      }
    };
    somas.forEach((s) => { for (let k = 0; k < 6; k++) grow(s, dir(), 14 + Math.floor(r() * 10), 0); });
    const nS = Math.floor(N * 0.12);
    for (let i = 0; i < nS; i++) { const s = somas[Math.floor(r() * somas.length)], j = i * 4; out[j] = s[0] + gauss() * 0.018; out[j + 1] = s[1] + gauss() * 0.018; out[j + 2] = s[2] + gauss() * 0.018; out[j + 3] = 1.1; }
    alongSegments(out, nS, N - nS, segs, 0.004, r, gauss, () => 0.45 + 0.4 * r());
  },
  vessel(out, N, r, { gauss, inBall }) {
    // The Warm Vessel: a figure eight of warm light (a lemniscate), with the accent at its crossing.
    for (let i = 0; i < N; i++) {
      const j = i * 4;
      if (r() < 0.74) { const t = r() * TAU, s = Math.sin(t), dd = 1 + s * s, a = 0.86, w = 0.02 + 0.03 * Math.abs(Math.cos(t)); out[j] = (a * Math.cos(t)) / dd + gauss() * w; out[j + 1] = (a * Math.sin(t) * Math.cos(t)) / dd + gauss() * w; out[j + 2] = gauss() * w * 1.5; out[j + 3] = 0.6 + 0.5 * r(); }
      else { const p = inBall(1.1); out[j] = p[0]; out[j + 1] = p[1] * 0.7; out[j + 2] = p[2]; out[j + 3] = 0.1 + 0.2 * r(); }
    }
    for (let i = 0; i < 60; i++) { const j = i * 4; out[j] = gauss() * 0.012; out[j + 1] = gauss() * 0.012; out[j + 2] = gauss() * 0.012; out[j + 3] = 2.6; }
  },
  horizon(out, N, r, { dir, gauss }) {
    const L = [-0.6, 0.35, 0.7], lm = Math.hypot(...L);
    for (let i = 0; i < N; i++) {
      const d = dir(), j = i * 4, atm = r() < 0.18, R = atm ? 0.8 + Math.abs(gauss()) * 0.012 : 0.78;
      const lit = Math.max(0, (d[0] * L[0] + d[1] * L[1] + d[2] * L[2]) / lm);
      out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = atm ? 0.15 + 0.5 * lit : 0.08 + 0.85 * lit ** 0.8;
    }
  },
  solar(out, N, r, { gauss }) {
    const A = [0.09, 0.13, 0.17, 0.24, 0.42, 0.6, 0.78, 0.95], E = [0.21, 0.01, 0.02, 0.09, 0.05, 0.06, 0.05, 0.01];
    const nSun = Math.floor(N * 0.06);
    for (let i = 0; i < nSun; i++) { const j = i * 4; out[j] = gauss() * 0.012; out[j + 1] = gauss() * 0.012; out[j + 2] = gauss() * 0.012; out[j + 3] = 1.3; }
    for (let i = nSun; i < N; i++) {
      const k = Math.floor(r() * 8), a = A[k], e = E[k], M = r() * TAU; let Ea = M; for (let it = 0; it < 6; it++) Ea -= (Ea - e * Math.sin(Ea) - M) / (1 - e * Math.cos(Ea));
      // uniform in time (mean anomaly), so a planet's path is densest where it moves slowest
      const x = a * (Math.cos(Ea) - e), z = a * Math.sqrt(1 - e * e) * Math.sin(Ea), j = i * 4;
      out[j] = x + gauss() * 0.002; out[j + 1] = gauss() * 0.002; out[j + 2] = z + gauss() * 0.002; out[j + 3] = (r() < 0.03 ? 1.4 : 0.25 + 0.3 * r());
    }
  },
  oort(out, N, r, { dir, gauss }) {
    for (let i = 0; i < N; i++) { const d = dir(), R = 0.62 + 0.38 * r() ** 0.6, j = i * 4; out[j] = d[0] * R; out[j + 1] = d[1] * R * 0.94; out[j + 2] = d[2] * R; out[j + 3] = 0.15 + 0.45 * r(); }
    for (let i = 0; i < 30; i++) { const j = i * 4; out[j] = gauss() * 0.004; out[j + 1] = gauss() * 0.004; out[j + 2] = gauss() * 0.004; out[j + 3] = 2.2; }
  },
  nursery(out, N, r, { gauss, inBall }) {
    const C = Array.from({ length: 70 }, () => [...inBall(0.85), 0.04 + 0.2 * r() ** 2, r()]);
    for (let i = 0; i < N; i++) { const c = C[Math.floor(r() ** 1.4 * C.length)], j = i * 4; out[j] = c[0] + gauss() * c[3]; out[j + 1] = c[1] + gauss() * c[3] * 0.7; out[j + 2] = c[2] + gauss() * c[3]; out[j + 3] = 0.2 + 0.45 * r(); }
    for (let i = 0; i < 90; i++) { const c = C[i % C.length], j = i * 4; out[j] = c[0] + gauss() * 0.02; out[j + 1] = c[1] + gauss() * 0.02; out[j + 2] = c[2]; out[j + 3] = 1.6; }
  },
  neighborhood(out, N, r, { inBall, gauss }) {
    for (let i = 0; i < N; i++) { const p = inBall(1), j = i * 4, bright = r() < 0.012; out[j] = p[0]; out[j + 1] = p[1]; out[j + 2] = p[2]; out[j + 3] = bright ? 1.3 + r() : 0.05 + 0.12 * r(); }
    for (let i = 0; i < 20; i++) { const j = i * 4; out[j] = gauss() * 0.003; out[j + 1] = gauss() * 0.003; out[j + 2] = gauss() * 0.003; out[j + 3] = 2.4; } // the Sun
  },
  milkyway(out, N, r, { gauss }) { spiral(out, 0, N, r, gauss, { R: 0.95, arms: 4, pitch: 0.22, tilt: 1.05 }); },
  localgroup(out, N, r, { gauss, inBall }) {
    const a = Math.floor(N * 0.32), b = Math.floor(N * 0.42);
    spiral(out, 0, a, r, gauss, { cx: -0.38, cy: -0.05, R: 0.16, arms: 4, tilt: 1.1 });
    spiral(out, a, b, r, gauss, { cx: 0.36, cy: 0.12, cz: -0.1, R: 0.24, arms: 2, pitch: 0.18, tilt: 1.35 });
    const D = Array.from({ length: 48 }, () => inBall(0.95));
    for (let i = a + b; i < N; i++) { const d = D[Math.floor(r() * D.length)], j = i * 4, s = r() < 0.6 ? 0.015 : 0.25; out[j] = d[0] + gauss() * s; out[j + 1] = d[1] + gauss() * s; out[j + 2] = d[2] + gauss() * s; out[j + 3] = s > 0.1 ? 0.06 : 0.35 + 0.3 * r(); }
  },
  laniakea(out, N) { web(out, N, 1201, { nodes: 110, k: 3, bias: 0.55 }); },
  cosmicweb(out, N) { web(out, N, 4417, { nodes: 150, k: 3 }); },
  universe(out, N) { web(out, N, 9091, { nodes: 220, k: 3, centre: true }); },
};

// ---------- landmarks between the realms

// 2D signed-distance helpers for silhouettes (negative inside)
const sdCircle = (x, y, cx, cy, rr) => Math.hypot(x - cx, y - cy) - rr;
const sdEllipse = (x, y, cx, cy, rx, ry) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const sdBox = (x, y, cx, cy, hx, hy) => { const dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0); };
// a capsule whose radius changes from ra at a to rb at b
function sdCone(x, y, ax, ay, bx, by, ra, rb) {
  const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay;
  const t = Math.min(1, Math.max(0, (px * vx + py * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - vx * t, py - vy * t) - (ra + (rb - ra) * t);
}
// Fill a 2D silhouette with points: bright along its edge, dimmer inside, a little depth so it turns with the camera.
function fill2D(out, from, count, r, g, sdf, box, { edge = 0.012, depth = 0.025, fillB = 0.22, edgeB = 0.95, keep = () => true } = {}) {
  // the shape is rasterised once into a distance grid, then sampled: fast enough for a phone
  const [x0, x1, y0, y1] = box, G = 220, gx = (x1 - x0) / G, gy = (y1 - y0) / G, D = new Float32Array(G * G);
  for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) D[b * G + a] = sdf(x0 + (a + 0.5) * gx, y0 + (b + 0.5) * gy);
  const cells = []; for (let k = 0; k < D.length; k++) if (D[k] < 0) cells.push(k);
  let i = from, tries = 0;
  while (i < from + count && cells.length && tries++ < count * 12) {
    const k = cells[Math.floor(r() * cells.length)], x = x0 + ((k % G) + r()) * gx, y = y0 + (Math.floor(k / G) + r()) * gy, d = D[k];
    const onEdge = d > -Math.max(edge, gx);
    if (!onEdge && (r() > 0.5 || !keep(x, y))) continue;
    const j = i * 4; out[j] = x; out[j + 1] = y; out[j + 2] = g() * depth; out[j + 3] = onEdge ? edgeB * (0.7 + 0.3 * r()) : fillB * (0.5 + 0.5 * r()); i++;
  }
  for (; i < from + count; i++) { const j = i * 4; out[j] = out[j + 1] = out[j + 2] = 0; out[j + 3] = 0; }
}
// a lit sphere: brightness from a fixed light, `tex(dir)` multiplies it (craters, bands)
function litSphere(out, from, count, r, dir, R, tex = () => 1, ambient = 0.07) {
  const L = [-0.62, 0.38, 0.69];
  for (let i = from; i < from + count; i++) { const d = dir(), j = i * 4, lit = Math.max(0, d[0] * L[0] + d[1] * L[1] + d[2] * L[2]); out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = (ambient + 0.9 * lit ** 0.8) * tex(d); }
}
const dot = (out, from, count, g, x, y, z, s, b) => { for (let i = from; i < from + count; i++) { const j = i * 4; out[j] = x + g() * s; out[j + 1] = y + g() * s; out[j + 2] = z + g() * s; out[j + 3] = b; } };
const ring = (out, from, count, r, g, R, { e = 0, w = 0.002, b = 0.5, y = 0 } = {}) => { for (let i = from; i < from + count; i++) { const M = r() * TAU; let E = M; for (let k = 0; k < 5; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); const j = i * 4; out[j] = R * (Math.cos(E) - e) + g() * w; out[j + 1] = y + g() * w; out[j + 2] = R * Math.sqrt(1 - e * e) * Math.sin(E) + g() * w; out[j + 3] = b * (0.7 + 0.3 * r()); } };

Object.assign(GEN, {
  gut(out, N, r, { gauss }) {
    // a lattice of perfect symmetry, flickering: drawn as theory, not as a thing anyone has seen
    const n = 9;
    for (let i = 0; i < N; i++) {
      const j = i * 4, a = Math.floor(r() * n), b = Math.floor(r() * n), c = Math.floor(r() * n), axis = Math.floor(r() * 4), t = r();
      let x = (a / (n - 1)) * 2 - 1, y = (b / (n - 1)) * 2 - 1, z = (c / (n - 1)) * 2 - 1;
      if (axis === 0) x += (t * 2) / (n - 1); else if (axis === 1) y += (t * 2) / (n - 1); else if (axis === 2) z += (t * 2) / (n - 1);
      const fall = Math.exp(-(x * x + y * y + z * z) * 0.45);
      out[j] = x * 0.95 + gauss() * 0.004; out[j + 1] = y * 0.95 + gauss() * 0.004; out[j + 2] = z * 0.95 + gauss() * 0.004; out[j + 3] = (axis === 3 ? 1.2 : 0.5) * fall;
    }
  },
  omg(out, N, r, { gauss }) { wave(out, N, r, gauss, 1.0); },
  km3net(out, N, r, { gauss }) { wave(out, N, r, gauss, 0.8); },
  electronlimit(out, N, r, { gauss, dir }) {
    // a dashed boundary: the electron, if it has any size, lies inside it
    for (let i = 0; i < N; i++) {
      const j = i * 4; let d = dir(); while (Math.sin(Math.atan2(d[2], d[0]) * 24) < 0.2) d = dir();
      const R = 0.9 + gauss() * 0.004; out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = 0.3 + 0.3 * r();
    }
    dot(out, 0, 40, gauss, 0, 0, 0, 0.004, 2.6);
  },
  lhc(out, N, r, { gauss }) {
    // a collision: two beams meet; charged tracks curl in the detector's magnetic field
    const nb = Math.floor(N * 0.12);
    for (let i = 0; i < nb; i++) { const j = i * 4, side = r() < 0.5 ? -1 : 1; out[j] = side * (0.06 + 1.6 * r()); out[j + 1] = gauss() * 0.004; out[j + 2] = gauss() * 0.004; out[j + 3] = 0.5; }
    const T = Array.from({ length: 90 }, () => ({ a: r() * TAU, el: gauss() * 0.5, R: 0.25 + 2.5 * r() ** 2 * (r() < 0.5 ? -1 : 1), len: 0.3 + 0.9 * r(), b: 0.5 + 0.6 * r() }));
    for (let i = nb; i < N; i++) {
      const t = T[Math.floor(r() * T.length)], s = r() * t.len, j = i * 4;
      // a circle of radius R tangent to the direction a at the origin
      const ph = s / t.R, x = t.R * Math.sin(ph), y = t.R * (1 - Math.cos(ph));
      const ca = Math.cos(t.a), sa = Math.sin(t.a);
      out[j] = (x * ca - y * sa); out[j + 1] = (x * sa + y * ca); out[j + 2] = s * t.el * 0.5 + gauss() * 0.003; out[j + 3] = t.b * (1 - s / t.len * 0.6);
    }
    dot(out, 0, 30, gauss, 0, 0, 0, 0.01, 2.4);
  },
  nucleus(out, N, r, { gauss, inBall, dir }) {
    // 238 nucleons packed in a ball: the first 92 (protons) drawn brighter than the 146 neutrons
    const C = []; let tries = 0;
    while (C.length < 238 && tries++ < 60000) { const p = inBall(0.86); if (C.every((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 > 0.026)) C.push(p); }
    for (let i = 0; i < N; i++) { const k = Math.floor(r() * C.length), c = C[k], d = dir(), rr = r() < 0.8 ? 0.068 : 0.068 * Math.cbrt(r()), j = i * 4; out[j] = c[0] + d[0] * rr; out[j + 1] = c[1] + d[1] * rr; out[j + 2] = c[2] + d[2] * rr; out[j + 3] = k < 92 ? 0.95 : 0.4; }
  },
  innershell(out, N, r, { dir, gauss, inBall }) {
    // the 1s electrons of uranium: the same |psi|^2 as hydrogen's, squeezed by a charge of 92
    for (let i = 0; i < N; i++) {
      const j = i * 4, d = dir();
      if (r() < 0.9) { const rad = (-(Math.log(1 - r()) + Math.log(1 - r()) + Math.log(1 - r())) / 2) * 0.48; out[j] = d[0] * rad; out[j + 1] = d[1] * rad; out[j + 2] = d[2] * rad; out[j + 3] = 0.6 + 0.3 * r(); }
      else { const p = inBall(3.5); out[j] = p[0]; out[j + 1] = p[1]; out[j + 2] = p[2]; out[j + 3] = 0.08; } // the rest of the atom, far wider
    }
    dot(out, 0, 30, gauss, 0, 0, 0, 0.004, 2.2);
  },
  buckyball(out, N, r, { gauss }) {
    // C60: the 60 vertices of a truncated icosahedron (even permutations of three coordinate families), 90 bonds
    const p = (1 + Math.sqrt(5)) / 2, V = [];
    const fam = [[0, 1, 3 * p], [1, 2 + p, 2 * p], [p, 2, 2 * p + 1]];
    for (const f of fam) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const v = [f[0] * sx, f[1] * sy, f[2] * sz];
      for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) { const w = [v[a], v[b], v[c]]; if (!V.some((q) => q[0] === w[0] && q[1] === w[1] && q[2] === w[2])) V.push(w); }
    }
    const k = 0.7 / Math.hypot(...V[0]), P = V.map((v) => v.map((c) => c * k)), E = [];
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) if (Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]) < 2.05 * k) E.push([a, b]);
    const na = Math.floor(N * 0.35);
    for (let i = 0; i < na; i++) { const v = P[i % P.length], j = i * 4; out[j] = v[0] + gauss() * 0.02; out[j + 1] = v[1] + gauss() * 0.02; out[j + 2] = v[2] + gauss() * 0.02; out[j + 3] = 1.0; }
    for (let i = na; i < N; i++) { const [a, b] = E[Math.floor(r() * E.length)], t = r(), j = i * 4; for (let c = 0; c < 3; c++) out[j + c] = P[a][c] + (P[b][c] - P[a][c]) * t + gauss() * 0.006; out[j + 3] = 0.35; }
  },
  ribosome(out, N, r, { gauss, inBall }) {
    const big = Array.from({ length: 34 }, () => { const p = inBall(0.42); return [p[0], p[1] * 0.85 + 0.2, p[2], 0.09 + 0.07 * r()]; });
    const small = Array.from({ length: 22 }, () => { const p = inBall(0.36); return [p[0] * 1.1, p[1] * 0.55 - 0.38, p[2], 0.07 + 0.06 * r()]; });
    const nb = Math.floor(N * 0.8);
    for (let i = 0; i < nb; i++) { const S = r() < 0.6 ? big : small, b = S[Math.floor(r() * S.length)], j = i * 4; out[j] = b[0] + gauss() * b[3]; out[j + 1] = b[1] + gauss() * b[3]; out[j + 2] = b[2] + gauss() * b[3]; out[j + 3] = 0.3 + 0.3 * r(); }
    for (let i = nb; i < N; i++) {
      const j = i * 4, t = r();
      if (r() < 0.55) { const x = t * 2.4 - 1.2; out[j] = x; out[j + 1] = -0.18 + Math.sin(x * 9) * 0.03; out[j + 2] = 0.05 + gauss() * 0.01; out[j + 3] = 1.1; } // the message being read
      else { out[j] = Math.sin(t * 14) * 0.08 * t; out[j + 1] = 0.55 + t * 0.5; out[j + 2] = Math.cos(t * 11) * 0.08 * t; out[j + 3] = 0.8; } // the new protein, leaving
    }
  },
  virus(out, N, r, { gauss, dir }) {
    const S = 44, ga = Math.PI * (3 - Math.sqrt(5));
    const spikes = Array.from({ length: S }, (_, k) => { const y = 1 - (2 * (k + 0.5)) / S, rr = Math.sqrt(1 - y * y), a = k * ga; return [Math.cos(a) * rr, y, Math.sin(a) * rr]; });
    const ns = Math.floor(N * 0.4);
    for (let i = 0; i < ns; i++) { const d = dir(), R = 0.6 + gauss() * 0.004, j = i * 4; out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = 0.25 + 0.2 * r(); }
    for (let i = ns; i < N; i++) {
      const s = spikes[Math.floor(r() * S)], j = i * 4, head = r() < 0.5, R = head ? 0.86 : 0.6 + r() * 0.24, w = head ? 0.045 : 0.012;
      out[j] = s[0] * R + gauss() * w; out[j + 1] = s[1] * R + gauss() * w; out[j + 2] = s[2] * R + gauss() * w; out[j + 3] = head ? 1.3 : 0.7;
    }
  },
  bacterium(out, N, r, { gauss, dir }) {
    const nb = Math.floor(N * 0.75), L = 0.62, R = 0.26;
    for (let i = 0; i < nb; i++) {
      const j = i * 4, t = r() * (2 * L + 2 * R) - L - R; let x, y, z;
      if (Math.abs(t) <= L) { const a = r() * TAU; x = t; y = Math.cos(a) * R; z = Math.sin(a) * R; }
      else { const d = dir(), c = t > 0 ? L : -L; if (Math.sign(d[0]) !== Math.sign(t)) d[0] = -d[0]; x = c + d[0] * R; y = d[1] * R; z = d[2] * R; }
      out[j] = x; out[j + 1] = y + gauss() * 0.004; out[j + 2] = z + gauss() * 0.004; out[j + 3] = 0.35 + 0.4 * Math.max(0, -y / R + 0.6) * r();
    }
    const F = Array.from({ length: 7 }, () => [r() * TAU, 0.5 + 0.5 * r()]);
    for (let i = nb; i < N; i++) { const [a, len] = F[Math.floor(r() * F.length)], t = r(), j = i * 4, ox = Math.cos(a) * R * 0.8, oy = Math.sin(a) * R * 0.8; out[j] = L + R * 0.6 + t * len; out[j + 1] = oy + Math.sin(t * 22 + a) * 0.05 * t + oy * t; out[j + 2] = ox + Math.cos(t * 22 + a) * 0.05 * t; out[j + 3] = 0.45; }
  },
  hair(out, N, r, { gauss }) {
    // a hair end-on to the light, its surface tiled with overlapping cuticle scales
    for (let i = 0; i < N; i++) {
      const j = i * 4, y = r() * 6 - 3, a = r() * TAU, scale = ((y * 3.2 + Math.sin(a * 3) * 0.15) % 1 + 1) % 1, R = 0.92 + 0.08 * scale;
      const lit = Math.max(0, Math.cos(a - 0.9));
      out[j] = Math.cos(a) * R; out[j + 1] = y; out[j + 2] = Math.sin(a) * R; out[j + 3] = (0.1 + 0.8 * lit) * (scale > 0.88 ? 1.6 : 0.7);
    }
  },
  snowflake(out, N, r, { gauss }) {
    const segs = [];
    for (let k = 0; k < 6; k++) {
      const a = (k * TAU) / 6, ca = Math.cos(a), sa = Math.sin(a);
      segs.push([0, 0, 0, ca * 0.95, sa * 0.95, 0, 2]);
      for (let s = 1; s <= 6; s++) {
        const d = s * 0.13, len = 0.32 * (1 - s / 7.5);
        for (const sg of [-1, 1]) { const b = a + sg * Math.PI / 3; segs.push([ca * d, sa * d, 0, ca * d + Math.cos(b) * len, sa * d + Math.sin(b) * len, 0, 1]); }
      }
    }
    for (let k = 0; k < 6; k++) { const a0 = (k * TAU) / 6, a1 = ((k + 1) * TAU) / 6; segs.push([Math.cos(a0) * 0.16, Math.sin(a0) * 0.16, 0, Math.cos(a1) * 0.16, Math.sin(a1) * 0.16, 0, 1]); }
    alongSegments(out, 0, N, segs, 0.008, r, gauss, () => 0.5 + 0.5 * r());
  },
  bee(out, N, r, { gauss }) {
    const sdf = (x, y) => Math.min(
      sdCircle(x, y, -0.78, 0.05, 0.16), sdCircle(x, y, -0.45, 0.06, 0.22), sdEllipse(x, y, 0.22, -0.02, 0.5, 0.27),
      sdEllipse(x, y, -0.25, 0.42, 0.42, 0.15), sdEllipse(x, y, -0.05, 0.3, 0.3, 0.1),
      sdCone(x, y, -0.88, 0.15, -1.0, 0.45, 0.012, 0.01), sdCone(x, y, -0.5, -0.12, -0.6, -0.5, 0.02, 0.012), sdCone(x, y, -0.4, -0.12, -0.35, -0.52, 0.02, 0.012), sdCone(x, y, -0.3, -0.12, -0.1, -0.48, 0.02, 0.012));
    const nb = Math.floor(N * 0.9);
    fill2D(out, 0, nb, r, gauss, sdf, [-1.05, 0.8, -0.6, 0.65], { depth: 0.08, keep: (x, y) => !(x > -0.25 && Math.sin(x * 24) > 0.2 && y < 0.25) || r() < 0.25 });
    for (let i = nb; i < N; i++) { const j = i * 4; out[j] = 0.22 + (r() * 2 - 1) * 0.45; out[j + 1] = -0.02 + gauss() * 0.12; out[j + 2] = gauss() * 0.05; out[j + 3] = Math.sin(out[j] * 24) > 0.2 ? 0.1 : 0.9; }
  },
  hand(out, N, r, { gauss }) {
    const F = [[-0.27, 0.2, -0.33, 0.68], [-0.09, 0.24, -0.1, 0.84], [0.09, 0.23, 0.12, 0.8], [0.26, 0.18, 0.33, 0.6]];
    const sdf = (x, y) => Math.min(
      sdBox(x, y, 0, -0.18, 0.31, 0.34) - 0.06, sdBox(x, y, 0.0, -0.75, 0.2, 0.25) - 0.04,
      ...F.map(([ax, ay, bx, by]) => sdCone(x, y, ax, ay, bx, by, 0.082, 0.068)),
      sdCone(x, y, 0.3, -0.3, 0.62, 0.1, 0.1, 0.075));
    fill2D(out, 0, N, r, gauss, sdf, [-0.5, 0.75, -1.0, 0.95], { edge: 0.014, depth: 0.04, fillB: 0.16, edgeB: 1.0 });
  },
  whale(out, N, r, { gauss }) {
    const sdf = (x, y) => Math.min(
      sdCone(x, y, -0.88, -0.02, 0.62, 0.02, 0.17, 0.045),
      sdEllipse(x, y, -0.86, -0.05, 0.1, 0.12),
      sdCone(x, y, 0.62, 0.02, 0.86, 0.16, 0.04, 0.012), sdCone(x, y, 0.62, 0.02, 0.86, -0.1, 0.04, 0.012),
      sdCone(x, y, -0.42, -0.12, -0.25, -0.3, 0.05, 0.015), sdCone(x, y, 0.35, 0.06, 0.42, 0.13, 0.03, 0.006));
    fill2D(out, 0, N, r, gauss, sdf, [-1.0, 0.92, -0.35, 0.3], { depth: 0.09, fillB: 0.25 });
  },
  sequoia(out, N, r, { gauss }) {
    const C = Array.from({ length: 26 }, (_, k) => { const y = -0.25 + (k / 25) * 1.2; const w = 0.26 * (1 - (k / 25) * 0.7); return [(r() * 2 - 1) * w, y + gauss() * 0.04, 0.09 + 0.08 * r() * (1 - k / 30)]; });
    const sdf = (x, y) => Math.min(sdCone(x, y, 0, -1, 0, 0.9, 0.1, 0.02), ...C.map(([cx, cy, cr]) => sdCircle(x, y, cx, cy, cr)));
    fill2D(out, 0, N, r, gauss, sdf, [-0.45, 0.45, -1, 1], { depth: 0.12, fillB: 0.3, keep: (x, y) => y > -0.3 || Math.abs(x) < 0.12 });
  },
  eiffel(out, N, r, { gauss }) {
    const half = (y) => 0.012 + 0.43 * Math.pow(Math.max(0, (0.82 - y) / 1.82), 2.3);
    const sdf = (x, y) => {
      if (y < -1 || y > 1) return 1;
      if (y > 0.82) return Math.abs(x) - 0.006;
      let d = Math.abs(x) - half(y);
      const arch = sdEllipse(x, y, 0, -1, 0.24, 0.3); if (y < -0.7) d = Math.max(d, -arch);
      return d;
    };
    const keep = (x, y) => { const k = 26; return ((x + y) * k % 1 + 1) % 1 < 0.14 || ((x - y) * k % 1 + 1) % 1 < 0.14 || Math.abs(y + 0.6) < 0.012 || Math.abs(y - 0.05) < 0.01; };
    fill2D(out, 0, N, r, gauss, sdf, [-0.5, 0.5, -1, 1], { edge: 0.01, depth: 0.03, fillB: 0.55, keep });
  },
  everest(out, N, r, { gauss }) {
    // a massif: ridged relief rising to one summit, lit from the left, snow above a line
    const h = (x, z) => { const base = Math.exp(-(x * x * 2.2 + z * z * 4)); let rid = 0, f = 1, a = 0.5; for (let o = 0; o < 4; o++) { rid += a * (1 - Math.abs(Math.sin(x * 4 * f + o * 1.7 + z * 2))); f *= 2.1; a *= 0.5; } return -0.7 + 1.7 * base * (0.8 + 0.25 * rid); };
    for (let i = 0; i < N; i++) {
      const j = i * 4, x = (r() * 2 - 1) * 1.35, z = (r() * 2 - 1) * 0.7, y = Math.min(1, h(x, z)), e = 0.015;
      const slope = (h(x - e, z) - h(x + e, z)) / (2 * e);
      out[j] = x; out[j + 1] = y; out[j + 2] = z * 0.6; out[j + 3] = (y > 0.15 ? 0.95 : 0.35) * Math.min(1.2, Math.max(0.15, 0.55 + slope * 0.35));
    }
  },
  manhattan(out, N, r, { gauss }) {
    // the 1811 grid on a long island, turned about 29 degrees like the city's own "north"
    const rot = 0.5, cs = Math.cos(rot), sn = Math.sin(rot);
    const inIsland = (u, v) => Math.abs(u) < 0.16 * Math.sqrt(Math.max(0, 1 - ((v - 0.05) / 1.02) ** 4)) * (v < -0.6 ? 0.75 : 1);
    const park = (u, v) => v > 0.12 && v < 0.36 && Math.abs(u + 0.01) < 0.038;
    let i = 0, tries = 0;
    while (i < N && tries++ < N * 80) {
      const u = (r() * 2 - 1) * 0.2, v = r() * 2.1 - 1;
      if (!inIsland(u, v)) continue;
      const ave = ((u * 26) % 1 + 1) % 1 < 0.12, st = ((v * 75) % 1 + 1) % 1 < 0.14, broadway = Math.abs(u - (0.1 - (v + 1) * 0.08)) < 0.004;
      if (park(u, v)) { if (r() > 0.04) continue; }
      else if (!ave && !st && !broadway) continue;
      const j = i * 4; out[j] = u * cs - v * sn; out[j + 1] = u * sn + v * cs; out[j + 2] = gauss() * 0.01; out[j + 3] = (ave || broadway ? 0.8 : 0.45) * (0.6 + 0.4 * r()); i++;
    }
    for (; i < N; i++) out[i * 4 + 3] = 0;
  },
  hurricane(out, N, r, { gauss }) {
    for (let i = 0; i < N; i++) {
      const j = i * 4, arm = Math.floor(r() * 3), rr = 0.1 + 0.9 * Math.sqrt(r());
      const th = Math.log(rr / 0.1) / Math.tan(0.32) + (arm * TAU) / 3 + gauss() * 0.35 * rr;
      const wall = r() < 0.15; const R = wall ? 0.1 + Math.abs(gauss()) * 0.02 : rr; const T = wall ? r() * TAU : th;
      out[j] = Math.cos(T) * R; out[j + 1] = gauss() * 0.015; out[j + 2] = Math.sin(T) * R; out[j + 3] = (wall ? 1.0 : 0.25 + 0.5 * (1 - rr)) * (0.6 + 0.4 * r());
    }
  },
  moon(out, N, r, { dir }) {
    const K = Array.from({ length: 70 }, () => [...dir(), 0.03 + 0.14 * r() ** 2]), M = Array.from({ length: 7 }, () => { const d = dir(); if (d[2] < 0) d[2] = -d[2]; return [...d, 0.25 + 0.2 * r()]; });
    const near = (d, c) => Math.acos(Math.min(1, d[0] * c[0] + d[1] * c[1] + d[2] * c[2])) < c[3];
    litSphere(out, 0, N, r, dir, 0.95, (d) => (M.some((c) => near(d, c)) ? 0.55 : 1) * (K.some((c) => near(d, c)) ? 0.7 : 1));
  },
  jupiter(out, N, r, { dir }) {
    litSphere(out, 0, N, r, dir, 0.95, (d) => { const lat = Math.asin(d[1]); const spot = Math.hypot(lat + 0.38, Math.atan2(d[2], d[0]) - 1.2) < 0.18 ? 1.5 : 1; return (0.65 + 0.35 * Math.sin(lat * 13 + Math.sin(d[0] * 5) * 0.4)) * spot; }, 0.05);
  },
  earthmoon(out, N, r, { gauss, dir }) {
    const ne = Math.floor(N * 0.3);
    litSphere(out, 0, ne, r, dir, 0.0166, () => 1.3, 0.3);
    ring(out, ne, N - ne - 60, r, gauss, 1, { e: 0.055, w: 0.002, b: 0.35 });
    dot(out, N - 60, 60, gauss, 0.94, 0, 0.3, 0.004, 1.4);
  },
  sun(out, N, r, { dir, gauss }) {
    const nc = Math.floor(N * 0.12);
    for (let i = 0; i < N - nc; i++) { const d = dir(), j = i * 4, g2 = 0.75 + 0.25 * Math.sin(d[0] * 40) * Math.sin(d[1] * 40) * Math.sin(d[2] * 40); out[j] = d[0] * 0.95; out[j + 1] = d[1] * 0.95; out[j + 2] = d[2] * 0.95; out[j + 3] = (0.55 + 0.45 * Math.max(0, d[2])) * g2; }
    for (let i = N - nc; i < N; i++) { const d = dir(), R = 0.97 + Math.abs(gauss()) * 0.25, j = i * 4; out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = 0.2 * Math.exp(-(R - 0.97) * 6); }
  },
  earthorbit(out, N, r, { gauss }) {
    const P = [[0.387, 0.206, 0.25], [0.723, 0.007, 0.3], [1.0, 0.017, 0.55], [1.524, 0.093, 0.25]];
    const ns = 50; dot(out, 0, ns, gauss, 0, 0, 0, 0.006, 2.4);
    for (let i = ns; i < N; i++) { const [a, e, b] = P[Math.floor(r() * P.length)]; ring(out, i, 1, r, gauss, a, { e, w: 0.0015, b }); }
    dot(out, ns, 40, gauss, 0.983, 0, 0, 0.004, 1.6); // Earth
  },
  heliosphere(out, N, r, { gauss, dir }) {
    const nv = Math.floor(N * 0.04);
    for (let i = 0; i < N - nv; i++) {
      const d = dir(), j = i * 4, R = 0.62 * (1 + 0.75 * Math.max(0, d[0]) ** 1.5) + gauss() * 0.012, inner = r() < 0.35, k = inner ? 0.62 : 1;
      out[j] = d[0] * R * k * (d[0] > 0 ? 1.8 : 1) - 0.3; out[j + 1] = d[1] * R * k; out[j + 2] = d[2] * R * k; out[j + 3] = inner ? 0.18 : 0.35 + 0.2 * r();
    }
    for (let i = N - nv; i < N; i++) { const t = r(), j = i * 4; out[j] = -0.3 - t * 0.55; out[j + 1] = t * 0.16; out[j + 2] = -t * 0.1; out[j + 3] = 0.9; } // Voyager 1's path
    dot(out, 0, 30, gauss, -0.3, 0, 0, 0.004, 2.4);
  },
  lightyear(out, N, r, { gauss }) {
    const nt = Math.floor(N * 0.08);
    for (let i = 0; i < N - nt; i++) { const x = r() * 2 - 1, j = i * 4; out[j] = x; out[j + 1] = gauss() * 0.003; out[j + 2] = gauss() * 0.003; out[j + 3] = 0.45 + 0.4 * (1 - (x + 1) / 2); }
    for (let i = N - nt; i < N; i++) { const m = 1 + Math.floor(r() * 11), j = i * 4; out[j] = -1 + (m * 2) / 12 + gauss() * 0.002; out[j + 1] = (r() * 2 - 1) * 0.03; out[j + 2] = 0; out[j + 3] = 0.6; } // the months
    dot(out, 0, 40, gauss, -1, 0, 0, 0.006, 2.2);
  },
  globular(out, N, r, { dir }) {
    for (let i = 0; i < N; i++) { const u = Math.max(1e-6, r()), R = Math.min(1, 0.12 / Math.sqrt(u ** (-2 / 3) - 1 + 1e-9)), d = dir(), j = i * 4; out[j] = d[0] * R; out[j + 1] = d[1] * R; out[j + 2] = d[2] * R; out[j + 3] = r() < 0.02 ? 1.4 : 0.3 + 0.4 * r(); }
  },
  lmc(out, N, r, { gauss, inBall }) {
    const nbar = Math.floor(N * 0.4), C = Array.from({ length: 30 }, () => { const p = inBall(0.8); return [p[0], p[1] * 0.5, p[2] * 0.3, 0.03 + 0.07 * r()]; });
    for (let i = 0; i < nbar; i++) { const j = i * 4; out[j] = gauss() * 0.42 - 0.1; out[j + 1] = gauss() * 0.1 + out[j] * 0.15; out[j + 2] = gauss() * 0.05; out[j + 3] = 0.45 + 0.3 * r(); }
    for (let i = nbar; i < N; i++) { const c = C[Math.floor(r() * C.length)], j = i * 4; out[j] = c[0] + gauss() * c[3]; out[j + 1] = c[1] + gauss() * c[3]; out[j + 2] = c[2] + gauss() * c[3]; out[j + 3] = 0.25 + 0.4 * r(); }
    dot(out, nbar, 60, gauss, 0.35, 0.22, 0, 0.02, 1.6); // the Tarantula Nebula, a bright knot of new stars
  },
  andromeda(out, N, r, { gauss }) {
    const a = Math.floor(N * 0.42), b = Math.floor(N * 0.5);
    spiral(out, 0, a, r, gauss, { cx: -0.96, R: 0.045, arms: 4, tilt: 1.15 });
    spiral(out, a, b, r, gauss, { cx: 0.96, cy: 0.04, R: 0.1, arms: 2, pitch: 0.18, tilt: 1.32 });
    for (let i = a + b; i < N; i++) { const t = r(), j = i * 4; out[j] = -0.92 + t * 1.84; out[j + 1] = 0.02 * t; out[j + 2] = 0; out[j + 3] = Math.sin(t * 90) > 0.6 ? 0.25 : 0; }
  },
  coma(out, N, r, { gauss, dir }) {
    const G = Array.from({ length: 1100 }, (_, k) => { const R = k < 2 ? 0.03 : 0.85 * Math.min(1, 0.18 / Math.sqrt(Math.max(1e-4, r()) ** (-2 / 1.5) - 1 + 1e-6)), d = dir(); return [d[0] * R + (k === 1 ? 0.06 : 0), d[1] * R, d[2] * R, k < 2 ? 0.03 : 0.004 + 0.006 * r(), k < 2 ? 1.2 : 0.6]; });
    for (let i = 0; i < N; i++) { const g = G[i < 4000 ? i % 2 : Math.floor(r() * G.length)], j = i * 4; out[j] = g[0] + gauss() * g[3]; out[j + 1] = g[1] + gauss() * g[3]; out[j + 2] = g[2] + gauss() * g[3]; out[j + 3] = g[4] * (0.5 + 0.5 * r()); }
  },
  hercules(out, N) {
    web(out, N, 7717, { nodes: 160, k: 3 });
    for (let i = 0; i < N; i++) { const j = i * 4; out[j + 1] *= 0.22; out[j + 2] *= 0.35; }
  },
});

function wave(out, N, r, gauss, b) {
  // a quantum of light-speed matter, drawn as its wavelength: radius 1 is half a wavelength
  for (let i = 0; i < N; i++) {
    const j = i * 4, x = (r() * 2 - 1) * 3.2, env = Math.exp(-(x * x) / 4.5), ph = x * Math.PI;
    if (r() < 0.8) { out[j] = x; out[j + 1] = Math.sin(ph) * 0.55 * env + gauss() * 0.01; out[j + 2] = Math.cos(ph) * 0.18 * env + gauss() * 0.01; out[j + 3] = b * (0.3 + 0.7 * env); }
    else { out[j] = x; out[j + 1] = gauss() * 0.004; out[j + 2] = 0; out[j + 3] = 0.2 * env; }
  }
  dot(out, 0, 40, gauss, 0, 0, 0, 0.01, 2.4);
}

// How each structure moves (read by the shader). 0 still, 1 flicker, 2 flow, 3 orbit, 4 heartbeat, 5 galactic spin.
export const MOTION = { gut: 1, omg: 1, km3net: 1, electronlimit: 0, lhc: 1, nucleus: 0, innershell: 1, buckyball: 0, ribosome: 0, virus: 0, bacterium: 0, hair: 0, snowflake: 0, bee: 0, hand: 0, whale: 0, sequoia: 0, eiffel: 0, everest: 0, manhattan: 0, hurricane: 5, moon: 0, jupiter: 0, earthmoon: 3, sun: 1, earthorbit: 3, heliosphere: 0, lightyear: 0, globular: 0, lmc: 0, andromeda: 0, coma: 0, hercules: 0, planck: 1, neutrino: 2, quarks: 1, electron: 1, helix: 0, machinery: 0, cell: 0, neural: 0, vessel: 4, horizon: 0, solar: 3, oort: 0, nursery: 0, neighborhood: 0, milkyway: 5, localgroup: 5, laniakea: 0, cosmicweb: 0, universe: 0 };
// Tints in linear-ish RGB: Bone by default, warmer for living matter, cooler for the very small and very large.
export const TINT = { gut: [0.82, 0.8, 1.0], omg: [1.0, 0.95, 0.85], km3net: [0.75, 0.85, 1.0], electronlimit: [0.72, 0.84, 1.0], lhc: [1.0, 0.9, 0.75], nucleus: [1.0, 0.8, 0.65], innershell: [0.72, 0.84, 1.0], buckyball: [0.9, 0.92, 0.95], ribosome: [0.95, 0.9, 0.85], virus: [1.0, 0.82, 0.78], bacterium: [0.85, 0.95, 0.8], hair: [1.0, 0.88, 0.72], snowflake: [0.85, 0.93, 1.0], bee: [1.0, 0.82, 0.45], hand: [1.0, 0.82, 0.7], whale: [0.7, 0.82, 1.0], sequoia: [0.85, 0.95, 0.75], eiffel: [1.0, 0.86, 0.66], everest: [0.9, 0.94, 1.0], manhattan: [1.0, 0.84, 0.55], hurricane: [0.9, 0.95, 1.0], moon: [0.92, 0.92, 0.9], jupiter: [1.0, 0.85, 0.68], earthmoon: [0.8, 0.88, 1.0], sun: [1.0, 0.8, 0.5], earthorbit: [1.0, 0.92, 0.78], heliosphere: [0.8, 0.88, 1.0], lightyear: [1.0, 0.97, 0.88], globular: [1.0, 0.93, 0.8], lmc: [0.95, 0.9, 1.0], andromeda: [0.98, 0.93, 0.86], coma: [1.0, 0.9, 0.75], hercules: [0.88, 0.9, 1.0], planck: [0.86, 0.9, 1.0], neutrino: [0.8, 0.86, 1.0], quarks: [1.0, 0.86, 0.74], electron: [0.72, 0.84, 1.0], helix: [0.92, 0.94, 1.0], machinery: [0.8, 0.86, 1.0], cell: [0.96, 0.93, 0.86], neural: [0.92, 0.94, 1.0], vessel: [1.0, 0.8, 0.66], horizon: [0.76, 0.86, 1.0], solar: [1.0, 0.92, 0.78], oort: [0.86, 0.9, 1.0], nursery: [1.0, 0.82, 0.86], neighborhood: [0.96, 0.95, 0.92], milkyway: [1.0, 0.93, 0.82], localgroup: [0.96, 0.94, 0.9], laniakea: [0.88, 0.9, 1.0], cosmicweb: [0.92, 0.92, 0.96], universe: [0.95, 0.93, 0.9] };
export const ACCENT = { machinery: [1.0, 0.55, 0.25] }; // otherwise Signal
// Brightness gain for structures whose points spread over large areas (lit surfaces, pillars, faint lattices).
export const GAIN = { gut: 2.4, nucleus: 1.5, virus: 1.4, hair: 2.6, moon: 2.3, sun: 2.0, jupiter: 2.1, everest: 1.8, horizon: 1.4, earthmoon: 1.3, heliosphere: 1.3 };

export function makeFormation(id, N) {
  const out = new Float32Array(N * 4), r = rng([...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261));
  GEN[id](out, N, r, tools(r));
  // shuffle in place so any prefix of the buffer is a fair sample (the governor draws fewer points on slow devices)
  const s = rng(7);
  for (let i = N - 1; i > 0; i--) { const k = Math.floor(s() * (i + 1)); for (let c = 0; c < 4; c++) { const t = out[i * 4 + c]; out[i * 4 + c] = out[k * 4 + c]; out[k * 4 + c] = t; } }
  return out;
}

// In a worker, formations are generated off the main thread, so scrolling never waits on them.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = (ev) => { const { id, N } = ev.data; const a = makeFormation(id, N); self.postMessage({ id, a }, [a.buffer]); };
}
