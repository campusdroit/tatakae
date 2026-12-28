// Base d'aliments : recherche et sources. Trois origines, toujours indiquées à l'écran :
//  · Ciqual (Anses) : aliments de l'app, plus la table entière chargée à la première recherche, hors ligne ;
//  · Open Food Facts : produits de marque, seulement quand la personne le demande (seul le mot ou le code part) ;
//  · saisie manuelle, d'après une étiquette.
// Un mot mal écrit donne une suggestion affichée comme telle, jamais un remplacement silencieux.
import { FOODS, FOOD } from '../data/foods.js';
import { CIQUAL, CIQUAL_META, CIQUAL_REF } from '../data/ciqual.js';
import { RECIPES } from '../data/recipes.js';
import { norm } from '../data/ingredients.js';
import { customFood } from './intake.js';

// ---------- Cru, cuit, égoutté ----------
export function stateOf(name) {
  const t = ` ${String(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ')} `.replace(/^ poelee de/, ' '); // « Poêlée de… » est un plat
  if (/ sans cuisson | cru ou cuit /.test(t)) return null;
  if (/ (egouttee?s?) /.test(t)) return 'égoutté';
  if (/ (cuite?s?|bouillie?s?|roties?|rotis?|grillee?s?|poelee?s?|vapeur|braisee?s?|sautee?s?|frite?s?) /.test(t)) return 'cuit';
  if (/ (crue?s?) /.test(t)) return 'cru';
  return null;
}
export const STATE_HINT = { cru: 'Valeurs de l’aliment cru : indique le poids avant cuisson.', cuit: 'Valeurs de l’aliment cuit : indique le poids après cuisson.', 'égoutté': 'Valeurs du produit égoutté : pèse-le sans son jus.' };

// ---------- Table Ciqual entière ----------
// Grammes par millilitre, pour les aliments qu'on mesure en volume (ordres de grandeur courants)
const LIQUID = [[/^huiles/, 0.92], [/^laits?( |$)/, 1.03], [/^(boissons|jus|nectars|eaux|bieres|vins|cocktails|cafe|liqueurs|soupes)/, 1], [/^cremes/, 1], [/^sauces/, 1]];
const plain = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const FRUITS = /^fruits (crus|appertises)|^legumes (cuits|crus)/;
let table = null; let loading = null; const byId = new Map(); let words = null;
export const loadTable = () => (loading ||= import('../data/ciqual-table.js').then(({ TABLE, GROUPS }) => {
  const groups = GROUPS.map((g) => ({ g, ml: LIQUID.find(([re]) => re.test(plain(g)))?.[1] || null, fv: FRUITS.test(plain(g)) }));
  // Les aliments de l'app gardent leur nom court et leurs portions : pas de doublon avec la table
  const own = new Set(FOODS.map((f) => CIQUAL_REF[f.id]?.[0]));
  table = TABLE.map(([code, name, g, v]) => ({ id: `c:${code}`, code, name, cat: 'ciqual', group: groups[g].g, ml: groups[g].ml, fv: groups[g].fv, portions: [], words: '', v }));
  for (const f of table) byId.set(f.id, f);
  table = table.filter((f) => !own.has(f.code)).map((f) => index(f)); words = null; return table;
}).catch((e) => { loading = null; throw e; }));
export const tableReady = () => !!table;

// Aliment par identifiant ; ceux de la table n'existent qu'après loadTable()
export const foodById = (id, custom = []) => { const c = custom.find((x) => x.id === id); return FOOD[id] || (c ? customFood(c) : null) || byId.get(id) || null; };
// D'où vient une valeur : texte court, adresse et date quand elles existent
export function sourceOf(food) {
  if (food.src?.k === 'off') return { short: 'Open Food Facts', text: `Open Food Facts, produit ${food.src.code}${food.src.date ? `, fiche du ${frDate(food.src.date)}` : ''}`, url: `https://fr.openfoodfacts.org/produit/${encodeURIComponent(food.src.code)}` };
  if (food.custom || food.src?.k === 'label') return { short: 'Saisie manuelle', text: 'Valeurs saisies à la main, d’après une étiquette' };
  const ref = food.code ? [food.code, food.name] : CIQUAL_REF[food.id];
  return ref ? { short: 'Ciqual', text: `Ciqual (Anses), « ${ref[1]} », code ${ref[0]}, table lue le ${frDate(CIQUAL_META.updated)}`, url: `${CIQUAL_META.url}#/aliments/${ref[0]}` } : { short: 'Source inconnue', text: 'Source inconnue' };
}
const frDate = (d) => String(d).split('-').reverse().join('/');
export const officialName = (food) => CIQUAL_REF[food.id]?.[1] || food.name;

// ---------- Recherche ----------
const STATES = ['cru', 'cuit'];
const same = (w) => (w === 'crue' ? 'cru' : w === 'cuite' ? 'cuit' : w);
function index(food) {
  const name = norm(food.name).split(' ').filter(Boolean).map(same); const extra = norm(food.words || '').split(' ').filter(Boolean).map(same);
  return { ...food, _n: name, _e: extra, _st: stateOf(CIQUAL_REF[food.id]?.[1] || food.name) };
}
const own = FOODS.map(index); let recs = []; const recipesNow = () => { if (recs.length !== RECIPES.length) recs = RECIPES.map((r) => ({ recipe: r, ...index({ name: r.name }) })); return recs; }; // des recettes s'ajoutent depuis « À découvrir »
const ODD = /infantile|martinique|reunion|destinees/;
// Plus petit = plus proche ; null si un des mots manque
function rank(f, q) {
  let s = 0; let hits = 0;
  for (const [i, w] of q.entries()) {
    if (STATES.includes(w)) { if (f._st !== w && !f._n.includes(w)) return null; s += f._n.includes(w) ? 0 : 0.3; hits++; continue; } // « cru » ne doit pas trouver « crudités »
    const at = f._n.findIndex((x) => x === w); if (at >= 0) { s += at === i ? 0 : 0.6 + at * 0.15; hits++; continue; }
    const near = f._n.findIndex((x) => x.startsWith(w)); if (near >= 0) { s += 0.8 + near * 0.2; hits++; continue; }
    if (f._e.some((x) => x.startsWith(w))) { s += 1.2; continue; }
    return null;
  }
  s += Math.max(0, f._n.length - hits) * 0.22; if (!q.some((w) => f._n[0]?.startsWith(w))) s += 1; if (f.cat === 'plats') s += 0.6; if (f.group && ODD.test(plain(f.group))) s += 3;
  return s;
}
const split = (q) => norm(q).split(' ').filter(Boolean).map(same);
export function search(q, { custom = [], dishes = [], recipes = true, limit = 30 } = {}) {
  const w = split(q); if (!w.length) return [];
  const pool = [...custom.map((c) => ({ food: customFood(c), ...index(customFood(c)), _b: -0.8 })), ...dishes.map((d) => ({ dish: d, ...index({ name: d.name || 'Plat sans nom' }), _b: -0.8 })),
    ...own.map((f) => ({ ...f, food: FOOD[f.id], _b: -1.3 })), ...(recipes ? recipesNow().map((r) => ({ ...r, _b: 0.3 })) : []), ...(table || []).map((f) => ({ ...f, food: byId.get(f.id), _b: 0 }))];
  return pool.map((x) => { const s = rank(x, w); return s == null ? null : { s: s + x._b, food: x.food, dish: x.dish, recipe: x.recipe }; }).filter(Boolean).sort((a, b) => a.s - b.s).slice(0, limit);
}

// ---------- Orthographe ----------
export function distance(a, b, max = 2) { // Damerau-Levenshtein, borné
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = []; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; best = Math.min(best, v); }
    if (best > max) return max + 1; p2 = p; p = c;
  }
  return p[b.length];
}
function vocabulary(custom) {
  if (!words) { words = new Map(); const put = (l, k) => { for (const w of l) if (w.length > 2) words.set(w, (words.get(w) || 0) + k); }; own.forEach((f) => { put(f._n, 20); put(f._e, 10); }); (table || []).forEach((f) => put(f._n, 1)); }
  const m = new Map(words); for (const c of custom) for (const w of norm(c.name).split(' ')) if (w.length > 2) m.set(w, (m.get(w) || 0) + 20); return m;
}
// « pouley » → « poulet » ; null si rien d'assez proche
export function correct(q, custom = []) {
  const voc = vocabulary(custom); let changed = false;
  const out = split(q).map((w) => {
    if (w.length < 4 || [...voc.keys()].some((v) => v.startsWith(w))) return w;
    const max = w.length < 6 ? 1 : 2; let best = null;
    for (const [v, n] of voc) { const d = distance(w, v, max); if (d > max) continue; const s = d * 10 - Math.log(n + 1) - (v[0] === w[0] ? 2 : 0); if (!best || s < best.s) best = { v, s }; }
    if (!best) return w; changed = true; return best.v;
  });
  return changed ? out.join(' ') : null;
}

// ---------- Open Food Facts ----------
const FIELDS = 'code,product_name,product_name_fr,brands,quantity,nutriments,serving_quantity,last_modified_t';
const n1 = (x, d = 1) => { const v = typeof x === 'string' ? parseFloat(x) : x; return Number.isFinite(v) && v >= 0 ? Math.round(v * 10 ** d) / 10 ** d : null; };
// Fiche → aliment ; null si elle ne permet aucun calcul. Les fiches sont remplies par des bénévoles : on contrôle.
export function fromOff(p) {
  const x = p?.nutriments || {}; const code = String(p?.code || ''); const name = String(p?.product_name_fr || p?.product_name || '').trim().slice(0, 90);
  const kj = n1(x['energy-kj_100g']); const kcal = n1(x['energy-kcal_100g']) ?? (kj != null ? n1(kj / 4.184) : null);
  if (!/^\d{6,14}$/.test(code) || !name || kcal == null || kcal > 905) return null;
  const v = [kcal, n1(x.proteins_100g), n1(x.carbohydrates_100g), n1(x.fat_100g), n1(x.fiber_100g), n1(x.sugars_100g), n1(x['saturated-fat_100g']), n1(x.salt_100g, 2)];
  if (v.slice(1).some((y) => y > 100) || (v[1] || 0) + (v[2] || 0) + (v[3] || 0) > 105) return null;
  const known = v[1] != null && v[2] != null && v[3] != null; const est = 4 * v[1] + 4 * v[2] + 9 * v[3] + 2 * (v[4] || 0);
  const brand = String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].replace(/^[a-z]{2}:/, '').trim().slice(0, 40);
  const serving = n1(p.serving_quantity); const t = Number(p.last_modified_t);
  return { id: `o:${code}`, name, brand, v, unit: serving > 0 && serving <= 1000 ? ['Portion indiquée', serving] : null, ml: /\d\s*(ml|cl|l)\b/i.test(p.quantity || ''),
    odd: known && Math.abs(est - kcal) > 40 + kcal * 0.2, src: { k: 'off', code, date: t ? new Date(t * 1000).toISOString().slice(0, 10) : null } };
}
export const isCode = (q) => /^\d{8,14}$/.test(String(q).replace(/\s/g, ''));
const cache = new Map(); let last = 0;
class OffError extends Error {}
async function ask(url) {
  if (navigator.onLine === false) throw new OffError('Pas de connexion. Les aliments de la table Ciqual et tes produits déjà enregistrés restent disponibles.');
  const wait = 1500 - (Date.now() - last); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); last = Date.now(); // le service est gratuit : on le ménage
  const c = new AbortController(); const timer = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (r.status === 404) return { status: 0 };
    if (r.status === 429) throw new OffError('Open Food Facts reçoit trop de demandes. Réessaie dans une minute.');
    if (!r.ok) throw new OffError('Open Food Facts ne répond pas correctement pour l’instant. Réessaie plus tard.');
    return await r.json();
  } catch (e) { throw e instanceof OffError ? e : new OffError('Open Food Facts n’a pas répondu. Vérifie ta connexion, puis réessaie.'); } finally { clearTimeout(timer); }
}
// { list, skipped } : skipped = fiches sans valeurs utilisables
export async function searchOff(q) {
  const text = String(q).trim(); const key = plain(text).replace(/\s+/g, ' '); if (cache.has(key)) return cache.get(key);
  let rows;
  if (isCode(text)) { const d = await ask(`https://world.openfoodfacts.org/api/v2/product/${text.replace(/\s/g, '')}?fields=${FIELDS}`); rows = d.status === 1 && d.product ? [d.product] : []; }
  else { const clean = text.replace(/[^\p{L}\p{N}%' -]/gu, ' ').trim().slice(0, 60); const d = await ask(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(clean)}&langs=fr&page_size=24&fields=${FIELDS}`); rows = Array.isArray(d.hits) ? d.hits : []; }
  const seen = new Set(); const list = rows.map(fromOff).filter((f) => { if (!f) return false; const k = `${plain(f.name)}|${plain(f.brand)}|${f.v[0]}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const out = { list, skipped: rows.length - rows.map(fromOff).filter(Boolean).length }; cache.set(key, out); return out;
}
