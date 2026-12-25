/* MY-TOWN: wyszukiwarka mieszkań. Dane: data/mieszkania.js (window.MIESZKANIA), generowane z arkusza
   "Europa 2026.xlsx" skryptem tools/generuj_mieszkania.py. Filtry: pokoje, metraż, cena, wieża, sortowanie. */
(function () {
  'use strict';
  var DANE = (window.MIESZKANIA || []).slice();
  var form = document.getElementById('finder');
  if (!form || !DANE.length) return;

  var tbody = document.querySelector('[data-rows]');
  var countEl = document.querySelector('[data-count]');
  var emptyEl = document.querySelector('[data-empty]');
  var zl = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  var m2f = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function uniqSorted(arr) {
    return arr.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  }
  function plural(n, one, few, many) {
    if (n === 1) return one;
    var d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && (t < 12 || t > 14)) ? few : many;
  }
  function cenaKr(v) {
    return v >= 1e6 ? (zl.format(Math.round(v / 1e4) / 100).replace(/\s/g, ' ') + ' mln zł') : (zl.format(Math.round(v / 1e3)) + ' tys. zł');
  }

  /* Each slider moves through the real values (quantiles), so the many small flats and the few large
     ones both get a usable share of the track. */
  function setupRange(key, values, fmt) {
    var box = form.querySelector('[data-range="' + key + '"]');
    var lo = box.querySelector('input[name="' + key + 'min"]');
    var hi = box.querySelector('input[name="' + key + 'max"]');
    var out = box.querySelector('[data-out]');
    var track = box.querySelector('.range__track');
    var last = values.length - 1;
    [lo, hi].forEach(function (el) { el.min = 0; el.max = last; el.step = 1; });
    lo.value = 0; hi.value = last;
    function paint() {
      var a = +lo.value, b = +hi.value;
      if (a > b) { if (document.activeElement === lo) { lo.value = b; a = b; } else { hi.value = a; b = a; } }
      track.style.setProperty('--lo', (a / last * 100) + '%');
      track.style.setProperty('--hi', (b / last * 100) + '%');
      out.textContent = fmt(values[a]) + ' – ' + fmt(values[b]);
      lo.setAttribute('aria-valuetext', fmt(values[a]));
      hi.setAttribute('aria-valuetext', fmt(values[b]));
    }
    lo.addEventListener('input', function () { paint(); render(); });
    hi.addEventListener('input', function () { paint(); render(); });
    paint();
    return {
      min: function () { return values[+lo.value]; },
      max: function () { return values[+hi.value]; },
      full: function () { return +lo.value === 0 && +hi.value === last; },
      reset: function () { lo.value = 0; hi.value = last; paint(); }
    };
  }

  var rM2 = setupRange('m2', uniqSorted(DANE.map(function (d) { return Math.floor(d.m2); }).concat([Math.ceil(Math.max.apply(null, DANE.map(function (d) { return d.m2; })))])), function (v) { return zl.format(v) + ' m²'; });
  var rCena = setupRange('cena', uniqSorted(DANE.filter(function (d) { return d.cena; }).map(function (d) { return Math.round(d.cena / 10000) * 10000; })), cenaKr);

  function val(name) {
    var el = form.elements[name];
    if (!el) return '';
    if (el instanceof RadioNodeList) return el.value;
    return el.value;
  }

  function filtered() {
    var pokoje = val('pokoje'), wieza = val('wieza'), sort = val('sort');
    var m2min = rM2.min(), m2max = rM2.max() + 0.999;
    var cmin = rCena.min() - 5000, cmax = rCena.max() + 5000;
    var res = DANE.filter(function (d) {
      if (pokoje) { if (pokoje === '4') { if (d.pokoje < 4) return false; } else if (d.pokoje !== +pokoje) return false; }
      if (wieza && d.wieza !== wieza) return false;
      if (d.m2 < m2min || d.m2 > m2max) return false;
      if (d.cena ? (d.cena < cmin || d.cena > cmax) : !rCena.full()) return false;   /* bez ceny: widoczne, dopóki nikt nie zawęża ceny */
      return true;
    });
    var s = sort.split('-'), k = s[0], dir = s[1] === 'desc' ? -1 : 1;
    var key = k === 'cena' ? 'cena' : k === 'm2' ? 'm2' : 'pietro';
    res.sort(function (a, b) { if (key === 'cena' && !a.cena !== !b.cena) return a.cena ? -1 : 1; return ((a[key] || 0) - (b[key] || 0)) * dir || a.id.localeCompare(b.id, 'pl', { numeric: true }); });
    return res;
  }

  var PAGE = 12, shown = PAGE, lastList = [];
  var moreBtn = document.querySelector('[data-more]');
  var STATUS = { 'dostępne': ['ok', 'Dostępne'], 'zarezerwowane': ['res', 'Rezerwacja'], 'sprzedane': ['sold', 'Sprzedane'] };

  /* small plan cut from the flat's PDF card (tools/karty.py) */
  function thumb(d) {
    return '<span class="apt-card__thumb"><img src="img/rzuty/' + d.id + '-mini.webp" alt="" loading="lazy" decoding="async"></span>';
  }

  function card(d) {
    var label = d.wieza + ' ' + String(d.nr).padStart(3, '0');
    var st = STATUS[d.status] || STATUS['dostępne'];
    var assumed = d.cenaSzac ? ' data-assumed' : '';
    var hotel = d.typ === 'hotel', area = d.m2Szac ? 'ok. ' + Math.round(d.m2) + ' m²' : m2f.format(d.m2) + ' m²';
    return '<a class="apt-card" href="apartament.html?lokal=' + d.id + '" aria-label="' + (hotel ? 'Pokój hotelowy ' : 'Apartament ') + label + ', ' + area + ', ' + st[1] + '">' +
      '<span class="apt-card__top"><span class="apt-card__no">' + label + '</span><span class="badge badge--' + st[0] + '">' + st[1] + '</span></span>' +
      '<span class="apt-card__plan">' + thumb(d) + '</span>' +
      '<span class="apt-card__m2">' + area + '</span>' +
      /* one line, each fact once: rooms · floor · outdoor space */
      '<span class="apt-card__meta">' + [hotel ? 'pokój hotelowy' : d.pokoje + ' ' + plural(d.pokoje, 'pokój', 'pokoje', 'pokoi'), 'piętro ' + (d.poziomy || d.pietro)]
        .concat(d.uwagi ? [d.uwagi.replace(/ (\d+),\d+ m²/g, ' $1 m²')] : []).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</span>' +
      '<span class="apt-card__foot"><span class="apt-card__price"' + assumed + '>' + (d.cena ? zl.format(d.cena) + ' zł' : 'Zapytaj o cenę') + '</span>' +
      '<span class="apt-card__go" aria-hidden="true"><svg viewBox="0 0 16 10"><path d="M0 5h14M10 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></span></span>' +
      '</a>';
  }

  function paint() {
    tbody.innerHTML = lastList.slice(0, shown).map(card).join('');
    if (moreBtn) {
      var left = lastList.length - shown;
      moreBtn.parentNode.hidden = left <= 0;
      moreBtn.textContent = 'Pokaż więcej apartamentów (' + Math.max(0, left) + ')';
    }
  }

  function render() {
    lastList = filtered();
    shown = PAGE;
    paint();
    emptyEl.hidden = lastList.length > 0;
    var ceny = lastList.map(function (d) { return d.cena; }).filter(Boolean);
    countEl.textContent = lastList.length + ' ' + plural(lastList.length, 'lokal', 'lokale', 'lokali') +
      (ceny.length ? ', od ' + zl.format(Math.min.apply(null, ceny)) + ' zł' : '');
  }
  if (moreBtn) moreBtn.addEventListener('click', function () { shown += PAGE; paint(); });

  form.addEventListener('change', function (e) { if (e.target.type !== 'range') render(); });

  document.querySelector('[data-reset]').addEventListener('click', function () {
    form.reset(); rM2.reset(); rCena.reset(); render();
  });

  /* the nav panel's links preset a filter */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-filtr-pokoje], [data-filtr-wieza]');
    if (!a) return;
    form.reset(); rM2.reset(); rCena.reset();
    var p = a.getAttribute('data-filtr-pokoje'), w = a.getAttribute('data-filtr-wieza');
    if (p) { var r = form.querySelector('input[name="pokoje"][value="' + p + '"]'); if (r) r.checked = true; }
    if (w) form.elements.wieza.value = w;
    render();
  });

  render();
})();
