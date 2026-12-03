// Unified Interface Layer:
// - Calm mode (Prototype C)
// - Contextual action-verb pointer + magnetic targets (Prototype C, no circle blob)
// - Scale-reactive generative sound engine + 32-segment live waveform canvas button (Prototype A + C)
// - Velocity-reactive liquid-glass navigation pill (Prototype B)
// - 2D Canvas curved arcTo whip link underlines (Prototype A)
// - Versioned moment sharing (Prototype C)

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const mq = (q) => matchMedia(q);

export function announce(text) {
  const el = document.getElementById('m-live');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => { el.textContent = text; }, 30);
}

export function createCalm(button, onChange) {
  const sys = mq('(prefers-reduced-motion: reduce)');
  const saved = store.get('tu-calm');
  const calm = { on: saved === null ? sys.matches : saved === '1' };
  const apply = () => {
    document.documentElement.dataset.calm = calm.on ? 'on' : 'off';
    button?.setAttribute('aria-pressed', String(calm.on));
    onChange && onChange(calm.on);
  };
  button?.addEventListener('click', () => {
    calm.on = !calm.on;
    store.set('tu-calm', calm.on ? '1' : '0');
    apply();
    announce(calm.on ? 'Calm mode on. Motion is replaced by still steps; every discovery is still here.' : 'Calm mode off.');
  });
  sys.addEventListener('change', () => {
    if (store.get('tu-calm') === null) { calm.on = sys.matches; apply(); }
  });
  apply();
  return calm;
}

export function createCursor(calm) {
  if (!mq('(pointer: fine)').matches) return { update() {}, setStageVerb() {} };
  const c = document.createElement('div');
  c.className = 'cursor';
  c.setAttribute('aria-hidden', 'true');
  c.innerHTML = '<span class="cursor-ring"></span><span class="cursor-verb"></span>';
  document.body.append(c);
  const verb = c.querySelector('.cursor-verb');
  let x = -100, y = -100, cx = -100, cy = -100, cur = '', shown = false, magnet = null;

  addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    x = ev.clientX; y = ev.clientY;
    if (!shown) { shown = true; cx = x; cy = y; c.classList.add('on'); }
    const t = ev.target.closest && ev.target.closest('[data-verb], a, button, input[type=range]');
    const v = !t ? '' : t.dataset.verb || (t.matches('input[type=range]') ? 'Drag' : t.matches('a') ? 'Open' : '');
    if (v !== cur) { cur = v; verb.textContent = v; c.classList.toggle('has-verb', !!v); }
    const m = ev.target.closest && ev.target.closest('.magnetic');
    if (magnet && magnet !== m) { magnet.style.transform = ''; magnet = null; }
    if (m && !calm.on) {
      const r = m.getBoundingClientRect();
      m.style.transform = `translate(${((x - r.left - r.width / 2) * 0.18).toFixed(1)}px, ${((y - r.top - r.height / 2) * 0.25).toFixed(1)}px)`;
      magnet = m;
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => { shown = false; c.classList.remove('on'); });
  addEventListener('pointerdown', () => c.classList.add('down'));
  addEventListener('pointerup', () => c.classList.remove('down'));

  return {
    update(dt) {
      const k = calm.on ? 1 : 1 - Math.pow(0.0008, dt / 1000);
      cx += (x - cx) * k; cy += (y - cy) * k;
      c.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    },
    setStageVerb(v) {
      const s = document.querySelector('.act-stage');
      if (s && s.dataset.verb !== v) s.dataset.verb = v;
    },
  };
}

// Generative Scale-Reactive Sound Engine + Prototype A's 32-segment live waveform canvas button
export function createSound(buttons, waveCanvas, calm) {
  const btns = (Array.isArray(buttons) ? buttons : [buttons]).filter(Boolean);
  let ctx = null, gain, filter, oscA, oscB, on = false, energy = 0, phase = 0;

  const wctx = waveCanvas ? waveCanvas.getContext('2d') : null;
  if (waveCanvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    waveCanvas.width = Math.round(28 * dpr);
    waveCanvas.height = Math.round(18 * dpr);
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWave(dt = 0.016) {
    if (!wctx) return;
    wctx.clearRect(0, 0, 28, 18);
    phase += dt * (on ? 5.2 + energy * 6 : 1.2);
    const amp = on ? (calm?.on ? 2.5 : 3.4 + energy * 3.8) : 0.6;
    wctx.strokeStyle = on ? '#C7DA58' : 'rgba(241, 238, 231, 0.72)';
    wctx.lineWidth = 1.5;
    wctx.lineCap = 'round';
    wctx.beginPath();
    const segs = 28;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const y = 9 + Math.sin(u * Math.PI * 3.4 - phase) * amp * env;
      const x = 1 + u * 26;
      if (i === 0) wctx.moveTo(x, y);
      else wctx.lineTo(x, y);
    }
    wctx.stroke();
  }
  drawWave(0);

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { btns.forEach((b) => (b.disabled = true)); return; }
    ctx = new AC();
    gain = ctx.createGain(); gain.gain.value = 0;
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 400; filter.Q.value = 0.7;
    oscA = ctx.createOscillator(); oscA.type = 'sine';
    oscB = ctx.createOscillator(); oscB.type = 'triangle'; oscB.detune.value = 7;
    const gb = ctx.createGain(); gb.gain.value = 0.35;
    oscA.connect(filter); oscB.connect(gb).connect(filter); filter.connect(gain).connect(ctx.destination);
    oscA.start(); oscB.start();
  }

  function toggle() {
    on = !on;
    btns.forEach((b) => b.setAttribute('aria-pressed', String(on)));
    if (on && !ctx) start();
    if (ctx) {
      if (on) ctx.resume();
      gain.gain.setTargetAtTime(on ? 0.06 : 0, ctx.currentTime, 0.2);
      if (!on) setTimeout(() => !on && ctx.suspend(), 600);
    }
    drawWave(0.016);
    announce(on ? 'Sound on. Pitch follows the size you are looking at.' : 'Sound off.');
  }

  btns.forEach((b) => b.addEventListener('click', toggle));

  return {
    get on() { return on; },
    chime(e) {
      if (!on || !ctx) return;
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 220 * Math.pow(2, (27 - e) / 24);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 1.5);
    },
    update(e, vel, presence, dt = 16) {
      energy = Math.min(1, Math.abs(vel) / 3);
      if (on) drawWave(dt / 1000);
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      const f = 55 * Math.pow(2, (27 - e) / 18);
      oscA.frequency.setTargetAtTime(f, t, 0.08);
      oscB.frequency.setTargetAtTime(f * 1.5, t, 0.08);
      filter.frequency.setTargetAtTime(300 + 2600 * energy, t, 0.06);
      gain.gain.setTargetAtTime((0.035 + 0.05 * energy) * Math.max(0.25, presence), t, 0.1);
    },
  };
}

// Prototype B: Velocity-reactive liquid-glass navigation pill
export function createLiquidNav(pillEl, calm) {
  if (!pillEl) return { update() {} };
  let smoothV = 0;
  return {
    update(vel) {
      if (calm.on) { pillEl.style.transform = ''; return; }
      const target = Math.max(-1, Math.min(1, vel * 0.25));
      smoothV += (target - smoothV) * 0.14;
      if (Math.abs(smoothV) < 0.002) {
        if (pillEl.style.transform) pillEl.style.transform = '';
        return;
      }
      const sy = 1 + Math.abs(smoothV) * 0.045;
      const sx = 1 - Math.abs(smoothV) * 0.02;
      const ty = smoothV * -3.5;
      pillEl.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    },
  };
}

// Prototype A: 2D Canvas curved arcTo whip underline on .m-link / .is-whip links
export function createWhipLinks(calm) {
  if (!mq('(pointer: fine)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'whip-canvas';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  let dpr = 1, activeEl = null, mx = 0, my = 0, bend = 0, targetBend = 0, alpha = 0, raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(innerWidth * dpr);
    c.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  function draw() {
    raf = 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!activeEl && alpha < 0.02) return;
    alpha += ((activeEl ? 1 : 0) - alpha) * 0.18;
    bend += (targetBend - bend) * 0.2;
    targetBend *= 0.88;
    if (activeEl) {
      const r = activeEl.getBoundingClientRect();
      const y = r.bottom - 2;
      const midX = Math.max(r.left + 8, Math.min(r.right - 8, mx));
      const inLight = !!activeEl.closest('.band-light');
      ctx.strokeStyle = inLight ? `rgba(79, 92, 16, ${alpha * 0.9})` : `rgba(199, 218, 88, ${alpha * 0.92})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r.left, y);
      ctx.quadraticCurveTo(midX, y + bend, r.right, y);
      ctx.stroke();
    }
    if (activeEl || alpha > 0.02) raf = requestAnimationFrame(draw);
  }

  document.addEventListener('pointerover', (ev) => {
    if (calm.on) return;
    const el = ev.target.closest && ev.target.closest('.m-link, .is-whip');
    if (el) {
      activeEl = el;
      mx = ev.clientX; my = ev.clientY;
      targetBend = 6;
      if (!raf) raf = requestAnimationFrame(draw);
    }
  });
  document.addEventListener('pointermove', (ev) => {
    if (!activeEl || calm.on) return;
    const dy = ev.clientY - my;
    mx = ev.clientX; my = ev.clientY;
    targetBend = Math.max(-10, Math.min(10, targetBend + dy * 0.45));
  }, { passive: true });
  document.addEventListener('pointerout', (ev) => {
    if (activeEl && ev.target.closest && ev.target.closest('.m-link, .is-whip') === activeEl) {
      activeEl = null;
      targetBend = 0;
    }
  });
}

export function createShare(button, getUrl) {
  button?.addEventListener('click', async () => {
    const url = getUrl();
    try {
      if (navigator.share && mq('(pointer: coarse)').matches) {
        await navigator.share({ title: document.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      announce('Link copied. It reopens this exact moment.');
      button.dataset.done = '1';
      setTimeout(() => delete button.dataset.done, 1800);
    } catch {
      prompt('Copy this link to reopen this exact moment:', url);
    }
  });
}
