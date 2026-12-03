// Every structure on the scale, smallest to largest: the nineteen realms of FROM WITHIN (same names and lengths as
// the homepage ruler) and the landmarks between them.
// `e` is log10 of the characteristic length in metres. Realm positions come from the ruler's own placement (axis
// 10^-35.5 m to 10^27.5 m), so this act and the ruler can never disagree. Landmark lengths are well-established
// published values, rounded; `cls` says how we know each one, as the museum classifies knowledge.
// Below about 10^-19 m nothing has been observed: that stretch is marked only by experimental limits and by theory,
// and says so.
const AXIS_MIN = -35.5, AXIS_SPAN = 63;
const at = (pct) => +(AXIS_MIN + (pct / 100) * AXIS_SPAN).toFixed(2);
const lg = (m) => +Math.log10(m).toFixed(2);

export const REALMS = [
  { id: 'planck', line: "The Planck length: the scale at which physicists expect space and time to stop behaving smoothly.", name: 'Spacetime Foam', size: '10⁻³⁵ m', e: at(1.12), kind: 'Interpretation' },
  { id: 'neutrino', line: "Neutrinos stream through your body by the trillions every second, almost never touching anything.", name: 'The Neutrino Wind', size: '10⁻¹⁸ m', e: at(28.4), kind: 'Interpretation' },
  { id: 'quarks', line: "Inside every proton and neutron: three quarks held by gluons, carriers of the strongest force known.", name: 'Quarks & Gluon Fire', size: '10⁻¹⁵ m', e: at(32.9), kind: 'Interpretation' },
  { id: 'electron', line: "Hydrogen's electron, drawn as the probability of where a measurement would find it.", name: 'The Electron Cloud', size: '10⁻¹⁰ m', e: at(41.06), kind: 'Computed: exact samples of |ψ|²' },
  { id: 'helix', line: "DNA: two strands about 2 nm wide, carrying the instructions for building you.", name: 'The Living Helix', size: '10⁻⁹ m', e: at(42.54), kind: 'Interpretation' },
  { id: 'machinery', line: "Hemoglobin: four protein chains and four iron atoms, carrying oxygen through your blood.", name: 'Molecular Machinery', size: '10⁻⁸ m', e: at(43.34), kind: 'Interpretation' },
  { id: 'cell', line: "A living cell, about 8 µm across: the smallest thing that is alive.", name: 'The Living Cell', size: '10⁻⁵ m', e: at(48.24), kind: 'Interpretation' },
  { id: 'neural', line: "Neurons and their branches. Your brain holds about 86 billion of them.", name: 'The Neural Web', size: '10⁻³ m', e: at(51.11), kind: 'Interpretation' },
  { id: 'vessel', line: "You are here. About 1.7 m: the only size on this scale that you know from the inside.", name: 'You · The Warm Vessel', size: '10⁰ m', e: at(56.71), kind: 'Interpretation', you: true },
  { id: 'horizon', line: "Earth, 12,742 km across. Everyone you have ever known lives on it.", name: 'The Pale Horizon', size: '10⁷ m', e: at(67.63), kind: 'Interpretation' },
  { id: 'solar', line: "The planets out to Neptune, about 9 billion km across.", name: 'The Solar System', size: '10¹³ m', e: at(76.91), kind: 'Interpretation' },
  { id: 'oort', line: "A vast shell of icy bodies thought to surround the Sun. It has never been seen directly.", name: 'The Oort Cloud', size: '10¹⁶ m', e: at(82.5), kind: 'Interpretation' },
  { id: 'nursery', line: "Clouds of gas and dust where new stars are forming now.", name: 'The Nebular Nursery', size: '10¹⁷ m', e: at(83.9), kind: 'Interpretation' },
  { id: 'neighborhood', line: "The stars around the Sun, out to a few thousand light-years.", name: 'The Stellar Neighborhood', size: '10¹⁹ m', e: at(87.28), kind: 'Interpretation' },
  { id: 'milkyway', line: "Our galaxy: a few hundred billion stars, about 100,000 light-years across.", name: 'The Milky Way', size: '10²¹ m', e: at(89.64), kind: 'Interpretation' },
  { id: 'localgroup', line: "The Milky Way, Andromeda and dozens of smaller galaxies, bound together by gravity.", name: 'The Local Group', size: '10²³ m', e: at(92.8), kind: 'Interpretation' },
  { id: 'laniakea', line: "About 100,000 galaxies flowing toward a common centre. Its name is Hawaiian for 'immeasurable heaven'.", name: 'Laniakea Supercluster', size: '10²⁵ m', e: at(95.55), kind: 'Interpretation' },
  { id: 'cosmicweb', line: "Galaxies strung along filaments around vast empty voids: the largest pattern in the universe.", name: 'The Cosmic Web', size: '10²⁵ m', e: at(96.25), kind: 'Interpretation' },
  { id: 'universe', line: "Everything whose light has had time to reach us: about 93 billion light-years across.", name: 'The Observable Universe', size: '10²⁷ m', e: at(99.12), kind: 'Interpretation' },
].map((r) => ({ ...r, m: r.you ? 1.7 : 10 ** r.e, realm: true, cls: 'A realm of FROM WITHIN' }));

// Landmarks: real things at real sizes, so every step of the scale holds something.
export const LANDMARKS = [
  { id: 'gut', name: 'Where the forces may unite', m: (2e-32), size: 'about 10⁻³² m', cls: 'Theory',
    line: 'Grand unified theories predict that the strong, weak and electromagnetic forces merge into one force at about this distance. No experiment reaches it.' },
  { id: 'omg', name: 'The most energetic particle ever detected', m: (3.9e-27), size: 'about 4 × 10⁻²⁷ m', cls: 'Computed from a measurement',
    line: 'A cosmic ray caught over Utah in 1991 carried 3.2 × 10²⁰ electronvolts, the energy of a well-thrown baseball. This is its wavelength.' },
  { id: 'km3net', name: 'The most energetic neutrino ever recorded', m: (5.6e-24), size: 'about 6 × 10⁻²⁴ m', cls: 'Computed from a measurement',
    line: 'Seen in 2023 by a detector on the floor of the Mediterranean Sea, with about 220 PeV of energy. This is its wavelength.' },
  { id: 'electronlimit', name: 'The electron, if it has a size', m: (1e-22), size: 'smaller than about 10⁻²² m', cls: 'Measurement limit',
    line: 'Every experiment so far finds the electron to be a point. If it has a size at all, it is smaller than this.' },
  { id: 'lhc', name: 'The finest distance ever resolved', m: (1e-19), size: 'about 10⁻¹⁹ m', cls: 'Measured',
    line: 'The Large Hadron Collider resolves distances near this. Quarks and electrons still look like points here.' },
  { id: 'nucleus', name: 'A uranium nucleus', m: (1.5e-14), size: 'about 1.5 × 10⁻¹⁴ m', cls: 'Measured',
    line: '92 protons and 146 neutrons in one ball, about twenty thousand times narrower than the atom around it, yet holding nearly all its mass.' },
  { id: 'innershell', name: 'The innermost electrons of uranium', m: (1.2e-12), size: 'about 10⁻¹² m', cls: 'Computed',
    line: 'Pulled in by 92 protons, uranium\'s two innermost electrons stay within about a hundredth of the width of a hydrogen atom.' },
  { id: 'buckyball', name: 'A buckyball', m: (1e-9), size: 'about 1 nm', cls: 'Measured',
    line: 'Sixty carbon atoms in the pattern of a football, discovered in 1985.' },
  { id: 'ribosome', name: 'A ribosome', m: (2.5e-8), size: 'about 25 nm', cls: 'Measured',
    line: 'The machine that builds every protein in your body, reading genetic instructions three letters at a time.' },
  { id: 'virus', name: 'SARS-CoV-2', m: (1e-7), size: 'about 0.1 µm', cls: 'Measured',
    line: 'The virus behind COVID-19, crown of spike proteins included.' },
  { id: 'bacterium', name: 'An E. coli bacterium', m: (2e-6), size: 'about 2 µm long', cls: 'Measured',
    line: 'One of the trillions of bacteria living in your gut.' },
  { id: 'hair', name: 'The width of a human hair', m: (7e-5), size: 'about 0.07 mm', cls: 'Measured',
    line: 'Several of the cells in your body would fit across it side by side.' },
  { id: 'snowflake', name: 'A snow crystal', m: (2e-3), size: 'about 2 mm', cls: 'Measured',
    line: 'Six arms grown from one seed of ice. Each arm grows in the same air, so each matches the others.' },
  { id: 'bee', name: 'A honeybee', m: (1.5e-2), size: 'about 1.5 cm', cls: 'Measured',
    line: 'A worker visits hundreds of flowers on a single day of foraging.' },
  { id: 'hand', name: 'Your hand', m: (0.19), size: 'about 19 cm', cls: 'Measured',
    line: 'Wrist to fingertip. Everything on this scale was measured by hands like it.' },
  { id: 'whale', name: 'A blue whale', m: (25), size: 'about 25 m, up to 30 m', cls: 'Measured',
    line: 'The largest animal alive today. Its calls can carry for hundreds of kilometres underwater.' },
  { id: 'sequoia', name: 'General Sherman, a giant sequoia', m: (84), size: 'about 84 m tall', cls: 'Measured',
    line: 'The largest living tree by volume, growing for more than two thousand years.' },
  { id: 'eiffel', name: 'The Eiffel Tower', m: (330), size: '330 m', cls: 'Measured',
    line: 'Iron lattice, 1889. It grows about 15 cm taller on a hot summer day.' },
  { id: 'everest', name: 'Mount Everest', m: (8849), size: '8,849 m above sea level', cls: 'Measured',
    line: 'The highest point on Earth, surveyed again in 2020.' },
  { id: 'manhattan', name: 'Manhattan', m: (21600), size: 'about 22 km long', cls: 'Measured',
    line: 'An island city of streets laid out on a grid in 1811.' },
  { id: 'hurricane', name: 'A hurricane', m: (5e5), size: 'typically about 500 km across', cls: 'Measured',
    line: 'A spiral of cloud wound up by Earth\'s rotation, with a calm eye at its centre.' },
  { id: 'moon', name: 'The Moon', m: (3.474e6), size: '3,474 km across', cls: 'Measured',
    line: 'Twelve people have walked on it.' },
  { id: 'jupiter', name: 'Jupiter', m: (1.43e8), size: 'about 143,000 km across', cls: 'Measured',
    line: 'Eleven Earths would fit side by side across it.' },
  { id: 'earthmoon', name: 'The Moon\'s orbit', m: (7.69e8), size: '384,400 km from Earth', cls: 'Measured',
    line: 'The farthest any person has travelled. Light from the Moon reaches Earth in 1.3 seconds.' },
  { id: 'sun', name: 'The Sun', m: (1.39e9), size: '1.39 million km across', cls: 'Measured',
    line: 'A hundred and nine Earths would span it.' },
  { id: 'earthorbit', name: 'Earth\'s orbit', m: (3e11), size: 'about 300 million km across', cls: 'Measured',
    line: 'Sunlight takes 8 minutes 20 seconds to reach you. You travel around it once a year.' },
  { id: 'heliosphere', name: 'The heliosphere', m: (3.6e13), size: 'about 120 AU to its edge', cls: 'Measured',
    line: 'The bubble blown by the Sun\'s wind. Voyager 1 crossed its edge in 2012.' },
  { id: 'lightyear', name: 'One light-year', m: (9.46e15), size: '9.46 trillion km', cls: 'Established',
    line: 'The distance light travels in a year. The nearest star is 4.2 of them away.' },
  { id: 'globular', name: 'Omega Centauri', m: (1.4e18), size: 'about 150 light-years across', cls: 'Measured',
    line: 'About ten million stars in one ball, older than the Sun.' },
  { id: 'lmc', name: 'The Large Magellanic Cloud', m: (3e20), size: 'about 32,000 light-years across', cls: 'Measured',
    line: 'A small galaxy orbiting ours, visible to the naked eye from the southern hemisphere.' },
  { id: 'andromeda', name: 'Andromeda, and the distance to it', m: (2.4e22), size: '2.5 million light-years away', cls: 'Measured',
    line: 'The most distant thing you can see without a telescope. The light reaching you tonight left before our species existed.' },
  { id: 'coma', name: 'The Coma Cluster', m: (1.9e23), size: 'about 20 million light-years across', cls: 'Measured',
    line: 'More than a thousand galaxies held together by gravity, most of it dark matter.' },
  { id: 'hercules', name: 'The Hercules-Corona Borealis Great Wall', m: (9.5e25), size: 'perhaps 10 billion light-years long', cls: 'Claimed, debated',
    line: 'Possibly the largest structure known. Whether it is one structure is still argued.' },
].map((l) => ({ ...l, e: lg(l.m), realm: false }));

export const STRUCTURES = [...REALMS, ...LANDMARKS].sort((a, b) => a.e - b.e);
export const E_MIN = REALMS[0].e; // the Planck length
export const E_MAX = REALMS[REALMS.length - 1].e; // the observable universe
export const YOU = REALMS.find((r) => r.you);
export const toPct = (e) => ((e - AXIS_MIN) / AXIS_SPAN) * 100;
// Below this, no structure has been observed (the Large Hadron Collider's resolution).
export const OBSERVED_FLOOR = -19.3;

// Index of the structure at or below e, and the next one up (the pair the canvas blends between).
export function pairAt(e) {
  let i = 0;
  while (i < STRUCTURES.length - 1 && STRUCTURES[i + 1].e <= e) i++;
  return [i, Math.min(i + 1, STRUCTURES.length - 1)];
}

// Where a visitor is: at a structure when within about half a power of ten of it, otherwise on the way to the next.
export function structureAt(e) {
  let best = STRUCTURES[0], d = Infinity;
  for (const s of STRUCTURES) { const dd = Math.abs(s.e - e); if (dd < d) { d = dd; best = s; } }
  if (d <= 0.6) return { s: best, toward: false, d };
  const next = STRUCTURES.find((s) => s.e > e) || STRUCTURES[STRUCTURES.length - 1];
  return { s: next, toward: true, d };
}
// The realm whose plate stands in for a landmark in the poster tier (only when it is close in size).
export const nearestRealm = (e) => REALMS.reduce((a, b) => (Math.abs(b.e - e) < Math.abs(a.e - e) ? b : a));

// Calm-mode stops: every structure.
export const STOPS = STRUCTURES.map((s) => s.e);
export const nearestStop = (e) => STOPS.reduce((a, b) => (Math.abs(b - e) < Math.abs(a - e) ? b : a));

// Superscript formatting for 10^x m.
const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '.': '·' };
export const sup = (s) => String(s).replace(/[-0-9.]/g, (c) => SUP[c]);
export const pow = (e) => `10${sup(Math.round(e))}`;
// Markup for display type: real <sup> with a true minus sign, because the web font's subset lacks most
// superscript digits (they would fall back to another face at the wrong size).
export const powHTML = (e) => { const n = Math.round(e); return `10<sup>${n < 0 ? '−' : ''}${Math.abs(n)}</sup>`; };
export function spokenLength(e) {
  const n = Math.round(e);
  return n === 0 ? 'about one metre' : `10 to the ${n < 0 ? 'minus ' : ''}${Math.abs(n)} metres`;
}

// How a length (in metres) compares with you (1.7 m), in words to two significant figures, and as the whole number.
const GROUP = { 3: 'thousand', 6: 'million', 9: 'billion', 12: 'trillion' };
const sig2 = (x) => +x.toPrecision(2);
export function versusYou(m) {
  const ratio = m / 1.7, smaller = ratio < 1, r = smaller ? 1 / ratio : ratio;
  if (r < 1.5) return { key: 'same', words: 'About your size.', digits: '1 : 1' };
  const k = Math.floor(Math.log10(r)), side = smaller ? 'smaller' : 'larger';
  let words;
  if (k < 4) words = `About ${sig2(r).toLocaleString('en')} times ${side} than you.`;
  else if (k < 15) { const g = Math.floor(k / 3) * 3; words = `About ${sig2(r / 10 ** g)} ${GROUP[g]} times ${side} than you.`; }
  else { const mant = sig2(r / 10 ** k); words = `About ${mant === 1 ? '' : mant + ' × '}10${sup(k)} times ${side} than you.`; }
  // the whole number, two significant digits then zeros, grouped in threes
  const lead = Math.round(r / 10 ** Math.max(0, k - 1));
  const full = (String(lead) + '0'.repeat(Math.max(0, k - 1))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009');
  const num = k < 2 ? String(sig2(r)) : full;
  return { key: words, words, digits: smaller ? `1 : ${num}` : `${num} : 1` };
}

// How long light takes to cross a length in metres.
export function lightTime(m) {
  const e = Math.log10(m);
  // beyond about two billion light-years the expansion of space dominates: a simple crossing time would mislead
  if (e > 25.3) { const gly = m / 9.4607e24; return gly > 13.8 ? 'longer than the universe is old: light has not had time to cross it' : `about ${+gly.toPrecision(2)} billion years, while space expands beneath it`; }
  const s = m / 299792458;
  const Y = 31557600;
  const f = (x) => (x >= 100 ? Math.round(x).toLocaleString('en') : x >= 10 ? Math.round(x) : +x.toPrecision(2));
  if (s < 1e-3) return null;
  if (s < 1) return `${f(s * 1000)} thousandths of a second`;
  if (s < 120) return `${f(s)} seconds`;
  if (s < 7200) return `${f(s / 60)} minutes`;
  if (s < 172800) return `${f(s / 3600)} hours`;
  if (s < Y * 2) return `${f(s / 86400)} days`;
  if (s < Y * 1e4) return `${f(s / Y)} years`;
  if (s < Y * 1e6) return `${f(s / Y / 1e3)} thousand years`;
  if (s < Y * 1e9) return `${f(s / Y / 1e6)} million years`;
  return `${f(s / Y / 1e9)} billion years`;
}
