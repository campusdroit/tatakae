// Plats personnels : fonctions pures. Un plat garde les valeurs pour 100 g de chaque ingrédient,
// donc il se recalcule sans réseau, et une mise à jour de la table ne le change pas en silence.
// Plat : { id, name, servings, cooked (poids du plat terminé, facultatif), from (recette d'origine), items }
// Ingrédient : { id, f, name, q, u: 'g' | 'ml', d (g par ml), v (pour 100 g, ou null), src, fv }
import { zero, add, nutOf, scaleNut, valuesOf, recipeItems, FV_FOOD } from './intake.js';
import { CIQUAL_REF } from '../data/ciqual.js';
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
  return { id, f: food.id, name: food.name, q, u, d: food.ml || 1, v: [...valuesOf(food)], src: sourceOf(food).short, state: stateOf(officialName(food)), ...(FV_FOOD(food) ? { fv: true } : {}) };
}
// Version personnelle d'une recette de l'app : mêmes ingrédients, en grammes, pour `portions` portions
export function dishFromRecipe(rec, portions, uid) {
  const k = portions / rec.servings;
  return { id: `d:${uid()}`, name: `${rec.name}, ma version`, servings: portions, from: rec.id, items: recipeItems(rec).map((x) => ({
    id: uid(), f: x.id, name: x.name, q: Math.round(x.g * k * 10) / 10, u: 'g', d: 1, v: x.v ? [...x.v] : null, src: x.v ? 'Ciqual' : null, state: x.v ? stateOf(CIQUAL_REF[x.id]?.[1] || '') : null, ...(x.fv ? { fv: true } : {}) })) };
}
