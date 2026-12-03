// Spatial Sculpture Stage behind "Five things that are true":
// Synthesizes Prototype C's scroll-stirred point vortex with Prototype B's switchable
// spatial sculptures (Vortex / Wormhole / Double Helix). Coloured by the front card's
// Display P3 palette, blending continuously as the orbital deck turns.
// Canvas 2D at half resolution; sleeps off-screen, freezes cleanly in Calm or slow frames.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

export function createVortex(canvas, palettes) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  let w = 1, h = 1, raf = 0, last = 0, running = false, stir = 0, p = 0, t = 0, frozen = false;
  let mode = 'vortex'; // 'vortex' | 'wormhole' | 'helix'
  const gov = { avg: 1 / 60, n: 0 };
  const N = 1100, P = [];
  let rMax = 1, rMin = 1;

  function seed(q) {
    q.r = rMax * (0.42 + Math.random() * 0.58);
    q.a = Math.random() * TAU;
    q.z = Math.random(); // depth / phase parameter for wormhole & helix
    q.strand = Math.random() < 0.5 ? 0 : 1;
    q.s = Math.random() < 0.16 ? 2 : Math.random() < 0.52 ? 1 : 0;
    q.b = 0.35 + Math.random() * 0.65;
    q.px = null;
    q.py = null;
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width / 2));
    h = Math.max(1, Math.round(r.height / 2));
    canvas.width = w;
    canvas.height = h;
    rMax = Math.hypot(w, h) * 0.55;
    rMin = Math.min(w, h) * 0.024;
    P.length = 0;
    for (let i = 0; i < N; i++) {
      const q = {};
      seed(q);
      q.r = rMin + Math.random() * (rMax - rMin);
      P.push(q);
    }
  }

  function colours() {
    const i = clamp(Math.floor(p), 0, palettes.length - 1);
    const j = clamp(i + 1, 0, palettes.length - 1);
    const k = p - i;
    return [0, 1, 2].map((s) =>
      palettes[i][s].map((v, n) => Math.round(lerp(v, palettes[j][s][n], k))).join(',')
    );
  }

  function stepVortex(dt, cols) {
    const cx = w * 0.5, cy = h * 0.6;
    const G = (2600 + stir * 9200) * (w / 700), Q = 900 * (w / 700), tilt = 0.36;
    for (let s = 0; s < 3; s++) {
      ctx.strokeStyle = `rgb(${cols[s]})`;
      ctx.lineWidth = s === 2 ? 1.45 : 1;
      ctx.beginPath();
      for (const q of P) {
        if (q.s !== s) continue;
        const r = q.r;
        q.a += (G / (r * r + 40)) * dt;
        q.r -= (Q / r) * dt;
        if (q.r < rMin) { seed(q); continue; }
        const x = cx + Math.cos(q.a) * q.r;
        const y = cy + Math.sin(q.a) * q.r * tilt;
        if (q.px !== null) { ctx.moveTo(q.px, q.py); ctx.lineTo(x, y); }
        q.px = x; q.py = y;
      }
      ctx.globalAlpha = s === 2 ? 0.92 : 0.56;
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rMax * 0.24);
    g.addColorStop(0, `rgba(${cols[2]},0.24)`);
    g.addColorStop(0.45, `rgba(${cols[0]},0.07)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(cx - rMax * 0.24, cy - rMax * 0.24 * tilt * 2, rMax * 0.48, rMax * 0.48 * tilt * 2);
  }

  function stepWormhole(dt, cols) {
    const cx = w * 0.5, cy = h * 0.54;
    const speed = 0.28 + stir * 0.65;
    const swirl = 0.75 + stir * 1.4;
    const maxR = Math.min(w, h) * 0.62;
    for (let s = 0; s < 3; s++) {
      ctx.strokeStyle = `rgb(${cols[s]})`;
      ctx.lineWidth = s === 2 ? 1.55 : 1.05;
      ctx.beginPath();
      for (const q of P) {
        if (q.s !== s) continue;
        q.z -= speed * (0.45 + q.b * 0.85) * dt;
        q.a += (swirl / (0.2 + q.z * 1.4)) * dt;
        if (q.z <= 0.03) {
          q.z = 1;
          q.a = Math.random() * TAU;
          q.px = null;
          continue;
        }
        const depth = Math.pow(q.z, 1.35);
        const rad = maxR * (0.08 + depth * 1.05);
        const warp = 1 + 0.14 * Math.sin(q.a * 3 + t * 1.2);
        const x = cx + Math.cos(q.a) * rad * warp;
        const y = cy + Math.sin(q.a) * rad * 0.68;
        if (q.px !== null) { ctx.moveTo(q.px, q.py); ctx.lineTo(x, y); }
        q.px = x; q.py = y;
      }
      ctx.globalAlpha = s === 2 ? 0.9 : 0.52;
      ctx.stroke();
    }
    // Plasma veil ring
    const g = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR * 0.42);
    g.addColorStop(0, `rgba(${cols[2]},0.3)`);
    g.addColorStop(0.35, `rgba(${cols[1]},0.11)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.42, 0, TAU);
    ctx.fill();
  }

  function stepHelix(dt, cols) {
    const cx = w * 0.5, cy = h * 0.54;
    const spanX = w * 0.84;
    const ampY = h * 0.24;
    const rot = t * (0.9 + stir * 0.9);
    for (let s = 0; s < 3; s++) {
      ctx.strokeStyle = `rgb(${cols[s]})`;
      ctx.lineWidth = s === 2 ? 1.55 : 1.05;
      ctx.beginPath();
      for (const q of P) {
        if (q.s !== s) continue;
        q.z = (q.z + dt * (0.12 + stir * 0.28) * (0.6 + q.b * 0.6)) % 1;
        if (q.z < 0.02) { q.px = null; continue; }
        const u = q.z;
        const phase = u * TAU * 2.4 + rot + q.strand * Math.PI;
        const depth = Math.cos(phase);
        const x = (cx - spanX * 0.5) + u * spanX;
        const spread = (q.b - 0.5) * 18;
        const y = cy + Math.sin(phase) * ampY * (0.72 + 0.28 * depth) + spread;
        if (q.px !== null && Math.abs(x - q.px) < spanX * 0.2) {
          ctx.moveTo(q.px, q.py);
          ctx.lineTo(x, y);
        }
        q.px = x; q.py = y;
      }
      ctx.globalAlpha = s === 2 ? 0.9 : 0.54;
      ctx.stroke();
    }
    // Luminous helical rungs
    ctx.strokeStyle = `rgba(${cols[2]},0.18)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k <= 18; k++) {
      const u = k / 18;
      const ph = u * TAU * 2.4 + rot;
      const x = (cx - spanX * 0.5) + u * spanX;
      const y1 = cy + Math.sin(ph) * ampY;
      const y2 = cy + Math.sin(ph + Math.PI) * ampY;
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
    }
    ctx.globalAlpha = 0.7;
    ctx.stroke();
  }

  function step(dt) {
    stir *= Math.pow(0.25, dt);
    t += dt;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${clamp(dt * 6.5, 0.08, 0.56)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const cols = colours();
    if (mode === 'wormhole') stepWormhole(dt, cols);
    else if (mode === 'helix') stepHelix(dt, cols);
    else stepVortex(dt, cols);
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    gov.avg += (dt - gov.avg) * 0.03;
    gov.n++;
    if (gov.n > 120 && gov.avg > 0.026) {
      frozen = true;
      running = false;
      console.info('[vortex] slow frames: holding still');
      return;
    }
    step(dt);
    raf = requestAnimationFrame(tick);
  }

  resize();

  return {
    resize() {
      resize();
      if (!running) for (let k = 0; k < 36; k++) step(1 / 30);
    },
    setMode(next) {
      if (next === mode) return;
      mode = next;
      ctx.clearRect(0, 0, w, h);
      for (const q of P) { q.px = null; q.py = null; }
      if (!running) for (let k = 0; k < 36; k++) step(1 / 30);
    },
    get mode() { return mode; },
    set(progress, vel) {
      const was = p;
      p = clamp(progress, 0, palettes.length - 1);
      stir = Math.min(3, stir + Math.abs(vel) * 0.65);
      if (frozen && Math.abs(p - was) > 0.02) {
        for (let k = 0; k < 6; k++) step(1 / 30);
      }
    },
    run(on) {
      if (frozen) on = false;
      if (on === running) return;
      running = on;
      if (on) {
        last = 0;
        raf = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    still() {
      ctx.clearRect(0, 0, w, h);
      for (const q of P) { q.px = null; q.py = null; }
      for (let k = 0; k < 38; k++) step(1 / 30);
    },
  };
}
