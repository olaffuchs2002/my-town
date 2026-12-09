/* MY-TOWN: wybór apartamentu w dwóch krokach.
   1) widok lotniczy: wybór wieży, 2) zbliżenie na wieżę (CAM 4 dla A i B, CAM 1 dla C): wybór piętra, potem lista lokali.
   Dane: window.WIEZE (data/wieze.js) i window.MIESZKANIA (data/mieszkania.js). */
(function () {
  'use strict';
  var W = window.WIEZE, M = window.MIESZKANIA;
  var stage = document.querySelector('[data-picker-stage]');
  if (!stage || !W || !M) return;

  var NS = 'http://www.w3.org/2000/svg';
  var aerialZoom = stage.querySelector('[data-aerial-zoom]');
  var svgA = stage.querySelector('[data-svg-aerial]');
  var viewLayer = stage.querySelector('[data-layer="view"]');
  var viewImg = stage.querySelector('[data-view-img]');
  var svgV = stage.querySelector('[data-svg-view]');
  var tip = stage.querySelector('[data-picker-tip]');
  var planLayer = stage.querySelector('[data-layer="plan"]'), planBox = stage.querySelector('[data-plan-box]');
  var planImg = stage.querySelector('[data-plan-img]'), planSvg = stage.querySelector('[data-plan-svg]'), PL = window.PIETRA || {};
  var back = stage.querySelector('[data-picker-back]');
  /* rzut 3D piętra (rzut-3d/tools/do_strony.py -> 3d/pietro-{F}.html); piętra bez modelu pokazują tylko 2D */
  var P3D = window.PIETRA3D || {};
  var modeBox = stage.querySelector('[data-plan-mode]'), box3d = stage.querySelector('[data-plan-3d]'), frame3d = null, frameKey = null;
  var body = document.querySelector('[data-picker-body]');
  var steps = document.querySelectorAll('[data-step]');
  var zl = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
  var m2f = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var state = { tower: null, floor: null };

  function plural(n, one, few, many) {
    if (n === 1) return one;
    var d = n % 10, t = n % 100;
    return (d >= 2 && d <= 4 && (t < 12 || t > 14)) ? few : many;
  }
  function units(t, f) { return M.filter(function (d) { return d.wieza === t && (f == null || d.pietro === f); }); }
  /* two-level flats sit on their lower floor in the data; this also finds them on the upper one */
  function upper(t, f) { return units(t).filter(function (d) { return d.poziomy && +String(d.poziomy).split('–')[1] === f; }); }
  function free(list) { return list.filter(function (d) { return d.status === 'dostępne'; }); }
  function short(v) { return v >= 1e6 ? (Math.round(v / 1e5) / 10).toString().replace('.', ',') + ' mln zł' : Math.round(v / 1000) + ' tys. zł'; }
  function minPrice(list) { return list.length ? Math.min.apply(null, list.map(function (d) { return d.cena; })) : 0; }
  function el(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function pts(str) { return str.split(' ').map(function (q) { return q.split(',').map(Number); }); }
  function box(str) {
    var p = pts(str), xs = p.map(function (a) { return a[0]; }), ys = p.map(function (a) { return a[1]; });
    return { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs), y0: Math.min.apply(null, ys), y1: Math.max.apply(null, ys) };
  }
  /* picture units (viewBox 800, drawn with cover/slice) -> % of the layer box */
  function toPct(layer, x, y) {
    var w = layer.offsetWidth, h = layer.offsetHeight, k = Math.max(w / 800, h / 800);
    var ox = (w - 800 * k) / 2, oy = (h - 800 * k) / 2;
    return [(ox + x * k) / w * 100, (oy + y * k) / h * 100];
  }

  /* camera on the aerial picture: k = 0 rest, 'hover' = a gentle move towards the tower, 'go' = the tower to the centre */
  function camera(t, mode) {
    if (!t) { aerialZoom.style.transform = ''; return; }
    var b = box(W.aerial.towers[t].outline);
    var w = aerialZoom.offsetWidth, h = aerialZoom.offsetHeight, k = Math.max(w / 800, h / 800);
    var px = (w - 800 * k) / 2 + (b.x0 + b.x1) / 2 * k - w / 2, py = (h - 800 * k) / 2 + (b.y0 + b.y1) / 2 * k - h / 2;
    var sc = mode === 'go' ? 2.3 : 1.2, f = mode === 'go' ? sc : 0.6;
    aerialZoom.style.transform = 'translate(' + (-px * f).toFixed(1) + 'px,' + (-py * f).toFixed(1) + 'px) scale(' + sc + ')';
  }
  var hovered = null;
  function hoverTower(t) {
    if (hovered === t || state.tower) return;
    hovered = t;
    Object.keys(aGroups).forEach(function (k) { aGroups[k].classList.toggle('is-hover', k === t); });
    document.querySelectorAll('[data-pick-tower]').forEach(function (b) { b.classList.toggle('is-hot', b.getAttribute('data-pick-tower') === t); });
    Object.keys(litA).forEach(function (k) { litA[k].classList.toggle('is-on', k === t); });
    stage.classList.toggle('is-hovering', !!t);
    camera(t, 'hover');
  }

  /* preload the close-up pictures later: on the first pointer over the picture, or when the page is idle */
  var preloaded = false;
  function preload() {
    if (preloaded) return; preloaded = true;
    Object.keys(litA).forEach(function (t) { litA[t].src = litA[t].dataset.src; });
    Object.keys(W.towerView).forEach(function (t) { var i = new Image(); i.decoding = 'async'; i.src = litSrc(W.towerView[t], t); });
  }
  stage.addEventListener('pointerenter', preload, { once: true });
  window.addEventListener('load', function () { (window.requestIdleCallback || function (f) { setTimeout(f, 2500); })(preload, { timeout: 4000 }); });

  /* ---------------- step 1: aerial ---------------- */
  /* the user's own photos with one tower lit; hovering a tower swaps to its photo */
  var small = window.innerWidth < 700, litA = {};
  if (W.aerial.lit) Object.keys(W.aerial.lit).forEach(function (t) {
    var im = document.createElement('img');
    im.className = 'picker__lit'; im.alt = ''; im.decoding = 'async'; im.setAttribute('aria-hidden', 'true');
    im.width = 1800; im.height = 1800;
    im.dataset.src = small ? W.aerial.lit[t].img900 : W.aerial.lit[t].img;
    aerialZoom.insertBefore(im, svgA);
    litA[t] = im;
  });
  function litSrc(v, t) { var l = W.views[v].lit && W.views[v].lit[t]; return l ? (small ? l.img900 : l.img) : (small ? (W.views[v].img900 || W.views[v].img) : W.views[v].img); }
  var aGroups = {};
  var aDefs = el('defs', {}), aMask = el('mask', { id: 'pk-amask' });
  aMask.appendChild(el('rect', { x: 0, y: 0, width: 800, height: 800, fill: '#fff' }));
  var aHole = el('polygon', { points: '0,0', fill: '#000' });
  aMask.appendChild(aHole); aDefs.appendChild(aMask); svgA.appendChild(aDefs);
  svgA.appendChild(el('rect', { x: 0, y: 0, width: 800, height: 800, class: 'pk-shade', mask: 'url(#pk-amask)' }));
  Object.keys(W.aerial.towers).forEach(function (t) {
    var g = el('g', { class: 'pk-tower', 'data-tower': t });
    g.appendChild(el('polygon', { points: W.aerial.towers[t].outline, class: 'pk-outline' }));
    svgA.appendChild(g);
    aGroups[t] = g;
  });
  var tagLayer = el('g', { class: 'pk-tags' });
  Object.keys(W.aerial.towers).forEach(function (t) {
    var b = box(W.aerial.towers[t].outline);
    var x = (b.x0 + b.x1) / 2, y = b.y0 - 36;
    var tg = el('g', { class: 'pk-tag', 'data-tower': t, transform: 'translate(' + x + ' ' + y + ')' });
    tg.appendChild(el('line', { x1: 0, y1: 14, x2: 0, y2: 34 }));
    tg.appendChild(el('circle', { r: 14 }));
    var tx = el('text', { 'text-anchor': 'middle', dy: '0.36em' }); tx.textContent = t; tg.appendChild(tx);
    tagLayer.appendChild(tg);
  });
  svgA.appendChild(tagLayer);

  /* tower meta on the buttons */
  Object.keys(W.aerial.towers).forEach(function (t) {
    var list = units(t), fr = free(list), fl = list.map(function (d) { return d.pietro; }).concat(list.filter(function (d) { return d.poziomy; }).map(function (d) { return +String(d.poziomy).split('–')[1]; }));
    var meta = document.querySelector('[data-tower-meta="' + t + '"]');
    if (meta && list.length) meta.innerHTML = '<strong>' + fr.length + ' ' + plural(fr.length, 'wolny lokal', 'wolne lokale', 'wolnych lokali') + '</strong> piętra ' + Math.min.apply(null, fl) + '–' + Math.max.apply(null, fl);
    var facts = document.querySelector('[data-tower-facts="' + t + '"]');
    if (facts && list.length) {
      var m2 = list.map(function (d) { return d.m2; }), rooms = list.map(function (d) { return d.pokoje; });
      var rMin = Math.min.apply(null, rooms), rMax = Math.max.apply(null, rooms);
      facts.innerHTML = '<div><dt>Metraże</dt><dd>' + Math.floor(Math.min.apply(null, m2)) + '–' + Math.ceil(Math.max.apply(null, m2)) + ' m²</dd></div>' +
        '<div><dt>Pokoje</dt><dd>' + (rMin === rMax ? rMin : rMin + '–' + rMax) + '</dd></div>' +
        (fr.length ? '<div><dt>Cena od</dt><dd' + (fr.some(function (d) { return d.cenaSzac; }) ? ' data-assumed' : '') + '>' + zl.format(minPrice(fr)) + ' zł</dd></div>' : '');
    }
  });
  /* ---------------- step 2: close-up of one tower ---------------- */
  var vGroup = null, floorImgs = {};
  /* cover the layer with the (non-square) view, keeping its focus box in sight */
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
  function fitView(box, layer, view) { fitBox(box, layer.offsetWidth, layer.offsetHeight, view); }
  var viewBox = stage.querySelector('[data-view-box]'), viewBg = stage.querySelector('[data-view-bg]');
  /* the user's photo with one floor lit: hovered floor first, otherwise the picked one */
  function showFloor(f) {
    var on = f != null ? String(f) : (state.floor != null ? String(state.floor) : null);
    Object.keys(floorImgs).forEach(function (k) { floorImgs[k].classList.toggle('is-on', k === on); });
  }
  function drawView(t) {
    var view = W.views[W.towerView[t]], data = view.towers[t];
    var src = litSrc(W.towerView[t], t), vb = view.vb || [800, 800];
    svgV.setAttribute('viewBox', '0 0 ' + vb[0] + ' ' + vb[1]);
    fitView(viewBox, viewLayer, view);
    if (viewImg.getAttribute('src') !== src) viewImg.setAttribute('src', src);
    if (viewBg.getAttribute('src') !== src) viewBg.setAttribute('src', src);
    viewImg.alt = 'Wieża ' + t + ' MY-TOWN z zaznaczonymi piętrami';
    viewLayer.querySelectorAll('.picker__flit').forEach(function (n) { n.parentNode.removeChild(n); });
    floorImgs = {};
    var fl = view.floorLit && view.floorLit[t];
    if (fl) Object.keys(fl).forEach(function (f) {
      var im = document.createElement('img'); im.className = 'picker__flit'; im.alt = ''; im.decoding = 'async'; im.setAttribute('aria-hidden', 'true');
      im.width = 1600; im.height = 1600; im.src = small ? fl[f].img900 : fl[f].img;
      svgV.parentNode.insertBefore(im, svgV); floorImgs[f] = im;
    });
    while (svgV.firstChild) svgV.removeChild(svgV.firstChild);
    var defs = el('defs', {});
    if (data.clip) { var cp = el('clipPath', { id: 'pk-clip' }); cp.appendChild(el('polygon', { points: data.clip })); defs.appendChild(cp); }
    var mask = el('mask', { id: 'pk-mask' });
    mask.appendChild(el('rect', { x: 0, y: 0, width: vb[0], height: vb[1], fill: '#fff' }));
    mask.appendChild(el('polygon', { points: data.outline, fill: '#000' }));
    defs.appendChild(mask);
    svgV.appendChild(defs);
    vGroup = el('g', { class: 'pk-view', 'data-tower': t });
    if (data.clip) vGroup.setAttribute('clip-path', 'url(#pk-clip)');
    Object.keys(data.floors).forEach(function (f) {
      var fl = +f;
      vGroup.appendChild(el('polygon', { points: data.floors[f], class: 'pk-floor' + (units(t, fl).length || upper(t, fl).length ? '' : ' is-empty'), 'data-floor': fl }));
    });
    svgV.appendChild(vGroup);
  }

  /* ---------------- tooltip ---------------- */
  function showTip(html, e) { tip.innerHTML = html; tip.hidden = false; moveTip(e); }
  function moveTip(e) {
    if (!e || tip.hidden) return;
    var r = stage.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var x = Math.min(Math.max(e.clientX - r.left + 18, 8), r.width - w - 8);
    var y = Math.min(Math.max(e.clientY - r.top - h - 14, 8), r.height - h - 8);
    tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function hideTip() { tip.hidden = true; }
  function towerTip(t) {
    var fr = free(units(t));
    return '<b>Wieża ' + t + '</b><span>' + fr.length + ' ' + plural(fr.length, 'wolny lokal', 'wolne lokale', 'wolnych lokali') + '</span><span>od ' + zl.format(minPrice(fr)) + ' zł</span><em>Kliknij, aby wybrać piętro</em>';
  }
  function floorTip(t, f) {
    var list = units(t, f), fr = free(list);
    if (!list.length && upper(t, f).length) { var u = upper(t, f); return '<b>Wieża ' + t + ' · piętro ' + f + '</b><span>Górny poziom ' + u.length + ' ' + plural(u.length, 'apartamentu', 'apartamentów', 'apartamentów') + ' ' + u[0].poziomy + '</span><em>Kliknij, aby zobaczyć lokale</em>'; }
    if (!list.length) return '<b>Piętro ' + f + '</b><span>Brak lokali w sprzedaży</span>';
    return '<b>Wieża ' + t + ' · piętro ' + f + '</b><span>' + fr.length + ' ' + plural(fr.length, 'wolny lokal', 'wolne lokale', 'wolnych lokali') + '</span><span>od ' + zl.format(minPrice(fr)) + ' zł</span><em>Kliknij, aby zobaczyć lokale</em>';
  }

  /* ---------------- state ---------------- */
  var titleEl = document.querySelector('.picker__title');
  function setSteps(n) {
    steps.forEach(function (s) { s.classList.toggle('is-on', +s.getAttribute('data-step') <= n); });
    if (titleEl) titleEl.textContent = n === 1 ? 'Wybierz wieżę' : n === 2 ? 'Wybierz piętro' : 'Wybierz apartament';
    stage.parentNode.classList.toggle('is-step1', n === 1);
  }
  var shownTower = null;

  function render() {
    var t = state.tower, f = state.floor;
    document.querySelectorAll('[data-pick-tower]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pick-tower') === t)); });
    back.hidden = !t || stage.parentNode.classList.contains('is-single');
    hideTip();

    if (t) {
      if (shownTower !== t) {
        drawView(t);
        camera(t, 'go');
        shownTower = t;
      }
      stage.classList.add('is-view');
      viewLayer.setAttribute('aria-hidden', 'false');
      vGroup.querySelectorAll('.pk-floor').forEach(function (p) { p.classList.toggle('is-picked', +p.getAttribute('data-floor') === f); });
      showFloor(null);
    } else {
      stage.classList.remove('is-view', 'is-hovering');
      viewLayer.setAttribute('aria-hidden', 'true');
      shownTower = null; hovered = null;
      Object.keys(aGroups).forEach(function (k) { aGroups[k].classList.remove('is-hover'); });
      camera(null);
    }

    if (!t) {
      stage.classList.remove('is-plan', 'is-3d'); planLayer.setAttribute('aria-hidden', 'true'); if (box3d) box3d.hidden = true;
      setSteps(1);
      body.innerHTML = '';
      return;
    }
    var floors = Object.keys(W.views[W.towerView[t]].towers[t].floors).map(Number).sort(function (a, b) { return b - a; });
    if (f == null) {
      stage.classList.remove('is-plan', 'is-3d'); planLayer.setAttribute('aria-hidden', 'true'); if (box3d) box3d.hidden = true;
      setSteps(2);
      /* floor tiles, top floor first: number, free flats, price from and a bar of how much is still free */
      var html = '<p class="picker__label">Wieża ' + t + ' · wybierz piętro</p><p class="ft-hint">' + (finePointer ? 'Najedź na piętro – podświetli się na zdjęciu' : 'Wybierz piętro – zobaczysz jego lokale') + '</p><div class="ftiles">';
      floors.forEach(function (fl, i) {
        var own = units(t, fl), list = own.length ? own : upper(t, fl);
        list = list.slice().sort(function (a, b) { return a.nr - b.nr; });
        var fr = free(list), go = (own.length || (PL[t] && PL[t][fl])) ? fl : (list[0] ? list[0].pietro : fl);   /* upper level of two-level flats opens their floor */
        var info = !fr.length ? 'brak wolnych<br>lokali' : own.length ? fr.length + ' ' + plural(fr.length, 'wolny', 'wolne', 'wolnych') + '<br>od ' + short(minPrice(fr)) : 'górny poziom<br>lokali ' + list[0].poziomy;
        var share = list.length ? Math.round(fr.length / list.length * 100) : 0;
        html += '<button type="button" class="fl ft" data-pick-floor="' + go + '" data-lit="' + fl + '" style="--i:' + i + '"' + (fr.length ? '' : ' disabled') +
          ' aria-label="Piętro ' + fl + ', ' + fr.length + ' ' + plural(fr.length, 'wolny lokal', 'wolne lokale', 'wolnych lokali') + '">' +
          '<b class="ft__no">' + fl + '</b><span class="ft__lab">piętro</span><span class="ft__info">' + info + '</span><i class="ft__bar"><u style="width:' + share + '%"></u></i></button>';
      });
      body.innerHTML = html + '</div>';
      return;
    }
    setSteps(3);
    var list = (units(t, f).length ? units(t, f) : upper(t, f)).sort(function (a, b) { return a.nr - b.nr; });
    var rows = list.map(function (d) {
      var label = d.wieza + ' ' + String(d.nr).padStart(3, '0'), ok = d.status === 'dostępne';
      return '<li class="' + (ok ? '' : 'is-res') + '" data-unit="' + d.id + '"><span class="pu__no">' + label + '</span><span>' + d.pokoje + ' ' + plural(d.pokoje, 'pokój', 'pokoje', 'pokoi') + '</span><span>' + m2f.format(d.m2) + ' m²</span><span class="pu__price"' + (d.cenaSzac ? ' data-assumed' : '') + '>' + zl.format(d.cena) + ' zł</span>' +
        '<a href="apartament.html?lokal=' + d.id + '">' + (ok ? 'Karta lokalu' : 'Rezerwacja') + '</a></li>';
    }).join('');
    var hasPlan = drawPlan(t, f, list);
    body.innerHTML = '<p class="picker__label"><button type="button" class="picker__up" data-floor-up>← Piętra</button> Wieża ' + t + ' · piętro ' + f + ' · ' + list.length + ' ' + plural(list.length, 'lokal', 'lokale', 'lokali') + '</p>' +
      (hasPlan ? '<p class="ft-hint">' + (finePointer ? 'Najedź na mieszkanie na rzucie lub na liście' : 'Dotknij mieszkania na rzucie, aby otworzyć kartę') + '</p>' : '') + '<ul class="picker__units">' + rows + '</ul>';
  }

  /* ---------------- step 3: floor plan with clickable flats (data/pietra.js, tools/rzuty_pieter.py) ---------------- */
  function unitLabel(d) { return d.wieza + ' ' + String(d.nr).padStart(3, '0'); }
  function fitPlan() {
    var P = planBox._p; if (!P) return;
    var W0 = planLayer.clientWidth, H0 = planLayer.clientHeight, padX = Math.max(24, W0 * .06), padTop = Math.max(24, H0 * .07), padBot = Math.max(64, H0 * .12);
    var k = Math.min((W0 - 2 * padX) / P.w, (H0 - padTop - padBot) / P.h);
    planBox.style.width = P.w * k + 'px'; planBox.style.height = P.h * k + 'px';
    planBox.style.left = (W0 - P.w * k) / 2 + 'px'; planBox.style.top = padTop + (H0 - padTop - padBot - P.h * k) / 2 + 'px';
  }
  /* przełącznik 2D / 3D w warstwie rzutu */
  function setMode(m) {
    var t = state.tower, f = state.floor, is3d = m === '3d' && !!(P3D[f] && P3D[f].url);
    stage.classList.toggle('is-3d', is3d);
    box3d.hidden = !is3d;
    modeBox.querySelectorAll('[data-mode]').forEach(function (b) {
      var on = b.getAttribute('data-mode') === (is3d ? '3d' : '2d');
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (!is3d) return;
    if (frame3d && frameKey === f + t) return;
    box3d.innerHTML = '';
    frame3d = document.createElement('iframe');
    frame3d.title = 'Rzut 3D piętra ' + f;
    var u = P3D[f].url;
    frame3d.src = u + (u.indexOf('?') < 0 ? '?' : '&') + 'embed&wieza=' + t;
    frame3d.setAttribute('allow', 'fullscreen');
    box3d.appendChild(frame3d); frameKey = f + t;
  }
  modeBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode]'); if (b) setMode(b.getAttribute('data-mode'));
  });
  /* najechanie na lokal w 3D podświetla go na liście (i odwrotnie) */
  window.addEventListener('message', function (e) {
    var m = e.data || {};
    if (!frame3d || e.source !== frame3d.contentWindow) return;
    if (m.rzut3d === 'hover') unitHover(m.id || null, true);
    if (m.rzut3d === 'otworz' && m.id) location.href = 'apartament.html?lokal=' + m.id;
  });
  function drawPlan(t, f, list) {
    /* rzut 2D: wycinek wieży z rzutu architektonicznego (PDF), jeśli jest; inaczej rzut z kart */
    var P = (PL[t] && PL[t][f]) || (P3D[f] && P3D[f].plan && P3D[f].plan[t]);   /* wieża C: wycinek z rzutu PDF architekta (tools/rzutyC) */
    modeBox.hidden = !(P && P3D[f] && P3D[f].url);
    setMode('2d');
    stage.classList.toggle('is-plan', !!P);
    planLayer.setAttribute('aria-hidden', P ? 'false' : 'true');
    if (!P) return false;
    planBox._p = P;
    planImg.src = P.img; planImg.alt = 'Rzut piętra ' + f + ' wieży ' + t;
    planSvg.setAttribute('viewBox', '0 0 ' + P.w + ' ' + P.h);
    planSvg.innerHTML = '';
    list.forEach(function (d) {
      if (!P.flats[d.id]) return;
      var parts = [].concat(P.flats[d.id]), cls = 'pp-flat' + (d.status === 'dostępne' ? '' : ' is-res');
      if (parts.length === 1) { planSvg.appendChild(el('polygon', { points: parts[0], class: cls, 'data-unit': d.id })); return; }
      var gEl = el('g', { class: cls, 'data-unit': d.id });   /* flat with a separate terrace or loggia */
      parts.forEach(function (pt) { gEl.appendChild(el('polygon', { points: pt })); });
      planSvg.appendChild(gEl);
    });
    stage.querySelector('[data-plan-cap]').textContent = 'Wieża ' + t + ' · ' + (list[0] && list[0].poziomy ? 'piętra ' + list[0].poziomy : 'piętro ' + f);
    fitPlan();
    return true;
  }
  function unitHover(id, from3d) {
    if (!from3d && frame3d && stage.classList.contains('is-3d')) frame3d.contentWindow.postMessage({ rzut3d: 'hover', id: id }, '*');
    planSvg.querySelectorAll('.pp-flat').forEach(function (p) { p.classList.toggle('is-hover', p.getAttribute('data-unit') === id); });
    body.querySelectorAll('[data-unit]').forEach(function (li) { li.classList.toggle('is-hover', li.getAttribute('data-unit') === id); });
  }
  function unitTip(d) {
    var ok = d.status === 'dostępne';
    return '<b>Apartament ' + unitLabel(d) + '</b><span>' + d.pokoje + ' ' + plural(d.pokoje, 'pokój', 'pokoje', 'pokoi') + ' · ' + m2f.format(d.m2) + ' m²</span>' +
      '<span>' + (ok ? zl.format(d.cena) + ' zł' : 'Rezerwacja') + '</span><em>Kliknij, aby zobaczyć kartę</em>';
  }
  planSvg.addEventListener('pointermove', function (e) {
    var p = e.target.closest('.pp-flat');
    if (!p) { unitHover(null); hideTip(); return; }
    var d = M.filter(function (x) { return x.id === p.getAttribute('data-unit'); })[0];
    unitHover(d.id);
    if (finePointer) showTip(unitTip(d), e);
  });
  planSvg.addEventListener('pointerleave', function () { unitHover(null); hideTip(); });
  planSvg.addEventListener('click', function (e) {
    var p = e.target.closest('.pp-flat');
    if (p) location.href = 'apartament.html?lokal=' + p.getAttribute('data-unit');
  });
  window.addEventListener('resize', fitPlan);
  function pickTower(t) { if (t) { hovered = t; aHole.setAttribute('points', W.aerial.towers[t].outline); } state.tower = t; state.floor = null; render(); }
  function pickFloor(f) { state.floor = f; render(); }

  /* ---------------- events: aerial ---------------- */
  function clearHover(svg) { svg.querySelectorAll('.is-hover').forEach(function (n) { n.classList.remove('is-hover'); }); }
  svgA.addEventListener('pointermove', function (e) {
    var g = e.target.closest('[data-tower]');
    if (!g || state.tower) { hideTip(); hoverTower(null); return; }
    var t = g.getAttribute('data-tower');
    hoverTower(t);
    if (finePointer) showTip(towerTip(t), e);
  });
  svgA.addEventListener('pointerleave', function () { hideTip(); hoverTower(null); });
  document.querySelectorAll('[data-pick-tower]').forEach(function (b) {
    b.addEventListener('mouseenter', function () { hoverTower(b.getAttribute('data-pick-tower')); });
    b.addEventListener('mouseleave', function () { hoverTower(null); });
  });
  svgA.addEventListener('click', function (e) {
    var g = e.target.closest('[data-tower]');
    if (g) pickTower(g.getAttribute('data-tower'));
  });

  /* ---------------- events: close-up ---------------- */
  svgV.addEventListener('pointermove', function (e) {
    var p = e.target.closest('.pk-floor');
    clearHover(svgV);
    if (!p || !state.tower) { hideTip(); showFloor(null); slabHover(null); return; }
    p.classList.add('is-hover');
    showFloor(+p.getAttribute('data-floor')); slabHover(+p.getAttribute('data-floor'));
    if (finePointer) showTip(floorTip(state.tower, +p.getAttribute('data-floor')), e);
  });
  svgV.addEventListener('pointerleave', function () { hideTip(); clearHover(svgV); showFloor(null); slabHover(null); });
  /* the floor under the pointer on the photo lights its slab in the section */
  function slabHover(f) { body.querySelectorAll('.fl').forEach(function (b) { b.classList.toggle('is-hover', +(b.getAttribute('data-lit') || b.getAttribute('data-pick-floor')) === f); }); }
  svgV.addEventListener('click', function (e) {
    var p = e.target.closest('.pk-floor');
    if (!p) return;
    var b = body.querySelector('.fl[data-lit="' + p.getAttribute('data-floor') + '"]');
    if (b && !b.disabled) pickFloor(+b.getAttribute('data-pick-floor'));
    else if (!p.classList.contains('is-empty')) pickFloor(+p.getAttribute('data-floor'));
  });

  document.querySelectorAll('[data-pick-tower]').forEach(function (b) {
    b.addEventListener('click', function () { pickTower(b.getAttribute('data-pick-tower')); });
  });
  back.addEventListener('click', function () { pickTower(null); });
  body.addEventListener('click', function (e) {
    var fb = e.target.closest('[data-pick-floor]');
    if (fb) { pickFloor(+fb.getAttribute('data-pick-floor')); return; }
    if (e.target.closest('[data-floor-up]')) { state.floor = null; render(); }
  });
  body.addEventListener('mouseover', function (e) {
    var fb = e.target.closest('[data-pick-floor]');
    if (!vGroup) return;
    clearHover(svgV);
    var lit = fb ? (fb.getAttribute('data-lit') || fb.getAttribute('data-pick-floor')) : null;
    if (fb) { var p = vGroup.querySelector('[data-floor="' + lit + '"]'); if (p) p.classList.add('is-hover'); }
    showFloor(fb ? +lit : null);
  });

  body.addEventListener('mouseover', function (e) {
    if (!stage.classList.contains('is-plan')) return;
    var li = e.target.closest('li[data-unit]');
    unitHover(li ? li.getAttribute('data-unit') : null);
  });
  body.addEventListener('mouseleave', function () { if (stage.classList.contains('is-plan')) unitHover(null); });
  body.addEventListener('mouseleave', function () { if (vGroup) { clearHover(svgV); showFloor(null); } });

  window.addEventListener('resize', function () { if (shownTower) fitView(viewBox, viewLayer, W.views[W.towerView[shownTower]]); });

  /* only one tower on sale: no tower step, the picker opens on its floors */
  var onSale = Object.keys(W.aerial.towers).filter(function (t) { return units(t).length; });
  var single = onSale.length === 1 ? onSale[0] : null;
  if (single) {
    stage.parentNode.classList.add('is-single');
    state.tower = single;
  } else {
    /* apartamenty.html#wieza-B opens tower B */
    var hm = /^#wieza-([ABC])$/.exec(location.hash);
    if (hm && W.aerial.towers[hm[1]]) state.tower = hm[1];
  }
  render();
})();
