/* Home: the location map. MapLibre GL with OpenFreeMap vector tiles (OpenStreetMap data, free for commercial use,
   no key, no cookies), restyled to the site's light greys, buildings in 3D and MY-TOWN raised as a dark block.
   The camera flies in once when the map comes into view. */
(function () {
  var el = document.querySelector('[data-map]');
  if (!el || !window.maplibregl) return;
  var HOME = [22.00395, 50.04140];            // [lng, lat] Aleja Józefa Piłsudskiego 34
  var SITE = [[22.0036184,50.0414546],[22.0036315,50.0411857],[22.0043459,50.0412048],[22.0043342,50.0413441],
              [22.0041944,50.0413407],[22.0041026,50.0413384],[22.0040918,50.0415077],[22.0040889,50.0415530],
              [22.0038463,50.0415547],[22.0038493,50.0415101],[22.0038525,50.0414614],[22.0036184,50.0414546]];
  var PLACES = [
    { name: 'Dworce PKP i PKS', note: '200 m', at: [22.00560, 50.04262] },
    { name: 'Galeria Rzeszów', note: '400 m', at: [21.99816, 50.04236] },
    { name: 'Rynek', note: '550 m', at: [22.00512, 50.03752] }
  ];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function wide() { return el.clientWidth >= 900; }
  function view() {
    return { center: HOME, zoom: wide() ? 16.1 : 14.9, pitch: 52, bearing: -28,
             padding: wide() ? { left: Math.min(440, el.clientWidth * 0.32), top: 40, right: 0, bottom: 0 } : { top: 60, left: 0, right: 0, bottom: 0 } };
  }

  function start() {
    var map;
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
        if (l.type === 'symbol') { set(l.id, 'text-color', '#707478'); set(l.id, 'text-halo-color', '#ffffff'); set(l.id, 'text-halo-width', 1.4); }
      });
      if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', 'none');
      var firstLabel = (map.getStyle().layers.find(function (l) { return l.type === 'symbol'; }) || {}).id;

      // the city in 3D
      map.addLayer({ id: 'mt-buildings', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
        paint: {
          'fill-extrusion-color': '#eceef1',
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 9],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true
        } }, firstLabel);
      // MY-TOWN: the plot raised to the towers' 55 m
      map.addSource('mt-site', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [SITE] } } });
      map.addLayer({ id: 'mt-site', type: 'fill-extrusion', source: 'mt-site',
        paint: { 'fill-extrusion-color': '#24272c', 'fill-extrusion-height': 55, 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.96 } }, firstLabel);

      PLACES.forEach(function (p) {
        var d = document.createElement('div'); d.className = 'mt-poi';
        d.innerHTML = '<i></i><span><b>' + p.name + '</b><em>' + p.note + '</em></span>';
        new maplibregl.Marker({ element: d, anchor: 'left', offset: [-6, 0] }).setLngLat(p.at).addTo(map);
      });
      var pin = document.createElement('div'); pin.className = 'mt-pin';
      pin.innerHTML = '<div class="mt-pin__tag"><img src="img/logo-mytown.png" alt="MY-TOWN" width="372" height="96"></div><i class="mt-pin__stem"></i><i class="mt-pin__dot"></i>';
      new maplibregl.Marker({ element: pin, anchor: 'bottom', offset: [0, 7] }).setLngLat(HOME).addTo(map);

      var v = view();
      if (reduce) map.jumpTo(v); else map.flyTo(Object.assign({ duration: 3600, curve: 1.2, essential: true }, v));
    });
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { map.resize(); map.easeTo(Object.assign({ duration: 0 }, view())); }, 250); });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '0px 0px -20% 0px' });
    io.observe(el);
  } else start();
})();
