/* Interior sky grid: cursor-reactive on desktop, touch-pulse on phones.
   Same behind-panel architecture as the homepage. Shop pages do not load this file. */
(function () {
  var grid = document.querySelector('.cursor-grid.studio-grid'); if (!grid) return;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce) return;
  var timer = 0, pending = false, last = null, touchId = null, sx = 0, sy = 0, moved = false;
  function place(e) { grid.style.setProperty('--mx', e.clientX + 'px'); grid.style.setProperty('--my', e.clientY + 'px'); }
  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') {
      if (touchId === null) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 10) { moved = true; grid.classList.remove('is-pulse'); }
      return;
    }
    last = e; if (pending) return; pending = true;
    requestAnimationFrame(function () {
      pending = false; place(last); grid.classList.add('is-on');
      clearTimeout(timer); timer = setTimeout(function () { grid.classList.remove('is-on'); }, 1100);
    });
  }, { passive: true });
  document.addEventListener('pointerleave', function () { grid.classList.remove('is-on'); });
  addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    touchId = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    place(e); grid.classList.add('is-pulse');
  }, { passive: true });
  function end() {
    if (touchId === null) return; touchId = null;
    clearTimeout(timer); timer = setTimeout(function () { grid.classList.remove('is-pulse'); }, moved ? 0 : 420);
  }
  addEventListener('pointerup', end, { passive: true });
  addEventListener('pointercancel', end, { passive: true });
})();
