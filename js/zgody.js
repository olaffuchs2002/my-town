/* MY-TOWN: zgody. Bez pytania zapisujemy tylko samą decyzję (localStorage „mt-zgoda”, pytamy znowu po 6 miesiącach).
   Mapy są od zewnętrznych dostawców, więc wczytują się dopiero po zgodzie (js/mapa.js i mapa Google w js/home.js).
   Nowe narzędzie (np. statystyka) = nowy wiersz w OPCJE, nowa WERSJA i start narzędzia po mtZgoda.ma('nazwa'). */
(function () {
  'use strict';
  /* Cookiebot (numer w _src/ustawienia.json): okno i zapis zgód są po jego stronie, my tylko pytamy o wynik. Mapa = kategoria „preferencje”.
     „Pokaż mapę” to zgoda na tę jedną mapę teraz, więc działa też wtedy, gdy ktoś blokuje Cookiebota. */
  if (document.getElementById('Cookiebot')) {
    var KAT = { mapa: 'preferences', google: 'marketing' }, raz = {};
    var powiedz = function () { document.dispatchEvent(new CustomEvent('mt-zgoda')); };
    window.mtZgoda = {
      ma: function (id) { return !!raz[id] || !!(window.Cookiebot && window.Cookiebot.consent && window.Cookiebot.consent[KAT[id] || id]); },
      daj: function (id) { raz[id] = true; powiedz(); }
    };
    ['CookiebotOnConsentReady', 'CookiebotOnAccept'].forEach(function (n) { window.addEventListener(n, powiedz); });
    window.addEventListener('CookiebotOnDecline', function () { raz = {}; powiedz(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-zgody]')) return;
      e.preventDefault();
      if (window.Cookiebot && window.Cookiebot.renew) window.Cookiebot.renew(); else location.href = 'polityka-prywatnosci.html#cookies';
    });
    return;
  }
  var KLUCZ = 'mt-zgoda', WERSJA = 2, WAZNA = 183 * 864e5;
  var OPCJE = [{ id: 'mapa', nazwa: 'Mapa', opis: 'Wczytuje się z OpenFreeMap. Dostawca poznaje Twój adres IP.' },
    { id: 'google', nazwa: 'Mapa Google', opis: 'Google poznaje Twój adres IP i zapisuje swoje cookies.' }];
  var stan = null;
  try { var z = JSON.parse(localStorage.getItem(KLUCZ)); if (z && z.w === WERSJA && Date.now() - z.d < WAZNA) stan = z; } catch (e) {}

  function zapisz(wybor) {
    stan = { w: WERSJA, d: Date.now() };
    OPCJE.forEach(function (o) { stan[o.id] = !!wybor[o.id]; });
    try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) {}
    document.dispatchEvent(new CustomEvent('mt-zgoda'));
  }
  function wszystkie(tak) { var w = {}; OPCJE.forEach(function (o) { w[o.id] = tak; }); return w; }
  window.mtZgoda = {
    ma: function (id) { return !!(stan && stan[id]); },
    daj: function (id) { var w = {}; OPCJE.forEach(function (o) { w[o.id] = !!(stan && stan[o.id]); }); w[id] = true; zapisz(w); okno.hidden = true; }
  };

  var okno = document.createElement('section');
  okno.className = 'zgody'; okno.hidden = true; okno.tabIndex = -1; okno.setAttribute('aria-labelledby', 'zgody-h');
  okno.innerHTML = '<h2 id="zgody-h">Pliki cookies</h2>' +
    '<p>Zapisujemy tylko Twoją decyzję. Za Twoją zgodą pokażemy też mapy OpenFreeMap i Google. Google zapisuje przy tym swoje cookies. <a href="polityka-prywatnosci.html#cookies">Więcej</a></p>' +
    '<div class="zgody__opcje" id="zgody-opcje" hidden><div class="zgody__op"><span><b>Niezbędne</b><small>Pamiętają Twoją decyzję.</small></span><em>Zawsze włączone</em></div>' +
    OPCJE.map(function (o) { return '<label class="zgody__op"><span><b>' + o.nazwa + '</b><small>' + o.opis + '</small></span><input type="checkbox" role="switch" name="' + o.id + '"></label>'; }).join('') + '</div>' +
    '<div class="zgody__btns"><button class="btn btn--line" type="button" data-z="nie">Tylko niezbędne</button><button class="btn btn--line" type="button" data-z="tak">Akceptuję</button>' +
    '<button class="btn btn--line" type="button" data-z="zapisz" hidden>Zapisz wybór</button></div>' +
    '<button class="zgody__wiecej" type="button" data-z="ustaw" aria-expanded="false" aria-controls="zgody-opcje">Ustawienia</button>';
  document.body.appendChild(okno);
  var el = function (s) { return okno.querySelector(s); };

  function szczegoly(tak) {
    el('.zgody__opcje').hidden = !tak; el('[data-z="zapisz"]').hidden = !tak;
    el('[data-z="nie"]').hidden = el('[data-z="tak"]').hidden = el('[data-z="ustaw"]').hidden = tak;
    el('[data-z="ustaw"]').setAttribute('aria-expanded', String(tak));
    OPCJE.forEach(function (o) { el('[name="' + o.id + '"]').checked = window.mtZgoda.ma(o.id); });
  }
  var wroc = null;
  function zamknij() { okno.hidden = true; if (wroc) { wroc.focus(); wroc = null; } }
  okno.addEventListener('click', function (e) {
    var b = e.target.closest('[data-z]'); if (!b) return;
    var co = b.getAttribute('data-z');
    if (co === 'ustaw') { szczegoly(true); el('.zgody__opcje input').focus(); return; }
    if (co === 'zapisz') { var w = {}; OPCJE.forEach(function (o) { w[o.id] = el('[name="' + o.id + '"]').checked; }); zapisz(w); } else zapisz(wszystkie(co === 'tak'));
    zamknij();
  });
  okno.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stan) zamknij(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-zgody]'); if (!b) return;
    e.preventDefault(); wroc = b; szczegoly(true); okno.hidden = false; okno.focus();
  });
  if (!stan) okno.hidden = false;
})();
