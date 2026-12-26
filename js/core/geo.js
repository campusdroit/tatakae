// Services de carte : OpenFreeMap pour le fond, IGN pour chercher un lieu, un chemin ou une altitude.
// Rien ne part sans un geste : la zone affichée ou téléchargée, le mot cherché, les points d'un parcours en création.
// Le tracé d'une sortie ne part jamais, sauf si la personne demande elle-même son dénivelé.
// Conditions vérifiées le 26/12/2026 (docs/mes-parcours-audit.md) : ne pas dépasser les limites ci-dessous.
import * as D from './trackdb.js';
import { readSteps, sample, lengthOf } from './route.js';
import { between } from './gps.js';

const OFM = 'https://tiles.openfreemap.org/planet'; const IGN = 'https://data.geopf.fr';
export const LIMIT = { tiles: 3000, bytes: 50e6, at: 4, zoom: 14 }; // règles d'OpenFreeMap pour une carte hors ligne
export const online = () => navigator.onLine !== false;
async function get(url, opt = {}, ms = 12000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); opt.signal?.addEventListener('abort', () => c.abort(), { once: true });
  try { return await fetch(url, { ...opt, signal: c.signal, credentials: 'omit' }); } finally { clearTimeout(t); }
}
const json = async (...a) => { const r = await get(...a); if (!r.ok) throw new Error(r.status === 429 ? 'Trop de demandes d’un coup, réessaie dans quelques secondes.' : 'Le service ne répond pas pour l’instant.'); return r.json(); };

// ---------- Fond de carte ----------
let tpl = null; // adresse datée des carreaux, relue une fois par ouverture
const template = () => (tpl ||= json(OFM).then((j) => j.tiles[0]).catch((e) => { tpl = null; throw e; }));
async function fromNet(z, x, y, signal) {
  const u = (await template()).replace('{z}', z).replace('{x}', x).replace('{y}', y); const r = await get(u, { signal }, 20000);
  if (r.status === 204 || r.status === 404) return new ArrayBuffer(0); if (!r.ok) throw new Error('Carte indisponible'); return r.arrayBuffer();
}
// Copie locale d'abord, réseau ensuite
export async function tile(z, x, y, signal) { const b = await D.getTile(`${z}/${x}/${y}`).catch(() => null); return b || fromNet(z, x, y, signal); }

// ---------- Cartes hors ligne ----------
const col = (lon, z) => Math.floor(((lon + 180) / 360) * 2 ** z); const lin = (lat, z) => { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * 2 ** z); };
export function tilesOf([w, s, e, n]) { // carreaux du monde entier jusqu'au détail des sentiers
  const out = []; for (let z = 0; z <= LIMIT.zoom; z++) { const top = 2 ** z - 1; const c = (v) => Math.max(0, Math.min(top, v)); for (let x = c(col(w, z)); x <= c(col(e, z)); x++) for (let y = c(lin(n, z)); y <= c(lin(s, z)); y++) out.push([z, x, y]); } return out;
}
export const countTiles = (b) => { let n = 0; for (let z = 0; z <= LIMIT.zoom; z++) n += (Math.abs(col(b[2], z) - col(b[0], z)) + 1) * (Math.abs(lin(b[1], z) - lin(b[3], z)) + 1); return n; };
export const sizeKm = ([w, s, e, n]) => [between({ lat: (s + n) / 2, lon: w }, { lat: (s + n) / 2, lon: e }) / 1000, between({ lat: s, lon: w }, { lat: n, lon: w }) / 1000];
// Vues d'ensemble (6 Mo, les mêmes partout), puis le détail : campagne ou grande ville, mesuré à Annecy et à Paris
export const guessBytes = (n) => [6.2e6 + Math.max(0, n - 11) * 55e3, 6.2e6 + Math.max(0, n - 11) * 390e3];
export async function room() { try { const e = await navigator.storage.estimate(); return Number.isFinite(e.quota) ? e.quota - e.usage : null; } catch (_) { return null; } }
// Télécharge ou complète une carte. Interrompue, elle garde ce qui est déjà là et peut reprendre.
export async function download(area, { onProgress = () => {}, signal } = {}) {
  const list = tilesOf(area.box); if (list.length > LIMIT.tiles) throw new Error('Cette zone est trop grande. Rapproche la carte.');
  let done = 0; let bytes = 0; let fail = null; const next = list.values(); await D.putArea({ ...area, n: list.length, done: false }); await template();
  const work = async () => { for (const [z, x, y] of next) {
    if (fail || signal?.aborted) return; const k = `${z}/${x}/${y}`;
    try {
      let size = await D.claimTile(k, area.id);
      if (size == null) { let b; try { b = await fromNet(z, x, y, signal); } catch (e) { if (signal?.aborted) return; b = await fromNet(z, x, y, signal); } size = b.byteLength; if (bytes + size > LIMIT.bytes) throw new Error('Cette zone dépasse 50 Mo, la limite pour une carte. Choisis plus petit, puis télécharge la suite à part.'); await D.putTile(k, b, area.id); }
      bytes += size; done += 1; onProgress(done / list.length, bytes);
    } catch (e) { fail ||= D.isFull(e) ? new Error('Il n’y a plus assez de place sur cet appareil.') : e; }
  } };
  await Promise.all(Array.from({ length: LIMIT.at }, work));
  const ok = !fail && !signal?.aborted; const rec = { ...area, n: list.length, got: done, bytes, done: ok, at: area.at || Date.now() }; await D.putArea(rec);
  if (fail) throw /fetch|abort|network|load failed/i.test(`${fail.name} ${fail.message}`) ? new Error('La connexion s’est interrompue. Ce qui est déjà téléchargé est gardé.') : fail; return rec;
}

// ---------- IGN : lieux, chemins, altitudes (France) ----------
export async function search(q) {
  const j = await json(`${IGN}/geocodage/search?q=${encodeURIComponent(q)}&limit=6&index=address,poi`);
  return (j.features || []).map((f) => { const p = f.properties; const name = p.toponym || p.label || (Array.isArray(p.name) ? p.name[0] : p.name); const city = Array.isArray(p.city) ? p.city[0] : p.city; const code = Array.isArray(p.postcode) ? p.postcode[0] : p.postcode; return { name, sub: p._type === 'poi' ? [p.category?.[0], city !== name && city].filter(Boolean).join(', ') : p.type === 'municipality' ? `${code || ''} ${p.context?.split(', ')[1] || ''}`.trim() : '', at: f.geometry.coordinates, big: p.type === 'municipality' }; }).filter((x) => x.name);
}
const far = (a, b) => between({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] });
export const straight = (a, b) => ({ a, b, pts: [a, b], steps: [], meters: far(a, b), straight: true });
// Un tronçon à pied. Loin de tout chemin connu (hors de France, par exemple), l'IGN répond quand même, mais très loin : on refuse.
export async function leg(a, b, signal) {
  const p = (v) => v.map((x) => x.toFixed(6)).join(','); const j = await json(`${IGN}/navigation/itineraire?resource=bdtopo-osrm&profile=pedestrian&optimization=shortest&start=${p(a)}&end=${p(b)}&getSteps=true&geometryFormat=geojson&distanceUnit=meter`, { signal });
  const pts = j.geometry?.coordinates; if (!(pts?.length > 1) || far(pts[0], a) > 150 || far(pts.at(-1), b) > 150) return { ...straight(a, b), none: true };
  // L'IGN part du chemin le plus proche : on relie le point posé à ce chemin, en le disant si l'écart compte
  const da = far(pts[0], a); const db = far(pts.at(-1), b); const all = [...(da > 5 ? [a] : []), ...pts, ...(db > 5 ? [b] : [])];
  return { a, b, pts: all, steps: readSteps(j.portions || [], da > 5 ? da : 0), meters: lengthOf(all), straight: da > 30 || db > 30 };
}
export async function altitudes(pts) { // au plus 150 points, en une seule demande
  const l = sample(pts); const j = await json(`${IGN}/altimetrie/1.0/calcul/alti/rest/elevation.json`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resource: 'ign_rge_alti_wld', lon: l.map((p) => p[0].toFixed(5)).join('|'), lat: l.map((p) => p[1].toFixed(5)).join('|'), delimiter: '|', zonly: 'true' }) });
  const a = j.elevations; if (!Array.isArray(a) || a.length !== l.length || a.some((x) => !(x > -500))) throw new Error('Altitude inconnue ici.'); return a;
}
