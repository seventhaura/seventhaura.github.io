/* Homepage mark: particles gather into the logo, once per session. */
(function () {
  var KEY = "sa-home-intro";
  var root = document.documentElement;
  var reduce = root.classList.contains("is-reduced");
  var stage = document.querySelector(".hero-mark");
  var canvas = document.getElementById("mark-canvas");
  var line = document.querySelector(".stack-line");
  var button = document.querySelector(".stack .cta");
  if (!stage || !canvas) return;

  function settle() {
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    root.classList.add("is-settled");
  }
  if (root.classList.contains("is-settled") && root.classList.contains("is-instant")) return;
  if (reduce) {
    settle();
    return;
  }

  var skipped = false;
  function skip() {
    if (skipped) return;
    skipped = true;
    settle();
  }
  document.addEventListener("click", skip);
  window.addEventListener("wheel", skip, { passive: true });
  window.addEventListener("touchstart", skip, { passive: true });

  var mobile = matchMedia("(max-width: 800px)").matches;
  var COUNT = mobile ? 380 : 900;
  var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  var ctx = canvas.getContext("2d", { alpha: true });

  function layout() {
    var w = stage.clientWidth;
    var h = stage.clientHeight || w * 894 / 1066;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    return { w: canvas.width, h: canvas.height };
  }

  fetch("assets/logo-stacked.svg").then(function (r) { return r.text(); }).then(function (svg) {
    svg = svg.replace(/currentColor/g, "#F2F2EB");
    var blob = new Blob([svg], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      if (skipped) return;
      var size = layout();
      var sample = document.createElement("canvas");
      sample.width = size.w;
      sample.height = size.h;
      var sctx = sample.getContext("2d", { willReadFrequently: true });
      sctx.drawImage(img, 0, 0, size.w, size.h);
      var data = sctx.getImageData(0, 0, size.w, size.h).data;
      var pts = [];
      var step = mobile ? 5 : 4;
      for (var y = 0; y < size.h; y += step) {
        for (var x = 0; x < size.w; x += step) {
          if (data[(y * size.w + x) * 4 + 3] > 48) pts.push(x, y);
        }
      }
      var dots = [];
      for (var i = 0; i < COUNT; i++) {
        var p = (Math.random() * (pts.length / 2) | 0) * 2;
        var ang = Math.random() * Math.PI * 2;
        var dist = 18 + Math.random() * Math.max(size.w, size.h) * 0.45;
        dots.push({
          x: pts[p], y: pts[p + 1],
          sx: pts[p] + Math.cos(ang) * dist,
          sy: pts[p + 1] + Math.sin(ang) * dist,
          r: mobile ? 1.1 : 1.25
        });
      }
      var start = performance.now();
      var DUR = 1500;
      function frame(now) {
        if (skipped || document.hidden) {
          if (!skipped) requestAnimationFrame(frame);
          return;
        }
        var t = Math.min(1, (now - start) / DUR);
        var e = 1 - Math.pow(1 - t, 3);
        ctx.clearRect(0, 0, size.w, size.h);
        ctx.fillStyle = "#F2F2EB";
        for (var n = 0; n < dots.length; n++) {
          var d = dots[n];
          var x = d.sx + (d.x - d.sx) * e;
          var y = d.sy + (d.y - d.sy) * e;
          ctx.fillRect(x, y, d.r * dpr, d.r * dpr);
        }
        if (t < 1) requestAnimationFrame(frame);
        else settle();
      }
      requestAnimationFrame(frame);
    };
    img.src = url;
  }).catch(settle);
})();
