// Personnaliser une recette : fonctions pures. L'état est un plat (js/core/dishes.js) : tout changement se recalcule
// donc avec les mêmes valeurs, et « Mes plats » le garde. Règles à ne pas assouplir :
// - une quantité proposée est un point de départ (portion courante), jamais une valeur présentée comme exacte ;
// - un remplacement qui change la cuisson, la sécurité ou la tenue de la recette est toujours signalé (notes) ;
// - rien n'est retiré ni réduit d'office, et une version plus riche n'est jamais commentée.
import { ING, SCALE_SPOONS as SPOON } from '../data/ingredients.js';
import { R, sauceLines } from '../data/recipes.js';
import { recipeItems, edible, tableId } from './intake.js';
import { CIQUAL } from '../data/ciqual.js';
import { LABELS } from '../data/labels.js';
import { stateOf } from './foodbase.js';
import { CIQUAL_REF } from '../data/ciqual.js';

// Portion courante, en grammes mangeables, et façon de le cuire. « ! » : prêt à manger, à ajouter en fin de cuisson.
export const ROLES = {
  prot: ['Protéines', {
    poulet: [130, 'en morceaux, 7 à 8 min à la poêle. Le centre doit être bien blanc'], 'poulet-cuisse': [140, 'en morceaux, 9 à 10 min à la poêle. Le jus doit être clair'], dinde: [130, 'en morceaux, 6 à 7 min à la poêle. Le centre doit être bien blanc'],
    'dinde-hachee': [120, 'émiettée, 7 à 8 min, jusqu’à ce que plus rien ne soit rosé'], 'steak-hache': [120, 'bien cuit, 6 à 8 min émietté : plus aucune trace rosée'], 'steak-hache-5': [120, 'bien cuit, 6 à 8 min émietté : plus aucune trace rosée'], 'boeuf-rumsteck': [130, 'tranché fin, 1 à 2 min à feu vif, puis mis de côté pour rester tendre'], 'porc-filet': [130, 'en fines lamelles, 4 à 5 min : plus aucune trace rosée'],
    jambon: [80, '! Ajoute-le en fin de cuisson, juste pour le réchauffer'], 'blanc-dinde': [80, '! Ajoute-le en fin de cuisson, juste pour le réchauffer'], 'saumon-cru': [120, '4 à 5 min en dés : opaque, il se défait à la fourchette. Ajoute-le tard, il casse vite'], 'poisson-blanc': [130, '5 à 6 min : opaque, il se défait à la fourchette. Ajoute-le tard, il casse vite'],
    'crevettes-crues': [120, '2 à 3 min : roses et opaques. Plus longtemps, elles durcissent'], thon: [100, '! Égoutte-le et ajoute-le à la fin, il est déjà cuit'], sardines: [95, '! Ajoute-les à la fin, elles sont déjà cuites'], maquereaux: [110, '! Ajoute-les à la fin, ils sont déjà cuits'],
    oeuf: [120, 'brouillés à la poêle, au plat, ou durs en 9 à 10 min'], tofu: [150, 'pressé puis doré 8 min dans un peu d’huile. Il a peu de goût seul : assaisonne-le bien'], 'pois-chiches': [150, '! Déjà cuits : rince-les, puis 5 min dans la sauce ou à la poêle'], 'haricots-rouges': [150, '! Déjà cuits : rince-les, puis 5 min dans la sauce'], 'haricots-blancs': [150, '! Déjà cuits : rince-les, puis 5 min dans la sauce'], lentilles: [70, 'à cuire à part, 20 à 25 min dans l’eau, avant de les ajouter'],
  }],
  veg: ['Légumes', {
    carotte: [95, 'ferme : coupe-la fin et mets-la en premier, 5 min avant les autres'], courgette: [150, 'rend de l’eau : laisse-la s’évaporer à feu vif'], poivron: [110, '6 à 8 min pour l’attendrir'], champignons: [120, 'rendent de l’eau : laisse-les dorer 6 min sans trop remuer'], brocoli: [150, '6 min dans l’eau ou à la vapeur'], 'haricots-verts': [150, '7 à 8 min dans l’eau bouillante'],
    epinards: [120, 'à réchauffer 4 min puis à presser : ils rendent beaucoup d’eau'], 'petits-pois-surgeles': [100, '4 min, en fin de cuisson'], tomate: [120, 'crue, ou 5 min à la poêle : elle rend du jus'], 'tomates-cerises': [110, 'crues, ou 3 min à la poêle'], 'tomates-concassees': [150, 'à laisser épaissir 10 min'], concombre: [120, 'cru seulement'], salade: [60, 'crue, au moment de servir'],
    chou: [120, '4 à 5 min à feu vif, ou cru, émincé et salé'], poireau: [120, '8 à 10 min à feu doux'], aubergine: [150, '10 à 12 min : elle doit être bien fondante'], 'pak-choi': [130, 'les tiges 2 min, puis les feuilles 1 min'], 'pousses-soja': [90, '2 min, bien chaudes'], oignon: [60, '5 min à feu moyen'], 'oignon-rouge': [40, 'cru en fines lamelles, ou 5 min à la poêle'], avocat: [70, 'cru, au moment de servir'], mais: [70, '! Égoutté, à réchauffer ou froid'], 'legumes-surgeles': [150, '6 à 8 min, sans décongeler'],
  }],
  starch: ['Féculents', {
    riz: [70, '10 à 12 min dans l’eau, ou selon le paquet'], 'riz-arborio': [70, '16 à 18 min en ajoutant l’eau peu à peu'], pates: [80, 'selon le temps du paquet'], 'pates-completes': [80, 'selon le temps du paquet, souvent 2 min de plus'], quinoa: [70, 'à rincer, puis 12 min dans l’eau'], semoule: [70, 'couverte d’eau bouillante, 5 min, hors du feu'], nouilles: [80, 'selon le temps du paquet'], 'nouilles-riz': [80, 'à tremper, puis 2 min dans la poêle'], 'vermicelles-riz': [75, 'à tremper dans l’eau bouillante, hors du feu'],
    'pomme-de-terre': [270, 'en dés, 15 min dans l’eau ou 30 min au four à 210 °C'], 'patate-douce-crue': [270, 'en dés, 12 min dans l’eau ou 25 min au four à 210 °C'], gnocchis: [180, '3 min dans l’eau, ou dorés à la poêle'], 'lentilles-corail': [70, '12 à 15 min dans l’eau, elles se défont'],
    pain: [72, '! À côté, ou grillé'], 'pain-complet': [80, '! À côté, ou grillé'], 'pain-graines': [80, '! À côté, ou grillé'], tortilla: [93, 'réchauffée 20 s à sec'], pita: [80, 'grillée 1 min par face'],
  }],
  cheese: ['Fromages', { emmental: [25, '! Fondu en fin de cuisson'], cheddar: [25, '! Fondu en fin de cuisson'], mozzarella: [50, '! Fondue 3 à 4 min à couvert'], parmesan: [12, '! Hors du feu, sinon il fait des paquets'], feta: [40, '! Émiettée à la fin. Elle sale déjà : goûte avant d’ajouter du sel'], 'fromage-frais': [35, '! Hors du feu, il lie la sauce'], ricotta: [60, '! Hors du feu'], mascarpone: [30, '! Hors du feu, il lie la sauce'], cottage: [80, '! Froid'] }],
  season: ['Épices, herbes et condiments', { ail: [4, 'râpé, 30 s à la poêle'], paprika: [2.5, ''], cumin: [2.5, ''], curry: [2.5, ''], 'ail-poudre': [1.5, ''], 'oignon-poudre': [1.5, ''], piment: [0.5, ''], origan: [1, ''], herbes: [1, ''], gingembre: [2, ''], cannelle: [1, ''], basilic: [5, '! Au moment de servir'], persil: [5, '! Au moment de servir'], menthe: [5, '! Au moment de servir'], ciboulette: [4, '! Au moment de servir'], aneth: [3, '! Au moment de servir'], ciboule: [10, '! Au moment de servir'], citron: [15, '! Au moment de servir'], 'citron-vert': [15, '! Au moment de servir'], moutarde: [7, ''], 'sauce-soja': [12, ''], 'nuoc-mam': [8, ''], sriracha: [5, ''], miel: [7, ''], 'vinaigre-balsamique': [10, ''], vinaigre: [10, ''], sesame: [5, ''], cacahuetes: [12, ''], amandes: [12, ''], olives: [20, ''], cornichons: [20, ''], pesto: [20, '! Hors du feu'], sel: [1, ''] }],
};
const ROLE = {}; for (const [k, [, l]] of Object.entries(ROLES)) for (const id of Object.keys(l)) if (ING[id]) ROLE[id] = k;
for (const id of ['poulet-cuit', 'lardons', 'jambon-cru']) ROLE[id] = 'prot'; for (const id of ['petites-pates', 'lasagnes', 'udon', 'tteok', 'vermicelles-patate', 'pain-burger', 'feuilles-riz']) ROLE[id] = 'starch'; for (const id of ['pate-curry', 'pate-curry-verte', 'huile', 'huile-olive', 'huile-sesame', 'sauce-huitre', 'gochujang', 'miso', 'mirin', 'worcestershire', 'poivre', 'bouillon', 'mayonnaise', 'ketchup']) ROLE[id] = 'season';
export const roleOf = (id) => ROLE[id] || null;
const usualG = (id) => ROLES[ROLE[id]]?.[1][id]?.[0]; const howOf = (id) => ROLES[ROLE[id]]?.[1][id]?.[1] || '';
const ready = (id) => howOf(id).startsWith('!'); const how = (id) => { const h = howOf(id).replace(/^! /, ''); return h && h[0].toLowerCase() + h.slice(1); };
const lower = (id) => ING[id].n.charAt(0).toLowerCase() + ING[id].n.slice(1);

// Quantité de départ d'un remplaçant : même nombre de portions courantes. Même famille, même cuisson : poids pour poids.
const RAW = ['poulet', 'poulet-cuisse', 'dinde', 'dinde-hachee', 'steak-hache', 'steak-hache-5', 'boeuf-rumsteck', 'porc-filet', 'saumon-cru', 'poisson-blanc', 'crevettes-crues'];
const step = (g) => (g < 10 ? Math.round(g * 2) / 2 : g < 50 ? Math.round(g) : Math.round(g / 5) * 5);
export function equivalent(from, g, to) {
  if (RAW.includes(from) && RAW.includes(to)) return step(g); const a = usualG(from); const b = usualG(to);
  return step(a && b ? (g * b) / a : b || g);
}
// Remplaçants d'un ingrédient ; `ok` écarte ce que la personne n'aime pas ou ne peut pas manger
export const swapsFor = (id, g, ok = () => true) => { const k = ROLE[id]; return k ? Object.keys(ROLES[k][1]).filter((x) => x !== id && ING[x] && ok(x)).map((x) => ({ id: x, g: equivalent(id, g, x) })) : []; };
export const addable = (role, servings, ok = () => true) => Object.entries(ROLES[role][1]).filter(([x]) => ING[x] && ok(x)).map(([id, [g]]) => ({ id, g: step(g * servings) }));

// Une ligne de plat à partir du catalogue, avec ses valeurs et leur source
export function lineOf(id, g, uid, more = {}) {
  const c = CIQUAL[tableId(id)]; const v = c || LABELS[id] || null;
  return { id: uid, f: id, name: ING[id].n, q: g, u: 'g', d: 1, v: v ? [...v] : null, src: v ? (c ? 'Ciqual' : 'Étiquettes') : null, state: v ? stateOf(CIQUAL_REF[tableId(id)]?.[1] || '') : null, ...(ROLE[id] === 'veg' && id !== 'avocat' ? { fv: true } : {}), ...more };
}
export function withSauce(dish, id, uid) {
  const items = dish.items.filter((x) => !x.s); const { sauce, ...rest } = dish; if (!id) return { ...rest, sauce: null, items };
  const base = R[dish.from]; const own = base?.sauce === id; const lines = recipeItems({ id: `${id}@${dish.servings}`, servings: dish.servings, ingredients: sauceLines(id, dish.servings) });
  return { ...rest, sauce: id, items: [...items, ...lines.map((x, i) => ({ id: uid(), ...(own ? { b: base.sauceAt + i } : {}), s: true, f: x.id, name: x.name, q: Math.round(x.g * 10) / 10, u: 'g', d: 1, v: x.v ? [...x.v] : null, src: x.src || null, ...(x.fv ? { fv: true } : {}) }))] };
}
export const scaled = (dish, servings) => ({ ...dish, servings, items: dish.items.map((x) => ({ ...x, q: Math.round(((x.q * servings) / dish.servings) * 10) / 10 })) });

// ---------- Mesures de cuisine ----------
// [libellé, grammes mangeables]. Le gramme se pèse ; le reste est une conversion moyenne, donc approximative.
export function measures(id) {
  const d = ING[id]; if (!d) return []; const e = edible(id); const out = []; const put = (l, g) => { if (g > 0 && !out.some(([x]) => x === l)) out.push([l, g]); };
  if (d.u === 'ml') put('ml', e); else if (d.u !== 'g') put(d.u || 'pièce', e);
  for (const [u, q] of Object.entries(d.units || {})) if (!['g', 'kg', 'ml'].includes(u)) put(u || 'pièce', q * e);
  if (['g', 'ml'].includes(d.u) && ['placard', 'frais'].includes(d.a) && !['cheddar', 'mozzarella', 'feta'].includes(id)) { put('c. à soupe', SPOON['c. à soupe'] * e); put('c. à café', SPOON['c. à café'] * e); }
  return out;
}
const frac = (n) => { const w = Math.floor(n + 1e-6); const f = { 0: '', 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.round((n - w) * 4) / 4] ?? ''; return `${w || !f ? w : ''}${w && f ? ' ' : ''}${f}`; };
// « env. 2 c. à soupe » : la mesure la plus naturelle pour ce poids, ou rien
export function usual(id, g) {
  const l = measures(id).filter(([u]) => !['ml', 'poignée', 'feuille', 'tête'].includes(u)).map(([u, w]) => [u, g / w]).filter(([u, n]) => n >= 0.24 && n <= (u.startsWith('c.') ? 5 : 12)); if (!l.length) return '';
  const best = l.map(([u, n]) => { const r = Math.max(0.25, Math.round(n * 4) / 4); return [u, r, Math.abs(r - n) / n + (r % 1 ? 0.03 : 0) + (r > 5 ? 0.05 : 0)]; }).sort((a, b) => a[2] - b[2])[0];
  if (best[2] > 0.16) return ''; const [u, n] = best; return `${frac(n)} ${n >= 2 && !u.startsWith('c.') ? `${u}s` : u}`;
}

// ---------- Ce qui a changé, et ce que ça demande ----------
const BASE = (rec, servings) => recipeItems(rec).map((x) => ({ ...x, g: (x.g * servings) / rec.servings }));
const COLD = ['skyr', 'yaourt', 'yaourt-grec', 'fromage-blanc', 'cottage']; const BIND = ['farine', 'oeuf', 'levure', 'beurre', 'sucre', 'sucre-roux', 'maizena', 'chocolat', 'gelatine'];
const SALTY = ['sauce-soja', 'nuoc-mam', 'sel', 'sauce-huitre', 'miso', 'bouillon', 'gochujang'];
const TOGETHER = /risotto|gratin|crémeux|lasagnes|soupe|ramen|gnocchi|minestrone|croquette|galette|parmentier|tortilla|quiche/i;
export function changes(rec, dish) {
  const base = BASE(rec, dish.servings); const by = new Map(dish.items.filter((x) => x.b != null).map((x) => [x.b, x])); const swapSauce = rec.sauce && dish.sauce !== rec.sauce; const isS = (i) => rec.sauce && i >= rec.sauceAt;
  const out = { swapped: [], removed: [], added: [], amount: [], sauce: (dish.sauce || null) !== (rec.sauce || null) ? dish.sauce || 'none' : null };
  base.forEach((x, i) => {
    const y = by.get(i); if (!y) { if (!(swapSauce && isS(i))) out.removed.push(x); return; }
    if (y.f !== x.id) out.swapped.push([x, y]); else if (x.g && Math.abs(y.q - x.g) > Math.max(0.3, x.g * 0.04)) out.amount.push([x, y, y.q / x.g]);
  });
  out.added = dish.items.filter((x) => x.b == null && !x.s);
  return { ...out, count: out.swapped.length + out.removed.length + out.added.length + out.amount.length + (out.sauce ? 1 : 0) };
}
// Conseils : [{ warn, text }] ; warn : la recette ou la sécurité en dépend
export function notes(rec, dish) {
  const c = changes(rec, dish); const out = []; const put = (text, warn = false) => { if (!out.some((x) => x.text === text)) out.push({ text, warn }); };
  const meal = rec.kind.includes('meal'); const baked = !meal && rec.time > 5 && !rec.isSauce; const role = (r) => dish.items.some((x) => ROLE[x.f] === r); const had = (r) => recipeItems(rec).some((x) => ROLE[x.id] === r); const joint = TOGETHER.test(rec.name); const hot = !rec.tags.some((t) => ['salade', 'sans cuisson', 'se mange froid'].includes(t));
  const name = (x) => (ING[x.f] ? lower(x.f) : x.name);
  const cook = (id, label) => { if (!ING[id]) return put(`${label} : l’app ne connaît pas sa cuisson. Suis l’emballage.`, true); const h = how(id); if (COLD.includes(id)) { if (hot) put(`${ING[id].n} : froid ou hors du feu seulement, il tranche en chauffant.`, true); return undefined; } return h ? put(`${ING[id].n} : ${h}.`, RAW.includes(id)) : undefined; };
  for (const [x, y] of c.swapped) {
    const label = y.name; const ro = ROLE[y.f];
    put(`Dans les étapes, remplace « ${ING[x.id] ? lower(x.id) : x.name} » par « ${name(y)} ».`);
    if (baked && BIND.includes(x.id)) { put(`${ING[x.id].n} : dans cette recette, c’est ce qui fait la texture. Avec « ${name(y)} », le résultat sera différent : essaie d’abord une petite quantité.`, true); continue; }
    cook(y.f, label);
    if (ro === 'prot' && RAW.includes(x.id) && ready(y.f)) put(`${ING[y.f].n} : pas de cuisson longue. Saute l’étape où cuit « ${lower(x.id)} », et garde la sauce.`);
    if (ro === 'starch' && joint) put(`Dans ce plat, le féculent cuit avec le reste ou lui donne sa tenue. Cuis « ${name(y)} » à part, puis mélange : la texture change.`, true);
    if (/^(steak-hache|steak-hache-5|dinde-hachee)$/.test(x.id) && RAW.includes(y.f) && !/hach/.test(y.f)) put(`La recette part d’une viande hachée : hache « ${name(y)} » finement au couteau.`);
  }
  for (const x of c.added) { if (baked && BIND.includes(x.f)) put(`${ING[x.f].n} en plus : la pâte sera plus ou moins ferme, ajoute-le petit à petit.`, true); else cook(x.f, x.name); }
  for (const [x, y, k] of c.amount) {
    if (baked && BIND.includes(x.id) && Math.abs(k - 1) > 0.15) put(`${ING[x.id].n} : dans une pâte ou une crème, changer cette quantité modifie la texture. Garde les autres dans la même proportion.`, true);
    else if (ROLE[x.id] === 'prot' && k >= 1.4) put(`Plus de ${name(y)} : fais-le cuire en deux fois. Trop serré, il bout au lieu de dorer, et cuit mal au centre.`, true);
    else if (ROLE[x.id] === 'starch' && k >= 1.3) put(`Plus de ${name(y)} : augmente l’eau ou la sauce dans la même proportion.`);
    if (SALTY.includes(x.id) && k >= 1.3) put(`Plus de ${name(y)} : c’est salé, goûte avant d’ajouter du sel.`);
  }
  for (const x of c.removed) {
    if (baked && BIND.includes(x.id)) put(`Sans ${lower(x.id)}, cette recette risque de ne pas tenir. Remplace-le plutôt.`, true);
    else if (meal && x.id === 'oeuf' && dish.items.some((y) => ['panko', 'chapelure'].includes(y.f))) put('Sans œuf, la panure ne colle plus : un peu de yaourt ou de moutarde le remplace.', true);
    else if (ING[x.id]) put(`Saute ce qui concerne « ${lower(x.id)} » dans les étapes.`);
  }
  if (meal && had('prot') && !role('prot')) put('Il n’y a plus de source de protéines : œufs, thon, tofu ou pois chiches peuvent la remplacer.');
  if (meal && had('starch') && !role('starch')) put('Sans féculent, ce repas cale moins longtemps. Du pain à côté suffit, si tu en veux.');
  if (c.sauce && c.sauce !== 'none') { put(`${R[c.sauce].name} : ${R[c.sauce].steps.join(' ')}`); if (hot && R[c.sauce].ingredients.some(([, , n]) => /skyr|yaourt|fromage blanc/.test(n))) put('Cette sauce s’ajoute froide, au moment de servir : elle tranche en chauffant.', true); }
  if (c.sauce === 'none') put('Sans sauce : saute l’étape qui la prépare, et assaisonne avec un filet d’huile et du citron si tu veux.');
  return out;
}
