// Search on /posts/, and the wireframe teapot on the home page.
(function () {
  "use strict";

  // ---- Search -------------------------------------------------------------
  var out = document.getElementById("results");
  if (out && window.SEARCH_INDEX) {
    var q = (new URLSearchParams(location.search).get("q") || "").trim();
    if (q) {
      document.querySelectorAll('input[name="q"]').forEach(function (i) { i.value = q; });
      var words = q.toLowerCase().split(/\s+/);
      var hits = window.SEARCH_INDEX.filter(function (e) {
        var t = (e.title + " " + e.text).toLowerCase();
        return words.every(function (w) { return t.indexOf(w) !== -1; });
      });
      var h = document.createElement("h2");
      h.textContent = hits.length ? "Found for \u201c" + q + "\u201d: " + hits.length : "Nothing found for \u201c" + q + "\u201d";
      out.append(h);
      var ul = document.createElement("ul");
      ul.className = "posts";
      hits.forEach(function (e) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = e.url;
        a.textContent = e.title;
        li.append(a);
        var at = e.text.toLowerCase().indexOf(words[0]);
        if (at !== -1) {
          var p = document.createElement("p"), m = document.createElement("mark");
          var from = at > 60 ? e.text.indexOf(" ", at - 60) + 1 : 0;
          if (from > at) from = at;
          m.textContent = e.text.substr(at, words[0].length);
          p.append((from ? "\u2026" : "") + e.text.slice(from, at), m, e.text.substr(at + words[0].length, 90) + "\u2026");
          li.append(p);
        }
        ul.append(li);
      });
      if (hits.length) out.append(ul);
    }
  }

  // ---- Teapot -------------------------------------------------------------
  var canvas = document.getElementById("teapot");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d"), lines = [], N = 24;

  // Ring of points around the vertical axis.
  function lathe(profile) {
    var rings = profile.map(function (p) {
      var r = [];
      for (var i = 0; i <= N; i++) { var a = i / N * Math.PI * 2; r.push([p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)]); }
      return r;
    });
    weave(rings);
  }
  // Tube along a flat path of [x, y, radius].
  function tube(path) {
    weave(path.map(function (p, k) {
      var a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), r = [];
      for (var i = 0; i <= 10; i++) {
        var t = i / 10 * Math.PI * 2, u = Math.cos(t) * p[2];
        r.push([p[0] - dy / l * u, p[1] + dx / l * u, Math.sin(t) * p[2]]);
      }
      return r;
    }));
  }
  function weave(rings) {
    rings.forEach(function (r) { lines.push(r); });
    for (var i = 0; i < rings[0].length - 1; i++) lines.push(rings.map(function (r) { return r[i]; }));
  }
  function smooth(pts, n) {
    var o = [];
    for (var i = 0; i < pts.length - 1; i++) for (var s = 0; s < n; s++) {
      var t = s / n, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      o.push(b.map(function (_, k) {
        return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      }));
    }
    o.push(pts[pts.length - 1]);
    return o;
  }
  lathe(smooth([[1.4, 2.4], [1.75, 1.75], [2, 1.05], [1.85, 0.5], [1.5, 0.15], [1.45, 0]], 2));
  lathe(smooth([[1.36, 2.42], [0.9, 2.62], [0.25, 2.75], [0.22, 2.88], [0.38, 3.05], [0.05, 3.18]], 2));
  tube(smooth([[-1.6, 2.02, 0.2], [-2.45, 2.05, 0.2], [-2.9, 1.65, 0.2], [-2.6, 1.05, 0.2], [-1.92, 0.7, 0.2]], 3));
  tube(smooth([[1.75, 0.95, 0.55], [2.35, 1.15, 0.42], [2.65, 1.75, 0.3], [3.15, 2.35, 0.24]], 3));

  var yaw = -0.6, pitch = 0.42, w = 0, h = 0, unit = 1, cx = 0, cy = 0;
  function project(p) {
    var c = Math.cos(yaw), s = Math.sin(yaw), x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c, y = p[1] - 1.4;
    var cp = Math.cos(pitch), sp = Math.sin(pitch), y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    var k = 11 / (11 - z2);
    return [cx + x * k * unit, cy - y2 * k * unit, z2];
  }
  function stroke(points, style, width) {
    ctx.beginPath();
    points.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (var g = -5; g <= 5; g++) {
      var tone = g ? "rgba(0,0,0,.28)" : "rgba(0,0,0,.7)";
      stroke([project([g, 0, -5]), project([g, 0, 5])], tone, 1);
      stroke([project([-5, 0, g]), project([5, 0, g])], tone, 1);
    }
    var box = [1e9, 1e9, -1e9, -1e9];
    lines.forEach(function (l) {
      var pts = l.map(project), depth = 0;
      pts.forEach(function (p) {
        depth += p[2] / pts.length;
        box = [Math.min(box[0], p[0]), Math.min(box[1], p[1]), Math.max(box[2], p[0]), Math.max(box[3], p[1])];
      });
      stroke(pts, "rgba(255,255,255," + (0.42 + Math.max(-1, Math.min(1, depth / 2)) * 0.28).toFixed(2) + ")", 1);
    });
    // Corner marks around the selected object.
    var m = 10, d = 16;
    [[box[0] - m, box[1] - m, 1, 1], [box[2] + m, box[1] - m, -1, 1], [box[0] - m, box[3] + m, 1, -1], [box[2] + m, box[3] + m, -1, -1]].forEach(function (c) {
      stroke([[c[0] + d * c[2], c[1]], [c[0], c[1]], [c[0], c[1] + d * c[3]]], "#ffd60a", 2);
    });
  }
  function size() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    unit = Math.min(w / 7.6, h / 6.9);
    cx = w * 0.52; cy = h * 0.38;
    draw();
  }

  var touched = false, last = null, moved = 0;
  canvas.addEventListener("pointerdown", function (e) { touched = true; moved = 0; last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", function (e) {
    if (!last) return;
    moved += Math.abs(e.clientX - last[0]) + Math.abs(e.clientY - last[1]);
    turn((e.clientX - last[0]) * 0.01, (e.clientY - last[1]) * 0.008);
    last = [e.clientX, e.clientY];
  });
  // A click without dragging also turns it, for people who cannot drag.
  canvas.addEventListener("click", function () { if (moved < 5) turn(0.5, 0); });
  ["pointerup", "pointercancel"].forEach(function (n) { canvas.addEventListener(n, function () { last = null; }); });
  canvas.addEventListener("keydown", function (e) {
    var k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
    if (!k) return;
    e.preventDefault();
    touched = true;
    turn(k[0], k[1]);
  });
  function turn(a, b) {
    yaw -= a;
    pitch = Math.max(-0.1, Math.min(1.4, pitch + b));
    draw();
  }
  new ResizeObserver(size).observe(canvas);

  // One short turn when the page opens, then it waits for the visitor.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var start = null, from = yaw - 1.6, to = yaw;
    yaw = from;
    requestAnimationFrame(function step(t) {
      if (touched) return;
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / 2600);
      yaw = from + (to - from) * (1 - Math.pow(1 - k, 3));
      draw();
      if (k < 1) requestAnimationFrame(step);
    });
  }
})();
