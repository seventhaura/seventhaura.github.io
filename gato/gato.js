/* Call and response. Each dance is a run of drawn cels. */
(function () {
  var stage = document.getElementById('stage');
  var cat = stage.querySelector('.cat');
  var shadow = cat.querySelector('.shadow');
  var callGato = stage.querySelector('.callout--gato');
  var callReply = stage.querySelector('.callout--reply');
  var orb = stage.querySelector('.orb');
  var hit = cat.querySelector('.hit');

  var MOVES = ['happy', 'disco', 'twirl', 'jig'];
  var HOLDS = { happy: 150, disco: 230, twirl: 190, jig: 165, idle: 420 };
  var moveI = 0;
  var move = 'happy';
  var idle = false;
  var gen = 0;
  var buttonCenter = { x: 0, y: 0 };
  var gatoBox = null;
  var frameEpoch = performance.now();
  var shownKey = '';
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var cels = {};
  cat.querySelectorAll('.cel').forEach(function (el) {
    var name = el.getAttribute('data-move');
    if (!cels[name]) cels[name] = [];
    cels[name].push(el);
  });

  function rand(a, b) { return a + Math.random() * (b - a); }

  function showFrame() {
    var list = cels[move];
    if (!list || !list.length) return;
    var hold = reduce ? 1e9 : HOLDS[move] || 180;
    var i = Math.floor((performance.now() - frameEpoch) / hold) % list.length;
    var key = move + ':' + i;
    if (key === shownKey) return;
    shownKey = key;
    var name;
    for (name in cels) {
      cels[name].forEach(function (el) { el.classList.remove('is-on'); });
    }
    list[i].classList.add('is-on');
    cat.classList.toggle('is-air', list[i].classList.contains('air'));
  }

  function glance() {
    if (move !== 'idle' || !buttonCenter.x) {
      cat.classList.remove('look-right');
      return;
    }
    var catBoxNow = cat.getBoundingClientRect();
    var mid = catBoxNow.left + catBoxNow.width / 2;
    var btn = stage.getBoundingClientRect().left + buttonCenter.x;
    cat.classList.toggle('look-right', btn > mid);
  }

  function setMove(name) {
    move = name;
    frameEpoch = performance.now();
    shownKey = '';
    idle = name === 'idle';
    cat.classList.toggle('is-idle', idle);
    if (!idle) cat.classList.remove('look-right');
    showFrame();
    if (idle) glance();
  }

  var raf = 0;
  function frame() {
    showFrame();
    if (idle) glance();
    raf = requestAnimationFrame(frame);
  }
  showFrame();
  if (!reduce) raf = requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', function () {
    if (reduce) return;
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(frame);
  });

  function arm(ms, fn) {
    var g = gen;
    window.setTimeout(function () {
      if (g !== gen) return;
      fn();
    }, ms);
  }

  function margin() {
    var cs = getComputedStyle(document.documentElement);
    function px(name) {
      var v = parseFloat(cs.getPropertyValue(name));
      return isNaN(v) ? 0 : v;
    }
    return {
      l: 16 + px('--safe-l'),
      r: 16 + px('--safe-r'),
      t: 16 + px('--safe-t'),
      b: 16 + px('--safe-b')
    };
  }

  function overlaps(a, b) {
    return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  }

  function catBox() {
    var s = stage.getBoundingClientRect();
    var b = hit.getBoundingClientRect();
    var padX = 12;
    var padY = 16;
    return {
      left: b.left - s.left - padX,
      top: b.top - s.top - padY,
      right: b.right - s.left + padX,
      bottom: b.bottom - s.top + padY
    };
  }

  function inflate(r, p) {
    return { left: r.left - p, top: r.top - p, right: r.right + p, bottom: r.bottom + p };
  }

  function fits(box, obstacles, m) {
    var w = stage.clientWidth;
    var h = stage.clientHeight;
    if (box.left < m.l || box.top < m.t || box.right > w - m.r || box.bottom > h - m.b) return false;
    for (var i = 0; i < obstacles.length; i++) {
      if (overlaps(box, obstacles[i])) return false;
    }
    return true;
  }

  function placeRandom(w, h, obstacles) {
    var m = margin();
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    var maxX = sw - m.r - w;
    var maxY = sh - m.b - h;
    var i, x, y, box;
    for (i = 0; i < 160; i++) {
      x = m.l + Math.random() * Math.max(0, maxX - m.l);
      y = m.t + Math.random() * Math.max(0, maxY - m.t);
      box = { left: x, top: y, right: x + w, bottom: y + h };
      if (fits(box, obstacles, m)) return { x: x, y: y };
    }
    var spots = [];
    var cols = 7;
    var rows = 9;
    var c, r;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        x = m.l + (cols === 1 ? 0 : c * (maxX - m.l) / (cols - 1));
        y = m.t + (rows === 1 ? 0 : r * (maxY - m.t) / (rows - 1));
        box = { left: x, top: y, right: x + w, bottom: y + h };
        if (fits(box, obstacles, m)) spots.push({ x: x, y: y });
      }
    }
    if (spots.length) return spots[Math.floor(Math.random() * spots.length)];
    return { x: m.l, y: m.t };
  }

  function placeNear(px, py, w, h, obstacles) {
    var m = margin();
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    function clampPos(x, y) {
      return {
        x: Math.min(Math.max(x, m.l), Math.max(m.l, sw - m.r - w)),
        y: Math.min(Math.max(y, m.t), Math.max(m.t, sh - m.b - h))
      };
    }
    var base = clampPos(px - w / 2, py - h / 2);
    var box = { left: base.x, top: base.y, right: base.x + w, bottom: base.y + h };
    if (fits(box, obstacles, m)) return base;
    var dirs = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
    var dist, d, pos, b;
    for (dist = 14; dist < Math.max(sw, sh); dist += 16) {
      for (d = 0; d < dirs.length; d++) {
        pos = clampPos(base.x + dirs[d][0] * dist, base.y + dirs[d][1] * dist);
        b = { left: pos.x, top: pos.y, right: pos.x + w, bottom: pos.y + h };
        if (fits(b, obstacles, m)) return pos;
      }
    }
    return placeRandom(w, h, obstacles);
  }

  function boxOf(el) {
    var b = el.getBoundingClientRect();
    return { w: b.width, h: b.height };
  }

  function fit(el) {
    el.classList.remove('is-on', 'is-out');
    el.style.width = '';
    var m = margin();
    var max = stage.clientWidth - m.l - m.r;
    var size = boxOf(el);
    if (size.w > max) {
      el.style.width = max + 'px';
      size = boxOf(el);
    }
    return size;
  }

  function tilt(el) {
    var deg = (-8 + Math.random() * 5).toFixed(2);
    el.style.setProperty('--tilt', deg + 'deg');
  }

  function show(el, pos) {
    el.classList.remove('is-on', 'is-out');
    el.style.left = pos.x + 'px';
    el.style.top = pos.y + 'px';
    void el.offsetWidth;
    el.classList.add('is-on');
  }

  function dismiss(el) {
    if (!el.classList.contains('is-on')) return;
    el.classList.remove('is-on');
    void el.offsetWidth;
    el.classList.add('is-out');
  }

  function beginCall() {
    stage.dataset.state = 'call';
    if (move === 'idle') setMove(MOVES[moveI]);
    tilt(callGato);
    var size = fit(callGato);
    var pos = placeRandom(size.w, size.h, [catBox()]);
    show(callGato, pos);
    gatoBox = inflate({ left: pos.x, top: pos.y, right: pos.x + size.w, bottom: pos.y + size.h }, 28);
    arm(rand(520, 860), beginWait);
  }

  function beginWait() {
    stage.dataset.state = 'wait';
    var size = 54;
    var obstacles = [catBox()];
    if (gatoBox) obstacles.push(gatoBox);
    var pos = placeRandom(size, size, obstacles);
    orb.style.left = pos.x + 'px';
    orb.style.top = pos.y + 'px';
    orb.hidden = false;
    orb.classList.remove('is-on');
    void orb.offsetWidth;
    orb.classList.add('is-on');
    buttonCenter = { x: pos.x + size / 2, y: pos.y + size / 2 };
    arm(rand(2000, 2500), function () {
      if (stage.dataset.state !== 'wait') return;
      setMove('idle');
    });
  }

  function onPress() {
    if (stage.dataset.state !== 'wait') return;
    gen += 1;
    stage.dataset.state = 'reply';
    orb.classList.remove('is-on');
    orb.hidden = true;
    moveI = (moveI + 1) % MOVES.length;
    setMove(MOVES[moveI]);
    tilt(callReply);
    var size = fit(callReply);
    var obstacles = [catBox()];
    if (gatoBox) obstacles.push(gatoBox);
    var pos = placeNear(buttonCenter.x, buttonCenter.y, size.w, size.h, obstacles);
    show(callReply, pos);
    arm(rand(1250, 1750), function () {
      dismiss(callGato);
      dismiss(callReply);
      arm(280, beginCall);
    });
  }

  orb.addEventListener('click', onPress);

  window.addEventListener('resize', function () {
    var m = margin();
    var sw = stage.clientWidth;
    var sh = stage.clientHeight;
    [callGato, callReply, orb].forEach(function (el) {
      if (el === orb && orb.hidden) return;
      if (el !== orb && !el.classList.contains('is-on')) return;
      var b = el.getBoundingClientRect();
      var w = b.width;
      var h = b.height;
      var x = parseFloat(el.style.left) || 0;
      var y = parseFloat(el.style.top) || 0;
      x = Math.min(Math.max(x, m.l), Math.max(m.l, sw - m.r - w));
      y = Math.min(Math.max(y, m.t), Math.max(m.t, sh - m.b - h));
      el.style.left = x + 'px';
      el.style.top = y + 'px';
    });
  });

  setMove('happy');
  stage.dataset.state = 'intro';
  arm(rand(2300, 2800), beginCall);
})();
