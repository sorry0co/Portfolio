/* =========================================================
   MAIN — content rendering, navigation, contact, small UI.
   Content lives in js/data.js. Effects live in effects.js.
   ========================================================= */
(function () {
  'use strict';

  var S = window.SITE;
  var root = document.documentElement;
  root.classList.add('js');

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function pad(n) { return String(n).padStart(2, '0'); }

  if (!S) return;
  var P = S.profile;

  /* ---------- Profile + links ---------- */
  $$('[data-profile]').forEach(function (el) {
    var v = P[el.dataset.profile];
    if (v != null && v !== '') el.textContent = v;
  });

  $$('[data-href]').forEach(function (el) {
    var k = el.dataset.href;
    var digits = (P.phone || '').replace(/[^\d]/g, '');
    if (k === 'email') el.href = 'mailto:' + P.email;
    else if (k === 'phone') el.href = 'tel:' + (P.phone || '').replace(/\s/g, '');
    else if (k === 'whatsapp') el.href = 'https://wa.me/' + digits;
  });

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var social = $('#social');
  if (social) {
    [['GitHub', P.github], ['LinkedIn', P.linkedin]].forEach(function (pair) {
      if (!pair[1]) return;
      var a = document.createElement('a');
      a.href = pair[1];
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = pair[0];
      social.appendChild(a);
    });
    if (!social.children.length) social.remove();
  }

  /* ---------- Skills ---------- */
  var skillsRoot = $('#skills-list');
  if (skillsRoot) {
    S.skills.forEach(function (s, i) {
      var row = document.createElement('article');
      row.className = 'skill reveal';
      row.style.setProperty('--d', (i * 0.06) + 's');
      row.innerHTML =
        '<span class="skill__num">' + pad(i + 1) + '</span>' +
        '<h3 class="skill__name">' + s.name + '</h3>' +
        '<div class="skill__level"><span>' + s.level + '</span>' +
          '<span class="skill__meter" aria-hidden="true"><i style="--pct:' + (s.rating / 100) + ';--d:' + (0.15 + i * 0.08) + 's"></i></span>' +
        '</div>' +
        '<p class="skill__note">' + s.note + '</p>';
      skillsRoot.appendChild(row);
    });
  }

  /* ---------- Project cards + ticks ---------- */
  var spiral = $('#spiral');
  var ticks = $('#work-ticks');
  if (spiral) {
    S.projects.forEach(function (p, i) {
      var card = document.createElement('article');
      card.className = 'spiral-card' + (i === 0 ? ' is-active' : '');
      card.dataset.index = i;
      card.innerHTML =
        '<a class="spiral-card__link" href="' + p.url + '" aria-label="' + p.name + ' — ' + p.type + '">' +
          '<span class="spiral-card__media">' +
            '<img class="spiral-card__img" src="' + p.cover + '" alt="' + p.name + ' — ' + p.subtitle + ' preview" ' +
              'loading="' + (i === 0 ? 'eager' : 'lazy') + '" decoding="async">' +
            '<span class="spiral-card__num">' + p.index + '</span>' +
            '<span class="spiral-card__type"><span>' + p.type + '</span>' +
              '<span class="spiral-card__open">Open <span aria-hidden="true">↗</span></span></span>' +
          '</span>' +
        '</a>' +
        '<span class="spiral-card__shadow" aria-hidden="true"></span>';
      spiral.appendChild(card);

      if (ticks) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = i === 0 ? 'is-active' : '';
        b.setAttribute('aria-label', 'Show ' + p.name);
        if (i === 0) b.setAttribute('aria-current', 'true');
        b.dataset.index = i;
        ticks.appendChild(b);
      }
    });
  }

  /* ---------- Navigation: scroll state, active section ---------- */
  var nav = $('#nav');
  var navToggle = $('#nav-toggle');
  var menu = $('#menu');
  var lastY = window.pageYOffset || 0;
  var scrollTicking = false;

  function onScroll() {
    var y = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    var bar = $('#progress i');
    if (bar) bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';

    if (nav) {
      nav.classList.toggle('is-scrolled', y > 20);
      var menuOpen = menu && menu.classList.contains('is-open');
      nav.classList.toggle('is-hidden', !menuOpen && y > lastY && y > 480);
    }
    lastY = y;
    scrollTicking = false;
  }

  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  var navLinks = $$('.nav__links a, .menu__links a');
  var sections = $$('main section[id]');
  if ('IntersectionObserver' in window && sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + id;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    sections.forEach(function (s) { sectionObserver.observe(s); });
  }

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    if (!menu || !navToggle) return;
    menu.classList.toggle('is-open', open);
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  }
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMenu(!menu.classList.contains('is-open'));
    });
  }
  if (menu) {
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false);
        navToggle.focus();
      }
    });
  }

  /* ---------- Back to top ---------- */
  var toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Clock (WAT) ---------- */
  var clock = $('[data-clock]');
  function tickClock() {
    if (!clock) return;
    try {
      clock.textContent = new Date().toLocaleTimeString('en-GB', {
        timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) {
      clock.textContent = new Date().toTimeString().slice(0, 5);
    }
  }
  tickClock();
  setInterval(tickClock, 30000);

  /* ---------- Contact form -> email client ---------- */
  $$('[data-contact-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = (data.get('name') || '').toString().trim();
      var email = (data.get('email') || '').toString().trim();
      var message = (data.get('message') || '').toString().trim();
      var note = $('.form__note', form);
      var subject = encodeURIComponent('Portfolio message from ' + name);
      var body = encodeURIComponent(message + '\n\n— ' + name + '\n' + email);
      window.location.href = 'mailto:' + P.email + '?subject=' + subject + '&body=' + body;
      if (note) {
        note.textContent = 'Message ready — your email app should be open.';
        note.classList.add('is-sent');
      }
    });
  });

  /* ---------- Reveal hero type on the first frame ---------- */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.add('is-ready'); });
  });

  /* ---------- Expose content for the spiral module ---------- */
  window.__PORTFOLIO__ = {
    projects: S.projects,
    pad: pad
  };
})();
