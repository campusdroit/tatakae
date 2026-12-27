// Catégories de la bibliothèque (27/12/2026). Une façon de manger ou un moment, jamais un ingrédient ni une protéine.
// Elles se calculent à partir de la fiche (js/core/library.js, inCat) et ne s'excluent pas : un bowl coréen est asiatique ET un bowl.
// [id, nom, une phrase, recette dont l'image illustre la catégorie]
export const CATEGORIES = [
  ['quotidien', 'Plats du quotidien', 'Simples, rapides, avec des produits courants', 'poulet-curry-coco'],
  ['salades', 'Salades composées', 'De vrais repas, avec leur sauce maison', 'salade-cesar'],
  ['asie', 'Cuisine asiatique', 'Japon, Corée, Chine, Thaïlande, Vietnam', 'bo-bun'],
  ['mediterranee', 'Cuisine méditerranéenne', 'Italie, Grèce, Espagne et alentours', 'salade-mediterraneenne'],
  ['reconfort', 'Plats réconfortants', 'Gratins, plats mijotés et en sauce', 'lasagnes-maison'],
  ['bowls', 'Bowls et assiettes complètes', 'Tout dans un bol ou une assiette', 'poke-saumon'],
  ['pates-riz', 'Pâtes, riz et nouilles', 'Crémeuses, sautées ou en bouillon', 'pates-poulet-parmesan'],
  ['wraps', 'Sandwichs, wraps et burgers', 'À manger avec les mains', 'burger-bigmac'],
  ['matin', 'Petit-déjeuner et brunch', 'Sucré ou salé, si tu en prends un', 'pancakes-proteines'],
  ['snacks', 'Snacks et petites faims', 'Entre deux repas', 'skyr-granola'],
  ['desserts', 'Desserts et gourmandises', 'Les vraies recettes, sans version allégée d’office', 'mousse-chocolat'],
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c[0], c]));
