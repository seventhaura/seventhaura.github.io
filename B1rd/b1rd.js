(function () {
  document.querySelectorAll(".swap-photo").forEach(function (img) {
    img.addEventListener("error", function () {
      var fallback = img.getAttribute("data-fallback");
      if (!fallback || img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.src = fallback;
    });
  });

  var countdownEl = document.getElementById("countdown");
  var seatsEl = document.getElementById("seats");
  var remaining = 11 * 3600 + 59 * 60 + 59;
  function pad(n) { return String(n).padStart(2, "0"); }
  function tickCountdown() {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 11 * 3600 + 59 * 60 + 59;
      seatsEl.textContent = String(2 + Math.floor(Math.random() * 3));
    }
    var h = Math.floor(remaining / 3600);
    var m = Math.floor((remaining % 3600) / 60);
    var s = remaining % 60;
    countdownEl.textContent = pad(h) + ":" + pad(m) + ":" + pad(s);
  }
  setInterval(tickCountdown, 1000);

  var liveStat = document.getElementById("live-stat");
  var liveStats = [
    "CORTISOL: CRITICAL",
    "PSL SCAN: ACTIVE",
    "FRAME: AUDITING",
    "NO FEDS"
  ];
  var liveIndex = 0;
  if (liveStat) {
    setInterval(function () {
      liveIndex = (liveIndex + 1) % liveStats.length;
      liveStat.textContent = liveStats[liveIndex];
    }, 2400);
  }

  var modal = document.getElementById("modal");
  var terminal = document.getElementById("terminal");
  var modalTitle = document.getElementById("modal-title");
  var closeModal = document.getElementById("close-modal");
  var scanTimer = null;

  function openCheckout(kind, item) {
    modal.classList.add("is-open");
    modalTitle.textContent = kind === "course" ? "COURSE ENROLLMENT" : "GEAR CHECKOUT";
    var lines = [
      "CONNECTING TO ENCRYPTED BTC NODE...",
      "ITEM: " + item,
      "RAIL: BTC ONLY",
      "SCANNING NET WORTH...",
      "CHECKING PSL SCORE...",
      "FRAME AUDIT: INCOMPLETE",
      "CORTISOL: TOO HIGH",
      "ERROR 402: BROKIE DETECTED // CORTISOL TOO HIGH",
      "ACCESS DENIED — ASCEND FIRST, THEN COME BACK"
    ];
    terminal.textContent = "";
    var i = 0;
    clearInterval(scanTimer);
    scanTimer = setInterval(function () {
      terminal.textContent += (i ? "\n" : "") + lines[i];
      i += 1;
      if (i >= lines.length) clearInterval(scanTimer);
    }, 280);
    closeModal.focus();
  }

  function hideModal() {
    modal.classList.remove("is-open");
    clearInterval(scanTimer);
  }

  document.querySelectorAll("[data-buy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openCheckout("gear", btn.getAttribute("data-buy"));
    });
  });
  document.getElementById("enroll").addEventListener("click", function () {
    openCheckout("course", "HOW TO MAKE YOUR DREAMS COME TRUE");
  });
  closeModal.addEventListener("click", hideModal);
  modal.addEventListener("click", function (e) {
    if (e.target === modal) hideModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.classList.contains("is-open")) hideModal();
  });

  var WIN_HITS = 7;
  var START_TIME = 22;
  var intervals = [1100, 980, 860, 740, 620, 500, 400];
  var sizes = [
    { w: 176, h: 54 },
    { w: 168, h: 52 },
    { w: 160, h: 50 },
    { w: 152, h: 50 },
    { w: 144, h: 48 },
    { w: 136, h: 48 },
    { w: 128, h: 46 }
  ];
  var trash = [
    "CORTISOL SPIKED. STILL A BRAD.",
    "BRUTALLY MOGGED BY A BUTTON.",
    "TOO SLOW, BRAD",
    "MY GRANDMA CLICKS FASTER",
    "HUNTER EYES OFFLINE. STILL A BRAD."
  ];

  var arena = document.getElementById("arena");
  var evadeBtn = document.getElementById("evade-btn");
  var hitsLabel = document.getElementById("hits-label");
  var timeLabel = document.getElementById("time-label");
  var msgEl = document.getElementById("game-msg");
  var winbox = document.getElementById("winbox");
  var startBtn = document.getElementById("start-game");
  var retryBtn = document.getElementById("retry-game");
  var playAgainBtn = document.getElementById("play-again");

  var running = false;
  var hits = 0;
  var timeLeft = START_TIME;
  var moveTimer = null;
  var clockTimer = null;
  var hoverCoolUntil = 0;
  var lastMoveAt = 0;

  function canHover() {
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  }

  function currentInterval() {
    return intervals[Math.min(hits, intervals.length - 1)];
  }

  function applySize() {
    var size = sizes[Math.min(hits, sizes.length - 1)];
    evadeBtn.style.minWidth = size.w + "px";
    evadeBtn.style.minHeight = size.h + "px";
  }

  var pipsEl = document.getElementById("pips");

  function updateHud() {
    hitsLabel.textContent = "HITS: " + hits + "/7";
    timeLabel.textContent = "TIME: " + timeLeft.toFixed(1);
    if (pipsEl) {
      var marks = [];
      for (var i = 0; i < 7; i++) marks.push(i < hits ? "●" : "○");
      pipsEl.textContent = marks.join(" ");
    }
  }

  function randomSpot() {
    var pad = 8;
    var aw = arena.clientWidth;
    var ah = arena.clientHeight;
    var bw = evadeBtn.offsetWidth;
    var bh = evadeBtn.offsetHeight;
    var maxX = Math.max(pad, aw - bw - pad);
    var maxY = Math.max(pad, ah - bh - pad);
    var x = pad + Math.random() * Math.max(1, maxX - pad);
    var y = pad + Math.random() * Math.max(1, maxY - pad);
    return { x: x, y: y };
  }

  function juke() {
    var spot = randomSpot();
    evadeBtn.style.left = spot.x + "px";
    evadeBtn.style.top = spot.y + "px";
    evadeBtn.style.transform = "none";
    lastMoveAt = Date.now();
  }

  function stopTimers() {
    clearInterval(moveTimer);
    clearInterval(clockTimer);
    moveTimer = null;
    clockTimer = null;
  }

  function armMoveTimer() {
    clearInterval(moveTimer);
    moveTimer = setInterval(function () {
      if (running) juke();
    }, currentInterval());
  }

  function lose(reason) {
    running = false;
    stopTimers();
    msgEl.textContent = reason;
    winbox.classList.remove("is-on");
  }

  function win() {
    running = false;
    stopTimers();
    hits = WIN_HITS;
    updateHud();
    msgEl.textContent = "BUTTON CAPTURED. TERA-CHAD STATUS CONFIRMED. CORTISOL: NORMALIZED.";
    winbox.classList.add("is-on");
  }

  function startGame() {
    stopTimers();
    running = true;
    hits = 0;
    timeLeft = START_TIME;
    hoverCoolUntil = 0;
    winbox.classList.remove("is-on");
    evadeBtn.classList.remove("is-hit");
    applySize();
    updateHud();
    juke();
    msgEl.textContent = "CATCH IT. 7 HITS. ASCEND. DON'T BE A BRAD.";
    armMoveTimer();
    clockTimer = setInterval(function () {
      if (!running) return;
      timeLeft = Math.max(0, timeLeft - 0.1);
      updateHud();
      if (timeLeft <= 0) lose("TIME. CORTISOL SPIKED. STILL A BRAD. PLAY AGAIN.");
    }, 100);
  }

  function registerHit(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!running) {
      startGame();
      return;
    }
    hits += 1;
    evadeBtn.classList.add("is-hit");
    setTimeout(function () { evadeBtn.classList.remove("is-hit"); }, 140);
    updateHud();
    if (hits >= WIN_HITS) {
      win();
      return;
    }
    applySize();
    juke();
    armMoveTimer();
    msgEl.textContent = "HIT CONFIRMED. FRAME RESTORED. IT JUST GOT FASTER.";
  }

  function registerMiss(e) {
    if (e.target === evadeBtn || evadeBtn.contains(e.target)) return;
    if (!running) {
      startGame();
      return;
    }
    msgEl.textContent = trash[Math.floor(Math.random() * trash.length)];
    juke();
    armMoveTimer();
  }

  evadeBtn.addEventListener("pointerdown", registerHit);
  arena.addEventListener("pointerdown", registerMiss);

  arena.addEventListener("pointermove", function (e) {
    if (!running || !canHover() || e.pointerType !== "mouse") return;
    var now = Date.now();
    if (now < hoverCoolUntil) return;
    var rect = evadeBtn.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var dx = e.clientX - cx;
    var dy = e.clientY - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var reach = Math.max(rect.width, rect.height) * 0.72;
    if (dist < reach) {
      hoverCoolUntil = now + 220;
      juke();
    }
  });

  startBtn.addEventListener("click", startGame);
  retryBtn.addEventListener("click", startGame);
  playAgainBtn.addEventListener("click", startGame);

  applySize();
  updateHud();

  var navLinks = document.querySelectorAll(".jumpnav a");
  var sections = ["transform", "gear", "course", "prove", "shop"].map(function (id) {
    return document.getElementById(id);
  });
  function setActiveNav() {
    var current = "transform";
    var mark = window.innerWidth < 720 ? 120 : 160;
    sections.forEach(function (section) {
      if (section && section.getBoundingClientRect().top <= mark) current = section.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      current = "shop";
    }
    navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("data-nav") === current);
    });
  }
  window.addEventListener("scroll", setActiveNav, { passive: true });
  setActiveNav();
})();
