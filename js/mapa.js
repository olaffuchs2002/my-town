/* Home: the location map. MapLibre GL with OpenFreeMap vector tiles (OpenStreetMap data, free for commercial use,
   no key, no cookies; loads only after consent, js/zgody.js), restyled to the site's light greys, buildings in 3D and MY-TOWN raised as a dark block.
   The camera flies in once when the map comes into view. */
(function () {
  var el = document.querySelector('[data-map]');
  if (!el) return;
  var HOME = [22.00395, 50.04140];            // [lng, lat] Aleja Józefa Piłsudskiego 34
  var SITE = [[22.0036184,50.0414546],[22.0036315,50.0411857],[22.0043459,50.0412048],[22.0043342,50.0413441],
              [22.0041944,50.0413407],[22.0041026,50.0413384],[22.0040918,50.0415077],[22.0040889,50.0415530],
              [22.0038463,50.0415547],[22.0038493,50.0415101],[22.0038525,50.0414614],[22.0036184,50.0414546]];
  /* key places; distances given by the client (recording, December 2026) */
  var PLACES = [
    { name: 'Urząd Wojewódzki', note: '100 m', at: [22.00190, 50.04017] },
    { name: 'Dworzec PKS', note: '100 m', at: [22.00477, 50.04225], down: 14 },
    { name: 'Dworzec PKP', note: '200 m', at: [22.00606, 50.04299] },
    { name: 'Rynek', note: '350 m', at: [22.00496, 50.03749] },
    { name: 'Galeria Rzeszów', note: '350 m', at: [21.99816, 50.04236] },
    { name: 'Urząd Marszałkowski', note: '450 m', at: [21.99769, 50.04088] }
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wide() { return el.clientWidth >= 900; }
  /* camera that holds MY-TOWN and every place, labels included (they hang to the right of their dot) */
  function view(map) {
    var w = wide(), bounds = new maplibregl.LngLatBounds(HOME, HOME);
    PLACES.forEach(function (p) { bounds.extend(p.at); });
    var pad = w ? { left: Math.min(360, el.clientWidth * 0.26) + 30, top: 70, right: 190, bottom: 50 } : { top: 70, left: 30, right: 40, bottom: 30 };
    var cam = map.cameraForBounds(bounds, { padding: pad, bearing: -18, pitch: 32, maxZoom: 16.2 });
    return Object.assign({ pitch: 32, bearing: -18 }, cam);
  }


  /* phones: numbered dots on the map, names and distances in a list under it */
  var legend = document.createElement('ol'); legend.className = 'gmap__legend';
  legend.innerHTML = PLACES.map(function (p, n) { return '<li><i>' + (n + 1) + '</i><span>' + p.name + '</span><b>' + p.note + '</b></li>'; }).join('');
  (el.closest('.gmap__frame') || el).insertAdjacentElement('afterend', legend);

  var map = null;
  function start() {
    if (map || !zgoda()) return;
    try {
      map = new maplibregl.Map({
        container: el, style: 'https://tiles.openfreemap.org/styles/positron',
        center: HOME, zoom: 14.4, pitch: 0, bearing: 0, maxZoom: 18.5, minZoom: 12,
        cooperativeGestures: true, attributionControl: false, fadeDuration: 0,
        locale: {
          'CooperativeGesturesHandler.WindowsHelpText': 'Użyj Ctrl i kółka myszy, aby przybliżyć mapę',
          'CooperativeGesturesHandler.MacHelpText': 'Użyj ⌘ i kółka myszy, aby przybliżyć mapę',
          'CooperativeGesturesHandler.MobileHelpText': 'Przesuń mapę dwoma palcami',
          'NavigationControl.ZoomIn': 'Przybliż', 'NavigationControl.ZoomOut': 'Oddal', 'NavigationControl.ResetBearing': 'Obróć na północ'
        }
      });
    } catch (e) { el.classList.add('is-failed'); return; }
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    map.on('load', function () {
      var set = function (id, prop, val) { if (map.getLayer(id)) map.setPaintProperty(id, prop, val); };
      // the site's palette: cool white ground, pale park green, grey-blue water, white streets with a hairline edge
      set('background', 'background-color', '#f4f5f6');
      set('park', 'fill-color', '#e4ebe3');
      set('landcover_wood', 'fill-color', '#e0e8de');
      set('landuse_residential', 'fill-color', '#f0f1f2');
      set('water', 'fill-color', '#d3dde6');
      set('waterway', 'line-color', '#d3dde6');
      ['highway_minor', 'highway_major_inner', 'highway_major_subtle'].forEach(function (id) { set(id, 'line-color', '#ffffff'); });
      set('highway_major_casing', 'line-color', '#dcdfe2');
      ['railway', 'railway_transit', 'railway_service'].forEach(function (id) { set(id, 'line-color', '#c9cdd1'); });
      map.getStyle().layers.forEach(function (l) {
        if (l.type === 'symbol') map.setLayoutProperty(l.id, 'visibility', 'none');   // only our own places are named
      });
      if (map.setLight) map.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.12 });   // soft: no dark walls
      if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none');
      var firstLabel = (map.getStyle().layers.find(function (l) { return l.type === 'symbol'; }) || {}).id;

      // the city in 3D
      map.addLayer({ id: 'mt-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
        paint: {
          'fill-extrusion-color': '#e9ebee',
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 9],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.75, 'fill-extrusion-vertical-gradient': false
        } }, firstLabel);
      // MY-TOWN: the plot raised to the towers' 55 m
      map.addSource('mt-site', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [SITE] } } });
      map.addLayer({ id: 'mt-site', type: 'fill-extrusion', source: 'mt-site',
        paint: { 'fill-extrusion-color': '#24272c', 'fill-extrusion-height': 55, 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.96 } }, firstLabel);

      PLACES.forEach(function (p, n) {
        var d = document.createElement('div'); d.className = 'mt-poi';
        d.innerHTML = '<i>' + (n + 1) + '</i><span' + (p.down ? ' style="transform:translateY(' + p.down + 'px)"' : '') + '>' + p.name + '</span>';
        new maplibregl.Marker({ element: d, anchor: 'left', offset: [-6, 0] }).setLngLat(p.at).addTo(map);
      });
      var pin = document.createElement('div'); pin.className = 'mt-pin';
      pin.innerHTML = '<div class="mt-pin__tag"><img src="img/logo-mytown.png" alt="MY-TOWN" width="372" height="96"></div><i class="mt-pin__stem"></i><i class="mt-pin__dot"></i>';
      new maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, 7] }).setLngLat(HOME).addTo(map);

      var v = view(map);
      if (reduce) map.jumpTo(v); else map.flyTo(Object.assign({ duration: 3600, curve: 1.2, essential: true }, v));
    });
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { if (!map) return; map.resize(); map.easeTo(Object.assign({ duration: 0 }, view(map))); }, 250); });
  }

  /* biblioteka mapy (800 KB) dopiero, gdy ktoś zbliża się do mapy; przelot kamery, gdy mapa jest na ekranie */
  var czeka, biblioteka = function () {
    return czeka || (czeka = new Promise(function (ok, nie) {
      var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'lib/maplibre-gl.css'; document.head.appendChild(c);
      var s = document.createElement('script'); s.src = 'lib/maplibre-gl.js'; s.onload = ok; s.onerror = nie; document.head.appendChild(s);
    }));
  };
  var rusz = function () { biblioteka().then(start, function () { el.classList.add('is-failed'); }); };
  var io = null, blisko = null;
  function pilnuj() {
    if (map || io) return;
    if (!('IntersectionObserver' in window)) { rusz(); return; }
    blisko = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { blisko.disconnect(); biblioteka().catch(function () {}); } }, { rootMargin: '1200px 0px' });
    io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); rusz(); } }, { rootMargin: '0px 0px -20% 0px' });
    blisko.observe(el); io.observe(el);
  }
  /* bez zgody w miejscu mapy jest przycisk; wycofanie zgody zdejmuje mapę */
  function zgoda() { return !window.mtZgoda || window.mtZgoda.ma('mapa'); }
  function ustaw() {
    var p = el.querySelector('.gmap__zgoda');
    if (zgoda()) { if (p) p.remove(); pilnuj(); return; }
    if (io) { io.disconnect(); blisko.disconnect(); io = null; }
    if (map) { map.remove(); map = null; }
    if (p) return;
    p = document.createElement('div'); p.className = 'gmap__zgoda light';
    /* gotowy obraz tej samej mapy z naszego serwera; żywa mapa dopiero po kliknięciu */
    p.innerHTML = '<picture><source media="(max-width: 640px)" srcset="img/mapa-telefon.webp"><source media="(max-width: 999px)" srcset="img/mapa-srednia.webp"><img src="img/mapa-szeroka.webp" alt="Mapa okolicy MY-TOWN: urzędy, dworce, Galeria Rzeszów i Rynek" loading="lazy"></picture>'
      + '<div class="gmap__wlacz"><button class="btn btn--solid" type="button">Włącz mapę</button><p>Wczyta się z OpenFreeMap. <a href="polityka-prywatnosci.html#cookies">Szczegóły</a></p></div>'
      + '<small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, OpenMapTiles</small>';
    p.querySelector('button').addEventListener('click', function () { window.mtZgoda.daj('mapa'); rusz(); });
    el.appendChild(p);
  }
  document.addEventListener('mt-zgoda', ustaw);
  ustaw();
})();
