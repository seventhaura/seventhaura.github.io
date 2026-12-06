/* Particles overlay the solid mark during the intro, then go away.
   The logo, line, and button stay visible if this script never runs. */
(function () {
  var KEY = "sa-home-intro";
  var root = document.documentElement;
  var stage = document.querySelector(".hero-mark");
  var canvas = document.getElementById("mark-canvas");
  if (!stage || !canvas) return;

  var reduce = root.classList.contains("is-reduced");
  var played = false;
  try { played = sessionStorage.getItem(KEY) === "1"; } catch (e) {}
  if (played || reduce) {
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    return;
  }

  var skipped = false;
  function settle() {
    if (skipped) return;
    skipped = true;
    root.classList.remove("is-intro");
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
  }
  document.addEventListener("click", settle);
  window.addEventListener("wheel", settle, { passive: true });
  window.addEventListener("touchstart", settle, { passive: true });

  root.classList.add("is-intro");

  var mobile = matchMedia("(max-width: 800px)").matches;
  var COUNT = mobile ? 380 : 900;
  var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  var ctx = canvas.getContext("2d", { alpha: true });

  fetch("assets/logo-mark-white.svg").then(function (r) { return r.text(); }).then(function (svg) {
    var blob = new Blob([svg], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      if (skipped) return;
      try {
        var w = Math.max(1, Math.round(stage.clientWidth * dpr));
        var h = Math.max(1, Math.round((stage.clientHeight || stage.clientWidth * 894 / 1066) * dpr));
        canvas.width = w;
        canvas.height = h;
        var sample = document.createElement("canvas");
        sample.width = w;
        sample.height = h;
        var sctx = sample.getContext("2d", { willReadFrequently: true });
        sctx.drawImage(img, 0, 0, w, h);
        var data = sctx.getImageData(0, 0, w, h).data;
        var pts = [];
        var step = mobile ? 5 : 4;
        for (var y = 0; y < h; y += step) {
          for (var x = 0; x < w; x += step) {
            if (data[(y * w + x) * 4 + 3] > 40) pts.push(x, y);
          }
        }
        if (!pts.length) { settle(); return; }
        var dots = [];
        for (var i = 0; i < COUNT; i++) {
          var p = (Math.random() * (pts.length / 2) | 0) * 2;
          var ang = Math.random() * Math.PI * 2;
          var dist = 20 + Math.random() * Math.max(w, h) * 0.42;
          dots.push({
            x: pts[p], y: pts[p + 1],
            sx: pts[p] + Math.cos(ang) * dist,
            sy: pts[p + 1] + Math.sin(ang) * dist
          });
        }
        var start = performance.now();
        function frame(now) {
          if (skipped) return;
          var t = Math.min(1, (now - start) / 1500);
          var e = 1 - Math.pow(1 - t, 3);
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = "#F2F2EB";
          for (var n = 0; n < dots.length; n++) {
            var d = dots[n];
            ctx.fillRect(d.sx + (d.x - d.sx) * e, d.sy + (d.y - d.sy) * e, dpr, dpr);
          }
          if (t < 1) requestAnimationFrame(frame);
          else settle();
        }
        requestAnimationFrame(frame);
      } catch (err) {
        settle();
      }
    };
    img.onerror = settle;
    img.src = url;
  }).catch(settle);
})();
