// Act 1 · Scale. "Where are you?"
// Model: the exponent e of the length you are looking at (10^e metres). Scroll sets e; so does the ruler control.
// Phases by act progress p: invitation, prediction, the plunge to the Planck length, the climb, the consequence.
// The climb glides between structures and settles on each one (an arrival), so every structure gets its moment;
// between arrivals, equal scroll still means equal ratios of size. Everything is a pure function of p, so scrubbing
// back is symmetric.
import { STRUCTURES, E_MIN, E_MAX, YOU, OBSERVED_FLOOR, structureAt, nearestStop, toPct, pow, powHTML, spokenLength, versusYou, lightTime, nearestRealm } from './realms.js';

const P = { invite: [0, 0.06], predict: [0.055, 0.14], plunge: [0.14, 0.17], travel: [0.17, 0.92], answer: [0.925, 1] };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// The climb as pieces: a dwell at each structure (a short, slow drift) and an eased glide to the next.
// Weights are in powers of ten, so a glide costs scroll in proportion to the ratio it covers.
const DRIFT = 0.05;
const dwell = (s) => (s.you ? 1.1 : s.realm ? 0.6 : 0.42);
const PIECES = [];
let TOTAL = 0;
STRUCTURES.forEach((s, i) => {
  PIECES.push({ kind: 'dwell', s, e0: s.e - DRIFT, e1: s.e + DRIFT, w: dwell(s), at: TOTAL }); TOTAL += dwell(s);
  const n = STRUCTURES[i + 1];
  if (n) { const w = Math.max(0.05, n.e - s.e - 2 * DRIFT); PIECES.push({ kind: 'glide', e0: s.e + DRIFT, e1: n.e - DRIFT, w, at: TOTAL }); TOTAL += w; }
});
function climb(u) {
  const x = clamp(u) * TOTAL;
  let k = PIECES.length - 1; while (k > 0 && PIECES[k].at > x) k--;
  const pc = PIECES[k], t = clamp((x - pc.at) / pc.w);
  return { e: pc.e0 + (pc.e1 - pc.e0) * (pc.kind === 'glide' ? ease(t) : t), arrived: pc.kind === 'dwell' ? pc.s : null };
}
function climbInverse(e) {
  e = clamp(e, E_MIN - DRIFT, E_MAX + DRIFT);
  for (const pc of PIECES) {
    if (e < Math.min(pc.e0, pc.e1) - 1e-9 || e > Math.max(pc.e0, pc.e1) + 1e-9) continue;
    if (pc.kind === 'dwell') return (pc.at + pc.w * clamp((e - pc.e0) / (pc.e1 - pc.e0))) / TOTAL;
    let lo = 0, hi = 1; const want = (e - pc.e0) / (pc.e1 - pc.e0);
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ease(m) < want) lo = m; else hi = m; }
    return (pc.at + pc.w * lo) / TOTAL;
  }
  return e <= E_MIN ? 0 : 1;
}

// exponent (and arrival) as a function of progress, and progress for an exponent on the climb
export function eAt(p) {
  if (p < P.plunge[0]) return { e: YOU.e + 0.45 * smooth(P.predict[0], P.predict[1], p), arrived: null };
  if (p < P.travel[0]) return { e: (YOU.e + 0.45) + (E_MIN - DRIFT - YOU.e - 0.45) * ease((p - P.plunge[0]) / (P.travel[0] - P.plunge[0])), arrived: null };
  if (p < P.travel[1]) return climb((p - P.travel[0]) / (P.travel[1] - P.travel[0]));
  return { e: E_MAX + DRIFT, arrived: STRUCTURES[STRUCTURES.length - 1] };
}
export const pAt = (e) => P.travel[0] + climbInverse(e) * (P.travel[1] - P.travel[0]);
// fade window for a phase: in over `f`, out over `f`
const win = ([a, b], p, f = 0.02) => (a === 0 ? 1 : smooth(a, a + f, p)) * (b === 1 ? 1 : 1 - smooth(b - f, b, p));

// links to other museum pages: same site normally; the hosted single-file preview points them at staging
const SITE = window.__siteBase || '';
// a length in plain words: "a ten-thousandth of a metre", "a million kilometres"
const SMALL = ['a metre', 'a tenth of a metre', 'a centimetre', 'a millimetre', 'a ten-thousandth of a metre', 'a hundred-thousandth of a metre', 'a micrometre, a millionth of a metre', 'a ten-millionth of a metre', 'a hundred-millionth of a metre', 'a nanometre, a billionth of a metre', 'a ten-billionth of a metre', 'a hundred-billionth of a metre', 'a trillionth of a metre'];
const LARGE = ['a metre', 'ten metres', 'a hundred metres', 'a kilometre', 'ten kilometres', 'a hundred kilometres', 'a thousand kilometres', 'ten thousand kilometres', 'a hundred thousand kilometres', 'a million kilometres', 'ten million kilometres', 'a hundred million kilometres', 'a billion kilometres', 'ten billion kilometres', 'a hundred billion kilometres', 'a trillion kilometres', 'about a light-year'];
export function inWords(e) {
  const n = Math.round(e);
  if (n < 0) return -n < SMALL.length ? SMALL[-n] : `one part in 10${pow(-n).slice(2)} of a metre`;
  return n < LARGE.length ? LARGE[n] : `about 10${pow(n - 16).slice(2)} light-years`;
}
const WORDS = ['', 'ten', 'a hundred', 'a thousand', 'ten thousand', 'a hundred thousand', 'a million', 'ten million', 'a hundred million', 'a billion', 'ten billion', 'a hundred billion', 'a trillion'];
const factor = (n) => (n < WORDS.length ? WORDS[n] : `10${pow(n).slice(2)}`);

export function createScaleAct(root, { timeline, calm, link, onArrive = () => {} }) {
  const $ = (s) => root.querySelector(s);
  const act = timeline.add(root, 'scale');
  const phases = [...root.querySelectorAll('[data-phase]')].map((el) => ({ el, name: el.dataset.phase, o: -1 }));
  const title = $('.act-title');
  const predictText = $('.reveal-words.predict');
  const ro = { pow: $('.ro-pow'), toward: $('.ro-toward'), name: $('.ro-name'), chip: $('.ro-chip'), size: $('.ro-sizetext'), line: $('.ro-line'), vs: $('.ro-vs'), zeros: $('.ro-zeros'), light: $('.ro-light'), link: $('.ro-link') };
  const guess = $('#guess'), guessOut = $('#guess-out'), scaleIn = $('#scale-e');
  const marks = { now: $('.mark-now'), guess: $('.mark-guess') };
  const answer = $('#answer-guess'), p10 = $('#p10-link'), lensBtn = $('.lens-btn');
  const stage = $('.act-stage');
  const st = { p: 0, e: YOU.e, here: null, toward: false, arrived: null, guess: undefined, guessTouched: false, lensBtn: false, lensPointer: null, lastPow: null, lastKey: '', lastVs: null, lastAnswer: '' };

  // ruler ticks: with JavaScript they jump to that structure (and are shareable moments); without, they open the realm
  root.querySelectorAll('.tick').forEach((a) => {
    const e = Number(a.dataset.e);
    a.href = link.encode({ act: 'scale', p: pAt(e) });
    a.addEventListener('click', (ev) => { ev.preventDefault(); link.go({ act: 'scale', p: pAt(e) }, true); });
  });

  // the guess (prediction): a real range input, so it works with keys, touch, switch access and screen readers
  // the guess, read back in plain words while dragging (never naming a structure, so it stays a guess)
  const gOut = $('.g-words');
  const showGuess = () => {
    const g = st.guess;
    if (st.guessTouched) { guessOut.innerHTML = `${powHTML(g)} m`; gOut.textContent = inWords(g); }
    guess.setAttribute('aria-valuetext', st.guessTouched ? `${spokenLength(g)}, ${inWords(g)}` : 'not placed yet');
    root.classList.toggle('has-guess', st.guessTouched);
    root.style.setProperty('--g', ((Number(guess.value) + 35) / 62).toFixed(4));
    marks.guess.style.setProperty('--x', toPct(g) + '%');
    st.lastAnswer = '';
  };
  guess.addEventListener('input', () => { st.guess = Number(guess.value); st.guessTouched = true; showGuess(); link.dirty(); });
  st.guess = Number(guess.value); showGuess();
  // the safety net: from the climb, one press returns to the guess with the mark focused
  $('.guess-nudge').addEventListener('click', () => { scrollTo({ top: timeline.yFor(act, 0.1), behavior: 'instant' }); guess.focus({ preventScroll: true }); });

  // the scale control mirrors the exponent; changing it moves the page (scroll stays the single source of truth)
  scaleIn.addEventListener('input', () => { const y = timeline.yFor(act, pAt(Number(scaleIn.value))); scrollTo({ top: y, behavior: 'instant' }); });

  // focusing anything inside a phase that is not showing brings that phase into view
  const CENTRE = { invite: 0.02, predict: 0.1, travel: 0.5, answer: 0.96 };
  root.addEventListener('focusin', (ev) => {
    const ph = ev.target.closest('[data-phase]');
    if (!ph || ev.target === scaleIn) return;
    const want = CENTRE[ph.dataset.phase]; if (want === undefined) return;
    const [a, b] = P[ph.dataset.phase] || [0, 1];
    if (st.p < a || st.p > b) scrollTo({ top: timeline.yFor(act, want), behavior: 'instant' });
  });

  // the lens: press and hold on the scene (touch and hold on phones) or the button
  lensBtn.addEventListener('click', () => { st.lensBtn = !st.lensBtn; lensBtn.setAttribute('aria-pressed', String(st.lensBtn)); link.dirty(); });
  let hold = 0, downAt = null;
  const interactive = (t) => t.closest('a, button, input, label, output, select, textarea, .guess, .phase p, .phase h2, .phase h3, .ruler');
  stage.addEventListener('pointerdown', (ev) => {
    if (interactive(ev.target) || ev.button > 0) return;
    downAt = [ev.clientX, ev.clientY];
    clearTimeout(hold);
    hold = setTimeout(() => { st.lensPointer = { x: ev.clientX, y: ev.clientY }; root.classList.add('lens-on'); }, ev.pointerType === 'touch' ? 260 : 90);
  });
  stage.addEventListener('pointermove', (ev) => {
    if (st.lensPointer) st.lensPointer = { x: ev.clientX, y: ev.clientY };
    else if (downAt && Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 12) clearTimeout(hold);
  });
  const release = () => { clearTimeout(hold); downAt = null; st.lensPointer = null; root.classList.remove('lens-on'); };
  stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release); stage.addEventListener('pointerleave', release);
  stage.addEventListener('contextmenu', (ev) => { if (st.lensPointer) ev.preventDefault(); });

  // where the scene is centred (NDC offset): beside the text on wide screens; on narrow ones, below the text
  // while it is at the top and above the readout while it is at the bottom
  function focus() {
    if (innerWidth >= 900) return [0.24, 0.02, 1];
    // narrow screens: during the climb the scene shrinks into the space above the readout
    const t = win([P.plunge[0], P.travel[1]], st.p, 0.02);
    return [0, -0.4 + 0.84 * t, 1 - 0.5 * t];
  }
  function lens() {
    if (st.p < P.plunge[0] || st.p > P.travel[1]) return null;
    const r = Math.min(innerWidth, innerHeight) * (innerWidth < 760 ? 0.2 : 0.17);
    if (st.lensPointer) return { x: st.lensPointer.x, y: st.lensPointer.y, r };
    if (st.lensBtn) { const [fx, fy] = focus(); return { x: innerWidth * (0.5 + fx / 2), y: innerHeight * (0.5 - fy / 2), r }; }
    return null;
  }

  function answerText() {
    if (!st.guessTouched) return 'You did not place a mark. Scroll back up to make a guess and see how far it lands from you.';
    const d = st.guess - YOU.e, n = Math.round(Math.abs(d));
    if (n === 0) return `Your mark, ${pow(st.guess)} m, was within a power of ten of a person.`;
    const dir = d < 0 ? 'small' : 'large';
    return `Your mark, ${pow(st.guess)} m, was ${n} ${n === 1 ? 'power' : 'powers'} of ten too ${dir}: a person is ${factor(n)} times ${d < 0 ? 'larger' : 'smaller'} than you placed them.`;
  }

  // the readout for one structure (or the one ahead, while gliding toward it)
  function describe(s, toward) {
    ro.toward.textContent = toward ? 'On the way to' : '';
    ro.name.textContent = s.name;
    ro.chip.textContent = s.cls;
    ro.chip.dataset.cls = s.realm ? 'realm' : s.cls.split(/[ ,]/)[0].toLowerCase();
    ro.size.textContent = s.size;
    ro.line.textContent = s.line;
    const r = s.realm ? s : nearestRealm(s.e);
    ro.link.href = `${SITE}/exhibitions/from-within/realms/${r.id}/`;
    ro.link.textContent = s.realm ? `Enter ${r.name.replace('You · ', '')} in FROM WITHIN →` : `The nearest realm in FROM WITHIN: ${r.name.replace('You · ', '')} →`;
    p10.href = `${SITE}/experiments/powers-of-ten/?a=vessel&b=${r.id}`;
    root.dataset.realm = s.id;
    root.classList.toggle('unobserved', s.e < OBSERVED_FLOOR);
  }

  // Called every frame by the page loop (or on change in calm mode). Returns what the canvas needs.
  function update(p) {
    st.p = p;
    let { e, arrived } = eAt(p);
    if (calm.on && p >= P.plunge[0]) {
      if (p < P.travel[0]) { e = p < (P.plunge[0] + P.travel[0]) / 2 ? YOU.e : E_MIN; arrived = null; }
      else { e = nearestStop(e); arrived = STRUCTURES.find((s) => s.e === e) || null; }
    }
    st.e = e;
    for (const ph of phases) {
      const o = +win(P[ph.name] || [0, 1], p).toFixed(3);
      if (o !== ph.o) { ph.o = o; ph.el.style.setProperty('--o', o); ph.el.classList.toggle('is-off', o < 0.04); }
    }
    // words of the title fall away as you leave; the prediction's words arrive as you scroll in
    root.style.setProperty('--ruler', smooth(0.035, 0.06, p).toFixed(3)); root.classList.toggle('ruler-off', p < 0.045);
    if (title) title.style.setProperty('--rv', (1 - smooth(0.01, 0.055, p)).toFixed(3));
    if (predictText) predictText.style.setProperty('--rv', smooth(0.058, 0.095, p).toFixed(3));

    // the number
    const k = Math.round(e);
    if (k !== st.lastPow) { st.lastPow = k; ro.pow.innerHTML = powHTML(e); }
    // what you are at, or heading toward
    const where = arrived ? { s: arrived, toward: false } : structureAt(e);
    const key = where.s.id + (where.toward ? '>' : '@');
    if (key !== st.lastKey) {
      st.lastKey = key; describe(where.s, where.toward);
      scaleIn.setAttribute('aria-valuetext', `${spokenLength(e)}: ${where.toward ? 'on the way to ' : ''}${where.s.name}`);
    }
    // an arrival: the name rises, the ruler answers, and (if sound is on) a chime at the structure's pitch
    const arr = p >= P.travel[0] && p <= P.travel[1] ? arrived : null;
    if (arr !== st.arrived) {
      st.arrived = arr;
      root.classList.toggle('arrived', !!arr);
      if (arr && !calm.on) { ro.name.classList.remove('rise'); void ro.name.offsetWidth; ro.name.classList.add('rise'); }
      if (arr) onArrive(arr);
    }
    // compared with you, in words and as the whole number; exact lengths when arrived, the scale's otherwise
    const metres = arrived ? arrived.m : 10 ** e;
    const vs = versusYou(metres);
    if (vs.key !== st.lastVs) {
      st.lastVs = vs.key;
      ro.vs.textContent = vs.words;
      ro.zeros.textContent = vs.digits;
      const lt = lightTime(metres);
      ro.light.textContent = e < 8 || !lt ? '' : lt.startsWith('longer') ? 'Light has not had time to cross it in the whole age of the universe.' : `Light takes ${lt} to cross it.`;
    }
    stage.dataset.verb = p >= P.plunge[0] && p <= P.travel[1] ? 'Hold · 10× closer' : p < P.plunge[0] ? 'Scroll' : '';
    const climbing = p >= P.travel[0];
    root.classList.toggle('at-you', climbing && arrived === YOU && p < P.travel[1]);
    root.classList.toggle('passed-you', climbing && e > YOU.e - 0.2);
    root.classList.toggle('climbing', p >= P.plunge[0] && p <= P.travel[1]);
    if (document.activeElement !== scaleIn) scaleIn.value = clamp(e, E_MIN, E_MAX).toFixed(2);
    marks.now.style.setProperty('--x', toPct(e) + '%');
    const a = answerText(); if (a !== st.lastAnswer) { st.lastAnswer = a; answer.textContent = a; }
    return { e, lens: lens(), focus: focus(), presence: timeline.presence(act), arrived: arr };
  }

  return {
    act, update, phases: P, pAt,
    state: () => ({ act: 'scale', p: st.p, guess: st.guessTouched ? st.guess : undefined, lens: st.lensBtn }),
    restore(s) {
      if (Number.isFinite(s.guess)) { guess.value = s.guess; st.guess = s.guess; st.guessTouched = true; showGuess(); }
      if (s.lens !== st.lensBtn) { st.lensBtn = !!s.lens; lensBtn.setAttribute('aria-pressed', String(st.lensBtn)); }
    },
    get realm() { const w = st.arrived ? { s: st.arrived } : structureAt(st.e); return w.s; }, get e() { return st.e; },
  };
}
