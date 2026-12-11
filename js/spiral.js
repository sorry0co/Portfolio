/* =========================================================
   SPIRAL GALLERY
   A 3D helix of project panels. Drag it, click a panel, use
   the arrows. On small screens it becomes a native scroll-snap
   track — no 3D, no drag fighting the page.
   ========================================================= */
(function () {
  'use strict';

  var data = window.__PORTFOLIO__;
  if (!data) return;

  var projects = data.projects;
  var n = projects.length;
  if (!n) return;

  var spiral = document.getElementById('spiral');
  var stage = document.getElementById('spiral-stage');
  var info = document.querySelector('.work__info');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.spiral-card'));
  var ticks = Array.prototype.slice.call(document.querySelectorAll('#work-ticks button'));
  var titleEl = document.getElementById('work-title');
  var subEl = document.getElementById('work-sub');
  var descEl = document.getElementById('work-desc');
  var tagsEl = document.getElementById('work-tags');
  var metaEl = document.getElementById('work-meta');
  var indexEl = document.getElementById('work-index');
  var openEl = document.getElementById('work-open');
  var newTabEl = document.getElementById('work-newtab');
  var prevBtn = document.getElementById('work-prev');
  var nextBtn = document.getElementById('work-next');

  if (!spiral || !stage || !cards.length) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mq = window.matchMedia('(max-width: 720px)');
  var mode = mq.matches ? 'flat' : 'helix';

  var STEP = (52 * Math.PI) / 180;
  var active = 0;
  var activeFloat = 0;
  var target = 0;
  var dragging = false;
  var dragStartX = 0;
  var dragStartTarget = 0;
  var moved = 0;
  var suppressClick = false;
  var R = 240;
  var YSPACE = 112;
  var visible = false;
  var started = false;
  var intro = reduced ? 1 : 0;
  var running = false;
  var lastT = performance.now();
  var t = 0;
  var raf = null;
  var lastActive = -1;

  function mod(v, m) { return ((v % m) + m) % m; }
  function wrap(v) {
    var m = mod(v + n / 2, n) - n / 2;
    return m;
  }

  function measure() {
    R = Math.min(272, Math.max(185, stage.clientWidth * 0.31));
    YSPACE = Math.min(124, Math.max(86, stage.clientHeight * 0.17));
  }

  /* ---------- Project information ---------- */
  function updateInfo(i, animate) {
    var p = projects[mod(i, n)];
    if (titleEl) titleEl.textContent = p.name;
    if (subEl) subEl.textContent = p.subtitle;
    if (descEl) descEl.textContent = p.desc;
    if (metaEl) metaEl.textContent = p.meta;
    if (indexEl) indexEl.textContent = p.index;
    if (tagsEl) {
      tagsEl.innerHTML = '';
      p.tech.forEach(function (tech) {
        var li = document.createElement('li');
        li.textContent = tech;
        tagsEl.appendChild(li);
      });
    }
    if (openEl) openEl.href = p.url;
    if (newTabEl) newTabEl.href = p.url;

    ticks.forEach(function (b, bi) {
      var on = bi === mod(i, n);
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    cards.forEach(function (c, ci) {
      c.classList.toggle('is-active', ci === mod(i, n));
    });

    if (animate && info) {
      info.classList.remove('is-switched');
      void info.offsetWidth;
      info.classList.add('is-switched');
    }

    if (animate && mode === 'helix' && window.__ditherBurst) {
      window.__ditherBurst(stage);
    }
  }

  function setIndex(i, animate) {
    i = mod(i, n);
    active = i;
    var current = Math.round(target);
    var desired = i + n * Math.round((current - i) / n);
    target = desired;
    if (reduced) {
      activeFloat = target;
      layout();
    }
    updateInfo(i, animate);
  }

  /* ---------- Layout ---------- */
  function layout() {
    if (mode === 'flat') {
      cards.forEach(function (c, i) {
        c.style.transform = '';
        c.style.opacity = '';
        c.style.zIndex = '';
        c.style.pointerEvents = '';
      });
      return;
    }

    var current = Math.round(activeFloat);
    active = mod(current, n);

    cards.forEach(function (card, i) {
      var slot = wrap(i - activeFloat);
      var angle = slot * STEP;
      var x = Math.sin(angle) * R;
      var z = Math.cos(angle) * R;
      var y = -slot * YSPACE;
      var bob = reduced ? 0 : Math.sin(t * 0.75 + i * 1.4) * 2.2;
      var rotY = slot * 34;
      var rz = slot * -1.1;
      var op = Math.max(0, 1 - Math.abs(slot) * 0.46) * intro;

      card.style.transform =
        'translate(-50%,-50%) translate3d(' +
        x.toFixed(2) + 'px,' + (y + bob).toFixed(2) + 'px,' + z.toFixed(2) + 'px) ' +
        'rotateY(' + rotY.toFixed(2) + 'deg) rotateZ(' + rz.toFixed(2) + 'deg)';
      card.style.opacity = op.toFixed(3);
      card.style.zIndex = String(100 - Math.round(Math.abs(slot) * 10));
      card.style.pointerEvents = op > 0.12 ? 'auto' : 'none';
    });

    if (active !== lastActive) {
      var changed = lastActive !== -1;
      lastActive = active;
      updateInfo(active, changed && !dragging);
    }
  }

  /* ---------- Animation ---------- */
  function loop(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    t += dt;

    if (mode === 'helix') {
      intro += (1 - intro) * 0.035;
      if (!dragging) {
        activeFloat += (target - activeFloat) * (reduced ? 1 : 0.12);
        if (Math.abs(target - activeFloat) < 0.001) activeFloat = target;
      } else {
        activeFloat += (target - activeFloat) * 0.35;
      }
      layout();
      raf = requestAnimationFrame(loop);
    } else {
      running = false;
      raf = null;
    }
  }

  function start() {
    if (running) return;
    running = true;
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  /* ---------- Interaction ---------- */
  stage.addEventListener('pointerdown', function (e) {
    if (mode !== 'helix' || e.button !== 0) return;
    // Don't start a drag on the arrow keys / controls that sit outside.
    dragging = true;
    moved = 0;
    suppressClick = false;
    dragStartX = e.clientX;
    dragStartTarget = target;
    stage.classList.add('is-dragging');
    if (stage.setPointerCapture) {
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });

  window.addEventListener('pointermove', function (e) {
    if (!dragging || mode !== 'helix') return;
    var dx = e.clientX - dragStartX;
    moved = Math.max(moved, Math.abs(dx));
    target = dragStartTarget - dx / 260;
    if (moved > 6) suppressClick = true;
  }, { passive: true });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    target = Math.round(target);
    active = mod(Math.round(target), n);
    updateInfo(active, true);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  stage.addEventListener('pointerleave', function () {
    if (dragging) endDrag();
  });

  cards.forEach(function (card, i) {
    card.addEventListener('click', function (e) {
      if (mode === 'flat') return; // normal navigation
      if (suppressClick) {
        e.preventDefault();
        suppressClick = false;
        return;
      }
      if (i !== active) {
        e.preventDefault();
        setIndex(i, true);
      }
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });

  function scrollToCard(i) {
    var card = cards[mod(i, n)];
    if (!card) return;
    spiral.scrollTo({
      left: card.offsetLeft - (spiral.clientWidth - card.offsetWidth) / 2,
      behavior: reduced ? 'auto' : 'smooth'
    });
  }

  function go(delta) {
    var next = active + delta;
    if (mode === 'flat') scrollToCard(mod(next, n));
    setIndex(next, true);
  }

  ticks.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = parseInt(b.dataset.index, 10);
      if (mode === 'flat') scrollToCard(i);
      setIndex(i, true);
    });
  });

  stage.setAttribute('tabindex', '0');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Project spiral — use the left and right arrow keys to move between projects');
  stage.addEventListener('keydown', function (e) {
    if (mode !== 'helix') return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); setIndex(active - 1, true); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setIndex(active + 1, true); }
  });

  /* ---------- Mobile track sync ---------- */
  var scrollTick = false;
  function syncFlat() {
    scrollTick = false;
    if (mode !== 'flat') return;
    var center = spiral.scrollLeft + spiral.clientWidth / 2;
    var best = 0, bestDist = Infinity;
    cards.forEach(function (c, i) {
      var mid = c.offsetLeft + c.offsetWidth / 2;
      var d = Math.abs(mid - center);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    if (best !== lastActive) {
      lastActive = best;
      active = best;
      updateInfo(best, false);
    }
  }
  spiral.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(syncFlat);
  }, { passive: true });

  /* ---------- Mode switching ---------- */
  function applyMode() {
    var next = mq.matches ? 'flat' : 'helix';
    if (next === mode) return;
    mode = next;
    if (mode === 'flat') {
      stop();
      lastActive = -1;
      layout();
      requestAnimationFrame(syncFlat);
    } else {
      activeFloat = target = active;
      measure();
      intro = 1;
      layout();
      start();
    }
  }

  measure();
  layout();

  var stageObs = null;
  if ('IntersectionObserver' in window) {
    stageObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible = entry.isIntersecting;
        if (visible) {
          if (!started) {
            started = true;
            intro = reduced ? 1 : 0;
          }
          start();
        } else {
          stop();
        }
      });
    }, { threshold: 0.08 });
    stageObs.observe(stage);
  } else {
    visible = true;
    started = true;
    start();
  }

  if (mode === 'flat') {
    // flat track needs no render loop
    requestAnimationFrame(syncFlat);
  }

  if (mq.addEventListener) mq.addEventListener('change', applyMode);
  else if (mq.addListener) mq.addListener(applyMode);

  var resizeTick = false;
  window.addEventListener('resize', function () {
    if (resizeTick) return;
    resizeTick = true;
    requestAnimationFrame(function () {
      resizeTick = false;
      measure();
      if (mode === 'flat') layout();
      if (!running && mode === 'helix') layout();
    });
  }, { passive: true });

  // Keep the info panel in sync if the page opens at an anchor.
  updateInfo(0, false);
})();
