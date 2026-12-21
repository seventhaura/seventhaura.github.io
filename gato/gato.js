/* Call and response. The cat dances until the circle is answered. */
(function () {
  var stage = document.getElementById('stage');
  var cat = stage.querySelector('.cat');
  var rig = cat.querySelector('.rig');
  var pulse = cat.querySelector('.pulse');
  var silhouette = cat.querySelector('.silhouette');
  var head = cat.querySelector('.head');
  var armL = cat.querySelector('.arm-l');
  var armR = cat.querySelector('.arm-r');
  var legL = cat.querySelector('.leg-l');
  var legR = cat.querySelector('.leg-r');
  var tail = cat.querySelector('.tail');
  var earL = cat.querySelector('.ear-l');
  var earR = cat.querySelector('.ear-r');
  var shadow = cat.querySelector('.shadow');
  var callGato = stage.querySelector('.callout--gato');
  var callReply = stage.querySelector('.callout--reply');
  var orb = stage.querySelector('.orb');

  var MOVES = ['bounce', 'shimmy', 'hop', 'lean'];
  var moveI = 0;
  var move = 'bounce';
  var idle = false;
  var amp = 1;
  var hitAt = -1e9;
  var gen = 0;
  var buttonCenter = { x: 0, y: 0 };
  var gatoBox = null;
  var reduce = false;
  try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var P = {
    foot: [150, 336],
    squash: [150, 248],
    head: [150, 156],
    armL: [124, 214],
    armR: [176, 214],
    legL: [140, 292],
    legR: [160, 292],
    tail: [118, 262],
    earL: [112, 120],
    earR: [188, 120],
    shadow: [150, 344]
  };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function wave(t, period) { return Math.sin((Math.PI * 2 * t) / period); }
  function n(v) { return Math.round(v * 100) / 100; }

  function rot(deg, p) {
    return 'rotate(' + n(deg) + ' ' + p[0] + ' ' + p[1] + ')';
  }
  function lift(y, sx, sy) {
    var f = P.foot;
    return 'translate(0 ' + n(y) + ') translate(' + f[0] + ' ' + f[1] + ') scale(' + n(sx) + ' ' + n(sy) + ') translate(' + (-f[0]) + ' ' + (-f[1]) + ')';
  }

  function poseBounce(t, a) {
    var w = wave(t, 0.62);
    var up = Math.max(0, w);
    return {
      rig: lift(-16 * a * up, 1 + 0.03 * a * w, 1 - 0.045 * a * up),
      head: rot(6 * a * wave(t + 0.08, 1.1), P.head),
      armL: rot(34 * a * w, P.armL),
      armR: rot(-34 * a * w, P.armR),
      legL: rot(-16 * a * up, P.legL),
      legR: rot(16 * a * Math.max(0, wave(t + 0.31, 0.62)), P.legR),
      tail: rot(22 * a * wave(t, 0.38), P.tail),
      earL: rot(-8 * a * up, P.earL),
      earR: rot(8 * a * up, P.earR),
      air: up
    };
  }

  function poseShimmy(t, a) {
    var w = wave(t, 0.48);
    return {
      rig: 'translate(' + n(12 * a * w) + ' 0) ' + rot(4 * a * w, P.foot),
      head: rot(-8 * a * w, P.head),
      armL: rot(82 * a + 8 * w, P.armL),
      armR: rot(-82 * a - 8 * w, P.armR),
      legL: rot(-8 * a * Math.max(0, w), P.legL),
      legR: rot(8 * a * Math.max(0, -w), P.legR),
      tail: rot(-18 * a * w, P.tail),
      earL: rot(5 * a * w, P.earL),
      earR: rot(-5 * a * w, P.earR),
      air: 0.15
    };
  }

  function poseHop(t, a) {
    var p = (t % 0.82) / 0.82;
    var y = 0, sx = 1, sy = 1, arm = 8, air = 0;
    if (p < 0.22) {
      var e = Math.sin((p / 0.22) * Math.PI * 0.5);
      y = 7 * e * a;
      sx = 1 + 0.07 * e * a;
      sy = 1 - 0.09 * e * a;
      arm = 16 * a;
    } else if (p < 0.58) {
      var k = (p - 0.22) / 0.36;
      var s = Math.sin(k * Math.PI);
      y = -30 * s * a;
      sx = 1 - 0.04 * s * a;
      sy = 1 + 0.06 * s * a;
      arm = -52 * a;
      air = s;
    } else if (p < 0.78) {
      var k2 = (p - 0.58) / 0.2;
      var s2 = Math.sin(k2 * Math.PI);
      y = 5 * s2 * a;
      sx = 1 + 0.09 * s2 * a;
      sy = 1 - 0.1 * s2 * a;
      arm = 12 * a;
    }
    return {
      rig: lift(y, sx, sy),
      head: rot(-4 * a * air, P.head),
      armL: rot(-arm, P.armL),
      armR: rot(arm, P.armR),
      legL: rot(-10 * a * air, P.legL),
      legR: rot(10 * a * air, P.legR),
      tail: rot(20 * a * air, P.tail),
      earL: rot(-8 * a * air, P.earL),
      earR: rot(8 * a * air, P.earR),
      air: air
    };
  }

  function poseLean(t, a) {
    var w = wave(t, 0.92);
    return {
      rig: rot(9 * a * w, P.foot),
      head: rot(-6 * a * w, P.head),
      armL: rot(14 * a * w, P.armL),
      armR: rot(14 * a * w, P.armR),
      legL: rot(-6 * a * Math.max(0, w), P.legL),
      legR: rot(6 * a * Math.max(0, -w), P.legR),
      tail: rot(-26 * a * w, P.tail),
      earL: rot(4 * a * w, P.earL),
      earR: rot(-4 * a * w, P.earR),
      air: 0
    };
  }

  var POSES = { bounce: poseBounce, shimmy: poseShimmy, hop: poseHop, lean: poseLean };
  var started = performance.now();

  function applyPose(t) {
    if (idle) amp += (0.26 - amp) * 0.055;
    else amp = 1;
    var pose = POSES[move](t, amp);
    rig.setAttribute('transform', pose.rig);
    head.setAttribute('transform', pose.head);
    armL.setAttribute('transform', pose.armL);
    armR.setAttribute('transform', pose.armR);
    legL.setAttribute('transform', pose.legL);
    legR.setAttribute('transform', pose.legR);
    tail.setAttribute('transform', pose.tail);
    earL.setAttribute('transform', pose.earL);
    earR.setAttribute('transform', pose.earR);
    var sc = 1 - 0.32 * (pose.air || 0) * Math.min(1, amp + 0.2);
    var sh = P.shadow;
    shadow.setAttribute('transform', 'translate(' + sh[0] + ' ' + sh[1] + ') scale(' + n(sc) + ' 1) translate(' + (-sh[0]) + ' ' + (-sh[1]) + ')');
    var hitAge = performance.now() - hitAt;
    var pop = 0;
    if (hitAge >= 0 && hitAge < 420) pop = Math.sin((hitAge / 420) * Math.PI);
    var q = P.squash;
    var psx = 1 + 0.055 * pop;
    var psy = 1 - 0.07 * pop;
    pulse.setAttribute('transform', 'translate(' + q[0] + ' ' + q[1] + ') scale(' + n(psx) + ' ' + n(psy) + ') translate(' + (-q[0]) + ' ' + (-q[1]) + ')');
    var happy = pop > 0.25 || (!idle && move === 'hop' && amp > 0.55);
    cat.classList.toggle('is-happy', happy);
    cat.classList.toggle('is-idle', idle && amp < 0.72);
  }

  var raf = 0;
  function frame(now) {
    applyPose((now - started) / 1000);
    raf = requestAnimationFrame(frame);
  }
  if (reduce) applyPose(0.18);
  else raf = requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', function () {
    if (reduce) return;
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      started = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  function setMove(name) {
    move = name;
    cat.classList.remove('move-bounce', 'move-shimmy', 'move-hop', 'move-lean');
    cat.classList.add('move-' + name);
    if (reduce) applyPose(0.22);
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
    var b = silhouette.getBoundingClientRect();
    var padX = 16;
    var padY = 28;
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
    var dist, d, nx, ny, b, pos;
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
    idle = false;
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
      idle = true;
    });
  }

  function onPress() {
    if (stage.dataset.state !== 'wait') return;
    gen += 1;
    stage.dataset.state = 'reply';
    idle = false;
    amp = 1;
    hitAt = performance.now();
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

  setMove('bounce');
  stage.dataset.state = 'intro';
  arm(rand(2300, 2800), beginCall);
})();
