// Desserts à ajouter à un déjeuner ou un dîner, ajoutés le 26/12/2026. Mêmes champs que js/data/meals.js, plus :
//   months  mois de saison du fruit frais (1 à 12) : hors saison, le dessert n'est pas proposé, mais reste lisible
// Surtout des choses très simples, en une portion, avec des produits de supermarché. `snack` en plus de `dessert`
// quand cela convient aussi comme collation : c'est l'endroit où la personne le range qui décide, pas la recette.
const s = (id, name, color, o) => ({ id, name, color, kind: ['dessert', 'snack'], level: 'rapide', servings: 1, tags: ['sans cuisson'], prep: o.time, ...o });
const F = ['fruits']; const L = ['proteines']; const FL = ['fruits', 'proteines'];

export const DESSERTS = [
  // ===================== TRÈS SIMPLES =====================
  s('skyr-miel', 'Skyr au miel & aux amandes', 'sun', { time: 2, balance: L,
    ingredients: [[150, 'g', 'skyr', 'frais'], [1, 'c. à café', 'miel', 'placard'], [8, '', 'amandes', 'epicerie']],
    steps: ['Verse le skyr dans un bol.', 'Ajoute le miel et les amandes grossièrement coupées.'], swaps: ['Skyr → fromage blanc ou yaourt nature', 'Miel → une cuillère de compote'] }),
  s('yaourt-compote', 'Yaourt & compote de pomme', 'coral', { time: 1, balance: FL,
    ingredients: [[1, 'pot', 'yaourt nature', 'frais'], [1, 'pot', 'compote sans sucres ajoutés', 'epicerie']],
    steps: ['Verse la compote dans un verre, puis le yaourt par-dessus. C’est prêt.'], swaps: ['Compote → fruit frais en morceaux', 'Yaourt → fromage blanc'] }),
  s('yaourt-aux-fruits', 'Yaourt aux fruits', 'plum', { time: 1, balance: L,
    ingredients: [[1, 'pot', 'yaourt aux fruits', 'frais']], steps: ['Rien à préparer : sors-le du frigo.'], swaps: ['Yaourt aux fruits → yaourt nature et une cuillère de compote'] }),
  s('compote-simple', 'Compote de pomme à la cannelle', 'sun', { time: 1, balance: F,
    ingredients: [[150, 'g', 'compote sans sucres ajoutés', 'epicerie'], [1, 'pincée', 'cannelle', 'placard']], steps: ['Verse la compote dans un bol et saupoudre d’un peu de cannelle.'], swaps: ['Cannelle → rien du tout'] }),
  s('carres-chocolat', 'Quelques carrés de chocolat noir', 'plum', { time: 1, balance: [], tags: ['sans cuisson', 'plaisir'],
    ingredients: [[3, 'carrés', 'chocolat noir', 'epicerie']], steps: ['Prends le temps de les savourer, avec une boisson chaude si tu en as envie.'], swaps: ['Chocolat noir → au lait'] }),
  s('pomme-chocolat', 'Pomme & carrés de chocolat', 'coral', { time: 2, balance: F, tags: ['sans cuisson', 'plaisir'], months: [8, 9, 10, 11, 12, 1, 2, 3, 4],
    ingredients: [[1, '', 'pomme', 'legumes'], [2, 'carrés', 'chocolat noir', 'epicerie']], steps: ['Coupe la pomme en quartiers et croque-la avec le chocolat.'], swaps: ['Pomme → poire ou banane'] }),
  s('poire-yaourt', 'Poire & yaourt au miel', 'sage', { time: 3, balance: FL, months: [8, 9, 10, 11, 12, 1, 2, 3],
    ingredients: [[1, '', 'poire', 'legumes'], [1, 'pot', 'yaourt nature', 'frais'], [1, 'c. à café', 'miel', 'placard']], steps: ['Coupe la poire en dés dans un bol.', 'Couvre de yaourt et de miel.'], swaps: ['Poire → pomme', 'Yaourt → fromage blanc'] }),
  s('banane-yaourt-choco', 'Banane, yaourt & copeaux de chocolat', 'sun', { time: 3, balance: FL, tags: ['sans cuisson', 'plaisir'],
    ingredients: [[0.5, '', 'banane', 'legumes'], [1, 'pot', 'yaourt nature', 'frais'], [1, 'carré', 'chocolat noir', 'epicerie']], steps: ['Coupe la demi-banane en rondelles dans un bol et ajoute le yaourt.', 'Râpe le chocolat au couteau par-dessus.'], swaps: ['Yaourt → fromage blanc ou skyr', 'Banane → poire'],
    tip: 'L’autre moitié de la banane se garde au frigo jusqu’au lendemain, côté coupé contre une assiette.' }),
  s('clementines', 'Deux clémentines', 'coral', { time: 1, balance: F, months: [11, 12, 1, 2],
    ingredients: [[2, '', 'clémentines', 'legumes']], steps: ['Rien à préparer : épluche-les au moment de les manger.'], swaps: ['Clémentines → une orange'] }),
  s('orange-cannelle', 'Orange à la cannelle', 'coral', { time: 5, balance: F, months: [12, 1, 2, 3, 4],
    ingredients: [[1, '', 'orange', 'legumes'], [1, 'c. à café', 'miel', 'placard'], [1, 'pincée', 'cannelle', 'placard']], steps: ['Pèle l’orange et coupe-la en rondelles.', 'Ajoute le miel et la cannelle, et laisse reposer le temps du repas si tu peux.'], swaps: ['Miel → rien, si l’orange est bien sucrée'] }),
  s('fb-peche', 'Fromage blanc & pêche', 'coral', { time: 3, balance: FL, months: [6, 7, 8, 9],
    ingredients: [[100, 'g', 'fromage blanc', 'frais'], [1, '', 'pêche', 'legumes'], [1, 'c. à café', 'miel', 'placard']], steps: ['Coupe la pêche en morceaux dans un bol.', 'Ajoute le fromage blanc et le miel.'], swaps: ['Pêche → nectarine ou abricots'] }),
  s('fb-fraises', 'Fromage blanc aux fraises', 'coral', { time: 4, balance: FL, months: [4, 5, 6, 7],
    ingredients: [[100, 'g', 'fromage blanc', 'frais'], [125, 'g', 'fraises', 'legumes'], [1, 'c. à café', 'sucre roux', 'placard']], steps: ['Rince les fraises avant de les équeuter, puis coupe-les.', 'Mélange avec le sucre et ajoute le fromage blanc.'], swaps: ['Fraises → fruits rouges surgelés, moins chers hors saison'] }),

  // ===================== MAISON =====================
  s('pomme-poelee', 'Pomme poêlée au miel & yaourt froid', 'sun', { time: 12, prep: 4, level: 'facile', balance: FL, kind: ['dessert'], tags: ['réconfort'],
    ingredients: [[1, '', 'pomme', 'legumes'], [5, 'g', 'beurre', 'frais'], [1, 'c. à café', 'miel', 'placard'], [1, 'pincée', 'cannelle', 'placard'], [1, 'pot', 'yaourt nature', 'frais']],
    steps: ['Coupe la pomme en dés.', 'Fais-la dorer 7 min dans le beurre à feu moyen, avec la cannelle.', 'Ajoute le miel, remue 1 min, et verse les pommes chaudes sur le yaourt froid.'], swaps: ['Pomme → poire ou banane', 'Yaourt → fromage blanc'] }),
  s('banane-poelee', 'Banane poêlée au chocolat', 'plum', { time: 8, prep: 3, level: 'facile', balance: F, kind: ['dessert'], tags: ['plaisir', 'réconfort'],
    ingredients: [[1, '', 'banane', 'legumes'], [5, 'g', 'beurre', 'frais'], [1, 'carré', 'chocolat noir', 'epicerie']],
    steps: ['Fends la banane en deux dans la longueur.', 'Fais-la dorer 2 min par face dans le beurre, à feu moyen.', 'Râpe le chocolat dessus pendant qu’elle est chaude.'], swaps: ['Chocolat → cannelle'] }),
  s('compote-maison', 'Compote maison pomme-poire', 'sage', { time: 25, prep: 8, level: 'facile', servings: 2, balance: F, tags: ['économique', 'anti-gaspi'], months: [8, 9, 10, 11, 12, 1, 2, 3],
    ingredients: [[2, '', 'pommes', 'legumes'], [1, '', 'poire', 'legumes'], [1, 'pincée', 'cannelle', 'placard']],
    steps: ['Épluche les fruits et coupe-les en dés.', 'Mets-les dans une casserole avec 60 ml d’eau et la cannelle. Couvre et cuis 15 min à feu doux.', 'Écrase à la fourchette. Tiède ou froide, au choix.'], swaps: ['Une poire → une troisième pomme'], tip: 'La seconde part se garde 3 jours au frigo. Parfait pour des fruits un peu fatigués.' }),
  s('semoule-lait', 'Semoule au lait à la cannelle', 'sun', { time: 12, prep: 3, level: 'facile', servings: 2, balance: ['feculents'], tags: ['réconfort', 'économique'],
    ingredients: [[350, 'ml', 'lait', 'frais'], [45, 'g', 'semoule', 'epicerie'], [1.5, 'c. à soupe', 'sucre roux', 'placard'], [1, 'pincée', 'cannelle', 'placard']],
    steps: ['Porte le lait à frémissement avec le sucre et la cannelle.', 'Verse la semoule en pluie en fouettant, et cuis 4 à 5 min à feu doux sans arrêter de remuer.', 'Verse dans deux bols : elle épaissit en refroidissant.'], swaps: ['Cannelle → un carré de chocolat fondu dedans'], tip: 'Mets la seconde part au frigo dès qu’elle est tiède, et mange-la dans les 2 jours.' }),
  s('mousse-yaourt-choco', 'Crème au chocolat & yaourt', 'plum', { time: 65, prep: 5, level: 'facile', servings: 2, balance: L, kind: ['dessert'], tags: ['plaisir'],
    ingredients: [[50, 'g', 'chocolat noir', 'epicerie'], [2, 'pots', 'yaourt nature', 'frais'], [2, 'c. à café', 'miel', 'placard']],
    steps: ['Sors les yaourts du frigo 10 min avant. Fais fondre le chocolat au micro-ondes, par tranches de 20 s, en remuant entre chaque.', 'Laisse tiédir 2 min, puis incorpore le miel et une cuillère de yaourt. Ajoute le reste en fouettant vite.', 'Répartis dans deux verres et laisse prendre 1 h au frigo.'], swaps: ['Miel → rien, avec un chocolat moins corsé'], tip: 'Un yaourt trop froid fige le chocolat en grains. La seconde part se garde 2 jours.' }),
  s('clafoutis-ramequin', 'Clafoutis aux pommes en ramequins', 'sun', { time: 35, prep: 8, level: 'facile', servings: 2, balance: ['fruits', 'feculents'], kind: ['dessert'], tags: ['plaisir', 'réconfort'],
    ingredients: [[1, '', 'pomme', 'legumes'], [1, '', 'œuf', 'proteines'], [120, 'ml', 'lait', 'frais'], [30, 'g', 'farine', 'epicerie'], [1.5, 'c. à soupe', 'sucre roux', 'placard'], [5, 'g', 'beurre', 'frais']],
    steps: ['Fouette l’œuf et le sucre, ajoute la farine, puis le lait petit à petit.', 'Beurre deux ramequins, répartis la pomme en petits dés et verse la pâte.', 'Cuis 22 à 25 min au four préchauffé à 180 °C : le centre doit être pris.'], swaps: ['Pomme → poire, ou fruits rouges surgelés'] }),
];
