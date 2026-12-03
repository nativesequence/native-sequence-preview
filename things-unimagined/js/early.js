// Runs before first paint (classic script in the head; the CSP forbids inline scripts). Marks JavaScript as present
// so the acts render pinned from the first frame, and applies calm mode so there is no flash of motion.
// If the exhibit's module has not started within 6 s, the page falls back to the readable article.
(function () {
  var d = document.documentElement, calm = null;
  d.classList.add('js');
  try { calm = localStorage.getItem('tu-calm'); } catch (e) {}
  if (calm === null) calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0';
  d.setAttribute('data-calm', calm === '1' ? 'on' : 'off');
  setTimeout(function () { if (!d.classList.contains('scroll-ready')) d.classList.remove('js'); }, 6000);
})();
