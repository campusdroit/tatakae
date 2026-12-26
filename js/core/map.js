// Carte MapLibre aux couleurs de TATAKAE. La bibliothèque (js/vendor, licence BSD-3) n'est chargée qu'à l'ouverture d'une carte.
// Les carreaux passent par js/core/geo.js : copie téléchargée d'abord, réseau ensuite.
import { tile, online } from './geo.js';
import { viewGet, viewSet } from './trackdb.js';
import { esc } from './ui.js';

const LIB = '../vendor/maplibre-6.23.1/maplibre-gl'; let lib = null;
const load = () => (lib ||= (async () => {
  const href = new URL(`${LIB}.css`, import.meta.url).href; if (!document.querySelector(`link[href="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.prepend(l); }
  const m = await import(`${LIB}.mjs`); m.setWorkerUrl(new URL(`${LIB}-worker.mjs`, import.meta.url).href); // l'app iPhone a une adresse que la bibliothèque ne devine pas
  m.addProtocol('tk', async (p, c) => { const [z, x, y] = p.url.split('//')[1].split('/').map(Number); try { return { data: await tile(z, x, y, c.signal) }; } catch (e) { if (!c.signal.aborted) lost(); throw e; } }); return m;
})().catch((e) => { lib = null; throw e; }));
const watchers = new Set(); const lost = () => watchers.forEach((f) => f()); // un morceau de carte manque

const LIGHT = { land: '#F6F1EA', town: '#EFE8DF', wood: '#D5E3CC', grass: '#E3ECD7', sand: '#F4E7C9', water: '#BBDCE6', build: '#E6DCD0', road: '#FFFFFF', edge: '#DCCFC1', big: '#FBDDB4', bigEdge: '#E3B47E', path: '#A9764F', rail: '#C5B8AC', text: '#3B2A23', soft: '#7A6A5F', halo: '#FBF7F1', blue: '#3F7F96', line: '#D8472A', plan: '#3A5FA8', under: '#FFFFFF' };
const DARK = { land: '#1A1716', town: '#211D1B', wood: '#1F2B20', grass: '#232C1F', sand: '#332C1F', water: '#17323D', build: '#2A2523', road: '#3B3431', edge: '#151211', big: '#5B4029', bigEdge: '#221A14', path: '#A98262', rail: '#4A423E', text: '#F1E7DF', soft: '#AC9E95', halo: '#141110', blue: '#7FBDD3', line: '#FF7450', plan: '#8FB1F2', under: '#0D0B0B' };
const dark = () => document.documentElement.dataset.theme === 'dark';
const zoom = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s];
const isA = (k, ...v) => ['match', ['get', k], v, true, false];
function style() {
  const c = dark() ? DARK : LIGHT; const S = { source: 'fond' }; const name = ['coalesce', ['get', 'name:fr'], ['get', 'name']]; const txt = { 'text-font': ['sans-serif'], 'text-field': name, 'text-max-width': 8 }; const ink = (x) => ({ 'text-color': x, 'text-halo-color': c.halo, 'text-halo-width': 1.6 });
  const fill = (id, layer, filter, color, more = {}) => ({ id, type: 'fill', ...S, 'source-layer': layer, ...(filter ? { filter } : {}), paint: { 'fill-color': color, ...more } });
  const line = (id, filter, color, width, more = {}) => ({ id, type: 'line', ...S, 'source-layer': 'transportation', filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width, ...more } });
  const big = isA('class', 'motorway', 'trunk', 'primary'); const mid = isA('class', 'secondary', 'tertiary'); const small = isA('class', 'minor', 'service', 'busway'); const foot = isA('class', 'path', 'track', 'pedestrian');
  return { version: 8, sources: { fond: { type: 'vector', tiles: ['tk://{z}/{x}/{y}'], maxzoom: 14, attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Données <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' } }, layers: [
    { id: 'fond', type: 'background', paint: { 'background-color': c.land } },
    fill('ville', 'landuse', isA('class', 'residential', 'commercial', 'industrial', 'school', 'hospital'), c.town), fill('bois', 'landcover', isA('class', 'wood'), c.wood), fill('herbe', 'landcover', isA('class', 'grass', 'farmland', 'wetland'), c.grass, { 'fill-opacity': 0.7 }), fill('sable', 'landcover', isA('class', 'sand'), c.sand), fill('parc', 'park', null, c.grass, { 'fill-opacity': 0.55 }), fill('terrain', 'landuse', isA('class', 'pitch', 'track', 'cemetery'), c.grass),
    fill('eau', 'water', ['!=', ['get', 'brunnel'], 'tunnel'], c.water), { id: 'riviere', type: 'line', ...S, 'source-layer': 'waterway', filter: ['!=', ['get', 'brunnel'], 'tunnel'], paint: { 'line-color': c.water, 'line-width': zoom(8, 0.6, 14, 2, 18, 8) } },
    fill('batiment', 'building', null, c.build, { 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 15, 1] }),
    line('rail', isA('class', 'rail', 'transit'), c.rail, zoom(10, 0.5, 18, 3)),
    line('petite-b', small, c.edge, zoom(12, 0.8, 14, 3.4, 18, 17)), line('moyenne-b', mid, c.edge, zoom(9, 1, 14, 6, 18, 23)), line('grande-b', big, c.bigEdge, zoom(6, 0.8, 14, 8, 18, 28)),
    line('petite', small, c.road, zoom(12, 0.4, 14, 2.2, 18, 14)), line('moyenne', mid, c.road, zoom(9, 0.6, 14, 4.6, 18, 20)), line('grande', big, c.big, zoom(6, 0.5, 14, 6.4, 18, 25)),
    line('sentier-b', foot, c.under, zoom(12, 0, 14, 2.8, 18, 7), { 'line-opacity': 0.6 }), line('sentier', foot, c.path, zoom(12, 0.5, 14, 1.3, 18, 3.2), { 'line-dasharray': [2.2, 1.6] }),
    { id: 'frontiere', type: 'line', ...S, 'source-layer': 'boundary', filter: ['==', ['get', 'admin_level'], 2], paint: { 'line-color': c.soft, 'line-width': 1, 'line-dasharray': [3, 2] } },
    { id: 'nom-rue', type: 'symbol', ...S, 'source-layer': 'transportation_name', minzoom: 14, layout: { ...txt, 'symbol-placement': 'line', 'text-size': zoom(14, 11, 18, 15) }, paint: ink(c.soft) },
    { id: 'nom-eau', type: 'symbol', ...S, 'source-layer': 'water_name', layout: { ...txt, 'text-size': 13 }, paint: ink(c.blue) },
    { id: 'nom-sommet', type: 'symbol', ...S, 'source-layer': 'mountain_peak', minzoom: 12, layout: { ...txt, 'text-field': ['concat', name, ['case', ['has', 'ele'], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], '']], 'text-size': 12 }, paint: ink(c.soft) },
    { id: 'nom-lieu', type: 'symbol', ...S, 'source-layer': 'poi', minzoom: 15.5, filter: ['<', ['get', 'rank'], 12], layout: { ...txt, 'text-size': 11.5 }, paint: ink(c.soft) },
    { id: 'nom-village', type: 'symbol', ...S, 'source-layer': 'place', minzoom: 10, filter: isA('class', 'village', 'hamlet', 'suburb', 'quarter', 'neighbourhood'), layout: { ...txt, 'text-size': zoom(10, 11, 16, 16) }, paint: ink(c.text) },
    { id: 'nom-ville', type: 'symbol', ...S, 'source-layer': 'place', filter: isA('class', 'city', 'town'), layout: { ...txt, 'text-size': zoom(5, 11, 12, 20) }, paint: ink(c.text) },
    { id: 'nom-pays', type: 'symbol', ...S, 'source-layer': 'place', maxzoom: 7, filter: ['==', ['get', 'class'], 'country'], layout: { ...txt, 'text-size': 14 }, paint: ink(c.soft) },
  ] };
}
const FR = { 'AttributionControl.ToggleAttribution': 'Sources de la carte', 'Map.Title': 'Carte', 'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl et molette pour zoomer', 'CooperativeGesturesHandler.MacHelpText': '⌘ et molette pour zoomer', 'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts pour déplacer la carte', 'Marker.Title': 'Repère', 'NavigationControl.ZoomIn': 'Rapprocher', 'NavigationControl.ZoomOut': 'Éloigner' };
const data = (lines) => ({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: lines } });
export const boundsOf = (pts) => pts.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [180, 90, -180, -90]);

// embed : carte posée dans une page qui défile (un doigt fait défiler la page, deux déplacent la carte)
export async function openMap(el, { center, zoom: z, box, embed = false, padding = 36, onMissing, remember = false } = {}) {
  const m = await load(); if (!el.isConnected) return null; const last = !center && !box ? await viewGet() : null;
  const map = new m.Map({ container: el, style: style(), locale: FR, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: embed, maxZoom: 18, fadeDuration: 0, ...(box ? { bounds: box, fitBoundsOptions: { padding, maxZoom: 16 } } : { center: center || last?.center || [2.4, 46.6], zoom: z ?? last?.zoom ?? 4.6 }) });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation?.(); map.addControl(new m.AttributionControl({ compact: true }), 'bottom-left');
  if (matchMedia('(pointer: fine)').matches) map.addControl(new m.NavigationControl({ showCompass: false }), 'bottom-right');
  const miss = () => onMissing?.(online()); watchers.add(miss); map.on('error', () => {});
  if (remember) map.on('moveend', () => { const c = map.getCenter(); viewSet({ center: [c.lng, c.lat], zoom: map.getZoom() }); });
  const kept = {}; let ready = false;
  const draw = () => { // tracés : `plan` prévu, `trace` fait, `trou` relié en ligne droite
    const c = dark() ? DARK : LIGHT; for (const [id, lines] of Object.entries(kept)) {
      const s = map.getSource(id); if (s) { s.setData(data(lines)); continue; } map.addSource(id, { type: 'geojson', data: data(lines) }); const base = { type: 'line', source: id, layout: { 'line-cap': 'round', 'line-join': 'round' } }; const on = id === 'plan' && map.getLayer('trace-b') ? 'trace-b' : undefined;
      if (id !== 'trou') map.addLayer({ ...base, id: `${id}-b`, paint: { 'line-color': c.under, 'line-width': id === 'plan' ? 8 : 8.5, 'line-opacity': 0.85 } }, on);
      map.addLayer({ ...base, id, paint: { 'line-color': id === 'plan' ? c.plan : c.line, 'line-width': id === 'trou' ? 3 : id === 'plan' ? 4.5 : 5, ...(id === 'trou' ? { 'line-dasharray': [1, 2] } : {}) } }, on);
    }
  };
  map.on('style.load', () => { ready = true; draw(); });
  const theme = new MutationObserver(() => { ready = false; map.setStyle(style(), { diff: false }); }); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const size = new ResizeObserver(() => map.resize()); size.observe(el);
  return {
    map, set(id, lines) { kept[id] = lines; if (ready) draw(); },
    pin(at, cls, { drag = null, label = '', text = '' } = {}) { const e = document.createElement('div'); e.className = `mk ${cls}`; e.innerHTML = `<i>${esc(text)}</i>`; const k = new m.Marker({ element: e, draggable: !!drag }).setLngLat(at).addTo(map); if (label) e.setAttribute('aria-label', label); if (drag) k.on('dragend', () => { const p = k.getLngLat(); drag([p.lng, p.lat]); }); return k; },
    fit: (b, o = {}) => map.fitBounds(b, { padding, maxZoom: 16, duration: 500, ...o }),
    box() { const b = map.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; },
    close() { theme.disconnect(); size.disconnect(); watchers.delete(miss); map.remove(); },
  };
}
