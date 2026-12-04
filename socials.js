/* Socials: clock, menu, and the two JSON files. No embeds. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  const btn = $('#menu-btn');
  const sheet = $('#menu-sheet');
  if (btn && sheet) {
    const label = $('.menu-btn__label');
    const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
    const openMenu = () => {
      sheet.hidden = false;
      requestAnimationFrame(() => sheet.classList.add('is-open'));
      btn.setAttribute('aria-expanded', 'true');
      if (label) label.textContent = 'Close';
    };
    const closeMenu = (returnFocus = true) => {
      sheet.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (label) label.textContent = 'Menu';
      setTimeout(() => { if (!isOpen()) sheet.hidden = true; }, reduce ? 0 : 450);
      if (returnFocus) btn.focus({ preventScroll: true });
    };
    btn.addEventListener('click', () => (isOpen() ? closeMenu() : openMenu()));
    document.addEventListener('keydown', (e) => {
      if (isOpen() && e.key === 'Escape') { e.preventDefault(); closeMenu(); }
    });
    $$('.sheet a').forEach(a => a.addEventListener('click', () => closeMenu(false)));
    document.addEventListener('pointerdown', (e) => {
      if (isOpen() && !sheet.contains(e.target) && !btn.contains(e.target)) closeMenu(false);
    });
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function labelDate(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }

  function quiet(parent, text) {
    const p = document.createElement('p');
    p.className = 'mono quiet';
    p.textContent = text;
    parent.appendChild(p);
  }

  function renderPosts(data) {
    const root = $('#x-posts');
    if (!root) return;
    const posts = (data && Array.isArray(data.posts)) ? data.posts : [];
    if (!posts.length) {
      quiet(root, 'No posts in the file yet.');
      return;
    }
    posts.forEach(post => {
      const art = document.createElement('article');
      art.className = 'post';
      if (post.date) {
        const time = document.createElement('time');
        time.dateTime = post.date;
        time.className = 'mono';
        time.textContent = labelDate(post.date);
        art.appendChild(time);
      }
      const text = post.text || '';
      if (post.url) {
        const a = document.createElement('a');
        a.href = post.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = text;
        art.appendChild(a);
      } else {
        const p = document.createElement('p');
        p.textContent = text;
        art.appendChild(p);
      }
      root.appendChild(art);
    });
  }

  function renderVideos(data) {
    const root = $('#videos');
    if (!root) return;
    const videos = (data && Array.isArray(data.videos)) ? data.videos : [];
    if (!videos.length) {
      quiet(root, 'No titles in the file yet.');
      return;
    }
    videos.forEach(video => {
      const p = document.createElement('p');
      p.className = 'video';
      const a = document.createElement('a');
      a.href = video.url || 'https://www.youtube.com/@seventhaura';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const sq = document.createElement('span');
      sq.className = 'mark-sq';
      sq.setAttribute('aria-hidden', 'true');
      a.appendChild(sq);
      a.appendChild(document.createTextNode(video.title || 'Untitled'));
      p.appendChild(a);
      root.appendChild(p);
    });
  }

  Promise.all([
    fetch('/data/x-posts.json').then(r => r.json()).catch(() => null),
    fetch('/data/youtube.json').then(r => r.json()).catch(() => null),
  ]).then(([posts, videos]) => {
    if (posts) renderPosts(posts);
    else quiet($('#x-posts'), 'No posts in the file yet.');
    if (videos) renderVideos(videos);
    else quiet($('#videos'), 'No titles in the file yet.');
  });
})();
