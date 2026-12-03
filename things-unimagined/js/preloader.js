// Preloader & XOR Hinged Geometric Cutout Reveal (from Prototype A)
// Wall-clock-timed 3-column exponential odometer (000 -> 100) followed by an
// Aperture-styled XOR geometric reveal. Always finishes in ~850ms regardless of FPS
// and is skipped immediately in Calm mode or on deep-link restores.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function runPreloader({ calm, skip = false } = {}) {
  const pre = document.getElementById('tu-preloader');
  const overlay = document.getElementById('tu-transition');
  if (!pre || !overlay) return;

  if (calm?.on || skip || sessionStorage.getItem('tu-seen-intro') === '1') {
    pre.remove();
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    return;
  }
  try { sessionStorage.setItem('tu-seen-intro', '1'); } catch {}

  const ctx = overlay.getContext('2d');
  const digits = [...pre.querySelectorAll('.odo-digit')];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    overlay.width = Math.round(innerWidth * dpr);
    overlay.height = Math.round(innerHeight * dpr);
    overlay.style.width = `${innerWidth}px`;
    overlay.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const start = performance.now();
  const COUNT_MS = 460;
  const REVEAL_MS = 380;
  const prevChars = ['0', '0', '0'];
  let fadedOut = false;

  function updateDigits(val) {
    const str = String(Math.min(100, Math.round(val))).padStart(3, '0');
    digits.forEach((el, i) => {
      const ch = str[i];
      if (ch !== prevChars[i]) {
        prevChars[i] = ch;
        const nums = el.querySelectorAll('.odo-num');
        nums[0].textContent = ch;
        nums[1].textContent = ch;
        el.classList.remove('roll');
        void el.offsetWidth;
        el.classList.add('roll');
      }
    });
  }

  function drawCutout(t) {
    const w = innerWidth, h = innerHeight;
    ctx.clearRect(0, 0, w, h);
    if (t >= 1) return;
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    ctx.fillStyle = '#0d0d0b';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5, cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.72;
    const r = maxR * ease;
    const sides = 8;
    const rot = ease * 0.45;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (ease > 0.02 && ease < 0.96) {
      ctx.save();
      ctx.strokeStyle = `rgba(199, 218, 88, ${(1 - ease) * 0.55})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = rot + (i / sides) * Math.PI * 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawCutout(0);

  function frame(now) {
    const elapsed = now - start;
    if (elapsed < COUNT_MS) {
      const u = clamp(elapsed / COUNT_MS);
      const eased = 1 - Math.pow(1 - u, 2.4);
      updateDigits(eased * 100);
      drawCutout(0);
      requestAnimationFrame(frame);
    } else if (elapsed < COUNT_MS + REVEAL_MS) {
      if (!fadedOut) {
        fadedOut = true;
        updateDigits(100);
        pre.classList.add('out');
      }
      const rt = clamp((elapsed - COUNT_MS) / REVEAL_MS);
      drawCutout(rt);
      requestAnimationFrame(frame);
    } else {
      pre.remove();
      overlay.style.opacity = '0';
      overlay.style.pointerEvents = 'none';
    }
  }

  requestAnimationFrame(frame);
}
