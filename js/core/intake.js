// Apports : ce que contiennent recettes, repas et aliments notés. Fonctions pures, sans réseau.
// Source : table Ciqual (js/data/ciqual.js). Tout résultat est une estimation, accompagnée de
// son incertitude. Un aliment inconnu n'est jamais deviné : il est signalé comme non estimé.
import { CIQUAL } from '../data/ciqual.js';
import { LABELS } from '../data/labels.js';
import { FOOD } from '../data/foods.js';
import { ING, parts, gramsOf, resolve, toBase } from '../data/ingredients.js';
import { R, DESSERT_OF, MEAL_OF } from '../data/recipes.js';
import { BEFORE } from '../data/portions-avant.js';
import { addDays } from './dates.js';

export const KEYS = ['kcal', 'prot', 'carb', 'fat', 'fib', 'sug', 'sat', 'salt'];
export const MACROS = [['prot', 'Protéines'], ['carb', 'Glucides'], ['sug', 'dont sucres'], ['fat', 'Lipides'], ['sat', 'dont saturés'], ['fib', 'Fibres'], ['salt', 'Sel']];
// Une valeur jamais mesurée n'est pas un zéro : son nom va dans `part`, et l'écran affiche « au moins ».
export const zero = () => ({ kcal: 0, prot: 0, carb: 0, fat: 0, fib: 0, sug: 0, sat: 0, salt: 0, part: [] });
export function add(a, b, k = 1) {
  for (const x of KEYS) { a[x] += (b[x] || 0) * k; if ((b[x] == null || b.part?.includes(x)) && !a.part.includes(x)) a.part.push(x); }
  return a;
}
export const scaleNut = (n, k) => add(zero(), n, k);
export const per100 = (v) => Object.fromEntries(KEYS.map((k, i) => [k, v[i] ?? null]));
// Règle unique : valeur pour 100 g × quantité / 100
export const nutOf = (v, g) => scaleNut(per100(v), g / 100);

// Grammes mangeables d'une unité de base, quand ce n'est pas le poids acheté (coquille, peau, jus de conserve)
const EDIBLE = { oeuf: 50, banane: 105, citron: 60, courgette: 240, carotte: 95, concombre: 340, poivron: 150, oignon: 100, 'oignon-rouge': 100, poireau: 150, 'citron-vert': 60, pomme: 145, poire: 145, orange: 140, clementine: 55, peche: 135, salade: 300, thon: 100, 'pois-chiches': 250, 'haricots-rouges': 250, 'haricots-blancs': 250, maquereaux: 120, sardines: 95, chou: 850, levure: 11, huile: 0.92, 'huile-olive': 0.92, 'huile-sesame': 0.92, mirin: 1.15, 'pomme-de-terre': 0.9, 'patate-douce-crue': 0.9, aubergine: 280, avocat: 140 };
export const FV_ING = new Set(Object.keys(ING).filter((k) => (ING[k].a === 'legumes' && !['pomme-de-terre', 'patate-douce-crue', 'ail', 'avocat', 'basilic', 'menthe', 'persil', 'aneth', 'ciboulette'].includes(k)) || ['epinards', 'legumes-surgeles', 'haricots-verts', 'brocoli', 'petits-pois-surgeles', 'fruits-rouges', 'tomates-concassees', 'coulis', 'mais', 'compote', 'ananas-boite', 'tomates-sechees'].includes(k)));

// Grammes mangeables d'une unité de base du catalogue
export const edible = (id) => EDIBLE[id] ?? (ING[id] ? gramsOf(ING[id]) : 0);

// Même nom, autre aliment : la recette achète des nouilles et des lasagnes sèches, le journal note le plat cuit
const TABLE = { nouilles: 'nouilles-seches', lasagnes: 'lasagnes-seches' };
export const tableId = (id) => TABLE[id] || id;

// Et l'inverse : combien d'unités à acheter pour ce poids mangeable
export const baseQty = (id, g) => g / (EDIBLE[id] ?? (gramsOf(ING[id]) || 1));

// Ingrédients d'une recette pour toutes ses portions, en grammes mangeables, avec leurs valeurs pour 100 g.
// v = null quand la table ne permet pas de compter l'ingrédient : c'est dit, jamais comblé.
export const recipeItems = (rec) => parts(rec).map((p) => { const g = p.id ? p.q * (EDIBLE[p.id] ?? gramsOf(ING[p.id])) : 0; const v = g ? CIQUAL[tableId(p.id)] || LABELS[p.id] || null : null; return { id: p.id, name: p.name, g, v, ...(v ? { src: CIQUAL[tableId(p.id)] ? 'Ciqual' : 'Étiquettes' } : {}), fv: FV_ING.has(p.id) }; });
// Garnitures facultatives (`extras`, quantités pour UNE portion) : hors des valeurs de la recette, chacune avec son apport
export const extrasOf = (rec) => (rec.extras || []).map(([q, u, name]) => { const id = resolve(name); const g = toBase(id, q, u) * (EDIBLE[id] ?? gramsOf(ING[id])); const v = CIQUAL[tableId(id)] || LABELS[id]; return { id, name, q, u, g, n: v ? nutOf(v, g) : null }; });
// Poids d'une portion : somme des ingrédients avant cuisson, sans l'eau ajoutée. Jamais converti en poids cuit.
export function portionWeight(rec) {
  if (!rec?.ingredients || rec.dish || !rec.servings) return null;
  const l = recipeItems(rec); const g = l.reduce((s, x) => s + x.g, 0) / rec.servings;
  return g > 0 ? { g, missing: l.filter((x) => !x.g).map((x) => x.name) } : null;
}
export const roundG = (g) => (g < 50 ? Math.round(g) : Math.round(g / 5) * 5).toLocaleString('fr-FR');
const cache = new Map();
// Une portion de recette : { kcal, prot, carb, fat, fib, fv (g de fruits et légumes), missing }
export function recipeNut(id) {
  if (R[id]?.nut) return R[id].nut; // plat personnel : peut changer, donc hors du cache
  if (cache.has(id)) return cache.get(id);
  const rec = R[id]; if (!rec) return null;
  const n = zero(); let fv = 0; const missing = [];
  for (const x of recipeItems(rec)) {
    if (!x.v) { missing.push(x.name); continue; }
    add(n, nutOf(x.v, x.g)); if (x.fv) fv += x.g;
  }
  const out = { ...scaleNut(n, 1 / rec.servings), fv: fv / rec.servings, missing };
  cache.set(id, out); return out;
}

// ---------- Aliments ----------
// La recherche est dans js/core/foodbase.js
export const customFood = (c) => ({ id: c.id, name: c.name, cat: 'perso', portions: c.unit ? [[c.unit[0], c.unit[1]]] : [], words: c.brand || '', v: c.v, custom: true, brand: c.brand, src: c.src, odd: c.odd, ml: c.ml ? 1 : null });
export const valuesOf = (food) => food.v || CIQUAL[food.id];
export const FV_FOOD = (f) => f.fv || f.cat === 'fruits' || (f.cat === 'legumes' && !['avocat', 'mais'].includes(f.id));

// ---------- Une ligne du journal ----------
// how : 'g' pesé ou lu sur l'emballage, 'std' portion usuelle, 'approx' à l'œil.
// Les valeurs sont copiées dans la ligne : une mise à jour de la table ne réécrit pas le passé.
export const HOW = { g: 0.1, std: 0.2, approx: 0.3 };
const r1 = (n) => ({ ...Object.fromEntries(KEYS.map((k) => [k, k === 'salt' ? Math.round(n[k] * 100) / 100 : Math.round(n[k] * 10) / 10])), ...(n.part.length ? { part: [...n.part] } : {}) });
export function foodEntry(food, g, how, label) {
  return { f: food.id, name: food.name, g: Math.round(g * 10) / 10, how, label, n: r1(nutOf(valuesOf(food), g)), fv: FV_FOOD(food) ? Math.round(g) : 0 };
}
export function recipeEntry(rec, k = 1) {
  const n = rec.nut || recipeNut(rec.id); return { r: rec.id, name: rec.name, k, how: 'std', label: k === 1 ? '1 portion' : `${String(k).replace('.', ',')} portion${k >= 2 ? 's' : ''}`, n: r1(scaleNut(n, k)), fv: Math.round(n.fv * k) };
}
// Un plat personnel : `t` vient de dishTotals() (js/core/dishes.js), k = nombre de portions
export function dishEntry(dish, t, k = 1, g = null) {
  const n = scaleNut(t.one, k); const c = `${String(Math.round(k * 100) / 100).replace('.', ',')} portion${k >= 2 ? 's' : ''}`;
  return { d: dish.id, name: dish.name || 'Mon plat', k, how: 'g', label: g ? `${Math.round(g)} g` : c, ...(g ? { g: Math.round(g) } : {}), n: r1(n), fv: Math.round(t.fv * k) };
}
// Repas du menu coché « Mangé ». Une recette ou un plat personnel peut changer ensuite : ses valeurs du
// jour sont donc copiées (`nut` pour un plat, `pn` pour une recette), et le passé ne bouge plus.
export function eatenMeal(r) {
  const rec = R[r]; return { status: 'eaten', r, at: Date.now(), ...(rec?.dish ? { text: rec.name, nut: { ...r1(rec.nut), fv: Math.round(rec.nut.fv) } } : rec ? { pn: { ...r1(recipeNut(r)), fv: Math.round(recipeNut(r).fv) } } : {}) };
}
// Valeurs d'une portion d'un repas coché. Avant le 26/12/2026 elles n'étaient pas copiées : on reprend les recettes d'alors.
export function mealNut(m) {
  if (m.nut || m.pn) return m.nut || m.pn; const b = BEFORE[m.r];
  return b ? { ...Object.fromEntries(KEYS.map((k, i) => [k, b[i]])), fv: b[8], part: b[9] ? b[9].split(',') : [] } : recipeNut(m.r);
}
// Repas sans détail (restaurant, famille…) : simple ordre de grandeur, sans protéines ni fibres
export const SIZES = { S: { label: 'Léger', kcal: 400 }, M: { label: 'Moyen', kcal: 700 }, L: { label: 'Copieux', kcal: 1000 } };
const SIZE_ERR = 0.35; const RECIPE_ERR = 0.15;

// ---------- Une journée ----------
// Réunit les repas cochés « Mangé » (day.meals) et les aliments ajoutés (day.food).
export const MAIN = ['breakfast', 'lunch', 'dinner'];
export function slotIntake(day, slot) {
  const items = []; const m = day.meals?.[slot]; let unknown = 0;
  const foods = (day.food || []).filter((e) => e.slot === slot && !e.dessert);
  const eaten = (x, more) => { const k = x.k || 1; const n = mealNut(x); items.push({ meal: true, r: x.r, name: x.nut ? x.text : R[x.r].name, k, n: scaleNut(n, k), fv: n.fv * k, err: RECIPE_ERR, ...more }); };
  if (m?.status === 'eaten' && (m.nut || R[m.r])) eaten(m);
  else if (m?.status && SIZES[m.size]) items.push({ meal: true, name: m.text || 'Autre chose', size: m.size, n: { ...zero(), kcal: SIZES[m.size].kcal, part: KEYS.slice(1) }, fv: 0, err: SIZE_ERR, rough: true });
  else if (m?.status && !foods.length) unknown = 1; // noté, mais pas de quoi estimer
  for (const e of foods) items.push({ ...e, err: HOW[e.how] ?? 0.3 });
  // Dessert du repas : compté avec lui, affiché à part. Coché depuis les menus, ou ajouté à la main (`dessert`)
  const d = day.meals?.[DESSERT_OF[slot]]; if (d?.status === 'eaten' && (d.nut || R[d.r])) eaten(d, { dessert: true });
  for (const e of day.food || []) if (e.dessert && e.slot === slot) items.push({ ...e, err: HOW[e.how] ?? 0.3 });
  return { items, unknown, ...items.reduce((a, x) => { add(a, x.n); a.fv += x.fv || 0; a.err += x.n.kcal * x.err; return a; }, { ...zero(), fv: 0, err: 0 }) };
}
export const SLOTS_ALL = ['breakfast', 'lunch', 'snack', 'dinner', 'drink'];
// Où ranger un aliment : les mêmes, plus le dessert de chaque repas. where() donne ce qui s'enregistre.
export const COURSES = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert', 'drink'];
export const where = (course) => (MEAL_OF[course] ? { slot: MEAL_OF[course], dessert: true } : { slot: course });
export const courseOf = (e) => (e.dessert ? DESSERT_OF[e.slot] : e.slot);
export function dayIntake(day) {
  const t = { ...zero(), fv: 0, err: 0, unknown: 0, rough: false, count: 0, mains: 0 };
  for (const s of SLOTS_ALL) { const x = slotIntake(day, s); add(t, x); t.fv += x.fv; t.err += x.err; t.unknown += x.unknown; t.count += x.items.length; if (x.items.some((i) => i.rough)) t.rough = true; if (MAIN.includes(s) && x.items.some((i) => !i.dessert)) t.mains++; // un dessert seul n'est pas un repas
    }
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
  for (const s of Object.values(DESSERT_OF)) { const n = dayPlan[s]?.r && recipeNut(dayPlan[s].r); if (n) { add(t, n); t.fv += n.fv; } } // le dessert fait partie du repas : pas de part en plus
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

// ---------- Historique ----------
// Moyennes par jour sur `n` jours. Un jour compte s'il a au moins deux repas principaux estimés
// (trois pour aujourd'hui, qui n'est pas fini). Les nutriments ne viennent que des jours sans repas « à la louche ».
export function history(days, t, n, skip = () => false) {
  const map = Object.fromEntries(days.map((d) => [d.id, d])); const rows = []; const macro = []; const energy = zero(); const all = zero(); let count = 0;
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(t, -i); const x = map[d] && !skip(d) ? dayIntake(map[d]) : null; const ok = !!x && x.kcal > 0 && !x.unknown && x.mains >= (d === t ? 3 : 2);
    rows.push({ x: d, y: ok ? x.kcal : null }); if (!ok) continue; count++; energy.kcal += x.kcal; if (!x.rough) { macro.push({ x: d, n: x }); add(all, x); }
  }
  const avg = count ? { ...scaleNut(all, 1 / Math.max(1, macro.length)), kcal: energy.kcal / count, part: macro.length ? all.part : KEYS.slice(1) } : null;
  return { rows, macro, count, avg };
}
// Ce qui revient le plus : plats et recettes d'un côté, aliments simples de l'autre
export function frequent(days, from, to, limit = 6) {
  const meals = new Map(); const foods = new Map(); const put = (m, k, o) => { const x = m.get(k) || { ...o, n: 0 }; x.n++; m.set(k, x); };
  for (const d of days) if (d.id >= from && d.id <= to) {
    for (const m of Object.values(d.meals || {})) if (m?.status === 'eaten' && m.nut) put(meals, m.r, { d: m.r, name: m.text }); else if (m?.status === 'eaten' && R[m.r]) put(meals, `r:${m.r}`, { r: m.r });
    for (const e of d.food || []) if (e.r && R[e.r]) put(meals, `r:${e.r}`, { r: e.r }); else if (e.d) put(meals, e.d, { d: e.d, name: e.name }); else if (e.f) put(foods, e.f, { name: e.name });
  }
  const top = (m) => [...m.values()].sort((a, b) => b.n - a.n).slice(0, limit); return { meals: top(meals), foods: top(foods) };
}
