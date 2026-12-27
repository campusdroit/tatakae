// Régimes et allergies : quels produits du catalogue (js/data/ingredients.js) les recettes doivent éviter.
// Chaque produit est classé ici, même « rien à signaler » : scripts/tests-onboarding.sh refuse un produit oublié.
// Prudence : dans le doute, un produit est écarté (sauces, bouillons, pâtes de curry). Les traces ne sont pas connues,
// et la recette ne remplace jamais l'étiquette : c'est dit à l'écran.
//
// v viande · p porc · f poisson · c crustacés · l lait · o œuf · m miel
// g gluten · a arachide · n fruits à coque · s soja · e sésame · d moutarde
export const TAGS = {
  oeuf: 'o', dinde: 'v', 'dinde-hachee': 'v', poulet: 'v', 'poulet-cuit': 'v', 'blanc-dinde': 'v', 'jambon-cru': 'vp', jambon: 'vp', 'steak-hache': 'v', 'saumon-cru': 'f', lardons: 'vp',
  banane: '', pomme: '', citron: '', poire: '', orange: '', clementine: '', peche: '', fraise: '', tomate: '', 'tomates-cerises': '', courgette: '', champignons: '', salade: '', carotte: '', concombre: '', poivron: '', oignon: '', ail: '', chou: '', 'pomme-de-terre': '',
  'fromage-blanc': 'l', lait: 'l', beurre: 'l', parmesan: 'l', mozzarella: 'l', ricotta: 'l', 'fromage-frais': 'l', cottage: 'l', yaourt: 'l', 'yaourt-fruits': 'l', skyr: 'l', creme: 'l', emmental: 'l', cheddar: 'l',
  cafe: '', sucre: '', gaufre: 'glos', compote: '', 'pate-brisee': 'glo', tofu: 's', gnocchis: 'go',
  pates: 'g', 'pates-completes': 'g', 'petites-pates': 'g', riz: '', 'riz-arborio': '', semoule: 'g', lasagnes: 'go', avoine: 'g', farine: 'g', chapelure: 'g',
  coulis: '', 'tomates-concassees': '', thon: 'f', maquereaux: 'f', sardines: 'f', olives: '', 'pois-chiches': '', 'haricots-rouges': '', 'haricots-blancs': '', mais: '', 'lait-coco': '', 'lentilles-corail': '', lentilles: '',
  chocolat: 'lns', amandes: 'n', 'beurre-cacahuete': 'a', 'poisson-blanc': 'f', 'legumes-surgeles': '', epinards: '', 'haricots-verts': '', brocoli: '', 'fruits-rouges': '',
  'pain-graines': 'ge', 'pain-complet': 'g', pain: 'g', tortilla: 'g', 'pain-burger': 'gelo', miel: 'm', cacao: '', huile: '', 'huile-olive': '', 'sauce-soja': 'sg', ketchup: '', 'creme-balsamique': '', vinaigrette: 'd', bouillon: 'vglo', 'sucre-roux': '', levure: 'g', moutarde: 'd', maizena: '', gingembre: '', herbes: '', curry: 'd', paprika: '', cumin: '', cannelle: '', origan: '', sel: '', poivre: '',
  nouilles: 'go', udon: 'g', miso: 'sg', mirin: '', dashi: 'f', 'curry-japonais': 'glsv', gochujang: 'sg', nori: 'c', wakame: 'c', 'huile-sesame': 'e', sesame: 'e', 'pate-curry': 'fc',
  'poulet-cuisse': 'v', 'boeuf-rumsteck': 'v', 'steak-hache-5': 'v', 'porc-filet': 'vp', 'crevettes-crues': 'c', 'patate-douce-crue': '', 'pak-choi': '', aubergine: '', avocat: '', ciboule: '', 'pousses-soja': 's',
  feta: 'l', 'yaourt-grec': 'l', 'creme-7': 'l', mayonnaise: 'od', vinaigre: '', worcestershire: 'fg', sriracha: '', 'huile-pimentee': 'sea', 'ail-poudre': '', 'oignon-poudre': '', piment: '', 'lait-coco-leger': '', panko: 'g',
  kimchi: 'fc', tteok: 'g', 'vermicelles-patate': '', 'pate-haricot-noir': 'sg',
  'oignon-rouge': '', poireau: '', 'citron-vert': '', basilic: '', menthe: '', persil: '', aneth: '', ciboulette: '', mascarpone: 'l', quinoa: '', granola: 'gn', pesto: 'ln', 'tomates-sechees': '', cornichons: 'd', 'ananas-boite': '', cacahuetes: 'a', boudoirs: 'go', 'petit-beurre': 'gl',
  'petits-pois-surgeles': '', pita: 'g', 'vinaigre-balsamique': '', 'sucre-vanille': '', 'pate-curry-verte': 'fc', 'nuoc-mam': 'f', 'sauce-huitre': 'csg', 'nouilles-riz': '', 'vermicelles-riz': '', 'feuilles-riz': '',
};
// Bouillon : en cubes, il existe en version légumes. Il n'écarte donc pas une recette végétarienne, seulement les allergies.
const SOFT = { bouillon: 'v', 'curry-japonais': 'v' };
// Chocolat noir : sans lait le plus souvent ; il compte pour une allergie, pas pour une alimentation végétale.
const TRACE = { chocolat: 'l', gnocchis: 'o', nouilles: 'o', bouillon: 'lo', 'pain-burger': 'lo', lasagnes: 'o', nori: 'c', wakame: 'c' };

export const DIETS = {
  '': ['Je mange de tout', ''], flexi: ['Plutôt peu de viande', ''], pesc: ['Poisson, pas de viande', 'v'], veggie: ['Végétarien', 'vfc'], vegan: ['Végétalien', 'vfclom'], noporc: ['Sans porc', 'p'],
};
export const ALLERGENS = { g: 'Gluten', l: 'Lait', o: 'Œuf', a: 'Arachide', n: 'Fruits à coque', s: 'Soja', f: 'Poisson', c: 'Crustacés', e: 'Sésame', d: 'Moutarde' };

// Aliments simples proposés en complément d'un menu (EXTRAS de js/core/intake.js), absents du catalogue de recettes
const PLAIN = { 'pain-blanc': 'g', comte: 'l', noix: 'n' };
// Un aliment seul (identifiant du catalogue ou de la table Ciqual)
export const suitsFood = (id, profile) => { const t = TAGS[id] ?? PLAIN[id]; if (t == null) return !profile.allergies?.length; const no = (DIETS[profile.diet]?.[1] || '') + (profile.allergies || []).join(''); return ![...t].some((x) => no.includes(x)); };

// ids : produits de la recette, facultatifs compris
export function suits(ids, { diet = '', allergies = [] } = {}) {
  const no = DIETS[diet]?.[1] || ''; if (!no && !allergies?.length) return true;
  for (const id of ids) {
    const t = TAGS[id]; if (t == null) { if (allergies?.length) return false; continue; } // produit inconnu : jamais proposé à une personne allergique
    for (const x of t) { if (allergies?.includes(x)) return false; if (no.includes(x) && !SOFT[id]?.includes(x) && !TRACE[id]?.includes(x)) return false; }
  }
  return true;
}
