// Ce qu'on sait d'une recette à partir de ses ingrédients : famille, moment, coût, lieu d'achat.
// Tout est calculé : rien à recopier dans chaque fiche, donc rien qui puisse se contredire.
import { RECIPES } from '../data/recipes.js';
import { ING, parts, norm } from '../data/ingredients.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { CUISINES, ASIAN, isAsian } from '../data/cuisines.js';
import { CATEGORIES, CAT } from '../data/categories.js';
import { NEEDS } from '../data/gear.js';
import { recipeNut } from './intake.js';
import { priceOf, portionCost } from './shopping.js';
import { pantryMatch } from './pantry.js';
import { seeded } from './dates.js';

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
  return { ids, meat, deli, fish, veg: !meat && !deli && !fish, egg: list.some((p) => p.id === 'oeuf' && p.q / r.servings >= 1), pulse: any(PULSES), pasta: any(PASTA), noodle: any(['nouilles', 'udon', 'nouilles-riz', 'vermicelles-riz', 'vermicelles-patate']),
    rice: any(['riz', 'riz-arborio']), asia: list.filter((p) => ASIA[p.id]).map((p) => p.id), trip: list.some((p) => onlyAsia(p.id)) };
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

// ---------- Catégories ----------
const BOWL = /\b(bowl|bol|donburi|bibimbap|oyakodon|tamagodon|gyudon|bo bun)\b/i;
const COZY = /gratin|parmentier|lasagnes|risotto|curry|mijot|blanquette|velout|soupe|ramen|jjigae|moussaka|quiche|farcie?s|boulettes/i;
const HAND = /wrap|burger|sandwich|croque-|quesadilla|tacos|tartine|kebab|kimbap|onigiri|pizza-tortilla/i;
const RICE = /^riz|\b(risotto|donburi|oyakodon|tamagodon|gyudon|bibimbap|onigiri)\b/i;
// Classiques du quotidien venus d'Italie, d'Espagne ou d'Afrique du Nord, sans étiquette d'origine sur leur fiche
const MEDIT = ['pates-carbonara', 'pates-bolognaise', 'risotto-champignons', 'minestrone', 'shakshuka', 'pizza-maison', 'tortilla-espagnole', 'couscous-legumes', 'gnocchis-poeles', 'lasagnes-epinards-ricotta', 'tomate-mozza-repas', 'pates-tomate-mozzarella', 'pates-champignons-ricotta'];
const meal = (r) => r.kind.includes('meal'); const tagged = (r, ...l) => r.tags.some((x) => l.includes(x));
const RULES = {
  salades: (r) => meal(r) && (tagged(r, 'salade') || /^(grande )?salade|tomate-mozza/i.test(r.name)),
  asie: isAsian,
  mediterranee: (r) => r.cuisine === 'mediterranee' || MEDIT.includes(r.id),
  reconfort: (r) => meal(r) && (tagged(r, 'réconfort') || COZY.test(r.name)),
  bowls: (r) => meal(r) && !HAND.test(r.id) && (tagged(r, 'bol') || BOWL.test(r.name) || (tagged(r, 'plat unique') && !COZY.test(r.name) && !traits(r).pasta && !traits(r).noodle)),
  'pates-riz': (r) => meal(r) && (traits(r).pasta || traits(r).noodle || RICE.test(r.name)) && !tagged(r, 'salade'),
  wraps: (r) => meal(r) && HAND.test(r.id) && !tagged(r, 'salade'),
  matin: (r) => r.kind.includes('breakfast'),
  snacks: (r) => r.kind.includes('snack'),
  desserts: (r) => r.kind.includes('dessert'),
};
// Du quotidien : tout ce qui est rapide, sans technique ni magasin particulier. Et ce qui n'entre nulle part ailleurs.
const daily = (r) => meal(r) && r.time <= 35 && r.level !== 'élaboré' && !traits(r).trip && !isAsian(r) && !tagged(r, 'salade');
export const inCat = memo((r) => { const l = Object.keys(RULES).filter((k) => RULES[k](r)); return daily(r) || !l.length ? ['quotidien', ...l] : l; });
export const catNames = (r) => CATEGORIES.filter(([k]) => inCat(r).includes(k)).map((c) => c[1]);

// ---------- Filtres ----------
// À l'intérieur d'une catégorie : tout se lit dans les ingrédients, les apports, le temps et le matériel.
const inOven = (r) => (NEEDS[r.id]?.v || []).some((v) => v.need.includes('four') || v.need.includes('airfryer'));
const cookTime = (r, time) => (time ? time(r) : r.time);
const has = (r, ...l) => l.some((x) => traits(r).ids.has(x));
// Inspiration anti-inflammatoire : une assiette d'ensemble proche de l'alimentation méditerranéenne, jamais un ingrédient « remède ».
// Beaucoup de végétaux et de fibres, de bonnes sources de lipides ou de protéines, peu de graisses saturées, ni charcuterie ni viande rouge.
const RED = ['steak-hache', 'steak-hache-5', 'boeuf-rumsteck', 'porc-filet']; const GOOD = ['huile-olive', 'amandes', 'avocat', 'saumon-cru', 'sardines', 'maquereaux', 'pois-chiches', 'haricots-rouges', 'haricots-blancs', 'lentilles', 'lentilles-corail', 'tofu', 'quinoa', 'pates-completes', 'pain-complet', 'avoine'];
const calm = (r) => { const n = recipeNut(r.id); const x = meal(r) ? [150, 7, 7] : [80, 3, 4]; return !traits(r).deli && !has(r, ...RED, 'sucre', 'sucre-roux', 'mayonnaise') && has(r, ...GOOD) && n.fv >= x[0] && n.fib >= x[1] && n.sat != null && n.sat <= x[2]; };
export const CALM_NOTE = ['Une assiette d’ensemble, proche de l’alimentation méditerranéenne : légumes ou fruits, fibres, bonnes graisses, peu de graisses saturées, sans charcuterie ni viande rouge. Aucun plat ni aliment ne soigne une inflammation.', 'Harvard T.H. Chan, The Nutrition Source', 'https://nutritionsource.hsph.harvard.edu/healthy-weight/diet-reviews/anti-inflammatory-diet/'];
export const FILTERS = [
  ['lunch', 'Pour le midi', (r) => isLunch(r)], ['dinner', 'Pour le soir', (r) => isDinner(r)],
  ['quick', 'Rapides', (r, o) => cookTime(r, o.time) <= (meal(r) ? 30 : 20)], ['cheap', 'Petits budgets', (r, o) => ['low', 'mid'].includes(o.cost(r).level)],
  ['pantry', 'Avec mes placards', (r, o) => !!o.pantry && pantryMatch(r, o.pantry).missing.length <= 3],
  ['protein', 'Riches en protéines', (r) => recipeNut(r.id).prot >= (meal(r) ? 30 : 12)], ['ahead', 'À préparer à l’avance', (r) => !!r.batch], ['oven', 'Four et air fryer', inOven],
  ['calm', 'Inspiration anti-inflammatoire', calm], ['treat', 'Plaisir', (r) => tagged(r, 'plaisir')], ['slow', 'Plus élaborées', (r) => r.level === 'élaboré'], ['soup', 'Soupes et bouillons', (r) => /ramen|soupe|veloute|velouté|minestrone|jjigae/i.test(r.name)],
  ['veg', 'Végétarien', (r) => traits(r).veg], ['fish', 'Poisson', (r) => traits(r).fish && !traits(r).meat], ['meat', 'Viande', (r) => traits(r).meat || traits(r).deli], ['egg', 'Œufs', (r) => traits(r).egg], ['pulse', 'Légumineuses', (r) => traits(r).pulse],
  ['pasta', 'Pâtes', (r) => traits(r).pasta], ['rice', 'Riz', (r) => traits(r).rice], ['noodle', 'Nouilles', (r) => traits(r).noodle],
  ['simple', 'Très simples', (r, o) => !meal(r) && cookTime(r, o.time) <= 5], ['fruit', 'Aux fruits', (r) => !meal(r) && (r.balance.includes('fruits') || has(r, 'fruits-rouges', 'banane', 'pomme', 'poire', 'peche', 'fraise'))],
  ['dairy', 'Laitages', (r) => !meal(r) && has(r, 'yaourt', 'yaourt-fruits', 'yaourt-grec', 'skyr', 'fromage-blanc')], ['choco', 'Au chocolat', (r) => !meal(r) && has(r, 'chocolat', 'cacao')],
];
export const FILTER = Object.fromEntries(FILTERS.map((f) => [f[0], f]));
export const REFINE = {
  price: ['Coût par portion', [['1.5', 'Moins de 1,50 €'], ['2.5', 'Moins de 2,50 €'], ['4', 'Moins de 4 €']], (r, v, o) => { const c = o.cost(r); return !c.unknown && c.cost <= Number(v); }],
  time: ['Temps total', [['15', '15 min'], ['30', '30 min'], ['45', '45 min']], (r, v, o) => cookTime(r, o.time) <= Number(v)],
  food: ['Apports d’une portion', [['prot', '25 g de protéines ou plus'], ['fib', '8 g de fibres ou plus']], (r, v) => recipeNut(r.id)[v] >= (v === 'prot' ? 25 : 8)],
  origin: ['Origine', ASIAN.map((k) => [k, k === 'asie' ? 'Mélange d’inspirations' : CUISINES[k]]), (r, v) => r.cuisine === v],
  place: ['Où acheter', [['super', 'Tout au supermarché'], ['asie', 'Avec un passage en épicerie asiatique']], (r, v) => traits(r).trip === (v === 'asie')],
};
export const SORTS = { mix: 'Au choix', price: 'Moins chères', time: 'Plus rapides', prot: 'Plus de protéines' };
// o : { cost(r), time(r), ok(r), pantry } ; cat : clé de CATEGORIES ; on : clés de FILTERS ; refine : { clé de REFINE : valeur }
export function browse({ cat, on = [], refine = {}, sort = 'mix' }, o) {
  const list = RECIPES.filter((r) => o.ok(r) && (!CAT[cat] || inCat(r).includes(cat)) && on.every((k) => FILTER[k][2](r, o)) && Object.entries(refine).every(([k, v]) => !v || REFINE[k][2](r, v, o)));
  const by = { price: (a, b) => (o.cost(a).unknown ? 1 : 0) - (o.cost(b).unknown ? 1 : 0) || o.cost(a).cost - o.cost(b).cost, time: (a, b) => cookTime(a, o.time) - cookTime(b, o.time), prot: (a, b) => recipeNut(b.id).prot - recipeNut(a.id).prot }[sort];
  return by ? [...list].sort(by) : list;
}

// Recherche par mots : nom, ingrédients, catégorie, origine. Tous les mots doivent s'y trouver ; le nom passe d'abord.
const words = memo((r) => ({ name: ` ${norm(r.name)} `, all: ` ${norm([r.name, CUISINES[r.cuisine] || '', ...catNames(r), ...r.tags, ...parts(r).map((p) => p.name)].join(' '))} ` }));
export function find(q, ok = () => true) {
  const w = norm(q).split(' ').filter(Boolean); if (!w.length) return [];
  const score = (r) => { const x = words(r); return w.every((k) => x.all.includes(` ${k}`)) ? w.filter((k) => x.name.includes(` ${k}`)).length : -1; };
  return RECIPES.filter(ok).map((r) => [score(r), r]).filter(([s]) => s >= 0).sort((a, b) => b[0] - a[0]).map(([, r]) => r);
}

// ---------- Pour toi ----------
// Un classement, jamais une règle : goûts, régime et matériel sont déjà filtrés par `ok` ; ensuite placards, budget, temps et repère.
// Le repère (`target`, facultatif) ne tire jamais vers le trop peu : manquer coûte deux fois plus que dépasser.
export function forYou({ moment, ok, cost, time, fav, pantry = {}, budget = 'moyen', target, minutes = 40, today }, n = 6) {
  const stocked = Object.keys(pantry).length > 0; const turn = seeded(`pourtoi-${today}-${moment}`); const share = moment === 'lunch' ? 0.36 : 0.32; const mid = target ? ((target.lo + target.hi) / 2) * share : 0;
  const pool = RECIPES.filter((r) => ok(r) && (moment === 'lunch' ? isLunch(r) : isDinner(r)) && time(r) <= minutes).map((r) => {
    const c = cost(r); const k = recipeNut(r.id); const m = stocked ? pantryMatch(r, pantry) : null; const why = []; let s = turn() * 1.6;
    if (m && m.missing.length <= 3) { s += 3 - m.missing.length * 0.5; why.push(m.missing.length ? `Il manque ${m.missing.length} produit${m.missing.length > 1 ? 's' : ''}` : 'Tu as tout'); }
    if (fav(r)) { s += 1.2; why.push('Une de tes favorites'); }
    if (c.level === 'low' || (c.level === 'mid' && budget !== 'petit')) s += budget === 'petit' ? 1.5 : 0.6; if (c.level === 'low') why.push('Petit budget');
    if (time(r) <= 20) { s += 0.5; why.push(`Prête en ${time(r)} min`); }
    if (mid) { const gap = k.kcal < mid ? ((mid - k.kcal) / mid) * 2 : (k.kcal - mid) / mid; s -= gap * 2; if (gap < 0.1) why.push('Proche de ton repère'); }
    if (k.prot >= 40) why.push('Riche en protéines');
    return { r, s, why: why[0] || catNames(r)[0] };
  }).sort((a, b) => b.s - a.s);
  const out = []; const seen = {}; // de la variété : deux plats au plus par catégorie principale
  for (const x of pool) { const c = x.r.cuisine || inCat(x.r)[0]; if ((seen[c] || 0) >= 2) continue; seen[c] = (seen[c] || 0) + 1; out.push(x); if (out.length >= n) break; }
  return out;
}

// ---------- Fiche ----------
export const LEVEL = { rapide: 'très facile', facile: 'facile', 'élaboré': 'demande du temps' };
// Conservation : la phrase de la recette, sinon une règle prudente d'après ce qu'elle contient
export function keepOf(r) {
  if (r.keep) return r.keep; const t = traits(r); const raw = tagged(r, 'salade', 'sans cuisson', 'se mange froid');
  if (!meal(r)) return null;
  if (raw) return 'Assaisonne au dernier moment : sans la sauce, le reste tient 1 jour au frigo.';
  const freeze = r.batch && !has(r, 'pomme-de-terre', 'nouilles', 'udon', 'riz') ? ' Se congèle aussi, 2 mois environ.' : '';
  if (t.fish) return 'Au frigo dans l’heure, à manger le lendemain, bien réchauffé.';
  if (t.rice) return 'Au frigo dans l’heure, à manger le lendemain. Réchauffe jusqu’à ce que ce soit brûlant : le riz tiède se conserve mal.';
  return `Au frigo dans les deux heures, 2 jours au plus. Réchauffe jusqu’à ce que ce soit brûlant.${freeze}`;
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
