// Sauces maison, pour 2 portions. Une recette en choisit une avec `sauce: 'id'` : ses ingrédients s'ajoutent alors
// à la liste (js/data/recipes.js), donc aux valeurs et aux courses. Sur la fiche, on peut en changer ou la doser.
// Elles vivent dans R, jamais dans RECIPES : une sauce n'est ni un repas, ni une proposition de menu.
// Skyr, yaourt et fromage blanc : toujours froids, ils tranchent en chauffant.
const s = (id, name, color, o) => ({ id, name, color, isSauce: true, kind: ['sauce'], tags: [], balance: [], level: 'rapide', time: 5, prep: 5, servings: 2, ...o });
const OLIVE = 'huile d’olive';
export const SAUCES = [
  s('sauce-skyr-ail', 'Sauce skyr, ail, citron & ciboulette', 'sage', { desc: 'Fraîche et acidulée, pour le poulet, le poisson et les crudités.',
    ingredients: [[120, 'g', 'skyr'], [0.5, 'gousse', 'ail'], [0.25, '', 'citron'], [1, 'c. à soupe', 'ciboulette'], [2, 'c. à café', OLIVE], [1, 'pincée', 'sel'], [1, 'pincée', 'poivre']],
    steps: ['Râpe l’ail très fin et laisse-le 2 min dans le jus de citron : il pique moins.', 'Ajoute le skyr, l’huile, la ciboulette ciselée, sel et poivre. Mélange, puis allonge d’un peu d’eau si tu la veux coulante.'], swaps: ['Skyr → fromage blanc ou yaourt grec', 'Ciboulette → persil ou aneth'], keep: '2 jours au frigo, dans un pot fermé. Remue avant de servir.' }),
  s('sauce-skyr-paprika', 'Sauce skyr & paprika', 'coral', { desc: 'Douce et parfumée, avec les pommes de terre et les patates douces.',
    ingredients: [[120, 'g', 'skyr'], [1, 'c. à café', 'paprika'], [0.5, 'c. à café', 'ail en poudre'], [0.5, 'c. à café', 'oignon en poudre'], [0.25, '', 'citron'], [2, 'c. à café', OLIVE], [1, 'pincée', 'sel']],
    steps: ['Mélange le skyr, les épices, le jus de citron et l’huile.', 'Attends 5 min avant de goûter : les poudres se réhydratent et le goût monte. Sale ensuite.'], swaps: ['Paprika → paprika fumé, en plus petite dose'], keep: '3 jours au frigo.' }),
  s('sauce-blanche', 'Sauce blanche à l’aneth, façon kebab', 'water', { desc: 'La sauce des kebabs : crémeuse, aillée, bien citronnée.',
    ingredients: [[100, 'g', 'yaourt grec'], [1, 'c. à soupe', 'mayonnaise'], [0.5, 'gousse', 'ail'], [0.25, '', 'citron'], [1, 'c. à soupe', 'aneth'], [1, 'pincée', 'sel'], [1, 'pincée', 'poivre']],
    steps: ['Mélange le yaourt grec, la mayonnaise, l’ail râpé et le jus de citron.', 'Ajoute l’aneth ciselé, sel et poivre. Laisse 10 min au frais si tu as le temps.'], swaps: ['Aneth → menthe ou ciboulette', 'Mayonnaise → 1 c. à soupe d’huile d’olive'], keep: '2 jours au frigo.' }),
  s('sauce-bigmac', 'Sauce burger au skyr, moutarde & ketchup', 'sun', { desc: 'L’esprit de la sauce Big Mac : douce, acidulée, avec des cornichons.',
    ingredients: [[100, 'g', 'skyr'], [1, 'c. à soupe', 'mayonnaise'], [1, 'c. à soupe', 'ketchup'], [2, 'c. à café', 'moutarde'], [20, 'g', 'cornichons'], [0.5, 'c. à café', 'oignon en poudre'], [0.5, 'c. à café', 'paprika'], [1, 'c. à café', 'vinaigre de cidre']],
    steps: ['Hache les cornichons très fin.', 'Mélange tout. Goûte : un peu plus de vinaigre la réveille, un peu plus de ketchup l’adoucit.'], swaps: ['Skyr → fromage blanc', 'Sans mayonnaise : 1 c. à café d’huile à la place'], keep: '3 jours au frigo.' }),
  s('sauce-cesar', 'Sauce César légère', 'butter', { desc: 'Parmesan, citron, ail et une pointe d’anchois grâce à la sauce Worcestershire.',
    ingredients: [[80, 'g', 'skyr'], [15, 'g', 'parmesan'], [1, 'c. à soupe', OLIVE], [1, 'c. à café', 'moutarde'], [2, 'c. à café', 'sauce worcestershire'], [0.5, 'gousse', 'ail'], [0.25, '', 'citron'], [1, 'pincée', 'poivre']],
    steps: ['Râpe finement le parmesan et l’ail.', 'Fouette le skyr, la moutarde, le jus de citron et la sauce Worcestershire, puis l’huile en filet.', 'Ajoute le parmesan et le poivre. Le sel est souvent inutile.'], swaps: ['Sauce Worcestershire → 1 c. à café de sauce soja'], keep: '2 jours au frigo.' }),
  s('sauce-miel-moutarde', 'Sauce miel-moutarde', 'sun', { desc: 'Ronde et piquante, pour le poulet, le porc et les légumes rôtis.',
    ingredients: [[1.5, 'c. à soupe', 'moutarde'], [1, 'c. à soupe', 'miel'], [1, 'c. à soupe', 'vinaigre de cidre'], [1.5, 'c. à soupe', OLIVE], [1, 'pincée', 'poivre']],
    steps: ['Mélange la moutarde, le miel et le vinaigre.', 'Verse l’huile en filet en fouettant : la sauce devient lisse et brillante.'], swaps: ['Vinaigre → jus de citron'], keep: '1 semaine au frigo.' }),
  s('sauce-soja-sesame', 'Sauce soja, miel, ail & sésame', 'plum', { desc: 'Salée, sucrée et grillée, pour les nouilles, les bowls et les crudités.',
    ingredients: [[2, 'c. à soupe', 'sauce soja'], [2, 'c. à café', 'miel'], [1, 'c. à soupe', 'vinaigre de riz'], [1, 'c. à soupe', 'huile de sésame'], [0.5, 'gousse', 'ail'], [1, 'c. à soupe', 'graines de sésame']],
    steps: ['Mélange la sauce soja, le miel, le vinaigre et l’ail râpé jusqu’à ce que le miel soit dissous.', 'Ajoute l’huile de sésame et les graines. Remue juste avant de servir.'], swaps: ['Huile de sésame → huile neutre, moins parfumée'], keep: '1 semaine au frigo, sans l’ail ; 3 jours avec.' }),
  s('sauce-cacahuete', 'Sauce cacahuète', 'coral', { desc: 'Onctueuse et citronnée, pour les rouleaux, les nouilles et les brochettes.',
    ingredients: [[2, 'c. à soupe', 'beurre de cacahuète'], [1, 'c. à soupe', 'sauce soja'], [0.5, '', 'citron vert'], [1, 'c. à café', 'miel'], [1, 'c. à café', 'sriracha']],
    steps: ['Mélange le beurre de cacahuète et la sauce soja : la pâte se raidit, c’est normal.', 'Ajoute le jus de citron vert, le miel et la sriracha, puis 3 c. à soupe d’eau tiède, une par une, jusqu’à une sauce nappante.'], swaps: ['Citron vert → citron jaune ou vinaigre de riz'], keep: '4 jours au frigo. Elle épaissit : détends-la avec un peu d’eau tiède.' }),
  s('sauce-yaourt-curry', 'Sauce yaourt-curry', 'sun', { desc: 'Douce et dorée, avec le poulet froid, le riz et les légumes croquants.',
    ingredients: [[125, 'g', 'yaourt nature'], [1, 'c. à soupe', 'mayonnaise'], [1.5, 'c. à café', 'curry'], [1, 'c. à café', 'miel'], [0.25, '', 'citron'], [1, 'pincée', 'sel']],
    steps: ['Mélange le yaourt, la mayonnaise, le curry et le miel.', 'Ajoute le jus de citron et le sel. Attends 5 min : le curry se développe.'], swaps: ['Mayonnaise → 1 c. à café d’huile'], keep: '2 jours au frigo.' }),
  s('sauce-balsamique', 'Vinaigrette balsamique', 'plum', { desc: 'La classique, ronde et un peu sucrée.',
    ingredients: [[1.5, 'c. à soupe', 'vinaigre balsamique'], [1, 'c. à café', 'moutarde'], [2, 'c. à soupe', OLIVE], [1, 'pincée', 'sel'], [1, 'pincée', 'poivre']],
    steps: ['Dissous le sel dans le vinaigre, puis ajoute la moutarde et le poivre.', 'Verse l’huile en fouettant.'], swaps: ['Vinaigre balsamique → vinaigre de cidre et 1 c. à café de miel'], keep: '2 semaines au frigo.' }),
  s('sauce-epicee', 'Sauce épicée au citron vert', 'coral', { desc: 'Piquante mais fraîche, pour les tacos, les wraps et les bowls.',
    ingredients: [[100, 'g', 'yaourt grec'], [2, 'c. à café', 'sriracha'], [0.5, '', 'citron vert'], [0.5, 'c. à café', 'cumin'], [0.5, 'c. à café', 'paprika'], [1, 'pincée', 'sel']],
    steps: ['Mélange le yaourt grec, la sriracha, le cumin et le paprika.', 'Ajoute le jus de citron vert et le sel. Dose la sriracha en dernier, en goûtant.'], swaps: ['Sriracha → harissa, moitié moins'], keep: '2 jours au frigo.' }),
];
