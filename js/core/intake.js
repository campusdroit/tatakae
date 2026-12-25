// Apports : ce que contiennent recettes, repas et aliments notés. Fonctions pures, sans réseau.
// Source : table Ciqual (js/data/ciqual.js). Tout résultat est une estimation, accompagnée de
// son incertitude. Un aliment inconnu n'est jamais deviné : il est signalé comme non estimé.
import { CIQUAL } from '../data/ciqual.js';
import { FOODS, FOOD } from '../data/foods.js';
import { ING, norm, parts, gramsOf } from '../data/ingredients.js';
import { R, RECIPES } from '../data/recipes.js';

export const KEYS = ['kcal', 'prot', 'carb', 'fat', 'fib'];
export const zero = () => ({ kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0 });
const add = (a, b, k = 1) => { for (const x of KEYS) a[x] += (b[x] || 0) * k; return a; };
export const scaleNut = (n, k) => add(zero(), n, k);
export const per100 = (v) => ({ kcal: v[0], prot: v[1] || 0, carb: v[2] || 0, fat: v[3] || 0, fib: v[4] || 0 });

// Grammes mangeables d'une unité de base, quand ce n'est pas le poids acheté (coquille, peau, jus de conserve)
const EDIBLE = { oeuf: 50, banane: 105, citron: 60, courgette: 240, carotte: 95, concombre: 340, poivron: 150, oignon: 100, pomme: 145, salade: 300, thon: 100, 'pois-chiches': 250, 'haricots-rouges': 250, 'haricots-blancs': 250, levure: 11, huile: 0.92, 'huile-olive': 0.92, 'pomme-de-terre': 0.9 };
// Poulet cuit : valeurs du filet cru, ramenées au poids perdu à la cuisson (environ un quart)
const ALIAS = { 'poulet-cuit': ['poulet', 1.33] };
export const FV_ING = new Set(Object.keys(ING).filter((k) => (ING[k].a === 'legumes' && k !== 'pomme-de-terre') || ['epinards', 'legumes-surgeles', 'haricots-verts', 'brocoli', 'fruits-rouges', 'tomates-concassees', 'coulis', 'mais'].includes(k)));

const cache = new Map();
// Une portion de recette : { kcal, prot, carb, fat, fib, fv (g de fruits et légumes), missing }
export function recipeNut(id) {
  if (cache.has(id)) return cache.get(id);
  const rec = R[id]; if (!rec) return null;
  const n = zero(); let fv = 0; const missing = [];
  for (const p of parts(rec)) {
    const [key, f] = ALIAS[p.id] || [p.id, 1]; const row = CIQUAL[key]; const g = p.id && p.q * (EDIBLE[p.id] ?? gramsOf(ING[p.id]));
    if (!row || !g) { missing.push(p.name); continue; }
    add(n, per100(row), (g * f) / 100); if (FV_ING.has(p.id)) fv += g;
  }
  const out = { ...scaleNut(n, 1 / rec.servings), fv: fv / rec.servings, missing };
  cache.set(id, out); return out;
}

// ---------- Recherche d'aliments ----------
export const customFood = (c) => ({ id: c.id, name: c.name, cat: 'perso', portions: c.unit ? [[c.unit[0], c.unit[1]]] : [], words: '', v: c.v, custom: true });
export const valuesOf = (food) => food.v || CIQUAL[food.id];
export function searchFoods(q, custom = []) {
  const words = norm(q).split(' ').filter(Boolean); const all = [...custom.map(customFood), ...FOODS];
  if (!words.length) return [];
  const score = (name, extra) => { const t = norm(name); const w = `${t} ${norm(extra)}`.split(' '); return words.every((x) => w.some((y) => y.startsWith(x))) ? (t.startsWith(words[0]) ? 0 : t.split(' ').some((y) => y.startsWith(words[0])) ? 1 : 2) : null; };
  return [...all.map((f) => ({ food: f, s: score(f.name, f.words) })), ...RECIPES.map((r) => ({ recipe: r, s: score(r.name, '') }))]
    .filter((x) => x.s != null).sort((a, b) => a.s - b.s).slice(0, 24);
}
const FV_FOOD = (f) => f.cat === 'fruits' || (f.cat === 'legumes' && !['avocat', 'mais'].includes(f.id));

// ---------- Une ligne du journal ----------
// how : 'g' pesé ou lu sur l'emballage, 'std' portion usuelle, 'approx' à l'œil.
// Les valeurs sont copiées dans la ligne : une mise à jour de la table ne réécrit pas le passé.
export const HOW = { g: 0.1, std: 0.2, approx: 0.3 };
const r1 = (n) => Object.fromEntries(KEYS.map((k) => [k, Math.round(n[k] * 10) / 10]));
export function foodEntry(food, g, how, label) {
  return { f: food.id, name: food.name, g: Math.round(g * 10) / 10, how, label, n: r1(scaleNut(per100(valuesOf(food)), g / 100)), fv: FV_FOOD(food) ? Math.round(g) : 0 };
}
export function recipeEntry(rec, k = 1) {
  const n = recipeNut(rec.id); return { r: rec.id, name: rec.name, k, how: 'std', label: k === 1 ? '1 portion' : `${String(k).replace('.', ',')} portion${k >= 2 ? 's' : ''}`, n: r1(scaleNut(n, k)), fv: Math.round(n.fv * k) };
}
// Repas sans détail (restaurant, famille…) : simple ordre de grandeur, sans protéines ni fibres
export const SIZES = { S: { label: 'Léger', kcal: 400 }, M: { label: 'Moyen', kcal: 700 }, L: { label: 'Copieux', kcal: 1000 } };
const SIZE_ERR = 0.35; const RECIPE_ERR = 0.15;

// ---------- Une journée ----------
// Réunit les repas cochés « Mangé » (day.meals) et les aliments ajoutés (day.food).
export const MAIN = ['breakfast', 'lunch', 'dinner'];
export function slotIntake(day, slot) {
  const items = []; const m = day.meals?.[slot]; let unknown = 0;
  const foods = (day.food || []).filter((e) => e.slot === slot);
  if (m?.status === 'eaten' && R[m.r]) { const k = m.k || 1; const n = recipeNut(m.r); items.push({ meal: true, r: m.r, name: R[m.r].name, k, n: scaleNut(n, k), fv: n.fv * k, err: RECIPE_ERR }); }
  else if (m?.status && SIZES[m.size]) items.push({ meal: true, name: m.text || 'Autre chose', size: m.size, n: { ...zero(), kcal: SIZES[m.size].kcal }, fv: 0, err: SIZE_ERR, rough: true });
  else if (m?.status && !foods.length) unknown = 1; // noté, mais pas de quoi estimer
  for (const e of foods) items.push({ ...e, err: HOW[e.how] ?? 0.3 });
  return { items, unknown, ...items.reduce((a, x) => { add(a, x.n); a.fv += x.fv || 0; a.err += x.n.kcal * x.err; return a; }, { ...zero(), fv: 0, err: 0 }) };
}
export const SLOTS_ALL = ['breakfast', 'lunch', 'snack', 'dinner', 'drink'];
export function dayIntake(day) {
  const t = { ...zero(), fv: 0, err: 0, unknown: 0, rough: false, count: 0, mains: 0 };
  for (const s of SLOTS_ALL) { const x = slotIntake(day, s); add(t, x); t.fv += x.fv; t.err += x.err; t.unknown += x.unknown; t.count += x.items.length; if (x.items.some((i) => i.rough)) t.rough = true; if (MAIN.includes(s) && x.items.length) t.mains++; }
  // Les erreurs vont souvent dans le même sens : elles s'additionnent, on ne les suppose pas compensées
  const e = Math.max(t.err, t.kcal * 0.1); t.lo = r50(t.kcal - e); t.hi = r50(t.kcal + e); t.level = !t.kcal ? null : e / t.kcal < 0.16 ? 'bon' : e / t.kcal < 0.24 ? 'moyen' : 'large';
  return t;
}
export const LEVELS = { bon: 'Estimation plutôt fiable', moyen: 'Estimation approximative', large: 'Ordre de grandeur seulement' };
export const r50 = (n) => Math.max(0, Math.round(n / 50) * 50);

// ---------- Menus ----------
const SHARE = { breakfast: 0.22, lunch: 0.36, dinner: 0.32, snack: 0.1 };
// Total des recettes prévues, et part de la journée qu'elles couvrent (un repas pris ailleurs ne compte pas)
export function planNut(dayPlan = {}) {
  const t = { ...zero(), fv: 0, share: 0 };
  for (const s of Object.keys(SHARE)) { const n = dayPlan[s]?.r && recipeNut(dayPlan[s].r); if (n) { add(t, n); t.fv += n.fv; t.share += SHARE[s]; } }
  return t;
}
// Écart d'une journée de menus au repère (0 = dedans). Manquer pèse plus que dépasser :
// la recherche ne doit jamais tirer les menus vers le trop peu.
export function planGap(dayPlan, target) {
  const p = planNut(dayPlan); if (!target || p.share < 0.5) return 0;
  const lo = target.lo * p.share; const hi = target.hi * p.share;
  const e = p.kcal < lo ? ((lo - p.kcal) / lo) * 1.5 : p.kcal > hi ? (p.kcal - hi) / hi : 0;
  const need = target.prot ? target.prot[0] * p.share : 0; const short = need && p.prot < need ? (need - p.prot) / need : 0;
  return e + short * 0.5;
}
// Compléments simples quand les menus sont en dessous du repère : on ajoute, on ne retire jamais
export const EXTRAS = [['pain-blanc', 60], ['pomme', 145], ['yaourt', 125], ['banane', 105], ['amandes', 25], ['fromage-blanc', 150], ['comte', 30], ['noix', 25]].map(([id, g]) => ({ food: FOOD[id], g, kcal: Math.round((CIQUAL[id][0] * g) / 100 / 10) * 10, prot: (CIQUAL[id][1] * g) / 100 }));
export function topUps(missing, avoid = () => false) {
  const out = []; let left = missing;
  for (const x of EXTRAS.filter((e) => !avoid(e.food))) { if (left < 80 || out.length >= 4) break; if (x.kcal <= left + 60) { out.push(x); left -= x.kcal; } }
  return out;
}
