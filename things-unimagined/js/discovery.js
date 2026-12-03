// Guided Discovery Assistant (synthesized from Prototype B into Prototype C's full canon)
// "WHAT ARE YOU LOOKING FOR?" intent filters + "ASK ME ANYTHING..." instant search & router
// across all 52 scale stops, 5 interactive science discoveries, 7 permanent collections, and 3 exhibitions.

import { STRUCTURES, E_MIN, E_MAX } from './realms.js';
import { announce } from './ui.js';

const COLLECTIONS = [
  { id: '01', name: 'Reality & Universe', model: 'Gravitational lensing', tags: ['universe', 'gravity', 'space', 'time', 'lensing', 'scale', 'exploration'] },
  { id: '02', name: 'Mathematics & Infinity', model: 'Phyllotaxis', tags: ['math', 'infinity', 'golden angle', 'pattern', 'phyllotaxis', 'experiments'] },
  { id: '03', name: 'Life & Emergence', model: 'Flocking boids', tags: ['life', 'biology', 'cells', 'flocking', 'emergence', 'exploration'] },
  { id: '04', name: 'Mind & Intelligence', model: 'Excitable medium', tags: ['mind', 'brain', 'neurons', 'consciousness', 'intelligence', 'waves'] },
  { id: '05', name: 'Civilization & Tomorrow', model: 'Diffusion-limited aggregation', tags: ['cities', 'civilization', 'future', 'growth', 'fractal'] },
  { id: '06', name: 'Invisible Systems', model: 'Electric field lines', tags: ['invisible', 'fields', 'electric', 'networks', 'charge', 'sound'] },
  { id: '07', name: 'Beyond the Possible', model: 'Circle inversion', tags: ['possible', 'speculation', 'geometry', 'inversion', 'edge'] },
];

const DISCOVERIES = [
  { index: 0, title: 'The stellar origins of oxygen', tags: ['oxygen', 'stars', 'nebula', 'supernova', 'experiments'] },
  { index: 1, title: 'The mathematical shape of an electron', tags: ['electron', 'quantum', 'hydrogen', 'wavefunction', 'experiments'] },
  { index: 2, title: 'Why neurons resemble the cosmic web', tags: ['neurons', 'cosmic web', 'brain', 'galaxies', 'experiments'] },
  { index: 3, title: 'The size of everything we can see', tags: ['universe', 'horizon', 'observer', '93 billion', 'scale'] },
  { index: 4, title: 'Four iron atoms in every hemoglobin', tags: ['hemoglobin', 'iron', 'blood', 'molecule', 'protein', 'experiments'] },
];

const EXHIBITS = [
  {
    id: 'from-within',
    edition: 'Exhibit 001',
    title: 'FROM WITHIN',
    summary: 'Nineteen nested realms from the Planck length to the observable universe, beginning with one human heartbeat and guided by generative sound.',
    tags: ['exhibitions', 'sound', 'exploration', 'scale', 'from within', 'realms', 'heartbeat'],
  },
  {
    id: 'dark-forest',
    edition: 'Exhibit 002',
    title: 'DARK FOREST (VEIL)',
    summary: 'A persistent shared universe of cosmic probes, faint transmissions, and real-time spatial acoustics.',
    tags: ['exhibitions', 'persistent world', 'sound', 'exploration', 'dark forest', 'veil', 'probes'],
  },
  {
    id: 'limits-of-reality',
    edition: 'Exhibit 000',
    title: 'The Limits of Reality',
    summary: 'Reserved. A future mathematical exhibition on higher-dimensional geometry and the limits of observation.',
    tags: ['exhibitions', 'math', 'reserved', 'limits'],
  },
];

export function createDiscovery({ calm, timeline, act, lobby }) {
  const trigger = document.getElementById('discovery-toggle');
  const drawer = document.getElementById('discovery-drawer');
  const closeBtn = document.getElementById('discovery-close');
  const filters = drawer ? [...drawer.querySelectorAll('button[data-filter]')] : [];
  const form = document.getElementById('discovery-form');
  const input = document.getElementById('discovery-input');
  const response = document.getElementById('discovery-response');
  const resultsEl = document.getElementById('discovery-results');
  if (!trigger || !drawer) return { open() {}, close() {} };

  let isOpen = false;
  let lastFocus = null;

  function setOpen(next) {
    if (next === isOpen) return;
    isOpen = next;
    drawer.hidden = !isOpen;
    drawer.setAttribute('aria-hidden', String(!isOpen));
    trigger.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      lastFocus = document.activeElement;
      renderFilter('all');
      requestAnimationFrame(() => input?.focus());
    } else if (lastFocus && lastFocus.focus) {
      lastFocus.focus();
    }
  }

  function jumpToScale(e) {
    setOpen(false);
    const p = 0.27 + ((e - E_MIN) / (E_MAX - E_MIN)) * 0.65;
    const y = timeline.yFor(act.act, Math.max(0.27, Math.min(0.92, p)));
    scrollTo({ top: y, behavior: calm.on ? 'instant' : 'smooth' });
  }

  function jumpToSection(selector) {
    setOpen(false);
    const el = document.querySelector(selector);
    if (el) el.scrollIntoView({ behavior: calm.on ? 'instant' : 'smooth', block: 'start' });
  }

  function renderResults(items, message) {
    if (response) response.textContent = message;
    if (!resultsEl) return;
    resultsEl.innerHTML = '';
    items.slice(0, 6).forEach((item) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'disc-hit';
      btn.innerHTML = `<span class="disc-hit-k">${item.kicker}</span><span class="disc-hit-t">${item.title}</span><span class="disc-hit-s">${item.sub}</span>`;
      btn.addEventListener('click', item.action);
      li.appendChild(btn);
      resultsEl.appendChild(li);
    });
  }

  function renderFilter(filter) {
    filters.forEach((b) => b.classList.toggle('is-active', b.dataset.filter === filter));
    if (filter === 'exhibitions') {
      renderResults(
        EXHIBITS.map((ex) => ({
          kicker: ex.edition,
          title: ex.title,
          sub: ex.summary,
          action: () => {
            setOpen(false);
            if (ex.id === 'limits-of-reality') jumpToSection('#catalogue');
            else lobby.openDetail(ex.id);
          },
        })),
        'Explore FROM WITHIN (19 realms + generative sound), DARK FOREST (persistent shared universe), or reserved Exhibit 000.'
      );
    } else if (filter === 'sound') {
      renderResults(
        [
          {
            kicker: 'Audio Engine',
            title: 'Toggle Scale-Reactive Generative Sound',
            sub: 'Pitch follows physical scale across 62 orders of magnitude, with arrival chimes.',
            action: () => {
              document.getElementById('sound-btn')?.click();
              setOpen(false);
            },
          },
          {
            kicker: 'Exhibit 001',
            title: 'FROM WITHIN · Generative Acoustics',
            sub: 'Each of the 19 realms carries its own spatial acoustic signature.',
            action: () => { setOpen(false); lobby.openDetail('from-within'); },
          },
          {
            kicker: 'Exhibit 002',
            title: 'DARK FOREST (VEIL)',
            sub: 'Faint transmissions across a persistent shared universe.',
            action: () => { setOpen(false); lobby.openDetail('dark-forest'); },
          },
        ],
        'Sound across Things Unimagined: live generative audio on this page and inside both open exhibitions.'
      );
    } else if (filter === 'persistent world') {
      renderResults(
        [
          {
            kicker: 'Exhibit 002',
            title: 'DARK FOREST (VEIL)',
            sub: 'Persistent shared universe & cosmic probes. Preview live motion or launch.',
            action: () => { setOpen(false); lobby.openDetail('dark-forest'); },
          },
          {
            kicker: 'Interactive Finale',
            title: 'Emitted Matter Sandbox (PIC/FLIP)',
            sub: 'Hold and drag to emit fluid matter at the bottom of the museum.',
            action: () => jumpToSection('#matter-finale'),
          },
        ],
        'DARK FOREST (VEIL) is our persistent shared universe exhibition.'
      );
    } else if (filter === 'experiments') {
      renderResults(
        DISCOVERIES.map((d, idx) => ({
          kicker: `Experiment 0${idx + 1}`,
          title: d.title,
          sub: 'Interactive two-faced science card inside the orbital vortex deck.',
          action: () => jumpToSection('#discoveries'),
        })),
        'Five sourced scientific experiments you can manipulate directly on this page.'
      );
    } else if (filter === 'collections') {
      renderResults(
        COLLECTIONS.map((c) => ({
          kicker: `Collection ${c.id}`,
          title: c.name,
          sub: `Live interactive vitrine: ${c.model}.`,
          action: () => {
            setOpen(false);
            jumpToSection('#collections');
            setTimeout(() => {
              const pip = document.querySelector(`.tm-pip[data-i="${Number(c.id) - 1}"]`);
              pip?.click();
            }, 350);
          },
        })),
        'Seven permanent collections, each holding a real pointer-driven physics or math model.'
      );
    } else {
      renderResults(
        [
          { kicker: 'Act 1 · Scale', title: 'Jump to You (10⁰ m · The Warm Vessel)', sub: '52 stops across 62 powers of ten.', action: () => jumpToScale(0.23) },
          { kicker: 'Exhibit 001', title: 'FROM WITHIN', sub: '19 nested realms + generative sound.', action: () => { setOpen(false); lobby.openDetail('from-within'); } },
          { kicker: 'Exhibit 002', title: 'DARK FOREST (VEIL)', sub: 'Persistent shared universe & cosmic probes.', action: () => { setOpen(false); lobby.openDetail('dark-forest'); } },
          { kicker: 'Interactive Deck', title: 'Five things that are true', sub: 'Oxygen, electron |ψ|², cosmic web, horizon, hemoglobin.', action: () => jumpToSection('#discoveries') },
          { kicker: '7 Vitrines', title: 'The territory of the museum', sub: 'Lensing, phyllotaxis, boids, reaction-diffusion, DLA, fields, inversion.', action: () => jumpToSection('#collections') },
        ],
        'Showing highlights across exhibitions, 52 scale stops, 5 experiments, and 7 collections.'
      );
    }
  }

  function runQuery(raw) {
    const q = raw.trim().toLowerCase();
    if (!q) { renderFilter('all'); return; }
    const hits = [];

    EXHIBITS.forEach((ex) => {
      if (ex.title.toLowerCase().includes(q) || ex.summary.toLowerCase().includes(q) || ex.tags.some((t) => t.includes(q))) {
        hits.push({
          kicker: ex.edition,
          title: ex.title,
          sub: ex.summary,
          action: () => { setOpen(false); if (ex.id === 'limits-of-reality') jumpToSection('#catalogue'); else lobby.openDetail(ex.id); },
        });
      }
    });

    COLLECTIONS.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.model.toLowerCase().includes(q) || c.tags.some((t) => t.includes(q))) {
        hits.push({
          kicker: `Collection ${c.id}`,
          title: c.name,
          sub: `Vitrine model: ${c.model}`,
          action: () => {
            setOpen(false);
            jumpToSection('#collections');
            setTimeout(() => document.querySelector(`.tm-pip[data-i="${Number(c.id) - 1}"]`)?.click(), 350);
          },
        });
      }
    });

    DISCOVERIES.forEach((d, idx) => {
      if (d.title.toLowerCase().includes(q) || d.tags.some((t) => t.includes(q))) {
        hits.push({
          kicker: `Experiment 0${idx + 1}`,
          title: d.title,
          sub: 'Jump to the orbital experiment deck.',
          action: () => jumpToSection('#discoveries'),
        });
      }
    });

    STRUCTURES.forEach((st) => {
      if (st.name.toLowerCase().includes(q) || (st.line && st.line.toLowerCase().includes(q))) {
        hits.push({
          kicker: `Scale · 10^${Math.round(st.e)} m`,
          title: st.name,
          sub: st.line || st.size || '',
          action: () => jumpToScale(st.e),
        });
      }
    });

    if (hits.length === 0) {
      renderResults([], `No direct match for "${raw.trim()}". Try "electron", "whale", "lensing", "dark forest", or "oxygen".`);
      announce(`No match for ${raw.trim()}`);
    } else {
      renderResults(hits, `Found ${hits.length} matching place${hits.length === 1 ? '' : 's'} in the museum for "${raw.trim()}".`);
      announce(`Found ${hits.length} results for ${raw.trim()}`);
    }
  }

  trigger.addEventListener('click', () => setOpen(!isOpen));
  closeBtn?.addEventListener('click', () => setOpen(false));
  filters.forEach((btn) => btn.addEventListener('click', () => renderFilter(btn.dataset.filter)));
  form?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    runQuery(input.value);
  });
  input?.addEventListener('input', () => {
    if (input.value.trim().length >= 2) runQuery(input.value);
    else if (!input.value.trim()) renderFilter('all');
  });
  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && isOpen) setOpen(false);
    if ((ev.key === 'k' || ev.key === 'K') && (ev.metaKey || ev.ctrlKey)) {
      ev.preventDefault();
      setOpen(!isOpen);
    }
  });

  return { open: () => setOpen(true), close: () => setOpen(false) };
}
