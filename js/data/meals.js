// Déjeuners et dîners ajoutés le 26/12/2026 : plats chauds, complets et économiques, cuisines d'Asie comprises.
// Mêmes champs que js/data/recipes.js, plus :
//   prep    minutes de préparation active ; `time` reste le temps total, la cuisson est la différence
//   cuisine clé de CUISINES (js/data/cuisines.js) : 'japon', 'coree', 'asie', 'mexique'…
//   opt     produits facultatifs : comptés dans les valeurs, jamais ajoutés d'office aux courses
//   about   ce que la recette doit à l'originale, et ce qui a été simplifié
// Sauces : ricotta et fromage frais à feu doux, détendus à l'eau de cuisson ; yaourt et fromage blanc
// seulement froids ou hors du feu, car ils tranchent en bouillant.
export const m = (id, name, color, o) => ({ id, name, color, kind: ['meal'], tags: [], ...o });
export const PL = ['proteines', 'legumes', 'feculents'];
export const oilOlive = [1, 'filet', 'huile d’olive', 'placard'];
export const oil = [1, 'filet', 'huile', 'placard'];

export const MEALS = [
  // ===================== VÉGÉTARIEN =====================
  m('pates-champignons-ricotta', 'Pâtes crémeuses aux champignons & ricotta', 'sage', {
    time: 20, prep: 8, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL,
    ingredients: [[90, 'g', 'pâtes', 'epicerie'], [200, 'g', 'champignons', 'legumes'], [100, 'g', 'ricotta', 'frais'], [1, 'gousse', 'ail', 'legumes'], [10, 'g', 'parmesan', 'frais'], oilOlive, [100, 'g', 'épinards surgelés', 'surgeles']],
    steps: ['Lance la cuisson des pâtes. Avant d’égoutter, garde un petit verre d’eau de cuisson.', 'Émince les champignons et fais-les dorer 8 min à feu vif dans l’huile, sans trop remuer. Ajoute les épinards et l’ail haché les 4 dernières minutes.', 'Baisse à feu très doux. Délaye la ricotta avec 4 c. à soupe d’eau de cuisson, puis verse-la sur les champignons.', 'Ajoute les pâtes et mélange 1 min, sans laisser bouillir. Rallonge d’un peu d’eau si la sauce épaissit, puis parsème de parmesan.'],
    swaps: ['Ricotta → fromage frais nature, détendu de la même façon', 'Champignons frais → surgelés, à poêler sans les décongeler'],
    tip: 'La ricotta ne file pas mais elle grumelle si elle bout : l’eau de cuisson et le feu doux la gardent lisse.',
  }),
  m('gratin-courgettes-pdt', 'Gratin de courgettes & pommes de terre', 'sun', {
    time: 55, prep: 20, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch'], balance: PL,
    ingredients: [[650, 'g', 'pommes de terre', 'legumes'], [2, '', 'courgettes', 'legumes'], [3, '', 'œufs', 'proteines'], [200, 'ml', 'lait', 'frais'], [1, 'c. à soupe', 'maïzena', 'placard'], [100, 'g', 'emmental râpé', 'frais'], [1, 'gousse', 'ail', 'legumes']],
    steps: ['Coupe les pommes de terre et les courgettes en rondelles de 3 mm.', 'Cuis les pommes de terre 8 min dans l’eau bouillante salée, ajoute les courgettes les 2 dernières minutes, puis égoutte bien.', 'Fouette les œufs, le lait froid, la fécule, l’ail râpé et la moitié de l’emmental. Sale, poivre.', 'Range les légumes dans un plat, verse le mélange et parsème du reste de fromage.', 'Cuis 25 à 30 min au four préchauffé à 190 °C : le dessus est doré et le centre ne tremble plus.'],
    swaps: ['Courgettes → épinards surgelés bien pressés', 'Lait et fécule → 200 ml de crème légère'],
    tip: 'La fécule lie le lait : pas besoin de crème. Se garde 3 jours au frigo.',
  }),
  m('omelette-legumes-fromage', 'Omelette épinards, champignons & fromage', 'sun', {
    time: 18, prep: 6, level: 'rapide', servings: 1, tags: ['économique', 'plan B'], balance: PL,
    ingredients: [[3, '', 'œufs', 'proteines'], [100, 'g', 'épinards surgelés', 'surgeles'], [100, 'g', 'champignons', 'legumes'], [30, 'g', 'emmental râpé', 'frais'], [3, 'tranches', 'pain complet', 'pain'], oil],
    steps: ['Fais dorer les champignons émincés 5 min dans l’huile, ajoute les épinards et laisse l’eau s’évaporer 4 min. Réserve.', 'Bats les œufs, sale, poivre, et verse-les dans la poêle à feu moyen.', 'Ramène les bords vers le centre pendant 2 min, puis garnis une moitié de légumes et de fromage.', 'Replie, laisse fondre 1 min et sers avec le pain.'],
    swaps: ['Les légumes → tout reste cuit du frigo', 'Pain → pommes de terre sautées'],
  }),
  m('quiche-legumes', 'Quiche courgette, tomate & ricotta', 'coral', {
    time: 60, prep: 20, level: 'facile', servings: 3, batch: true, tags: ['batch', 'à emporter'], balance: PL,
    ingredients: [[1, 'rouleau', 'pâte brisée', 'frais'], [2, '', 'courgettes', 'legumes'], [2, '', 'tomates', 'legumes'], [1, '', 'oignon', 'legumes'], [4, '', 'œufs', 'proteines'], [250, 'g', 'ricotta', 'frais'], [100, 'ml', 'lait', 'frais'], [50, 'g', 'emmental râpé', 'frais'], [1, 'c. à soupe', 'moutarde', 'placard'], oilOlive, [1, '', 'salade', 'legumes'], [2, 'c. à soupe', 'vinaigrette', 'placard'], [3, 'tranches', 'pain complet', 'pain']],
    steps: ['Préchauffe le four à 190 °C. Fais revenir l’oignon et les courgettes en dés 10 min dans l’huile : leur eau doit s’évaporer.', 'Étale la pâte dans un moule, pique-la et tartine le fond de moutarde.', 'Fouette les œufs avec la ricotta, puis le lait. Sale, poivre.', 'Répartis les légumes, verse le mélange, pose les tomates en rondelles et l’emmental.', 'Cuis 35 à 40 min en bas du four, jusqu’à ce que le centre soit pris. Sers avec la salade et le pain.'],
    swaps: ['Courgettes → épinards ou poivrons', 'Ricotta → 200 ml de crème légère'],
    tip: 'Une tarte fait trois vrais repas. Meilleure tiède que brûlante. Une part se réchauffe à la poêle couverte, la pâte reste croustillante.',
  }),
  m('galettes-courgettes', 'Galettes courgette, carotte & pomme de terre', 'sage', {
    time: 35, prep: 15, level: 'facile', servings: 2, tags: ['économique'], balance: PL,
    ingredients: [[350, 'g', 'pommes de terre', 'legumes'], [1, '', 'courgette', 'legumes'], [2, '', 'carottes', 'legumes'], [3, '', 'œufs', 'proteines'], [60, 'g', 'farine', 'epicerie'], [60, 'g', 'emmental râpé', 'frais'], [1, 'pot', 'yaourt nature', 'frais'], [0.5, '', 'citron', 'legumes'], [2, 'c. à soupe', 'huile', 'placard']],
    steps: ['Râpe pommes de terre, courgette et carottes. Sale, attends 5 min, puis presse très fort dans un torchon.', 'Mélange avec les œufs, la farine et l’emmental.', 'Chauffe l’huile à feu moyen, dépose des petits tas aplatis et cuis 4 à 5 min par face.', 'Mélange le yaourt avec un filet de citron, sel et poivre : c’est la sauce, à servir froide à côté.'],
    swaps: ['Yaourt → fromage blanc', 'Farine → flocons d’avoine mixés'],
    tip: 'Bien presser les légumes est ce qui rend les galettes croustillantes.',
  }),
  m('pdt-farcies', 'Pommes de terre farcies champignons & fromage', 'sun', {
    time: 40, prep: 15, level: 'facile', servings: 2, tags: ['réconfort', 'économique'], balance: PL,
    ingredients: [[800, 'g', 'pommes de terre', 'legumes'], [250, 'g', 'champignons', 'legumes'], [1, '', 'oignon', 'legumes'], [100, 'g', 'fromage frais nature', 'frais'], [100, 'g', 'emmental râpé', 'frais'], oil, [1, '', 'salade', 'legumes'], [1, 'c. à soupe', 'vinaigrette', 'placard']],
    steps: ['Pique les pommes de terre et cuis-les 10 à 12 min au micro-ondes à pleine puissance, en les retournant à mi-cuisson.', 'Fais dorer l’oignon et les champignons en petits dés 8 min dans l’huile.', 'Coupe les pommes de terre en deux, creuse-les et écrase la chair avec le fromage frais, les champignons et la moitié de l’emmental.', 'Remplis les peaux, couvre du reste d’emmental et fais gratiner 12 min au four à 210 °C. Sers avec la salade.'],
    swaps: ['Fromage frais → ricotta', 'Champignons → épinards et un œuf'],
  }),
  m('lasagnes-epinards-ricotta', 'Lasagnes épinards & ricotta', 'sage', {
    time: 70, prep: 30, level: 'élaboré', servings: 2, batch: true, tags: ['plaisir', 'réconfort', 'batch'], balance: PL,
    ingredients: [[150, 'g', 'feuilles de lasagnes', 'epicerie'], [300, 'g', 'épinards surgelés', 'surgeles'], [250, 'g', 'ricotta', 'frais'], [400, 'g', 'tomates concassées', 'epicerie'], [100, 'g', 'coulis de tomate', 'epicerie'], [1, '', 'œuf', 'proteines'], [1, '', 'mozzarella', 'frais'], [20, 'g', 'parmesan', 'frais'], [1, 'gousse', 'ail', 'legumes'], [1, 'c. à café', 'herbes de Provence', 'placard'], oilOlive],
    steps: ['Fais revenir l’ail 1 min dans l’huile, ajoute les tomates, le coulis et les herbes, et laisse mijoter 10 min.', 'Fais fondre les épinards à la poêle, puis presse-les bien : trop d’eau détremperait le plat.', 'Mélange la ricotta, l’œuf, les épinards et la moitié du parmesan. Sale, poivre.', 'Dans un plat, alterne sauce, feuilles et ricotta. Termine par la sauce, la mozzarella en morceaux et le reste de parmesan.', 'Cuis 35 à 40 min au four préchauffé à 190 °C, puis laisse reposer 10 min avant de couper.'],
    swaps: ['Épinards → courgettes poêlées', 'Sauce tomate → un reste de bolognaise'],
    tip: 'Prends un petit plat, pour deux vraies parts. La seconde se garde 3 jours au frigo ou se congèle.',
  }),
  m('pates-tomate-mozzarella', 'Pâtes à la tomate & mozzarella fondante', 'coral', {
    time: 20, prep: 5, level: 'rapide', servings: 1, tags: ['économique', 'réconfort'], balance: PL,
    ingredients: [[90, 'g', 'pâtes', 'epicerie'], [200, 'g', 'coulis de tomate', 'epicerie'], [0.5, '', 'mozzarella', 'frais'], [1, 'gousse', 'ail', 'legumes'], [10, 'g', 'parmesan', 'frais'], [1, 'c. à café', 'herbes de Provence', 'placard'], oilOlive],
    steps: ['Lance la cuisson des pâtes, une minute de moins que sur le paquet.', 'Fais blondir l’ail dans l’huile à feu doux, ajoute le coulis et les herbes, et laisse mijoter 8 min.', 'Mélange les pâtes à la sauce avec 2 c. à soupe d’eau de cuisson.', 'Ajoute la mozzarella en morceaux, couvre 2 min hors du feu et termine par le parmesan.'],
    swaps: ['Coulis → tomates concassées, 5 min de plus', 'Ajoute une boîte de lentilles pour plus de protéines'],
  }),
  m('couscous-legumes', 'Semoule, légumes épicés & pois chiches', 'sun', {
    time: 40, prep: 15, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique'], balance: PL,
    ingredients: [[150, 'g', 'semoule', 'epicerie'], [1, 'boîte (400 g)', 'pois chiches', 'epicerie'], [3, '', 'carottes', 'legumes'], [1, '', 'courgettes', 'legumes'], [1, '', 'oignon', 'legumes'], [400, 'g', 'tomates concassées', 'epicerie'], [2, 'c. à café', 'cumin & paprika', 'placard'], [1, '', 'cube de bouillon', 'placard'], [2, 'c. à soupe', 'huile d’olive', 'placard'], [2, '', 'œufs', 'proteines']],
    steps: ['Fais revenir l’oignon et les carottes en gros bâtons 5 min dans l’huile, avec les épices.', 'Ajoute les tomates, le bouillon et 350 ml d’eau. Couvre et laisse mijoter 12 min.', 'Ajoute les courgettes en tronçons et les pois chiches égouttés, puis cuis encore 12 min.', 'Verse 150 ml d’eau bouillante salée sur la semoule, couvre 5 min et égraine à la fourchette.', 'Cuis les œufs 8 min dans l’eau bouillante et écale-les. Sers la semoule avec les légumes et beaucoup de bouillon, un œuf par assiette.'],
    swaps: ['Cumin et paprika → ras el-hanout', 'Pois chiches → haricots blancs'],
    about: 'Inspiré du couscous de légumes, avec une semoule précuite et une cuisson courte. Le vrai couscous cuit à la vapeur, bien plus longtemps.',
  }),
  m('parmentier-lentilles', 'Parmentier de lentilles & carottes', 'coral', {
    time: 65, prep: 25, level: 'facile', servings: 2, batch: true, tags: ['batch', 'économique', 'réconfort'], balance: PL,
    ingredients: [[600, 'g', 'pommes de terre', 'legumes'], [140, 'g', 'lentilles vertes', 'epicerie'], [2, '', 'carottes', 'legumes'], [1, '', 'oignon', 'legumes'], [150, 'g', 'coulis de tomate', 'epicerie'], [100, 'ml', 'lait', 'frais'], [15, 'g', 'beurre', 'frais'], [60, 'g', 'emmental râpé', 'frais'], [1, '', 'cube de bouillon', 'placard'], [1, 'c. à café', 'herbes de Provence', 'placard'], oil],
    steps: ['Cuis les lentilles 25 min dans l’eau avec le bouillon, puis égoutte-les.', 'En parallèle, cuis les pommes de terre en morceaux 18 min dans l’eau salée, puis écrase-les avec le beurre et le lait chaud.', 'Fais revenir l’oignon et les carottes en petits dés 10 min, ajoute les lentilles, le coulis et les herbes, et laisse réduire 5 min.', 'Étale les lentilles dans un plat, couvre de purée et d’emmental.', 'Fais gratiner 15 min au four à 210 °C.'],
    swaps: ['Lentilles sèches → 2 boîtes de lentilles, sans la première étape', 'Avec 200 g de viande hachée, c’est un hachis parmentier'],
    tip: 'Se garde 3 jours au frigo et se congèle en parts.',
  }),
  m('haricots-blancs-gratines', 'Haricots blancs mijotés à la tomate, gratinés', 'coral', {
    time: 30, prep: 10, level: 'facile', servings: 2, batch: true, tags: ['économique', 'batch'], balance: PL,
    ingredients: [[2, 'boîtes (400 g)', 'haricots blancs', 'epicerie'], [400, 'g', 'tomates concassées', 'epicerie'], [2, '', 'carottes', 'legumes'], [1, '', 'oignon', 'legumes'], [2, 'gousses', 'ail', 'legumes'], [60, 'g', 'emmental râpé', 'frais'], [4, 'tranches', 'pain complet', 'pain'], [1, 'c. à café', 'herbes de Provence', 'placard'], oilOlive],
    steps: ['Fais revenir l’oignon et les carottes en petits dés 8 min dans l’huile. Ajoute l’ail et les herbes, 1 min.', 'Ajoute les tomates et les haricots rincés, puis laisse mijoter 15 min : la sauce doit napper.', 'Écrase une louche de haricots pour lier. Couvre de fromage, pose un couvercle et laisse fondre 3 min.', 'Sers avec le pain grillé.'],
    swaps: ['Emmental → parmesan', 'Ajoute des épinards à mi-cuisson'],
  }),
  m('croquettes-pdt', 'Croquettes de pommes de terre au fromage', 'sun', {
    time: 50, prep: 25, level: 'élaboré', servings: 2, tags: ['plaisir', 'réconfort'], balance: PL,
    ingredients: [[500, 'g', 'pommes de terre', 'legumes'], [2, '', 'œufs', 'proteines'], [80, 'g', 'emmental râpé', 'frais'], [20, 'g', 'farine', 'epicerie'], [50, 'g', 'chapelure', 'epicerie'], [300, 'g', 'haricots verts surgelés', 'surgeles'], [3, 'c. à soupe', 'huile', 'placard']],
    steps: ['Cuis les pommes de terre en morceaux 18 min dans l’eau salée, égoutte-les et laisse-les sécher 2 min dans la casserole chaude.', 'Écrase-les, laisse tiédir, puis mélange avec un œuf et l’emmental. Façonne 8 croquettes.', 'Passe-les dans la farine, le second œuf battu et la chapelure.', 'Fais-les dorer dans l’huile à feu moyen, 3 à 4 min par face.', 'Cuis les haricots verts 8 min dans l’eau bouillante salée et sers ensemble.'],
    swaps: ['Chapelure → panko, plus croustillant', 'Un reste de purée ferme convient très bien'],
  }),

  // ===================== CUISINE JAPONAISE =====================
  m('ramen-miso', 'Ramen au miso, champignons & œuf', 'coral', {
    cuisine: 'japon', time: 25, prep: 10, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL, opt: ['nori', 'sesame', 'wakame'],
    ingredients: [[90, 'g', 'nouilles de blé', 'asie'], [1, 'c. à café', 'wakamé', 'asie'], [1.5, 'c. à soupe', 'miso', 'asie'], [0.25, '', 'cube de bouillon', 'placard'], [2, '', 'œufs', 'proteines'], [100, 'g', 'champignons', 'legumes'], [80, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'carotte', 'legumes'], [1, 'gousse', 'ail', 'legumes'], [0.5, 'c. à café', 'gingembre', 'placard'], [2, 'c. à café', 'huile de sésame', 'asie'], [1, 'feuille', 'nori', 'asie'], [1, 'c. à café', 'sésame', 'asie']],
    steps: ['Plonge les œufs 7 min dans l’eau bouillante, passe-les sous l’eau froide et écale-les.', 'Dans l’huile de sésame, fais dorer les champignons 4 min, puis l’ail et le gingembre 30 secondes. Ajoute la carotte en fins bâtonnets, 400 ml d’eau et le bouillon. Laisse frémir 6 min avec les épinards, et le wakamé si tu en as.', 'Cuis les nouilles à part, le temps indiqué sur le paquet, et égoutte-les.', 'Hors du feu, délaye le miso dans une louche de bouillon, puis verse-le dans la casserole. Il ne doit plus bouillir.', 'Mets les nouilles dans un grand bol, verse le bouillon et pose les œufs coupés en deux. Nori et sésame si tu en as.'],
    swaps: ['Champignons → chou émincé', 'Œufs → dés de tofu'],
    tip: 'Le bouillon concentre le sel : tu peux en laisser une partie au fond du bol.',
    about: 'Version maison rapide. Un ramen de restaurant repose sur un bouillon mijoté des heures et une pâte de base, le tare. Ici le miso, l’ail et le gingembre jouent ce rôle.',
  }),
  m('ramen-poulet', 'Ramen au poulet & bouillon soja', 'sun', {
    cuisine: 'japon', time: 35, prep: 12, level: 'facile', servings: 1, tags: ['plaisir', 'réconfort'], balance: PL, opt: ['nori'],
    ingredients: [[90, 'g', 'nouilles de blé', 'asie'], [120, 'g', 'blanc de poulet', 'proteines'], [1, '', 'œuf', 'proteines'], [0.25, '', 'cube de bouillon', 'placard'], [1, 'c. à soupe', 'sauce soja', 'placard'], [1, 'c. à soupe', 'mirin', 'asie'], [1, 'gousse', 'ail', 'legumes'], [0.5, 'c. à café', 'gingembre', 'placard'], [80, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'carotte', 'legumes'], [1, 'c. à café', 'huile de sésame', 'asie'], [1, 'feuille', 'nori', 'asie']],
    steps: ['Mets le poulet dans 500 ml d’eau froide avec le bouillon, l’ail écrasé et le gingembre. Porte à frémissement et cuis 14 min à couvert : le centre doit être blanc.', 'Dans une autre casserole, cuis l’œuf 7 min dans l’eau bouillante, passe-le sous l’eau froide et écale-le.', 'Sors le poulet et tranche-le. Ajoute la carotte en fins bâtonnets et les épinards au bouillon, 5 min.', 'Cuis les nouilles à part et égoutte-les.', 'Au fond d’un grand bol, mélange sauce soja, mirin et huile de sésame. Verse le bouillon, ajoute nouilles, légumes, poulet et œuf.'],
    swaps: ['Poulet → un reste de poulet rôti, ajouté à la fin', 'Mirin → 1 c. à soupe d’eau et 1 c. à café de sucre'],
    about: 'Simplification d’un ramen shoyu : le bouillon est celui du poulet, sans os ni longue cuisson, et l’œuf n’est pas mariné.',
  }),
  m('yaki-udon', 'Udon sautés au chou & œufs (yaki udon)', 'sage', {
    cuisine: 'japon', time: 20, prep: 10, level: 'rapide', servings: 1, balance: PL, opt: ['sesame'],
    ingredients: [[1, 'portion', 'udon précuits', 'asie'], [2, '', 'œufs', 'proteines'], [150, 'g', 'chou blanc', 'legumes'], [1, '', 'carotte', 'legumes'], [80, 'g', 'champignons', 'legumes'], [1, 'c. à soupe', 'sauce soja', 'placard'], [1, 'c. à soupe', 'mirin', 'asie'], oil, [1, 'c. à café', 'sésame', 'asie']],
    steps: ['Réchauffe les udon 1 à 2 min dans l’eau bouillante, sépare-les doucement et égoutte.', 'Fais sauter le chou, la carotte et les champignons en lamelles 6 min à feu vif dans l’huile.', 'Pousse les légumes sur le côté et brouille les œufs dans la poêle.', 'Ajoute les udon, la sauce soja et le mirin. Fais sauter 2 min, jusqu’à ce que les nouilles brillent.'],
    swaps: ['Œufs → tofu ou un reste de poulet', 'Chou → courgette'],
    about: 'Yaki udon signifie « udon sautés ». Le plat se fait souvent avec du porc et des copeaux de bonite ; cette version est végétarienne.',
  }),
  m('yakisoba', 'Nouilles sautées façon yakisoba, chou & lardons', 'coral', {
    cuisine: 'japon', time: 20, prep: 10, level: 'rapide', servings: 1, balance: PL, opt: ['nori'],
    ingredients: [[90, 'g', 'nouilles de blé', 'asie'], [60, 'g', 'lardons', 'proteines'], [200, 'g', 'chou blanc', 'legumes'], [1, '', 'carotte', 'legumes'], [0.5, '', 'oignon', 'legumes'], [1, 'c. à soupe', 'ketchup', 'placard'], [2, 'c. à café', 'sauce soja', 'placard'], [1, 'c. à café', 'miel', 'placard'], [1, 'feuille', 'nori', 'asie']],
    steps: ['Cuis les nouilles une minute de moins que sur le paquet, rince-les à l’eau froide et égoutte.', 'Fais dorer les lardons 4 min à sec, puis ajoute oignon, carotte et chou émincés. Fais sauter 6 min à feu vif.', 'Mélange ketchup, sauce soja, miel et 1 c. à soupe d’eau.', 'Ajoute les nouilles et la sauce, et fais sauter 2 min. Termine par la nori émiettée si tu en as.'],
    swaps: ['Lardons → 2 œufs ou du tofu', 'La sauce → 2 c. à soupe de sauce yakisoba toute prête'],
    about: 'Au Japon, le yakisoba se fait avec de la poitrine de porc fraîche et une sauce proche de la Worcestershire. La sauce au ketchup et soja est une adaptation avec les produits du placard.',
  }),
  m('tamagodon', 'Bol de riz aux œufs & oignon (tamagodon)', 'sun', {
    cuisine: 'japon', time: 20, prep: 5, level: 'rapide', servings: 1, tags: ['économique', 'réconfort'], balance: PL, opt: ['nori'],
    ingredients: [[80, 'g', 'riz', 'epicerie'], [3, '', 'œufs', 'proteines'], [1, '', 'oignon', 'legumes'], [100, 'g', 'épinards surgelés', 'surgeles'], [0.5, 'c. à café', 'dashi', 'asie'], [1, 'c. à soupe', 'sauce soja', 'placard'], [1.5, 'c. à soupe', 'mirin', 'asie'], [1, 'feuille', 'nori', 'asie']],
    steps: ['Lance la cuisson du riz.', 'Dans une petite poêle, mets 100 ml d’eau, le dashi, la sauce soja, le mirin et l’oignon en fines lamelles. Laisse frémir 6 min avec les épinards.', 'Bats à peine les œufs, 5 ou 6 coups de fourchette, et verse-les en deux fois sur l’oignon.', 'Couvre et cuis 1 à 2 min à feu doux : les œufs doivent être pris mais tendres. Bien cuits, ils sont bons aussi.', 'Fais glisser le tout sur le riz, avec le jus.'],
    swaps: ['Dashi → un peu de bouillon de légumes, pour une version sans poisson', 'Avec 100 g de poulet, c’est un oyakodon'],
    about: 'Un classique familial japonais. Le dashi en poudre est en général à la bonite, donc au poisson.',
  }),
  m('oyakodon', 'Bol de riz poulet, œufs & oignon (oyakodon)', 'sun', {
    cuisine: 'japon', time: 25, prep: 8, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL, opt: ['nori'],
    ingredients: [[80, 'g', 'riz', 'epicerie'], [120, 'g', 'blanc de poulet', 'proteines'], [2, '', 'œufs', 'proteines'], [1, '', 'oignon', 'legumes'], [120, 'g', 'épinards surgelés', 'surgeles'], [0.5, 'c. à café', 'dashi', 'asie'], [1, 'c. à soupe', 'sauce soja', 'placard'], [1.5, 'c. à soupe', 'mirin', 'asie'], [1, 'feuille', 'nori', 'asie']],
    steps: ['Lance la cuisson du riz.', 'Dans une petite poêle, fais frémir 120 ml d’eau avec le dashi, la sauce soja, le mirin et l’oignon en lamelles, 4 min.', 'Ajoute le poulet en petits morceaux et cuis 6 à 7 min, avec les épinards, en les retournant : le centre doit être blanc.', 'Bats à peine les œufs, verse-les en deux fois, couvre et cuis 1 à 2 min à feu doux.', 'Fais glisser le tout sur le riz, avec le jus.'],
    swaps: ['Blanc → haut de cuisse désossé, plus moelleux et plus proche de l’original', 'Sans poulet, c’est un tamagodon'],
    about: 'Oyakodon veut dire « bol parent et enfant », pour le poulet et l’œuf. La méthode est la traditionnelle, avec un dashi en poudre et du blanc au lieu de la cuisse.',
  }),
  m('curry-japonais', 'Curry japonais aux légumes', 'coral', {
    cuisine: 'japon', time: 45, prep: 15, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch', 'plaisir'], balance: PL,
    ingredients: [[160, 'g', 'riz', 'epicerie'], [55, 'g', 'curry japonais', 'asie'], [300, 'g', 'pommes de terre', 'legumes'], [3, '', 'carottes', 'legumes'], [1, '', 'oignons', 'legumes'], [4, '', 'œufs', 'proteines'], [1, 'c. à soupe', 'huile', 'placard'], [200, 'g', 'épinards surgelés', 'surgeles']],
    steps: ['Fais bien dorer les oignons émincés 10 min dans l’huile.', 'Ajoute carottes et pommes de terre en morceaux, puis 450 ml d’eau. Couvre et cuis 18 min, avec les épinards les 5 dernières.', 'Pendant ce temps, cuis le riz, et les œufs 8 min dans l’eau bouillante.', 'Coupe le feu et fais fondre les morceaux de curry en remuant. Remets 5 min à feu doux : la sauce épaissit.', 'Sers avec le riz et deux œufs par personne.'],
    swaps: ['Œufs → tofu doré à la poêle', 'Avec 250 g de poulet en dés, ajouté avec les carottes'],
    tip: 'Encore meilleur le lendemain. Un reste allongé d’eau fait une sauce pour des udon.',
    about: 'C’est la façon courante de faire ce curry au Japon, avec un roux en tablette. Il contient souvent de la graisse animale ou du bouillon de viande : vérifie l’étiquette si tu veux un plat végétarien.',
  }),
  m('udon-curry', 'Udon au curry japonais, légumes & œuf', 'sun', {
    cuisine: 'japon', time: 25, prep: 8, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL,
    ingredients: [[1, 'portion', 'udon précuits', 'asie'], [25, 'g', 'curry japonais', 'asie'], [1, '', 'carotte', 'legumes'], [0.5, '', 'oignon', 'legumes'], [100, 'g', 'épinards surgelés', 'surgeles'], [2, '', 'œufs', 'proteines'], [1, 'c. à café', 'sauce soja', 'placard'], [1, 'c. à café', 'huile', 'placard']],
    steps: ['Cuis les œufs 7 min dans l’eau bouillante, passe-les sous l’eau froide et écale-les.', 'Fais revenir l’oignon et la carotte en fines tranches 5 min dans l’huile. Ajoute 350 ml d’eau et cuis 6 min, puis ajoute les épinards, 3 min.', 'Coupe le feu, fais fondre le curry en remuant, puis ajoute la sauce soja. Remets 2 min à feu doux.', 'Réchauffe les udon 1 à 2 min dans l’eau bouillante, égoutte-les et verse la sauce dessus. Pose les œufs.'],
    swaps: ['Curry en tablette → un reste de curry japonais allongé d’eau', 'Épinards → chou'],
    about: 'Le curry udon est un plat courant au Japon, souvent allongé de dashi et servi avec de la viande. Ici, version aux légumes. Vérifie l’étiquette du curry si tu veux un plat végétarien.',
  }),
  m('okonomiyaki', 'Galette de chou japonaise (okonomiyaki)', 'sage', {
    cuisine: 'japon', time: 25, prep: 10, level: 'facile', servings: 1, tags: ['économique', 'réconfort'], balance: PL, opt: ['dashi', 'nori'],
    ingredients: [[200, 'g', 'chou blanc', 'legumes'], [3, '', 'œufs', 'proteines'], [70, 'g', 'farine', 'epicerie'], [1, '', 'carotte', 'legumes'], [0.5, 'c. à café', 'dashi', 'asie'], [1, 'c. à soupe', 'huile', 'placard'], [1, 'c. à soupe', 'ketchup', 'placard'], [1, 'c. à café', 'sauce soja', 'placard'], [1, 'c. à café', 'miel', 'placard'], [1, 'feuille', 'nori', 'asie']],
    steps: ['Émince finement le chou et râpe la carotte.', 'Mélange la farine, 70 ml d’eau et le dashi, puis les œufs. Ajoute les légumes et mélange à peine.', 'Chauffe l’huile à feu moyen, verse le tout en une galette épaisse de 2 cm. Couvre et cuis 6 à 7 min.', 'Retourne avec une assiette et cuis encore 6 min : le centre doit être bien pris.', 'Mélange ketchup, sauce soja et miel, nappe la galette et émiette la nori.'],
    swaps: ['Chou blanc → chou pointu', 'Ajoute 40 g de lardons ou un reste de jambon dans la pâte'],
    about: 'Version simplifiée du style d’Osaka. La sauce maison remplace la sauce okonomiyaki. La mayonnaise japonaise, la bonite séchée et l’igname râpée de l’original ont été laissées de côté.',
  }),
  m('soupe-miso-complete', 'Grande soupe miso, tofu, légumes & riz', 'sun', {
    cuisine: 'japon', time: 30, prep: 12, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL, opt: ['wakame'],
    ingredients: [[70, 'g', 'riz', 'epicerie'], [125, 'g', 'tofu', 'frais'], [1.5, 'c. à soupe', 'miso', 'asie'], [1, 'c. à café', 'dashi', 'asie'], [150, 'g', 'pommes de terre', 'legumes'], [1, '', 'carotte', 'legumes'], [100, 'g', 'chou blanc', 'legumes'], [1, 'c. à café', 'huile de sésame', 'asie'], [1, 'c. à café', 'wakamé', 'asie']],
    steps: ['Lance la cuisson du riz.', 'Fais revenir carotte et pomme de terre en fines tranches 2 min dans l’huile de sésame.', 'Ajoute 450 ml d’eau, le dashi et le chou. Cuis 12 min à frémissement.', 'Ajoute le tofu en dés et le wakamé, 2 min.', 'Coupe le feu. Délaye le miso dans une louche de bouillon et reverse-le, sans refaire bouillir. Sers avec le bol de riz.'],
    swaps: ['Dashi → bouillon de légumes, pour une version sans poisson', 'Tofu → un œuf poché dans le bouillon'],
    tip: 'Le tofu entamé se garde 3 jours au frigo, couvert d’eau changée chaque jour.',
    about: 'Proche du tonjiru, une soupe miso très garnie, mais au tofu à la place du porc.',
  }),
  m('gyozas-maison', 'Gyozas maison au chou, tofu & champignons', 'sage', {
    cuisine: 'japon', time: 75, prep: 50, level: 'élaboré', servings: 2, tags: ['plaisir'], balance: PL,
    ingredients: [[200, 'g', 'farine', 'epicerie'], [200, 'g', 'tofu', 'frais'], [250, 'g', 'chou blanc', 'legumes'], [100, 'g', 'champignons', 'legumes'], [1, 'gousse', 'ail', 'legumes'], [1, 'c. à café', 'gingembre', 'placard'], [2, 'c. à soupe', 'sauce soja', 'placard'], [2, 'c. à café', 'huile de sésame', 'asie'], [1, 'c. à soupe', 'huile', 'placard'], [0.5, '', 'citron', 'legumes']],
    steps: ['Mélange la farine et 110 ml d’eau très chaude, pétris 5 min et laisse reposer 30 min sous un bol.', 'Hache le chou, sale-le, attends 10 min et presse-le. Fais dorer champignons hachés, ail et gingembre 5 min.', 'Mélange chou, champignons, tofu émietté, huile de sésame et la moitié de la sauce soja.', 'Divise la pâte en 24 boules, étale-les en disques fins, garnis d’une cuillerée, mouille le bord et plisse.', 'Fais dorer le dessous 2 min dans l’huile. Ajoute 80 ml d’eau, couvre et cuis 7 min, puis découvre pour que l’eau s’évapore et que le dessous croustille.', 'Sers avec le reste de sauce soja et le citron.'],
    swaps: ['La pâte → 24 galettes à gyoza toutes prêtes, au rayon frais ou surgelé des épiceries asiatiques', 'Tofu → un reste de poulet haché'],
    tip: 'Congèle-les crus, à plat. Ils cuisent sans décongélation, 3 min de plus.',
    about: 'Les gyozas japonais sont le plus souvent au porc et au chou. La garniture au tofu est une version végétarienne.',
  }),
  m('onigiri-thon', 'Onigiri au thon, carottes râpées', 'plum', {
    cuisine: 'japon', time: 40, prep: 15, level: 'facile', servings: 1, tags: ['à emporter', 'se mange froid'], balance: PL, opt: ['sesame'],
    ingredients: [[110, 'g', 'riz rond', 'epicerie'], [1, 'petite boîte', 'thon', 'epicerie'], [1, 'c. à soupe', 'fromage frais nature', 'frais'], [1, 'c. à café', 'sauce soja', 'placard'], [2, 'feuilles', 'nori', 'asie'], [2, '', 'carottes', 'legumes'], [1, 'c. à café', 'huile de sésame', 'asie'], [0.5, '', 'citron', 'legumes'], [1, 'c. à café', 'sésame', 'asie']],
    steps: ['Rince le riz, cuis-le 12 min à couvert dans 165 ml d’eau à feu doux, puis laisse gonfler 10 min hors du feu.', 'Mélange le thon égoutté, le fromage frais et la sauce soja.', 'Mouille et sale tes mains. Aplatis une poignée de riz tiède, mets une cuillerée de thon au centre, referme et presse en triangle. Fais-en trois.', 'Râpe les carottes et assaisonne-les avec l’huile de sésame, le citron et le sésame.', 'Entoure les onigiri de nori au moment de manger, pour qu’elle reste croquante.'],
    swaps: ['Thon → saumon cuit émietté', 'Riz rond → riz japonais, encore plus collant'],
    tip: 'À manger dans la journée. Pour les emporter, garde-les au frais.',
    about: 'Le thon mayonnaise est une garniture courante au Japon. Le fromage frais remplace ici la mayonnaise.',
  }),

  // ===================== AUTRES CUISINES D'ASIE =====================
  m('curry-rouge-coco', 'Curry rouge coco, tofu & légumes', 'coral', {
    cuisine: 'asie', time: 30, prep: 12, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch'], balance: PL,
    ingredients: [[160, 'g', 'riz', 'epicerie'], [200, 'g', 'tofu', 'frais'], [200, 'ml', 'lait de coco', 'epicerie'], [1.5, 'c. à soupe', 'pâte de curry rouge', 'asie'], [1, '', 'courgette', 'legumes'], [1, '', 'poivron', 'legumes'], [2, '', 'carottes', 'legumes'], [1, 'c. à soupe', 'sauce soja', 'placard'], [0.5, '', 'citron', 'legumes'], oil, [150, 'g', 'épinards surgelés', 'surgeles']],
    steps: ['Lance la cuisson du riz. Fais dorer le tofu en dés 6 min dans l’huile, puis réserve-le.', 'Dans la même poêle, fais revenir la pâte de curry 1 min avec 3 c. à soupe de lait de coco.', 'Ajoute le reste du lait de coco, 150 ml d’eau et les carottes en fines rondelles. Laisse frémir 6 min.', 'Ajoute la courgette, le poivron en lamelles et les épinards, 6 min.', 'Remets le tofu, ajoute la sauce soja et un filet de citron, puis sers avec le riz.'],
    swaps: ['Tofu → pois chiches ou poisson blanc', 'Pâte de curry → 2 c. à café de curry en poudre, avec ail et gingembre'],
    about: 'Inspiré des currys rouges thaïlandais. Sauce soja et citron remplacent la sauce de poisson et le citron vert, et les légumes sont ceux d’ici. La pâte de curry contient souvent de la crevette : vérifie l’étiquette pour un plat végétarien.',
  }),
  m('nouilles-cacahuete', 'Nouilles sauce cacahuète, épinards & œuf', 'sun', {
    cuisine: 'asie', time: 15, prep: 6, level: 'rapide', servings: 1, tags: ['économique'], balance: PL, opt: ['sesame', 'gochujang'],
    ingredients: [[90, 'g', 'nouilles de blé', 'asie'], [1.5, 'c. à soupe', 'beurre de cacahuète', 'epicerie'], [1, 'c. à soupe', 'sauce soja', 'placard'], [0.5, '', 'citron', 'legumes'], [1, 'gousse', 'ail', 'legumes'], [1, '', 'œuf', 'proteines'], [100, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'carotte', 'legumes'], [1, 'c. à café', 'gochujang', 'asie'], [1, 'c. à café', 'sésame', 'asie']],
    steps: ['Cuis l’œuf 7 min dans l’eau bouillante. Ajoute les nouilles et les épinards dans la même eau pour le temps indiqué sur le paquet.', 'Dans un grand bol, mélange beurre de cacahuète, sauce soja, citron, ail râpé et gochujang si tu en as.', 'Détends la sauce avec 4 c. à soupe d’eau de cuisson, une par une, jusqu’à ce qu’elle soit lisse.', 'Égoutte, mélange le tout avec la carotte râpée et pose l’œuf écalé.'],
    swaps: ['Nouilles → spaghettis fins', 'Gochujang → une pointe de piment ou de paprika'],
    about: 'Recette d’inspiration, proche des nouilles au sésame chinoises, avec du beurre de cacahuète. Ce n’est pas un plat traditionnel.',
  }),
  m('bibimbap', 'Bibimbap aux légumes & œufs', 'coral', {
    cuisine: 'coree', time: 35, prep: 18, level: 'facile', servings: 1, tags: ['plaisir'], balance: PL, opt: ['sesame'],
    ingredients: [[80, 'g', 'riz', 'epicerie'], [2, '', 'œufs', 'proteines'], [100, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'carotte', 'legumes'], [100, 'g', 'champignons', 'legumes'], [0.5, '', 'courgette', 'legumes'], [1, 'c. à soupe', 'gochujang', 'asie'], [1, 'c. à café', 'sauce soja', 'placard'], [2, 'c. à café', 'huile de sésame', 'asie'], oil, [1, 'c. à café', 'sésame', 'asie']],
    steps: ['Lance la cuisson du riz.', 'Fais sauter chaque légume à part, 3 à 4 min, avec un peu d’huile : carotte en bâtonnets, courgette en demi-lunes, champignons, puis épinards bien pressés.', 'Mélange gochujang, sauce soja, huile de sésame et 1 c. à soupe d’eau.', 'Fais cuire les œufs au plat.', 'Dispose les légumes sur le riz, pose les œufs, ajoute la sauce et mélange tout avant de manger.'],
    swaps: ['Œufs → tofu doré', 'Les légumes → ceux du frigo'],
    about: 'Bibimbap veut dire « riz mélangé » en coréen. L’original porte souvent du bœuf mariné et des pousses de soja ; les légumes changent selon les maisons.',
  }),

  // ===================== POISSON =====================
  m('maquereaux-pdt', 'Maquereaux, pommes de terre rôties & carottes', 'sun', {
    time: 45, prep: 10, level: 'facile', servings: 1, tags: ['économique'], balance: PL,
    ingredients: [[350, 'g', 'pommes de terre', 'legumes'], [2, '', 'carottes', 'legumes'], [1, 'boîte', 'maquereaux au naturel', 'epicerie'], [3, 'c. à soupe', 'yaourt nature', 'frais'], [1, 'c. à café', 'moutarde', 'placard'], [1, 'c. à café', 'herbes de Provence', 'placard'], [2, 'c. à café', 'huile', 'placard']],
    steps: ['Coupe pommes de terre et carottes en bâtons, mélange-les avec l’huile, les herbes, sel et poivre.', 'Cuis 30 à 35 min au four préchauffé à 210 °C, en remuant à mi-cuisson.', 'Mélange le yaourt et la moutarde : la sauce se sert froide, elle ne risque pas de trancher.', 'Égoutte les maquereaux, pose-les sur les légumes chauds et ajoute la sauce.'],
    swaps: ['Maquereaux → sardines', 'Yaourt → fromage blanc'],
  }),
  m('pates-sardines', 'Pâtes aux sardines & tomate', 'coral', {
    time: 20, prep: 6, level: 'rapide', servings: 1, tags: ['économique'], balance: PL,
    ingredients: [[90, 'g', 'pâtes', 'epicerie'], [1, 'boîte', 'sardines à l’huile', 'epicerie'], [200, 'g', 'tomates concassées', 'epicerie'], [0.5, '', 'oignon', 'legumes'], [1, 'gousse', 'ail', 'legumes'], [1, 'c. à soupe', 'chapelure', 'epicerie'], [0.25, '', 'citron', 'legumes']],
    steps: ['Lance la cuisson des pâtes. Fais blondir la chapelure 2 min à sec dans une poêle, puis réserve-la.', 'Avec 1 c. à café d’huile des sardines, fais revenir l’oignon 4 min, puis l’ail.', 'Ajoute les tomates et laisse mijoter 8 min.', 'Ajoute les sardines en gros morceaux et le citron, réchauffe 1 min, mélange aux pâtes et parsème de chapelure.'],
    swaps: ['Sardines → maquereaux ou thon', 'Chapelure → pain rassis émietté'],
    about: 'Clin d’œil aux pâtes aux sardines siciliennes, sans fenouil sauvage, raisins ni pignons.',
  }),
  m('parmentier-poisson', 'Parmentier de poisson, carottes & épinards', 'sage', {
    time: 60, prep: 25, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch'], balance: PL,
    ingredients: [[650, 'g', 'pommes de terre', 'legumes'], [300, 'g', 'poisson blanc surgelé', 'surgeles'], [2, '', 'carottes', 'legumes'], [200, 'g', 'épinards surgelés', 'surgeles'], [250, 'ml', 'lait', 'frais'], [1.5, 'c. à soupe', 'maïzena', 'placard'], [15, 'g', 'beurre', 'frais'], [50, 'g', 'emmental râpé', 'frais'], [0.5, '', 'citron', 'legumes']],
    steps: ['Cuis pommes de terre et carottes en petits morceaux 18 min dans l’eau salée. Écrase-les avec le beurre et 80 ml de lait.', 'Fais fondre les épinards et presse-les.', 'Délaye la fécule dans le reste de lait froid, chauffe en fouettant jusqu’à épaississement, puis ajoute le citron hors du feu.', 'Mets le poisson encore surgelé et les épinards dans un plat, nappe de sauce, couvre de purée et d’emmental.', 'Cuis 30 min au four à 200 °C : le poisson doit être opaque et se défaire.'],
    swaps: ['Poisson blanc → 2 boîtes de thon, avec 15 min de four', 'Épinards → courgettes'],
    tip: 'Se garde 2 jours au frigo.',
  }),
  m('colin-citron', 'Poisson blanc, sauce citron, riz & carottes', 'sun', {
    time: 30, prep: 10, level: 'facile', servings: 1, balance: PL,
    ingredients: [[150, 'g', 'poisson blanc surgelé', 'surgeles'], [80, 'g', 'riz', 'epicerie'], [2, '', 'carottes', 'legumes'], [100, 'ml', 'crème légère', 'frais'], [0.5, '', 'citron', 'legumes'], [1, 'c. à café', 'moutarde', 'placard'], [2, 'c. à café', 'huile', 'placard']],
    steps: ['Lance la cuisson du riz.', 'Fais revenir les carottes en fines rondelles 4 min dans l’huile, ajoute 100 ml d’eau, couvre et cuis 8 min.', 'Pose le poisson sur les carottes, couvre et cuis 8 à 10 min : il doit être opaque et se défaire à la fourchette.', 'Mélange la crème et la moutarde, verse-les autour et chauffe 2 min à feu doux.', 'Coupe le feu et ajoute le citron à la fin : bouilli avec la crème, il la ferait trancher.'],
    swaps: ['Crème → 60 g de ricotta délayée dans 3 c. à soupe d’eau chaude', 'Carottes → courgettes, 4 min suffisent'],
  }),
  m('saumon-epinards', 'Saumon, épinards crémeux & riz', 'coral', {
    time: 25, prep: 8, level: 'facile', servings: 1, tags: ['plaisir'], balance: PL,
    ingredients: [[125, 'g', 'pavé de saumon', 'proteines'], [80, 'g', 'riz', 'epicerie'], [200, 'g', 'épinards surgelés', 'surgeles'], [2, 'c. à soupe', 'fromage frais nature', 'frais'], [0.25, '', 'citron', 'legumes'], [1, 'c. à café', 'huile', 'placard']],
    steps: ['Lance la cuisson du riz.', 'Cuis le saumon côté peau 6 min dans l’huile à feu moyen, retourne-le et cuis encore 2 à 3 min. Réserve-le.', 'Dans la même poêle, fais fondre les épinards et laisse leur eau s’évaporer 6 min.', 'À feu doux, ajoute le fromage frais avec 2 c. à soupe d’eau et mélange jusqu’à ce que ce soit lisse.', 'Sers avec le riz et un filet de citron.'],
    swaps: ['Saumon frais → pavé surgelé, moins cher, décongelé la veille au frigo', 'Saumon → truite ou poisson blanc'],
  }),
  m('poisson-pane', 'Poisson pané maison, pommes de terre & haricots verts', 'sun', {
    time: 40, prep: 15, level: 'facile', servings: 2, tags: ['plaisir'], balance: PL,
    ingredients: [[300, 'g', 'poisson blanc surgelé', 'surgeles'], [600, 'g', 'pommes de terre', 'legumes'], [300, 'g', 'haricots verts surgelés', 'surgeles'], [1, '', 'œuf', 'proteines'], [30, 'g', 'farine', 'epicerie'], [60, 'g', 'chapelure', 'epicerie'], [2, 'c. à soupe', 'huile', 'placard'], [0.5, '', 'citron', 'legumes']],
    steps: ['La veille, laisse décongeler le poisson au frigo. Sèche-le bien.', 'Cuis les pommes de terre en morceaux 15 min dans l’eau bouillante salée. Ajoute les haricots verts les 8 dernières minutes.', 'Passe le poisson dans la farine, l’œuf battu, puis la chapelure.', 'Cuis-le dans l’huile à feu moyen, 3 à 4 min par face : doré dehors, opaque dedans.', 'Sers avec les légumes et le citron.'],
    swaps: ['Chapelure → panko ou corn-flakes écrasés', 'Haricots verts → carottes'],
  }),
  m('gratin-thon-pdt', 'Gratin de pommes de terre au thon & tomates', 'coral', {
    time: 50, prep: 15, level: 'facile', servings: 2, batch: true, tags: ['économique', 'réconfort', 'batch'], balance: PL,
    ingredients: [[650, 'g', 'pommes de terre', 'legumes'], [2, 'boîtes', 'thon', 'epicerie'], [3, '', 'tomates', 'legumes'], [1, '', 'oignon', 'legumes'], [200, 'ml', 'lait', 'frais'], [1, 'c. à soupe', 'maïzena', 'placard'], [60, 'g', 'emmental râpé', 'frais'], [1, 'c. à café', 'herbes de Provence', 'placard'], oil],
    steps: ['Cuis les pommes de terre en rondelles 10 min dans l’eau bouillante salée et égoutte.', 'Fais dorer l’oignon 5 min dans l’huile. Ajoute la fécule délayée dans le lait froid et remue jusqu’à épaississement.', 'Dans un plat, alterne pommes de terre, thon égoutté et rondelles de tomates. Verse la sauce, ajoute les herbes et l’emmental.', 'Cuis 25 min au four préchauffé à 200 °C.'],
    swaps: ['Thon → sardines ou maquereaux', 'Tomates → tomates concassées, bien égouttées'],
  }),

  // ===================== UN PEU DE JAMBON OU DE LARDONS =====================
  m('pates-lardons-champignons', 'Pâtes lardons, champignons & sauce cottage', 'plum', {
    time: 20, prep: 8, level: 'facile', servings: 1, tags: ['réconfort'], balance: PL,
    ingredients: [[90, 'g', 'pâtes', 'epicerie'], [50, 'g', 'lardons', 'proteines'], [250, 'g', 'champignons', 'legumes'], [100, 'g', 'cottage cheese', 'frais'], [1, 'gousse', 'ail', 'legumes'], [100, 'g', 'épinards surgelés', 'surgeles']],
    steps: ['Lance la cuisson des pâtes et garde un verre d’eau de cuisson.', 'Fais dorer les lardons à sec 4 min, ajoute les champignons émincés et cuis 7 min à feu vif. Ajoute les épinards et l’ail, 3 min.', 'Mixe le cottage avec 5 c. à soupe d’eau de cuisson, jusqu’à ce qu’il soit parfaitement lisse.', 'Hors du feu, mélange pâtes, garniture et sauce. Si elle épaissit, ajoute un peu d’eau, sans refaire bouillir.'],
    swaps: ['Cottage → ricotta, sans mixer', 'Lardons → sans, avec une pincée de paprika et du parmesan'],
    tip: 'Mixé, le cottage donne une vraie sauce, riche en protéines. Il grumelle s’il bout.',
  }),
  m('quiche-lardons', 'Quiche aux lardons & oignons, salade', 'sun', {
    time: 55, prep: 15, level: 'facile', servings: 3, batch: true, tags: ['plaisir', 'batch', 'à emporter'], balance: PL,
    ingredients: [[1, 'rouleau', 'pâte brisée', 'frais'], [100, 'g', 'lardons', 'proteines'], [2, '', 'oignons', 'legumes'], [4, '', 'œufs', 'proteines'], [250, 'ml', 'lait', 'frais'], [50, 'ml', 'crème légère', 'frais'], [40, 'g', 'emmental râpé', 'frais'], [1, '', 'salade', 'legumes'], [2, 'c. à soupe', 'vinaigrette', 'placard'], [3, '', 'tomates', 'legumes'], [3, '', 'carottes', 'legumes'], [3, 'tranches', 'pain complet', 'pain']],
    steps: ['Préchauffe le four à 190 °C. Fais dorer les lardons à sec, puis les oignons émincés 8 min dans la même poêle.', 'Étale la pâte dans un moule et pique le fond.', 'Fouette œufs, lait et crème. Poivre, sans saler : les lardons s’en chargent.', 'Répartis lardons, oignons et emmental, puis verse le mélange.', 'Cuis 35 min en bas du four, jusqu’à ce que le centre soit pris. Sers avec la salade, les tomates les carottes râpées et le pain.'],
    swaps: ['Lardons → dés de jambon', 'Crème → 300 ml de lait et 1 c. à soupe de fécule'],
    tip: 'Une tarte fait trois vrais repas. Se garde 3 jours au frigo et se congèle en parts.',
    about: 'Une quiche familiale. La quiche lorraine d’origine se fait sans fromage ni oignons.',
  }),
  m('coquillettes-jambon', 'Coquillettes crémeuses au jambon & haricots verts', 'coral', {
    time: 18, prep: 5, level: 'rapide', servings: 1, tags: ['réconfort', 'économique', 'plan B'], balance: PL,
    ingredients: [[90, 'g', 'coquillettes', 'epicerie'], [2, 'tranches', 'jambon', 'proteines'], [150, 'g', 'haricots verts surgelés', 'surgeles'], [100, 'ml', 'lait', 'frais'], [35, 'g', 'emmental râpé', 'frais'], [1, 'noisette', 'beurre', 'frais']],
    steps: ['Mets les coquillettes, les haricots verts, le lait et 250 ml d’eau dans une casserole. Sale peu.', 'Cuis 10 à 12 min à feu moyen en remuant souvent, jusqu’à ce que le liquide soit presque absorbé.', 'Hors du feu, ajoute le beurre et l’emmental, puis mélange : la sauce devient crémeuse.', 'Ajoute le jambon en lamelles.'],
    swaps: ['Jambon → blanc de poulet en tranches, ou un œuf', 'Haricots verts → épinards'],
    tip: 'L’amidon des pâtes fait la sauce : ni crème, ni eau à jeter.',
  }),
  m('wrap-chaud-poulet', 'Wraps chauds poulet, poivron & fromage', 'coral', {
    time: 18, prep: 8, level: 'rapide', servings: 1, tags: ['à emporter'], balance: PL,
    ingredients: [[2, '', 'grandes tortillas', 'pain'], [2, 'tranches', 'blanc de dinde', 'proteines'], [1, '', 'poivron', 'legumes'], [0.5, '', 'oignon', 'legumes'], [2, 'c. à soupe', 'fromage frais nature', 'frais'], [25, 'g', 'emmental râpé', 'frais'], [1, 'c. à café', 'paprika', 'placard'], [1, 'c. à café', 'huile', 'placard']],
    steps: ['Fais revenir le poivron et l’oignon en lamelles 8 min dans l’huile, avec le paprika.', 'Tartine les tortillas de fromage frais, ajoute le blanc de poulet ou de dinde en tranches, les légumes et l’emmental.', 'Roule en rentrant les côtés.', 'Fais dorer 2 min par face dans la poêle, la fermeture en dessous d’abord.'],
    swaps: ['Tranches → œufs brouillés ou haricots rouges', 'Poivron → courgette ou champignons'],
  }),
  m('gratin-pdt-jambon', 'Gratin pommes de terre, jambon & épinards', 'sage', {
    time: 60, prep: 20, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch'], balance: PL,
    ingredients: [[650, 'g', 'pommes de terre', 'legumes'], [4, 'tranches', 'jambon', 'proteines'], [300, 'g', 'épinards surgelés', 'surgeles'], [1, '', 'oignon', 'legumes'], [300, 'ml', 'lait', 'frais'], [1.5, 'c. à soupe', 'maïzena', 'placard'], [60, 'g', 'emmental râpé', 'frais'], oil],
    steps: ['Cuis les pommes de terre en rondelles 10 min dans l’eau bouillante salée et égoutte.', 'Fais revenir l’oignon 5 min dans l’huile, ajoute les épinards et laisse l’eau s’évaporer.', 'Délaye la fécule dans le lait froid, chauffe en fouettant jusqu’à épaississement, puis ajoute la moitié de l’emmental.', 'Alterne pommes de terre, épinards et jambon en morceaux, verse la sauce et couvre du reste de fromage.', 'Cuis 25 min au four préchauffé à 200 °C.'],
    swaps: ['Jambon → œufs durs en rondelles', 'Épinards → courgettes'],
  }),

  // ===================== VIANDE, DE TEMPS EN TEMPS =====================
  m('poulet-moutarde', 'Poulet moutarde, pommes de terre & carottes', 'sun', {
    time: 45, prep: 15, level: 'facile', servings: 2, batch: true, tags: ['réconfort', 'batch', 'plaisir'], balance: PL,
    ingredients: [[280, 'g', 'blanc de poulet', 'proteines'], [650, 'g', 'pommes de terre', 'legumes'], [4, '', 'carottes', 'legumes'], [1, '', 'oignon', 'legumes'], [2, 'c. à soupe', 'moutarde', 'placard'], [100, 'ml', 'crème légère', 'frais'], [0.5, '', 'cube de bouillon', 'placard'], [1, 'c. à soupe', 'huile', 'placard']],
    steps: ['Fais dorer le poulet en morceaux 5 min dans l’huile, puis réserve-le.', 'Fais revenir l’oignon 3 min, ajoute carottes et pommes de terre en petits morceaux, le bouillon et 350 ml d’eau. Couvre et cuis 18 min.', 'Remets le poulet et cuis encore 8 min : il doit être blanc à cœur.', 'À feu doux, ajoute la crème mélangée à la moutarde et chauffe 2 min sans faire bouillir.'],
    swaps: ['Blanc → cuisses, 35 min de cuisson, souvent moins chères', 'Crème → 60 g de fromage frais'],
  }),

  // ===================== GRANDES SALADES EN PLAT =====================
  m('grande-salade-oeufs', 'Grande salade œufs, jambon cru & mozzarella', 'sage', {
    time: 15, prep: 8, level: 'rapide', servings: 1, tags: ['été'], balance: ['proteines', 'legumes', 'feculents'],
    ingredients: [[2, 'poignées', 'salade verte', 'legumes'], [2, '', 'œufs', 'proteines'], [2, 'tranches', 'jambon cru', 'proteines'], [60, 'g', 'mozzarella', 'frais'], [1, '', 'tomate', 'legumes'], [2, 'tranches', 'pain aux graines', 'pain'], [1, 'c. à soupe', 'huile d’olive', 'placard'], [1, 'c. à soupe', 'crème balsamique', 'placard']],
    steps: ['Cuis les œufs 9 min dans l’eau bouillante, passe-les sous l’eau froide et écale-les.', 'Mets la salade dans un grand saladier, avec la tomate en morceaux.', 'Ajoute la mozzarella déchirée, le jambon cru et les œufs en quartiers.', 'Verse l’huile et la crème balsamique, et sers avec le pain grillé.'],
    swaps: ['Jambon cru → jambon blanc, blanc de dinde ou thon', 'Tomate → carotte râpée en hiver', 'Pain aux graines → pommes de terre tièdes'],
    tip: 'Encore faim ? Ajoute une troisième tranche de pain ou une poignée de pois chiches.',
  }),
  m('tomate-mozza-repas', 'Grande tomate-mozza & pain aux graines', 'coral', {
    time: 10, prep: 10, level: 'rapide', servings: 1, tags: ['été', 'plan B'], balance: ['proteines', 'legumes', 'feculents'], months: [5, 6, 7, 8, 9],
    ingredients: [[2, '', 'tomates', 'legumes'], [125, 'g', 'mozzarella', 'frais'], [80, 'g', 'haricots blancs', 'epicerie'], [2, 'tranches', 'pain aux graines', 'pain'], [2, 'c. à café', 'huile d’olive', 'placard'], [1, 'c. à soupe', 'crème balsamique', 'placard'], [1, 'pincée', 'origan', 'placard']],
    steps: ['Coupe les tomates et la mozzarella en tranches épaisses.', 'Rince les haricots blancs, égoutte-les et mélange-les avec l’huile et l’origan.', 'Alterne tomate et mozzarella sur une grande assiette, ajoute les haricots au milieu et la crème balsamique.', 'Sers avec le pain grillé, pour ne rien laisser dans l’assiette.'],
    swaps: ['Haricots blancs → pois chiches, ou une tranche de pain en plus', 'Tomates → tomates cerises, meilleures hors saison'],
    tip: 'Les haricots et le pain en font un vrai plat : la version tomate et mozzarella seules laisse souvent faim.',
    about: 'La tomate-mozzarella italienne se sert en entrée, sans haricots ni crème balsamique. Celle-ci est pensée comme un repas complet.',
  }),
];
