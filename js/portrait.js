/* =========================================================
   PARTICLE PORTRAIT
   A stipple-scanned bust. A profile is drawn once into an
   offscreen buffer, then sampled into a depth-aware point
   cloud (distance transform -> surface bulge -> normals).
   The result is drawn as an ordered-dither grain that reacts
   to the cursor, pauses off-screen and rests on mobile.
   ========================================================= */
(function () {
  'use strict';

  var canvas = document.getElementById('portrait-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var DPR_CAP = coarse ? 1.15 : 1.5;

  var W = 0, H = 0, DPR = 1, buf = null, imgData = null;
  var points = null;
  var dust = [];
  var running = false, visible = false, startedAt = 0;
  var last = 0, tSec = 0;

  var pointer = { x: -999, y: -999, active: false };
  var look = { yaw: -0.18, pitch: 0.02, ty: -0.18, tp: 0.02 };

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };

  /* =========================================================
     1 · THE PROFILE (drawn once, at reference resolution)
     ========================================================= */
  var REF = 720;

  function drawProfile(g, S) {
    function P(x, y) { return [x * S, y * S]; }
    function move(x, y) { var p = P(x, y); g.moveTo(p[0], p[1]); }
    function line(x, y) { var p = P(x, y); g.lineTo(p[0], p[1]); }
    function curve(a, b, c, d, e, f) { var p1 = P(a, b), p2 = P(c, d), p3 = P(e, f); g.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); }

    g.save();
    g.beginPath();
    // crown -> forehead
    move(0.398, 0.108);
    curve(0.500, 0.096, 0.566, 0.150, 0.584, 0.232);
    // forehead -> brow
    curve(0.596, 0.278, 0.594, 0.310, 0.578, 0.330);
    // brow -> bridge
    curve(0.566, 0.345, 0.588, 0.352, 0.604, 0.374);
    // nose tip
    curve(0.622, 0.392, 0.620, 0.404, 0.601, 0.407);
    // under nose (philtrum)
    curve(0.590, 0.409, 0.586, 0.416, 0.590, 0.424);
    // upper lip
    curve(0.607, 0.429, 0.610, 0.437, 0.599, 0.443);
    // lower lip
    curve(0.592, 0.449, 0.594, 0.457, 0.601, 0.462);
    // chin crease
    curve(0.612, 0.470, 0.600, 0.481, 0.588, 0.487);
    // chin -> jaw
    curve(0.598, 0.503, 0.586, 0.528, 0.556, 0.548);
    // jaw -> neck
    curve(0.516, 0.570, 0.498, 0.602, 0.498, 0.648);
    // front of neck -> trapezius
    curve(0.498, 0.686, 0.534, 0.702, 0.586, 0.724);
    // shoulder
    curve(0.730, 0.786, 0.868, 0.836, 0.916, 1.02);
    line(0.064, 1.02);
    // far shoulder
    curve(0.108, 0.856, 0.238, 0.796, 0.344, 0.756);
    // back of neck
    curve(0.386, 0.738, 0.386, 0.700, 0.364, 0.658);
    curve(0.342, 0.614, 0.322, 0.556, 0.316, 0.496);
    // back of skull
    curve(0.304, 0.412, 0.280, 0.326, 0.300, 0.236);
    curve(0.320, 0.148, 0.352, 0.114, 0.398, 0.108);
    g.closePath();

    g.clip();

    // --- base light: front plane lit, back of skull falling away
    var base = g.createLinearGradient(0.24 * S, 0.10 * S, 0.74 * S, 0.92 * S);
    base.addColorStop(0, '#3a3b39');
    base.addColorStop(0.22, '#8d8880');
    base.addColorStop(0.46, '#b3ac9e');
    base.addColorStop(0.70, '#6d6a63');
    base.addColorStop(1, '#2b2d2e');
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);

    function glow(cx, cy, r, col, a) {
      var rg = g.createRadialGradient(cx * S, cy * S, 0, cx * S, cy * S, r * S);
      rg.addColorStop(0, 'rgba(' + col + ',' + a + ')');
      rg.addColorStop(0.55, 'rgba(' + col + ',' + (a * 0.42) + ')');
      rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg;
      g.fillRect((cx - r) * S, (cy - r) * S, r * 2 * S, r * 2 * S);
    }

    // forehead / temple / cheekbone / mouth mass
    glow(0.470, 0.262, 0.150, '246,241,229', 0.82);
    glow(0.512, 0.404, 0.105, '238,231,215', 0.55);
    glow(0.556, 0.492, 0.078, '228,219,202', 0.46);
    glow(0.404, 0.196, 0.150, '206,201,189', 0.24);

    // hair mass over the crown and back
    var hair = g.createLinearGradient(0.30 * S, 0.12 * S, 0.50 * S, 0.50 * S);
    hair.addColorStop(0, 'rgba(14,16,17,0.92)');
    hair.addColorStop(0.62, 'rgba(16,18,19,0.62)');
    hair.addColorStop(1, 'rgba(16,18,19,0)');
    g.fillStyle = hair;
    g.beginPath();
    g.moveTo(0.29 * S, 0.30 * S);
    g.bezierCurveTo(0.29 * S, 0.14 * S, 0.36 * S, 0.09 * S, 0.42 * S, 0.098 * S);
    g.bezierCurveTo(0.47 * S, 0.104 * S, 0.505 * S, 0.128 * S, 0.516 * S, 0.148 * S);
    g.bezierCurveTo(0.478 * S, 0.140 * S, 0.432 * S, 0.158 * S, 0.412 * S, 0.196 * S);
    g.bezierCurveTo(0.394 * S, 0.232 * S, 0.386 * S, 0.280 * S, 0.372 * S, 0.330 * S);
    g.bezierCurveTo(0.352 * S, 0.336 * S, 0.302 * S, 0.340 * S, 0.29 * S, 0.30 * S);
    g.closePath();
    g.fill();

    // eye socket: hollow under the brow, lid crease
    g.save();
    g.translate(0.498 * S, 0.334 * S);
    g.rotate(-0.10);
    var socket = g.createRadialGradient(0, 0, 0, 0, 0, 0.062 * S);
    socket.addColorStop(0, 'rgba(7,8,9,0.96)');
    socket.addColorStop(0.5, 'rgba(18,19,20,0.72)');
    socket.addColorStop(1, 'rgba(18,19,20,0)');
    g.fillStyle = socket;
    g.beginPath();
    g.ellipse(0, 0, 0.058 * S, 0.030 * S, 0, 0, Math.PI * 2);
    g.fill();

    // brow ridge catching light
    var brow = g.createLinearGradient(-0.02 * S, -0.030 * S, 0.02 * S, 0.006 * S);
    brow.addColorStop(0, 'rgba(250,245,232,0.34)');
    brow.addColorStop(1, 'rgba(250,245,232,0)');
    g.fillStyle = brow;
    g.beginPath();
    g.ellipse(0.004 * S, -0.030 * S, 0.048 * S, 0.013 * S, 0.03, 0, Math.PI * 2);
    g.fill();

    // lid line
    g.strokeStyle = 'rgba(10,11,12,0.55)';
    g.lineWidth = 0.004 * S;
    g.beginPath();
    g.moveTo(0.016 * S, -0.004 * S);
    g.quadraticCurveTo(0.038 * S, 0.010 * S, 0.050 * S, 0.002 * S);
    g.stroke();
    g.restore();

    // nose: bridge highlight, nostril shadow, tip
    glow(0.572, 0.352, 0.048, '250,245,232', 0.46);
    g.fillStyle = 'rgba(9,10,11,0.8)';
    g.beginPath();
    g.ellipse(0.583 * S, 0.406 * S, 0.020 * S, 0.009 * S, -0.12, 0, Math.PI * 2);
    g.fill();

    // mouth line + lower lip catch light
    g.strokeStyle = 'rgba(12,13,14,0.62)';
    g.lineWidth = 0.006 * S;
    g.beginPath();
    g.moveTo(0.560 * S, 0.444 * S);
    g.quadraticCurveTo(0.584 * S, 0.450 * S, 0.598 * S, 0.444 * S);
    g.stroke();
    g.strokeStyle = 'rgba(248,242,228,0.22)';
    g.lineWidth = 0.003 * S;
    g.beginPath();
    g.moveTo(0.580 * S, 0.456 * S);
    g.quadraticCurveTo(0.592 * S, 0.462 * S, 0.598 * S, 0.455 * S);
    g.stroke();

    // ear: small, seated behind the cheek
    g.save();
    g.translate(0.386 * S, 0.398 * S);
    g.rotate(0.10);
    var earGrad = g.createLinearGradient(-0.03 * S, -0.05 * S, 0.03 * S, 0.05 * S);
    earGrad.addColorStop(0, 'rgba(206,199,184,0.42)');
    earGrad.addColorStop(1, 'rgba(24,26,27,0.55)');
    g.fillStyle = earGrad;
    g.beginPath();
    g.ellipse(0, 0, 0.032 * S, 0.052 * S, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(236,228,212,0.26)';
    g.lineWidth = 0.004 * S;
    g.beginPath();
    g.arc(0.004 * S, -0.004 * S, 0.019 * S, -1.25, 1.5);
    g.stroke();
    g.restore();

    // jaw shadow under the cheekbone
    var jaw = g.createRadialGradient(0.560 * S, 0.548 * S, 0, 0.560 * S, 0.548 * S, 0.135 * S);
    jaw.addColorStop(0, 'rgba(9,10,11,0.66)');
    jaw.addColorStop(1, 'rgba(9,10,11,0)');
    g.fillStyle = jaw;
    g.fillRect(0.42 * S, 0.40 * S, 0.30 * S, 0.34 * S);

    // neck: darker as it recedes behind the jaw
    var neck = g.createLinearGradient(0.34 * S, 0.60 * S, 0.56 * S, 0.76 * S);
    neck.addColorStop(0, 'rgba(8,9,10,0.85)');
    neck.addColorStop(0.55, 'rgba(40,41,41,0.55)');
    neck.addColorStop(1, 'rgba(120,115,105,0.18)');
    g.fillStyle = neck;
    g.fillRect(0.30 * S, 0.56 * S, 0.34 * S, 0.24 * S);

    // chest / shoulder mass
    var chest = g.createLinearGradient(0.30 * S, 0.72 * S, 0.78 * S, 1.02 * S);
    chest.addColorStop(0, 'rgba(198,192,178,0.26)');
    chest.addColorStop(0.35, 'rgba(120,117,109,0.16)');
    chest.addColorStop(1, 'rgba(4,5,6,0.72)');
    g.fillStyle = chest;
    g.fillRect(0, 0.70 * S, S, 0.34 * S);

    // clavicle hint
    g.strokeStyle = 'rgba(240,233,218,0.13)';
    g.lineWidth = 0.006 * S;
    g.beginPath();
    g.moveTo(0.330 * S, 0.800 * S);
    g.quadraticCurveTo(0.430 * S, 0.782 * S, 0.516 * S, 0.796 * S);
    g.stroke();

    // rim light riding the front contour
    g.save();
    g.strokeStyle = 'rgba(252,246,230,0.5)';
    g.lineWidth = 0.011 * S;
    g.shadowColor = 'rgba(244,239,224,0.75)';
    g.shadowBlur = 0.018 * S;
    g.beginPath();
    g.moveTo(0.398 * S, 0.108 * S);
    g.bezierCurveTo(0.500 * S, 0.096 * S, 0.566 * S, 0.150 * S, 0.584 * S, 0.232 * S);
    g.bezierCurveTo(0.596 * S, 0.278 * S, 0.594 * S, 0.310 * S, 0.578 * S, 0.330 * S);
    g.stroke();
    g.restore();

    g.restore();
  }

  /* =========================================================
     2 · SAMPLE THE PROFILE INTO A POINT CLOUD
     ========================================================= */
  function distField(mask, w, h) {
    var d = new Float32Array(w * h);
    var BIG = 1e6, i, x, y;
    for (i = 0; i < w * h; i++) d[i] = mask[i] ? BIG : 0;

    var A = 1, B = 1.4142;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (d[i] === 0) continue;
        var v = d[i];
        if (x > 0) v = Math.min(v, d[i - 1] + A);
        if (y > 0) {
          v = Math.min(v, d[i - w] + A);
          if (x > 0) v = Math.min(v, d[i - w - 1] + B);
          if (x < w - 1) v = Math.min(v, d[i - w + 1] + B);
        }
        d[i] = v;
      }
    }
    for (y = h - 1; y >= 0; y--) {
      for (x = w - 1; x >= 0; x--) {
        i = y * w + x;
        if (d[i] === 0) continue;
        var u = d[i];
        if (x < w - 1) u = Math.min(u, d[i + 1] + A);
        if (y < h - 1) {
          u = Math.min(u, d[i + w] + A);
          if (x < w - 1) u = Math.min(u, d[i + w + 1] + B);
          if (x > 0) u = Math.min(u, d[i + w - 1] + B);
        }
        d[i] = u;
      }
    }
    return d;
  }

  function buildCloud() {
    var S = REF;
    var off = document.createElement('canvas');
    off.width = S; off.height = S;
    var g = off.getContext('2d');
    drawProfile(g, S);

    var img = g.getImageData(0, 0, S, S);
    var px = img.data;
    var n = S * S;
    var mask = new Uint8Array(n);
    var lum = new Float32Array(n);
    var i;
    for (i = 0; i < n; i++) {
      var o = i * 4;
      var L = (px[o] * 0.299 + px[o + 1] * 0.587 + px[o + 2] * 0.114) / 255;
      lum[i] = L;
      if (L > 0.035) mask[i] = 1;
    }

    var d = distField(mask, S, S);
    var dmax = 1;
    for (i = 0; i < n; i++) if (d[i] > dmax && d[i] < 1e6) dmax = d[i];
    for (i = 0; i < n; i++) if (d[i] >= 1e6) d[i] = 0;

    var pts = [];
    var stride = 3;
    var BULGE = 0.40;
    var pick = coarse ? 0.55 : 1;

    for (var y = 1; y < S - 1; y += stride) {
      for (var x = 1; x < S - 1; x += stride) {
        i = y * S + x;
        if (!mask[i]) continue;
        var tone = lum[i];
        // density follows brightness — dark areas stay sparse
        var prob = (0.16 + 0.9 * Math.pow(tone, 1.45)) * pick;
        if (Math.random() > prob) continue;

        var dd = d[i] / dmax;
        var z = Math.pow(dd, 0.62) * BULGE;

        // surface normal from the depth field
        var gx = (d[i + 1] - d[i - 1]) / (2 * stride) * 0.10;
        var gy = (d[i + S] - d[i - S]) / (2 * stride) * 0.10;
        var nx = -gx, ny = -gy, nz = 1;
        var ln = Math.sqrt(nx * nx + ny * ny + nz * nz);

        // sub-cell jitter keeps the grain from reading as a grid
        var jx = rand(-1, 1) * stride * 0.55 / S * 2;
        var jy = rand(-1, 1) * stride * 0.55 / S * 2;

        pts.push({
          x: (x / S) * 2 - 1 + 0.052 + jx,
          y: ((y / S) * 2 - 1) * 1.0 + 0.028 + jy,
          z: z,
          nx: nx / ln, ny: ny / ln, nz: nz / ln,
          tone: tone,
          dd: dd,
          sz: tone > 0.78 ? 2 : tone > 0.42 ? 1 : 0,
          ox: rand(-1, 1),
          oy: rand(-1, 1),
          oz: rand(-1, 1),
          jitter: rand(0, Math.PI * 2)
        });
      }
    }

    // Painter's order: far points first.
    pts.sort(function (a, b) { return a.z - b.z; });
    points = pts;
  }

  /* =========================================================
     3 · DUST
     ========================================================= */
  function buildDust() {
    dust = [];
    var count = coarse ? 130 : 300;
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var r = rand(0.5, 1.9);
      dust.push({
        x: Math.cos(a) * r,
        y: rand(-1.05, 1.05),
        z: Math.sin(a) * r * 0.8,
        tone: Math.random() < 0.07 ? 1 : 0.2 + Math.random() * 0.4,
        speed: rand(0.06, 0.3),
        seed: Math.random() * 6.28
      });
    }
  }

  /* =========================================================
     4 · SIZE
     ========================================================= */
  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    imgData = ctx.createImageData(canvas.width, canvas.height);
    buf = imgData.data;
    if (!points) {
      buildCloud();
      buildDust();
    }
    if (!running) render();
  }

  /* =========================================================
     5 · RENDER
     ========================================================= */
  function plot(cx, cy, r, g, b, a, size) {
    var cw = canvas.width, ch = canvas.height;
    for (var yy = 0; yy < size; yy++) {
      var y = cy + yy;
      if (y < 0 || y >= ch) continue;
      for (var xx = 0; xx < size; xx++) {
        var x = cx + xx;
        if (x < 0 || x >= cw) continue;
        var idx = (y * cw + x) * 4;
        buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = a;
      }
    }
  }

  function render() {
    if (!buf || !points) return;

    var now = performance.now();
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tSec += dt;

    look.yaw += (look.ty - look.yaw) * 0.06;
    look.pitch += (look.tp - look.pitch) * 0.06;

    var idleYaw = 0, idlePitch = 0;
    if (!reduced && (!pointer.active || coarse)) {
      idleYaw = Math.sin(tSec * 0.21) * 0.14;
      idlePitch = Math.sin(tSec * 0.16 + 1.3) * 0.028;
    }

    var yaw = look.yaw + idleYaw;
    var pitch = look.pitch + idlePitch;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);

    buf.fill(0);

    var unit = Math.min(W * 0.53, H * 0.53);
    var ox = W * 0.5;
    var oy = H * 0.53;
    var perspK = 3.4;

    var intro = reduced ? 1 : easeOut(clamp((now - startedAt) / 1650, 0, 1));
    var dprSize = DPR > 1.18 ? 2 : 1;

    // scan sweep: a soft band rolling down the sculpture
    var sweepY = reduced ? -9 : ((tSec * 0.111) % 1.7) - 0.45;
    var lightX = -0.42, lightY = -0.48, lightZ = 0.77;

    /* --- dust --- */
    for (var di = 0; di < dust.length; di++) {
      var dp = dust[di];
      var dy = dp.y + Math.sin(tSec * dp.speed + dp.seed) * 0.06;
      var dx1 = dp.x * cy + dp.z * sy;
      var dz1 = -dp.x * sy + dp.z * cy;
      var dy1 = dy * cp - dz1 * sp;
      var dz2 = dy * sp + dz1 * cp;
      var dpp = perspK / (perspK + dz2 * 0.9);
      var dxs = ox + dx1 * unit * dpp;
      var dys = oy + dy1 * unit * dpp;
      if (dxs < 0 || dxs > W || dys < 0 || dys > H) continue;
      var da = Math.round(clamp(10 + dp.tone * 46, 0, 90) * intro);
      if (da < 4) continue;
      if (dp.tone > 0.9) plot(Math.round(dxs * DPR), Math.round(dys * DPR), 214, 255, 88, da, 1);
      else plot(Math.round(dxs * DPR), Math.round(dys * DPR), 190, 190, 186, da, 1);
    }

    /* --- the bust --- */
    for (var i = 0; i < points.length; i++) {
      var q = points[i];

      var x1 = q.x * cy + q.z * sy;
      var z1 = -q.x * sy + q.z * cy;
      var y1 = q.y * cp - z1 * sp;
      var z2 = q.y * sp + z1 * cp;

      var persp = perspK / (perspK - z2 * 0.85);
      var sx = ox + x1 * unit * persp;
      var syy = oy + y1 * unit * persp;

      if (intro < 1) {
        var k = 1 - intro;
        sx += q.ox * W * 0.5 * k;
        syy += q.oy * H * 0.42 * k;
      }

      var boost = 0;
      if (pointer.active && !coarse) {
        var pdx = sx - pointer.x;
        var pdy = syy - pointer.y;
        var pd = Math.sqrt(pdx * pdx + pdy * pdy);
        if (pd < 92 && pd > 0.05) {
          var f = 1 - pd / 92;
          var push = f * f * 15;
          sx += (pdx / pd) * push;
          syy += (pdy / pd) * push;
          boost = f * 46;
        }
      }

      if (sx < -4 || sx > W + 4 || syy < -4 || syy > H + 4) continue;

      // rotate the normal with the same transform
      var nx1 = q.nx * cy + q.nz * sy;
      var nz1 = -q.nx * sy + q.nz * cy;
      var ny1 = q.ny * cp - nz1 * sp;
      var nz2 = q.ny * sp + nz1 * cp;

      var lambert = nx1 * lightX + ny1 * lightY + nz2 * lightZ;
      lambert = lambert > 0 ? lambert : 0;

      var rim = 1 - Math.abs(nz2);
      rim = rim * rim * rim;

      // baked tone carries the drawing; lambert adds the 3D read
      var shade = 0.30 + 0.85 * (lambert * 0.55 + q.tone * 0.62);
      shade = clamp(shade, 0.10, 1.35);

      // scan sweep lifts a band of points
      var band = 1 - Math.min(1, Math.abs(q.y * 0.96 - sweepY) / 0.30);
      band = band > 0 ? Math.pow(band, 2.2) : 0;
      shade += band * 0.85;

      var accent = (q.tone > 0.86 && (i % 23 === 0 || band > 0.55)) || boost > 26;

      var r, g, b, a;
      if (accent) {
        r = 206 + band * 30; g = 246; b = 92 + boost * 0.6;
      } else {
        r = 232 * shade + boost; g = 229 * shade + boost; b = 219 * shade + boost * 0.85;
      }
      if (r > 255) r = 255;
      if (g > 255) g = 255;
      if (b > 255) b = 255;
      if (r < 6) r = 6;
      if (g < 6) g = 6;
      if (b < 6) b = 6;

      var alpha = clamp((0.42 + 0.58 * Math.min(1, shade)) * 255 * (0.2 + intro * 0.8), 0, 255) | 0;
      if (alpha < 8) continue;

      var sz = dprSize + (q.sz > 0 && shade > 0.85 ? 1 : 0);
      plot(Math.round(sx * DPR), Math.round(syy * DPR), r | 0, g | 0, b | 0, alpha, sz);
    }

    ctx.putImageData(imgData, 0, 0);
    if (running) requestAnimationFrame(render);
  }

  /* =========================================================
     6 · LOOP
     ========================================================= */
  function start() {
    if (running || reduced) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(render);
  }
  function stop() { running = false; }

  /* =========================================================
     7 · INPUT
     ========================================================= */
  if (!reduced && !coarse) {
    canvas.addEventListener('pointermove', function (e) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      var nx = pointer.x / Math.max(1, rect.width) - 0.5;
      var ny = pointer.y / Math.max(1, rect.height) - 0.5;
      look.ty = -0.18 + nx * 0.66;
      look.tp = 0.02 + ny * 0.28;
    });
    canvas.addEventListener('pointerleave', function () {
      pointer.active = false;
      pointer.x = -999; pointer.y = -999;
      look.ty = -0.18;
      look.tp = 0.02;
    });
  }

  /* =========================================================
     8 · LIFECYCLE
     ========================================================= */
  var resizeTick = false;
  function onResize() {
    if (resizeTick) return;
    resizeTick = true;
    requestAnimationFrame(function () {
      resizeTick = false;
      resize();
    });
  }
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible = entry.isIntersecting;
        if (visible) start();
        else stop();
      });
    }, { threshold: 0.02 });
    io.observe(canvas);
  } else {
    visible = true;
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (visible) start();
  });

  startedAt = performance.now();
  resize();

  if (reduced) render();
  else start();

  window.__portrait = { redraw: render, cloud: function () { return points ? points.length : 0; } };
})();
