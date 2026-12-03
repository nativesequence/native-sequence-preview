// Interactive Matter Finale (from Prototype A's Off-Main-Thread PIC/FLIP Fluid Worker)
// Re-themed in Things Unimagined's Aperture palette (Void + Signal, Bone, Rose, Cyan, Violet).
// Runs physics completely off the UI thread via ./flip-worker.js using zero-copy Transferable buffers.
// Sleeps automatically when scrolled off-screen and renders a serene still composition in Calm mode.

const PALETTE = [
  '#C7DA58', // Signal
  '#F1EEE7', // Bone
  '#6CE0D0', // Teal
  '#8B9BFF', // Luminous Indigo
  '#FF8A9E', // Warm Rose
  '#FFCA7A', // Solar Gold
];

export function createMatterFinale(section, { calm }) {
  if (!section) return;
  const canvas = section.querySelector('#matter-canvas');
  const countEl = section.querySelector('#matter-count');
  const clearBtn = section.querySelector('#matter-reset');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const MAX_PARTICLES = matchMedia('(pointer: coarse)').matches ? 420 : 840;
  let w = 1, h = 1, dpr = 1;
  let visible = false, active = false, pointerDown = false;
  let worker = null, ready = false, waiting = false;
  let posBuf = null, infoBuf = null;
  let simW = 3.2, simH = 1.6, cellH = 0.05;
  let obsX = -10, obsY = -10, prevObsX = -10, prevObsY = -10, obsVx = 0, obsVy = 0;
  let emitAx = 1.6, emitAy = 1.2, emitBx = 1.6, emitBy = 1.2;
  let raf = 0, last = 0, emittedCount = MAX_PARTICLES;

  function resize() {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    simH = 1.8;
    simW = simH * (w / Math.max(1, h));
    if (ready && posBuf) draw();
  }

  function initWorker() {
    if (worker) { worker.terminate(); worker = null; }
    ready = false;
    waiting = false;
    try {
      worker = new Worker(new URL('./flip-worker.js', import.meta.url), { type: 'module' });
    } catch (err) {
      console.warn('[matter] worker unavailable:', err);
      drawFallbackStill();
      return;
    }
    worker.onmessage = (ev) => {
      const msg = ev.data;
      if (msg.type === 'ready') {
        cellH = msg.h;
        posBuf = msg.pos;
        infoBuf = msg.info;
        ready = true;
        waiting = false;
        draw();
        if (visible && !calm.on) startLoop();
      } else if (msg.type === 'frame') {
        posBuf = msg.pos;
        infoBuf = msg.info;
        waiting = false;
        draw();
      }
    };
    const radius = Math.max(0.022, Math.min(0.036, Math.sqrt((simW * simH) / (MAX_PARTICLES * 7.5))));
    worker.postMessage({
      type: 'init',
      density: 1000,
      width: simW,
      height: simH,
      spacing: radius * 2.4,
      particleRadius: radius,
      maxParticles: MAX_PARTICLES,
      colliders: [],
    });
  }

  function drawFallbackStill() {
    ctx.clearRect(0, 0, w, h);
    const rng = (i) => {
      const s = Math.sin(i * 12.9898) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < 180; i++) {
      const x = rng(i + 1) * w;
      const y = h * (0.42 + rng(i + 9) * 0.54);
      const r = 3 + rng(i + 21) * 5;
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!posBuf || !infoBuf) return;
    ctx.clearRect(0, 0, w, h);

    // Subtle luminous floor wash
    const floorGrad = ctx.createLinearGradient(0, h * 0.55, 0, h);
    floorGrad.addColorStop(0, 'rgba(199, 218, 88, 0)');
    floorGrad.addColorStop(1, 'rgba(199, 218, 88, 0.06)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    const sx = w / simW;
    const sy = h / simH;
    const rad = Math.max(3.2, Math.min(6.4, w / 195));

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const px = posBuf[i * 2] * sx;
      const py = h - posBuf[i * 2 + 1] * sy;
      if (px < -20 || px > w + 20 || py < -20 || py > h + 20) continue;
      const angle = infoBuf[i * 2];
      const color = PALETTE[i % PALETTE.length];
      const shape = i & 3;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.globalAlpha = shape === 0 ? 0.92 : 0.78;
      if (shape === 0) {
        // Aperture dot
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 1) {
        // Precision cross (+)
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-rad, 0); ctx.lineTo(rad, 0);
        ctx.moveTo(0, -rad); ctx.lineTo(0, rad);
        ctx.stroke();
      } else if (shape === 2) {
        // Diamond specimen
        ctx.beginPath();
        ctx.moveTo(0, -rad); ctx.lineTo(rad * 0.85, 0); ctx.lineTo(0, rad); ctx.lineTo(-rad * 0.85, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        // Open aperture ring
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function stepFrame(now) {
    raf = 0;
    if (!visible || calm.on || !ready) return;
    const dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!waiting && posBuf && infoBuf) {
      waiting = true;
      const pBuf = posBuf;
      const iBuf = infoBuf;
      posBuf = null;
      infoBuf = null;
      worker.postMessage(
        {
          type: 'step',
          dt,
          gravity: -4.2,
          flipRatio: 0.88,
          pressureIters: 14,
          particleIters: 2,
          overRelax: 1.75,
          obsX,
          obsY,
          obsR: pointerDown ? 0.16 : 0.12,
          obsVx,
          obsVy,
          isFlushing: pointerDown,
          emitAx,
          emitAy,
          emitBx,
          emitBy,
          posBuf: pBuf,
          infoBuf: iBuf,
        },
        [pBuf.buffer, iBuf.buffer]
      );
      obsVx *= 0.8;
      obsVy *= 0.8;
    }
    raf = requestAnimationFrame(stepFrame);
  }

  function startLoop() {
    if (!raf && visible && !calm.on && ready) {
      last = performance.now();
      raf = requestAnimationFrame(stepFrame);
    }
  }

  function mapPointer(ev) {
    const r = canvas.getBoundingClientRect();
    const nx = ((ev.clientX - r.left) / Math.max(1, r.width)) * simW;
    const ny = (1 - (ev.clientY - r.top) / Math.max(1, r.height)) * simH;
    obsVx = (nx - prevObsX) * 26;
    obsVy = (ny - prevObsY) * 26;
    prevObsX = obsX = nx;
    prevObsY = obsY = ny;
    emitAx = Math.max(cellH * 2, Math.min(simW - cellH * 2, nx));
    emitAy = Math.max(cellH * 2, Math.min(simH - cellH * 2, ny));
    emitBx = emitAx;
    emitBy = emitAy;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (calm.on) return;
    pointerDown = true;
    mapPointer(ev);
    canvas.setPointerCapture?.(ev.pointerId);
    emittedCount += 12;
    if (countEl) countEl.textContent = `${MAX_PARTICLES} active · emitting`;
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (calm.on) return;
    mapPointer(ev);
  });
  const endEmit = () => {
    pointerDown = false;
    if (countEl) countEl.textContent = `${MAX_PARTICLES} particles · PIC/FLIP worker`;
  };
  canvas.addEventListener('pointerup', endEmit);
  canvas.addEventListener('pointerleave', () => {
    pointerDown = false;
    obsX = -10; obsY = -10;
  });

  clearBtn?.addEventListener('click', () => {
    initWorker();
    if (countEl) countEl.textContent = `${MAX_PARTICLES} particles · reset`;
  });

  resize();
  addEventListener('resize', () => {
    resize();
    if (active) initWorker();
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !active) {
        active = true;
        if (calm.on) drawFallbackStill();
        else initWorker();
      } else if (visible && !calm.on) {
        startLoop();
      } else if (!visible && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }, { rootMargin: '160px' }).observe(section);
  }
}
