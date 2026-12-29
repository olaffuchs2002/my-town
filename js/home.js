/* Strona główna: zdjęcie budynku rośnie do całego ekranu przy przewijaniu */
(function () {
  var sek = document.querySelector('[data-rosnie]'), foto = document.querySelector('[data-rosnie-foto]');
  if (!sek || !foto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function rysuj() {
    var b = sek.getBoundingClientRect(), tel = innerWidth < 861;
    var p = Math.min(1, Math.max(0, -b.top / ((b.height - innerHeight) * .8)));
    p = p * p * (3 - 2 * p);
    var y = (tel ? 28 : 22) * (1 - p), x = (tel ? 16 : 32) * (1 - p);
    foto.style.clipPath = 'inset(' + y + '% ' + x + '% ' + y + '% ' + x + '% round ' + 16 * (1 - p) + 'px)';
  }
  addEventListener('scroll', rysuj, { passive: true }); addEventListener('resize', rysuj); rysuj();
})();

/* Strona główna: trochę większe logo na pierwszym ekranie, przy przewijaniu maleje do wielkości z paska */
(function () {
  var nav = document.querySelector('[data-nav]'), logo = nav && nav.querySelector('.nav__logo'), linki = nav && nav.querySelector('.nav__links a:last-child');
  if (!logo) return;
  var skala = 1, droga = 200;
  function licz() {
    var w = logo.offsetWidth, l = linki.getBoundingClientRect(), cel;
    if (l.width) { cel = Math.min(220, innerWidth * .13, 2 * (innerWidth / 2 - l.right - 36)); droga = 120; logo.style.transformOrigin = '50% 0'; }
    else { cel = Math.min(innerWidth * .41, 164); droga = 60; logo.style.transformOrigin = '0 50%'; }
    skala = Math.max(1, cel / w); nav.dataset.prog = droga; rysuj();
  }
  function rysuj() {
    var p = Math.min(1, Math.max(0, scrollY / droga)), s = skala + (1 - skala) * p;
    logo.style.transform = s > 1.001 ? 'scale(' + s.toFixed(4) + ')' : '';
  }
  addEventListener('scroll', rysuj, { passive: true }); addEventListener('resize', licz); addEventListener('load', licz); licz();
})();

/* Mapa Google na dole strony: wczytuje się dopiero po zgodzie, wycofanie zgody ją zdejmuje */
(function () {
  var el = document.querySelector('[data-gmapa]');
  if (!el) return;
  function ustaw() {
    var jest = el.querySelector('iframe');
    if (window.mtZgoda && window.mtZgoda.ma('google')) {
      if (jest) return;
      var f = document.createElement('iframe');
      f.src = el.getAttribute('data-gmapa'); f.title = 'Mapa Google: Aleja Józefa Piłsudskiego 34, Rzeszów'; f.loading = 'lazy'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      el.replaceChildren(f); return;
    }
    if (el.firstChild && !jest) return;
    el.innerHTML = '<div class="gmap__zgoda light"><picture><source media="(max-width: 999px)" srcset="img/mapa-srednia.webp"><img src="img/mapa-szeroka.webp" alt="" loading="lazy"></picture>' +
      '<div class="gmap__wlacz"><button class="btn btn--solid" type="button">Włącz mapę Google</button><p>Google zapisze swoje cookies. <a href="polityka-prywatnosci.html#cookies">Szczegóły</a></p></div>' +
      '<small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, OpenMapTiles</small></div>';
    el.querySelector('button').addEventListener('click', function () { window.mtZgoda.daj('google'); });
  }
  document.addEventListener('mt-zgoda', ustaw); ustaw();
})();
