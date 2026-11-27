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
    document.querySelector('.apt-more').hidden = true;
    return;
  }

  var name = label(d);
  var ok = d.status === 'dostępne';
  document.title = 'Apartament ' + name + ', wieża ' + d.wieza + ', piętro ' + d.pietro + ' | MY-TOWN Rzeszów';
  $('[data-apt-eyebrow]').textContent = 'Wieża ' + d.wieza + ' · piętro ' + d.pietro;
  $('[data-apt-title]').innerHTML = '<span>Apartament</span> ' + name;
  var crumb = $('[data-apt-crumb]'); crumb.textContent = 'Wieża ' + d.wieza; crumb.href = 'apartamenty.html#wieza-' + d.wieza;
  $('[data-apt-status]').innerHTML = '<span class="status status--' + (ok ? 'dostepne' : 'zarezerwowane') + '">' + (ok ? 'Dostępny' : 'Zarezerwowany') + '</span>';

  var facts = [
    ['Wieża', d.wieza],
    ['Piętro', d.pietro],
    ['Pokoje', d.pokoje + ' ' + plural(d.pokoje, 'pokój', 'pokoje', 'pokoi')],
    ['Metraż', m2f.format(d.m2) + ' m²']
  ];
  if (d.uwagi) facts.push(['Przestrzeń zewnętrzna', d.uwagi.charAt(0).toUpperCase() + d.uwagi.slice(1)]);
  facts.push(['Cena za m²', '<span' + (d.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(d.cenaM2) + ' zł</span>']);
  $('[data-apt-facts]').innerHTML = facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('');
  $('[data-apt-price]').innerHTML = '<span>Cena</span><b' + (d.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(d.cena) + ' zł</b>';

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
    var img = $('[data-apt-img]');
    img.src = window.innerWidth < 700 ? (view.img900 || view.img) : view.img;
    var defs = el('defs', {});
    var mask = el('mask', { id: 'apt-mask' });
    mask.appendChild(el('rect', { x: 0, y: 0, width: 800, height: 800, fill: '#fff' }));
    mask.appendChild(el('polygon', { points: data.outline, fill: '#000' }));
    defs.appendChild(mask);
    if (data.clip) { var cp = el('clipPath', { id: 'apt-clip' }); cp.appendChild(el('polygon', { points: data.clip })); defs.appendChild(cp); }
    svg.appendChild(defs);
    svg.appendChild(el('rect', { x: 0, y: 0, width: 800, height: 800, class: 'pk-dim pk-dim--on', mask: 'url(#apt-mask)' }));
    var g = el('g', data.clip ? { 'clip-path': 'url(#apt-clip)' } : {});
    g.appendChild(el('polygon', { points: data.outline, class: 'apt-tower' }));
    if (data.floors[d.pietro]) g.appendChild(el('polygon', { points: data.floors[d.pietro], class: 'apt-floor' }));
    svg.appendChild(g);
  }
  $('[data-apt-caption]').textContent = 'Wieża ' + d.wieza + ' · piętro ' + d.pietro;

  /* other flats on this floor */
  var same = M.filter(function (x) { return x.wieza === d.wieza && x.pietro === d.pietro && x.id !== d.id; }).sort(function (a, b) { return a.nr - b.nr; });
  $('[data-apt-more-h]').textContent = same.length ? 'Inne apartamenty na piętrze ' + d.pietro : 'Jedyny lokal na tym piętrze';
  $('[data-apt-more]').innerHTML = same.map(function (x) {
    return '<li><a href="' + href(x) + '"><span class="am__no">' + label(x) + '</span><span>' + x.pokoje + ' ' + plural(x.pokoje, 'pokój', 'pokoje', 'pokoi') + '</span><span>' + m2f.format(x.m2) + ' m²</span><span' + (x.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(x.cena) + ' zł</span></a></li>';
  }).join('');

  /* form */
  $('[data-apt-form-h]').textContent = 'Zapytaj o apartament ' + name;
  var f = document.getElementById('f-lokal'), msg = document.getElementById('f-msg');
  if (f) f.value = name;
  if (msg) msg.value = 'Proszę o kartę lokalu ' + name + ' (wieża ' + d.wieza + ', piętro ' + d.pietro + ', ' + m2f.format(d.m2) + ' m²) i warunki umowy dzierżawy.';
})();
