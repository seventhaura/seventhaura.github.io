/* SEVENTHAURA · featured product gallery and color picker */
(() => {
  'use strict';
  const root = document.querySelector('[data-product-page]');
  const dataEl = document.getElementById('product-data');
  if (!root || !dataEl) return;

  const data = JSON.parse(dataEl.textContent);
  const stageImg = root.querySelector('[data-gallery-main]');
  const caption = root.querySelector('[data-gallery-caption]');
  const thumbs = root.querySelector('[data-gallery-thumbs]');
  const prevBtn = root.querySelector('[data-gallery-prev]');
  const nextBtn = root.querySelector('[data-gallery-next]');
  const colorName = root.querySelector('[data-color-name]');
  const stockNote = root.querySelector('[data-stock-note]');
  const swatches = Array.from(root.querySelectorAll('[data-color]'));

  const colors = data.colors || {};
  const colorKeys = Object.keys(colors);
  let color = data.defaultColor || colorKeys[0] || null;
  let index = 0;

  const params = new URLSearchParams(location.search);
  const requested = params.get('color');
  if (requested && colors[requested]) color = requested;

  function gallery() {
    if (color && colors[color]) return colors[color].images;
    return data.images || [];
  }

  function setImage(nextIndex) {
    const images = gallery();
    if (!images.length || !stageImg) return;
    index = (nextIndex + images.length) % images.length;
    const shot = images[index];
    stageImg.src = shot.src;
    stageImg.alt = shot.alt;
    if (caption) caption.textContent = shot.label || '';
    if (thumbs) {
      Array.from(thumbs.querySelectorAll('button')).forEach((btn, i) => {
        btn.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    }
  }

  function renderThumbs() {
    if (!thumbs) return;
    thumbs.replaceChildren();
    gallery().forEach((shot, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', shot.label || shot.alt);
      btn.setAttribute('aria-current', i === index ? 'true' : 'false');
      const img = document.createElement('img');
      img.src = shot.src;
      img.alt = '';
      img.width = 76;
      img.height = 76;
      btn.appendChild(img);
      btn.addEventListener('click', () => setImage(i));
      thumbs.appendChild(btn);
    });
  }

  function applyColor(next, push) {
    if (!colors[next]) return;
    color = next;
    const info = colors[color];
    if (colorName) colorName.textContent = info.name;
    swatches.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.color === color ? 'true' : 'false');
    });
    if (stockNote) {
      if (info.stock) {
        stockNote.hidden = false;
        stockNote.textContent = info.stock;
      } else {
        stockNote.hidden = true;
        stockNote.textContent = '';
      }
    }
    index = 0;
    renderThumbs();
    setImage(0);
    if (push) {
      const url = new URL(location.href);
      url.searchParams.set('color', color);
      history.replaceState({}, '', url);
    }
  }

  swatches.forEach((btn) => {
    btn.addEventListener('click', () => applyColor(btn.dataset.color, true));
  });
  if (prevBtn) prevBtn.addEventListener('click', () => setImage(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => setImage(index + 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); setImage(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setImage(index + 1); }
  });

  if (color && colors[color]) applyColor(color, false);
  else {
    renderThumbs();
    setImage(0);
  }
})();
