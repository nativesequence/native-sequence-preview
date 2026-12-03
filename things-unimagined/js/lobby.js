// The Catalogue Lobby (Exhibits 000, 001, 002), Exhibition Detail Overlay (Prototype B's live
// looping <video> preview modal), and the Closing Epistemic Tally (28 measured / 4 computed / 19 imagined).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

const EXHIBIT_DATA = {
  'from-within': {
    edition: 'EXHIBITION 001 · FIRST EDITION',
    title: 'FROM WITHIN',
    meta: '2026 / THINGS UNIMAGINED / REAL-TIME EXHIBITION',
    description:
      'Begin at human scale and travel inward and outward across nineteen nested realms—from the Planck length (10⁻³⁵ m) to the observable universe (10²⁷ m)—guided by generative spatial sound and sourced scientific evidence.',
    specs: ['19 Nested Realms', '62 Orders of Magnitude', 'Generative Acoustics', 'Scientific Atlas Backed'],
    tags: 'SCALE · REAL-TIME GPU · GENERATIVE SOUND · REALITY & UNIVERSE',
    video: './assets/video/from-within-preview.mp4',
    poster: './assets/previews/from-within-thumb.jpg',
    href: 'https://staging.things-unimagined.pages.dev/exhibitions/from-within/',
  },
  'dark-forest': {
    edition: 'EXHIBITION 002 · PERSISTENT WORLD',
    title: 'DARK FOREST (VEIL)',
    meta: '2026 / THINGS UNIMAGINED / SHARED UNIVERSE',
    description:
      'An experimental persistent cosmos populated by drifting probes, faint acoustic transmissions, and shared presence. Step into the dark forest and observe what answers back across real-time spatial optics.',
    specs: ['Persistent Shared Space', 'Cosmic Probes', 'Spatial Transmissions', 'WebGPU Compute'],
    tags: 'PERSISTENT WORLD · EXPLORATION · SOUND · BEYOND THE POSSIBLE',
    video: './assets/video/dark-forest-preview.mp4',
    poster: './assets/previews/dark-forest-thumb.jpg',
    href: 'https://nativesequence.github.io/veil-preview/lab.html',
  },
};

export function createLobby({ calm, onWake }) {
  const html = document.documentElement;
  const win = document.querySelector('.door.open .door-window');
  const door = document.querySelector('.door.open');
  let visible = false, hover = 0, hoverT = 0, entering = null;

  if (win && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible) onWake();
    }, { rootMargin: '80px' }).observe(win);
  }
  if (door) {
    door.addEventListener('pointerenter', () => { hoverT = 1; onWake(); });
    door.addEventListener('pointerleave', () => { hoverT = 0; onWake(); });
  }

  // Tilting glass aperture doors + 2.5D depth parallax shift on fine pointers
  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.door').forEach((d) => {
      d.addEventListener('pointermove', (ev) => {
        if (calm.on) return;
        const r = d.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width - 0.5;
        const y = (ev.clientY - r.top) / r.height - 0.5;
        d.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
        d.style.setProperty('--ry', `${(x * 8).toFixed(2)}deg`);
        d.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
        d.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
        d.style.setProperty('--px', x.toFixed(3));
        d.style.setProperty('--py', y.toFixed(3));
        d.style.setProperty('--light', '1');
        d.classList.add('lit');
        onWake();
      });
      d.addEventListener('pointerleave', () => {
        d.style.setProperty('--rx', '0deg');
        d.style.setProperty('--ry', '0deg');
        d.style.setProperty('--px', '0');
        d.style.setProperty('--py', '0');
        d.style.setProperty('--light', '0');
        d.classList.remove('lit');
        onWake();
      });
    });
  }

  // Exhibition Detail Overlay (Prototype B)
  const overlay = document.getElementById('exhibit-detail');
  const dEdition = document.getElementById('detail-edition');
  const dTitle = document.getElementById('detail-title');
  const dMeta = document.getElementById('detail-meta');
  const dDesc = document.getElementById('detail-description');
  const dSpecs = document.getElementById('detail-specs');
  const dLink = document.getElementById('detail-launch');
  const dVideo = document.getElementById('detail-video');
  const dTags = document.getElementById('detail-tags');
  const dClose = document.getElementById('detail-close');
  let lastFocus = null;

  function openDetail(id) {
    const item = EXHIBIT_DATA[id];
    if (!item || !overlay) return;
    lastFocus = document.activeElement;
    if (dEdition) dEdition.textContent = item.edition;
    if (dTitle) dTitle.textContent = item.title;
    if (dMeta) dMeta.textContent = item.meta;
    if (dDesc) dDesc.textContent = item.description;
    if (dSpecs) {
      dSpecs.innerHTML = item.specs.map((s) => `<li>${s}</li>`).join('');
    }
    if (dLink) dLink.href = item.href;
    if (dTags) dTags.textContent = item.tags;
    if (dVideo) {
      dVideo.poster = item.poster;
      if (dVideo.dataset.src !== item.video) {
        dVideo.dataset.src = item.video;
        dVideo.src = item.video;
      }
      if (!calm.on) dVideo.play().catch(() => {});
    }
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    html.classList.add('detail-open');
    requestAnimationFrame(() => dClose?.focus());
  }

  function closeDetail() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    html.classList.remove('detail-open');
    if (dVideo) dVideo.pause();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  dClose?.addEventListener('click', closeDetail);
  overlay?.addEventListener('click', (ev) => { if (ev.target === overlay) closeDetail(); });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && overlay && !overlay.hidden) closeDetail(); });

  document.querySelectorAll('[data-preview-exhibit]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      openDetail(btn.dataset.previewExhibit);
    });
  });

  // Entering Exhibit 001 directly via the aperture: iris expands smoothly, then navigates
  document.querySelectorAll('.door-enter, .door-portal').forEach((a) =>
    a.addEventListener('click', (ev) => {
      if (a.dataset.go || a.dataset.previewExhibit || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button > 0) return;
      if (calm.on || html.dataset.tier !== 'webgl' || !win) return;
      ev.preventDefault();
      const r = win.getBoundingClientRect();
      entering = { t0: performance.now(), cx: r.left + r.width / 2, cy: r.top + r.height / 2, r0: r.width / 2, href: a.href, a };
      html.classList.add('entering');
      onWake();
    })
  );

  function frame(now, dt) {
    hover += (hoverT - hover) * (1 - Math.pow(0.002, dt / 1000));
    if (entering) {
      const t = clamp((now - entering.t0) / 920);
      const k = t * t * (3 - 2 * t);
      const R = Math.hypot(innerWidth, innerHeight);
      if (t >= 1 && !entering.done) {
        entering.done = true;
        const a = entering.a;
        a.dataset.go = '1';
        a.click();
        delete a.dataset.go;
        setTimeout(() => { html.classList.remove('entering'); entering = null; onWake(); }, 1500);
      }
      return { cx: entering.cx, cy: entering.cy, r: entering.r0 + (R - entering.r0) * k, fade: clamp(t * 4), active: true };
    }
    if (!visible || !win) return null;
    const r = win.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return null;
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: (r.width / 2) * (1 + 0.06 * hover), fade: 1, active: hover > 0.01 };
  }

  // Closing Epistemic Tally
  const tally = document.querySelector('.tally');
  if (tally) {
    const out = tally.querySelector('.tally-out'), base = out.textContent;
    const words = [...tally.querySelectorAll('.tally-word')];
    const SAY = {
      measured: 'Measured stops run the whole scale above about 10⁻¹⁹ m: below that, no experiment has yet reached.',
      computed: 'Computed stops cluster where the laws of physics can be solved exactly, around the atom, and where measured energies give a wavelength.',
      imagined: 'Imagined stops are the realms drawn as interpretations, plus one theory at the smallest scales. Every one is labelled.',
    };
    words.forEach((w) =>
      w.addEventListener('click', () => {
        const on = w.getAttribute('aria-pressed') !== 'true';
        words.forEach((x) => x.setAttribute('aria-pressed', String(x === w && on)));
        tally.dataset.k = on ? w.dataset.k : '';
        out.textContent = on ? SAY[w.dataset.k] : base;
      })
    );
    const nums = [...tally.querySelectorAll('.tally-n')];
    if (!calm.on && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now) => {
          const t = clamp((now - t0) / 1400), k = 1 - Math.pow(1 - t, 3);
          nums.forEach((n) => (n.textContent = String(Math.round(Number(n.dataset.n) * k))));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.4 });
      io.observe(tally.querySelector('.tally-cols'));
    }
  }

  return {
    frame,
    openDetail,
    closeDetail,
    get busy() { return visible || !!entering || hover > 0.01; },
  };
}
