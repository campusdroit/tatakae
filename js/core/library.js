// Ce qu'on sait d'une recette à partir de ses ingrédients : famille, moment, coût, lieu d'achat.
// Tout est calculé : rien à recopier dans chaque fiche, donc rien qui puisse se contredire.
import { RECIPES } from '../data/recipes.js';
import { ING, parts } from '../data/ingredients.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { isAsian } from '../data/cuisines.js';
import { NEEDS } from '../data/gear.js';
import { recipeNut } from './intake.js';
import { priceOf, portionCost } from './shopping.js';

const memo = (fn) => { const m = new Map(); return (r) => { if (r.dish) return fn(r); if (!m.has(r.id)) m.set(r.id, fn(r)); return m.get(r.id); }; };
const MEAT = ['dinde', 'dinde-hachee', 'poulet', 'poulet-cuit', 'poulet-cuisse', 'steak-hache', 'steak-hache-5', 'boeuf-rumsteck', 'porc-filet'];
const DELI = ['jambon-cru', 'lardons', 'jambon', 'blanc-dinde'];
const FISH = ['thon', 'maquereaux', 'sardines', 'poisson-blanc', 'saumon-cru', 'crevettes-crues', 'dashi'];
const PULSES = ['pois-chiches', 'haricots-rouges', 'haricots-blancs', 'lentilles', 'lentilles-corail', 'tofu'];
const PASTA = ['pates', 'pates-completes', 'petites-pates', 'lasagnes', 'gnocchis'];

// { ids, meat, deli, fish, veg, … } ; un produit facultatif ne change pas la famille du plat
export const traits = memo((r) => {
  const list = parts(r).filter((p) => p.id && !p.opt); const ids = new Set(list.map((p) => p.id)); const any = (l) => l.some((x) => ids.has(x));
  const meat = any(MEAT); const deli = any(DELI); const fish = any(FISH);
  return { ids, meat, deli, fish, veg: !meat && !deli && !fish, egg: list.some((p) => p.id === 'oeuf' && p.q / r.servings >= 1), pulse: any(PULSES), pasta: any(PASTA), noodle: any(['nouilles', 'udon']),
    rice: any(['riz', 'riz-arborio']), potato: any(['pomme-de-terre']), sweetpot: any(['patate-douce-crue']), asia: list.filter((p) => ASIA[p.id]).map((p) => p.id), trip: list.some((p) => onlyAsia(p.id)) };
});

// Déjeuner et dîner : beaucoup de plats vont aux deux. Le midi, il faut que ce soit rapide ou prêt d'avance ;
// le soir, un plat froid à emporter n'est pas proposé.
export const isLunch = (r) => r.kind.includes('meal') && (r.time <= 30 || !!r.batch || r.tags.includes('à emporter'));
export const isDinner = (r) => r.kind.includes('meal') && !r.tags.includes('se mange froid') && !r.tags.includes('sans cuisson');

// ---------- Coût ----------
// Repères par portion, sur la part réellement utilisée. Un prix manquant : pas de catégorie devinée.
export const COST = { low: 1.75, mid: 3.25 };
export const COST_NAME = { low: 'Très économique', mid: 'Économique', high: 'Plus coûteuse, occasionnelle' };
export function costOf(r, cx) {
  const { cost, unknown } = portionCost(r, cx); const level = cost > COST.mid ? 'high' : unknown ? null : cost <= COST.low ? 'low' : 'mid';
  return { cost, unknown, total: cost * r.servings, level };
}
// Ingrédient par ingrédient : la part utilisée, et le paquet qu'il faut acheter
export function costLines(r, cx, k = 1) {
  return parts(r).map((p) => {
    const d = p.id && ING[p.id]; const pr = priceOf(p.key, cx.store, cx); const q = p.q * k;
    const buy = !d ? null : d.pack ? Math.ceil(q / d.pack - 1e-6) * d.pack : ['g', 'ml'].includes(d.u) ? q : Math.ceil(q - 1e-6);
    return { ...p, q, buy, price: pr, used: pr ? pr.per * q : null, pack: pr && buy ? pr.per * buy : null, asia: !!ASIA[p.id], trip: onlyAsia(p.id) };
  });
}

// ---------- Filtres ----------
// Une recette peut répondre à plusieurs filtres : tout se lit dans ses ingrédients, ses apports, son temps et son matériel.
const BOWL = /\b(bowl|bol|donburi|bibimbap|oyakodon|tamagodon|ramen)\b/i;
const oneDish = (r) => r.kind.includes('meal') && (r.tags.some((x) => ['bol', 'plat unique', 'une seule poêle'].includes(x)) || BOWL.test(r.name));
const inOven = (r) => r.kind.includes('meal') && (NEEDS[r.id]?.v || []).some((v) => v.need.includes('four') || v.need.includes('airfryer'));
const cookTime = (r, time) => (time ? time(r) : r.time);
export const FILTERS = [
  ['veg', 'Végétarien', (r) => traits(r).veg], ['fish', 'Poisson', (r) => traits(r).fish && !traits(r).meat], ['meat', 'Viande', (r) => traits(r).meat || traits(r).deli],
  ['cheap', 'Petits budgets', (r, o) => ['low', 'mid'].includes(o.cost(r).level)], ['quick', 'Rapides', (r, o) => cookTime(r, o.time) <= (r.kind.includes('meal') ? 30 : 20)], ['ahead', 'À préparer à l’avance', (r) => !!r.batch],
  ['pasta', 'Pâtes', (r) => traits(r).pasta], ['rice', 'Riz', (r) => traits(r).rice], ['potato', 'Pommes de terre', (r) => traits(r).potato], ['sweetpot', 'Patate douce', (r) => traits(r).sweetpot],
  ['egg', 'Œufs', (r) => traits(r).egg], ['pulse', 'Légumineuses', (r) => traits(r).pulse],
  ['japan', 'Cuisine japonaise', (r) => r.cuisine === 'japon'], ['korea', 'Cuisine coréenne', (r) => r.cuisine === 'coree'], ['asia', 'Cuisine asiatique', isAsian],
  ['medit', 'Cuisine méditerranéenne', (r) => r.cuisine === 'mediterranee'], ['america', 'Américaine et tex-mex', (r) => ['usa', 'mexique'].includes(r.cuisine)],
  ['protein', 'Riches en protéines', (r) => r.kind.includes('meal') && recipeNut(r.id).prot >= 30], ['oven', 'Four et air fryer', inOven], ['bowl', 'Bowls et plats complets', oneDish],
  ['soup', 'Ramen et soupes', (r) => /ramen|soupe|veloute|velouté|minestrone/i.test(r.name)], ['noodle', 'Nouilles', (r) => traits(r).noodle],
  ['treat', 'Plaisir', (r) => r.tags.includes('plaisir')], ['slow', 'Plus élaborées', (r) => r.level === 'élaboré'],
  ['morning', 'Petit-déjeuner', (r) => r.kind.includes('breakfast')], ['sweet', 'Collations', (r) => r.kind.includes('snack')], ['dessert', 'Desserts', (r) => r.kind.includes('dessert')],
  ['simple', 'Très simples', (r, o) => !r.kind.includes('meal') && cookTime(r, o.time) <= 5], ['home', 'Faits maison', (r) => !r.kind.includes('meal') && r.time > 5], ['fruit', 'Aux fruits', (r) => !r.kind.includes('meal') && r.balance.includes('fruits')],
  ['dairy', 'Laitages', (r) => !r.kind.includes('meal') && ['yaourt', 'yaourt-fruits', 'skyr', 'fromage-blanc'].some((x) => traits(r).ids.has(x))], ['choco', 'Au chocolat', (r) => !r.kind.includes('meal') && ['chocolat', 'cacao'].some((x) => traits(r).ids.has(x))],
];
export const FILTER = Object.fromEntries(FILTERS.map((f) => [f[0], f]));
export const REFINE = {
  price: ['Coût par portion', [['1.5', 'Moins de 1,50 €'], ['2.5', 'Moins de 2,50 €'], ['4', 'Moins de 4 €']], (r, v, o) => { const c = o.cost(r); return !c.unknown && c.cost <= Number(v); }],
  time: ['Temps total', [['15', '15 min'], ['30', '30 min'], ['45', '45 min']], (r, v, o) => cookTime(r, o.time) <= Number(v)],
  food: ['Apports d’une portion', [['prot', '25 g de protéines ou plus'], ['fib', '8 g de fibres ou plus']], (r, v) => recipeNut(r.id)[v] >= (v === 'prot' ? 25 : 8)],
  place: ['Où acheter', [['super', 'Tout au supermarché'], ['asie', 'Avec un passage en épicerie asiatique']], (r, v) => traits(r).trip === (v === 'asie')],
};
export const SORTS = { mix: 'Au choix', price: 'Moins chères', time: 'Plus rapides', prot: 'Plus de protéines' };
// o : { cost(r), time(r), ok(r) } ; moment : 'lunch' | 'dinner' | 'dessert' | 'other' ; on : clés de FILTERS ; refine : { clé de REFINE : valeur }
export function browse({ moment, on = [], refine = {}, sort = 'mix' }, o) {
  const at = { lunch: isLunch, dinner: isDinner, dessert: (r) => r.kind.includes('dessert'), other: (r) => r.kind.includes('breakfast') || r.kind.includes('snack') }[moment];
  const list = RECIPES.filter((r) => o.ok(r) && (!at || at(r)) && on.every((k) => FILTER[k][2](r, o)) && Object.entries(refine).every(([k, v]) => !v || REFINE[k][2](r, v, o)));
  const by = { price: (a, b) => (o.cost(a).unknown ? 1 : 0) - (o.cost(b).unknown ? 1 : 0) || o.cost(a).cost - o.cost(b).cost, time: (a, b) => cookTime(a, o.time) - cookTime(b, o.time), prot: (a, b) => recipeNut(b.id).prot - recipeNut(a.id).prot }[sort];
  return by ? [...list].sort(by) : list;
}

// ---------- Épicerie asiatique ----------
// Pour chaque produit, les recettes qui s'en servent : de quoi voir ce qui mérite d'être acheté
export const asiaUses = (ok = () => true) => Object.keys(ASIA).map((id) => ({ id, ...ASIA[id], need: RECIPES.filter((r) => ok(r) && traits(r).ids.has(id)), maybe: RECIPES.filter((r) => ok(r) && parts(r).some((p) => p.id === id && p.opt)) }))
  .sort((a, b) => b.need.length + b.maybe.length / 2 - a.need.length - a.maybe.length / 2);
// Petit assortiment : à chaque pas, le produit qui rend le plus de nouvelles recettes entièrement faisables
export function starter(ok = () => true, size = 4) {
  const pool = RECIPES.filter((r) => ok(r) && traits(r).asia.length); const set = []; const done = (s) => pool.filter((r) => traits(r).asia.every((x) => x === 'tofu' || s.includes(x)));
  while (set.length < size) {
    const left = Object.keys(ASIA).filter((x) => x !== 'tofu' && !set.includes(x)); if (!left.length) break;
    const score = (x) => done([...set, x]).length * 10 + pool.filter((r) => traits(r).asia.includes(x)).length; set.push(left.sort((a, b) => score(b) - score(a))[0]);
  }
  return { ids: set, recipes: done(set) };
}
