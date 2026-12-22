/* Call and response. Each dance is a posed illustration. */
(function () {
  var stage = document.getElementById('stage');
  var cat = document.getElementById('cat');
  var sprite = cat.querySelector('.sprite');
  var frameA = cat.querySelector('.frame-a');
  var frameB = cat.querySelector('.frame-b');
  var callGato = stage.querySelector('.callout--gato');
  var callReply = stage.querySelector('.callout--reply');
  var orb = stage.querySelector('.orb');

  var MOVES = ['prance', 'disco', 'hop', 'jig'];
  /* Featured pose, then the on-beat swap pose. */
  var POSE = {
    prance: ['assets/pose-1.webp', 'assets/pose-1.webp'],
    disco: ['assets/pose-2.webp', 'assets/pose-2.webp'],
    hop: ['assets/pose-3.webp', 'assets/pose-1.webp'],
    jig: ['assets/pose-4.webp', 'assets/pose-1.webp'],
    idle: ['assets/pose-1.webp', 'assets/pose-1.webp']
  };
  var moveI = 0;
  var move = 'prance';
  var gen = 0;
  var buttonCenter = { x: 0, y: 0 };
  var gatoBox = null;
  var SCALE_SLOW = 1.35;
  var SCALE_FAST = 0.97;
  var heat = 0;
  var scale = SCALE_SLOW;
  var scaleTarget = SCALE_SLOW;
  var scaleRaf = 0;
  var orbShownAt = 0;
  var lastTapAt = 0;

  ['assets/pose-1.webp', 'assets/pose-2.webp', 'assets/pose-3.webp', 'assets/pose-4.webp'].forEach(function (src) {
    var img = new Image();
    img.src = src;
  });

  function rand(a, b) { return a + Math.random() * (b - a); }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function scaleFromHeat() {
    return SCALE_SLOW + (SCALE_FAST - SCALE_SLOW) * heat;
  }

  function animKey(a) {
    var el = a.effect && a.effect.target;
    return (el && el.className ? el.className : '') + '|' + a.animationName;
  }

  function phaseMap(root) {
    var map = {};
    root.getAnimations({ subtree: true }).forEach(function (a) {
      if (!a.effect || !a.effect.getComputedTiming) return;
      var dur = a.effect.getComputedTiming().duration;
      if (!dur || !isFinite(dur)) return;
      map[animKey(a)] = ((a.currentTime || 0) % dur) / dur;
    });
    return map;
  }

  function restorePhase(root, map) {
    root.getAnimations({ subtree: true }).forEach(function (a) {
      var p = map[animKey(a)];
      if (p == null || !a.effect || !a.effect.getComputedTiming) return;
      var dur = a.effect.getComputedTiming().duration;
      if (!dur || !isFinite(dur)) return;
      a.currentTime = p * dur;
    });
  }

  /* Keep the pose cycle where it is so a tempo change does not restart the cel swap. */
  function applyScale(next) {
    var map = phaseMap(cat);
    scale = next;
    document.documentElement.style.setProperty('--dance-scale', next.toFixed(3));
    void cat.offsetWidth;
    restorePhase(cat, map);
  }

  function rampScale(target) {
    scaleTarget = target;
    if (scaleRaf) return;
    var last = 0;
    function tick(now) {
      if (!last) last = now;
      var dt = Math.min(40, now - last);
      last = now;
      var diff = scaleTarget - scale;
      if (Math.abs(diff) < 0.01) {
        applyScale(scaleTarget);
        scaleRaf = 0;
        return;
      }
      applyScale(scale + diff * Math.min(1, dt / 260));
      scaleRaf = requestAnimationFrame(tick);
    }
    scaleRaf = requestAnimationFrame(tick);
  }

  function commitTempo() {
    var next = scaleFromHeat();
    if (Math.abs(next - scale) < 0.012 && Math.abs(next - scaleTarget) < 0.012) return;
    rampScale(next);
  }

  function noteTap(now) {
    var reaction = orbShownAt ? now - orbShownAt : 1800;
    var cadence = lastTapAt ? now - lastTapAt : 4000;
    lastTapAt = now;
    var reactionHeat = clamp01((1500 - reaction) / (1500 - 400));
    var cadenceHeat = clamp01((3600 - cadence) / (3600 - 1800));
    var sample = reactionHeat > cadenceHeat ? reactionHeat : cadenceHeat;
    if (reaction > 1500) sample = Math.min(sample, 0.2);
    heat = heat * 0.35 + sample * 0.65;
    commitTempo();
  }

  function beat(slowLo, slowHi, fastLo, fastHi) {
    return rand(slowLo + (fastLo - slowLo) * heat, slowHi + (fastHi - slowHi) * heat);
  }

  function setMove(name) {
    move = name;
    cat.classList.remove('dance-prance', 'dance-disco', 'dance-hop', 'dance-jig', 'dance-idle', 'is-dancing');
    cat.classList.add('dance-' + name);
    if (name !== 'idle') cat.classList.add('is-dancing');
    var pair = POSE[name];
    if (frameA.getAttribute('src') !== pair[0]) frameA.src = pair[0];
    if (frameB.getAttribute('src') !== pair[1]) frameB.src = pair[1];
  }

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
    var b = sprite.getBoundingClientRect();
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
    if (cat.classList.contains('dance-idle')) setMove(MOVES[moveI]);
    tilt(callGato);
    var size = fit(callGato);
    var pos = placeRandom(size.w, size.h, [catBox()]);
    show(callGato, pos);
    gatoBox = inflate({ left: pos.x, top: pos.y, right: pos.x + size.w, bottom: pos.y + size.h }, 28);
    arm(beat(520, 860, 380, 620), beginWait);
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
    orbShownAt = performance.now();
    arm(rand(2000, 2500), function () {
      if (stage.dataset.state !== 'wait') return;
      setMove('idle');
      heat = 0;
      commitTempo();
    });
  }

  function onPress() {
    if (stage.dataset.state !== 'wait') return;
    noteTap(performance.now());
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
    arm(beat(1250, 1750, 900, 1180), function () {
      dismiss(callGato);
      dismiss(callReply);
      arm(280 - heat * 120, beginCall);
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

  setMove('prance');
  stage.dataset.state = 'intro';
  arm(rand(2300, 2800), beginCall);
})();
