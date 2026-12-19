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
  $('[data-apt-eyebrow]').textContent = 'Wieża ' + d.wieza + ' · ' + (d.poziomy ? 'piętra ' : 'piętro ') + fl;
  $('[data-apt-title]').innerHTML = '<span>Apartament</span> ' + name;
  var crumb = $('[data-apt-crumb]'); crumb.textContent = 'Wieża ' + d.wieza; crumb.href = 'apartamenty.html';
  $('[data-apt-status]').innerHTML = '<span class="status status--' + (ok ? 'dostepne' : 'zarezerwowane') + '">' + (ok ? 'Dostępny' : 'Zarezerwowany') + '</span>';

  var facts = [
    ['Wieża', d.wieza],
    [d.poziomy ? 'Piętra' : 'Piętro', fl],
    ['Pokoje', d.pokoje + ' ' + plural(d.pokoje, 'pokój', 'pokoje', 'pokoi')],
    ['Metraż', m2f.format(d.m2) + ' m²']
  ];
  if (d.uwagi) facts.push(['Przestrzeń zewnętrzna', d.uwagi.charAt(0).toUpperCase() + d.uwagi.slice(1)]);
  facts.push(['Cena za m²', '<span' + (d.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(d.cenaM2) + ' zł</span>']);
  $('[data-apt-facts]').innerHTML = facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('');
  $('[data-apt-price]').innerHTML = '<span>Cena</span><b' + (d.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(d.cena) + ' zł</b>';

  /* owner models: fixed rent from 20 €/m² a month, bonus up to 15% (inwestycja.html#modele) */
  var rent = $('[data-apt-rent]'), eur = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  if (rent) {
    rent.innerHTML = '<span>Stały czynsz dla tego apartamentu</span><b>od ' + eur.format(Math.round(d.m2 * 20)) + ' €/mies.</b><em>+ bonus do 15% · 70/30 · własny wynajem →</em>';
    rent.hidden = false;
  }

  /* previous / next in the same tower */
  var tower = M.filter(function (x) { return x.wieza === d.wieza; }).sort(function (a, b) { return a.nr - b.nr; });
  var i = tower.indexOf(d), prev = tower[i - 1], next = tower[i + 1];
  $('[data-apt-pager]').innerHTML =
    (prev ? '<a href="' + href(prev) + '">← ' + label(prev) + '</a>' : '<span></span>') +
    (next ? '<a href="' + href(next) + '">' + label(next) + ' →</a>' : '<span></span>');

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
  $('[data-apt-caption]').textContent = 'Wieża ' + d.wieza + ' · ' + (d.poziomy ? 'piętra ' : 'piętro ') + fl;

  /* floor plan cut from the flat's PDF card (data/rzuty.js, tools/karty.py) */
  var R = (window.RZUTY || {})[d.id], ps = $('[data-plan]');
  if (R && ps) {
    var pimg = $('[data-plan-img]');
    pimg.src = R.plan; pimg.width = R.w; pimg.height = R.h;
    pimg.alt = 'Rzut apartamentu ' + name + ': ' + R.pomieszczenia.map(function (r) { return r[0].toLowerCase(); }).join(', ');
    $('[data-plan-h]').textContent = 'Układ apartamentu ' + name;
    /* loggias and terraces are listed after the total on the card, unnumbered */
    var no = 0;
    $('[data-plan-rooms]').innerHTML = R.pomieszczenia.map(function (r) {
      var out = !!r[2];
      return '<li' + (out ? ' class="is-out"' : '') + '><span class="plan-rooms__no">' + (out ? '' : ++no) + '</span><span>' + r[0] + (out ? ' <small>poza powierzchnią użytkową</small>' : '') + '</span><b>' + m2f.format(r[1]) + ' m²</b></li>';
    }).join('');
    $('[data-plan-total]').textContent = m2f.format(R.razem || d.m2) + ' m²';
    $('[data-plan-draw]').style.setProperty('--ar', R.w / R.h);
    var key = $('[data-plan-key]');
    key.src = R.pietroPlan; key.alt = 'Rzut piętra ' + d.pietro + ' z zaznaczonym apartamentem ' + name;
    $('[data-plan-key-cap]').textContent = /–/.test(R.poziom || '') ? 'Położenie na piętrach ' + R.poziom : 'Położenie na piętrze ' + d.pietro;
    ps.hidden = false;
  }

  /* form */
  $('[data-apt-form-h]').textContent = 'Zapytaj o apartament ' + name;
  var f = document.getElementById('f-lokal'), msg = document.getElementById('f-msg');
  if (f) f.value = name;
  if (msg) msg.value = 'Proszę o kartę lokalu ' + name + ' (wieża ' + d.wieza + ', piętro ' + d.pietro + ', ' + m2f.format(d.m2) + ' m²) i warunki umowy dzierżawy.';

  /* Spacer 360° i model 3D (na razie tylko C084). Iframe ładuje się dopiero po kliknięciu. */
  var SPACER = { C084: 'mieszkania/c84/' };
  var tour = document.querySelector('[data-tour]');
  if (tour && SPACER[d.id]) {
    var base = SPACER[d.id];
    tour.hidden = false;
    $('[data-tour-h]').textContent = 'Apartament ' + name + ' od środka';
    var poster = $('[data-tour-poster]'); poster.src = base + 'widok.jpg'; poster.alt = 'Wizualizacja wnętrza apartamentu ' + name;
    $('[data-tour-start]').addEventListener('click', function () {
      var fr = document.createElement('iframe');
      fr.src = base + 'index.html'; fr.title = 'Apartament ' + name + ' w 3D: spacer 360°, model i rzut';
      fr.setAttribute('allowfullscreen', ''); fr.setAttribute('allow', 'fullscreen');
      var box = $('[data-tour-frame]'); box.innerHTML = ''; box.appendChild(fr); box.classList.add('is-live');
    });
  }
})();
