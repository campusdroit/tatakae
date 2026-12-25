// Stockage local : IndexedDB (fiable, plusieurs centaines de Mo, accepte les photos).
// Chaque enregistrement porte `updatedAt` : cela prépare une future synchronisation
// entre appareils (fusion « le plus récent gagne », par enregistrement).

const DB_NAME = 'elan';
const VERSION = 1;

export const STORES = {
  kv: 'kv',               // profil, réglages, habitudes, objectifs… { key, value }
  days: 'days',           // une fiche par jour : eau, humeur, habitudes, repas { id: 'AAAA-MM-JJ' }
  workouts: 'workouts',   // séances et activités réalisées
  measurements: 'measurements',
  photos: 'photos',       // photos d'évolution (Blob), jamais envoyées nulle part
  plans: 'plans',         // menus de la semaine { id: lundi 'AAAA-MM-JJ' }
};

let dbPromise;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('days')) db.createObjectStore('days', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('workouts')) {
        const s = db.createObjectStore('workouts', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('measurements')) {
        const s = db.createObjectStore('measurements', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('photos')) {
        const s = db.createObjectStore('photos', { keyPath: 'id' });
        s.createIndex('date', 'date');
      }
      if (!db.objectStoreNames.contains('plans')) db.createObjectStore('plans', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return open().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    Promise.resolve(fn(s)).then((r) => { result = r; });
    t.oncomplete = () => resolve(result && result.__req ? result.__req.result : result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

const wrap = (req) => ({ __req: req });

export const db = {
  get: (store, key) => tx(store, 'readonly', (s) => wrap(s.get(key))),
  all: (store) => tx(store, 'readonly', (s) => wrap(s.getAll())),
  put: (store, value) => tx(store, 'readwrite', (s) => wrap(s.put({ ...value, updatedAt: Date.now() }))),
  del: (store, key) => tx(store, 'readwrite', (s) => wrap(s.delete(key))),
  clear: (store) => tx(store, 'readwrite', (s) => wrap(s.clear())),
  range: (store, index, from, to) => tx(store, 'readonly', (s) =>
    wrap(s.index(index).getAll(IDBKeyRange.bound(from, to)))),
};

// Raccourcis clé/valeur
export async function kvGet(key, fallback = null) {
  const r = await db.get('kv', key);
  return r ? r.value : fallback;
}
export function kvSet(key, value) {
  return db.put('kv', { key, value });
}

export function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}

// Demande au navigateur de ne pas effacer les données en cas de manque d'espace.
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      return already || (await navigator.storage.persist());
    }
  } catch (_) { /* non supporté */ }
  return false;
}

// ---- Sauvegarde / restauration (export JSON) ----
function blobToDataURL(blob) {
  return new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(blob); });
}
async function dataURLToBlob(url) { return (await fetch(url)).blob(); }

export async function exportAll({ withPhotos = false } = {}) {
  const out = { app: 'elan', format: 1, exportedAt: new Date().toISOString(), data: {} };
  for (const name of Object.values(STORES)) {
    if (name === 'photos' && !withPhotos) continue;
    let rows = await db.all(name);
    if (name === 'photos') {
      rows = await Promise.all(rows.map(async (p) => ({ ...p, blob: await blobToDataURL(p.blob) })));
    }
    out.data[name] = rows;
  }
  return out;
}

export async function importAll(payload) {
  if (!payload || payload.app !== 'elan' || !payload.data) throw new Error('Fichier non reconnu');
  for (const [name, rows] of Object.entries(payload.data)) {
    if (!Object.values(STORES).includes(name) || !Array.isArray(rows)) continue;
    for (const row of rows) {
      const r = { ...row };
      if (name === 'photos' && typeof r.blob === 'string') r.blob = await dataURLToBlob(r.blob);
      await tx(name, 'readwrite', (s) => wrap(s.put(r)));
    }
  }
}

export async function wipeAll() {
  for (const name of Object.values(STORES)) await db.clear(name);
}
