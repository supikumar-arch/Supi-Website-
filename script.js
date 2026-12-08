/* =====================================================================
   Dr. Supi Kumar — Academic Portfolio · script.js
   Vanilla JavaScript, no libraries. Each feature is a small,
   self-contained function started from init() at the bottom.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- CONFIG: easy-to-edit settings ---------- */
  var CONFIG = {
    // Words shown by the typing animation in the hero
    typingWords: [
      'Cardiopulmonary physiotherapist',
      'Physiotherapy educator',
      'Research guide',
      'ICU and critical care clinician'
    ],
    email: 'supikumar1998@gmail.com',
    // Optional: paste a form endpoint (e.g. https://formspree.io/f/xxxx) to receive
    // messages directly. Leave empty to open the visitor's email app instead.
    formEndpoint: '',
    breathsPerMinute: 12 // speed of the hero waveform
  };

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Storage that never throws (private mode, file://) ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-visible'); }, 2600);
  }

  /* ---------- 1. Loader + hero entrance ---------- */
  function initLoader() {
    var root = document.documentElement;
    var done = false;
    function finish() {
      if (done) return; done = true;
      var l = $('#loader'); if (l) l.classList.add('is-done');
      requestAnimationFrame(function () { root.classList.remove('is-loading'); });
    }
    window.addEventListener('load', function () { setTimeout(finish, reduceMotion ? 0 : 450); });
    setTimeout(finish, 2500); // safety net
  }

  /* ---------- 2. Theme toggle ---------- */
  function initTheme() {
    var btn = $('#themeToggle'); if (!btn) return;
    function label() {
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', dark ? '#0D1726' : '#0B6E78');
    }
    label();
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('sk-theme', next);
      label();
    });
  }

  /* ---------- 3. Navigation: sticky state, mobile menu, active link ---------- */
  function initNav() {
    var nav = $('#nav'), links = $('#navLinks'), burger = $('#burger');

    function closeMenu() { links.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); }
    burger.addEventListener('click', function () {
      var open = !links.classList.contains('is-open');
      links.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', links).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

    // Active menu highlighting: the section nearest the top decides the group
    var sections = $$('main section[data-group]');
    var navMap = {};
    $$('a[data-group]', links).forEach(function (a) { navMap[a.dataset.group] = a; });
    var current = '';
    function setActive() {
      var y = window.innerHeight * 0.35, group = '';
      for (var i = 0; i < sections.length; i++) {
        var r = sections[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) { group = sections[i].dataset.group; break; }
      }
      if (group === current) return;
      current = group;
      Object.keys(navMap).forEach(function (k) {
        var on = k === group;
        navMap[k].classList.toggle('is-active', on);
        if (on) navMap[k].setAttribute('aria-current', 'true'); else navMap[k].removeAttribute('aria-current');
      });
    }

    // One rAF-throttled scroll handler for nav, progress bar and back-to-top
    var bar = $('#progress'), toTop = $('#toTop'), ticking = false;
    function onScroll() {
      var st = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      nav.classList.toggle('is-scrolled', st > 20);
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? st / h : 0) + ')';
      if (toTop) toTop.classList.toggle('is-visible', st > window.innerHeight * 0.8);
      setActive();
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
  }

  /* ---------- 4. Typing animation ---------- */
  function initTyping() {
    var el = $('#typing'); if (!el) return;
    var words = CONFIG.typingWords;
    if (reduceMotion) { el.textContent = words[0]; return; }
    var w = 0, c = 0, deleting = false;
    function tick() {
      var word = words[w];
      c += deleting ? -1 : 1;
      el.textContent = word.slice(0, c);
      var delay = deleting ? 38 : 75;
      if (!deleting && c === word.length) { deleting = true; delay = 1900; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 380; }
      setTimeout(tick, delay);
    }
    setTimeout(tick, 900);
  }

  /* ---------- 5. Hero breathing waveform (canvas) ----------
     A respiratory trace with a quicker inspiration and a longer,
     relaxed expiration (I:E about 1:2), drifting gently right-to-left. */
  function initBreath() {
    var canvas = $('#breathCanvas'); if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'), w = 0, h = 0, dpr = 1, running = true, start = performance.now();
    var cycle = 60 / CONFIG.breathsPerMinute; // seconds per breath

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) draw(0);
    }
    // Lung volume (0..1) at a phase (0..1) of the breath
    function volume(p) {
      p = p - Math.floor(p);
      if (p < 0.34) return 0.5 - 0.5 * Math.cos(Math.PI * p / 0.34);          // inspiration
      var e = Math.min(1, (p - 0.34) / 0.5);                                      // expiration, then a short pause
      return 0.5 + 0.5 * Math.cos(Math.PI * (1 - Math.pow(1 - e, 2.2)));
    }
    function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      var a = cssVar('--wave-a') || '23,162,172', b = cssVar('--wave-b') || '184,56,79';
      var lanes = [
        { y: 0.93, amp: 0.13, alpha: 0.55, width: 2, color: a, offset: 0 },
        { y: 0.96, amp: 0.09, alpha: 0.30, width: 1.5, color: a, offset: 0.18 },
        { y: 0.985, amp: 0.06, alpha: 0.24, width: 1.2, color: b, offset: 0.41 }
      ];
      var span = Math.max(w / 3.2, 260); // pixels per breath on screen
      lanes.forEach(function (L) {
        ctx.beginPath();
        for (var x = 0; x <= w + 4; x += 4) {
          var p = (x / span) + t / cycle + L.offset;
          var y = h * L.y - volume(p) * h * L.amp;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        var g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(' + L.color + ',0)');
        g.addColorStop(0.25, 'rgba(' + L.color + ',' + L.alpha + ')');
        g.addColorStop(0.85, 'rgba(' + L.color + ',' + L.alpha + ')');
        g.addColorStop(1, 'rgba(' + L.color + ',0)');
        ctx.strokeStyle = g; ctx.lineWidth = L.width; ctx.lineJoin = 'round';
        ctx.stroke();
      });
    }
    function loop(now) {
      if (!running) return;
      draw((now - start) / 1000);
      requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener('resize', resize);
    if (reduceMotion) return;

    // Pause when the hero is off-screen or the tab is hidden
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; requestAnimationFrame(loop); }
        running = vis;
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) running = false; else if (!running) { running = true; requestAnimationFrame(loop); }
    });
    requestAnimationFrame(loop);
  }

  /* ---------- 6. Scroll reveal, counters, skill bars ---------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      $$('.bars__fill').forEach(fillBar);
      $$('.stat__num').forEach(function (el) { countUp(el, true); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) {
      // gentle stagger for siblings in a grid
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms';
      io.observe(el);
    });

    var once = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (e.target.classList.contains('bars__fill')) fillBar(e.target); else countUp(e.target);
        once.unobserve(e.target);
      });
    }, { threshold: 0.5 });
    $$('.bars__fill, .stat__num').forEach(function (el) { once.observe(el); });
  }
  function fillBar(el) { el.style.width = (parseFloat(el.dataset.level) || 0) + '%'; }
  function countUp(el, instant) {
    var raw = el.dataset.count, suffix = el.dataset.suffix || '';
    if (raw === undefined || raw === '') { el.textContent = '—'; el.setAttribute('aria-label', 'To be added'); return; }
    var target = parseFloat(raw);
    if (instant) { el.textContent = target + suffix; return; }
    var t0 = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min((now - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 7. Ripple effect on buttons ---------- */
  function initRipple() {
    document.addEventListener('pointerdown', function (e) {
      var btn = e.target.closest('.btn, .fab__main, .chip-btn');
      if (!btn || reduceMotion) return;
      var r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height);
      var s = document.createElement('span');
      s.className = 'ripple';
      s.style.width = s.style.height = size + 'px';
      s.style.left = (e.clientX - r.left - size / 2) + 'px';
      s.style.top = (e.clientY - r.top - size / 2) + 'px';
      if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
      btn.style.overflow = 'hidden';
      btn.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    });
  }

  /* ---------- 8. Publication filter ---------- */
  function initPubFilter() {
    var btns = $$('.pub-filters .chip-btn'); if (!btns.length) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.filter;
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
        $$('#pubGrid .pub').forEach(function (card) {
          card.hidden = !(f === 'all' || card.dataset.type === f);
          if (!card.hidden) card.classList.add('is-in');
        });
      });
    });
  }

  /* ---------- 9. Gallery lightbox + lazy loading ---------- */
  function initLightbox() {
    var box = $('#lightbox'); if (!box) return;
    var items = $$('.g-item[data-full]'), img = $('img', box), cap = $('figcaption', box), idx = 0, lastFocus;
    function show(i) {
      idx = (i + items.length) % items.length;
      var it = items[idx];
      img.src = it.dataset.full;
      img.alt = ($('img', it) || {}).alt || '';
      cap.textContent = it.dataset.caption || '';
      $$('.lightbox__nav', box).forEach(function (n) { n.hidden = items.length < 2; });
    }
    function open(i) { lastFocus = document.activeElement; show(i); box.hidden = false; document.body.style.overflow = 'hidden'; $('.lightbox__close', box).focus(); }
    function close() { box.hidden = true; document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
    items.forEach(function (it, i) { it.addEventListener('click', function () { open(i); }); });
    $('.lightbox__close', box).addEventListener('click', close);
    $('.lightbox__prev', box).addEventListener('click', function () { show(idx - 1); });
    $('.lightbox__next', box).addEventListener('click', function () { show(idx + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'Tab') { // keep focus inside the dialog
        var f = $$('button:not([hidden])', box), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  // Images marked with data-src swap to their sharper version once near the viewport
  function initLazy() {
    var imgs = $$('img[data-src]');
    if (!('IntersectionObserver' in window)) { imgs.forEach(function (i) { i.src = i.dataset.src; }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = e.target, hi = new Image();
        hi.onload = function () { i.src = i.dataset.src; i.removeAttribute('data-src'); };
        hi.src = i.dataset.src;
        io.unobserve(i);
      });
    }, { rootMargin: '300px' });
    imgs.forEach(function (i) { io.observe(i); });
  }

  /* ---------- 10. Floating action button ---------- */
  function initFab() {
    var fab = $('#fab'), main = $('#fabMain'), menu = $('#fabMenu'); if (!main) return;
    function set(open) { menu.hidden = !open; main.setAttribute('aria-expanded', String(open)); fab.classList.toggle('is-open', open); }
    main.addEventListener('click', function () { set(menu.hidden); });
    document.addEventListener('click', function (e) { if (!fab.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  /* ---------- 11. Contact form, copy email, placeholder links, map ---------- */
  function initContact() {
    var form = $('#contactForm'), status = $('#formStatus');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var bad = null;
        ['name', 'email', 'message'].forEach(function (n) {
          var f = form.elements[n];
          var ok = f.value.trim() !== '' && (n !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
          f.setAttribute('aria-invalid', String(!ok));
          if (!ok && !bad) bad = f;
        });
        if (bad) {
          status.textContent = 'Please fill in your name, a valid email and a message.';
          status.classList.add('is-error'); bad.focus(); return;
        }
        status.classList.remove('is-error');
        var d = { name: form.name.value.trim(), email: form.email.value.trim(), subject: form.subject.value.trim(), message: form.message.value.trim() };

        if (CONFIG.formEndpoint) {
          status.textContent = 'Sending…';
          fetch(CONFIG.formEndpoint, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
            .then(function (r) {
              if (!r.ok) throw new Error();
              status.textContent = 'Message sent. Thank you, I will reply soon.'; form.reset();
            })
            .catch(function () { status.textContent = 'The message could not be sent. Please email ' + CONFIG.email + ' directly.'; status.classList.add('is-error'); });
          return;
        }
        var body = d.message + '\n\n' + d.name + '\n' + d.email;
        window.location.href = 'mailto:' + CONFIG.email +
          '?subject=' + encodeURIComponent(d.subject || 'Message from your website') +
          '&body=' + encodeURIComponent(body);
        status.textContent = 'Your email app should open with the message ready to send.';
      });
    }

    $$('.copy-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var text = b.dataset.copy;
        var done = function () { toast('Email address copied'); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        else { fallbackCopy(text); done(); }
      });
    });
    function fallbackCopy(t) {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove();
    }

    // Social links that still point to "#"
    $$('a[data-ph]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); toast('This profile link has not been added yet'); });
    });

    // Load Google Maps only on request
    var mapBtn = $('#loadMap');
    if (mapBtn) mapBtn.addEventListener('click', function () {
      var q = encodeURIComponent(mapBtn.dataset.query || 'Vadodara, Gujarat, India');
      var f = document.createElement('iframe');
      f.src = 'https://www.google.com/maps?q=' + q + '&output=embed';
      f.title = 'Map of ' + (mapBtn.dataset.query || 'location');
      f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
      var map = $('#map'); map.innerHTML = ''; map.appendChild(f);
    });
  }

  /* ---------- 12. Smooth in-page links that respect the sticky nav ---------- */
  function initAnchors() {
    $$('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (id.length < 2 || a.hasAttribute('data-ph')) return;
      a.addEventListener('click', function (e) {
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault();
        t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        if (history.replaceState) history.replaceState(null, '', id);
        t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true });
      });
    });
  }

  /* ---------- Start ---------- */
  initLoader();
  function init() {
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    initTheme(); initNav(); initTyping(); initBreath(); initReveal(); initRipple();
    initPubFilter(); initLightbox(); initLazy(); initFab(); initContact(); initAnchors();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
