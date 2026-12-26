// Stockage local : IndexedDB (fiable, plusieurs centaines de Mo, accepte les photos).
// Chaque enregistrement porte `updatedAt` : cela prépare une future synchronisation
// entre appareils (fusion « le plus récent gagne », par enregistrement).

import { DEVICE_KEYS } from './merge.js';

// `elan` : la base de départ, jamais renommée. Un second compte sur le même appareil a la sienne, `elan-…` (js/core/account.js).
export const MAIN = 'elan';
let DB_NAME = MAIN;
export function useBase(name) { if (name !== DB_NAME) { DB_NAME = name; dbPromise = null; } }
export const baseName = () => DB_NAME;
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

function connect(name) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, VERSION);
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
}
const open = () => (dbPromise ||= connect(DB_NAME).catch((e) => { dbPromise = null; throw e; }));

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
    if (name === 'kv') rows = rows.filter((r) => !DEVICE_KEYS.includes(r.key));
    if (name === 'photos') {
      rows = await Promise.all(rows.map(async (p) => ({ ...p, blob: await blobToDataURL(p.blob) })));
    }
    out.data[name] = rows;
  }
  return out;
}

// Tout est vérifié avant la première écriture, puis enregistré d'un seul bloc :
// un fichier abîmé ne peut pas laisser une restauration à moitié faite.
const DATE = /^\d{4}-\d\d-\d\d$/;
const LISTS = ['habits', 'sessions', 'programs', 'customEx', 'prices', 'foods', 'dishes', 'pauses'];
const OBJECTS = ['profile', 'settings', 'weeklyGoals', 'exPrefs', 'walkPrefs', 'pantry', 'nutri', 'paths', 'foodPrefs', 'run', 'coach', 'videos', 'prog', 'calis'];
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function validRow(name, r) {
  if (!plain(r)) return false;
  if (name === 'kv') return typeof r.key === 'string' && !!r.key && 'value' in r && (!LISTS.includes(r.key) || Array.isArray(r.value)) && (!OBJECTS.includes(r.key) || plain(r.value));
  if (typeof r.id !== 'string' || !r.id) return false;
  if (name === 'days') return DATE.test(r.id);
  if (name === 'plans') return DATE.test(r.id) && plain(r.days) && Object.values(r.days).every(plain);
  return DATE.test(r.date) && (name !== 'photos' || (typeof r.blob === 'string' && r.blob.startsWith('data:image/')));
}
// Lit et vérifie un fichier, sans rien écrire. Toutes les anciennes sauvegardes ont le format 1.
export async function parseBackup(payload) {
  if (!payload || payload.app !== 'elan' || !plain(payload.data)) throw new Error('Ce fichier n’est pas une sauvegarde TATAKAE.');
  if ((payload.format || 1) > 1) throw new Error('Cette sauvegarde vient d’une version plus récente de l’app. Mets l’app à jour, puis réessaie.');
  const data = {}; let n = 0;
  for (const [name, rows] of Object.entries(payload.data)) {
    if (!Object.values(STORES).includes(name)) continue;
    if (!Array.isArray(rows) || !rows.every((r) => validRow(name, r))) throw new Error('Une partie de cette sauvegarde est illisible.');
    data[name] = [];
    for (const row of rows) {
      if (name === 'kv' && DEVICE_KEYS.includes(row.key)) continue;
      try { data[name].push(name === 'photos' ? { ...row, blob: await dataURLToBlob(row.blob) } : row); n++; } catch { throw new Error('Une photo de cette sauvegarde est illisible.'); }
    }
  }
  if (!n) throw new Error('Cette sauvegarde est vide.');
  return { data, at: payload.exportedAt || null, account: plain(payload.account) ? payload.account : null };
}

// Tout le contenu d'une base, tel quel
export async function readAll(name = DB_NAME) {
  const base = name === DB_NAME ? await open() : await connect(name); const out = {};
  await new Promise((resolve, reject) => {
    const t = base.transaction(Object.values(STORES), 'readonly'); t.oncomplete = resolve; t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
    for (const s of Object.values(STORES)) { const r = t.objectStore(s).getAll(); r.onsuccess = () => { out[s] = r.result; }; }
  });
  if (name !== DB_NAME) base.close();
  return out;
}
// Écrit d'un seul bloc : tout passe, ou rien ne change. `clear` : tables à vider juste avant, dans le même bloc
export async function writeRows(rows, clear = []) {
  const base = await open();
  await new Promise((resolve, reject) => {
    const t = base.transaction(Object.values(STORES), 'readwrite');
    const fail = () => reject(new Error('L’enregistrement a échoué, peut-être par manque d’espace. Rien n’a été modifié.'));
    t.oncomplete = resolve; t.onerror = fail; t.onabort = fail;
    try { for (const s of clear) t.objectStore(s).clear(); for (const [name, row] of rows) t.objectStore(name).put(row); } catch { t.abort(); }
  });
}

// ---- Copies de sécurité, dans une base à part : une par base et par raison ----
function safe(mode, fn) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('tatakae-copies', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('copies', { keyPath: 'id' });
    req.onerror = () => reject(req.error);
    req.onsuccess = () => { const b = req.result; const t = b.transaction('copies', mode); const r = fn(t.objectStore('copies')); t.oncomplete = () => { b.close(); resolve(r.result); }; const bad = () => { b.close(); reject(t.error); }; t.onerror = bad; t.onabort = bad; };
  });
}
const size = (rows) => Object.entries(rows).map(([k, l]) => `${k}:${l.length}:${JSON.stringify(l).length}:${l.reduce((n, r) => n + (r.blob?.size || 0), 0)}`).sort().join('|');
export async function makeCopy(why) {
  const id = `${DB_NAME}|${why}`; const data = await readAll(); await safe('readwrite', (s) => s.put({ id, at: Date.now(), data }));
  const back = await safe('readonly', (s) => s.get(id));
  if (!back || size(back.data) !== size(data)) throw new Error('La copie de sécurité n’a pas pu être vérifiée. Rien n’a été modifié.');
}
export const getCopy = (why, name = DB_NAME) => safe('readonly', (s) => s.get(`${name}|${why}`));
export const dropCopy = (why, name = DB_NAME) => safe('readwrite', (s) => s.delete(`${name}|${why}`));
export async function putBack(copy) { await writeRows(Object.entries(copy.data).flatMap(([s, l]) => l.map((r) => [s, r])), Object.values(STORES)); }

export async function wipeAll() { await writeRows([], Object.values(STORES)); }
