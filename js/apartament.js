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

  var name = label(d);
  var ok = d.status === 'dostępne';
  document.title = 'Apartament ' + name + ', wieża ' + d.wieza + ', piętro ' + d.pietro + ' | MY-TOWN Rzeszów';
  var fl = d.poziomy || d.pietro;
  var pdf = $('[data-apt-pdf]');
  if (pdf) { pdf.href = 'karty/MY-TOWN-' + d.id + '.pdf'; pdf.setAttribute('download', 'MY-TOWN-karta-' + d.id + '.pdf'); }

  $('[data-apt-title]').innerHTML = '<span class="sr-only">Apartament </span>' + name;
  var crumb = $('[data-apt-crumb]'); crumb.textContent = 'Wieża ' + d.wieza; crumb.href = 'apartamenty.html';
  $('[data-apt-status]').innerHTML = '<span class="status status--' + (ok ? 'dostepne' : 'zarezerwowane') + '">' + (ok ? 'Dostępny' : 'Zarezerwowany') + '</span>';

  /* najważniejsze dane w jednym rzędzie: metraż, pokoje, piętro, przestrzeń zewnętrzna */
  var specs = [
    [m2f.format(d.m2) + ' <small>m²</small>', 'powierzchnia'],
    [d.pokoje, plural(d.pokoje, 'pokój', 'pokoje', 'pokoi')],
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
  $('[data-apt-price]').innerHTML = '<b' + as + '>' + zl.format(d.cena) + ' zł <small>brutto</small></b><span' + as + '>' + zl.format(d.cenaM2) + ' zł/m²' + (d.cenaTaras ? ' + taras ' + zl.format(d.cenaTaras) + ' zł' : '') + '</span>';

  /* "Chcesz, aby mieszkanie zarabiało" – okno z modelami najmu */
  var eur = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }), earn = $('[data-earn]');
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
    pimg.alt = 'Rzut apartamentu ' + name + ': ' + R.pomieszczenia.map(function (r) { return r[0].toLowerCase(); }).join(', ');
    /* loggias and terraces are listed after the total on the card, unnumbered */
    var no = 0;
    $('[data-plan-rooms]').innerHTML = R.pomieszczenia.map(function (r) {
      var out = !!r[2];
      return '<li' + (out ? ' class="is-out"' : '') + '><span class="plan-rooms__no">' + (out ? '' : ++no) + '</span><span>' + r[0] + '' + '</span><b>' + m2f.format(r[1]) + ' m²</b></li>';
    }).join('');
    $('[data-plan-draw]').style.setProperty('--ar', R.w / R.h);
    var zoom = $('[data-stage-zoom]'); zoom.href = R.plan;
    var key = $('[data-plan-key]');
    key.src = R.pietroPlan; key.alt = 'Rzut piętra ' + d.pietro + ' z zaznaczonym apartamentem ' + name;
    $('[data-plan-key-cap]').textContent = /–/.test(R.poziom || '') ? 'Położenie na piętrach ' + R.poziom : 'Położenie na piętrze ' + d.pietro;
  }

  /* form */
  $('[data-apt-form-h]').textContent = 'Zapytaj o apartament ' + name;
  var f = document.getElementById('f-lokal'), msg = document.getElementById('f-msg');
  if (f) f.value = name;
  if (msg) msg.value = 'Proszę o kontakt w sprawie apartamentu ' + name + '.';


  /* Prawa strona karty: rzut mieszkania (domyślnie), spacer 3D (od salonu) i budynek. */
  var SPACER = window.SPACERY || {}; /* data/spacery.js z tools/importuj_spacery.py */
  var stage = $('[data-stage]');
  if (stage) {
    var tabs = [].slice.call(stage.querySelectorAll('[data-stage-tab]'));
    var has = { plan: !!R, tour: !!SPACER[d.id], tower: true };
    var tourLoaded = false;
    var show = function (k) {
      if (!has[k]) return;
      tabs.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-stage-tab') === k)); });
      [].forEach.call(stage.querySelectorAll('[data-stage-pane]'), function (p) { p.hidden = p.getAttribute('data-stage-pane') !== k; });
      $('[data-stage-zoom]').hidden = k !== 'plan';
      stage.setAttribute('data-view', k);
      if (k === 'tour' && !tourLoaded) {
        tourLoaded = true;
        var fr = document.createElement('iframe');
        fr.src = SPACER[d.id];
        fr.title = 'Apartament ' + name + ' w 3D: spacer 360° od salonu, model i rzut';
        fr.setAttribute('allowfullscreen', ''); fr.setAttribute('allow', 'fullscreen');
        $('[data-tour-frame]').appendChild(fr);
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
