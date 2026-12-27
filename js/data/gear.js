// Matériel de cuisine : ce que chaque recette demande, et ses variantes.
//
// Règle : une recette n'est proposée que si au moins une variante est faisable avec le matériel
// de la personne. Chaque variante est écrite à la main, avec sa température et sa durée :
// jamais de conversion automatique d'un four vers un air fryer ou une poêle.
//
// Inventaire (profile.kitchen) : { own: { four: true | false }, custom: [{ id, name, as: [] }] }
// Rien d'indiqué : rien n'est écarté. Dès qu'un appareil est déclaré, ceux qui ne le sont pas
// sont considérés comme absents, sauf les plaques : il faut dire non pour les retirer.

export const GEAR = {
  plaques: { n: 'Plaques de cuisson', short: 'plaques', hint: 'Avec une poêle et une casserole' },
  four: { n: 'Four', short: 'four', hint: 'Mini-four compris' },
  airfryer: { n: 'Air fryer', short: 'air fryer' },
  microondes: { n: 'Micro-ondes', short: 'micro-ondes' },
  cuiseur: { n: 'Cuiseur de riz', short: 'cuiseur de riz' },
  mixeur: { n: 'Mixeur plongeant', short: 'mixeur' },
  blender: { n: 'Blender', short: 'blender' },
  robot: { n: 'Robot multifonction', short: 'robot' },
  thermomix: { n: 'Thermomix', short: 'Thermomix', hint: 'Pour mixer et cuire, sans programme officiel' },
  grillepain: { n: 'Grille-pain', short: 'grille-pain' },
};
// Ce qui peut rendre le même service, sans changer la recette
const SAME = { mixeur: ['blender', 'robot', 'thermomix'] };

const v = (need, label, o = {}) => ({ need, label, ...o }); // set : { numéro d'étape : nouveau texte }
const NONE = v([], 'Sans cuisson');
const PAN = v(['plaques'], 'Aux plaques');
const RICE = { cuiseur: 'Le riz peut cuire dans ton cuiseur : même quantité, eau selon les repères de la cuve.' };

// id de recette : { v: [variantes, la première suit les étapes de la recette], aid: { appareil : astuce } }
export const NEEDS = {
  'cafe-gaufre': { v: [v(['microondes'], 'Lait au micro-ondes'), v(['plaques'], 'Lait à la casserole')] }, 'grande-salade-oeufs': { v: [PAN] }, 'tomate-mozza-repas': { v: [NONE] },
  'bol-fb-banane': { v: [NONE] }, 'overnight-oats': { v: [NONE] }, 'wrap-dinde': { v: [NONE] }, 'banane-choco': { v: [NONE] },
  'energy-balls': { v: [NONE] }, 'mousse-cacao': { v: [NONE] },
  'fb-fruits-rouges': { v: [v(['microondes'], 'Au micro-ondes'), v([], 'Sans cuisson', { set: { 0: 'Laisse décongeler les fruits au frigo la veille, ou 1 h à température ambiante.' } })] },
  'pancakes-banane': { v: [PAN] }, 'pates-dinde-courgette': { v: [PAN] }, 'gnocchis-poeles': { v: [PAN] }, 'pates-thon-tomate': { v: [PAN] },
  shakshuka: { v: [PAN] }, minestrone: { v: [PAN] }, 'salade-pates': { v: [PAN] }, 'risotto-champignons': { v: [PAN] }, 'lentilles-carottes': { v: [PAN] },
  'pates-pois-chiches': { v: [PAN] }, 'crumble-poele': { v: [PAN] },
  'tartines-oeufs': { v: [v(['plaques', 'grillepain'], 'Avec un grille-pain'), v(['plaques'], 'Tout à la poêle', { set: { 0: 'Fais griller le pain à la poêle, à sec, 1 à 2 min par face.' } })] },
  'riz-saute-oeufs': { v: [PAN], aid: RICE }, 'curry-pois-chiches': { v: [PAN], aid: RICE }, 'chili-dinde': { v: [PAN], aid: RICE },
  'dhal-lentilles': { v: [PAN], aid: RICE }, 'riz-haricots-rouges': { v: [PAN], aid: RICE }, 'bowl-dinde-paprika': { v: [PAN], aid: RICE },
  'tortilla-espagnole': { v: [
    v(['plaques', 'microondes'], 'Micro-ondes et poêle'),
    v(['plaques'], 'Tout aux plaques', { time: 30, set: { 0: 'Coupe les pommes de terre en fines rondelles, cuis-les 6 à 8 min dans l’eau bouillante salée, puis égoutte-les bien.' } })] },
  'pizza-tortilla': { v: [
    v(['plaques'], 'À la poêle', { set: { 2: 'Cuis-les une à la fois à la poêle couverte, 6 à 8 min à feu moyen, jusqu’à ce que le fromage fonde.' } }),
    v(['four'], 'Au four', { time: 15, set: { 2: 'Cuis les deux environ 8 min au four préchauffé à 200 °C.' } }),
    v(['airfryer'], 'À l’air fryer', { set: { 2: 'Cuis-les une à la fois, 5 à 7 min à 180 °C. Bloque les bords de la tortilla avec la garniture pour qu’elle ne se soulève pas.' } })] },
  'pizza-maison': { v: [
    v(['four'], 'Au four', { set: { 3: 'Cuis 15 à 18 min au four préchauffé à 220 °C.' } }),
    v(['plaques'], 'À la poêle', { set: { 1: 'Divise la pâte en deux et étale deux petites pizzas de la taille de ta poêle.', 2: 'Cuis une pâte 3 min à feu moyen dans une poêle huilée, retourne-la, puis garnis le côté doré.', 3: 'Couvre et poursuis à feu doux 7 à 8 min, jusqu’à ce que le fromage fonde et que la pâte soit cuite. Recommence avec la deuxième.' } }),
    v(['airfryer'], 'À l’air fryer', { time: 40, set: { 1: 'Divise la pâte en deux et étale deux petites pizzas de la taille du panier, sur papier cuisson.', 3: 'Cuis chaque pizza 9 à 12 min à 180 °C, jusqu’à ce que le dessous soit doré.' } })] },
  'gratin-pates': { v: [
    v(['plaques', 'four'], 'Au four'),
    v(['plaques', 'airfryer'], 'À l’air fryer', { set: { 3: 'Verse dans un petit plat qui tient dans le panier, parsème d’emmental et cuis 8 à 10 min à 180 °C. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 30, set: { 3: 'Remets tout dans la poêle, parsème d’emmental, couvre et laisse fondre 5 min à feu doux. Pas de croûte dorée, mais bien coulant.' } })] },
  'patates-fromage-blanc': { v: [
    v(['microondes', 'plaques'], 'Au micro-ondes', { set: { 1: 'Cuis les œufs durs 9 min dans l’eau bouillante.' } }),
    v(['plaques'], 'Aux plaques', { time: 30, set: { 0: 'Coupe les pommes de terre en gros morceaux et cuis-les 15 à 20 min dans l’eau bouillante salée.', 1: 'Cuis les œufs 9 min dans la même casserole.' } }),
    v(['airfryer'], 'À l’air fryer', { time: 45, set: { 0: 'Pique les pommes de terre et cuis-les 35 à 40 min à 200 °C, jusqu’à ce qu’un couteau s’y enfonce sans résister.', 1: 'Pose les œufs dans le panier et cuis-les 11 à 13 min à 150 °C, puis passe-les sous l’eau froide.' } })] },
  'mug-cake': { v: [v(['microondes'], 'Au micro-ondes')] },

  // Desserts (js/data/desserts.js)
  ...Object.fromEntries(['skyr-miel', 'yaourt-compote', 'yaourt-aux-fruits', 'compote-simple', 'carres-chocolat', 'pomme-chocolat', 'poire-yaourt', 'banane-yaourt-choco', 'clementines', 'orange-cannelle', 'fb-peche', 'fb-fraises'].map((id) => [id, { v: [NONE] }])),
  'pomme-poelee': { v: [PAN, v(['microondes'], 'Au micro-ondes', { time: 7, set: { 1: 'Mets-la dans un bol avec le beurre et la cannelle, couvre sans fermer et cuis 2 à 3 min à 750 W.', 2: 'Ajoute le miel, mélange, et verse les pommes chaudes sur le yaourt froid.' } })] },
  'banane-poelee': { v: [PAN] }, 'semoule-lait': { v: [PAN] },
  'compote-maison': { v: [PAN, v(['microondes'], 'Au micro-ondes', { time: 15, set: { 1: 'Mets-les dans un saladier avec 40 ml d’eau et la cannelle. Couvre sans fermer et cuis 6 à 7 min à 750 W, en remuant à mi-cuisson.' } })] },
  'mousse-yaourt-choco': { v: [v(['microondes'], 'Au micro-ondes'), v(['plaques'], 'Au bain-marie', { set: { 0: 'Sors les yaourts du frigo 10 min avant. Fais fondre le chocolat au bain-marie, à feu doux.' } })] },
  'clafoutis-ramequin': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { time: 30, set: { 2: 'Cuis 15 à 18 min à 160 °C : le centre doit être pris.' } }),
    v(['microondes'], 'Au micro-ondes', { time: 14, set: { 2: 'Cuis un ramequin à la fois, 2 min à 750 W, puis par tranches de 20 s : le centre doit être pris. Moelleux, mais pas doré.' } })] },

  // Recettes plaisir (js/data/treats.js)
  'cookies-chocolat': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { time: 30, set: { 3: 'Pose 3 ou 4 boules bien espacées sur papier cuisson. Cuis 7 à 9 min à 160 °C, puis recommence avec le reste.' } }),
    v(['plaques'], 'À la poêle', { time: 35, set: { 3: 'Aplatis 4 boules dans une poêle antiadhésive, sur papier cuisson. Couvre et cuis 8 à 10 min à feu très doux, retourne délicatement, puis 2 à 3 min de plus. Recommence avec le reste.' } })] },
  'cookie-mug': { v: [
    v(['microondes'], 'Au micro-ondes'),
    v(['airfryer'], 'À l’air fryer', { time: 15, set: { 0: 'Mélange le beurre très mou et le sucre dans un petit ramequin qui supporte la chaleur.', 3: 'Cuis 8 à 10 min à 160 °C : le dessus est doré, le centre encore moelleux.' } }),
    v(['four'], 'Au four', { time: 20, set: { 0: 'Mélange le beurre très mou et le sucre dans un petit ramequin qui va au four.', 3: 'Cuis 11 à 13 min au four préchauffé à 180 °C.' } })] },
  'gateau-chocolat': { v: [
    v(['four', 'microondes'], 'Au four'),
    v(['four', 'plaques'], 'Au four, fonte au bain-marie', { set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux. Laisse tiédir.' } }),
    v(['airfryer', 'microondes'], 'À l’air fryer', { time: 50, set: { 3: 'Verse dans un moule beurré qui tient dans le panier (environ 18 cm). Cuis 28 à 35 min à 160 °C ; couvre de papier aluminium bien fixé si le dessus fonce trop vite.' } }),
    v(['airfryer', 'plaques'], 'À l’air fryer, fonte au bain-marie', { time: 50, set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux. Laisse tiédir.', 3: 'Verse dans un moule beurré qui tient dans le panier (environ 18 cm). Cuis 28 à 35 min à 160 °C ; couvre de papier aluminium bien fixé si le dessus fonce trop vite.' } }),
    v(['microondes'], 'Au micro-ondes', { time: 20, set: { 3: 'Verse dans un moule en verre ou en silicone, jamais en métal. Cuis 5 min à 750 W, puis par tranches de 30 s : le bord est pris, le centre encore souple.', 4: 'Laisse reposer 5 min avant de démouler : la cuisson se termine. Il est plus moelleux que doré, et meilleur le jour même.' } })] },
  brownie: { v: [
    v(['four', 'microondes'], 'Au four'),
    v(['four', 'plaques'], 'Au four, fonte au bain-marie', { set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux.' } }),
    v(['airfryer', 'microondes'], 'À l’air fryer', { set: { 3: 'Verse dans un petit moule qui tient dans le panier. Cuis 18 à 22 min à 160 °C : le centre doit rester fondant.' } }),
    v(['airfryer', 'plaques'], 'À l’air fryer, fonte au bain-marie', { set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux.', 3: 'Verse dans un petit moule qui tient dans le panier. Cuis 18 à 22 min à 160 °C : le centre doit rester fondant.' } })] },
  'fondants-coulants': { v: [
    v(['four', 'microondes'], 'Au four'),
    v(['four', 'plaques'], 'Au four, fonte au bain-marie', { set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux.' } }),
    v(['airfryer', 'microondes'], 'À l’air fryer', { set: { 3: 'Cuis 7 à 9 min à 180 °C : le bord est pris, le centre tremble encore.' } }),
    v(['airfryer', 'plaques'], 'À l’air fryer, fonte au bain-marie', { set: { 0: 'Fais fondre le chocolat et le beurre au bain-marie, à feu doux.', 3: 'Cuis 7 à 9 min à 180 °C : le bord est pris, le centre tremble encore.' } })] },
  'banana-bread': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { set: { 3: 'Verse dans un petit moule beurré qui tient dans le panier. Cuis 35 à 45 min à 150 °C ; couvre de papier aluminium bien fixé si le dessus fonce trop vite.' } })] },
  crepes: { v: [PAN] },
  'pain-perdu': { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer'], 'À l’air fryer', { set: { 2: 'Beurre légèrement les tranches et cuis-les 7 à 9 min à 180 °C, en les retournant à mi-cuisson.' } })] },
  'riz-au-lait': { v: [PAN] },
  'pommes-four': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { time: 30, set: { 2: 'Pose-les dans un petit plat avec un fond d’eau. Cuis 18 à 22 min à 170 °C.' } }),
    v(['microondes'], 'Au micro-ondes', { time: 12, set: { 2: 'Pose-les dans un plat avec un fond d’eau, couvre sans fermer et cuis 5 à 6 min à 750 W. Laisse reposer 2 min.' } })] },
  'chocolat-chaud': { v: [
    v(['plaques'], 'À la casserole'),
    v(['microondes'], 'Au micro-ondes', { set: { 0: 'Chauffe le lait 1 min 30 au micro-ondes dans un grand mug, sans le faire bouillir.', 1: 'Ajoute le chocolat en morceaux, le cacao et le sucre. Attends 1 min, puis fouette.', 2: 'Remets 30 s, fouette encore pour le rendre bien lisse et sers aussitôt.' } })] },
  'burger-maison': { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 1: 'Cuis les steaks 9 à 12 min à 190 °C, en les retournant à mi-cuisson : ils doivent être cuits à cœur, plus roses au centre.', 2: 'Pose le cheddar sur les steaks et laisse fondre 1 min dans l’appareil éteint.', 3: 'Fais dorer les pains 1 à 2 min à 180 °C.' } })],
  aid: { grillepain: 'Les pains peuvent dorer au grille-pain s’ils y passent.' } },
  'croque-monsieur': { v: [
    v(['plaques'], 'À la poêle'),
    v(['four'], 'Au four', { time: 20, set: { 2: 'Pose-les sur une plaque et cuis 10 à 12 min au four préchauffé à 200 °C, jusqu’à ce qu’ils soient dorés.' } }),
    v(['airfryer'], 'À l’air fryer', { set: { 2: 'Cuis 6 à 8 min à 180 °C, en les retournant à mi-cuisson. Fixe le pain du dessus avec un pic en bois.' } })] },
  'mac-cheese': { v: [PAN] }, 'pates-carbonara': { v: [PAN] }, 'pates-bolognaise': { v: [PAN] },
  'poulet-croustillant': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 30, set: { 3: 'Pose les morceaux sans les superposer, avec un filet d’huile. Cuis 10 à 12 min à 190 °C, en les retournant à mi-cuisson : le centre doit être bien blanc.' } }),
    v(['plaques'], 'À la poêle', { time: 30, set: { 3: 'Fais-les dorer dans l’huile à feu moyen, 4 à 5 min par face : le centre doit être bien blanc.' } })] },
  'potatoes-lardons': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 35, set: { 1: 'Cuis-les 18 à 22 min à 200 °C, en secouant le panier deux fois.', 2: 'Ajoute les lardons dans le panier les 8 dernières minutes : ils doivent être bien cuits.', 3: 'Verse dans un petit plat, parsème de cheddar et remets 2 min à 180 °C.' } }),
    v(['plaques'], 'À la poêle', { time: 35, set: { 1: 'Cuis-les 5 min dans l’eau bouillante, égoutte bien, puis fais-les dorer 12 à 15 min dans l’huile à feu moyen.', 3: 'Remets les lardons avec les pommes de terre, parsème de cheddar, couvre et laisse fondre 2 min.' } })] },
  quesadillas: { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer'], 'À l’air fryer', { set: { 2: 'Cuis 5 à 7 min à 180 °C, en les retournant à mi-cuisson. Ferme-les avec un pic en bois.' } })] },
  'veloute-carotte': { v: [
    v(['plaques', 'mixeur'], 'À la casserole'),
    v(['plaques'], 'Sans mixeur, à l’ancienne', { set: { 3: 'Hors du feu, écrase les légumes à la fourchette ou au presse-purée, puis ajoute la crème. C’est une soupe épaisse et rustique plutôt qu’un velouté lisse.' } }),
    v(['thermomix'], 'Au Thermomix', { set: { 1: 'Mets l’oignon, les carottes, les pommes de terre, les haricots rincés, 700 ml d’eau et le bouillon dans le bol, sans dépasser le repère maximum.', 2: 'Cuis 25 min à 100 °C, vitesse 1 : les légumes doivent s’écraser sans effort.', 3: 'Ajoute la crème, puis mixe 1 min en montant doucement jusqu’à la vitesse 8, couvercle et gobelet en place.' } })] },
  // Plats de js/data/meals.js
  ...Object.fromEntries(['pates-champignons-ricotta', 'omelette-legumes-fromage', 'galettes-courgettes', 'pates-tomate-mozzarella', 'couscous-legumes', 'haricots-blancs-gratines',
    'ramen-miso', 'ramen-poulet', 'yaki-udon', 'yakisoba', 'udon-curry', 'okonomiyaki', 'gyozas-maison', 'nouilles-cacahuete', 'pates-sardines', 'coquillettes-jambon', 'poulet-moutarde'].map((id) => [id, { v: [PAN] }])),
  ...Object.fromEntries(['tamagodon', 'oyakodon', 'curry-japonais', 'soupe-miso-complete', 'onigiri-thon', 'curry-rouge-coco', 'bibimbap', 'colin-citron', 'saumon-epinards'].map((id) => [id, { v: [PAN], aid: RICE }])),
  'quiche-legumes': { v: [v(['four', 'plaques'], 'Au four')] }, 'quiche-lardons': { v: [v(['four', 'plaques'], 'Au four')] },
  'lasagnes-epinards-ricotta': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['plaques'], 'À la poêle, couvertes', { time: 55, set: { 3: 'Casse les feuilles. Dans une grande poêle, alterne sauce, feuilles et ricotta, ajoute 120 ml d’eau autour, puis la mozzarella et le parmesan.', 4: 'Couvre et cuis 20 à 25 min à feu doux, jusqu’à ce que les feuilles soient tendres. Pas de croûte dorée, mais très fondant.' } })] },
  'gratin-courgettes-pdt': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 4: 'Verse dans un petit plat qui tient dans le panier et cuis 20 à 25 min à 170 °C. Couvre d’aluminium bien fixé si le dessus dore trop vite.' } }),
    v(['plaques'], 'À la poêle', { time: 45, set: { 3: 'Range les légumes dans une poêle huilée, verse le mélange et parsème du reste de fromage.', 4: 'Couvre et cuis 15 à 18 min à feu doux, jusqu’à ce que les œufs soient pris.' } })] },
  'pdt-farcies': { v: [
    v(['microondes', 'four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 60, set: { 0: 'Pique les pommes de terre et cuis-les 35 à 40 min à 200 °C : un couteau doit s’y enfoncer sans résister.', 3: 'Remplis les peaux, couvre du reste d’emmental et fais gratiner 6 à 8 min à 190 °C. Sers avec la salade.' } }),
    v(['microondes', 'plaques'], 'À la poêle', { time: 35, set: { 3: 'Remplis les peaux, couvre du reste d’emmental, pose-les dans la poêle, couvre et laisse fondre 6 min à feu doux. Sers avec la salade.' } })] },
  'parmentier-lentilles': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 4: 'Dans un petit plat qui tient dans le panier, fais gratiner 8 à 10 min à 190 °C. En deux fois si besoin.' } }),
    v(['plaques'], 'Sans four', { time: 55, set: { 3: 'Étale les lentilles dans une grande poêle, couvre de purée et d’emmental.', 4: 'Couvre et laisse fondre 6 min à feu doux.' } })] },
  'croquettes-pdt': { v: [
    v(['plaques'], 'À la poêle'),
    v(['plaques', 'airfryer'], 'À l’air fryer', { set: { 3: 'Badigeonne-les d’un peu d’huile et cuis 12 à 14 min à 200 °C, en les retournant à mi-cuisson.' } }),
    v(['plaques', 'four'], 'Au four', { time: 60, set: { 3: 'Pose-les sur une plaque huilée et cuis 20 à 25 min à 210 °C, en les retournant à mi-cuisson.' } })] },
  'maquereaux-pdt': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { time: 35, set: { 1: 'Cuis 20 à 25 min à 200 °C, en secouant le panier deux fois.' } }),
    v(['plaques'], 'À la poêle', { time: 40, set: { 1: 'Cuis-les 5 min dans l’eau bouillante, égoutte bien, puis fais-les dorer 15 min dans la poêle à feu moyen.' } })] },
  'parmentier-poisson': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['plaques'], 'Sans four', { time: 50, set: { 3: 'Mets le poisson, les épinards et la sauce dans une grande poêle. Couvre et cuis 12 à 15 min à feu doux : le poisson doit être opaque et se défaire.', 4: 'Couvre de purée et d’emmental, et laisse fondre 5 min à couvert.' } })] },
  'poisson-pane': { v: [
    v(['plaques'], 'À la poêle'),
    v(['plaques', 'airfryer'], 'À l’air fryer', { set: { 3: 'Badigeonne le poisson d’huile et cuis 10 à 12 min à 200 °C, en le retournant à mi-cuisson : opaque dedans.' } }),
    v(['plaques', 'four'], 'Au four', { set: { 3: 'Pose le poisson sur une plaque huilée et cuis 15 à 18 min à 210 °C, en le retournant à mi-cuisson : opaque dedans.' } })] },
  'gratin-thon-pdt': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 40, set: { 3: 'Dans un petit plat qui tient dans le panier, cuis 14 à 16 min à 180 °C.' } }),
    v(['plaques'], 'À la poêle', { time: 40, set: { 2: 'Dans la poêle, alterne pommes de terre, thon égoutté et rondelles de tomates. Verse la sauce, ajoute les herbes et l’emmental.', 3: 'Couvre et cuis 12 min à feu doux.' } })] },
  'gratin-pdt-jambon': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 50, set: { 4: 'Dans un petit plat qui tient dans le panier, cuis 14 à 16 min à 180 °C. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 45, set: { 4: 'Dans une grande poêle, couvre et cuis 10 min à feu doux, jusqu’à ce que le fromage fonde.' } })] },
  'pates-lardons-champignons': { v: [
    v(['plaques', 'mixeur'], 'Avec un mixeur'),
    v(['plaques'], 'Sans mixeur', { set: { 2: 'Écrase le cottage à la fourchette, puis fouette-le avec 5 c. à soupe d’eau de cuisson. La sauce garde un peu de grain.' } })] },
  'wrap-chaud-poulet': { v: [
    v(['plaques'], 'À la poêle'),
    v(['plaques', 'airfryer'], 'À l’air fryer', { set: { 3: 'Cuis 5 à 6 min à 180 °C, la fermeture en dessous.' } })] },

  // Japon et Corée (js/data/meals-asie.js)
  ...Object.fromEntries(['poulet-miel-sriracha', 'donburi-teriyaki', 'curry-japonais-poulet', 'onigiri-saumon', 'saumon-teriyaki', 'gyudon', 'shogayaki', 'omurice', 'bibimbap-boeuf', 'bulgogi', 'kimbap', 'bol-saumon-coreen', 'riz-kimchi', 'kimchi-jjigae', 'dubu-jorim'].map((id) => [id, { v: [PAN], aid: RICE }])),
  ...Object.fromEntries(['tantanmen', 'yakisoba-poulet', 'gyozas-poulet', 'japchae', 'tteokbokki', 'jjajangmyeon', 'dakgalbi', 'jjimdak'].map((id) => [id, { v: [PAN] }])),
  'katsu-poulet': { aid: RICE, v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 3: 'Badigeonne la panure d’huile des deux côtés et cuis 12 à 14 min à 190 °C, en retournant à mi-cuisson : dorée dehors, bien blanche au centre.' } }),
    v(['four', 'plaques'], 'Au four', { time: 45, set: { 3: 'Badigeonne la panure d’huile des deux côtés, pose les escalopes sur une grille et cuis 18 à 20 min au four préchauffé à 210 °C, en retournant à mi-cuisson : le centre doit être bien blanc.' } })] },
  karaage: { aid: RICE, v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 40, set: { 3: 'Mélange-le avec l’huile, étale-le dans le panier sans le serrer et cuis 14 à 17 min à 200 °C, en secouant à mi-cuisson : le jus doit être clair. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 40, set: { 3: 'Fais-le dorer dans l’huile à feu moyen, 10 à 12 min, en tournant les morceaux sur toutes leurs faces : le jus doit être clair.' } })] },
  'poulet-frit-coreen': { aid: RICE, v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 40, set: { 2: 'Mélange-le avec l’huile, étale-le dans le panier sans le serrer et cuis 15 à 18 min à 200 °C, en secouant à mi-cuisson : le jus doit être clair. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 40, set: { 2: 'Fais-le dorer dans l’huile à feu moyen, 10 à 12 min, en tournant les morceaux sur toutes leurs faces : le jus doit être clair.' } })] },
  'poulet-soja-ail': { aid: RICE, v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 35, set: { 3: 'Étale-le dans le panier sans le serrer et cuis 15 à 18 min à 200 °C, en secouant à mi-cuisson : le jus doit être clair. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 35, set: { 3: 'Fais-le dorer à la poêle à feu moyen, 10 à 12 min, en tournant les morceaux sur toutes leurs faces : le jus doit être clair.' } })] },
  dakgangjeong: { aid: RICE, v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 2: 'Mélange-les avec l’huile et cuis 11 à 13 min à 200 °C dans le panier, en secouant deux fois : croustillants dehors, bien blancs dedans.' } }),
    v(['four', 'plaques'], 'Au four', { time: 40, set: { 2: 'Mélange-les avec l’huile, étale-les sur une plaque et cuis 16 à 18 min au four préchauffé à 220 °C, en les retournant à mi-cuisson : bien blancs dedans.' } })] },

  // Patate douce (js/data/meals-patate.js)
  'curry-pd-coco': { v: [PAN] }, 'dinde-moutarde-pd': { v: [PAN] }, 'moussaka-pd': { v: [v(['four', 'plaques'], 'Au four')] },
  'pd-farcies-poulet': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 55, set: { 0: 'Pique les patates douces et cuis-les 35 à 40 min à 190 °C, en les tournant à mi-cuisson : un couteau doit s’y enfoncer sans résister.', 4: 'Fais gratiner 5 à 6 min à 190 °C.' } }),
    v(['microondes', 'plaques'], 'Au micro-ondes', { time: 30, set: { 0: 'Pique les patates douces et cuis-les 10 à 13 min au micro-ondes à pleine puissance, en les tournant à mi-cuisson : elles doivent être tendres au centre.', 4: 'Pose-les dans une poêle, couvre et laisse fondre 5 min à feu doux.' } })] },
  'bowl-pd-avocat': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 35, set: { 0: 'Coupe les patates douces en dés de 2 cm, mélange-les avec la moitié de l’huile et le cumin, et cuis 16 à 20 min à 195 °C, en secouant deux fois.' } }),
    v(['plaques'], 'À la poêle', { set: { 0: 'Coupe les patates douces en dés de 1,5 cm, mélange-les avec la moitié de l’huile et le cumin, et cuis-les 10 min à couvert avec un fond d’eau, puis 8 min à découvert pour les dorer.' } })] },
  'pd-boeuf-epice': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 50, set: { 0: 'Pique les patates douces et cuis-les 35 à 40 min à 190 °C, en les tournant à mi-cuisson : un couteau doit s’y enfoncer sans résister.' } }),
    v(['microondes', 'plaques'], 'Au micro-ondes', { time: 35, set: { 0: 'Pique les patates douces et cuis-les 10 à 13 min au micro-ondes à pleine puissance, en les tournant à mi-cuisson : elles doivent être tendres au centre.' } })] },
  'gratin-pd-poulet': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 4: 'Dans un petit plat qui tient dans le panier, cuis 18 à 20 min à 170 °C. En deux fois si besoin.' } }),
    v(['plaques'], 'À la poêle', { time: 45, set: { 3: 'Dans une grande poêle, alterne patates douces, poulet et sauce. Termine par l’emmental.', 4: 'Couvre et cuis 12 à 15 min à feu doux, jusqu’à ce que la sauce épaississe et que le fromage fonde.' } })] },
  'pd-loaded': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 1: 'Cuis-les en deux fois, 14 à 17 min à 195 °C, en secouant le panier deux fois. Sale à la sortie.', 3: 'Dans un petit plat qui tient dans le panier, pose le poulet et les légumes sur les frites, parsème de cheddar et remets 2 à 3 min à 180 °C.' } })] },
  'galettes-pd': { v: [
    v(['plaques'], 'À la poêle'),
    v(['four'], 'Au four', { time: 45, set: { 2: 'Dépose des petits tas aplatis sur une plaque huilée, badigeonne le dessus d’huile et cuis 22 à 25 min au four préchauffé à 210 °C, en les retournant à mi-cuisson.' } })] },
  'saumon-pd': { v: [
    v(['four'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 0: 'Coupe les patates douces en quartiers fins, mélange-les avec l’huile et le paprika, et cuis 16 à 18 min à 195 °C, en secouant à mi-cuisson.', 1: 'Pendant ce temps, cuis le brocoli 7 min dans un fond d’eau.', 2: 'Badigeonne le saumon de miel et d’un filet de citron, pose-le sur les patates douces et cuis 8 à 10 min à 180 °C : il doit se défaire à la fourchette.' } })] },
  'parmentier-pd': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 50, set: { 4: 'Dans un petit plat qui tient dans le panier, fais dorer 8 à 10 min à 190 °C. En deux fois si besoin.' } }),
    v(['plaques'], 'Sans four', { time: 45, set: { 3: 'Étale la viande dans une grande poêle, couvre de purée et parsème d’emmental.', 4: 'Couvre et laisse fondre 6 min à feu doux.' } })] },
  'poulet-cajun-pd': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { set: { 2: 'Cuis les légumes 12 min à 190 °C, en deux fois s’ils ne tiennent pas en une couche. Pose le poulet dessus et poursuis 16 à 18 min, en le retournant une fois. Son jus doit être clair.' } })] },
  'tacos-pd': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 30, set: { 0: 'Coupe les patates douces en petits dés, mélange-les avec l’huile, le cumin et le paprika, et cuis 14 à 16 min à 195 °C, en secouant deux fois.' } }),
    v(['plaques'], 'À la poêle', { time: 35, set: { 0: 'Coupe les patates douces en petits dés, mélange-les avec l’huile, le cumin et le paprika, et cuis-les 8 min à couvert avec un fond d’eau, puis 6 min à découvert pour les dorer.' } })] },
  'gnocchis-pd': { v: [
    v(['microondes', 'plaques'], 'Au micro-ondes et aux plaques'),
    v(['plaques'], 'Tout aux plaques', { time: 75, set: { 0: 'Cuis les patates douces entières, avec la peau, 25 à 30 min dans l’eau : elles se gorgent moins. Pèle-les, écrase-les finement et laisse sécher 2 min dans la casserole chaude.' } })] },
  'burger-pd': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 0: 'Coupe les patates douces en frites de 1 cm, sèche-les, mélange-les avec l’huile et le paprika, et cuis 16 à 20 min à 195 °C, en secouant deux fois.' } })] },
  'veloute-pd-crevettes': { v: [v(['plaques', 'mixeur'], 'Avec un mixeur')] },
  'pd-thon-olives': { v: [
    v(['microondes'], 'Au micro-ondes'),
    v(['airfryer'], 'À l’air fryer', { time: 50, set: { 0: 'Pique la patate douce et cuis-la 35 à 40 min à 190 °C, en la tournant à mi-cuisson : un couteau doit s’y enfoncer sans résister.' } }),
    v(['four'], 'Au four', { time: 60, set: { 0: 'Pique la patate douce et cuis-la 45 à 50 min au four préchauffé à 200 °C : un couteau doit s’y enfoncer sans résister.' } })] },
  'korokke-pd': { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 4: 'Badigeonne-les d’huile et cuis 11 à 13 min à 195 °C, en les retournant à mi-cuisson.' } }),
    v(['four', 'plaques'], 'Au four', { time: 70, set: { 4: 'Badigeonne-les d’huile, pose-les sur une plaque et cuis 20 min au four préchauffé à 210 °C, en les retournant à mi-cuisson.' } })] },
  'pd-pois-chiches-feta': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 1: 'Mélange-les avec l’huile, le cumin et le paprika, et cuis 16 à 20 min à 195 °C, en secouant deux fois. En deux fois si besoin.' } })] },
  // Ajouts du 27/12/2026 : salades, Asie, quotidien, matin et desserts
  ...Object.fromEntries(['salade-poulet-skyr', 'salade-bigmac', 'salade-cesar', 'salade-kebab', 'salade-tacos', 'salade-pdt-oeufs', 'salade-pates-feta', 'salade-mediterraneenne', 'salade-asiatique-poulet', 'salade-poulet-avocat-mais',
    'nouilles-coreennes', 'mandu', 'nouilles-poulet-chinoises', 'nouilles-boeuf', 'raviolis-chinois', 'pad-thai', 'bo-bun', 'rouleaux-printemps', 'soupe-pho',
    'poulet-paprika', 'poulet-tomate-mozza', 'boulettes-tomate', 'riz-cremeux-poulet', 'riz-cremeux-saumon', 'pates-poulet-parmesan', 'pates-saumon-citron', 'pates-pesto-poulet',
    'wrap-cesar', 'wrap-kebab', 'wrap-boeuf-cheddar', 'wrap-thon-oeuf', 'burger-bigmac', 'tacos-poulet', 'sandwich-poulet-mozza', 'pancakes-proteines', 'wrap-matin', 'creme-dessert-choco'].map((id) => [id, { v: [PAN] }])),
  ...Object.fromEntries(['salade-saumon-avocat', 'bowl-gochujang', 'poke-saumon', 'poulet-aigre-doux', 'boeuf-oignons', 'riz-cantonais', 'kung-pao', 'curry-rouge-poulet', 'curry-vert', 'poulet-basilic', 'riz-saute-thai', 'poulet-ail-champignons', 'poulet-curry-coco'].map((id) => [id, { v: [PAN], aid: RICE }])),
  ...Object.fromEntries(['salade-pois-chiches-feta', 'skyr-granola', 'cheesecake-skyr'].map((id) => [id, { v: [NONE] }])),
  tiramisu: { v: [v([], 'Sans cuisson', { set: { 0: 'Prépare un café bien serré, ou mélange du café soluble à de l’eau chaude, et laisse-le refroidir.' } })] },
  'salade-poulet-croustillant': { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer'], 'À l’air fryer', { set: { 1: 'Badigeonne-les d’huile et cuis 10 à 12 min à 195 °C, sans les empiler, en les retournant à mi-cuisson : bien blanches au centre.' } }),
    v(['four'], 'Au four', { time: 45, set: { 1: 'Badigeonne-les d’huile, pose-les sur une plaque et cuis 18 à 20 min au four préchauffé à 210 °C, en les retournant à mi-cuisson : bien blanches au centre.' } })] },
  'salade-quinoa-poulet': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 0: 'Coupe la courgette, le poivron et l’oignon en morceaux de 2 cm. Mélange-les avec l’huile et le cumin, et cuis 13 à 15 min à 190 °C, en secouant deux fois.' } }),
    v(['plaques'], 'À la poêle', { time: 35, set: { 0: 'Coupe la courgette, le poivron et l’oignon en petits dés. Fais-les dorer 12 min dans l’huile, à feu assez vif, puis ajoute le cumin.' } })] },
  'poulet-miel-moutarde': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { set: { 0: 'Coupe les pommes de terre en dés de 2 cm et l’oignon en quartiers. Mélange avec l’huile, les herbes et du sel, et cuis 15 min à 190 °C, en secouant une fois.', 2: 'Ajoute les haricots verts encore surgelés, remue, pose le poulet dessus et poursuis 16 à 18 min à 185 °C, en le retournant une fois : son jus doit être clair. En deux fois si le panier est petit.' } }),
    v(['plaques'], 'Aux plaques', { time: 45, set: { 0: 'Coupe les pommes de terre en dés de 1,5 cm et cuis-les 10 min dans l’eau salée, avec les haricots verts. Égoutte, puis fais-les dorer 10 min à la poêle avec l’huile, l’oignon et les herbes. Réserve.', 2: 'Fais dorer le poulet 6 min par face dans la même poêle, à feu moyen : son jus doit être clair. Le miel colore vite, baisse le feu s’il brunit trop. Remets les légumes.' } })] },
  'lasagnes-maison': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 80, set: { 4: 'Dans un petit plat haut qui tient dans le panier, couvre de papier aluminium et cuis 25 min à 170 °C, puis 6 à 8 min à découvert : une lame doit traverser les feuilles sans résister.' } })] },
  'gratin-pdt-poulet': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 50, set: { 4: 'Dans un petit plat qui tient dans le panier, cuis 18 à 20 min à 175 °C : doré dessus, tendre dessous. En deux fois si besoin.' } })] },
  'hachis-parmentier': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 55, set: { 4: 'Étale la viande dans un petit plat qui tient dans le panier, couvre de purée, strie à la fourchette, parsème d’emmental et cuis 8 à 10 min à 190 °C.' } }),
    v(['plaques'], 'Sans four', { time: 50, set: { 4: 'Étale la viande dans une grande poêle, couvre de purée et parsème d’emmental. Couvre et laisse fondre 6 min à feu doux : pas de croûte, mais bien fondant.' } })] },
  'poivrons-farcis': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 55, set: { 4: 'Couvre de papier aluminium bien fixé au plat et cuis 18 min à 180 °C, puis 7 à 8 min à découvert : les poivrons doivent être tendres.' } }),
    v(['plaques'], 'À la cocotte', { time: 65, set: { 3: 'Farcis les poivrons, pose-les debout et serrés dans une cocotte avec le reste de coulis, 150 ml d’eau et le reste d’huile.', 4: 'Couvre et laisse mijoter 30 à 35 min à feu doux, en arrosant deux fois : les poivrons doivent être tendres.' } })] },
  'courgettes-farcies': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 0: 'Coupe les courgettes en deux dans la longueur, creuse-les et garde la chair. Huile-les, sale et cuis 8 min à 185 °C.', 3: 'Garnis les courgettes, couvre de mozzarella et de chapelure, et cuis 10 à 12 min à 180 °C. Réchauffe le reste de coulis à part.', 4: 'Couvre la semoule d’eau bouillante salée, 5 min, et égrène-la. Sers avec le coulis chaud.' } })] },
  'pd-rotie-poulet-skyr': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { set: { 0: 'Coupe les patates douces en quartiers et l’oignon en lamelles. Mélange avec l’huile et le cumin, et cuis 12 min à 190 °C, en secouant une fois.', 1: 'Ajoute les haricots verts encore surgelés et le poulet en gros dés, sale, remue et poursuis 12 à 14 min : le poulet doit être bien blanc au centre. En deux fois si le panier est petit.' } })] },
  'pdt-croustillantes': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { time: 45, set: { 1: 'Écrase-les une à une avec le fond d’un verre, badigeonne d’huile et cuis 18 à 20 min à 200 °C, en une seule couche : les bords doivent être bruns.' } }),
    v(['plaques'], 'À la poêle', { time: 45, set: { 1: 'Écrase-les une à une avec le fond d’un verre, puis fais-les dorer 7 à 8 min par face dans l’huile, sans les bouger.' } })] },
  'wrap-crispy': { v: [
    v(['plaques'], 'À la poêle'),
    v(['airfryer'], 'À l’air fryer', { set: { 1: 'Badigeonne-les d’huile et cuis 9 à 11 min à 195 °C, en les retournant à mi-cuisson : bien blanches au centre.', 3: 'Réchauffe les tortillas 30 s dans le panier encore chaud : elles se plient sans casser.' } })] },
  'burger-poulet': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { time: 45, set: { 0: 'Coupe les pommes de terre en quartiers, mélange avec un tiers de l’huile et du sel, et cuis 20 min à 195 °C, en secouant deux fois.', 3: 'Retire les pommes de terre. Badigeonne le poulet avec le reste d’huile et cuis 12 à 14 min à 190 °C, en le retournant à mi-cuisson : bien blanc au centre.', 4: 'Mélange la sauce. Toaste les pains 2 min dans le panier, puis monte : sauce, chou, poulet, tomate, sauce.' } })] },
  'toast-avocat-oeuf': { v: [v(['plaques', 'grillepain'], 'Avec un grille-pain'), v(['plaques'], 'Tout aux plaques', { set: { 2: 'Fais griller le pain à la poêle, à sec, 1 à 2 min par face. Étale l’avocat, pose les œufs coupés en deux et ajoute le piment.' } })] },
  'muffins-oeufs': { v: [
    v(['four', 'plaques'], 'Au four'),
    v(['airfryer', 'plaques'], 'À l’air fryer', { set: { 3: 'Huile 6 moules en silicone, remplis-les aux trois quarts et cuis 12 à 14 min à 165 °C : le centre doit être pris.' } })] },
  'muffins-banane-choco': { v: [
    v(['four'], 'Au four', { set: { 0: 'Écrase les bananes très mûres à la fourchette. Fais fondre le beurre quelques minutes dans le four pendant qu’il chauffe.' } }),
    v(['airfryer'], 'À l’air fryer', { time: 45, set: { 0: 'Écrase les bananes très mûres à la fourchette. Fais fondre le beurre 2 min dans un petit moule, à 150 °C.', 3: 'Incorpore le chocolat en morceaux, remplis 8 moules en silicone et cuis-les en deux fois, 13 à 15 min à 160 °C : une lame ressort presque sèche.' } })] },
  'smoothie-skyr': { v: [v(['mixeur'], 'Avec un mixeur ou un blender')] },
  'mousse-chocolat': { v: [
    v(['plaques'], 'Au bain-marie'),
    v(['microondes'], 'Au micro-ondes', { set: { 0: 'Fais fondre le chocolat au micro-ondes à puissance moyenne, par tranches de 30 s, en remuant à chaque fois. Laisse tiédir 5 min.' } })] },
  'crumble-fruits': { v: [
    v(['four'], 'Au four'),
    v(['airfryer'], 'À l’air fryer', { set: { 3: 'Dans un petit plat qui tient dans le panier, cuis 18 à 22 min à 165 °C : dessus doré, jus qui bouillonne sur les bords. En deux fois si besoin.' } })] },
};

const kit = (k) => ({ own: k?.own || {}, custom: k?.custom || [] });
export const hasInventory = (k) => { const { own, custom } = kit(k); return Object.values(own).some((x) => x != null) || custom.length > 0; };
const declared = (k) => { const { own, custom } = kit(k); return Object.values(own).includes(true) || custom.some((c) => c.as?.length); };

// La personne peut-elle compter sur cet appareil ?
export function has(k, id) {
  const { own, custom } = kit(k);
  if (custom.some((c) => c.as?.includes(id)) || own[id] === true) return true;
  if (own[id] !== false && (id === 'plaques' || !declared(k))) return true;
  return (SAME[id] || []).some((x) => own[x] === true || custom.some((c) => c.as?.includes(x)));
}

// Variantes faisables, dans l'ordre d'écriture ; celle à montrer d'abord est la première.
export function fit(recipe, k) {
  const all = NEEDS[recipe.id]?.v || [NONE]; const title = (x) => x.label.split(',')[0];
  const can = all.filter((x) => x.need.every((n) => has(k, n))).filter((x, i, a) => a.findIndex((y) => title(y) === title(x)) === i); // une seule version par mode de cuisson
  return { ok: can.length > 0, v: can[0] || null, can, all };
}
export const canCook = (recipe, k) => fit(recipe, k).ok;
export const stepsOf = (recipe, variant) => recipe.steps.map((s, i) => variant?.set?.[i] || s);
// Eau, lait et cuillerées citées dans une étape suivent le nombre de portions ; températures et durées, jamais
export const scaleStep = (text, k) => (k === 1 ? text : text.replace(/(\d+(?:,\d+)?) (ml|c\. à soupe|c\. à café)/g, (_, q, u) => { const n = Number(q.replace(',', '.')) * k; const v = u === 'ml' ? Math.max(10, Math.round(n / 10) * 10) : Math.max(0.5, Math.round(n * 2) / 2); return `${String(v).replace('.', ',')} ${u}`; }));
export const timeOf = (recipe, k) => fit(recipe, k).v?.time || recipe.time;
// Ce qui manque pour la version la plus accessible, quand rien n'est faisable
export const lacking = (recipe, k) => fit(recipe, k).all.map((x) => x.need.filter((n) => !has(k, n))).sort((a, b) => a.length - b.length)[0].map((n) => GEAR[n].short).join(', ');
export const aidsOf = (recipe, k) => Object.entries(NEEDS[recipe.id]?.aid || {}).filter(([id]) => kit(k).own[id] === true).map(([, t]) => t);
export const needText = (variant) => (variant.need.length ? variant.need.map((n) => GEAR[n].short).join(', ') : 'aucun appareil');
