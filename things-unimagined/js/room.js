// The vitrine opened full screen: one collection's model as a large tilting glass card, its own colours smeared into
// streaked surroundings, and the collection's words beside it (cloned from the entry in the page, so they stay the
// museum's own). Previous and next move between collections without leaving. Escape, the close button and the
// browser's Back all return to the ring. A dialog: focus moves in, stays in, and returns to where it came from.
// The model is keyboard-operable here: focus the card, arrow keys move the pointer, Enter or Space acts.
// Calm: no tilt, no transition, the model redraws only when it is moved.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createRoom({ calm, specimens, items, slabs, onNavigate, onClose }) {
  const { createSpecimen, createStreaks, MODELS, PALETTES } = specimens;
  const el = document.createElement('div');
  el.className = 'vx'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vx-title');
  el.innerHTML = `
    <canvas class="vx-env" aria-hidden="true"></canvas>
    <div class="vx-top">
      <button class="vx-close" type="button" data-verb="Close">← All collections</button>
      <div class="vx-nav" role="group" aria-label="Other collections">
        <button class="vx-prev" type="button" data-verb="Previous"><span aria-hidden="true">‹‹</span><span class="vx-sr">Previous collection</span></button>
        <span class="vx-where" aria-hidden="true"></span>
        <button class="vx-next" type="button" data-verb="Next"><span aria-hidden="true">››</span><span class="vx-sr">Next collection</span></button>
      </div>
    </div>
    <div class="vx-stage">
      <div class="vx-card" tabindex="0" role="group" aria-roledescription="model">
        <canvas class="vx-art"></canvas><span class="vx-glass" aria-hidden="true"></span>
        <span class="vx-q" aria-hidden="true"></span>
      </div>
    </div>
    <div class="vx-panel">
      <p class="vx-kicker"></p>
      <h2 class="vx-title m-ap" id="vx-title"></h2>
      <div class="vx-desc"></div>
      <div class="vx-model"><p class="vx-mname"></p><p class="vx-mline"></p><p class="vx-how"></p></div>
    </div>`;
  document.body.append(el);
  const env = createStreaks(el.querySelector('.vx-env'));
  const card = el.querySelector('.vx-card'), art = el.querySelector('.vx-art'), qOut = el.querySelector('.vx-q');
  const html = document.documentElement;
  let open = -1, sp = null, raf = 0, last = 0, envN = 0, ptr = { x: 0.5, y: 0.5, in: false }, tilt = { x: 0, y: 0 }, opener = null, qT = 0;

  function fill(i) {
    const li = items[i], mode = slabs[i].dataset.mode, M = MODELS[mode], pal = PALETTES[mode];
    el.style.setProperty('--c1', pal.a.join(',')); el.style.setProperty('--c2', pal.b.join(',')); el.style.setProperty('--c3', pal.c.join(','));
    el.querySelector('.vx-kicker').textContent = `Collection ${li.querySelector('.tm-num').textContent} · ${li.querySelector('.tm-state').textContent}`;
    el.querySelector('.vx-title').textContent = li.querySelector('.tm-title').textContent;
    const desc = el.querySelector('.vx-desc'); desc.replaceChildren();
    li.querySelectorAll('.tm-body > p:not(.tm-sig):not(.tm-enter-p)').forEach((p) => desc.append(p.cloneNode(true)));
    el.querySelector('.vx-mname').textContent = `On the card · ${M.name}`;
    el.querySelector('.vx-mline').textContent = M.line;
    el.querySelector('.vx-how').textContent = matchMedia('(pointer: coarse)').matches ? 'Touch the card to act on the model.' : 'Move over the card, or focus it and use the arrow keys; Enter acts.';
    card.setAttribute('aria-label', `${M.name}. ${M.act} with the arrow keys; Enter acts.`);
    const prev = (i + 6) % 7, next = (i + 1) % 7;
    el.querySelector('.vx-where').textContent = `${li.querySelector('.tm-num').textContent} / 07`;
    el.querySelector('.vx-prev .vx-sr').textContent = `Previous collection: ${items[prev].querySelector('.tm-title').textContent}`;
    el.querySelector('.vx-next .vx-sr').textContent = `Next collection: ${items[next].querySelector('.tm-title').textContent}`;
    sp = createSpecimen(art, mode, { seed: i + 1, caption: false });
    size(); sp.warm(2); env.frame(art, pal.bg); qOut.textContent = sp.quantity;
  }
  function size() {
    if (!sp) return;
    const r = card.getBoundingClientRect(), dpr = Math.min(1.25, devicePixelRatio || 1);
    sp.resize(r.width || card.offsetWidth, r.height || card.offsetHeight, dpr); env.resize(innerWidth, innerHeight);
  }

  function show(i) { open = i; el.hidden = false; html.classList.add('vx-open'); fill(i); }
  function hide() { el.hidden = true; html.classList.remove('vx-open'); html.style.paddingRight = ''; open = -1; sp = null; cancelAnimationFrame(raf); raf = 0; }
  const transition = (fn) => { if (!calm.on && document.startViewTransition) { try { return document.startViewTransition(fn); } catch {} } fn(); return null; };

  return {
    get isOpen() { return open >= 0; },
    get index() { return open; },
    open(i, { from = null } = {}) {
      opener = document.activeElement;
      const sbw = innerWidth - html.clientWidth; if (sbw > 0) html.style.paddingRight = `${sbw}px`; // no shift when the page stops scrolling
      const body = from?.querySelector('.vit-body');
      if (body) body.style.viewTransitionName = 'vx-card';
      const vt = transition(() => { if (body) body.style.viewTransitionName = ''; card.style.viewTransitionName = 'vx-card'; show(i); });
      const done = () => { card.style.viewTransitionName = ''; card.focus({ preventScroll: true }); wake(); };
      if (vt) vt.finished.then(done, done); else done();
    },
    go(i) { const n = ((i % 7) + 7) % 7; fill(n); open = n; onNavigate(n); wake(); },
    close({ fromHistory = false } = {}) {
      if (open < 0) return;
      const i = open, body = slabs[i]?.querySelector('.vit-body');
      card.style.viewTransitionName = 'vx-card';
      const vt = transition(() => { card.style.viewTransitionName = ''; hide(); if (body) body.style.viewTransitionName = 'vx-card'; onClose(i, { fromHistory }); });
      const done = () => { if (body) body.style.viewTransitionName = ''; const ok = opener && opener !== document.body && opener.isConnected && opener.offsetParent !== null; // the entry it came from may now be hidden
        (ok ? opener : items[i].querySelector('.tm-enter') || document.querySelector('.vit .tm-next'))?.focus({ preventScroll: true }); };
      if (vt) vt.finished.then(done, done); else done();
    },
    el, wire,
  };

  // ---- the one loop while open: model, surroundings, tilt
  function wake() { if (!raf && open >= 0) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (open < 0 || !sp) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    const tx = calm.on || !ptr.in ? 0 : (ptr.y - 0.5) * -10, ty = calm.on || !ptr.in ? 0 : (ptr.x - 0.5) * 14;
    tilt.x += (tx - tilt.x) * Math.min(1, dt * 6); tilt.y += (ty - tilt.y) * Math.min(1, dt * 6);
    card.style.setProperty('--rx', `${tilt.x.toFixed(2)}deg`); card.style.setProperty('--ry', `${tilt.y.toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(ptr.x * 100).toFixed(1)}%`); el.style.setProperty('--gy', `${(ptr.y * 100).toFixed(1)}%`);
    if (calm.on) { sp.frame(1 / 30, { still: true }); env.frame(art, PALETTES[slabs[open].dataset.mode].bg); last = 0; }
    else { sp.frame(dt); if ((envN = (envN + 1) % 3) === 0) env.frame(art, PALETTES[slabs[open].dataset.mode].bg); raf = requestAnimationFrame(tick); } // the surroundings change slowly: every third frame
    if (now - qT > 220) { qT = now; qOut.textContent = sp.quantity; }
  }

  function wire({ prev, next, close }) {
    el.querySelector('.vx-close').addEventListener('click', close);
    el.querySelector('.vx-prev').addEventListener('click', prev);
    el.querySelector('.vx-next').addEventListener('click', next);
    el.addEventListener('pointermove', (ev) => { ptr.x = ev.clientX / innerWidth; ptr.y = ev.clientY / innerHeight; ptr.in = ev.pointerType !== 'touch'; wake(); });
    el.addEventListener('pointerleave', () => { ptr.in = false; wake(); });
    const local = (ev) => { const r = card.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; };
    card.addEventListener('pointermove', (ev) => { if (!sp) return; const [x, y] = local(ev); sp.point(x, y); wake(); });
    card.addEventListener('pointerleave', () => { sp?.point(null); wake(); });
    card.addEventListener('click', (ev) => { if (!sp) return; const [x, y] = local(ev); sp.poke(x, y); wake(); });
    card.addEventListener('keydown', (ev) => {
      if (!sp) return; const s = ev.shiftKey ? 0.12 : 0.04;
      const k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
      if (k) { ev.preventDefault(); sp.nudge(k[0], k[1]); wake(); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); sp.poke(); wake(); }
    });
    el.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
      if (ev.key !== 'Tab') return;
      const f = [...el.querySelectorAll('button, a[href], [tabindex="0"]')].filter((x) => x.offsetParent !== null || x === card);
      if (!f.length) return; const first = f[0], lastEl = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); lastEl.focus(); } else if (!ev.shiftKey && document.activeElement === lastEl) { ev.preventDefault(); first.focus(); }
    });
    addEventListener('resize', () => { if (open >= 0) { size(); wake(); } });
  }
}
