/* SEVENTHAURA · Landing v4 — still page.
   The v3 particle/constellation intro is archived in archive/intro.js.
   Only quiet micro-interactions here: clock, cursor grid, glass sheen, hover decode, mobile menu. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('#stage');
  const grid = $('.cursor-grid');

  /* ---------- clock (Houston, Central time); first value is painted inline in index.html ---------- */
  const clockEl = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', hour12: true });
  function tick() {
    if (!clockEl) return;
    const txt = fmt.format(new Date()) + ' CT';
    if (clockEl.textContent !== txt) clockEl.textContent = txt;
  }
  if (clockEl) { tick(); setInterval(tick, 1000); }

  /* Fit HOUSTON CREATIVE STUDIO to the stacked logo width. */
  const lockup = $('.hero-lockup');
  const mark = $('.hero-mark');
  const stackLine = $('.stack-line');
  function textInkWidth(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().width;
  }
  function fitStackLine() {
    if (!mark || !stackLine) return;
    const target = mark.getBoundingClientRect().width;
    if (!target) return;
    stackLine.style.letterSpacing = '0px';
    stackLine.style.marginRight = '0px';
    stackLine.style.fontSize = '';
    stackLine.style.width = 'max-content';
    let size = parseFloat(getComputedStyle(stackLine).fontSize) || 16;
    stackLine.style.fontSize = size + 'px';
    while (textInkWidth(stackLine) > target + 0.5 && size > 10) {
      size -= 0.25;
      stackLine.style.fontSize = size + 'px';
    }
    const extra = target - textInkWidth(stackLine);
    const gaps = Math.max(1, (stackLine.textContent || '').trim().length - 1);
    const tracking = extra > 0 ? extra / gaps : 0;
    stackLine.style.letterSpacing = tracking + 'px';
    stackLine.style.marginRight = tracking ? (-tracking) + 'px' : '0px';
    stackLine.style.width = target + 'px';
  }
  if (lockup && stackLine) {
    const runFit = () => fitStackLine();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(runFit);
    else runFit();
    addEventListener('resize', runFit, { passive: true });
  }

  /* ---------- hover decode (text scramble) ---------- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+*-';
  const running = new WeakMap();
  function scramble(el, dur = 420) {
    if (reduce) return;
    const text = el.dataset.text;
    const prev = running.get(el); if (prev) cancelAnimationFrame(prev);
    el.style.width = el.getBoundingClientRect().width + 'px';   // no layout jitter while scrambling
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        out += (c === ' ' || k >= 1 || k > (i / text.length) * 0.75 + 0.22) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (k < 1) running.set(el, requestAnimationFrame(step));
      else { running.delete(el); el.style.width = ''; }
    };
    running.set(el, requestAnimationFrame(step));
  }
  // stable accessible names while text scrambles
  $$('a').forEach(a => { const t = a.querySelector('[data-text]'); if (t) a.setAttribute('aria-label', t.dataset.text); });
  $$('.chip, .cta').forEach(a => {
    const t = a.querySelector('[data-text]');
    a.addEventListener('mouseenter', () => scramble(t));
    a.addEventListener('focus', () => scramble(t));
  });

  /* ---------- pointer: faint grid near cursor ---------- */
  if (!reduce && stage && grid) {
    let pending = false, last = null, timer = 0;
    window.addEventListener('pointermove', (e) => {
      last = e; if (pending) return; pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const r = stage.getBoundingClientRect();
        grid.style.setProperty('--mx', (last.clientX - r.left) + 'px');
        grid.style.setProperty('--my', (last.clientY - r.top) + 'px');
        if (last.pointerType !== 'touch') {
          grid.classList.add('is-on');
          clearTimeout(timer); timer = setTimeout(() => grid.classList.remove('is-on'), 1100);
        }
      });
    }, { passive: true });
    document.addEventListener('pointerleave', () => grid.classList.remove('is-on'));
  }

  /* ---------- mobile menu ---------- */
  const btn = $('#menu-btn'), sheet = $('#menu-sheet'), label = $('.menu-btn__label');
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  function openMenu() {
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('is-open'));
    btn.setAttribute('aria-expanded', 'true'); label.textContent = 'Close';
    $$('.sheet [data-text]').forEach((el, i) => setTimeout(() => scramble(el, 380), 40 + i * 40));
    setTimeout(() => { const f = $('.sheet a'); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeMenu(returnFocus = true) {
    sheet.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false'); label.textContent = 'Menu';
    setTimeout(() => { if (!isOpen()) sheet.hidden = true; }, reduce ? 0 : 450);
    if (returnFocus) btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', () => (isOpen() ? closeMenu() : openMenu()));
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
    if (e.key === 'Tab') {
      const f = [btn, ...$$('.sheet a')], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  $$('.sheet a').forEach(a => a.addEventListener('click', () => closeMenu(false)));
  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && !sheet.contains(e.target) && !btn.contains(e.target)) closeMenu(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', (m) => { if (!m.matches && isOpen()) closeMenu(false); });
})();
