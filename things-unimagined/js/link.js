// Shareable moments: #at=v1/<act>/<progress>[/g<guess>][/l1]
// Versioned (v1), bounded (64 characters, at most 4 parts, every number clamped), and tolerant: anything it does
// not understand is ignored rather than trusted. Written with replaceState while scrolling, so it never floods the
// Back button; in-page jumps push one entry, so Back returns to where the visitor was.
export const LINK_VERSION = 'v1';
const ACTS = new Set(['scale']);
const MAX = 64;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function encode({ act, p, guess, lens }) {
  const parts = [LINK_VERSION, act, clamp(p, 0, 1).toFixed(4)];
  if (Number.isFinite(guess)) parts.push('g' + clamp(guess, -35, 27).toFixed(1));
  if (lens) parts.push('l1');
  return '#at=' + parts.join('/');
}

export function decode(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#at=') || hash.length > MAX) return null;
  const parts = hash.slice(4).split('/');
  if (parts.length < 3 || parts.length > 5 || parts[0] !== LINK_VERSION || !ACTS.has(parts[1])) return null;
  const p = Number(parts[2]);
  if (!Number.isFinite(p)) return null;
  const out = { act: parts[1], p: clamp(p, 0, 1), guess: undefined, lens: false };
  for (const t of parts.slice(3)) {
    if (/^g-?\d{1,2}(\.\d)?$/.test(t)) out.guess = clamp(Number(t.slice(1)), -35, 27);
    else if (t === 'l1') out.lens = true;
  }
  return out;
}

export const isOurs = (hash) => typeof hash === 'string' && hash.startsWith('#at=');

// A collection opened full screen: #at=v1/collection/01 to 07. Pushed when a vitrine opens, so Back closes it.
export const encodeCollection = (n) => `#at=${LINK_VERSION}/collection/${String(clamp(Math.round(n), 1, 7)).padStart(2, '0')}`;
export function decodeCollection(hash) {
  const m = typeof hash === 'string' && hash.length <= MAX && /^#at=v1\/collection\/0([1-7])$/.exec(hash);
  return m ? Number(m[1]) : null;
}
