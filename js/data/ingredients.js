// Catalogue des ingrédients : un produit = un identifiant, quelle que soit l'écriture.
// C'est lui qui évite les doublons (« œuf » / « œufs ») et convertit les unités.
// Valeurs nutritionnelles : scripts/ciqual.py, sinon scripts/etiquettes.py. Lieu d'achat : js/data/asia.js.
//
// n : nom affiché            u : unité de base ('g', 'ml', '' = à la pièce, ou 'tranche', 'boîte'…)
// a : rayon (AISLES)         pack : plus petit format courant, en unité de base (absent = vendu au détail)
// w : poids moyen d'une pièce en g (prix au kilo)      each : le prix de référence est à la pièce
// units : unité de recette → unité de base             al : autres écritures
// fam : produits proches qui peuvent se remplacer, seulement si la personne le demande
const c = (n, u, a, o = {}) => ({ n, u, a, ...o });
export const ING = {
  oeuf: c('Œufs', '', 'proteines', { pack: 6, each: true }),
  dinde: c('Escalope de dinde', 'g', 'proteines', { pack: 250, units: { '': 125 }, al: ['dinde en dés', 'dinde'], fam: 'volaille' }),
  'dinde-hachee': c('Dinde hachée', 'g', 'proteines', { pack: 350 }),
  poulet: c('Blanc de poulet', 'g', 'proteines', { pack: 250, units: { '': 125 }, al: ['filet de poulet', 'escalope de poulet', 'poulet'], fam: 'volaille' }),
  'poulet-cuit': c('Blanc de poulet cuit', 'g', 'proteines', { pack: 200, fam: 'volaille' }),
  'blanc-dinde': c('Blanc de dinde en tranches', 'tranche', 'proteines', { pack: 4, w: 40, al: ['blanc de dinde', 'jambon de dinde'], fam: 'jambon' }),
  'jambon-cru': c('Jambon cru', 'tranche', 'proteines', { pack: 6, w: 15, al: ['jambon sec', 'jambon de pays'] }),
  jambon: c('Jambon', 'tranche', 'proteines', { pack: 4, w: 40, al: ['jambon blanc', 'jambon ou blanc de dinde'], fam: 'jambon' }),
  'steak-hache': c('Steak haché', 'g', 'proteines', { pack: 250, units: { '': 125 }, al: ['steaks hachés', 'bœuf haché', 'viande hachée'] }),
  'poulet-cuisse': c('Cuisses de poulet désossées, sans peau', 'g', 'proteines', { pack: 400, al: ['cuisses de poulet désossées et sans peau', 'cuisse de poulet désossée', 'haut de cuisse de poulet', 'cuisse de poulet'] }),
  'boeuf-rumsteck': c('Bœuf à émincer (rumsteck)', 'g', 'proteines', { pack: 250, al: ['bœuf à émincer', 'bœuf émincé', 'rumsteck', 'bœuf'] }),
  'steak-hache-5': c('Bœuf haché 5 %', 'g', 'proteines', { pack: 250, units: { '': 125 }, al: ['steak haché 5 %', 'bœuf haché maigre'] }),
  'porc-filet': c('Filet mignon de porc', 'g', 'proteines', { pack: 400, al: ['filet mignon', 'porc'] }),
  'saumon-cru': c('Pavé de saumon', 'g', 'proteines', { pack: 125, units: { '': 125 }, al: ['saumon', 'saumon frais'] }),
  lardons: c('Lardons', 'g', 'proteines', { pack: 200, al: ['lardons fumés', 'allumettes de lardons'] }),

  banane: c('Bananes', '', 'legumes', { w: 150 }),
  pomme: c('Pommes', '', 'legumes', { w: 160 }),
  citron: c('Citrons', '', 'legumes', { w: 120, al: ['citron jaune'] }),
  poire: c('Poires', '', 'legumes', { w: 160 }),
  orange: c('Oranges', '', 'legumes', { w: 190 }),
  clementine: c('Clémentines', '', 'legumes', { w: 75, al: ['mandarine'] }),
  peche: c('Pêches', '', 'legumes', { w: 150, al: ['nectarine'] }),
  fraise: c('Fraises', 'g', 'legumes', {}),
  tomate: c('Tomates', '', 'legumes', { w: 120 }),
  'tomates-cerises': c('Tomates cerises', 'g', 'legumes', { pack: 250, units: { '': 12 } }),
  courgette: c('Courgettes', '', 'legumes', { w: 250 }),
  champignons: c('Champignons', 'g', 'legumes', { units: { '': 20 }, al: ['champignons de Paris'] }),
  salade: c('Salade', '', 'legumes', { each: true, units: { 'poignée': 0.2, g: 1 / 300 }, al: ['salade verte', 'laitue', 'laitue iceberg', 'laitue romaine'] }),
  carotte: c('Carottes', '', 'legumes', { w: 110, al: ['carotte râpée'] }),
  concombre: c('Concombre', '', 'legumes', { each: true }),
  poivron: c('Poivrons', '', 'legumes', { w: 180 }),
  oignon: c('Oignons', '', 'legumes', { w: 110, al: ['oignon jaune'] }),
  ail: c('Ail', 'gousse', 'legumes', { pack: 10, w: 5, units: { '': 1, 'tête': 10 } }),
  chou: c('Chou blanc', '', 'legumes', { each: true, w: 1000, units: { g: 1 / 1000 }, al: ['chou', 'chou pointu'] }),
  'pomme-de-terre': c('Pommes de terre', 'g', 'legumes', { units: { '': 150 }, al: ['patate'] }),

  'patate-douce-crue': c('Patates douces', 'g', 'legumes', { units: { '': 300 }, al: ['patate douce'] }),
  'pak-choi': c('Pak choï', 'g', 'legumes', { units: { '': 200 }, al: ['pak choi', 'bok choy'] }),
  aubergine: c('Aubergines', '', 'legumes', { w: 300 }),
  avocat: c('Avocats', '', 'legumes', { each: true }),
  ciboule: c('Oignons verts', 'tige', 'legumes', { pack: 6, w: 12, units: { '': 1 }, al: ['cébette', 'ciboule', 'oignon nouveau'] }),
  'pousses-soja': c('Pousses de haricot mungo (soja)', 'g', 'legumes', { pack: 200, al: ['pousses de soja', 'germes de soja', 'pousses de haricot mungo'] }),
  'oignon-rouge': c('Oignons rouges', '', 'legumes', { w: 110, al: ['oignon rouge'] }),
  poireau: c('Poireaux', '', 'legumes', { w: 200, al: ['poireau'] }),
  'citron-vert': c('Citrons verts', '', 'legumes', { w: 90, al: ['citron vert'] }),
  basilic: c('Basilic frais', 'g', 'legumes', { pack: 20, units: { 'poignée': 10, feuille: 0.5 }, al: ['basilic'] }),
  menthe: c('Menthe fraîche', 'g', 'legumes', { pack: 20, units: { 'poignée': 10, feuille: 0.5 }, al: ['menthe'] }),
  persil: c('Persil frais', 'g', 'legumes', { pack: 20, units: { 'poignée': 10, 'c. à soupe': 4 }, al: ['persil', 'persil plat'] }),
  aneth: c('Aneth frais', 'g', 'legumes', { pack: 20, units: { 'poignée': 10, 'c. à soupe': 3 }, al: ['aneth'] }),
  ciboulette: c('Ciboulette fraîche', 'g', 'legumes', { pack: 20, units: { 'poignée': 10, 'c. à soupe': 3 }, al: ['ciboulette'] }),

  'fromage-blanc': c('Fromage blanc', 'g', 'frais', { pack: 500, units: { 'c. à soupe': 25 }, al: ['fromage blanc nature'] }),
  lait: c('Lait', 'ml', 'frais', { pack: 1000, al: ['lait demi-écrémé'] }),
  beurre: c('Beurre', 'g', 'frais', { pack: 250, units: { noisette: 10 }, al: ['beurre doux'] }),
  parmesan: c('Parmesan', 'g', 'frais', { pack: 100, units: { 'c. à soupe': 8 }, al: ['parmesan râpé'] }),
  mozzarella: c('Mozzarella', 'g', 'frais', { pack: 125, units: { '': 125 } }),
  ricotta: c('Ricotta', 'g', 'frais', { pack: 250, units: { 'c. à soupe': 25 } }),
  'fromage-frais': c('Fromage frais à tartiner', 'g', 'frais', { pack: 150, units: { 'c. à soupe': 25 }, al: ['fromage frais', 'fromage frais nature'] }),
  cottage: c('Cottage cheese', 'g', 'frais', { pack: 200, units: { 'c. à soupe': 25 } }),
  yaourt: c('Yaourt nature', 'g', 'frais', { pack: 500, units: { '': 125, pot: 125, 'c. à soupe': 25 }, al: ['yaourt'] }),
  // Le café se pèse moulu pour les courses, mais compte comme la boisson : le marc ne se mange pas
  cafe: c('Café moulu', 'g', 'epicerie', { pack: 250, units: { tasse: 8 }, al: ['cafe'] }),
  sucre: c('Sucre en morceaux', 'g', 'epicerie', { pack: 1000, units: { morceau: 5, morceaux: 5 } }),
  gaufre: c('Gaufres moelleuses', '', 'epicerie', { pack: 6, w: 55, al: ['gaufre', 'gaufre moelleuse', 'gaufre liegeoise'] }),
  'yaourt-fruits': c('Yaourts aux fruits', 'g', 'frais', { pack: 500, units: { '': 125, pot: 125 }, al: ['yaourt aux fruits'] }),
  skyr: c('Skyr nature', 'g', 'frais', { pack: 450, units: { 'c. à soupe': 25 }, al: ['skyr'] }),
  compote: c('Compote sans sucres ajoutés', 'g', 'epicerie', { pack: 400, units: { '': 100, pot: 100, 'c. à soupe': 20 }, al: ['compote', 'compote de pomme'] }),
  'pate-brisee': c('Pâte brisée', 'rouleau', 'frais', { pack: 1, w: 230, units: { '': 1 } }),
  tofu: c('Tofu ferme', 'g', 'frais', { pack: 200, al: ['tofu', 'tofu nature'] }),
  gnocchis: c('Gnocchis', 'g', 'frais', { pack: 400, al: ['gnocchis à poêler'] }),
  creme: c('Crème légère', 'ml', 'frais', { pack: 200, al: ['crème fluide', 'crème liquide'] }),
  'creme-7': c('Crème légère à 7 %', 'ml', 'frais', { pack: 200, al: ['crème à 7 %'] }),
  feta: c('Feta', 'g', 'frais', { pack: 200 }),
  'yaourt-grec': c('Yaourt à la grecque', 'g', 'frais', { pack: 500, units: { '': 125, pot: 125, 'c. à soupe': 25 }, al: ['yaourt grec'] }),
  emmental: c('Emmental râpé', 'g', 'frais', { pack: 200, al: ['gruyère râpé', 'fromage râpé'] }),

  cheddar: c('Cheddar', 'g', 'frais', { pack: 200, units: { tranche: 20 }, al: ['cheddar en tranches'] }),
  mascarpone: c('Mascarpone', 'g', 'frais', { pack: 250, units: { 'c. à soupe': 25 } }),

  pates: c('Pâtes', 'g', 'epicerie', { pack: 500, fam: 'pates', al: ['spaghetti', 'penne'] }),
  'pates-completes': c('Pâtes complètes', 'g', 'epicerie', { pack: 500, fam: 'pates' }),
  'petites-pates': c('Petites pâtes', 'g', 'epicerie', { pack: 500, fam: 'pates', al: ['coquillettes'] }),
  riz: c('Riz', 'g', 'epicerie', { pack: 500, fam: 'riz', al: ['riz blanc', 'riz cuit', 'riz basmati', 'riz long', 'riz jasmin', 'riz thaï'] }),
  'riz-arborio': c('Riz rond (type arborio)', 'g', 'epicerie', { pack: 500, fam: 'riz', al: ['riz rond', 'riz à risotto', 'riz arborio', 'riz japonais'] }),
  semoule: c('Semoule', 'g', 'epicerie', { pack: 500, al: ['couscous', 'semoule de blé'] }),
  quinoa: c('Quinoa', 'g', 'epicerie', { pack: 400, al: ['quinoa cru'] }),
  granola: c('Granola aux fruits à coque', 'g', 'epicerie', { pack: 400, units: { 'poignée': 30, 'c. à soupe': 10 }, al: ['granola', 'muesli croustillant'] }),
  pesto: c('Pesto vert', 'g', 'epicerie', { pack: 190, units: { 'c. à soupe': 15 }, al: ['pesto', 'pesto au basilic'] }),
  'tomates-sechees': c('Tomates séchées à l’huile, égouttées', 'g', 'epicerie', { pack: 150, units: { '': 8 }, al: ['tomates séchées', 'tomates séchées à l’huile'] }),
  cornichons: c('Cornichons', 'g', 'epicerie', { pack: 200, units: { '': 6 }, al: ['cornichon'] }),
  'ananas-boite': c('Ananas en boîte, au jus', 'g', 'epicerie', { pack: 340, units: { tranche: 40 }, al: ['ananas', 'ananas en boîte', 'ananas au jus'] }),
  cacahuetes: c('Cacahuètes grillées', 'g', 'epicerie', { pack: 200, units: { 'c. à soupe': 10, 'poignée': 25 }, al: ['cacahuètes', 'cacahuète'] }),
  boudoirs: c('Biscuits à la cuillère', '', 'epicerie', { pack: 24, w: 8, al: ['biscuit à la cuillère', 'boudoir'] }),
  'petit-beurre': c('Biscuits petit-beurre', '', 'epicerie', { pack: 24, w: 8.3, al: ['petit-beurre', 'petits-beurre', 'biscuit petit beurre'] }),
  lasagnes: c('Feuilles de lasagnes', 'g', 'epicerie', { pack: 500, units: { feuille: 18 }, al: ['lasagnes'] }),
  avoine: c('Flocons d’avoine', 'g', 'epicerie', { pack: 500, units: { 'c. à soupe': 8 }, al: ['avoine'] }),
  farine: c('Farine', 'g', 'epicerie', { pack: 1000, units: { 'c. à soupe': 10 }, al: ['farine de blé'] }),
  chapelure: c('Chapelure', 'g', 'epicerie', { pack: 250, units: { 'c. à soupe': 8 } }),
  coulis: c('Coulis de tomate', 'g', 'epicerie', { pack: 200, units: { 'c. à soupe': 15 }, al: ['purée de tomate'] }),
  'tomates-concassees': c('Tomates concassées', 'g', 'epicerie', { pack: 400, al: ['tomates pelées'] }),
  thon: c('Thon au naturel', 'boîte', 'epicerie', { pack: 1, w: 140, units: { 'petite boîte': 1, '': 1 }, al: ['thon', 'thon en boîte'] }),
  maquereaux: c('Maquereaux au naturel', 'boîte', 'epicerie', { pack: 1, w: 169, units: { '': 1 }, al: ['maquereaux', 'maquereaux en boîte'] }),
  sardines: c('Sardines à l’huile', 'boîte', 'epicerie', { pack: 1, w: 135, units: { '': 1 }, al: ['sardines', 'sardines en boîte'] }),
  olives: c('Olives', 'g', 'epicerie', { pack: 160, units: { '': 4 } }),
  'pois-chiches': c('Pois chiches', 'boîte', 'epicerie', { pack: 1, w: 400, units: { '': 1 } }),
  'haricots-rouges': c('Haricots rouges', 'boîte', 'epicerie', { pack: 1, w: 400, units: { '': 1 } }),
  'haricots-blancs': c('Haricots blancs', 'boîte', 'epicerie', { pack: 1, w: 400, units: { '': 1 } }),
  mais: c('Maïs', 'g', 'epicerie', { pack: 150, units: { 'boîte': 150 } }),
  'lait-coco': c('Lait de coco', 'ml', 'epicerie', { pack: 200, units: { brique: 200, 'boîte': 400 } }),
  'lait-coco-leger': c('Lait de coco allégé', 'ml', 'epicerie', { pack: 200, al: ['lait de coco léger'] }),
  panko: c('Chapelure panko', 'g', 'epicerie', { pack: 200, units: { 'c. à soupe': 5 }, al: ['panko'] }),
  'lentilles-corail': c('Lentilles corail', 'g', 'epicerie', { pack: 500 }),
  lentilles: c('Lentilles vertes', 'g', 'epicerie', { pack: 500, al: ['lentilles'] }),
  chocolat: c('Chocolat noir', 'g', 'epicerie', { pack: 100, units: { 'carré': 10, tablette: 100 }, al: ['chocolat'] }),
  amandes: c('Amandes', 'g', 'epicerie', { pack: 200, units: { '': 1.2 } }),
  'beurre-cacahuete': c('Beurre de cacahuète', 'g', 'epicerie', { pack: 350, units: { 'c. à soupe': 18 } }),

  'poisson-blanc': c('Poisson blanc surgelé', 'g', 'surgeles', { pack: 400, units: { filet: 120, '': 120 }, al: ['poisson blanc', 'colin', 'colin surgelé', 'cabillaud', 'merlu', 'lieu'] }),
  'crevettes-crues': c('Crevettes crues décortiquées surgelées', 'g', 'surgeles', { pack: 300, al: ['crevettes', 'crevettes crues', 'crevettes crues décortiquées'] }),
  'legumes-surgeles': c('Mélange de légumes surgelés', 'g', 'surgeles', { pack: 750, al: ['légumes surgelés'] }),
  epinards: c('Épinards surgelés', 'g', 'surgeles', { pack: 750, units: { 'poignée': 50 }, al: ['épinards', 'épinards ou petits pois surgelés'] }),
  'haricots-verts': c('Haricots verts surgelés', 'g', 'surgeles', { pack: 750, al: ['haricots verts'] }),
  brocoli: c('Brocoli surgelé', 'g', 'surgeles', { pack: 750, al: ['brocoli'] }),
  'petits-pois-surgeles': c('Petits pois surgelés', 'g', 'surgeles', { pack: 750, al: ['petits pois'] }),
  'fruits-rouges': c('Fruits rouges surgelés', 'g', 'surgeles', { pack: 450, al: ['fruits rouges'] }),

  'pain-graines': c('Pain aux graines', 'tranche', 'pain', { pack: 10, w: 50, al: ['pain aux cereales'], fam: 'pain' }),
  'pain-complet': c('Pain complet', 'tranche', 'pain', { pack: 14, w: 36, fam: 'pain' }),
  pain: c('Pain', 'tranche', 'pain', { pack: 14, w: 36, al: ['pain de mie'], fam: 'pain' }),
  tortilla: c('Grandes tortillas (wraps)', '', 'pain', { pack: 6, w: 62, al: ['grande tortilla', 'tortilla', 'wrap'] }),
  'pain-burger': c('Pains burger', '', 'pain', { pack: 4, w: 65, al: ['pain burger', 'pain à burger', 'pain hamburger', 'buns'] }),
  pita: c('Pains pita', '', 'pain', { pack: 5, w: 80, al: ['pain pita'] }),

  miel: c('Miel', 'g', 'placard', { pack: 250, units: { 'c. à soupe': 20, 'c. à café': 7 } }),
  cacao: c('Cacao en poudre', 'g', 'placard', { pack: 250, units: { 'c. à soupe': 7, 'c. à café': 2.5 }, al: ['cacao'] }),
  huile: c('Huile', 'ml', 'placard', { pack: 1000, units: { spray: 0.25 }, al: ['huile de tournesol'], fam: 'huile' }),
  'huile-olive': c('Huile d’olive', 'ml', 'placard', { pack: 500, fam: 'huile' }),
  'sauce-soja': c('Sauce soja', 'ml', 'placard', { pack: 150 }),
  ketchup: c('Ketchup', 'g', 'placard', { pack: 450, units: { 'c. à soupe': 17 } }),
  'creme-balsamique': c('Crème balsamique', 'ml', 'placard', { pack: 250, al: ['creme de vinaigre balsamique', 'veloute balsamique', 'veloute de vinaigre balsamique'] }),
  mayonnaise: c('Mayonnaise', 'g', 'placard', { pack: 235, units: { 'c. à soupe': 15, 'c. à café': 5 } }),
  vinaigre: c('Vinaigre de riz ou de cidre', 'ml', 'placard', { pack: 500, al: ['vinaigre', 'vinaigre de riz', 'vinaigre de cidre', 'vinaigre blanc'] }),
  'vinaigre-balsamique': c('Vinaigre balsamique', 'ml', 'placard', { pack: 500, al: ['balsamique'] }),
  worcestershire: c('Sauce Worcestershire', 'ml', 'placard', { pack: 150, al: ['worcestershire'] }),
  sriracha: c('Sauce sriracha', 'g', 'placard', { pack: 200, units: { 'c. à soupe': 17, 'c. à café': 6 }, al: ['sriracha'] }),
  'huile-pimentee': c('Huile pimentée croustillante', 'g', 'placard', { pack: 200, units: { 'c. à café': 5 }, al: ['crispy chili oil'] }),
  vinaigrette: c('Vinaigrette', 'ml', 'placard', { pack: 350 }),
  bouillon: c('Cubes de bouillon', 'cube', 'placard', { pack: 8, w: 10, units: { '': 1, ml: 1 / 500 }, al: ['cube de bouillon', 'bouillon', 'bouillon de poulet dégraissé', 'bouillon de poulet'] }),
  'sucre-roux': c('Sucre roux', 'g', 'placard', { pack: 500, units: { 'c. à soupe': 12 }, al: ['sucre'] }),
  'sucre-vanille': c('Sucre vanillé', 'g', 'placard', { pack: 75, units: { sachet: 7.5 } }),
  levure: c('Levure chimique', 'sachet', 'placard', { pack: 1, units: { '': 1 } }),
  moutarde: c('Moutarde', 'g', 'placard', { pack: 350, units: { 'c. à soupe': 15, 'c. à café': 5 } }),
  maizena: c('Fécule de maïs (Maïzena)', 'g', 'placard', { pack: 400, units: { 'c. à soupe': 10, 'c. à café': 3 }, al: ['fécule', 'maïzena'] }),
  gingembre: c('Gingembre en poudre', 'g', 'placard', { pack: 40, units: { 'c. à café': 2.5 }, al: ['gingembre'] }),
  'ail-poudre': c('Ail en poudre', 'g', 'placard', { pack: 60, units: { 'c. à café': 3 }, al: ['ail semoule'] }),
  'oignon-poudre': c('Oignon en poudre', 'g', 'placard', { pack: 60, units: { 'c. à café': 2.5 }, al: ['oignon semoule'] }),
  piment: c('Piment en poudre', 'g', 'placard', { pack: 35, units: { 'c. à café': 2, 'pincée': 0.3 }, al: ['piment', 'piment de cayenne'] }),
  herbes: c('Herbes de Provence', 'g', 'placard', { pack: 20, units: { 'c. à café': 1 } }),
  curry: c('Curry en poudre', 'g', 'placard', { pack: 40, units: { 'c. à café': 2.5 }, al: ['curry', 'curry ou garam masala'] }),
  paprika: c('Paprika', 'g', 'placard', { pack: 40, units: { 'c. à café': 2.5 } }),
  cumin: c('Cumin', 'g', 'placard', { pack: 40, units: { 'c. à café': 2.5 } }),
  cannelle: c('Cannelle', 'g', 'placard', { pack: 40, units: { 'c. à café': 2.5 } }),
  origan: c('Origan', 'g', 'placard', { pack: 10, units: { 'pincée': 0.5 } }),
  sel: c('Sel', 'g', 'placard', { pack: 500 }),
  poivre: c('Poivre', 'g', 'placard', { pack: 40 }),

  // Cuisines d'Asie : conservation, remplacements et lieu d'achat dans js/data/asia.js
  nouilles: c('Nouilles de blé sèches', 'g', 'asie', { pack: 250, al: ['nouilles', 'nouilles de blé', 'nouilles ramen', 'nouilles chinoises', 'nouilles aux œufs'] }),
  udon: c('Udon précuits', 'portion', 'asie', { pack: 3, w: 200, units: { '': 1, sachet: 1 }, al: ['nouilles udon'] }),
  miso: c('Miso', 'g', 'asie', { pack: 400, units: { 'c. à soupe': 18, 'c. à café': 6 }, al: ['pâte de miso', 'miso blanc'] }),
  mirin: c('Mirin', 'ml', 'asie', { pack: 500 }),
  dashi: c('Dashi en poudre', 'g', 'asie', { pack: 40, units: { 'c. à café': 3 }, al: ['dashi', 'hondashi'] }),
  'curry-japonais': c('Curry japonais en tablette', 'g', 'asie', { pack: 220, units: { 'carré': 20 }, al: ['curry japonais', 'roux de curry japonais'] }),
  gochujang: c('Gochujang', 'g', 'asie', { pack: 200, units: { 'c. à soupe': 18, 'c. à café': 6 }, al: ['pâte de piment coréenne'] }),
  kimchi: c('Kimchi', 'g', 'asie', { pack: 300 }),
  tteok: c('Tteok (bâtonnets de riz coréens)', 'g', 'asie', { pack: 500, al: ['tteok', 'galettes de riz coréennes'] }),
  'vermicelles-patate': c('Vermicelles de patate douce', 'g', 'asie', { pack: 500, al: ['dangmyeon', 'nouilles de patate douce'] }),
  'pate-haricot-noir': c('Pâte de haricots noirs coréenne (chunjang)', 'g', 'asie', { pack: 300, units: { 'c. à soupe': 18 }, al: ['chunjang', 'pâte de haricots noirs'] }),
  nori: c('Feuilles de nori', 'feuille', 'asie', { pack: 10, w: 2.5, units: { '': 1 }, al: ['nori', 'algue nori'] }),
  wakame: c('Wakamé séché', 'g', 'asie', { pack: 50, units: { 'c. à café': 1.5 }, al: ['wakamé'] }),
  'huile-sesame': c('Huile de sésame', 'ml', 'asie', { pack: 250 }),
  sesame: c('Graines de sésame', 'g', 'asie', { pack: 100, units: { 'c. à soupe': 9, 'c. à café': 3 }, al: ['sésame'] }),
  'pate-curry': c('Pâte de curry rouge', 'g', 'asie', { pack: 110, units: { 'c. à soupe': 15, 'c. à café': 5 } }),
  'pate-curry-verte': c('Pâte de curry verte', 'g', 'asie', { pack: 110, units: { 'c. à soupe': 15, 'c. à café': 5 }, al: ['pâte de curry vert'] }),
  'nuoc-mam': c('Nuoc-mâm (sauce poisson)', 'ml', 'asie', { pack: 200, al: ['nuoc-mâm', 'nuoc mam', 'sauce poisson'] }),
  'sauce-huitre': c('Sauce d’huître', 'g', 'asie', { pack: 250, units: { 'c. à soupe': 18, 'c. à café': 6 }, al: ['sauce huître'] }),
  'nouilles-riz': c('Nouilles de riz plates, sèches', 'g', 'asie', { pack: 400, al: ['nouilles de riz', 'nouilles à pad thaï'] }),
  'vermicelles-riz': c('Vermicelles de riz secs', 'g', 'asie', { pack: 250, al: ['vermicelles de riz', 'vermicelle de riz'] }),
  'feuilles-riz': c('Galettes de riz à rouler', 'feuille', 'asie', { pack: 20, w: 10, units: { '': 1 }, al: ['feuilles de riz', 'galettes de riz'] }),
};
// Un libellé de recette qui désigne deux produits
const SPLIT = { 'cumin & paprika': ['cumin', 'paprika'] };
export const SCALE_SPOONS = { 'c. à soupe': 15, 'c. à café': 5, 'pincée': 1, filet: 10, noisette: 10, 'poignée': 40 };

// ---------- Reconnaissance des noms ----------
const STOP = new Set(['de', 'd', 'du', 'des', 'la', 'le', 'les', 'l', 'en', 'au', 'aux', 'a', 'un', 'une']);
// « Œufs », « oeuf » et « ŒUF » donnent la même clé ; « miel » et « sirop d'érable » jamais.
// Pas de ressemblance approximative : poire et poivre sont à une lettre l'un de l'autre.
export function norm(s) {
  return String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9%&]+/g, ' ').trim().split(' ').filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w).replace(/([a-z])\1/g, '$1')).join(' ');
}
const INDEX = new Map();
for (const [id, d] of Object.entries(ING)) for (const name of [d.n, id.replace(/-/g, ' '), ...(d.al || [])]) INDEX.set(norm(name), id);
export const resolve = (name) => INDEX.get(norm(name)) || null;
export const idsFor = (name) => { const id = resolve(name); return SPLIT[name] || (id ? [id] : []); };
// Écritures qui changent la quantité : 150 g de riz cuit = 60 g de riz à acheter
const SCALE = { [norm('riz cuit')]: 0.4 };
const recipeCache = new Map();
// Ingrédients d'une recette, en unités de base, pour ses `servings` portions
export function parts(rec) {
  // opt : produit facultatif
  if (rec.parts) return rec.parts; // plat personnel : déjà traduit par js/core/dishes.js, et modifiable, donc jamais gardé en mémoire ici
  if (!recipeCache.has(rec.id)) recipeCache.set(rec.id, rec.ingredients.flatMap(([q, unit, name, aisle]) => {
    const ids = idsFor(name); const f = SCALE[norm(name)] || 1;
    if (!ids.length) return [{ key: `x:${norm(name)}|${unit}`, id: null, name, u: unit, aisle, q: q || 0 }];
    return ids.map((id) => ({ key: id, id, name: ING[id].n, u: ING[id].u, aisle: ING[id].a, ...(rec.opt?.includes(id) ? { opt: true } : {}), q: ((toBase(id, q, unit) || 0) * f) / ids.length }));
  }));
  return recipeCache.get(rec.id);
}

// ---------- Unités ----------
const unitKey = (u) => {
  const x = String(u || '').toLowerCase().replace(/\s*\(.*\)$/, '').trim();
  if (/^(c\. ?à ?s|cs$|cuill?[èe]res? à soupe)/.test(x)) return 'c. à soupe';
  if (/^(c\. ?à ?c|cc$|cuill?[èe]res? à café)/.test(x)) return 'c. à café';
  if (/^(l|litres?)$/.test(x)) return 'l';
  return x.length > 3 ? x.replace(/s$/, '') : x;
};
const MASS = { kg: 1000, g: 1, l: 1000, cl: 10, ml: 1 };
// Convertit vers l'unité de base du produit ; null si l'unité n'a pas de sens pour lui.
export function toBase(id, q, unit) {
  const d = ING[id]; const u = unitKey(unit); const n = q || 1;
  if (d.units && d.units[u] != null) return n * d.units[u];
  if (u === d.u) return n;
  if (d.u === 'g' || d.u === 'ml') {
    if (MASS[u]) return n * MASS[u];
    if (SCALE_SPOONS[u]) return n * SCALE_SPOONS[u];
    return n * (d.pack || 100); // « 2 paquets », « 1 boîte », « 3 » : autant de formats courants
  }
  if (MASS[u]) return d.w ? (n * MASS[u]) / d.w : null;
  return n;
}
// Poids en g d'une unité de base (prix au kilo, produits proches)
export const gramsOf = (d) => (d.u === 'g' || d.u === 'ml' ? 1 : d.w || 0);

// « 6 œufs », « 500 g de riz », « lait 1,5 L », « œufs x6 » → { q, unit, name }
const UNITS = 'kg|g|ml|cl|l|litres?|bo[iî]tes?|briques?|sachets?|paquets?|tranches?|tablettes?|cubes?';
export function parseEntry(text) {
  const t = text.trim().replace(/\s+/g, ' '); const num = (x) => Number(x.replace(',', '.'));
  let m = t.match(new RegExp(`^(\\d+(?:[.,]\\d+)?) ?(?:(${UNITS})(?![a-zà-ÿœ]))?\\s+(?:de |d['’])?(.+)$`, 'i'));
  if (m) return { q: num(m[1]), unit: m[2] || '', name: m[3] };
  m = t.match(new RegExp(`^(.+?) ?(?:[x×] ?(\\d+)|(\\d+(?:[.,]\\d+)?) ?(${UNITS}))$`, 'i'));
  if (m) return { q: num(m[2] || m[3]), unit: m[4] || '', name: m[1] };
  return { q: null, unit: '', name: t };
}

const f1 = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
export function showQty(q, u) {
  if (q == null) return '';
  if (u === 'g' || u === 'ml') {
    const r = q >= 100 ? Math.round(q / 5) * 5 : Math.round(q);
    if (r >= 1000) return `${(r / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${u === 'g' ? 'kg' : 'L'}`;
    return u === 'ml' && r >= 100 ? `${f1(r / 10)} cl` : `${r || 1} ${u}`;
  }
  const n = f1(Math.ceil(q - 1e-6)); // on n'achète pas une demi-courgette
  return u ? `${n} ${u}${q > 1 ? 's' : ''}` : n;
}

// Rubriques de « Mes placards »
export const PANTRY = [
  ['feculents', 'Pâtes, riz, semoule', ['pates', 'pates-completes', 'petites-pates', 'riz', 'riz-arborio', 'avoine', 'farine', 'chapelure', 'panko', 'semoule', 'quinoa', 'granola', 'lasagnes', 'lentilles', 'lentilles-corail']],
  ['conserves', 'Conserves', ['tomates-concassees', 'coulis', 'thon', 'maquereaux', 'sardines', 'pois-chiches', 'haricots-rouges', 'haricots-blancs', 'mais', 'lait-coco', 'lait-coco-leger', 'olives', 'compote', 'cornichons', 'tomates-sechees', 'ananas-boite', 'cacahuetes', 'boudoirs', 'petit-beurre']],
  ['epices', 'Épices et condiments', ['curry', 'paprika', 'cumin', 'cannelle', 'origan', 'gingembre', 'ail-poudre', 'oignon-poudre', 'piment', 'herbes', 'moutarde', 'maizena', 'bouillon', 'miel', 'cacao', 'chocolat', 'amandes', 'sucre-roux', 'sucre-vanille', 'sucre', 'cafe', 'levure']],
  ['huiles', 'Huiles et sauces', ['huile', 'huile-olive', 'sauce-soja', 'vinaigrette', 'creme-balsamique', 'ketchup', 'mayonnaise', 'vinaigre', 'sriracha', 'worcestershire', 'huile-pimentee', 'beurre-cacahuete', 'vinaigre-balsamique', 'pesto']],
  ['asie', 'Cuisines d’Asie', ['nouilles', 'udon', 'miso', 'mirin', 'dashi', 'huile-sesame', 'sesame', 'nori', 'wakame', 'curry-japonais', 'pate-curry', 'gochujang', 'kimchi', 'tteok', 'vermicelles-patate', 'pate-haricot-noir', 'nuoc-mam', 'sauce-huitre', 'nouilles-riz', 'vermicelles-riz', 'feuilles-riz', 'pate-curry-verte']],
  ['frais', 'Produits frais', ['oeuf', 'lait', 'fromage-blanc', 'beurre', 'parmesan', 'emmental', 'cheddar', 'mozzarella', 'ricotta', 'fromage-frais', 'cottage', 'yaourt', 'creme', 'tofu', 'lardons', 'steak-hache', 'mascarpone', 'oignon', 'oignon-rouge', 'poireau', 'ail', 'chou', 'carotte', 'pomme-de-terre', 'patate-douce-crue', 'avocat', 'feta', 'yaourt-grec', 'banane', 'pomme', 'poire', 'orange', 'clementine', 'skyr', 'yaourt-fruits']],
  ['surgeles', 'Produits surgelés', ['poisson-blanc', 'crevettes-crues', 'epinards', 'legumes-surgeles', 'haricots-verts', 'brocoli', 'petits-pois-surgeles', 'fruits-rouges']],
];

// ---------- Ce qu'on met dans le panier ----------
// Mot courant du conditionnement ; sinon « paquet ». Au détail (pas de `pack`) : pièces ou poids.
const PACK_WORD = Object.fromEntries(Object.entries({
  'boîte': 'oeuf poisson-blanc tomates-concassees cacao bouillon sucre ananas-boite', bouquet: 'basilic menthe persil aneth ciboulette', barquette: 'poulet-cuisse boeuf-rumsteck steak-hache-5 porc-filet dinde dinde-hachee poulet poulet-cuit steak-hache saumon-cru lardons blanc-dinde jambon jambon-cru tomates-cerises', bouteille: 'lait huile huile-olive sauce-soja ketchup vinaigrette creme-balsamique mirin huile-sesame vinaigre worcestershire sriracha vinaigre-balsamique nuoc-mam sauce-huitre',
  pot: 'mascarpone pesto cornichons tomates-sechees pate-curry-verte fromage-blanc ricotta fromage-frais cottage skyr miel moutarde beurre-cacahuete miso gochujang pate-curry olives yaourt-grec mayonnaise kimchi huile-pimentee pate-haricot-noir', brique: 'coulis lait-coco lait-coco-leger creme creme-7', sachet: 'parmesan emmental legumes-surgeles epinards haricots-verts brocoli fruits-rouges amandes nori wakame sesame dashi crevettes-crues tteok vermicelles-patate panko pousses-soja petits-pois-surgeles cacahuetes', lot: 'yaourt yaourt-fruits compote',
  tablette: 'chocolat curry-japonais', plaquette: 'beurre', boule: 'mozzarella', 'tête': 'ail', flacon: 'ail-poudre oignon-poudre piment gingembre herbes curry paprika cumin cannelle origan poivre',
}).flatMap(([w, ids]) => ids.split(' ').map((id) => [id, w])));
// 640 g de pâtes, vendues par 500 g → « 2 paquets de 500 g »
export function packLabel(id, buy, u = '') {
  const d = ING[id]; if (!buy) return ''; if (!d) return showQty(buy, u);
  if (!d.pack) return d.u === 'g' || d.u === 'ml' ? `env. ${showQty(buy, d.u)}` : showQty(buy, d.u);
  if (d.pack === 1) return showQty(buy, d.u);
  const n = Math.max(1, Math.round(buy / d.pack)); const w = PACK_WORD[id] || 'paquet';
  return id === 'ail' ? `${n} tête${n > 1 ? 's' : ''}` : `${n} ${w}${n > 1 ? 's' : ''} de ${showQty(d.pack, d.u)}`;
}
