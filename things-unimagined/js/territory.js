// The territory of the museum: seven glass vitrines in a ring. Each slab holds a small, real model of its collection's
// kind of idea (specimens.js), and the pointer is a condition in it: a mass, a hawk, a charge, a pacemaker.
// The pointer is also a lamp: slabs near it brighten, their glare follows it and the ring leans a little toward it.
// Drag the ring sideways, choose a number, use the arrows or click a slab: the ring turns the shortest way and
// settles. The wheel is never taken; vertical touch still scrolls the page. Calm mode: instant turns, no tilt or
// lean, models drawn only when the pointer moves. The ring is aria-hidden: the tour buttons and the entries below are
// the accessible path, and each entry names the model on its card. Clicking the front card (or "Enter the vitrine"
// in its entry) opens it full screen (room.js), with its own link (#at=v1/collection/NN) so Back closes it.

import { encodeCollection, decodeCollection } from './link.js';

const N = 7, STEP = 360 / N;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createTerritory(root, { calm }) {
  if (!root) return;
  const stage = root.querySelector('.vit-stage'), ring = root.querySelector('.vit-ring'), lean = root.querySelector('.vit-lean'), lamp = root.querySelector('.vit-lamp'), skyCv = root.querySelector('.vit-sky');
  const slabs = [...root.querySelectorAll('.vit-slab')], items = [...root.querySelectorAll('.tm-item')];
  const bodies = slabs.map((s) => s.querySelector('.vit-body')), quants = slabs.map((s) => s.querySelector('.vit-q'));
  const pips = [...root.querySelectorAll('.tm-pip')], tourText = root.querySelector('.tm-tour-text');
  const specs = [], seen = new Set(), light = slabs.map(() => ({ v: 0, gx: 30, gy: 8, w: '' }));
  let k = 0, sel = 0, drag = null, dragged = false, hot = -1, mod = null, visible = false, raf = 0, last = 0, qT = 0, sky = null, room = null, pushed = false;
  const gov = { avg: 1 / 60, n: 0, skyDt: 0, frozen: false }; // frame governor: on a slow device the sky holds still first
  const safeHistory = (fn, url, state = null) => { try { history[fn](state, '', url); return true; } catch { return false; } }; // sandboxed hosts may refuse
  const ptr = { x: 0, y: 0, in: false }, lv = { x: 0, y: 0, lamp: 0 };

  const nameOf = (i) => `${items[i].querySelector('.tm-num').textContent} ${items[i].querySelector('.tm-title').textContent}`;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function turn(animate, offset = 0) {
    ring.style.transition = animate && !calm.on ? 'transform 1.15s cubic-bezier(0.6, 0, 0.15, 1)' : 'none';
    ring.style.setProperty('--rot', `${(-k * STEP + offset).toFixed(2)}deg`);
  }
  function tour(hoverI = -1) {
    const i = hoverI >= 0 ? hoverI : sel;
    pips.forEach((p, j) => { p.classList.toggle('now', j === sel); p.classList.toggle('seen', seen.has(j)); p.setAttribute('aria-pressed', String(j === sel)); p.setAttribute('aria-label', `Collection ${nameOf(j)}${seen.has(j) ? ', explored' : ''}`); });
    if (!tourText) return;
    if (!seen.size && hoverI < 0) { tourText.innerHTML = '<b>Explore all seven</b> Drag the ring, choose a number or use the arrows'; return; }
    tourText.innerHTML = `<b>${seen.size} of 7 explored</b> ${esc(nameOf(i))} <span>${esc(items[i].querySelector('.tm-state').textContent)}</span>`;
  }
  function select(i, { animate = true } = {}) {
    const base = Math.round((k - i) / N) * N + i; // turn the shortest way round
    k = base; sel = ((i % N) + N) % N; seen.add(sel);
    turn(animate);
    slabs.forEach((s, j) => { s.classList.toggle('front', j === sel); s.dataset.verb = j === sel ? 'Enter' : 'Bring forward'; });
    if (sky && mod) sky.palette(mod.PALETTES[slabs[sel].dataset.mode]);
    items.forEach((li, j) => { const on = j === sel; li.classList.toggle('open-item', on); li.querySelector('.tm-head').setAttribute('aria-expanded', String(on)); });
    tour(); wake();
  }
  const step = (d) => select(sel + d);

  pips.forEach((p, j) => p.addEventListener('click', () => select(j)));
  root.querySelector('.tm-prev')?.addEventListener('click', () => step(-1));
  root.querySelector('.tm-next')?.addEventListener('click', () => step(1));
  root.querySelector('.tm-tour')?.addEventListener('keydown', (ev) => { if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); } });
  items.forEach((li, j) => li.querySelector('.tm-head').addEventListener('click', () => select(j)));

  // where the pointer is on a slab, as fractions of the slab (the canvas is the hit target; Chrome, Firefox and
  // Safari report offsetX/offsetY through the 3D transform)
  function local(ev, j) {
    const cv = slabs[j].querySelector('canvas');
    if (ev.target === cv && cv.clientWidth) return [ev.offsetX / cv.clientWidth, ev.offsetY / cv.clientHeight];
    const r = bodies[j].getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
  }
  slabs.forEach((s, j) => {
    s.addEventListener('pointerenter', () => { hot = j; s.classList.add('hot'); tour(j); wake(); });
    s.addEventListener('pointerleave', () => {
      hot = -1; s.classList.remove('hot'); bodies[j].style.setProperty('--rx', '0deg'); bodies[j].style.setProperty('--ry', '0deg');
      specs[j]?.point(null); tour(); wake();
    });
    s.addEventListener('pointermove', (ev) => {
      if (drag && dragged) return;
      const [x, y] = local(ev, j);
      if (!calm.on) { bodies[j].style.setProperty('--rx', `${(-(y - 0.5) * 16).toFixed(2)}deg`); bodies[j].style.setProperty('--ry', `${((x - 0.5) * 22).toFixed(2)}deg`); }
      specs[j]?.point(x, y); wake();
    });
    s.addEventListener('click', () => {
      if (dragged) return;
      if (j !== sel) { select(j); return; }
      openRoom(j);
    });
  });

  // drag the ring sideways; on release it settles on the nearest slab
  stage.addEventListener('pointerdown', (ev) => { if (ev.button > 0) return; dragged = false; drag = { x: ev.clientX, id: ev.pointerId }; });
  stage.addEventListener('pointermove', (ev) => {
    const r = stage.getBoundingClientRect(); ptr.x = ev.clientX; ptr.y = ev.clientY; ptr.in = ev.pointerType !== 'touch'; ptr.rx = (ev.clientX - r.left) / r.width; ptr.ry = (ev.clientY - r.top) / r.height; sky?.point(ev.clientX - r.left, ev.clientY - r.top); wake();
    if (!drag) return;
    const dx = ev.clientX - drag.x;
    if (!dragged && Math.abs(dx) > 6) { dragged = true; stage.setPointerCapture(drag.id); root.classList.add('dragging'); }
    if (dragged) turn(false, dx * 0.32);
  });
  stage.addEventListener('pointerleave', () => { ptr.in = false; sky?.point(null); wake(); });
  const end = (ev) => {
    if (!drag) return;
    if (dragged) { const off = (ev.clientX - drag.x) * 0.32, cont = k - off / STEP; k = Math.round(cont); select(((k % N) + N) % N); }
    drag = null; root.classList.remove('dragging'); setTimeout(() => (dragged = false), 0);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  // ---- the one loop: the lamp, the lean, and the live models (front and hovered only)
  function wake() { if (!raf && visible) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (room?.isOpen) { last = 0; return; }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    const ease = calm.on ? 1 : 1 - Math.pow(0.004, dt); let moving = false;
    // lamp: brightness by distance from the pointer; read every rectangle first, then write
    const rects = ptr.in ? bodies.map((b) => b.getBoundingClientRect()) : null, sigma = innerWidth < 700 ? 170 : 240;
    slabs.forEach((s, j) => {
      const L = light[j]; let tv = 0, gx = 30, gy = 8;
      if (rects) { const r = rects[j], cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(ptr.x - cx, ptr.y - cy); tv = Math.exp(-((d / sigma) ** 2)); gx = clamp(((ptr.x - r.left) / r.width) * 100, -20, 120); gy = clamp(((ptr.y - r.top) / r.height) * 100, -20, 120); }
      L.v += (tv - L.v) * ease; L.gx += (gx - L.gx) * ease; L.gy += (gy - L.gy) * ease;
      if (Math.abs(tv - L.v) > 0.004 || Math.abs(gx - L.gx) > 0.3 || Math.abs(gy - L.gy) > 0.3) moving = true;
      const key = `${L.v.toFixed(3)}|${L.gx.toFixed(1)}|${L.gy.toFixed(1)}`;
      if (key !== L.w) { L.w = key; s.style.setProperty('--light', L.v.toFixed(3)); s.style.setProperty('--gx', `${L.gx.toFixed(1)}%`); s.style.setProperty('--gy', `${L.gy.toFixed(1)}%`); }
    });
    // the ring leans toward the pointer; the room's light follows it
    const tx = ptr.in && !calm.on ? (ptr.rx - 0.5) * 7 : 0, ty = ptr.in && !calm.on ? -(ptr.ry - 0.5) * 4 : 0, tl = ptr.in ? 1 : 0;
    lv.x += (tx - lv.x) * ease; lv.y += (ty - lv.y) * ease; lv.lamp += (tl - lv.lamp) * ease;
    if (Math.abs(tx - lv.x) > 0.01 || Math.abs(ty - lv.y) > 0.01 || Math.abs(tl - lv.lamp) > 0.005) moving = true;
    lean.style.setProperty('--lean-y', `${lv.x.toFixed(2)}deg`); lean.style.setProperty('--lean-x', `${lv.y.toFixed(2)}deg`);
    if (lamp && ptr.in) { lamp.style.setProperty('--lx', `${(ptr.rx * 100).toFixed(1)}%`); lamp.style.setProperty('--ly', `${(ptr.ry * 100).toFixed(1)}%`); }
    lamp?.style.setProperty('--lamp', lv.lamp.toFixed(3));
    // models: the front slab and the one under the pointer
    let live = false;
    if (mod) for (const j of new Set([sel, hot])) {
      if (j < 0 || !specs[j]) continue;
      if (calm.on) { if (j === hot) specs[j].frame(1 / 30, { still: true }); continue; }
      specs[j].frame(dt); live = true;
    }
    gov.avg += (dt - gov.avg) * 0.03; gov.n++;
    if (!gov.frozen && gov.n > 120 && gov.avg > 0.026) { gov.frozen = true; console.info('[vitrines] slow frames: the sky holds still'); }
    if (sky && !gov.frozen) { gov.skyDt += dt; if (gov.n % 2 === 0) { if (sky.frame(gov.skyDt, { still: calm.on })) moving = true; gov.skyDt = 0; } if (!calm.on && visible) live = true; } // the sky at half rate
    if (now - qT > 220) { qT = now; for (const j of new Set([sel, hot])) if (j >= 0 && specs[j] && quants[j]) quants[j].textContent = specs[j].quantity; }
    if (visible && (live || moving)) raf = requestAnimationFrame(tick); else last = 0;
  }

  // the models load when the ring comes near the viewport
  let starting = null;
  function start() { return (starting ||= load()); } // once, however many callers
  async function load() {
    let m; try { m = await import('./specimens.js'); } catch (err) { console.warn('[vitrines]', err); return; }
    mod = m;
    const dpr = Math.min(2, devicePixelRatio || 1);
    slabs.forEach((s, j) => {
      const art = s.querySelector('.vit-art'), cv = art.querySelector('canvas');
      const sp = mod.createSpecimen(cv, s.dataset.mode, { seed: j + 1, radius: innerWidth < 700 ? 18 : 22 });
      sp.resize(art.offsetWidth || 260, art.offsetHeight || 360, dpr); sp.warm(2.5); specs[j] = sp;
      if (quants[j]) quants[j].textContent = sp.quantity;
    });
    if (skyCv) { sky = mod.createSky(skyCv); sky.resize(stage.clientWidth, stage.clientHeight); sky.palette(mod.PALETTES[slabs[sel].dataset.mode]); sky.frame(0, { still: true }); }
    root.classList.add('drawn'); wake();
  }

  // ---- a vitrine opened full screen
  async function ensureRoom() {
    await start(); if (!mod) return null;
    if (!room) {
      const { createRoom } = await import('./room.js');
      room = createRoom({ calm, specimens: mod, items, slabs,
        onNavigate: (n) => { select(n, { animate: false }); safeHistory('replaceState', encodeCollection(n + 1), { vx: n }); },
        onClose: () => { wake(); } });
      room.wire({ prev: () => room.go(room.index - 1), next: () => room.go(room.index + 1), close: closeRoom });
    }
    return room;
  }
  async function openRoom(i, { push = true } = {}) {
    const r = await ensureRoom(); if (!r || r.isOpen) return;
    if (i !== sel) select(i, { animate: false });
    if (push) pushed = safeHistory('pushState', encodeCollection(i + 1), { vx: i }); // only then does Back close it
    r.open(i, { from: slabs[i] });
  }
  function closeRoom() {
    if (!room?.isOpen) return;
    if (pushed) { pushed = false; history.back(); return; } // popstate closes it, so Back and the close button agree
    room.close(); safeHistory('replaceState', location.pathname + location.search);
  }
  addEventListener('popstate', () => {
    const n = decodeCollection(location.hash);
    if (n) { if (!room?.isOpen) openRoom(n - 1, { push: false }); else if (room.index !== n - 1) room.go(n - 1); }
    else if (room?.isOpen) { pushed = false; room.close({ fromHistory: true }); }
  });
  root.querySelectorAll('.tm-enter').forEach((b) => b.addEventListener('click', () => openRoom(Number(b.dataset.i))));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) { start(); wake(); } }, { rootMargin: '200px 0px' }).observe(stage);
  } else { visible = true; start(); }
  new ResizeObserver(() => { if (!mod) return; if (sky) { sky.resize(stage.clientWidth, stage.clientHeight); sky.frame(0, { still: true }); } const dpr = Math.min(2, devicePixelRatio || 1); slabs.forEach((s, j) => { const art = s.querySelector('.vit-art'); if (specs[j] && art.offsetWidth) { specs[j].resize(art.offsetWidth, art.offsetHeight, dpr); specs[j].warm(0.5); } }); }).observe(stage);
  calm.onChange?.(() => wake());

  select(0, { animate: false });
  seen.clear(); tour(); // nothing explored until the visitor acts
  const linked = decodeCollection(location.hash); // a shared link to one collection opens it
  if (linked) { root.scrollIntoView({ block: 'center', behavior: 'instant' }); openRoom(linked - 1, { push: false }); }
  return { select };
}
