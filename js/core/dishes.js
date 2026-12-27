// Plats personnels : fonctions pures. Un plat garde les valeurs pour 100 g de chaque ingrédient,
// donc il se recalcule sans réseau, et une mise à jour de la table ne le change pas en silence.
// Plat : { id, name, servings, cooked (poids du plat terminé, facultatif), from (recette d'origine), items }
// Ingrédient : { id, f, name, q, u: 'g' | 'ml', d (g par ml), v (pour 100 g, ou null), src, fv }
import { zero, add, nutOf, scaleNut, valuesOf, recipeItems, baseQty, tableId, FV_FOOD } from './intake.js';
import { CIQUAL_REF } from '../data/ciqual.js';
import { ING, norm, resolve } from '../data/ingredients.js';
import { FOOD } from '../data/foods.js';
import { R } from '../data/recipes.js';
import { sourceOf, officialName, stateOf } from './foodbase.js';

export const gramsOf = (x) => (Number(x.q) || 0) * (x.u === 'ml' ? x.d || 1 : 1);
export const itemNut = (x) => (x.v ? nutOf(x.v, gramsOf(x)) : null);
export function dishTotals(dish) {
  const all = zero(); let g = 0; let fv = 0; const missing = []; const servings = Math.max(1, dish.servings || 1);
  for (const x of dish.items) { const n = itemNut(x); g += gramsOf(x); if (!n) { missing.push(x.name); continue; } add(all, n); if (x.fv) fv += gramsOf(x); }
  const weight = dish.cooked > 0 ? dish.cooked : null;
  return { all, one: scaleNut(all, 1 / servings), per100: weight ? scaleNut(all, 100 / weight) : null, g, weight, servings, fv: fv / servings, missing };
}
// Part mangée quand on pèse son assiette : possible seulement si le poids du plat terminé est connu
export const portionsFor = (dish, grams) => (dish.cooked > 0 ? (grams / dish.cooked) * Math.max(1, dish.servings || 1) : null);

export function itemFrom(food, q, u = 'g', id) {
  return { id, f: food.id, name: food.name, q, u, d: food.ml || 1, v: [...valuesOf(food)], src: sourceOf(food).short, cat: food.group || food.cat, state: stateOf(officialName(food)), ...(FV_FOOD(food) ? { fv: true } : {}) };
}
// Version personnelle d'une recette de l'app : mêmes ingrédients, en grammes, pour `portions` portions
export function dishFromRecipe(rec, portions, uid) {
  // b : ligne d'origine dans la recette, pour savoir ce qui a changé (js/core/adapt.js) ; s : fait partie de la sauce
  const k = portions / rec.servings;
  return { id: `d:${uid()}`, name: `${rec.name}, ma version`, servings: portions, from: rec.id, ...(rec.sauce ? { sauce: rec.sauce } : {}), items: recipeItems(rec).map((x, i) => ({
    id: uid(), b: i, ...(rec.sauce && i >= rec.sauceAt ? { s: true } : {}), f: x.id, name: x.name, q: Math.round(x.g * k * 10) / 10, u: 'g', d: 1, v: x.v ? [...x.v] : null, src: x.src || null, state: x.v ? stateOf(CIQUAL_REF[tableId(x.id)]?.[1] || '') : null, ...(x.fv ? { fv: true } : {}) })) };
}

// ---------- Menus et courses ----------
// Un plat se range à côté des recettes (R) sous une forme que menus et courses savent lire, sans
// entrer dans RECIPES : l'app ne le propose donc jamais d'elle-même, c'est la personne qui le place.
// Produit à acheter : seulement quand c'est exactement le même aliment (même identifiant ou même
// code Ciqual). Sinon l'ingrédient garde sa propre ligne, en grammes et sans prix inventé. Un poids
// cuit reste un poids cuit : il n'est jamais converti en poids cru.
const NOT_SAME = ['fruits-rouges', 'dinde-hachee']; // un code Ciqual voisin, mais pas le même produit
const BY_CODE = new Map(); for (const id of Object.keys(ING)) { const c = CIQUAL_REF[tableId(id)]?.[0]; if (c && !NOT_SAME.includes(id) && !BY_CODE.has(`c:${c}`)) BY_CODE.set(`c:${c}`, id); }
const EGGS = { 'oeuf-dur': 'oeuf', 'oeuf-plat': 'oeuf' };
const AISLE = { feculents: 'epicerie', proteines: 'proteines', laitiers: 'frais', fruits: 'legumes', legumes: 'legumes', plaisir: 'epicerie', sauces: 'epicerie', boissons: 'epicerie' };
const GROUP = [[/^(fruits|légumes) crus|herbes fraîches|^pommes de terre/, 'legumes'], [/^(boeuf|porc|poulet|dinde|agneau|gibier|abats|autres viandes|viandes|jambons|saucisse|charcuteries|poissons|mollusques|oeufs)/, 'proteines'], [/^(laits de vaches|fromage|autres fromages|yaourts|crèmes|beurres|margarines|desserts lactés)/, 'frais'], [/^(pains|viennoiseries)/, 'pain'], [/^(pâtes, riz et céréales crus|légumineuses sèches|farines|céréales de petit|fruits séchés|fruits à coque|fruits appertisés|compotes|confitures|chocolats|biscuits|épices|herbes séchées|condiments|sauces|sels|sucres|huiles)/, 'epicerie']];
const aisleOf = (x) => { const c = FOOD[x.f]?.cat || x.cat || ''; return AISLE[c] || GROUP.find(([re]) => re.test(c))?.[1] || 'autre'; };
const isCooked = (x) => (x.state || stateOf(x.name)) === 'cuit';
const buyId = (x) => (ING[x.f] ? x.f : BY_CODE.get(x.f) || EGGS[x.f] || (String(x.f).startsWith('p:') && !isCooked(x) && resolve(x.name)) || null);
export function buyParts(dish) {
  const out = new Map();
  for (const x of dish.items) {
    const g = gramsOf(x); if (!(g > 0) || /^eau (du robinet|de source)/i.test(x.name)) continue;
    const id = buyId(x); const name = id ? ING[id].n : `${x.name}${isCooked(x) && stateOf(x.name) !== 'cuit' ? ' (poids cuit)' : ''}`;
    const key = id || `x:${norm(name)}${isCooked(x) ? ' cuit' : ''}|${x.u}`; const q = !id ? x.q : ING[id].u === 'ml' && x.u === 'ml' ? x.q : baseQty(id, g);
    const cur = out.get(key); if (cur) cur.q += q; else out.set(key, { key, id, name, u: id ? ING[id].u : x.u, aisle: id ? ING[id].a : aisleOf(x), q });
  }
  return [...out.values()];
}
export const cookedItems = (dish) => dish.items.filter((x) => isCooked(x) && !buyId(x));
export function asRecipe(dish) {
  const t = dishTotals(dish); const parts = buyParts(dish); const servings = t.servings;
  return { id: dish.id, dish: true, name: dish.name || 'Plat sans nom', servings, parts, nut: { ...t.one, fv: t.fv, missing: t.missing }, kind: ['meal', 'breakfast', 'snack', 'dessert'], tags: [], steps: [], time: null, level: '',
    balance: [...(t.fv >= 80 ? ['legumes'] : []), ...(t.one.prot >= 15 ? ['proteines'] : [])], ingredients: dish.items.map((x) => [x.q, x.u, x.name, aisleOf(x)]) };
}
export function registerDishes(dishes) {
  for (const k of Object.keys(R)) if (R[k].dish) delete R[k];
  for (const d of dishes) if (d?.id && Array.isArray(d.items)) R[d.id] = asRecipe(d);
}
