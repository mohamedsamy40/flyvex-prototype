/* FlyVex Logistics — site interactions (no dependencies) */
(function () {
  'use strict';
  var AR = document.documentElement.lang === 'ar';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Local preview helper: opening files directly (file://) needs index.html on folder links */
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (!h || /^(https?:|mailto:|tel:|#)/.test(h)) return;
      var parts = h.split(/([?#].*)/);
      if (/\/$/.test(parts[0])) a.setAttribute('href', parts[0] + 'index.html' + (parts[1] || ''));
    });
  }

  /* ---------- Sticky header ---------- */
  var header = document.querySelector('.header');
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 20); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Navigation: dropdowns + mobile ---------- */
  var items = document.querySelectorAll('.nav__item.has-mega');
  var desktop = window.matchMedia('(min-width: 1081px)');
  function closeAll(except) {
    items.forEach(function (it) {
      if (it !== except) { it.classList.remove('is-open'); var b = it.querySelector('.nav__link'); if (b) b.setAttribute('aria-expanded', 'false'); }
    });
  }
  items.forEach(function (it) {
    var btn = it.querySelector('.nav__link');
    var timer;
    btn.addEventListener('click', function (e) {
      /* Desktop: the label is a normal link to the page; hover opens the menu.
         Mobile: label navigates, the chevron toggles the sub-menu. */
      if (desktop.matches || !e.target.closest('.chev')) return;
      e.preventDefault();
      var open = !it.classList.contains('is-open');
      closeAll(it);
      it.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
    it.addEventListener('mouseenter', function () { if (!desktop.matches) return; clearTimeout(timer); closeAll(it); it.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); });
    it.addEventListener('mouseleave', function () { if (!desktop.matches) return; timer = setTimeout(function () { it.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }, 160); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav__item')) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); document.body.classList.remove('nav-open'); } });

  var burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () {
    var top = header ? header.getBoundingClientRect().bottom : 72;
    document.documentElement.style.setProperty('--nav-top', top + 'px');
    var open = document.body.classList.toggle('nav-open');
    burger.setAttribute('aria-expanded', String(open));
  });

  /* ---------- Hero slider ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var slides = hero.querySelectorAll('.hero__slide');
    var texts = hero.querySelectorAll('[data-slide-text]');
    var dots = hero.querySelectorAll('.hero__dot');
    var i = 0, t, DUR = 7000;
    hero.style.setProperty('--slide-time', DUR / 1000 + 's');
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      texts.forEach(function (s, k) { s.hidden = k !== i; });
      dots.forEach(function (d, k) {
        d.classList.remove('is-active'); void d.offsetWidth;
        d.classList.toggle('is-active', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false');
      });
      clearTimeout(t);
      if (!reduce) t = setTimeout(function () { go(i + 1); }, DUR);
    }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
    if (slides.length) go(0);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('[data-reveal], .steps');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Animated counters ---------- */
  var counters = document.querySelectorAll('[data-count]');
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function run(el) {
    var end = parseFloat(el.getAttribute('data-count'));
    if (reduce) { el.textContent = fmt(end); return; }
    var start = performance.now(), dur = 1800;
    (function step(now) {
      var p = Math.min((now - start) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(end * e);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { run(en.target); co.unobserve(en.target); } });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { co.observe(c); });
  }

  /* ---------- Subtle parallax (CTA backgrounds) ---------- */
  var par = document.querySelectorAll('[data-parallax]');
  if (par.length && !reduce) {
    var ticking = false;
    function para() {
      par.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        el.style.transform = 'translate3d(0,' + (p * -60).toFixed(1) + 'px,0)';
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(para); ticking = true; } }, { passive: true });
    para();
  }

  /* ---------- Map: link region list to routes ---------- */
  document.querySelectorAll('[data-region]').forEach(function (el) {
    var id = el.getAttribute('data-region');
    function hl(on) { document.querySelectorAll('[data-route="' + id + '"]').forEach(function (r) { r.classList.toggle('is-hl', on); }); }
    el.addEventListener('mouseenter', function () { hl(true); });
    el.addEventListener('mouseleave', function () { hl(false); });
    el.addEventListener('focus', function () { hl(true); });
    el.addEventListener('blur', function () { hl(false); });
  });

  /* ---------- Generic slider (reviews) ---------- */
  document.querySelectorAll('.slider').forEach(function (s) {
    var track = s.querySelector('.slider__track');
    if (!track) return;
    function by(dir) { var card = track.firstElementChild; var w = card ? card.getBoundingClientRect().width + 24 : track.clientWidth; track.scrollBy({ left: dir * w, behavior: reduce ? 'auto' : 'smooth' }); }
    var prev = s.querySelector('[data-prev]'), next = s.querySelector('[data-next]');
    if (prev) prev.addEventListener('click', function () { by(-1); });
    if (next) next.addEventListener('click', function () { by(1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') by(-1); if (e.key === 'ArrowRight') by(1); });
  });

  /* ---------- Quote form: preselect from ?quote_service= / ?region= ---------- */
  var params = new URLSearchParams(location.search);
  [['quote_service', 'service'], ['region', 'region']].forEach(function (pair) {
    var v = params.get(pair[0]); if (!v) return;
    var sel = document.querySelector('select[name="' + pair[1] + '"]'); if (!sel) return;
    var txt = document.createElement('textarea'); txt.innerHTML = v; v = txt.value;
    for (var k = 0; k < sel.options.length; k++) if (sel.options[k].value.toLowerCase() === v.toLowerCase()) sel.selectedIndex = k;
  });
  var div = params.get('quote_division'); var dv = document.querySelector('input[name="division"]'); if (div && dv) dv.value = div;

  /* ---------- Year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (y) { y.textContent = new Date().getFullYear(); });

  /* ---------- Tabs ---------- */
  document.querySelectorAll('[data-tabs]').forEach(function (t) {
    var btns = t.querySelectorAll('[data-tab]'), panes = t.querySelectorAll('[data-pane]');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        panes.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-pane') === b.getAttribute('data-tab')); });
      });
    });
  });

  /* ---------- Destinations: interactive map list ---------- */
  var fm = document.querySelectorAll('[data-fm]');
  if (fm.length) {
    var pn = document.querySelector('.fmap__panel');
    fm.forEach(function (b) {
      b.addEventListener('click', function () {
        fm.forEach(function (x) { x.classList.toggle('is-on', x === b); });
        pn.querySelector('[data-fm-name]').textContent = b.getAttribute('data-name');
        pn.querySelector('[data-fm-txt]').textContent = b.getAttribute('data-txt');
        pn.querySelector('[data-fm-href]').setAttribute('href', b.getAttribute('data-href'));
        document.querySelectorAll('[data-route]').forEach(function (r) { r.classList.toggle('is-hl', r.getAttribute('data-route') === b.getAttribute('data-fm')); });
      });
    });
  }

  /* ---------- Forms: validate, then send (WordPress) or show the confirmation ---------- */
  document.querySelectorAll('.demo-form').forEach(function (f) {
    var card = f.closest('.form-card');
    function check(el) {
      var f2 = el.closest('.field'); if (!f2) return true;
      var v = (el.value || '').trim(), msg = '';
      if (el.required && !v) msg = AR ? 'هذا الحقل مطلوب.' : 'This field is required.';
      else if (el.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = AR ? 'أدخل بريدًا إلكترونيًا صحيحًا.' : 'Enter a valid email address.';
      else if (el.type === 'tel' && v && v.replace(/\D/g, '').length < 7) msg = AR ? 'أدخل رقم هاتف صحيحًا.' : 'Enter a valid phone number.';
      f2.classList.toggle('is-bad', !!msg); var er = f2.querySelector('.err'); if (er) er.textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }
    f.querySelectorAll('input,select,textarea').forEach(function (el) { el.addEventListener('blur', function () { check(el); }); el.addEventListener('input', function () { if (el.closest('.field').classList.contains('is-bad')) check(el); }); });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ok = true, first = null;
      f.querySelectorAll('input,select,textarea').forEach(function (el) { if (!check(el)) { ok = false; if (!first) first = el; } });
      if (!ok) { first.focus(); return; }
      var pane = f.closest('.tabs__p') || card;
      function done() {
        pane.querySelector('[data-name]').textContent = (f.querySelector('[name="name"]').value || (AR ? 'عزيزنا العميل' : 'there')).split(' ')[0];
        pane.classList.add('is-done'); card.classList.add('is-done'); try { card.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } catch (x) {}
      }
      var hp = f.querySelector('[name="website"]'); if (hp && hp.value) { done(); return; }   /* spam bot: pretend success */
      var btn = f.querySelector('[type="submit"]'), errBox = f.querySelector('.form-error');
      if (!errBox) { errBox = document.createElement('p'); errBox.className = 'form-error'; errBox.setAttribute('role', 'alert'); f.querySelector('.form-actions').appendChild(errBox); }
      errBox.textContent = '';
      function fail() {
        if (btn) btn.disabled = false;
        errBox.textContent = AR ? 'تعذر إرسال الطلب. حاول مرة أخرى أو تواصل معنا عبر واتساب أو الهاتف.' : 'Sorry, we could not send your request. Please try again, or contact us on WhatsApp or by phone.';
      }
      if (window.FV_AJAX) {   /* WordPress: really send the message */
        if (btn) btn.disabled = true;
        var fd = new FormData(f); fd.set('action', 'fv_form'); fd.set('page', location.href); fd.set('lang', AR ? 'ar' : 'en');
        fetch(window.FV_AJAX, { method: 'POST', body: fd, credentials: 'same-origin' })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (btn) btn.disabled = false; if (j && j.success) done(); else fail(); })
          .catch(fail);
        return;
      }
      done();
    });
    var again = (f.closest('.tabs__p') || card).querySelector('[data-again]');
    if (again) again.addEventListener('click', function () { f.reset(); (f.closest('.tabs__p') || card).classList.remove('is-done'); card.classList.remove('is-done'); });
  });

  /* ---------- Page transition: quick fade between pages ---------- */
  if (!reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname && u.hash) return;
      var m = document.getElementById('content'); if (!m) return;
      e.preventDefault(); m.classList.add('is-leaving');
      setTimeout(function () { location.href = a.href; }, 170);
    });
    window.addEventListener('pageshow', function () { var m = document.getElementById('content'); if (m) m.classList.remove('is-leaving'); });
  }
})();
