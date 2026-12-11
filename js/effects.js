/* =========================================================
   EFFECTS
   3D parallax · liquid distortion · dither transitions
   Plus the small stuff: reveals, counters, progress.
   Every effect is optional and degrades to readable content.
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* =========================================================
     1 · REVEALS
     ========================================================= */
  var revealEls = $$('.reveal');

  function revealAll() {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (reduced || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.05 });
    revealEls.forEach(function (el) { revealObs.observe(el); });
    setTimeout(revealAll, 6000);
  }

  /* =========================================================
     2 · COUNTERS
     ========================================================= */
  var counters = $$('[data-count]');
  function countUp(el) {
    var to = parseInt(el.dataset.count, 10) || 0;
    var start = performance.now();
    function frame(now) {
      var p = clamp((now - start) / 1100, 0, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * eased)).padStart(2, '0');
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = String(to).padStart(2, '0');
    }
    if (reduced) { el.textContent = String(to).padStart(2, '0'); return; }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window && !reduced) {
    var countObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countUp(entry.target);
        countObs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countObs.observe(el); });
  } else {
    counters.forEach(function (el) { el.textContent = String(parseInt(el.dataset.count, 10) || 0).padStart(2, '0'); });
  }

  /* =========================================================
     3 · 3D PARALLAX
     Mouse moves elements at different depths, scroll offsets
     them at different speeds.
     ========================================================= */
  var parallax = $$('[data-parallax]').map(function (el) {
    return {
      el: el,
      depth: parseFloat(el.dataset.depth) || 8,
      speed: parseFloat(el.dataset.speed) || 0,
      top: 0,
      h: 0
    };
  });

  var px = 0, py = 0, pTargetX = 0, pTargetY = 0;
  var scrollY = window.pageYOffset || 0;
  var pTick = false;

  function measureParallax() {
    parallax.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      it.top = r.top + (window.pageYOffset || 0);
      it.h = r.height;
    });
  }

  function paintParallax() {
    var scrollDrift = 0;
    for (var i = 0; i < parallax.length; i++) {
      var it = parallax[i];
      if (it.speed) scrollDrift = -(scrollY - it.top + it.h * 0.5) * it.speed;
      else scrollDrift = 0;
      var x = px * it.depth;
      var y = py * it.depth + scrollDrift;
      it.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
    }
    pTick = false;
    if (Math.abs(px - pTargetX) > 0.05 || Math.abs(py - pTargetY) > 0.05) {
      px += (pTargetX - px) * 0.085;
      py += (pTargetY - py) * 0.085;
      requestTick();
    }
  }

  function requestTick() {
    if (pTick) return;
    pTick = true;
    requestAnimationFrame(paintParallax);
  }

  if (!reduced && parallax.length) {
    measureParallax();
    window.addEventListener('load', measureParallax);
    window.addEventListener('resize', measureParallax, { passive: true });

    if (fine) {
      window.addEventListener('pointermove', function (e) {
        pTargetX = (e.clientX / window.innerWidth - 0.5) * 2;
        pTargetY = (e.clientY / window.innerHeight - 0.5) * 2;
        requestTick();
      }, { passive: true });
    }

    window.addEventListener('scroll', function () {
      scrollY = window.pageYOffset || root.scrollTop;
      requestTick();
    }, { passive: true });

    requestTick();
  } else {
    parallax.forEach(function (it) { it.el.style.transform = ''; });
  }

  /* =========================================================
     4 · LIQUID DISTORTION
     An SVG turbulence + displacement filter, animated only
     while one image is hovered. Desktop only.
     ========================================================= */
  var noiseEl = document.getElementById('liquid-noise');
  var dispEl = document.getElementById('liquid-displace');
  var liquid = {
    el: null,
    val: 0,
    target: 0,
    raf: null,
    last: 0
  };

  function liquidFrame(now) {
    var dt = Math.min(0.05, (now - liquid.last) / 1000);
    liquid.last = now;
    var speed = liquid.target > 0 ? 0.10 : 0.16;
    liquid.val += (liquid.target - liquid.val) * speed;

    if (dispEl) dispEl.setAttribute('scale', liquid.val.toFixed(2));
    if (noiseEl && liquid.target > 0) {
      var f = 0.0075 + Math.sin(now * 0.0011) * 0.0033 + liquid.val * 0.00028;
      noiseEl.setAttribute('baseFrequency', f.toFixed(4) + ' ' + (f * 1.45).toFixed(4));
    }

    if (liquid.target === 0 && liquid.val < 0.6) {
      liquid.val = 0;
      if (dispEl) dispEl.setAttribute('scale', '0');
      if (liquid.el) liquid.el.style.filter = '';
      liquid.el = null;
      liquid.raf = null;
      return;
    }
    liquid.raf = requestAnimationFrame(liquidFrame);
  }

  function startLiquid(img, baseFilter) {
    if (reduced || coarse || !dispEl) return;
    if (liquid.el && liquid.el !== img) {
      liquid.el.style.filter = '';
    }
    liquid.el = img;
    liquid.target = 32;
    img.style.filter = 'url(#liquid) ' + baseFilter;
    if (!liquid.raf) {
      liquid.last = performance.now();
      liquid.raf = requestAnimationFrame(liquidFrame);
    }
  }

  function stopLiquid() {
    liquid.target = 0;
    if (!liquid.raf) {
      if (liquid.el) liquid.el.style.filter = '';
      liquid.el = null;
    }
  }

  // About plate
  $$('[data-liquid]').forEach(function (host) {
    var img = host.querySelector('img');
    if (!img) return;
    host.addEventListener('pointerenter', function () {
      startLiquid(img, 'contrast(1.05) brightness(.9)');
    });
    host.addEventListener('pointerleave', stopLiquid);
    host.addEventListener('focusin', function () {
      startLiquid(img, 'contrast(1.05) brightness(.9)');
    });
    host.addEventListener('focusout', stopLiquid);
  });

  // Project covers
  $$('.spiral-card').forEach(function (card) {
    var img = card.querySelector('.spiral-card__img');
    if (!img) return;
    card.addEventListener('pointerenter', function () {
      if (!card.classList.contains('is-active') || window.matchMedia('(max-width: 720px)').matches) return;
      startLiquid(img, 'saturate(.95) contrast(1.06) brightness(.9)');
    });
    card.addEventListener('pointerleave', stopLiquid);
  });

  /* =========================================================
     5 · DITHER
     A hard-edged Bayer pixel dissolve for page entry and a
     pixel burst when the spiral changes project.
     ========================================================= */
  function ditherBurst(target) {
    if (reduced || coarse || !target) return;
    var canvas = target.querySelector('.dither');
    if (!canvas) return;
    var rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    canvas.width = Math.round(rect.width);
    canvas.height = Math.round(rect.height);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var parts = [];
    var count = 620;
    var cx = rect.width * 0.5;
    var cy = rect.height * 0.5;

    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = Math.random() * 2 + 0.6;
      parts.push({
        x: cx + (Math.random() - 0.5) * rect.width * 0.55,
        y: cy + (Math.random() - 0.5) * rect.height * 0.55,
        vx: Math.cos(a) * sp * 70,
        vy: Math.sin(a) * sp * 70,
        life: 0.45 + Math.random() * 0.45,
        age: 0,
        size: Math.random() < 0.6 ? 2 : 3,
        acid: Math.random() < 0.16
      });
    }

    var start = performance.now();
    var last = start;

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;

      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        if (p.age < p.life) {
          alive = true;
          p.age += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.985;
          p.vy *= 0.985;
          var left = 1 - p.age / p.life;
          if (left <= 0) continue;
          // quantise to a coarse pixel grid for a true dithered look
          var qx = Math.round(p.x / 2) * 2;
          var qy = Math.round(p.y / 2) * 2;
          ctx.fillStyle = p.acid
            ? 'rgba(215,255,79,' + (left * 0.9).toFixed(2) + ')'
            : 'rgba(237,234,227,' + (left * 0.6).toFixed(2) + ')';
          ctx.fillRect(qx, qy, p.size, p.size);
        }
      }

      if (alive && now - start < 1600) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }
  window.__ditherBurst = ditherBurst;

  function introDither() {
    if (reduced) return;
    var cell = 9;
    var w = Math.ceil(window.innerWidth / cell);
    var h = Math.ceil(window.innerHeight / cell);
    if (w * h > 60000) { cell = 12; w = Math.ceil(window.innerWidth / cell); h = Math.ceil(window.innerHeight / cell); }

    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none;' +
      'image-rendering:pixelated;background:transparent';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    if (!ctx) { cv.remove(); return; }
    var img = ctx.createImageData(w, h);
    var buf = img.data;

    // ordered 8x8 Bayer matrix, normalised
    var bayer = [
      0,32,8,40,2,34,10,42, 48,16,56,24,50,18,58,26,
      12,44,4,36,14,46,6,38, 60,28,52,20,62,30,54,22,
      3,35,11,43,1,33,9,41, 51,19,59,27,49,17,57,25,
      15,47,7,39,13,45,5,37, 63,31,55,23,61,29,53,21
    ];

    var start = performance.now();
    var dur = 820;
    var mx = w * 0.5, my = h * 0.5;
    var maxD = Math.sqrt(mx * mx + my * my);

    function frame(now) {
      var p = clamp((now - start) / dur, 0, 1);
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var i = (y * w + x) * 4;
          var b = bayer[(y & 7) * 8 + (x & 7)] / 64;
          var dx = x - mx, dy = y - my;
          var radial = Math.sqrt(dx * dx + dy * dy) / maxD;
          var threshold = 0.10 + b * 0.78 + (1 - radial) * 0.14;
          var on = p < threshold;
          buf[i] = 8; buf[i + 1] = 9; buf[i + 2] = 11;
          buf[i + 3] = on ? 255 : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (p < 1) requestAnimationFrame(frame);
      else {
        cv.style.transition = 'opacity .25s';
        cv.style.opacity = '0';
        setTimeout(function () { cv.remove(); }, 260);
      }
    }
    requestAnimationFrame(frame);
  }

  /* =========================================================
     6 · MISC
     ========================================================= */
  if (!reduced) introDither();

  // Mark missing cover art so the layout never collapses.
  $$('.spiral-card__img').forEach(function (img) {
    img.addEventListener('error', function () {
      var media = img.closest('.spiral-card__media');
      if (media) media.classList.add('is-missing');
    });
  });

  // Keep parallax positions honest after images/fonts settle.
  window.addEventListener('load', function () {
    measureParallax();
    requestTick();
  });
})();
