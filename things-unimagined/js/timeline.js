// The single source of truth for the page and the canvas: native scroll position, read once per frame.
// Each act is a tall section with a sticky stage; its progress is (scrollY - top) / (height - viewport), 0 to 1.
// Positions are measured only on resize, fonts loading and layout changes, never per frame.
// Velocity is in viewport heights per second, signed (positive = scrolling down), lightly smoothed.
export function createTimeline() {
  const acts = [];
  let vh = innerHeight, y = scrollY, lastY = y, lastT = performance.now(), vel = 0;

  // On a width change (rotation, window resize) the act's length changes with the viewport, so keep the visitor at
  // the same progress inside it. Height-only changes (mobile address bars) are ignored: acts use svh.
  let lastW = innerWidth;
  function measure() {
    const widthChanged = innerWidth !== lastW;
    const keep = widthChanged ? acts.find((a) => a.span > 1 && y >= a.top && y <= a.top + a.span) : null;
    const kp = keep ? (y - keep.top) / keep.span : 0;
    lastW = innerWidth; vh = innerHeight;
    for (const a of acts) {
      let top = 0, el = a.el; while (el) { top += el.offsetTop; el = el.offsetParent; }
      a.top = top; a.height = a.el.offsetHeight; a.span = Math.max(1, a.height - vh);
    }
    if (keep) { y = Math.round(keep.top + kp * keep.span); scrollTo({ top: y, behavior: 'instant' }); }
  }
  function add(el, id) { const a = { el, id, top: 0, height: 0, span: 1 }; acts.push(a); measure(); return a; }
  const progress = (a, yy = y) => Math.min(1, Math.max(0, (yy - a.top) / a.span));
  // How much of the act's stage is on screen, 0 to 1 (used to fade the shared canvas in and out).
  const presence = (a) => Math.min(1, Math.max(0, (y + vh - a.top) / (vh * 0.35)), Math.max(0, (a.top + a.height - y) / (vh * 0.35)));
  const yFor = (a, p) => Math.round(a.top + Math.min(1, Math.max(0, p)) * a.span);

  function tick(now) {
    y = scrollY;
    const dt = Math.max(1, now - lastT);
    const raw = ((y - lastY) / dt) * 1000 / vh;
    vel = vel * 0.82 + raw * 0.18;
    if (Math.abs(vel) < 0.002) vel = 0;
    lastY = y; lastT = now;
  }

  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure, { passive: true });
  addEventListener('orientationchange', () => setTimeout(measure, 250), { passive: true });
  if (document.fonts) document.fonts.ready.then(measure);

  return { acts, add, measure, progress, presence, yFor, tick, get y() { return y; }, get vh() { return vh; }, get vel() { return vel; } };
}
