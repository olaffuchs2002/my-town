/* MY-TOWN: preloader, wideo w hero, płynne przewijanie (Lenis), animacje (GSAP + ScrollTrigger),
   poziome przewijanie kondygnacji, nawigacja, menu mobilne, licznik 70%, formularz.
   Bez bibliotek z CDN strona działa dalej: treść jest widoczna, animacje się pomijają. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) { gsap.registerPlugin(ScrollTrigger); root.classList.add('gsap'); }

  /* ---------------- preloader (arriving from outside; layout.html checks the referrer, nothing is stored) and page curtain ---------------- */
  var loader = document.querySelector('[data-loader]');
  var curtain = document.querySelector('[data-curtain]');
  var seen = root.classList.contains('seen');
  function revealPage() {
    if (root.classList.contains('is-loaded')) return;
    root.classList.add('is-loaded');
    if (loader) { loader.classList.add('is-done'); setTimeout(function () { loader.remove(); }, 1200); }
    if (curtain) curtain.classList.add('is-out');
  }
  if (reduce || seen) {
    if (loader) loader.remove();
    requestAnimationFrame(function () { requestAnimationFrame(revealPage); });
  } else {
    var firstImg = document.querySelector('.hero__media img, .phero__media img');
    var t0 = Date.now();
    var go = function () { setTimeout(revealPage, Math.max(0, 650 - (Date.now() - t0))); };
    if (firstImg && !firstImg.complete) { firstImg.addEventListener('load', go, { once: true }); firstImg.addEventListener('error', go, { once: true }); }
    else go();
  }
  setTimeout(revealPage, seen ? 900 : 2500);
  /* leaving: curtain covers the page, then the browser goes on */
  function samePage(a) { return a.pathname === location.pathname && a.search === location.search; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (/^(mailto|tel):/.test(a.getAttribute('href'))) return;
    if (samePage(a)) return; /* in-page anchors are handled below */
    if (reduce || !curtain) return;
    e.preventDefault();
    curtain.classList.remove('is-out'); curtain.classList.add('is-in');
    setTimeout(function () { window.location.href = a.href; }, 650);
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && curtain) { curtain.classList.remove('is-in'); curtain.classList.add('is-out'); }
  });

  /* ---------------- hero video (video/hero.mp4 when present) ---------------- */
  var vid = document.querySelector('[data-hero-video]');
  if (vid && !reduce && !(navigator.connection && navigator.connection.saveData) && location.protocol !== 'file:') {
    var mobile = window.matchMedia('(max-width: 720px)').matches;
    var srcs = Array.prototype.slice.call(vid.querySelectorAll('source')).map(function (s) { return s.getAttribute('data-src'); });
    var want = mobile ? srcs : srcs.slice(1);
    /* only load a file that exists: no video yet, the photograph stays */
    (function tryNext(i) {
      if (i >= want.length) { vid.remove(); return; }
      fetch(want[i], { method: 'HEAD' }).then(function (r) {
        if (!r.ok) return tryNext(i + 1);
        vid.innerHTML = ''; vid.src = want[i];
        vid.addEventListener('playing', function () { vid.classList.add('is-on'); }, { once: true });
        vid.addEventListener('error', function () { vid.remove(); });
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
      }).catch(function () { vid.remove(); });
    })(0);
  } else if (vid) { vid.remove(); }

  /* ---------------- smooth scroll ---------------- */
  var lenis = null;
  /* no smooth scroll on the tool pages (tower picker, flat card): plain native scrolling feels instant there */
  var toolPage = document.body.classList.contains('page-apartamenty') || document.body.classList.contains('page-apartament');
  if (window.Lenis && !reduce && !toolPage) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (!a || a.origin !== location.origin || a.pathname !== location.pathname || a.hash.length < 2) return;
      if (/^#wieza-/.test(a.hash)) return;
      var target = document.querySelector(a.hash); if (!target) return;
      e.preventDefault(); lenis.scrollTo(target, { offset: -(parseFloat(getComputedStyle(target).scrollMarginTop) || 0), duration: 1.4 });
      history.replaceState(null, '', a.hash);
    });
    /* arriving with a hash (apartamenty.html#wyszukiwarka) */
    if (location.hash && /^#[\w-]+$/.test(location.hash) && !/^#wieza-/.test(location.hash)) {
      var tgt = document.querySelector(location.hash);
      if (tgt) setTimeout(function () { lenis.scrollTo(tgt, { immediate: true, offset: -(parseFloat(getComputedStyle(tgt).scrollMarginTop) || 0) }); }, 60);
    }
  }

  /* ---------------- nav ---------------- */
  var nav = document.querySelector('[data-nav]');
  function onScroll() { nav.classList.toggle('is-solid', (window.scrollY || 0) > (+nav.dataset.prog || 40)); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  /* mobile menu */
  var toggle = document.querySelector('[data-menu-toggle]');
  var menu = document.querySelector('[data-menu]');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open; nav.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });

  /* ---------------- headings: word mask reveal ---------------- */
  document.querySelectorAll('.split').forEach(function (h) {
    var html = h.innerHTML.replace(/&nbsp;/g, ' ');
    var parts = html.split(/(<br\s*\/?>)/i);
    h.innerHTML = parts.map(function (part) {
      if (/^<br/i.test(part)) return part;
      return part.split(/ +/).filter(Boolean).map(function (w) { return '<span class="w"><span>' + w + '</span></span>'; }).join(' ');
    }).join('');
  });

  /* ---------------- reveals ---------------- */
  if (hasGsap && !reduce) {
    gsap.utils.toArray('.split').forEach(function (h) {
      gsap.from(h.querySelectorAll('.w > span'), { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: h, start: 'top 85%' } });
    });
    gsap.utils.toArray('.reveal').forEach(function (el) {
      gsap.fromTo(el, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    /* image curtain reveal */
    gsap.utils.toArray('.hs__img, .location__media, .reveal-img, .teaser-towers__media, .cta-band__media').forEach(function (el) {
      gsap.fromTo(el, { clipPath: 'inset(12% 8% 12% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: true } });
    });
    /* parallax */
    var heroMedia = document.querySelector('.hero__media');
    var heroWide = window.matchMedia('(min-width: 1000px) and (min-aspect-ratio: 11/10)').matches; /* stacked hero: no parallax */
    if (heroMedia && heroWide) gsap.fromTo(heroMedia.querySelector('picture'), { scale: 1 }, { scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    var ph = document.querySelector('.phero__media');
    if (ph) gsap.to(ph, { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.phero', start: 'top top', end: 'bottom top', scrub: true } });
    document.querySelectorAll('[data-parallax-img]').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -8, scale: 1.14 }, { yPercent: 8, scale: 1.14, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    if (document.querySelector('.location__word')) gsap.fromTo('.location__word', { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: '.location', start: 'top bottom', end: 'bottom top', scrub: true } });
    if (document.querySelector('.invest__big')) gsap.fromTo('.invest__big', { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.invest', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* horizontal floors section (desktop) */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1000px)', function () {
      var wrap = document.querySelector('[data-hscroll]'), track = document.querySelector('[data-hscroll-track]');
      if (!wrap || !track) return;
      var dist = function () { return track.scrollWidth - window.innerWidth; };
      var tween = gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: wrap, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
      gsap.utils.toArray('.hs__panel img').forEach(function (img) {
        gsap.fromTo(img, { xPercent: -6, scale: 1.12 }, { xPercent: 6, scale: 1.12, ease: 'none',
          scrollTrigger: { trigger: img.closest('.hs__panel'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      });
      return function () { gsap.set(track, { clearProps: 'transform' }); };
    });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
    root.classList.add('no-anim');
  }

  /* ---------------- 70% counter ---------------- */
  var big = document.querySelector('[data-count-to]');
  if (big && !reduce && 'IntersectionObserver' in window) {
    var target = +big.getAttribute('data-count-to');
    big.textContent = '0';
    var co = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      co.disconnect();
      var s = performance.now(), dur = 1800;
      (function tick(t) {
        var p = Math.min(1, (t - s) / dur), k = 1 - Math.pow(1 - p, 4);
        big.textContent = String(Math.round(target * k));
        if (p < 1) requestAnimationFrame(tick);
      })(s);
    }, { threshold: 0.35 });
    co.observe(big);
  }

  /* ---------------- contact form ---------------- */
  var form = document.querySelector('[data-form]');
  if (form) {
    var status = form.querySelector('[data-status]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      ['f-name', 'f-email'].forEach(function (id) {
        var el = document.getElementById(id);
        var err = el.parentElement.querySelector('.field__err');
        var ok = id === 'f-email' ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()) : el.value.trim().length > 1;
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (err) err.hidden = ok;
        if (!ok) bad.push(el);
      });
      var consent = form.querySelector('input[name="zgoda"]');
      consent.closest('.consent').classList.toggle('is-invalid', !consent.checked);
      if (!consent.checked) bad.push(consent);
      if (bad.length) { status.textContent = 'Uzupełnij zaznaczone pola.'; bad[0].focus(); return; }
      var v = function (n) { return form.elements[n] ? (form.elements[n].value || '').trim() : ''; };
      /* every filled field with its label, message last */
      var lines = [];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.name === 'strona_www' || el.type === 'checkbox' || el.type === 'submit' || el.name === 'wiadomosc' || !el.value.trim()) return;
        var lab = form.querySelector('label[for="' + el.id + '"]');
        lines.push((lab ? lab.textContent : el.name) + ': ' + el.value.trim());
      });
      var bodyTxt = lines.join('\n') + (v('wiadomosc') ? '\n\n' + v('wiadomosc') : '');
      var subject = form.getAttribute('data-subject') || ('Zapytanie MY-TOWN' + (v('lokal') ? ' – lokal ' + v('lokal') : ''));
      var poczta = function () { window.location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyTxt);
        status.textContent = 'Otwieramy Twój program pocztowy z gotową wiadomością.'; };
      /* zapytanie trafia prosto do panelu sprzedaży; bez panelu (albo gdy nie odpowiada) otwieramy e-mail */
      var panel = document.documentElement.getAttribute('data-panel') || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8800' : '');
      if (!panel || !window.fetch) { poczta(); return; }
      var btn = form.querySelector('[type="submit"]'), inne = lines.filter(function (l) { return !/^(Imię|E-mail|Telefon|Lokal)/.test(l); }).join('\n');
      btn.disabled = true; status.textContent = 'Wysyłamy…';
      var stop = window.AbortController ? new AbortController() : null; if (stop) setTimeout(function () { stop.abort(); }, 10000);
      fetch(panel + '/publiczne/zapytanie', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: stop ? stop.signal : undefined, body: JSON.stringify({
        imie: v('imie'), email: v('email'), telefon: v('telefon'), lokal: v('lokal'), temat: form.getAttribute('data-subject') || '', wiadomosc: [inne, v('wiadomosc')].filter(Boolean).join('\n\n'),
        zgoda: consent.closest('.consent').textContent.trim(), strona_www: v('strona_www') }) })
        .then(function (r) { return r.json().then(function (d) { return { kod: r.status, d: d }; }); })
        .then(function (r) {
          btn.disabled = false;
          if (r.d.ok) { form.reset(); status.textContent = 'Dziękujemy. Odezwiemy się w sprawie Twojego zapytania.'; } else if (r.kod < 500) status.textContent = r.d.blad; else poczta();
        }).catch(function () { btn.disabled = false; poczta(); });
    });
  }
})();

/* contact form: ?temat=lokal pre-fills the message */
(function () {
  var msg = document.getElementById('f-msg'), t = new URLSearchParams(location.search).get('temat');
  var TEXT = {
    lokal: 'Jestem zainteresowany/a najmem lokalu usługowego w MY-TOWN. Branża: … Potrzebna powierzchnia: … m².'
  };
  if (msg && TEXT[t] && !msg.value) msg.value = TEXT[t];
})();

/* hover przycisków na całej stronie: jasny robi się czarny, ciemny robi się biały */
(function () {
  var SEL = '.btn, .ai__pdf, .stage__zoom';
  function lum(c) { var m = c.match(/[\d.]+/g); if (!m) return null; var a = m.length > 3 ? +m[3] : 1; return { l: (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255, a: a }; }
  function mark(el) {
    if (el.dataset.hov) return;
    var cs = getComputedStyle(el), bg = lum(cs.backgroundColor), fg = lum(cs.color);
    var light = bg && bg.a > 0.5 ? bg.l > 0.5 : !(fg && fg.l > 0.5);
    el.dataset.hov = light ? 'light' : 'dark';
  }
  function run() { document.querySelectorAll(SEL).forEach(mark); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('load', run);
})();
