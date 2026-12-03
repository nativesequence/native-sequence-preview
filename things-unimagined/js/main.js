// Things Unimagined — Unified Flagship Experience Orchestrator
// Combines Prototype C's native-scroll 62-powers-of-ten architecture & 100/100 rigor,
// Prototype A's frontier GPU/audio/preloader/FLIP craft, and Prototype B's real multi-exhibition
// detail previews, spatial sculpture switcher, liquid glass pill, telemetry, and guided discovery.

window.__siteBase = 'https://staging.things-unimagined.pages.dev';

import { createTimeline } from './timeline.js';
import { createScaleAct } from './act-scale.js';
import { createDeck } from './deck.js';
import { createLobby } from './lobby.js';
import { createTerritory } from './territory.js';
import { createDiscovery } from './discovery.js';
import { createMatterFinale } from './matter-finale.js';
import { runPreloader } from './preloader.js';
import { createCalm, createCursor, createSound, createShare, createLiquidNav, createWhipLinks } from './ui.js';
import { encode, decode, isOurs } from './link.js';
import { REALMS, YOU, nearestRealm } from './realms.js';

const html = document.documentElement;
const params = new URLSearchParams(location.search);
const conn = navigator.connection || {};
const lowPower = !!conn.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
const coarse = matchMedia('(pointer: coarse)').matches;

const timeline = createTimeline();
let running = false, last = performance.now(), t0 = last, frozen = 0, lastKey = '', slow = 0;
const dirty = { v: true };
let deck = null;

const calm = createCalm(document.getElementById('calm-btn'), () => {
  dirty.v = true;
  if (deck) deck.layout();
  wake();
});
const cursor = createCursor(calm);
const sound = createSound(
  [document.getElementById('sound-btn'), document.getElementById('top-sound-btn')],
  document.getElementById('top-sound-wave'),
  calm
);
const liquidNav = createLiquidNav(document.getElementById('nav-pill'), calm);
createWhipLinks(calm);

// Deep links (#at=v1/scale/... and #at=v1/collection/NN)
let restoring = false, writeT = 0;
const safeHistory = (fn, url) => {
  try { history[fn](fn === 'replaceState' ? history.state : null, '', url); } catch {}
};
const link = {
  encode,
  dirty() { clearTimeout(writeT); writeT = setTimeout(write, 350); },
  go(s, push) { if (push) safeHistory('pushState', encode({ ...act.state(), ...s })); apply(s); },
};
function write() {
  if (restoring) return;
  const s = act.state();
  const inside = timeline.y > act.act.top + 4 && timeline.y <= act.act.top + act.act.height - timeline.vh;
  if (inside) {
    const h = encode(s);
    if (location.hash !== h && (!location.hash || isOurs(location.hash))) safeHistory('replaceState', h);
  } else if (isOurs(location.hash) && decode(location.hash)) {
    safeHistory('replaceState', location.pathname + location.search);
  }
}
function apply(s) {
  if (!s) return;
  restoring = true;
  act.restore(s);
  timeline.measure();
  scrollTo({ top: timeline.yFor(act.act, s.p), behavior: 'instant' });
  requestAnimationFrame(() => { restoring = false; wake(); });
}

// Core interactive sections
const act = createScaleAct(document.getElementById('scale'), {
  timeline,
  calm,
  link,
  onArrive: (s) => {
    if (sound.on) {
      sound.chime(s.e);
      try { navigator.vibrate && navigator.vibrate(8); } catch {}
    }
  },
});
deck = createDeck(document.getElementById('discoveries'), { timeline, calm });
const lobby = createLobby({ calm, onWake: () => { dirty.v = true; wake(); } });
createTerritory(document.querySelector('.vit'), { calm });
createDiscovery({ calm, timeline, act, lobby });
createMatterFinale(document.getElementById('matter-finale'), { calm });

// Right-edge scroll progress indicator (Prototype A)
const scrollBar = document.getElementById('scroll-indicator-bar');

// Back-to-top control
document.getElementById('footer-top-btn')?.addEventListener('click', () => {
  scrollTo({ top: 0, behavior: calm.on ? 'instant' : 'smooth' });
});

html.classList.add('scroll-ready');

const fromLink = decode(location.hash);
runPreloader({ calm, skip: !!fromLink });
if (fromLink) { history.scrollRestoration = 'manual'; apply(fromLink); }
addEventListener('popstate', () => { const s = decode(location.hash); if (s) apply(s); });
addEventListener('hashchange', () => { const s = decode(location.hash); if (s) apply(s); });
createShare(document.getElementById('share-btn'), () => location.origin + location.pathname + encode(act.state()));

document.querySelectorAll('[data-hint-touch]').forEach((el) => {
  if (coarse) el.textContent = el.dataset.hintTouch;
});

// GPU Telemetry Badge (Prototype B)
const gpuBadge = document.getElementById('gpu-badge');
const gpuBadgeText = document.getElementById('gpu-badge-text');
let hasWebGPU = false;
function setGpuTelemetry(label, active) {
  if (gpuBadgeText) gpuBadgeText.textContent = label;
  if (gpuBadge) gpuBadge.dataset.state = active ? 'gpu' : 'poster';
}
if ('gpu' in navigator) {
  navigator.gpu.requestAdapter().then((adapter) => {
    if (adapter) {
      hasWebGPU = true;
      if (tier === 'webgl') setGpuTelemetry('WEBGPU · HARDWARE', true);
    }
  }).catch(() => {});
}

// Rendering tiers: hardware GPU canvas vs poster fallback
const canvas = document.getElementById('field');
let stage = null, tier = 'poster';
const want = params.get('tier');
const poster = document.querySelector('.poster');
let posterRealm = '';
const plateURL = (id) => `./assets/plates/${id}.webp`;

function setPoster(e) {
  if (!poster) return;
  const r = nearestRealm(e), id = Math.abs(r.e - e) < 0.8 ? r.id : '';
  if (id === posterRealm) return;
  posterRealm = id;
  if (!id) { poster.classList.add('empty'); return; }
  poster.classList.remove('empty');
  poster.querySelector('img').src = plateURL(id);
  const i = REALMS.indexOf(r);
  for (const k of [i - 1, i + 1]) if (REALMS[k]) { const n = new Image(); n.src = plateURL(REALMS[k].id); }
}

async function startCanvas() {
  if (want === 'poster' || (lowPower && want !== 'webgl')) {
    return usePoster(lowPower ? 'Save-Data or low-power device' : 'requested');
  }
  try {
    const { createStage } = await import('./stage.js');
    stage = createStage(canvas, {
      count: coarse || innerWidth < 760 ? 22528 : 49152,
      dprCap: coarse ? 1.5 : 1.75,
      allowSoftware: want === 'webgl' || want === 'webgl-auto',
    });
  } catch (err) {
    console.warn('[scroll] canvas unavailable:', err);
    stage = null;
  }
  if (!stage) return usePoster('WebGL2 unavailable or software-rendered');
  tier = 'webgl';
  html.dataset.tier = 'webgl';
  setGpuTelemetry(hasWebGPU ? 'WEBGPU · HARDWARE' : 'WEBGL2 · 60FPS', true);
  sizeCanvas();
  dirty.v = true;
  wake();
  requestAnimationFrame(() => canvas.classList.add('on'));
}

function usePoster(reason) {
  if (stage) { canvas.classList.remove('on'); stage = null; }
  tier = 'poster';
  html.dataset.tier = 'poster';
  html.dataset.tierReason = reason;
  setGpuTelemetry('POSTER · 100 PERF', false);
  dirty.v = true;
  wake();
}

function sizeCanvas() { if (stage) stage.resize(innerWidth, innerHeight); dirty.v = true; }
addEventListener('resize', () => { sizeCanvas(); wake(); }, { passive: true });

// Pointer smoothing + cursor iridescence energy
const pointer = { x: 0, y: 0, sx: 0, sy: 0, nx: 0.5, ny: 0.5, energy: 0 };
addEventListener('pointermove', (ev) => {
  const nx = ev.clientX / Math.max(1, innerWidth);
  const ny = ev.clientY / Math.max(1, innerHeight);
  const dist = Math.hypot(nx - pointer.nx, ny - pointer.ny);
  pointer.nx = nx; pointer.ny = ny;
  pointer.x = nx - 0.5; pointer.y = ny - 0.5;
  pointer.energy = Math.min(1, pointer.energy + dist * 6);
}, { passive: true });

function wake() {
  if (!running && !document.hidden) {
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }
}
addEventListener('scroll', () => { wake(); link.dirty(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); wake(); } });

// Scale-driven color temperature
const TINTS = [
  [-35, [0.035, 0.036, 0.046]], [-19, [0.05, 0.05, 0.062]], [-10, [0.06, 0.062, 0.072]],
  [-6, [0.085, 0.072, 0.058]], [0.2, [0.095, 0.075, 0.058]], [3, [0.07, 0.068, 0.062]],
  [7, [0.048, 0.064, 0.088]], [13, [0.045, 0.05, 0.072]], [21, [0.062, 0.05, 0.078]],
  [27, [0.04, 0.04, 0.052]],
];
function tint(e) {
  let i = 0;
  while (i < TINTS.length - 2 && TINTS[i + 1][0] < e) i++;
  const [e0, a] = TINTS[i], [e1, b] = TINTS[i + 1];
  const t = Math.min(1, Math.max(0, (e - e0) / (e1 - e0)));
  return a.map((v, k) => v + (b[k] - v) * t);
}
let lastTint = '';
const actEl = document.getElementById('scale');
function setTint(c) {
  const v = c.map((x) => Math.round(x * 255)).join(' ');
  if (v !== lastTint) { lastTint = v; actEl.style.setProperty('--tint', v); }
}

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  timeline.tick(now);
  const p = timeline.progress(act.act);
  const s = act.update(p);
  const vel = calm.on ? 0 : timeline.vel;
  deck.update(vel);
  cursor.update(dt);
  liquidNav.update(vel);
  sound.update(s.e, vel, s.presence, dt);

  // Scroll indicator bar
  if (scrollBar) {
    const maxY = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    scrollBar.style.transform = `scaleY(${Math.min(1, Math.max(0, timeline.y / maxY)).toFixed(4)})`;
  }

  if (!calm.on) {
    pointer.sx += (pointer.x - pointer.sx) * 0.04;
    pointer.sy += (pointer.y - pointer.sy) * 0.04;
    pointer.energy *= Math.pow(0.08, dt / 1000);
  }

  if (tier === 'webgl' && stage && want !== 'webgl' && !calm.on && s.presence > 0) {
    const q = stage.quality;
    slow = q.level >= 2 && q.frameMs > 40 ? slow + dt : 0;
    if (slow > 3000) usePoster('frames too slow on this device');
  }

  const bg = tint(s.e);
  setTint(bg);

  const door = tier === 'webgl' && stage && s.presence <= 0 ? lobby.frame(now, dt) : null;
  if (door) {
    canvas.style.opacity = door.fade.toFixed(3);
    const time = calm.on ? (frozen ||= (now - t0) / 1000) : ((frozen = 0), (now - t0) / 1000);
    const key = calm.on ? `door|${door.cx | 0}|${door.cy | 0}|${door.r | 0}|${canvas.width}` : '';
    if (!calm.on || key !== lastKey || dirty.v) {
      lastKey = key; dirty.v = false;
      const eDoor = YOU.e + 0.35;
      const zoom = (0.8 * door.r) / (innerHeight / 2) / (0.94 * 10 ** (YOU.e - eDoor));
      stage.render({
        e: eDoor, lens: null, vel: 0, time,
        yaw: calm.on ? 0 : Math.sin(time * 0.2) * 0.3, pitch: 0.3,
        intensity: 1, bg: [0.067, 0.067, 0.059],
        shiftX: (door.cx / innerWidth) * 2 - 1, shiftY: 1 - (door.cy / innerHeight) * 2,
        zoom, clip: { cx: door.cx, cy: door.cy, r: door.r },
        ptr: [pointer.nx, pointer.ny, 0, 0],
      });
    }
  } else if (tier === 'webgl' && stage) {
    canvas.style.opacity = s.presence.toFixed(3);
    const time = calm.on ? (frozen ||= (now - t0) / 1000) : ((frozen = 0), (now - t0) / 1000);
    const key = calm.on ? `${s.e}|${s.focus[1].toFixed(2)}|${s.lens ? s.lens.x + ',' + s.lens.y : ''}|${canvas.width}x${canvas.height}|${s.presence > 0}` : '';
    if (s.presence > 0 && (!calm.on || key !== lastKey || dirty.v)) {
      lastKey = key; dirty.v = false;
      stage.render({
        e: s.e, lens: s.lens, vel: Math.max(-1, Math.min(1, vel / 4)), time,
        yaw: (calm.on ? 0 : Math.sin(time * 0.07) * 0.38) + pointer.sx * 0.5,
        pitch: 0.3 + pointer.sy * 0.3,
        intensity: 1, bg,
        shiftX: s.focus[0], shiftY: s.focus[1], zoom: s.focus[2],
        ptr: [pointer.nx, pointer.ny, calm.on ? 0 : pointer.energy, 0],
      });
    }
  } else if (tier === 'poster') {
    if (p > 0.03) setPoster(s.e);
    else if (posterRealm) { poster.classList.add('empty'); posterRealm = ''; }
  }

  const moving = Math.abs(timeline.vel) > 0.01;
  const animate = ((s.presence > 0 || lobby.busy) && tier === 'webgl' && !calm.on) || sound.on;
  const again = dirty.v;
  dirty.v = false;
  if ((animate || moving || again) && !document.hidden) requestAnimationFrame(frame);
  else running = false;
}
wake();

const later = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 900 }) : setTimeout(fn, 250));
if (document.readyState === 'complete') later(startCanvas);
else addEventListener('load', () => later(startCanvas), { once: true });

window.__tu = { timeline, act, lobby, get stage() { return stage; }, get tier() { return tier; }, calm };
