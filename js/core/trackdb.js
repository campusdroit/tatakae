// Tracés, parcours et cartes : deux bases à part. La base `elan` n'est ni changée de version ni touchée.
// Rien ici ne quitte l'appareil. Une sortie en cours est écrite au fil de l'eau, par petits morceaux.
// Un compte = sa propre base de tracés (comme js/core/db.js) ; les morceaux de carte sont communs, la liste des cartes non.
import { MAIN, baseName } from './db.js';

const open = (name, up) => { let p; return () => (p ||= new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => up(r.result); r.onsuccess = () => { r.result.onclose = () => { p = null; }; ok(r.result); }; r.onerror = () => { p = null; no(r.error); }; })); };
const bases = {}; const gps = () => (bases[baseName()] ||= open(`tatakae-parcours${baseName().slice(MAIN.length)}`, (d) => { d.createObjectStore('tracks', { keyPath: 'id' }); d.createObjectStore('routes', { keyPath: 'id' }); d.createObjectStore('live', { autoIncrement: true }); d.createObjectStore('kv'); }))();
const maps = open('tatakae-cartes', (d) => { d.createObjectStore('areas', { keyPath: 'id' }); d.createObjectStore('tiles', { keyPath: 'k' }).createIndex('a', 'a', { multiEntry: true }); d.createObjectStore('kv'); });
// Une transaction : `fn` pose ses demandes et renvoie celle dont on veut le résultat
async function tx(base, stores, mode, fn) {
  const d = await base(); return new Promise((ok, no) => { const t = d.transaction(stores, mode); const s = [].concat(stores).map((n) => t.objectStore(n)); const r = fn(...s); t.oncomplete = () => ok(r?.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('Enregistrement interrompu')); });
}
export const isFull = (e) => e?.name === 'QuotaExceededError';

// ---------- Sortie en cours ----------
export const liveMeta = () => tx(gps, 'kv', 'readonly', (s) => s.get('live'));
export const livePoints = async () => (await tx(gps, 'live', 'readonly', (s) => s.getAll())).flat();
export const liveStart = (meta) => tx(gps, ['kv', 'live'], 'readwrite', (k, l) => { l.clear(); k.put(meta, 'live'); });
export const liveSave = (meta, pts) => tx(gps, ['kv', 'live'], 'readwrite', (k, l) => { k.put(meta, 'live'); if (pts.length) l.add(pts); });
export const liveClear = () => tx(gps, ['kv', 'live'], 'readwrite', (k, l) => { k.delete('live'); l.clear(); });

// ---------- Tracés et parcours ----------
export const getTrack = (id) => tx(gps, 'tracks', 'readonly', (s) => s.get(id));
export const allTracks = () => tx(gps, 'tracks', 'readonly', (s) => s.getAll());
export const putTrack = (t) => tx(gps, 'tracks', 'readwrite', (s) => { s.put(t); });
export const delTrack = (id) => tx(gps, 'tracks', 'readwrite', (s) => { s.delete(id); });
export const getRoute = (id) => tx(gps, 'routes', 'readonly', (s) => s.get(id));
export const allRoutes = async () => (await tx(gps, 'routes', 'readonly', (s) => s.getAll())).sort((a, b) => b.createdAt - a.createdAt);
export const putRoute = (r) => tx(gps, 'routes', 'readwrite', (s) => { s.put({ ...r, updatedAt: Date.now() }); });
export const delRoute = (id) => tx(gps, 'routes', 'readwrite', (s) => { s.delete(id); });
export const viewGet = () => tx(gps, 'kv', 'readonly', (s) => s.get('view')).catch(() => null);
export const viewSet = (v) => tx(gps, 'kv', 'readwrite', (s) => { s.put(v, 'view'); }).catch(() => {});

// ---------- Cartes hors ligne ----------
export const getTile = async (k) => (await tx(maps, 'tiles', 'readonly', (s) => s.get(k)))?.b ?? null;
export const allAreas = async () => (await tx(maps, 'areas', 'readonly', (s) => s.getAll())).filter((a) => (a.who || MAIN) === baseName()).sort((a, b) => b.at - a.at);
export const putArea = (a) => tx(maps, 'areas', 'readwrite', (s) => { s.put({ ...a, who: a.who || baseName() }); });
// Un carreau partagé par deux cartes n'est gardé qu'une fois. Renvoie sa taille s'il était déjà là.
export const claimTile = (k, id) => tx(maps, 'tiles', 'readwrite', (s) => { const out = {}; const r = s.get(k); r.onsuccess = () => { const t = r.result; if (!t) return; out.result = t.b.byteLength; if (!t.a.includes(id)) s.put({ ...t, a: [...t.a, id] }); }; return out; });
export const putTile = (k, b, id) => tx(maps, 'tiles', 'readwrite', (s) => { const r = s.get(k); r.onsuccess = () => { s.put({ k, b, a: [...new Set([...(r.result?.a || []), id])] }); }; });
export const delArea = (id) => tx(maps, ['areas', 'tiles'], 'readwrite', (areas, tiles) => {
  areas.delete(id); const r = tiles.index('a').openCursor(IDBKeyRange.only(id));
  r.onsuccess = () => { const c = r.result; if (!c) return; const a = c.value.a.filter((x) => x !== id); if (a.length) tiles.put({ ...c.value, a }); else tiles.delete(c.primaryKey); c.continue(); };
});
export const mapKv = (k, v) => (v === undefined ? tx(maps, 'kv', 'readonly', (s) => s.get(k)) : tx(maps, 'kv', 'readwrite', (s) => { s.put(v, k); }));

// ---------- Sauvegarde et effacement ----------
export async function exportGps() { return { tracks: await allTracks(), routes: await allRoutes() }; }
const okPt = (p, n) => Array.isArray(p) && p.length >= n && Number.isFinite(p[0]) && Number.isFinite(p[1]);
export function validGps(g) {
  return !!g && Array.isArray(g.tracks) && Array.isArray(g.routes) && g.tracks.every((t) => typeof t?.id === 'string' && Array.isArray(t.pts) && t.pts.every((p) => okPt(p, 5) && Number.isFinite(p[2])))
    && g.routes.every((r) => typeof r?.id === 'string' && typeof r.name === 'string' && Array.isArray(r.pts) && r.pts.length > 1 && r.pts.every((p) => okPt(p, 2)) && Array.isArray(r.way));
}
// Compléter, jamais écraser : un tracé déjà là reste ; un parcours modifié depuis la sauvegarde aussi
export const importGps = (g) => tx(gps, ['tracks', 'routes'], 'readwrite', (t, r) => {
  const add = (s, x) => { const q = s.get(x.id); q.onsuccess = () => { if (!q.result || (s === r && (x.updatedAt || 0) > (q.result.updatedAt || 0))) s.put(x); }; };
  g.tracks.forEach((x) => add(t, x)); g.routes.forEach((x) => add(r, x));
});
// Efface tout ce qui appartient au compte ouvert, et rien d'autre. `beforeWipe` : la sortie en cours s'arrête d'abord.
export const beforeWipe = new Set();
export async function wipeGps() { for (const f of beforeWipe) await f(); await tx(gps, ['tracks', 'routes', 'live', 'kv'], 'readwrite', (...s) => { s.forEach((x) => x.clear()); }); for (const a of await allAreas()) await delArea(a.id); }
