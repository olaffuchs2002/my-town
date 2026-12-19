/* Lokale usługowe: przełącznik rzutów poziomów podium. */
(function () {
  var tabs = document.querySelector('[data-levels]'); if (!tabs) return;
  var img = document.querySelector('[data-level-img]'), link = document.querySelector('[data-level-link]');
  var ALT = { '0': 'Rzut poziomu 0: pasaż, gastronomia i lokale usługowe', '0a': 'Rzut antresoli poziomu 0', '1': 'Rzut poziomu +1: usługi i siłownia', '-1': 'Rzut poziomu -1: garaż podziemny' };
  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-level]'); if (!b) return;
    var l = b.getAttribute('data-level');
    tabs.querySelectorAll('[data-level]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
    img.classList.add('is-swap');
    setTimeout(function () {
      img.srcset = 'img/podium/poziom' + l + '-1200.webp 1200w, img/podium/poziom' + l + '.webp 2400w';
      img.src = 'img/podium/poziom' + l + '-1200.webp'; img.alt = ALT[l]; link.href = 'img/podium/poziom' + l + '.webp';
      img.onload = function () { img.classList.remove('is-swap'); };
    }, 180);
  });
})();

/* Pasek stref: podświetla strefę, którą właśnie widać. */
(function () {
  var nav = document.querySelector('[data-zonenav]'); if (!nav || !('IntersectionObserver' in window)) return;
  var links = [].slice.call(nav.querySelectorAll('a'));
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('is-on', on);
        if (on && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' });
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
})();
