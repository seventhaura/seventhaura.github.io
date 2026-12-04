/* Homepage load-in and scroll-scrubbed logo dissolve.
   Particles are sampled from the white logo's alpha. At rest the sharp SVG shows.
   prefers-reduced-motion: a short fade, no particles. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('logo-fx');
  const still = document.querySelector('.logo__still');
  const logo = document.getElementById('logo');
  const hero = document.getElementById('hero');
  const veil = document.getElementById('veil');
  const sky = document.querySelector('.sky__img');
  const copy = document.querySelector('.hero-copy');
  const top = document.querySelector('.top');
  if (!logo || !hero) return;

  const seen = () => {
    try { return sessionStorage.getItem('sa-home-intro') === '1'; } catch (e) { return false; }
  };
  const markSeen = () => {
    try { sessionStorage.setItem('sa-home-intro', '1'); } catch (e) {}
  };
  const scrollScatter = () => {
    const h = hero.offsetHeight || innerHeight;
    return Math.min(1, Math.max(0, scrollY / (h * 0.72)));
  };

  if (reduce) {
    const runFade = !seen();
    if (veil && runFade) {
      const t0 = performance.now();
      const fade = (now) => {
        const k = Math.min(1, (now - t0) / 700);
        veil.style.opacity = String(1 - k);
        if (k < 1) requestAnimationFrame(fade);
        else { veil.style.opacity = '0'; markSeen(); }
      };
      requestAnimationFrame(fade);
    } else if (veil) veil.style.opacity = '0';
    const onScroll = () => {
      if (still) still.style.opacity = String(1 - scrollScatter());
      document.body.classList.toggle('is-scrolled', scrollY > 48);
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return;
  }

  if (!canvas) return;
  const mobile = matchMedia('(max-width: 800px)').matches;
  const COUNT = mobile ? 520 : 1100;
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const ctx = canvas.getContext('2d', { alpha: true });
  let particles = [];
  let scatter = root.classList.contains('intro-play') ? 1 : 0;
  let target = scatter;
  let introOn = root.classList.contains('intro-play');
  let introStart = 0;
  const INTRO = 1600;
  let running = false;
  let raf = 0;
  let frames = 0;
  let frameMs = 0;
  let lastFrame = 0;

  function layout() {
    const rect = logo.getBoundingClientRect();
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, w, h);
    const data = o.getImageData(0, 0, w, h).data;
    const pts = [];
    const step = mobile ? 4 : 3;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (data[(y * w + x) * 4 + 3] > 150) pts.push(x + (step >> 1), y + (step >> 1));
      }
    }
    const n = Math.min(COUNT, pts.length >> 1);
    const next = new Array(n);
    for (let i = 0; i < n; i++) {
      const j = ((i * 9973) % (pts.length >> 1));
      const ang = (i * 2.399963) % (Math.PI * 2);
      const dist = (36 + ((i * 47) % 100)) * dpr;
      next[i] = {
        x: pts[j * 2],
        y: pts[j * 2 + 1],
        dx: Math.cos(ang) * dist,
        dy: Math.sin(ang) * dist * (0.55 + (i % 7) * 0.08),
        rot: ((i % 11) - 5) * 0.12,
        delay: (i % 10) * 0.02,
        s: (1.15 + (i % 3) * 0.45) * dpr
      };
    }
    particles = next;
  }

  function skyAt(k) {
    if (!sky) return;
    const scale = (1.06 - 0.06 * k).toFixed(4);
    const bright = (0.62 + 0.38 * k).toFixed(3);
    sky.style.transform = 'scale(calc(var(--bz) * ' + scale + '))';
    sky.style.filter = 'brightness(' + bright + ')';
    if (veil) veil.style.opacity = String(1 - k);
  }
  function uiAt(k) {
    if (copy) copy.style.opacity = String(Math.min(1, Math.max(0, (k - 0.58) / 0.28)));
    if (top) top.style.opacity = String(Math.min(1, Math.max(0, (k - 0.7) / 0.26)));
  }
  function clearInline() {
    if (sky) { sky.style.transform = ''; sky.style.filter = ''; }
    if (veil) veil.style.opacity = '0';
    if (copy) copy.style.opacity = '';
    if (top) top.style.opacity = '';
  }
  function finishIntro() {
    if (!introOn) return;
    introOn = false;
    root.classList.remove('intro-play');
    root.classList.add('intro-done');
    clearInline();
    target = scrollScatter();
    markSeen();
  }

  function draw() {
    const t = scatter;
    if (t < 0.01 && !introOn) {
      canvas.style.opacity = '0';
      if (still) still.style.opacity = '1';
      return;
    }
    canvas.style.opacity = '1';
    if (still) still.style.opacity = t < 0.1 ? String(1 - t / 0.1) : '0';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#F2F2EB';
    const list = particles;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      let local = (t - p.delay) / (1 - p.delay);
      if (local <= 0) {
        ctx.globalAlpha = 1;
        ctx.fillRect(p.x, p.y, p.s, p.s);
        continue;
      }
      if (local > 1) local = 1;
      const e = local * local * (3 - 2 * local);
      const ct = Math.cos(p.rot * e);
      const st = Math.sin(p.rot * e);
      const x = p.x + p.dx * e;
      const y = p.y + p.dy * e;
      ctx.globalAlpha = 1 - e;
      ctx.setTransform(ct, st, -st, ct, x, y);
      ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!running) return;
    if (lastFrame) {
      frameMs += now - lastFrame;
      frames++;
    }
    lastFrame = now;
    if (introOn) {
      if (!introStart) introStart = now;
      const k = Math.min(1, (now - introStart) / INTRO);
      skyAt(Math.min(1, k / 0.48));
      const logoK = Math.min(1, Math.max(0, (k - 0.2) / 0.5));
      target = 1 - logoK;
      uiAt(k);
      if (k >= 1) finishIntro();
    } else {
      target = scrollScatter();
    }
    scatter += (target - scatter) * 0.16;
    if (Math.abs(target - scatter) < 0.0012) scatter = target;
    document.body.classList.toggle('is-scrolled', scrollY > 40);
    draw();
    const gone = hero.getBoundingClientRect().bottom < -20;
    const settled = !introOn && Math.abs(scatter - target) < 0.001;
    if (document.hidden || (gone && settled)) {
      running = false;
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (running) return;
    running = true;
    lastFrame = 0;
    raf = requestAnimationFrame(tick);
  }

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => { layout(); wake(); };
  img.src = 'assets/logo-mark-white.svg';
  if (img.complete && img.naturalWidth) { layout(); wake(); }

  let resizeT = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (img.naturalWidth) { layout(); wake(); } }, 160);
  });
  addEventListener('scroll', () => {
    if (introOn && scrollY > 8) finishIntro();
    wake();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  addEventListener('pointerdown', () => { if (introOn) finishIntro(); });
  addEventListener('keydown', (e) => {
    if (!introOn) return;
    if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') finishIntro();
  });

  window.__homeFps = () => frames ? Math.round((frames / frameMs) * 1000) : 0;
})();
