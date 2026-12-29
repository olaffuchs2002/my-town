/* Lokale usługowe: mapa trzech poziomów. Kliknięty lokal pokazuje metraż i trafia do formularza. */
(function () {
  var plan = document.querySelector('[data-plan]'); if (!plan) return;
  var tabs = document.querySelector('[data-tabs]'), lista = plan.querySelector('[data-lista]'), karta = plan.querySelector('[data-karta]');
  var pole = document.querySelector('[data-wybor]'), q = function (s) { return karta.querySelector(s); }, START = { 0: 'p1', 1: 'q7', 2: 're' }, teraz = null, auto = '';
  var tel = window.matchMedia('(max-width: 760px)');
  var mapa = function (l) { return plan.querySelector('[data-lvl="' + l + '"]'); };
  var nazwa = function (d) { return d.n + ' ' + d.m + ' m²'; };

  function wybierz(id) {
    plan.querySelectorAll('[data-u]').forEach(function (g) { var on = g.getAttribute('data-u') === id; g.setAttribute('aria-pressed', String(on)); if (on) teraz = g.dataset; });
    lista.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === id)); });
    podswietl();
    q('[data-k-p]').textContent = (teraz.n === 'Lokal' ? 'Lokal' : teraz.n) + ', ' + teraz.p.toLowerCase();
    q('[data-k-m]').textContent = teraz.m + ' m²';
    q('[data-k-o]').textContent = teraz.o;
    q('[data-k-a]').hidden = /^(Lobby|Recepcja)/.test(teraz.n);   /* część hotelu, nie do wynajęcia */
    q('[data-k-a]').textContent = teraz.n === 'Lokal' ? 'Zapytaj o ten lokal' : 'Zapytaj o miejsce';
  }
  /* wybrany lokal: druga, niebieska wersja makiety przycięta do jego obrysu */
  function podswietl() {
    var m = plan.querySelector('.mk:not([hidden])'), s = m.querySelector(tel.matches ? '.mk__s--p' : '.mk__s--l'), h = s.viewBox.baseVal.height;
    var hi = m.querySelector('[data-hi]'), d = s.querySelector('[data-pole="' + teraz.u + '"]').getAttribute('d');
    /* pole z kilku części: jeden wielokąt, części połączone zerową linią przez pierwszy punkt */
    var cz = d.slice(1, -1).split('ZM').map(function (c) { return c.split('L').map(function (p) { p = p.split(','); return p[0] / 10 + '% ' + p[1] / h * 100 + '%'; }); }), pkt = [];
    cz.forEach(function (c) { pkt = pkt.concat(c, c[0], cz[0][0]); });
    hi.style.clipPath = 'polygon(' + pkt.join(',') + ')';
    hi.loading = 'eager';
    hi.classList.remove('is-on'); void hi.offsetWidth; hi.classList.add('is-on');
  }
  function poziom(l) {
    tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === String(l))); });
    [0, 1, 2].forEach(function (k) { mapa(k).toggleAttribute('hidden', k !== l); });
    /* telefon: te same lokale jako przyciski pod mapą */
    lista.innerHTML = [].map.call(mapa(l).querySelectorAll('[data-u]'), function (g) { var d = g.dataset;
      return '<button type="button" value="' + d.u + '">' + (d.n === 'Lokal' ? d.m + ' m²' : d.n) + '</button>'; }).join('');
    wybierz(START[l]);
  }
  tabs.addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (b) poziom(+b.getAttribute('data-l')); });
  plan.addEventListener('click', function (e) {
    var g = e.target.closest('[data-u]'), s = e.target.closest('[data-pole]'), b = e.target.closest('[data-lista] button');
    if (s) wybierz(s.getAttribute('data-pole')); else if (g) wybierz(g.getAttribute('data-u')); else if (b) wybierz(b.value);
  });
  tel.addEventListener('change', podswietl);
  q('[data-k-a]').addEventListener('click', function () {
    if (!pole || (pole.value && pole.value !== auto)) return;   /* nie nadpisuj tego, co ktoś sam wpisał */
    pole.value = auto = nazwa(teraz) + ', ' + teraz.p.toLowerCase();
  });
  poziom(0);
})();
