// Ce qu'une portion de déjeuner ou de dîner doit au moins contenir pour tenir jusqu'au repas suivant.
// Vérifié par scripts/tests-recettes.sh pour chaque plat du catalogue, et par js/core/found.js pour chaque recette
// trouvée par la veille : ce n'est ni une étoile ni une catégorie, c'est la condition pour entrer. À ne pas assouplir.
import { ING } from '../data/ingredients.js';
import { recipeNut, recipeItems } from './intake.js';
// Féculents et légumes secs, avec le poids qu'ils prennent en cuisant dans l'eau
const STARCH = { pates: 2.3, 'pates-completes': 2.3, 'petites-pates': 2.3, lasagnes: 2.3, nouilles: 2.3, riz: 2.6, 'riz-arborio': 3, semoule: 2, lentilles: 2.4, 'lentilles-corail': 3, farine: 1.5, 'vermicelles-patate': 3, quinoa: 2.8, 'nouilles-riz': 2.5, 'vermicelles-riz': 2.5 };
const ALSO = ['gnocchis', 'udon', 'pomme-de-terre', 'patate-douce-crue', 'tteok', 'panko', 'pain', 'pain-complet', 'pain-graines', 'tortilla', 'pain-burger', 'pita', 'feuilles-riz', 'pate-brisee', 'pois-chiches', 'haricots-blancs', 'haricots-rouges', 'chapelure', 'avoine'];
export const FLOOR = { kcal: 550, prot: 25, fib: 6, fat: 10, veg: 120, starch: 45, plate: 400 };
export const CEIL = { kcal: 850 };
export function portion(r) {
  const n = recipeNut(r.id); const items = recipeItems(r); const s = r.servings;
  const starch = items.filter((x) => x.v && (STARCH[x.id] || ALSO.includes(x.id))).reduce((a, x) => a + (x.g * (x.v[2] || 0)) / 100, 0) / s; // glucides des féculents, en g
  const plate = items.reduce((a, x) => a + (x.g || 0) * (ING[x.id]?.a === 'placard' ? 1 : STARCH[x.id] || 1), 0) / s; // servi, sans compter l'eau d'un bouillon
  return { kcal: n.kcal, prot: n.prot, fib: n.fib, fat: n.fat, veg: n.fv, starch, plate };
}
export const lacks = (r) => { const p = portion(r); return [...Object.entries(FLOOR).filter(([k, v]) => p[k] < v), ...Object.entries(CEIL).filter(([k, v]) => p[k] > v)].map(([k]) => `${k} ${Math.round(p[k])}`); };
