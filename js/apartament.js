/* MY-TOWN: karta apartamentu (apartament.html?lokal=A016). Dane z data/mieszkania.js i data/wieze.js. */
(function () {
  'use strict';
  var M = window.MIESZKANIA || [], W = window.WIEZE || {};
  var root = document.querySelector('[data-apt]');
  if (!root) return;
  var $ = function (s) { return document.querySelector(s); };
  var zl = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  var m2f = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function plural(n, one, few, many) {
    if (n === 1) return one;
    var d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && (t < 12 || t > 14)) ? few : many;
  }
  function label(d) { return d.wieza + ' ' + String(d.nr).padStart(3, '0'); }
  function href(d) { return 'apartament.html?lokal=' + d.id; }

  var id = (new URLSearchParams(location.search).get('lokal') || '').toUpperCase().replace(/\s+/g, '');
  if (/^[ABC]\d{1,3}$/.test(id)) id = id[0] + id.slice(1).padStart(3, '0');
  var d = M.filter(function (x) { return x.id === id; })[0];

  if (!d) {
    $('[data-apt-title]').textContent = 'Nie znaleziono lokalu';
    $('[data-apt-status]').innerHTML = 'Sprawdź numer lokalu albo <a href="apartamenty.html">wróć do wyboru apartamentu</a>.';
    return;
  }

  var name = label(d), hotel = d.typ === 'hotel', co = hotel ? 'Pokój' : 'Apartament', bier = hotel ? 'pokój' : 'apartament', dop = hotel ? 'pokoju' : 'apartamentu';
  var ok = d.status === 'dostępne';
  if (hotel) document.documentElement.classList.add('is-hotel');
  document.title = (hotel ? 'Pokój hotelowy ' : 'Apartament ') + name + ', wieża ' + d.wieza + ', piętro ' + d.pietro + ' | MY-TOWN Rzeszów';
  var fl = d.poziomy || d.pietro;
  var pdf = $('[data-apt-pdf]');
  if (pdf && hotel) pdf.hidden = true;                      /* wieża A nie ma jeszcze kart PDF */
  else if (pdf) { pdf.href = 'karty/MY-TOWN-' + d.id + '.pdf'; pdf.setAttribute('download', 'MY-TOWN-karta-' + d.id + '.pdf'); }

  $('[data-apt-title]').innerHTML = '<span class="sr-only">' + co + ' </span>' + name;
  /* powrót (strzałka i napis) prosto do listy lokali na tym piętrze */
  var crumb = $('[data-apt-crumb]'), up = $('.ai__back');
  crumb.textContent = (d.poziomy ? 'Piętra ' : 'Piętro ') + fl;
  crumb.href = up.href = 'apartamenty.html#wieza-' + d.wieza + '-' + d.pietro;
  up.setAttribute('aria-label', 'Wróć do listy lokali, wieża ' + d.wieza + ', piętro ' + fl);
  $('[data-apt-status]').innerHTML = '<span class="status status--' + (ok ? 'dostepne' : 'zarezerwowane') + '">' + (ok ? 'Dostępny' : d.status === 'sprzedane' ? 'Sprzedany' : 'Zarezerwowany') + '</span>';

  /* najważniejsze dane w jednym rzędzie: metraż, pokoje, piętro, przestrzeń zewnętrzna */
  var specs = [
    [(d.m2Szac ? '<small>ok.</small> ' + Math.round(d.m2) : m2f.format(d.m2)) + ' <small>m²</small>', 'powierzchnia'],
    [d.pokoje, hotel ? 'pokój z łazienką' : plural(d.pokoje, 'pokój', 'pokoje', 'pokoi')],
    [fl, d.poziomy ? 'piętra' : 'piętro']
  ];
  /* loggia / taras: osobno, bo są poza powierzchnią użytkową */
  if (d.uwagi) {
    d.uwagi.replace(/([a-ząćęłńóśźż]+)\s+([\d,]+)\s*m²/gi, function (_, k, v) {
      specs.push([m2f.format(parseFloat(v.replace(',', '.'))) + ' <small>m²</small>', k.toLowerCase()]);
    });
  }
  $('[data-apt-facts]').innerHTML = specs.map(function (f) { return '<div><dd>' + f[0] + '</dd><dt>' + f[1] + '</dt></div>'; }).join('');
  $('[data-apt-facts]').style.setProperty('--n', specs.length);
  var as = d.cenaSzac ? ' data-assumed' : '';
  if (!d.cena) $('[data-apt-price]').innerHTML = '<b>Zapytaj o cenę</b>' + (hotel ? '<span>Pokój hotelowy na sprzedaż</span>' : '');
  else $('[data-apt-price]').innerHTML = '<b' + as + '>' + zl.format(d.cena) + ' zł <small>brutto</small></b><span' + as + '>' + zl.format(d.cenaM2) + ' zł/m²' + (d.cenaTaras ? ' + taras ' + zl.format(d.cenaTaras) + ' zł' : '') + '</span>';

  /* "Chcesz, aby mieszkanie zarabiało" – okno z modelami najmu */
  var eur = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }), earn = $('[data-earn]');
  if (hotel && earn) { $('[data-earn-open]').hidden = true; $('.ai__promo2').hidden = true; earn = null; }   /* modele najmu i rabat dotyczą apartamentów */
  if (earn) {
    var base = Math.round(d.m2 * 20);
    $('[data-earn-base]').textContent = eur.format(base);
    $('[data-earn-teaser]').textContent = eur.format(base);
    $('[data-earn-open]').addEventListener('click', function () { earn.showModal(); document.documentElement.classList.add('earn-on'); });
    earn.addEventListener('close', function () { document.documentElement.classList.remove('earn-on'); });
    earn.addEventListener('click', function (e) { if (e.target === earn || e.target.closest('[data-earn-close]')) earn.close(); });
  }

  /* the tower with the floor marked */
  var svg = $('[data-apt-svg]'), NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  if (W.views && W.towerView && W.towerView[d.wieza]) {
    var view = W.views[W.towerView[d.wieza]], data = view.towers[d.wieza];
    var img = $('[data-apt-img]'), small = window.innerWidth < 700;
    /* the user's photo with this flat's floor lit (falls back to the lit tower) */
    var pic = (view.floorLit && view.floorLit[d.wieza] && view.floorLit[d.wieza][d.pietro]) || (view.lit && view.lit[d.wieza]) || view;
    img.src = small ? (pic.img900 || pic.img) : pic.img;
    var vb = view.vb || [800, 800], fo = view.focus || [0, 0, vb[0], vb[1]], fbox = img.parentNode, fig = fbox.parentNode;
    svg.setAttribute('viewBox', '0 0 ' + vb[0] + ' ' + vb[1]);
    var fitBox = function (box, w, h, view) {
      var vb = view.vb || [800, 800], fo = view.focus || [0, 0, vb[0], vb[1]];
      if (!w || !h) return;
      var fw = (fo[2] - fo[0]) * 1.04, fh = (fo[3] - fo[1]) * 1.04;
      var cover = Math.max(w / vb[0], h / vb[1]), contain = Math.min(w / vb[0], h / vb[1]);
      var k = Math.max(contain, Math.min(cover, w / fw, h / fh)), bw = vb[0] * k, bh = vb[1] * k;
      var pos = function (size, view, c0, c1) { return size <= view ? (view - size) / 2 : -Math.max(0, Math.min(size - view, (c0 + c1) / 2 * k - view / 2)); };
      box.style.width = bw + 'px'; box.style.height = bh + 'px'; box.classList.toggle('is-narrow', bw < w - 1);
      box.style.transform = 'translate(' + pos(bw, w, fo[0], fo[2]) + 'px,' + pos(bh, h, fo[1], fo[3]) + 'px)';
    };
    var bg = fig.querySelector('[data-apt-bg]'); if (bg) bg.src = img.src;
    var fit = function () { fbox.style.right = 'auto'; fbox.style.bottom = 'auto'; fbox.style.transformOrigin = '0 0'; fbox.style.transition = 'none'; fbox.style.left = '0'; fbox.style.top = '0'; fitBox(fbox, fig.offsetWidth, fig.offsetHeight, view); };
    fit(); window.addEventListener('resize', fit);
  }

  /* floor plan cut from the flat's PDF card (data/rzuty.js, tools/karty.py) */
  var R = (window.RZUTY || {})[d.id];
  if (R) {
    var pimg = $('[data-plan-img]');
    pimg.src = R.plan; pimg.width = R.w; pimg.height = R.h;
    pimg.alt = 'Rzut ' + dop + ' ' + name + (R.pomieszczenia.length ? ': ' + R.pomieszczenia.map(function (r) { return r[0].toLowerCase(); }).join(', ') : '');
    /* loggias and terraces are listed after the total on the card, unnumbered */
    var no = 0;
    $('[data-plan-rooms]').innerHTML = R.pomieszczenia.map(function (r) {
      var out = !!r[2];
      return '<li' + (out ? ' class="is-out"' : '') + '><span class="plan-rooms__no">' + (out ? '' : ++no) + '</span><span>' + r[0] + '' + '</span><b>' + m2f.format(r[1]) + ' m²</b></li>';
    }).join('');
    $('[data-plan-draw]').style.setProperty('--ar', R.w / R.h);
    var zoom = $('[data-stage-zoom]'); zoom.href = R.plan;
    var key = $('[data-plan-key]');
    key.src = R.pietroPlan; key.alt = 'Rzut piętra ' + d.pietro + ' z zaznaczonym lokalem ' + name;
    $('[data-plan-key-cap]').textContent = /–/.test(R.poziom || '') ? 'Położenie na piętrach ' + R.poziom : 'Położenie na piętrze ' + d.pietro;
  }

  /* form */
  $('[data-apt-form-h]').textContent = 'Zapytaj o ' + bier + ' ' + name;
  $('.ai__cta').textContent = 'Zapytaj o ten ' + bier;
  var f = document.getElementById('f-lokal'), msg = document.getElementById('f-msg');
  if (f) f.value = name;
  if (msg) msg.value = 'Proszę o kontakt w sprawie ' + (hotel ? 'pokoju hotelowego ' : 'apartamentu ') + name + '.';


  /* Prawa strona karty: rzut mieszkania (domyślnie), spacer 3D (od salonu) i budynek. */
  var SPACER = window.SPACERY || {}; /* data/spacery.js z tools/importuj_spacery.py */
  var stage = $('[data-stage]');
  if (stage) {
    var tabs = [].slice.call(stage.querySelectorAll('[data-stage-tab]'));
    var has = { plan: !!R, tour: !!SPACER[d.id], tower: true };
    var tourLoaded = false;
    /* spacer z osobnej paczki (folder spacery/): sam widok 360°, z przyciskiem pełnego ekranu */
    var pano = /^spacery\//.test(SPACER[d.id] || ''), zoom = $('[data-stage-zoom]'), zoomPlan = zoom.getAttribute('href');
    if (pano) { var tb = stage.querySelector('[data-stage-tab="tour"]'); tb.lastChild.textContent = 'Spacer 360°'; }
    /* pełny ekran: prawdziwy, a na iPhonie (brak tej funkcji) spacer na całe okno */
    if (pano) {
      var box = $('[data-tour-frame]'), zam = document.createElement('button');
      zam.type = 'button'; zam.className = 'stage__zam'; zam.setAttribute('aria-label', 'Zamknij pełny ekran');
      zam.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
      box.appendChild(zam);
      var naOkno = function (on) { box.classList.toggle('is-full', on); document.documentElement.classList.toggle('has-full', on); (on ? zam : zoom).focus({ preventScroll: true }); };
      zoom.addEventListener('click', function (e) {
        if (stage.getAttribute('data-view') !== 'tour') return;
        e.preventDefault();
        if (box.requestFullscreen) box.requestFullscreen().catch(function () { naOkno(true); }); else naOkno(true);
      });
      zam.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else naOkno(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('is-full')) naOkno(false); });
    }
    var show = function (k) {
      if (!has[k]) return;
      tabs.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-stage-tab') === k)); });
      [].forEach.call(stage.querySelectorAll('[data-stage-pane]'), function (p) { p.hidden = p.getAttribute('data-stage-pane') !== k; });
      zoom.hidden = !(k === 'plan' || (k === 'tour' && pano));
      if (pano) {
        zoom.setAttribute('href', k === 'tour' ? SPACER[d.id] : zoomPlan);
        zoom.setAttribute('aria-label', k === 'tour' ? 'Pełny ekran' : 'Powiększ');
        zoom.querySelector('span').textContent = k === 'tour' ? 'Pełny ekran' : 'Powiększ';
      }
      stage.setAttribute('data-view', k);
      if (k === 'tour' && !tourLoaded) {
        tourLoaded = true;
        var fr = document.createElement('iframe');
        fr.src = SPACER[d.id];
        fr.title = (hotel ? 'Pokój ' : 'Apartament ') + name + (pano ? ': spacer 360°' : ' w 3D: spacer 360° od salonu, model i rzut');
        fr.setAttribute('allowfullscreen', ''); fr.setAttribute('allow', 'fullscreen');
        $('[data-tour-frame]').appendChild(fr);
        if (hotel) {
          var nota = document.createElement('p');
          nota.className = 'stage__note'; nota.textContent = 'Wizualizacja koncepcyjna, ok. ' + String(d.m2).replace('.', ',') + ' m²';
          $('[data-tour-frame]').appendChild(nota);
        }
      }
      if (k === 'tower') window.dispatchEvent(new Event('resize'));
    };
    tabs.forEach(function (b) {
      var k = b.getAttribute('data-stage-tab'); b.hidden = !has[k];
      b.addEventListener('click', function () { show(k); });
    });
    var want = (location.hash || '').slice(1);
    show(want === 'spacer' && has.tour ? 'tour' : has.plan ? 'plan' : 'tower');
  }

  /* "Udostępnij": karta lokalu jako obrazek PNG (rysowana w przeglądarce), link i systemowe udostępnianie */
  var share = $('[data-share]'), shareOpen = $('[data-share-open]');
  if (share && share.showModal) {
    var link = new URL(href(d), location.href).href, blob = null, making = null;
    var plik = 'MY-TOWN-' + d.id + '.png', tytul = (hotel ? 'Pokój hotelowy ' : 'Apartament ') + name + ', MY-TOWN Rzeszów';
    var bSend = $('[data-share-send]'), bLink = $('[data-share-link]'), bCopy = $('[data-share-copy]'), bSave = $('[data-share-save]'), pic1 = $('[data-share-img]');
    shareOpen.hidden = false;
    $('#share-h').textContent = 'Udostępnij ' + bier;
    bSend.hidden = !navigator.share;
    if (!navigator.share) { bLink.classList.add('share__b--main'); bCopy.classList.remove('share__b--wide'); }

    var load = function (src) {
      return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
    };
    var draw = function () {
      var font = function (w, s) { return w + ' ' + s + 'px Archivo, Arial, sans-serif'; };
      var fonts = document.fonts ? Promise.all([400, 600].map(function (w) { return document.fonts.load(font(w, 40), 'Aąęłóśźż²'); })).catch(function () {}) : null;
      return Promise.all([load(R ? R.plan : $('[data-apt-img]').src), load('img/logo-mytown.png'), fonts]).then(function (r) {
        var c = document.createElement('canvas'), x = c.getContext('2d'), plan = r[0], logo = r[1];
        c.width = 1080; c.height = 1350;
        x.fillStyle = '#f3f3f3'; x.fillRect(0, 0, 1080, 1350);
        x.fillStyle = '#fff'; x.beginPath();
        x.rect(48, 48, 984, 860);
        x.fill();
        var k = Math.min(872 / plan.width, 748 / plan.height), w = plan.width * k, h = plan.height * k;
        x.imageSmoothingQuality = 'high';
        x.drawImage(plan, 540 - w / 2, 478 - h / 2, w, h);
        var put = function (t, px, py, f, col, al) { x.font = f; x.fillStyle = col; x.textAlign = al || 'left'; x.fillText(t, px, py); };
        put(name, 60, 1012, font(600, 80), '#161616');
        put(hotel ? 'Pokój hotelowy' : 'Apartament', 1020, 1012, font(400, 34), '#5a5a5a', 'right');
        /* dane w rzędzie z równymi odstępami */
        var many = specs.length > 4, fv = font(600, many ? 34 : 42), fl2 = font(400, many ? 24 : 28), px = 60;
        var cols = specs.map(function (s) {
          var v = String(s[0]).replace(/<[^>]+>/g, ''), t = String(s[1]);
          x.font = fv; var wv = x.measureText(v).width; x.font = fl2;
          return { v: v, t: t, w: Math.max(wv, x.measureText(t).width) };
        });
        var gap = (960 - cols.reduce(function (a, c) { return a + c.w; }, 0)) / (cols.length - 1);
        cols.forEach(function (c) { put(c.v, px, 1112, fv, '#161616'); put(c.t, px, 1152, fl2, '#5a5a5a'); px += c.w + gap; });
        x.fillStyle = '#dcdcdc'; x.fillRect(60, 1198, 960, 2);
        x.drawImage(logo, 60, 1236, 62 * logo.width / logo.height, 62);
        put('Aleja Piłsudskiego 34, Rzeszów', 1020, 1278, font(400, 28), '#161616', 'right');
        return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok(b); else no(); }, 'image/png'); });
      });
    };
    var make = function () {
      if (making) return;
      making = draw().then(function (b) {
        blob = b;
        pic1.src = bSave.href = URL.createObjectURL(b);
        pic1.alt = tytul + ': ' + specs.map(function (s) { return s[1] + ' ' + String(s[0]).replace(/<[^>]+>/g, ''); }).join(', ');
        bSave.download = plik;
        pic1.hidden = bSave.hidden = false;
        bCopy.hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
        bSave.classList.toggle('share__b--wide', bCopy.hidden && !navigator.share);
      }).catch(function () { making = null; share.classList.add('is-bare'); });   /* bez obrazka zostaje link */
    };
    var said = function (b, t) {
      var s = b.querySelector('span');
      if (!b._t) b._t = s.textContent;
      s.textContent = t; $('[data-share-say]').textContent = t;
      clearTimeout(b._c); b._c = setTimeout(function () { s.textContent = b._t; $('[data-share-say]').textContent = ''; }, 1800);
    };
    shareOpen.addEventListener('click', function () { share.classList.remove('is-bare'); make(); share.showModal(); document.documentElement.classList.add('earn-on'); });
    share.addEventListener('close', function () { document.documentElement.classList.remove('earn-on'); });
    share.addEventListener('click', function (e) { if (e.target === share || e.target.closest('[data-share-close]')) share.close(); });
    bSend.addEventListener('click', function () {
      var o = { title: tytul, text: tytul, url: link };
      if (blob && navigator.canShare) {
        /* link w tekście: część aplikacji gubi osobne pole url, gdy dostaje też obrazek */
        var z = { files: [new File([blob], plik, { type: 'image/png' })], title: tytul, text: tytul + '\n' + link };
        if (navigator.canShare(z)) o = z;
      }
      navigator.share(o).catch(function (e) { if (e.name !== 'AbortError') said(bSend, 'Nie udało się'); });
    });
    bLink.addEventListener('click', function () {
      var p = navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject();
      p.then(function () { said(bLink, 'Skopiowano'); }, function () { window.prompt('Link do lokalu', link); });
    });
    bCopy.addEventListener('click', function () {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () { said(bCopy, 'Skopiowano'); }, function () { said(bCopy, 'Nie udało się'); });
    });
    bSave.addEventListener('click', function () { said(bSave, 'Pobrano'); });
  }
})();

/* modele najmu: "Więcej informacji" płynnie rozwija szczegóły; gdy karty stoją obok siebie, we wszystkich trzech naraz */
(function () {
  var all = [].slice.call(document.querySelectorAll('.earn__more'));
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  all.forEach(function (d) {
    var box = document.createElement('div'), list = d.querySelector('.earn__pts');
    box.className = 'earn__fold'; d.appendChild(box); box.appendChild(list); d._box = box;
    [].forEach.call(list.children, function (li, i) { li.style.setProperty('--i', i); });
    d.querySelector('summary').addEventListener('click', function (e) {
      e.preventDefault();
      var on = !d.classList.contains('is-open'), top = d.parentNode.offsetTop;
      all.forEach(function (o) { if (o === d || o.parentNode.offsetTop === top) fold(o, on); });
    });
  });
  function fold(d, on) {
    var box = d._box, from = d.open ? box.offsetHeight : 0;
    if (d._anim) d._anim.cancel();
    d.open = true;
    var to = on ? box.firstChild.offsetHeight : 0;
    box.offsetWidth;                       /* punkty startują ukryte */
    d.classList.toggle('is-open', on);
    if (calm.matches || !box.animate) { d.open = on; return; }
    var a = d._anim = box.animate([{ height: from + 'px' }, { height: to + 'px' }],
      { duration: on ? 560 : 420, easing: 'cubic-bezier(.4,0,.15,1)', fill: 'both' });
    a.onfinish = function () { if (!on) d.open = false; a.cancel(); d._anim = null; };
  }
})();
