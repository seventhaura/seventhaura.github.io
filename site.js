/* SEVENTHAURA · interior
   Clock, glass sheen, hover decode, mobile menu, work filter, sent state.
   The homepage keeps landing.js. This file never runs there. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const head = $('.site-head');
  const setHead = () => {
    if (!head) return;
    document.documentElement.style.setProperty('--head-h', head.offsetHeight + 'px');
  };
  setHead();
  addEventListener('resize', setHead, { passive: true });

  /* clock — Houston, Central. An inline script paints the first value. */
  const clockEl = $('#clock');
  if (clockEl) {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago', hour12: false,
      hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
    });
    const tick = () => {
      const parts = fmt.formatToParts(new Date());
      const g = (t) => (parts.find(p => p.type === t) || {}).value || '';
      const hour = g('hour') === '24' ? '00' : g('hour');
      const txt = `${hour}:${g('minute')} ${g('timeZoneName')}`;
      if (clockEl.textContent !== txt) clockEl.textContent = txt;
    };
    tick();
    setInterval(tick, 1000);
  }

  /* header switches from sky-glass to paper once the scene scrolls away */
  const onScroll = () => {
    const y = window.scrollY || document.documentElement.scrollTop;
    document.body.classList.toggle('is-scrolled', y > 12);
    document.body.classList.toggle('is-stuck', y > 8);
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  /* hover decode — same gesture as the homepage */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+*-';
  const running = new WeakMap();
  function scramble(el, dur = 420) {
    if (reduce || !el || !el.dataset.text) return;
    const text = el.dataset.text;
    const prev = running.get(el);
    if (prev) cancelAnimationFrame(prev);
    el.style.width = el.getBoundingClientRect().width + 'px';
    const start = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - start) / dur);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        out += (c === ' ' || k >= 1 || k > (i / text.length) * 0.75 + 0.22)
          ? c
          : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (k < 1) running.set(el, requestAnimationFrame(step));
      else { running.delete(el); el.style.width = ''; }
    };
    running.set(el, requestAnimationFrame(step));
  }
  $$('a, button').forEach(node => {
    const t = node.querySelector('[data-text]');
    if (t && !node.getAttribute('aria-label')) node.setAttribute('aria-label', t.dataset.text);
  });
  $$('.chip, .cta, .filter').forEach(node => {
    const t = node.querySelector('[data-text]') || node;
    if (!t.dataset.text) return;
    node.addEventListener('mouseenter', () => scramble(t));
    node.addEventListener('focus', () => scramble(t));
  });

  if (!reduce) {
    let pending = false, last = null;
    addEventListener('pointermove', (e) => {
      last = e;
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        document.documentElement.style.setProperty('--sheen', ((last.clientX / innerWidth) * 2 - 1).toFixed(3));
      });
    }, { passive: true });
  }

  /* mobile menu */
  const btn = $('#menu-btn');
  const sheet = $('#menu-sheet');
  if (btn && sheet) {
    const label = $('.menu-btn__label');
    const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
    function openMenu() {
      sheet.hidden = false;
      requestAnimationFrame(() => sheet.classList.add('is-open'));
      btn.setAttribute('aria-expanded', 'true');
      if (label) label.textContent = 'Close';
      document.body.classList.add('menu-open');
      $$('.sheet [data-text]').forEach((el, i) => setTimeout(() => scramble(el, 380), 40 + i * 40));
      setTimeout(() => { const f = $('.sheet a'); if (f) f.focus({ preventScroll: true }); }, 60);
    }
    function closeMenu(returnFocus = true) {
      sheet.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (label) label.textContent = 'Menu';
      document.body.classList.remove('menu-open');
      setTimeout(() => { if (!isOpen()) sheet.hidden = true; }, reduce ? 0 : 450);
      if (returnFocus) btn.focus({ preventScroll: true });
    }
    btn.addEventListener('click', () => (isOpen() ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
      if (e.key === 'Tab') {
        const f = [btn, ...$$('.sheet a')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i === -1)) { e.preventDefault(); f[0].focus(); }
      }
    });
    $$('.sheet a').forEach(a => a.addEventListener('click', () => closeMenu(false)));
    document.addEventListener('pointerdown', (e) => {
      if (isOpen() && !sheet.contains(e.target) && !btn.contains(e.target)) closeMenu(false);
    });
    matchMedia('(max-width: 1080px)').addEventListener('change', (m) => {
      if (!m.matches && isOpen()) closeMenu(false);
    });
  }

  /* work filter */
  const filters = $('#filters');
  if (filters) {
    const rows = $$('[data-discipline]');
    const count = $('#count');
    const apply = (key) => {
      let n = 0;
      rows.forEach(row => {
        const show = key === 'all' || row.dataset.discipline === key;
        row.hidden = !show;
        if (show) n += 1;
      });
      if (count) {
        count.textContent = n === 1 ? '1 entry' : n + ' entries';
      }
      $$('.filter', filters).forEach(b => {
        const on = b.dataset.filter === key;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    filters.addEventListener('click', (e) => {
      const b = e.target.closest('.filter');
      if (!b) return;
      apply(b.dataset.filter);
    });
    apply('all');
  }

  /* form acknowledgement. Formspree returns with ?sent=1 */
  if (new URLSearchParams(location.search).get('sent') === '1') {
    const note = $('#thanks');
    if (note) {
      note.classList.add('is-on');
      note.focus();
    }
  }

  /* quiet rise-in, only for nodes opted in */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    $$('.rise').forEach(el => io.observe(el));
  } else {
    $$('.rise').forEach(el => el.classList.add('in'));
  }
})();
