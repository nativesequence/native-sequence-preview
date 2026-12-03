// "Five things that are true": a deck of five cards, each a small working experiment on the knowledge it states.
// Wide screens: the deck pins and, with native vertical scroll (the shared timeline), the five cards orbit a vortex
// (vortex.js): the card in front faces you, the others swing round behind it and sink toward the drain. Clicking a
// card at the side brings it to the front. Narrow screens and calm mode: a vertical stack, same experiments.
// Pointer tilt, sheen and parallax on fine pointers only. Every control is a real button or range input.

import { createVortex } from './vortex.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mq = (q) => matchMedia(q).matches;

export function createDeck(root, { timeline, calm }) {
  if (!root) return { update() { return 0; } };
  const track = root.querySelector('.deck-track'), cards = [...root.querySelectorAll('.card')], now = root.querySelector('.deck-now');
  const act = timeline.add(root, 'deck');
  let pinned = false, lastNow = -1, onScreen = false;
  const tri = (v) => v.split(',').map(Number);
  const vortex = createVortex(root.querySelector('.deck-vortex'), cards.map((c) => { const st = getComputedStyle(c); return ['--c1', '--c2', '--c3'].map((k) => tri(st.getPropertyValue(k).trim() || '241,238,231')); }));
  const modeBtns = [...root.querySelectorAll('.sculpture-btn')];
  modeBtns.forEach((btn) => btn.addEventListener('click', () => {
    const m = btn.dataset.sculpture;
    modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    vortex?.setMode(m);
  }));
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; vortex?.run(onScreen && pinned && !calm.on); }).observe(root);

  // ---- layout: pin only where a sideways deck fits comfortably
  function layout() {
    pinned = !calm.on && mq('(min-width: 900px) and (min-height: 620px)');
    root.classList.toggle('pinned', pinned);
    const head = root.querySelector('.deck-head'); if (head) root.style.setProperty('--deck-head', `${head.offsetHeight + 30}px`);
    if (pinned) {
      // about three quarters of a screen of scrolling per card
      root.style.setProperty('--deck-h', `${Math.round(innerHeight * (1.15 + 0.75 * (cards.length - 1)))}px`);
      vortex?.resize();
    } else { root.style.removeProperty('--deck-h'); cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.visibility = ''; }); }
    vortex?.run(onScreen && pinned && !calm.on);
    timeline.measure();
  }
  layout();
  addEventListener('resize', layout, { passive: true });

  // keyboard: focusing a control in a card that is off to the side brings that card to the centre
  root.addEventListener('focusin', (ev) => {
    if (!pinned) return;
    const card = ev.target.closest('.card'); if (!card) return;
    const i = cards.indexOf(card), want = cards.length > 1 ? i / (cards.length - 1) : 0;
    if (!card.classList.contains('front')) scrollTo({ top: timeline.yFor(act, want), behavior: 'instant' });
  });
  // a card at the side of the orbit: clicking it brings it round to the front
  cards.forEach((card, i) => card.addEventListener('click', () => {
    if (!pinned || card.classList.contains('front')) return;
    scrollTo({ top: timeline.yFor(act, cards.length > 1 ? i / (cards.length - 1) : 0), behavior: calm.on ? 'instant' : 'smooth' });
  }));

  // ---- pointer tilt, sheen and parallax (fine pointers, not calm)
  const fine = mq('(pointer: fine)');
  cards.forEach((card) => {
    const inner = card.querySelector('.card-in');
    if (!fine) return;
    inner.addEventListener('pointermove', (ev) => {
      if (calm.on) return;
      const r = inner.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      const soft = ev.target.closest('.card-ctl, .d-links') ? 0.35 : 1;
      inner.style.setProperty('--rx', `${(-y * 9 * soft).toFixed(2)}deg`); inner.style.setProperty('--ry', `${(x * 11 * soft).toFixed(2)}deg`);
      inner.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`); inner.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
      inner.style.setProperty('--px', x.toFixed(3)); inner.style.setProperty('--py', y.toFixed(3));
      inner.classList.add('lit');
    });
    inner.addEventListener('pointerleave', () => { inner.style.setProperty('--rx', '0deg'); inner.style.setProperty('--ry', '0deg'); inner.classList.remove('lit'); });
  });

  // turning a card over: the evidence is on the back. The hidden face is inert, so focus never lands on it.
  cards.forEach((card) => {
    const inner = card.querySelector('.card-in'), front = card.querySelector('.face.front'), back = card.querySelector('.face.back');
    if (!front || !back) return;
    const btns = [...card.querySelectorAll('.card-flip')];
    const turn = (on, moveFocus) => {
      inner.classList.toggle('flipped', on); front.inert = on; back.inert = !on;
      if (moveFocus) (on ? back : front).querySelector('.card-flip').focus({ preventScroll: true });
    };
    btns.forEach((b) => b.addEventListener('click', () => turn(!inner.classList.contains('flipped'), true)));
    turn(false, false);
  });

  // stacked mode: plates reveal as they enter
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }) : null;
  cards.forEach((c) => (io ? io.observe(c) : c.classList.add('in')));

  // ---- the experiments
  const EXPERIMENTS = { oxygen, electron, similarity, universe, machinery };
  cards.forEach((card) => { const f = EXPERIMENTS[card.dataset.exp]; if (f) try { f(card, calm); } catch (err) { console.warn('[deck]', card.dataset.exp, err); } });

  // ---- called every frame by the page loop
  function update(vel) {
    const p = timeline.progress(act);
    if (!pinned) return timeline.presence(act);
    const n = cards.length, R = Math.min(innerWidth * 0.34, 540), at = p * (n - 1);
    let best = 0, bd = Infinity;
    cards.forEach((c, i) => {
      const d = i - at, ad = Math.abs(d), th = d * 0.95; // about 54° apart on the orbit
      if (ad < bd) { bd = ad; best = i; }
      const x = Math.sin(th) * R, z = (Math.cos(th) - 1) * R * 1.1 - ad * 90, y = d * 46, ry = (-th * 0.6 * 180) / Math.PI, rz = -d * 5;
      c.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
      c.style.opacity = clamp(1.25 - ad * 0.5, 0, 1).toFixed(3);
      c.style.visibility = ad > 2.6 ? 'hidden' : '';
      const front = ad < 0.5; c.classList.toggle('front', front); c.dataset.verb = front ? '' : 'Bring forward';
    });
    if (best !== lastNow) { lastNow = best; if (now) now.textContent = `0${best + 1}`; }
    vortex?.set(at, vel);
    return timeline.presence(act);
  }
  return { act, update, layout, get pinned() { return pinned; } };
}

// 1 · Oxygen: one atom's path through six realms. The chain is established; any one atom's path is not known.
function oxygen(card) {
  const STAGES = [
    ['The Milky Way', 'Made by fusion inside a massive star, billions of years ago.'],
    ['The Nebular Nursery', 'Scattered when that star exploded, into clouds where new stars and planets form.'],
    ['The Pale Horizon', 'Locked into the rocks and water of the young Earth.'],
    ['The Pale Horizon', 'Released into the air by photosynthesis.'],
    ['You · The Warm Vessel', 'Breathed in.'],
    ['Molecular Machinery', 'Carried to every cell by the iron in hemoglobin. The chain is established science; the path of any one oxygen atom is not known.'],
  ];
  const svg = card.querySelector('.ox-svg'), path = svg.querySelector('.ox-path'), done = svg.querySelector('.ox-done'), atom = svg.querySelector('.ox-atom'), nodes = svg.querySelector('.ox-nodes');
  const range = card.querySelector('#ox-range'), out = card.querySelector('.c-out'), L = path.getTotalLength();
  const at = (k) => path.getPointAtLength((k / 5) * L);
  nodes.innerHTML = STAGES.map((s, k) => { const pt = at(k); return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="1.6"/><text x="${pt.x.toFixed(1)}" y="${(pt.y + (k % 2 ? 8 : -5)).toFixed(1)}">${k + 1}</text>`; }).join('');
  done.style.strokeDasharray = `${L} ${L}`;
  let shown = 0, target = 0, raf = 0;
  const draw = () => { const pt = path.getPointAtLength((shown / 5) * L); atom.setAttribute('cx', pt.x); atom.setAttribute('cy', pt.y); done.style.strokeDashoffset = String(L - (shown / 5) * L); };
  const go = (calmOn) => { cancelAnimationFrame(raf); if (calmOn) { shown = target; draw(); return; } const step = () => { shown += (target - shown) * 0.16; if (Math.abs(target - shown) < 0.002) shown = target; draw(); if (shown !== target) raf = requestAnimationFrame(step); }; step(); };
  const set = () => {
    target = Number(range.value); const [realm, what] = STAGES[target];
    out.textContent = `${target + 1} of 6 · ${realm}: ${what}`;
    range.setAttribute('aria-valuetext', `Stage ${target + 1} of 6, ${realm}: ${what}`);
    go(document.documentElement.dataset.calm === 'on');
  };
  range.addEventListener('input', set);
  // drag along the picture too
  const plate = card.querySelector('.card-plate');
  let dragging = false;
  const fromPointer = (ev) => { const r = plate.getBoundingClientRect(); range.value = String(Math.round(clamp((ev.clientX - r.left) / r.width) * 5)); set(); };
  plate.addEventListener('pointerdown', (ev) => { dragging = true; plate.setPointerCapture(ev.pointerId); fromPointer(ev); });
  plate.addEventListener('pointermove', (ev) => { if (dragging) fromPointer(ev); });
  plate.addEventListener('pointerup', () => (dragging = false)); plate.addEventListener('pointercancel', () => (dragging = false));
  set();
}

// 2 · The electron: every measurement is an exact sample of hydrogen's ground state, |psi|^2 for 1s.
// The share landing within 2.2 Bohr radii converges on 81%, the museum's own figure (1 - e^-4.4 (1 + 4.4 + 9.68)).
function electron(card) {
  const cv = card.querySelector('.el-canvas'), plate = card.querySelector('.card-plate'), out = card.querySelector('.c-out');
  const ctx = cv.getContext('2d'); let n = 0, inside = 0, W = 0, H = 0, holding = 0;
  const R = 2.2; // Bohr radii: the ring
  const css = getComputedStyle(card), C1 = css.getPropertyValue('--c1').trim() || '241,238,231', C3 = css.getPropertyValue('--c3').trim() || '199,218,88'; // the card's own colours
  const size = () => { const r = plate.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(r.width * d); H = cv.height = Math.round(r.height * d); ring(); n = 0; inside = 0; report(); };
  const scale = () => Math.min(W, H) * 0.42 / 4.5; // pixels per Bohr radius: 4.5 a0 to the edge
  function ring() { ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(8,10,18,0.5)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = `rgba(${C3},0.9)`; ctx.lineWidth = Math.max(1, W / 400); ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(W / 2, H / 2, R * scale(), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = `rgba(${C3},1)`; ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.max(1.5, W / 300), 0, Math.PI * 2); ctx.fill(); }
  function measure(k) {
    const s = scale(); ctx.fillStyle = `rgba(${C1},0.9)`;
    for (let i = 0; i < k; i++) {
      const r = -(Math.log(1 - Math.random()) + Math.log(1 - Math.random()) + Math.log(1 - Math.random())) / 2; // gamma(3, 1/2)
      const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - z * z);
      n++; if (r <= R) inside++;
      ctx.fillRect(W / 2 + r * q * Math.cos(a) * s - 1, H / 2 + r * z * s - 1, Math.max(1.5, W / 420), Math.max(1.5, W / 420)); // seen from the side
    }
    report();
  }
  function report() { out.textContent = n ? `${n.toLocaleString('en')} measurements · ${(100 * inside / n).toFixed(1)}% within 2.2 Bohr radii (the dashed ring, seen from the side). The exact share is 81%.` : 'No measurements yet. Each one finds the electron somewhere.'; }
  card.querySelector('.el-measure').addEventListener('click', () => measure(100));
  card.querySelector('.el-clear').addEventListener('click', () => { ring(); n = 0; inside = 0; report(); });
  const loop = () => { measure(12); holding = requestAnimationFrame(loop); };
  plate.addEventListener('pointerdown', (ev) => { if (ev.button > 0) return; cancelAnimationFrame(holding); loop(); });
  const stop = () => cancelAnimationFrame(holding);
  plate.addEventListener('pointerup', stop); plate.addEventListener('pointerleave', stop); plate.addEventListener('pointercancel', stop);
  new ResizeObserver(size).observe(plate);
}

// 3 · Neurons and the cosmic web: about 30 orders of magnitude apart; similar look, different mechanisms.
function similarity(card) {
  const range = card.querySelector('#sim-range'), plate = card.querySelector('.card-plate'), out = card.querySelector('.c-out');
  const set = (v) => { plate.style.setProperty('--split', `${v}%`); range.value = String(v); range.setAttribute('aria-valuetext', `${100 - v}% cosmic web, ${v}% neurons`); out.textContent = v > 85 ? 'Neurons, about a millimetre across: grown by cells following chemical signals.' : v < 15 ? 'The cosmic web, about 10²⁵ m across: built by gravity acting on dark matter.' : 'Neurons on the left, the cosmic web on the right. Similar shapes, different causes.'; };
  range.addEventListener('input', () => set(Number(range.value)));
  let drag = false;
  const fromPointer = (ev) => { const r = plate.getBoundingClientRect(); set(Math.round(clamp((ev.clientX - r.left) / r.width) * 100)); };
  plate.addEventListener('pointerdown', (ev) => { drag = true; plate.setPointerCapture(ev.pointerId); fromPointer(ev); });
  plate.addEventListener('pointermove', (ev) => { if (drag) fromPointer(ev); });
  plate.addEventListener('pointerup', () => (drag = false)); plate.addEventListener('pointercancel', () => (drag = false));
  set(50);
}

// 4 · The observable universe: every observer is at the centre of their own. Place observers; each gets a horizon.
function universe(card) {
  const svg = card.querySelector('.un-svg'), plate = card.querySelector('.card-plate'), out = card.querySelector('.c-out');
  const obs = [];
  const draw = () => {
    const r = plate.getBoundingClientRect(), R = Math.min(r.width, r.height) * 0.36;
    svg.setAttribute('viewBox', `0 0 ${r.width.toFixed(0)} ${r.height.toFixed(0)}`);
    svg.innerHTML = obs.map((o, i) => { const last = i === obs.length - 1, x = o.x * r.width, y = o.y * r.height; return `<g class="${last ? 'un-now' : 'un-old'}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R.toFixed(1)}"/><circle class="un-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>${last ? `<text x="${(x + 8).toFixed(1)}" y="${(y - 8).toFixed(1)}">You, here</text>` : ''}</g>`; }).join('');
  };
  const place = (x, y) => { obs.push({ x, y }); if (obs.length > 4) obs.shift(); draw(); out.textContent = `Observer ${obs.length > 1 ? 'moved' : 'placed'}. Wherever you stand, the horizon is the same distance in every direction: you are at the centre. That is a property of seeing, not a special place.`; };
  plate.addEventListener('click', (ev) => { const r = plate.getBoundingClientRect(); place((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); });
  card.querySelector('.un-move').addEventListener('click', () => place(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5));
  new ResizeObserver(draw).observe(plate);
  obs.push({ x: 0.5, y: 0.5 }); draw();
}

// 5 · Hemoglobin: four chains, four hemes; Fe2+ iron binds one O2 each; oxidised to Fe3+ (methemoglobin), it cannot.
function machinery(card, calm) {
  const svg = card.querySelector('.hb-svg'), group = card.querySelector('.hb-hemes'), ox = card.querySelector('.hb-ox'), out = card.querySelector('.c-out');
  const CH = [['alpha', 56, 36], ['beta', 104, 36], ['beta', 56, 64], ['alpha', 104, 64]];
  const st = { o2: [true, true, false, true], fe3: false };
  group.innerHTML = CH.map(([n], i) => `<button class="c-btn hb-heme" type="button" data-i="${i}" aria-pressed="true">${n} ${i + 1}</button>`).join('');
  const btns = [...group.querySelectorAll('button')];
  function draw() {
    svg.innerHTML = CH.map(([n, x, y], i) => {
      const bound = st.o2[i] && !st.fe3, fe = st.fe3 ? 'hb-fe3' : 'hb-fe2';
      return `<g><ellipse class="hb-chain ${n}" cx="${x}" cy="${y}" rx="24" ry="15"/><circle class="hb-fe ${fe}" cx="${x}" cy="${y}" r="3.4"/>${bound ? `<g class="hb-o2"><circle cx="${x + 7}" cy="${y - 7}" r="2.4"/><circle cx="${x + 11}" cy="${y - 10}" r="2.4"/></g>` : ''}<text x="${x < 80 ? x - 28 : x + 28}" y="${y + 1.5}" style="text-anchor:${x < 80 ? 'end' : 'start'}">${n}</text></g>`;
    }).join('');
    const n = st.fe3 ? 0 : st.o2.filter(Boolean).length;
    btns.forEach((b, i) => { b.setAttribute('aria-pressed', String(st.o2[i] && !st.fe3)); b.disabled = st.fe3; b.textContent = `${CH[i][0]} ${i + 1}: ${st.o2[i] && !st.fe3 ? 'carrying O₂' : 'empty'}`; });
    ox.setAttribute('aria-pressed', String(st.fe3)); ox.textContent = st.fe3 ? 'Restore the iron to Fe²⁺' : 'Oxidise the iron to Fe³⁺';
    out.textContent = st.fe3 ? 'Methemoglobin: with its iron oxidised to Fe³⁺, this molecule carries no oxygen at all.' : `This molecule is carrying ${n} of 4 oxygen molecules.`;
  }
  btns.forEach((b, i) => b.addEventListener('click', () => { st.o2[i] = !st.o2[i]; draw(); }));
  ox.addEventListener('click', () => { st.fe3 = !st.fe3; draw(); });
  // tapping the picture toggles the nearest heme
  card.querySelector('.card-plate').addEventListener('click', (ev) => {
    if (st.fe3) return; const r = svg.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * 160, y = ((ev.clientY - r.top) / r.height) * 100;
    let k = 0, d = Infinity; CH.forEach(([, cx, cy], i) => { const dd = Math.hypot(cx - x, cy - y); if (dd < d) { d = dd; k = i; } });
    if (d < 30) { st.o2[k] = !st.o2[k]; draw(); }
  });
  draw();
}
