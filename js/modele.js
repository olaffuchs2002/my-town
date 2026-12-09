/* Inwestycja: przykład stałego czynszu (od 20 €/m² miesięcznie, bonus do 15%). */
(function () {
  var box = document.querySelector('[data-calc]'); if (!box) return;
  var r = box.querySelector('[data-calc-range]'), f = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  var RATE = 20, BONUS = 0.15;
  function upd() {
    var m = +r.value;
    box.querySelector('[data-calc-m2]').textContent = m;
    box.querySelector('[data-calc-base]').textContent = f.format(m * RATE);
    box.querySelector('[data-calc-bonus]').textContent = f.format(Math.round(m * RATE * (1 + BONUS)));
    r.style.setProperty('--p', ((m - r.min) / (r.max - r.min) * 100) + '%');
  }
  r.addEventListener('input', upd); upd();
})();
