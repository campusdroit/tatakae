// Recettes TATAKAE : abordables, faisables dans un studio (1-2 feux, micro-ondes,
// mini-four facultatif), variées et gourmandes. Aucune n'interdit le plaisir.
// Ingrédient : [quantité, unité, nom, rayon]. Quantités pour `servings` portions.
// Matériel et variantes de cuisson : js/data/gear.js (obligatoire pour toute nouvelle recette).
// Un nom nouveau doit exister dans js/data/ingredients.js, sinon il n'a ni regroupement ni prix.
import { norm, parts } from './ingredients.js';
import { suits } from './diets.js';
import { TREATS } from './treats.js';
import { MEALS } from './meals.js';
import { ASIE } from './meals-asie.js';
import { PATATE } from './meals-patate.js';
import { SALADES } from './meals-salades.js';
import { ASIE2 } from './meals-asie-2.js';
import { QUOTIDIEN } from './meals-quotidien.js';
import { MATIN } from './matin-douceurs.js';
import { SAUCES } from './sauces.js';
import { DESC } from './descriptions.js';
import { DESSERTS } from './desserts.js';
import { canCook } from './gear.js';

export const AISLES = {
  legumes: 'Fruits & légumes',
  proteines: 'Viande, poisson & œufs',
  frais: 'Crèmerie & frais',
  epicerie: 'Épicerie',
  asie: 'Épicerie asiatique',
  surgeles: 'Surgelés',
  pain: 'Boulangerie',
  placard: 'À vérifier dans les placards',
  autre: 'Autres produits',
};

export const SLOTS = {
  breakfast: { label: 'Petit-déj', long: 'Petit-déjeuner', emoji: '☀️' },
  lunch: { label: 'Déjeuner', long: 'Déjeuner', emoji: '🥗' },
  dinner: { label: 'Dîner', long: 'Dîner', emoji: '🌙' },
  snack: { label: 'Collation', long: 'Collation', emoji: '🍌' },
  lunchDessert: { label: 'Dessert du midi', long: 'Dessert du déjeuner' },
  dinnerDessert: { label: 'Dessert du soir', long: 'Dessert du dîner' },
};
// Un dessert a sa propre case, rattachée à un repas : il se coche, s'achète et se change seul, mais
// compte dans le déjeuner ou le dîner. La collation reste indépendante des repas.
export const DESSERT_OF = { lunch: 'lunchDessert', dinner: 'dinnerDessert' };
export const MEAL_OF = { lunchDessert: 'lunch', dinnerDessert: 'dinner' };

export const BALANCE = {
  proteines: { label: 'Protéines', color: 'coral' },
  legumes: { label: 'Légumes', color: 'sage' },
  feculents: { label: 'Féculents', color: 'sun' },
  fruits: { label: 'Fruit', color: 'plum' },
};

const BASE = [
  // ===================== PETITS-DÉJEUNERS =====================
  {
    id: 'cafe-gaufre', name: 'Café au lait sucré & gaufre', color: 'sun',
    kind: ['breakfast'], time: 4, level: 'rapide', servings: 1, tags: ['sans cuisson'], balance: ['feculents'],
    ingredients: [[1, 'tasse', 'café', 'epicerie'], [150, 'ml', 'lait', 'frais'], [2, 'morceaux', 'sucre en morceaux', 'epicerie'], [1, '', 'gaufre moelleuse', 'epicerie']],
    steps: ['Prépare le café et chauffe le lait.', 'Mélange-les, sucre, et sers avec la gaufre.'],
    swaps: ['Gaufre → tartine beurrée ou brioche', 'Lait → boisson végétale'],
    tip: 'Compté pour une gaufre nature de 55 g et 2 morceaux de sucre. Touche un ingrédient pour changer sa quantité.',
  },
  {
    id: 'bol-fb-banane', name: 'Bol fromage blanc, banane & avoine', emoji: '🥣', color: 'sun',
    kind: ['breakfast', 'snack'], time: 5, level: 'rapide', servings: 1, tags: ['sans cuisson'],
    balance: ['proteines', 'feculents', 'fruits'],
    ingredients: [[150, 'g', 'fromage blanc', 'frais'], [1, '', 'banane', 'legumes'], [30, 'g', 'flocons d’avoine', 'epicerie'], [1, 'c. à café', 'miel', 'placard']],
    steps: ['Verse le fromage blanc dans un bol.', 'Ajoute la banane en rondelles et les flocons d’avoine.', 'Un filet de miel, et c’est prêt.'],
    swaps: ['Pas de fromage blanc → yaourt nature ou skyr', 'Pas de banane → pomme râpée ou fruits rouges surgelés', 'Pas d’avoine → muesli ou granola'],
  },
  {
    id: 'overnight-oats', name: 'Overnight oats banane-cacao', emoji: '🫙', color: 'plum',
    kind: ['breakfast'], time: 5, level: 'rapide', servings: 2, batch: true, tags: ['sans cuisson', 'à préparer la veille'],
    balance: ['proteines', 'feculents', 'fruits'],
    ingredients: [[80, 'g', 'flocons d’avoine', 'epicerie'], [250, 'ml', 'lait', 'frais'], [150, 'g', 'fromage blanc', 'frais'], [1, '', 'banane', 'legumes'], [2, 'c. à café', 'cacao en poudre', 'placard']],
    steps: ['Dans deux bocaux, répartis avoine, lait, fromage blanc et cacao.', 'Mélange bien, ferme et laisse au frigo toute la nuit.', 'Le matin, ajoute la banane en rondelles.'],
    swaps: ['Lait végétal possible', 'Cacao → cannelle'],
    tip: 'Se garde 2 jours au frigo : un petit-déj déjà prêt pour demain aussi.',
  },
  {
    id: 'pancakes-banane', name: 'Pancakes banane (3 ingrédients)', emoji: '🥞', color: 'sun',
    kind: ['breakfast', 'dessert'], time: 12, level: 'facile', servings: 1, tags: ['plaisir'],
    balance: ['proteines', 'feculents', 'fruits'],
    ingredients: [[1, '', 'banane (bien mûre)', 'legumes'], [2, '', 'œufs', 'proteines'], [30, 'g', 'flocons d’avoine', 'epicerie'], [1, 'filet', 'huile', 'placard']],
    steps: ['Écrase la banane à la fourchette.', 'Ajoute les œufs et l’avoine, mélange.', 'Dans une poêle huilée à feu moyen, verse de petites louches.', 'Retourne quand des bulles apparaissent (1-2 min par face).'],
    swaps: ['Ajoute quelques pépites de chocolat si tu veux', 'Avoine → farine'],
  },
  {
    id: 'tartines-oeufs', name: 'Tartines œufs brouillés & tomate', emoji: '🍳', color: 'coral',
    kind: ['breakfast', 'dinner'], time: 8, level: 'rapide', servings: 1, tags: ['plan B'],
    balance: ['proteines', 'feculents', 'legumes'],
    ingredients: [[2, '', 'œufs', 'proteines'], [2, 'tranches', 'pain complet', 'pain'], [1, '', 'tomate', 'legumes'], [1, 'noisette', 'beurre', 'frais']],
    steps: ['Fais griller le pain.', 'Bats les œufs, cuis-les doucement dans une poêle beurrée en remuant.', 'Dépose sur les tartines avec la tomate en tranches, sel, poivre.'],
    swaps: ['Tomate → avocat ou épinards', 'Pain → wrap'],
  },

  // ===================== REPAS — RAPIDES =====================
  {
    id: 'pates-dinde-courgette', name: 'Pâtes dinde, courgette & tomate', emoji: '🍝', color: 'coral',
    kind: ['meal'], time: 20, level: 'rapide', servings: 1, tags: [],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[80, 'g', 'pâtes complètes', 'epicerie'], [120, 'g', 'escalope de dinde', 'proteines'], [1, '', 'courgette', 'legumes'], [150, 'g', 'coulis de tomate', 'epicerie'], [1, 'c. à soupe', 'parmesan râpé', 'frais'], [1, 'filet', 'huile d’olive', 'placard']],
    steps: ['Fais cuire les pâtes selon le paquet.', 'Pendant ce temps, coupe la dinde en dés et la courgette en demi-rondelles.', 'Fais dorer la dinde dans l’huile 5 min, ajoute la courgette 5 min.', 'Verse le coulis, laisse mijoter 3 min, mélange aux pâtes et parsème de parmesan.'],
    swaps: ['Dinde → poulet, thon ou pois chiches', 'Courgette → poivron, champignons ou épinards surgelés'],
  },
  {
    id: 'gnocchis-poeles', name: 'Gnocchis poêlés, épinards & mozzarella', emoji: '🥟', color: 'sage',
    kind: ['meal'], time: 15, level: 'rapide', servings: 1, tags: ['plaisir'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[200, 'g', 'gnocchis', 'frais'], [150, 'g', 'épinards (frais ou surgelés)', 'surgeles'], [8, '', 'tomates cerises', 'legumes'], [70, 'g', 'mozzarella', 'frais'], [1, 'filet', 'huile d’olive', 'placard']],
    steps: ['Fais dorer les gnocchis dans l’huile, sans les cuire à l’eau, 6-7 min.', 'Ajoute les épinards et les tomates coupées en deux, 3 min.', 'Hors du feu, ajoute la mozzarella en morceaux qui va fondre doucement.'],
    swaps: ['Mozzarella → feta ou parmesan', 'Ajoute un œuf au plat pour plus de protéines'],
  },
  {
    id: 'riz-saute-oeufs', name: 'Riz sauté aux œufs & légumes', emoji: '🍚', color: 'sun',
    kind: ['meal'], time: 12, level: 'rapide', servings: 1, tags: ['anti-gaspi', 'plan B'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[220, 'g', 'riz cuit (ou sachet micro-ondes)', 'epicerie'], [3, '', 'œufs', 'proteines'], [250, 'g', 'mélange de légumes surgelés', 'surgeles'], [1, 'c. à soupe', 'sauce soja', 'placard'], [1, 'filet', 'huile', 'placard']],
    steps: ['Fais revenir les légumes surgelés dans l’huile 7 min.', 'Pousse-les sur le côté, casse les œufs et brouille-les.', 'Ajoute le riz, la sauce soja, et fais sauter 3 min à feu vif.'],
    swaps: ['Ajoute des restes de dinde ou de poulet', 'Riz de la veille = encore meilleur'],
  },
  {
    id: 'pizza-tortilla', name: 'Pizza tortilla express', emoji: '🍕', color: 'coral',
    kind: ['meal'], time: 12, level: 'rapide', servings: 1, tags: ['plaisir'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[2, '', 'grandes tortillas (wraps)', 'pain'], [6, 'c. à soupe', 'coulis de tomate', 'epicerie'], [2, 'tranches', 'jambon ou blanc de dinde', 'proteines'], [8, '', 'champignons', 'legumes'], [80, 'g', 'mozzarella', 'frais'], [1, 'pincée', 'origan', 'placard'], [2, 'poignées', 'salade', 'legumes'], [2, 'c. à café', 'vinaigrette', 'placard']],
    steps: ['Étale le coulis sur les deux tortillas.', 'Ajoute jambon, champignons émincés et mozzarella.', 'Cuis à la poêle couverte 6-8 min à feu moyen (ou 8 min au mini-four).', 'Termine par l’origan et sers avec la salade.'],
    swaps: ['Ajoute ce qui reste dans le frigo : poivron, olives, œuf, champignons…', 'Salade → tomates, carottes râpées ou concombre'],
  },
  {
    id: 'wrap-dinde', name: 'Wrap dinde, crudités & sauce fromage blanc', emoji: '🌯', color: 'sage',
    kind: ['meal'], time: 8, level: 'rapide', servings: 1, tags: ['sans cuisson', 'plan B', 'à emporter'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[2, '', 'grandes tortillas (wraps)', 'pain'], [4, 'tranches', 'blanc de dinde', 'proteines'], [4, 'c. à soupe', 'fromage blanc', 'frais'], [1, 'poignée', 'salade', 'legumes'], [1, '', 'carotte râpée', 'legumes'], [0.25, '', 'concombre', 'legumes'], [30, 'g', 'emmental râpé', 'frais']],
    steps: ['Mélange le fromage blanc avec sel, poivre et herbes.', 'Tartine les deux tortillas, ajoute dinde, emmental, salade, carotte et concombre.', 'Roule bien serré et coupe chaque wrap en deux.'],
    swaps: ['Dinde → thon, œuf dur ou houmous', 'Fromage blanc → houmous'],
  },
  {
    id: 'pates-thon-tomate', name: 'One-pot pâtes tomate, thon & olives', emoji: '🥘', color: 'coral',
    kind: ['meal'], time: 15, level: 'rapide', servings: 1, tags: ['une casserole'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[90, 'g', 'pâtes', 'epicerie'], [1, 'petite boîte', 'thon au naturel', 'epicerie'], [200, 'g', 'tomates concassées', 'epicerie'], [6, '', 'olives', 'epicerie'], [100, 'g', 'épinards ou petits pois surgelés', 'surgeles'], [2, 'c. à café', 'huile d’olive', 'placard']],
    steps: ['Dans une casserole, mets pâtes, tomates concassées et 250 ml d’eau.', 'Porte à ébullition et cuis 10-12 min en remuant, jusqu’à absorption.', 'Ajoute les légumes surgelés les 4 dernières minutes, puis le thon, les olives et l’huile.'],
    swaps: ['Thon → dinde, poulet ou haricots blancs', 'Ajoute du parmesan'],
  },
  {
    id: 'shakshuka', name: 'Œufs pochés à la tomate (shakshuka)', emoji: '🍅', color: 'coral',
    kind: ['meal'], time: 18, level: 'facile', servings: 1, tags: ['une poêle'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[3, '', 'œufs', 'proteines'], [400, 'g', 'tomates concassées', 'epicerie'], [1, '', 'poivron', 'legumes'], [0.5, '', 'oignon', 'legumes'], [1, 'c. à café', 'paprika', 'placard'], [3, 'tranches', 'pain', 'pain'], [2, 'c. à café', 'huile d’olive', 'placard']],
    steps: ['Fais revenir oignon et poivron émincés 5 min dans l’huile.', 'Ajoute tomates et paprika, laisse mijoter 7 min.', 'Creuse trois puits, casse les œufs, couvre et cuis 5-6 min.', 'Sers avec le pain pour saucer.'],
    swaps: ['Pain → riz ou semoule', 'Ajoute de la feta à la fin'],
  },
  {
    id: 'tortilla-espagnole', name: 'Omelette pommes de terre & poivrons', emoji: '🥔', color: 'sun',
    kind: ['meal'], time: 25, level: 'facile', servings: 2, tags: ['se mange froid'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[6, '', 'œufs', 'proteines'], [500, 'g', 'pommes de terre', 'legumes'], [1, '', 'poivron', 'legumes'], [1, '', 'oignon', 'legumes'], [1, 'c. à soupe', 'huile d’olive', 'placard'], [2, '', 'tomates', 'legumes'], [2, 'tranches', 'pain', 'pain']],
    steps: ['Coupe les pommes de terre en fines rondelles, cuis-les 5 min au micro-ondes (couvertes, avec un fond d’eau).', 'Fais-les dorer à la poêle avec oignon et poivron 8 min.', 'Verse les œufs battus salés, couvre et cuis 8 min à feu doux.', 'Retourne avec une assiette et cuis 2 min de l’autre côté. Sers avec les tomates en quartiers et le pain.'],
    swaps: ['Ajoute des dés de dinde ou de jambon', 'Une salade verte à côté'],
    tip: 'La 2e part se mange froide le lendemain midi.',
  },

  // ===================== REPAS — BATCH COOKING =====================
  {
    id: 'curry-pois-chiches', name: 'Curry doux pois chiches & riz', emoji: '🍛', color: 'sun',
    kind: ['meal'], time: 30, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[1, 'boîte (400 g)', 'pois chiches', 'epicerie'], [120, 'ml', 'lait de coco', 'epicerie'], [400, 'g', 'tomates concassées', 'epicerie'], [200, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'oignon', 'legumes'], [2, 'c. à café', 'curry en poudre', 'placard'], [150, 'g', 'riz', 'epicerie'], [2, 'pots', 'yaourt nature', 'frais']],
    steps: ['Lance la cuisson du riz.', 'Fais revenir l’oignon émincé avec le curry 3 min.', 'Ajoute tomates, lait de coco, pois chiches égouttés et épinards.', 'Laisse mijoter 15 min à couvert. Sers avec le riz et une cuillerée de yaourt froid, ajoutée dans l’assiette.'],
    swaps: ['Ajoute de la dinde en dés pour plus de protéines', 'Riz → pain naan ou semoule'],
    tip: 'La seconde part se garde 3 jours au frigo. Le reste de lait de coco se congèle en glaçons.',
  },
  {
    off: true, id: 'chili-dinde', name: 'Chili de dinde & haricots rouges', emoji: '🌶️', color: 'coral',
    kind: ['meal'], time: 35, level: 'facile', servings: 3, batch: true, tags: ['batch'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[350, 'g', 'dinde hachée (ou bœuf 5 %)', 'proteines'], [1, 'boîte (400 g)', 'haricots rouges', 'epicerie'], [400, 'g', 'tomates concassées', 'epicerie'], [1, '', 'poivron', 'legumes'], [1, '', 'oignon', 'legumes'], [150, 'g', 'maïs', 'epicerie'], [2, 'c. à café', 'cumin & paprika', 'placard'], [210, 'g', 'riz', 'epicerie']],
    steps: ['Fais revenir oignon et poivron 5 min, ajoute la viande et les épices.', 'Quand la viande est dorée, ajoute tomates, haricots égouttés et maïs.', 'Laisse mijoter 20 min. Sers avec le riz.', 'Répartis en boîtes pour les jours suivants.'],
    swaps: ['Version végé : double haricots + lentilles', 'Riz → tortillas ou pommes de terre'],
    tip: 'Encore meilleur le lendemain. Se congèle très bien.',
  },
  {
    id: 'minestrone', name: 'Minestrone gourmand aux petites pâtes', emoji: '🥣', color: 'sage',
    kind: ['meal'], time: 30, level: 'facile', servings: 2, batch: true, tags: ['batch', 'réconfort'],
    balance: ['legumes', 'feculents', 'proteines'],
    ingredients: [[1, '', 'courgette', 'legumes'], [2, '', 'carottes', 'legumes'], [1, '', 'oignon', 'legumes'], [400, 'g', 'tomates concassées', 'epicerie'], [1, 'boîte (400 g)', 'haricots blancs', 'epicerie'], [140, 'g', 'petites pâtes', 'epicerie'], [1, '', 'cube de bouillon', 'placard'], [4, 'c. à soupe', 'parmesan râpé', 'frais'], [2, '', 'œufs', 'proteines'], [1, 'c. à soupe', 'huile d’olive', 'placard']],
    steps: ['Coupe tous les légumes en petits dés et fais-les revenir 5 min dans l’huile.', 'Ajoute tomates, 700 ml d’eau et le bouillon. Laisse cuire 15 min.', 'Ajoute pâtes et haricots, 8 min de plus.', 'Pendant ce temps, cuis les œufs 6 min 30 dans l’eau bouillante, puis écale-les. Sers avec l’œuf et le parmesan.'],
    swaps: ['Tous les légumes du frigo fonctionnent', 'Œuf → un reste de poulet ou de jambon'],
  },
  {
    id: 'bowl-dinde-paprika', name: 'Bowl dinde paprika, riz & haricots verts', emoji: '🥙', color: 'coral',
    kind: ['meal'], time: 25, level: 'facile', servings: 2, batch: true, tags: ['batch', 'à emporter'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[250, 'g', 'escalopes de dinde', 'proteines'], [170, 'g', 'riz', 'epicerie'], [400, 'g', 'haricots verts surgelés', 'surgeles'], [2, 'c. à café', 'paprika', 'placard'], [4, 'c. à soupe', 'fromage blanc', 'frais'], [1, '', 'citron', 'legumes'], [1, 'c. à soupe', 'huile d’olive', 'placard']],
    steps: ['Cuis le riz et les haricots verts (à la vapeur ou au micro-ondes).', 'Coupe la dinde en lanières, roule-la dans paprika, sel, poivre.', 'Saisis-la 6-7 min à la poêle dans l’huile.', 'Sauce : fromage blanc + citron + herbes. Monte 2 bowls.'],
    swaps: ['Dinde → poulet ou tofu', 'Haricots verts → brocoli'],
  },
  {
    id: 'salade-pates', name: 'Salade de pâtes poulet, tomates & concombre', emoji: '🥗', color: 'sage',
    kind: ['meal'], time: 20, level: 'facile', servings: 2, batch: true, tags: ['batch', 'à emporter', 'se mange froid'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[180, 'g', 'pâtes complètes', 'epicerie'], [200, 'g', 'blanc de poulet cuit', 'proteines'], [250, 'g', 'tomates cerises', 'legumes'], [1, '', 'concombre', 'legumes'], [3, 'c. à soupe', 'vinaigrette', 'placard'], [1, '', 'poivron', 'legumes']],
    steps: ['Cuis les pâtes, rince-les à l’eau froide.', 'Coupe poulet, tomates, concombre et poivron.', 'Mélange tout avec la vinaigrette.', 'Répartis en deux boîtes.'],
    swaps: ['Poulet → thon, œufs durs ou dinde', 'Ajoute de la mozzarella'],
  },
  {
    id: 'dhal-lentilles', name: 'Dhal de lentilles corail', emoji: '🧡', color: 'sun',
    kind: ['meal'], time: 25, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[150, 'g', 'lentilles corail', 'epicerie'], [120, 'ml', 'lait de coco', 'epicerie'], [400, 'g', 'tomates concassées', 'epicerie'], [1, '', 'oignon', 'legumes'], [2, 'c. à café', 'curry ou garam masala', 'placard'], [150, 'g', 'riz', 'epicerie'], [200, 'g', 'épinards surgelés', 'surgeles']],
    steps: ['Fais revenir l’oignon avec les épices 3 min.', 'Ajoute lentilles rincées, tomates, lait de coco et 350 ml d’eau.', 'Cuis 15-18 min en remuant, jusqu’à texture fondante. Ajoute les épinards les 5 dernières minutes.', 'Sers avec le riz.'],
    swaps: ['Épinards → courgette ou carottes râpées', 'Riz → pain'],
  },

  // ===================== REPAS — PLUS ÉLABORÉS =====================
  {
    id: 'pizza-maison', name: 'Pizza maison, pâte au fromage blanc', emoji: '🍕', color: 'coral',
    kind: ['meal'], time: 35, level: 'élaboré', servings: 2, tags: ['plaisir', 'week-end', 'four'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[200, 'g', 'farine', 'epicerie'], [150, 'g', 'fromage blanc', 'frais'], [1, 'sachet', 'levure chimique', 'placard'], [150, 'g', 'coulis de tomate', 'epicerie'], [125, 'g', 'mozzarella', 'frais'], [3, 'tranches', 'jambon', 'proteines'], [1, '', 'poivron', 'legumes']],
    steps: ['Mélange farine, fromage blanc, levure et une pincée de sel jusqu’à obtenir une boule.', 'Étale finement sur papier cuisson.', 'Garnis : coulis, jambon, poivron en lamelles, mozzarella.', 'Four (ou mini-four) 15-18 min à 220 °C.'],
    swaps: ['Sans four : 2 petites pizzas à la poêle couverte, 10 min', 'Toutes les garnitures sont permises'],
  },
  {
    id: 'gratin-pates', name: 'Gratin de pâtes dinde & brocoli', emoji: '🧀', color: 'sun',
    kind: ['meal'], time: 35, level: 'élaboré', servings: 2, batch: true, tags: ['réconfort', 'four', 'batch'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[160, 'g', 'pâtes', 'epicerie'], [200, 'g', 'dinde en dés', 'proteines'], [400, 'g', 'brocoli surgelé', 'surgeles'], [10, 'cl', 'crème légère', 'frais'], [50, 'g', 'emmental râpé', 'frais']],
    steps: ['Cuis les pâtes 2 min de moins que le paquet, ajoute le brocoli les 4 dernières minutes.', 'Fais dorer la dinde.', 'Mélange tout avec la crème, sel, poivre, muscade.', 'Parsème d’emmental et passe 15 min au four à 200 °C.'],
    swaps: ['Sans four : mélange tout à la poêle et couvre pour faire fondre le fromage'],
  },
  {
    id: 'risotto-champignons', name: 'Risotto crémeux champignons & poulet', emoji: '🍄', color: 'plum',
    kind: ['meal'], time: 35, level: 'élaboré', servings: 2, tags: ['week-end'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[170, 'g', 'riz arborio (ou riz rond)', 'epicerie'], [300, 'g', 'champignons', 'legumes'], [200, 'g', 'blanc de poulet', 'proteines'], [1, '', 'oignon', 'legumes'], [1, '', 'cube de bouillon', 'placard'], [4, 'c. à soupe', 'parmesan râpé', 'frais'], [200, 'g', 'épinards surgelés', 'surgeles'], [15, 'g', 'beurre', 'frais']],
    steps: ['Prépare 800 ml de bouillon chaud.', 'Fais revenir oignon et poulet en dés dans le beurre, puis les champignons et les épinards.', 'Ajoute le riz, nacre-le 1 min, puis verse le bouillon louche par louche en remuant (18 min).', 'Hors du feu, ajoute le parmesan.'],
    swaps: ['Poulet → dinde ou sans viande', 'Champignons → courgette ou épinards'],
  },

  // ===================== REPAS — PETIT BUDGET =====================
  {
    id: 'lentilles-carottes', name: 'Lentilles mijotées, carottes & œuf mollet', emoji: '🥕', color: 'sage',
    kind: ['meal'], time: 35, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique', 'réconfort'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[200, 'g', 'lentilles vertes', 'epicerie'], [3, '', 'carottes', 'legumes'], [1, '', 'oignon', 'legumes'], [1, '', 'cube de bouillon', 'placard'], [4, '', 'œufs', 'proteines'], [1, 'c. à soupe', 'huile d’olive', 'placard'], [4, 'tranches', 'pain', 'pain']],
    steps: ['Fais revenir l’oignon et les carottes en dés 5 min dans l’huile.', 'Ajoute les lentilles rincées, le bouillon et 700 ml d’eau. Couvre et laisse mijoter 25 min.', 'Cuis les œufs 6 min 30 dans l’eau bouillante, puis écale-les.', 'Sers chaque assiette avec deux œufs ouverts dessus et le pain.'],
    swaps: ['Œuf → jambon en dés ou feta', 'Carottes → poireau ou courgette'],
    tip: 'Se garde 3 jours au frigo. Cuis l’œuf du jour au dernier moment.',
  },
  {
    off: true, id: 'riz-haricots-rouges', name: 'Riz aux haricots rouges, tomate & maïs', emoji: '🫘', color: 'coral',
    kind: ['meal'], time: 25, level: 'facile', servings: 3, batch: true, tags: ['batch', 'économique', 'à emporter'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[210, 'g', 'riz', 'epicerie'], [1, 'boîte (400 g)', 'haricots rouges', 'epicerie'], [400, 'g', 'tomates concassées', 'epicerie'], [150, 'g', 'maïs', 'epicerie'], [1, '', 'oignon', 'legumes'], [2, 'c. à café', 'cumin & paprika', 'placard']],
    steps: ['Lance la cuisson du riz.', 'Fais revenir l’oignon avec les épices 3 min.', 'Ajoute tomates, haricots égouttés et maïs, laisse mijoter 12 min.', 'Mélange avec le riz et répartis en 3 boîtes.'],
    swaps: ['Maïs → poivron', 'Avec une cuillère de fromage blanc par-dessus, c’est encore meilleur'],
  },
  {
    id: 'pates-pois-chiches', name: 'Pâtes aux pois chiches & épinards', emoji: '🍝', color: 'sage',
    kind: ['meal'], time: 20, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique', 'une casserole'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[170, 'g', 'pâtes', 'epicerie'], [1, 'boîte (400 g)', 'pois chiches', 'epicerie'], [200, 'g', 'épinards surgelés', 'surgeles'], [400, 'g', 'tomates concassées', 'epicerie'], [1, 'c. à soupe', 'huile d’olive', 'placard'], [30, 'g', 'parmesan', 'frais']],
    steps: ['Cuis les pâtes et garde un verre d’eau de cuisson.', 'Pendant ce temps, fais dorer les pois chiches égouttés dans l’huile 5 min.', 'Ajoute épinards et tomates, 8 min à couvert.', 'Mélange avec les pâtes et un peu d’eau de cuisson et parsème de parmesan.'],
    swaps: ['Pois chiches → haricots blancs ou thon', 'Épinards → courgette'],
  },
  {
    id: 'patates-fromage-blanc', name: 'Pommes de terre, fromage blanc aux herbes & carottes', emoji: '🥔', color: 'sun',
    kind: ['meal'], time: 15, level: 'rapide', servings: 1, tags: ['économique', 'micro-ondes', 'plan B'],
    balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[400, 'g', 'pommes de terre', 'legumes'], [200, 'g', 'fromage blanc', 'frais'], [2, '', 'œufs', 'proteines'], [2, '', 'carotte râpée', 'legumes'], [1, 'c. à soupe', 'vinaigrette', 'placard']],
    steps: ['Pique les pommes de terre et cuis-les 10 min au micro-ondes, couvertes, avec un fond d’eau.', 'Cuis les œufs durs 9 min.', 'Mélange le fromage blanc avec sel, poivre et herbes.', 'Ouvre les pommes de terre, garnis, et sers avec les carottes et les œufs.'],
    swaps: ['Œuf → jambon ou thon', 'Pommes de terre → patate douce'],
  },

  // ===================== COLLATIONS & DESSERTS =====================
  {
    id: 'fb-fruits-rouges', name: 'Fromage blanc & fruits rouges', emoji: '🍓', color: 'plum',
    kind: ['snack', 'dessert'], time: 2, level: 'rapide', servings: 1, tags: ['sans cuisson'],
    balance: ['proteines', 'fruits'],
    ingredients: [[150, 'g', 'fromage blanc', 'frais'], [80, 'g', 'fruits rouges surgelés', 'surgeles'], [1, 'c. à café', 'miel', 'placard']],
    steps: ['Décongèle les fruits 1 min au micro-ondes (ou la veille au frigo).', 'Verse-les sur le fromage blanc avec le miel.'],
    swaps: ['Fruits rouges → banane, compote, pomme'],
  },
  {
    id: 'banane-choco', name: 'Banane, carré de chocolat & amandes', emoji: '🍫', color: 'sun',
    kind: ['snack'], time: 1, level: 'rapide', servings: 1, tags: ['à emporter'],
    balance: ['fruits'],
    ingredients: [[1, '', 'banane', 'legumes'], [2, 'carrés', 'chocolat noir', 'epicerie'], [10, '', 'amandes', 'epicerie']],
    steps: ['Rien à préparer : un en-cas simple qui tient bien.'],
    swaps: ['Amandes → noisettes ou noix de cajou'],
  },
  {
    id: 'energy-balls', name: 'Energy balls avoine-cacao', emoji: '🟤', color: 'plum',
    kind: ['snack'], time: 15, level: 'facile', servings: 6, batch: true, tags: ['batch', 'à emporter'],
    balance: ['feculents'],
    ingredients: [[100, 'g', 'flocons d’avoine', 'epicerie'], [3, 'c. à soupe', 'beurre de cacahuète', 'epicerie'], [2, 'c. à soupe', 'miel', 'placard'], [1, 'c. à soupe', 'cacao en poudre', 'placard'], [1, '', 'banane (bien mûre)', 'legumes']],
    steps: ['Écrase la banane, ajoute tous les ingrédients.', 'Forme une douzaine de boules avec les mains humides.', 'Frigo 30 min. Se gardent 4 jours dans une boîte.'],
    swaps: ['Beurre de cacahuète → purée d’amande'],
  },
  {
    id: 'mug-cake', name: 'Mug cake banane-chocolat', emoji: '☕', color: 'coral',
    kind: ['dessert', 'snack'], time: 4, level: 'rapide', servings: 1, tags: ['plaisir', 'micro-ondes'],
    balance: ['proteines', 'feculents', 'fruits'],
    ingredients: [[0.5, '', 'banane', 'legumes'], [1, '', 'œuf', 'proteines'], [2, 'c. à soupe', 'farine', 'epicerie'], [1, 'c. à soupe', 'cacao en poudre', 'placard'], [2, 'carrés', 'chocolat', 'epicerie']],
    steps: ['Écrase la banane dans un grand mug.', 'Ajoute l’œuf, la farine et le cacao, mélange.', 'Enfonce les carrés de chocolat au centre.', 'Micro-ondes 1 min 15 à 1 min 30.'],
    swaps: ['Farine → flocons d’avoine mixés'],
  },
  {
    id: 'crumble-poele', name: 'Crumble pomme-cannelle à la poêle', emoji: '🍎', color: 'sun',
    kind: ['dessert'], time: 12, level: 'facile', servings: 2, tags: ['plaisir', 'réconfort'],
    balance: ['fruits', 'feculents'],
    ingredients: [[2, '', 'pommes', 'legumes'], [40, 'g', 'flocons d’avoine', 'epicerie'], [15, 'g', 'beurre', 'frais'], [1, 'c. à soupe', 'sucre roux', 'placard'], [1, 'c. à café', 'cannelle', 'placard']],
    steps: ['Coupe les pommes en dés, fais-les compoter 6 min avec la cannelle.', 'Dans une autre poêle, fais dorer avoine + beurre + sucre 3 min.', 'Verse le croustillant sur les pommes. Avec une cuillère de fromage blanc, c’est parfait.'],
    swaps: ['Pommes → poires ou fruits rouges'],
  },
  {
    id: 'mousse-cacao', name: 'Mousse express fromage blanc-cacao', emoji: '🍮', color: 'plum',
    kind: ['dessert', 'snack'], time: 3, level: 'rapide', servings: 1, tags: ['sans cuisson'],
    balance: ['proteines'],
    ingredients: [[150, 'g', 'fromage blanc', 'frais'], [1, 'c. à soupe', 'cacao en poudre', 'placard'], [1, 'c. à café', 'miel', 'placard']],
    steps: ['Fouette tout ensemble 1 minute.', 'Ajoute quelques copeaux de chocolat si tu veux.'],
    swaps: ['Cacao → vanille + fruits'],
  },
];

// Minutes de préparation active des recettes de ce fichier et de treats.js ; le reste du temps est la cuisson ou le repos
const PREP = {
  'cafe-gaufre': 4,
  'bol-fb-banane': 5, 'overnight-oats': 5, 'pancakes-banane': 5, 'tartines-oeufs': 4, 'pates-dinde-courgette': 8, 'gnocchis-poeles': 4, 'riz-saute-oeufs': 4, 'pizza-tortilla': 5, 'wrap-dinde': 8, 'pates-thon-tomate': 5,
  shakshuka: 6, 'tortilla-espagnole': 10, 'curry-pois-chiches': 8, 'chili-dinde': 10, minestrone: 12, 'bowl-dinde-paprika': 8, 'salade-pates': 10, 'dhal-lentilles': 6, 'pizza-maison': 18, 'gratin-pates': 10, 'risotto-champignons': 12,
  'lentilles-carottes': 8, 'riz-haricots-rouges': 6, 'pates-pois-chiches': 5, 'patates-fromage-blanc': 8, 'fb-fruits-rouges': 3, 'banane-choco': 2, 'energy-balls': 15, 'mug-cake': 3, 'crumble-poele': 7, 'mousse-cacao': 5,
  'cookies-chocolat': 13, 'cookie-mug': 4, 'gateau-chocolat': 15, brownie: 12, 'fondants-coulants': 13, 'banana-bread': 12, crepes: 10, 'pain-perdu': 5, 'riz-au-lait': 5, 'pommes-four': 8, 'chocolat-chaud': 2,
  'burger-maison': 10, 'croque-monsieur': 4, 'mac-cheese': 6, 'pates-carbonara': 6, 'pates-bolognaise': 10, 'poulet-croustillant': 15, 'potatoes-lardons': 10, quesadillas: 7, 'veloute-carotte': 10,
};
for (const r of [...BASE, ...TREATS]) r.prep = Math.min(r.time, PREP[r.id] ?? r.time);

// `off` : plus jamais proposée ni listée, mais gardée pour les menus et le journal qui la citent déjà
const ALL = [...BASE, ...MEALS, ...ASIE, ...PATATE, ...SALADES, ...ASIE2, ...QUOTIDIEN, ...TREATS, ...MATIN, ...DESSERTS];
// Sauce maison d'une recette : ses ingrédients s'ajoutent à la fin de la liste (à partir de `sauceAt`), pour le même nombre de portions
const SAUCE = Object.fromEntries(SAUCES.map((s) => [s.id, s]));
export const sauceLines = (id, servings) => SAUCE[id].ingredients.map(([q, u, n]) => [(q * servings) / SAUCE[id].servings, u, n]);
for (const r of ALL) if (!r.desc && DESC[r.id]) r.desc = DESC[r.id];
for (const r of ALL) if (r.sauce) { r.sauceAt = r.ingredients.length; r.ingredients = [...r.ingredients, ...sauceLines(r.sauce, r.servings)]; }
export const RECIPES = ALL.filter((r) => !r.off);
export const R = Object.fromEntries([...ALL, ...SAUCES].map((r) => [r.id, r]));

// Fruit frais hors saison : pas proposé ce mois-ci (`date` au format AAAA-MM-JJ)
export const inSeason = (r, date) => !r.months || !date || r.months.includes(Number(String(date).slice(5, 7)));

// Petit-déjeuner habituel : une recette ou un de ses plats. `null` = pas d'habitude déclarée
export const usual = (profile) => R[profile.usualBreakfast] || null;
// Ce que l'app peut mettre d'elle-même au petit-déjeuner : l'habitude si elle existe, jamais un plat personnel
export const autoBreakfasts = (profile, list) => { const u = usual(profile); return u ? (u.dish ? [] : [u]) : list; };

// Exclut les recettes contenant un aliment non apprécié
export function isAllowed(recipe, dislikes = []) {
  const words = dislikes.map((d) => d.toLowerCase().trim()).filter(Boolean);
  if (!words.length) return true;
  const text = (recipe.name + ' ' + recipe.ingredients.map((i) => i[2]).join(' ')).toLowerCase();
  const plain = ` ${norm(recipe.name)} ${recipe.ingredients.map((i) => norm(i[2])).join(' ')} `; // « courgettes » écarte aussi « courgette »
  return !words.some((w) => text.includes(w) || (norm(w) && plain.includes(` ${norm(w)} `)));
}

// Convient à ses goûts, à son alimentation et à ses allergies déclarées (js/data/diets.js)
export const agrees = (recipe, profile) => isAllowed(recipe, profile.dislikes) && suits(parts(recipe).map((p) => p.id), profile);
// Proposable à cette personne : ni aliment écarté, ni appareil qu'elle n'a pas
export const isFor = (recipe, profile) => !recipe.off && agrees(recipe, profile) && canCook(recipe, profile.kitchen);

export function fmtQty(q, unit) {
  if (!q) return unit || '';
  const n = q === 0.5 ? '½' : q === 0.25 ? '¼' : q === 0.75 ? '¾' : Number.isInteger(q) ? String(q) : q.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  return unit ? `${n} ${q < 2 ? unit.replace(/^(gousse|spray|tranche|feuille|pincée|tige|carré|pot|boîte)s$/, '$1') : unit.replace(/^(filet|poignée|pot)$/, '$1s')}` : n;
}
