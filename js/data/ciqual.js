// Fabriqué par scripts/ciqual.py, ne pas modifier à la main.
// Table de composition nutritionnelle des aliments Ciqual, Anses (Licence Ouverte).
// Pour 100 g de partie comestible : [kcal, protéines, glucides, lipides, fibres, sucres, acides gras saturés, sel]
// en g ; null = non mesuré.
export const CIQUAL_META = { updated: '2026-12-27', url: 'https://ciqual.anses.fr/' };
export const CIQUAL = {
  'oeuf': [140, 12.8, 0.1, 9.8, 0, 0.1, 2.6, 0.31], // Oeuf cru
  'dinde': [108, 23.7, 0, 1.5, 0, 0, 0.3, 0.28], // Dinde, escalope crue
  'dinde-hachee': [108, 22.6, 0, 1.9, 0, 0, 0.5, 0.3], // Dinde, viande crue
  'poulet': [110, 23.4, 0, 1.5, 0, 0, 0.4, 0.11], // Poulet, filet sans peau cru
  'poulet-cuit': [141, 30.1, 0, 2, 0, 0, 0.6, 0.14], // Poulet, filet sans peau grillé/poêlé
  'blanc-dinde': [99.3, 20.9, 0, 1.7, 0.4, 0, 0.5, 1.9], // Jambon de dinde ou blanc de dinde en tranche
  'jambon': [113, 21, 0.8, 2.8, 0, 0.7, 1.1, 1.87], // Jambon cuit, supérieur
  'steak-hache': [215, 20.2, 0.5, 14.8, 0, 0, 6.9, 0.1], // Boeuf, steak haché 15% MG cru
  'lardons': [272, 16.7, 0.3, 22.6, 0.3, 0.3, 8, 2.63], // Lardon fumé, cru
  'banane': [87.6, 1.1, 19.7, 0, 2.7, 15.6, 0, 0], // Banane, chair sans peau, crue
  'pomme': [54, 0.2, 11.6, 0.2, 1.4, 10.6, 0.1, 0], // Pomme, chair et peau, crue
  'citron': [24.3, 0.2, 1.6, 0, 0, 0.8, 0, 0], // Citron, chair sans peau, sans pépins, cru
  'tomate': [17.5, 0.5, 3.4, 0, 1, 3, 0, 0], // Tomate ronde, crue
  'tomates-cerises': [31.8, 1.3, 5.6, 0, 1.2, 4.8, 0, 0], // Tomate cerise, crue
  'courgette': [16.7, 1.2, 1.8, 0.3, 1, 1.7, 0.1, 0.02], // Courgette, chair et peau, crue
  'champignons': [21, 2.1, 1.8, 0.4, 1, 1.6, 0.1, 0.1], // Champignon de Paris ou champignon de couche, cru
  'salade': [13.5, 1, 1.5, 0.1, 1.3, 0.8, 0, 0.05], // Salade verte, crue, sans assaisonnement
  'carotte': [30.2, 0.8, 5.2, 0, 2.9, 4.8, 0, 0.12], // Carotte, crue
  'concombre': [16.8, 0.7, 2.9, 0.1, 0.5, 1.7, 0, 0.01], // Concombre, chair et peau, cru
  'poivron': [22.6, 0.8, 3.5, 0.3, 1.5, 1.5, 0.1, 0.02], // Poivron, vert, jaune ou rouge, cru
  'oignon': [39, 1.1, 6.2, 0.6, 1.7, 4.8, 0.2, 0.1], // Oignon, cru
  'pomme-de-terre': [80, 2, 16.2, 0.1, 2.2, 0.8, 0, 0], // Pomme de terre, sans peau, crue
  'fromage-blanc': [75.7, 7.3, 3.9, 3.2, 0, 3.9, 2.1, 0.09], // Fromage blanc, nature, 2-3% MG
  'lait': [47.7, 3.5, 5, 1.6, 0, 5, 1, 0.09], // Lait demi-écrémé, UHT
  'beurre': [753, 0.6, 0.7, 83, 0, 0.7, 60, 0.04], // Beurre à 80% MG minimum, doux
  'parmesan': [411, 31.1, 1.1, 31, 0, 0, 20.6, 1.57], // Parmesan
  'mozzarella': [227, 16.5, 0.7, 17.7, 0, 0.7, 11.7, 0.6], // Mozzarella au lait de vache
  'gnocchis': [176, 4.7, 35, 1.4, 2.2, 3.2, 0.3, 1.18], // Gnocchi à la pomme de terre, à cuire
  'creme': [173, 3, 4.3, 16, 0, 4.2, 9.4, 0.15], // Crème 12 à 20% MG, légère, fluide, rayon frais
  'emmental': [368, 27.6, 0.6, 28.2, 0, 0, 18.1, 0.68], // Emmental ou emmenthal, râpé
  'cheddar': [399, 24.7, 1.2, 32.6, 0, 0.1, 20.1, 1.77], // Cheddar
  'chapelure': [365, 9.4, 74.3, 1.6, 5.4, 4.3, 0.5, 0.72], // Chapelure
  'pain-burger': [283, 8.2, 47.2, 4.9, 3.5, 6.5, 0.8, 1.13], // Pain pour burger ou hot dog (bun), préemballé
  'ketchup': [108, 1.2, 23.7, 0.2, 1.8, 21.1, 0, 2.35], // Ketchup, préemballé
  'pates': [364, 12, 72.7, 1.6, 2.9, 2.6, 0.3, 0.02], // Pâtes sèches, standard, crues
  'pates-completes': [353, 11.8, 67.6, 2.2, 6.1, 1.8, 0.4, 0.02], // Pâtes sèches, au blé complet, crues
  'petites-pates': [364, 12, 72.7, 1.6, 2.9, 2.6, 0.3, 0.02], // Pâtes sèches, standard, crues
  'riz': [350, 7, 77.5, 0.8, 1.5, 0.1, 0.2, 0.01], // Riz blanc, cru
  'riz-arborio': [350, 7, 77.5, 0.8, 1.5, 0.1, 0.2, 0.01], // Riz blanc, cru
  'avoine': [378, 16.9, 55.7, 6.9, 10.6, 1.2, 1.2, 0.01], // Avoine, crue
  'farine': [350, 9, 73.7, 1, 3.2, 1.5, 0.2, 0], // Farine de blé tendre ou froment T55 (pour pains)
  'coulis': [45.5, 2, 7.6, 0.2, 2.6, 5.5, 0.1, 0.88], // Tomate, coulis, appertisé (purée de tomates mi-réduite à 11%)
  'tomates-concassees': [21.8, 0.8, 3.1, 0.2, 1.9, 2.5, 0, 0.03], // Tomate, pelée, appertisée, au jus, non égouttée
  'thon': [143, 26.8, 0, 3.9, 0, 0, 1, 0.74], // Thon, au naturel, appertisé, égoutté
  'olives': [173, 1.4, 0, 17.2, 6.2, 0, 2.1, 1.77], // Olive noire, en saumure, égouttée
  'pois-chiches': [122, 6.7, 15, 2.7, 5.5, 0.5, 0.3, 0.54], // Pois chiche, appertisé, égoutté
  'haricots-rouges': [108, 8.3, 13, 1, 7, 1, 0.4, 0.68], // Haricot rouge, appertisé, égoutté
  'haricots-blancs': [85.5, 5.9, 10.9, 0.5, 7, 0.8, 0.1, 0.69], // Haricot blanc, appertisé, égoutté
  'mais': [105, 2.7, 18.3, 1.7, 3.1, 2.4, 0.3, 0.59], // Maïs doux, appertisé, égoutté
  'lait-coco': [199, 1.9, 4.3, 19.2, 0.8, 2.5, 17, 0.07], // Lait de coco
  'lentilles-corail': [328, 27.7, 44.9, 0.8, 15.4, 1.3, 0.1, 0], // Lentille corail, sèche
  'lentilles': [327, 25.1, 44.5, 1.8, 16.4, 1.1, 0.2, 0], // Lentille verte, sèche
  'chocolat': [591, 10.4, 26.9, 46.3, 12.8, 17.9, 28.7, 0.02], // Chocolat noir 70 % de cacao environ, de dégustation, tablette
  'amandes': [631, 21.4, 8.8, 52.5, 9.9, 4.6, 4, 0.05], // Amande, émondée, sans sel ajouté
  'beurre-cacahuete': [643, 22.2, 17.3, 51.4, 5, 10.5, 10.1, 1.07], // Beurre de cacahuète ou pâte d'arachide
  'legumes-surgeles': [65.1, 2.3, 5.7, 2.6, 4.7, 2.2, 0.8, 0.6], // Légumes, mélange surgelé, crus
  'epinards': [28, 3.3, 1, 0.5, 3, 0.8, 0, 0.14], // Epinard, haché ou purée ou en branches, surgelé, cru
  'haricots-verts': [33.1, 1.8, 4.8, 0.2, 2.6, 2.2, 0, 0.01], // Haricot vert, surgelé, cru
  'brocoli': [26.4, 2.8, 1.5, 0.4, 2.8, 1.2, 0.1, 0.05], // Brocoli, surgelé, cru
  'fruits-rouges': [47.9, 1.2, 5.8, 0.8, 4.3, 5.4, 0.1, 0], // Framboise, crue
  'pain-complet': [257, 7.3, 41.8, 4.1, 7.3, 5.6, 0.6, 1.07], // Pain de mie complet, préemballé
  'pain': [279, 7.1, 50.4, 4.4, 2.8, 6.1, 0.5, 1.07], // Pain de mie blanc, préemballé
  'tortilla': [320, 8, 53, 7.5, 2.9, 2.1, 1.4, 1.41], // Tortilla souple (à garnir), à base de blé
  'miel': [331, 0.7, 82.1, 0, 0, 81.1, 0, 0.01], // Miel
  'cacao': [387, 22.4, 11.6, 20.6, 29.5, 0.9, 12.4, 0.11], // Cacao, sans sucres ajoutés, poudre soluble
  'huile': [900, 0.2, 0, 100, 0, 0, 11.1, 0.03], // Huile de tournesol
  'huile-olive': [899, 0.2, 0, 99.9, 0, 0, 15.2, 0], // Huile d'olive vierge extra
  'sauce-soja': [39.9, 7.2, 1.7, 0, 0.9, 0, 0, 13.1], // Sauce soja, préemballée
  'vinaigrette': [475, 0.6, 2.9, 51, 0.8, 2.1, 5.5, 2.2], // Sauce vinaigrette (50 à 75% d'huile), préemballée
  'bouillon': [287, 9.7, 26, 16, 0, null, 7.8, 47.7], // Bouillon de légumes, déshydraté
  'sucre-roux': [393, 0.1, 98.1, 0, 0, 97, 0, 0.07], // Sucre roux
  'levure': [108, 0.1, 26.9, 0, 0.2, 0, 0, null], // Levure chimique ou poudre à lever
  'curry': [301, 14.5, 2.6, 14, 53.2, 2.6, 1.6, 0.13], // Curry, poudre
  'ail': [109, 5.3, 18.6, 0, 5.8, 1.2, 0, 0.02], // Ail, cru
  'chou': [35.2, 1.4, 4.6, 0.6, 3.5, 4.2, 0.3, 0.03], // Chou blanc, cru
  'fromage-frais': [225, 6.2, 3.3, 20.7, 0, 3.3, 13, 0.9], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
  'yaourt': [50.1, 3.8, 4.3, 1.7, 0, 4, 1.1, 0.1], // Yaourt ou lait fermenté, nature
  'maquereaux': [221, 18.8, 0, 16.2, 0, 0, 3.7, 0.86], // Maquereau, filet (grillé ou non), au naturel, appertisé, égoutté
  'sardines': [217, 23.3, 0.3, 13.7, 0, 0, 3.1, 0.88], // Sardine, à l'huile, appertisée, égouttée
  'poisson-blanc': [72.6, 16.3, 0.5, 0.6, 0, 0, 0, 0.48], // Lieu ou colin d'Alaska, cru
  'saumon-cru': [193, 20.5, 0, 12.4, 0, 0, 2.1, 0.16], // Saumon, élevage, cru
  'semoule': [366, 12.3, 72.7, 1.3, 4.5, 3.5, 0.3, 0.02], // Graine de couscous (semoule de blé dur précuite), à cuire
  'lasagnes-seches': [364, 12, 72.7, 1.6, 2.9, 2.6, 0.3, 0.02], // Pâtes sèches, standard, crues
  'pate-brisee': [392, 5.2, 42.7, 21.7, 1.7, 3, 11.3, 1.15], // Pâte brisée, matière grasse végétale, préemballée, crue
  'maizena': [365, 0.3, 90.4, 0.1, 0.9, 0, 0, 0.02], // Amidon de maïs ou fécule de maïs
  'moutarde': [151, 6.9, 4.3, 11.2, 0, 1.7, 1.1, 6.3], // Moutarde
  'gingembre': [335, 9, 58.3, 4.2, 14.1, 3.4, 2.6, 0.07], // Gingembre, poudre
  'herbes': [283, 11.5, 23.1, 7.2, 40.1, null, 1.9, 0.09], // Herbes de Provence, séchées
  'nouilles-seches': [371, 11.9, 71, 3, 4, 0.5, 1, 0.99], // Pâtes ou nouilles asiatiques sèches, au blé et aux oeufs, nature, crues
  'tofu': [147, 13.4, 2.9, 8.5, 0, 0.6, 1.4, 0.03], // Tofu nature, préemballé
  'miso': [188, 11.7, 18.1, 6, 5.4, 6.2, 1.1, 9.32], // Miso
  'nori': [257, 30.2, 11.7, 1.8, 36.8, 0, 0.5, 4.75], // Nori (Porphyra sp., Pyropia), séchée ou déshydratée
  'huile-sesame': [900, 0, 0, 100, 0, 0, 14.9, 0], // Huile de sésame
  'sesame': [620, 20.4, 10.3, 51, 11.6, 0.5, 7.9, 0.12], // Sésame, graine décortiquée
  'cafe': [5.8, 0.2, 1.4, 0, 0, 0, 0, 0.01], // Café, non instantané, sans sucres ajoutés, prêt à boire
  'sucre': [399, 0, 99.7, 0, 0, 99.7, 0, 0.01], // Sucre blanc
  'gaufre': [455, 6.2, 52.1, 24.1, 2.4, 26.9, 10.5, 0.75], // Gaufre moelleuse (type bruxelloise ou liégeoise), nature ou sucrée, préemballée
  'pain-graines': [269, 9.6, 46.9, 3.2, 5.2, 2.2, 0.5, 1.13], // Pain aux céréales et/ou graines
  'jambon-cru': [239, 25.9, 4.3, 13.2, 0, 0.8, 5.1, 5.67], // Jambon cru
  'compote': [56.4, 1.1, 11.6, 0.3, 1.7, 11.6, 0.1, 0], // Purée de pommes, type "compote sans sucres ajoutés", rayon ambiant
  'yaourt-fruits': [88.9, 3.2, 12.6, 2.4, 0.6, 11.6, 1.6, 0.1], // Yaourt ou lait fermenté, aux fruits, sucré
  'poire': [56.6, 0.4, 12.3, 0.3, 2.9, 9.8, 0.1, 0], // Poire, chair et peau, crue
  'orange': [42, 0.8, 8, 0, 2.7, 7.6, 0, 0], // Orange, chair sans peau, sans pépins, crue
  'clementine': [45.5, 0.8, 9.2, 0, 1.7, 8.6, 0, 0], // Clémentine ou mandarine, chair sans peau, sans pépins, crue
  'kiwi': [60.9, 0.9, 11, 0.6, 2.4, 8.9, 0.1, 0], // Kiwi, chair sans peau, avec pépins, cru
  'peche': [37.9, 0.9, 7.5, 0.2, 1.5, 6.8, 0, 0], // Pêche, chair et peau, sans noyau, crue
  'fraise': [35.1, 0.6, 6, 0, 3.8, 5.6, 0, 0], // Fraise, crue
  'poulet-cuisse': [116, 19.7, 0, 4.1, 0, 0, 1.1, 0.24], // Poulet, haut de cuisse, viande crue
  'boeuf-rumsteck': [118, 23.5, 0.4, 2.5, 0, 0, 0.8, 0.14], // Boeuf, rumsteck cru
  'steak-hache-5': [130, 21.9, 0.3, 4.6, 0, 0, 1.6, 0.1], // Boeuf, steak haché 5% MG cru
  'porc-filet': [123, 21.2, 0.4, 4.1, 0, 0, 1.7, 0.11], // Porc, filet mignon cru
  'crevettes-crues': [105, 23.4, 0.7, 0.9, 0, 0, 0.2, 0.6], // Crevette, surgelée, crue
  'patate-douce-crue': [81.2, 1.6, 17.1, 0.1, 3, 4.2, 0, 0.14], // Patate douce, crue
  'pak-choi': [14.6, 1.5, 1.2, 0.2, 1, 1.2, 0, 0.16], // Chou chinois pak choï ou pak choy (feuilles vertes ressemblant à des blettes), cru
  'avocat': [203, 1.6, 0, 20.6, 3.6, 0.4, 4.5, 0.01], // Avocat, chair sans peau, sans noyau, cru
  'ciboule': [30.8, 2.5, 2.9, 0.5, 2.5, 2.1, 0.1, 0.02], // Ciboule ou ciboulette, fraîche
  'pousses-soja': [28.3, 2.6, 3.4, 0, 1.7, 3.4, 0, 0.04], // Graine germée de haricot mungo ou pousse de "soja", crue
  'feta': [273, 15.4, 1.2, 22.6, 0, 0.8, 14.1, 2.51], // Fromage type feta, au lait de vache 100%
  'yaourt-grec': [103, 3, 3.7, 8.2, 0.1, 3.1, 5.3, 0.08], // Yaourt à la grecque nature
  'mayonnaise': [692, 1.3, 3.4, 74.5, 0.3, 1.2, 6.8, 1.4], // Mayonnaise (70% MG min.), préemballée
  'vinaigre': [22.5, 0, 0.9, 0.1, 0, 0, 0, 0.01], // Vinaigre
  'piment': [376, 12, 29.4, 17.3, 27.2, 10.3, 3.3, 0.07], // Poivre de Cayenne ou piment de Cayenne, poudre
  'ail-poudre': [346, 16.6, 63.7, 0.7, 9, 2.4, 0.2, 0.15], // Ail séché, poudre
  'oignon-poudre': [355, 8.9, 74.1, 0.5, 9.2, 37.4, 0.1, 0.05], // Oignon, séché
  'aubergine': [22.9, 1, 2.7, 0.2, 3, 2.7, 0, 0.01], // Aubergine, crue
  'quinoa': [358, 13.2, 58.1, 6.1, 7, null, 0.7, 0.01], // Quinoa, cru
  'cornichons': [16, 1.1, 0.8, 0, 1.5, 0.6, 0, 1.72], // Cornichon, au vinaigre
  'oignon-rouge': [35, 1.3, 5.6, 0.4, 2.5, 5.2, 0.1, 0], // Oignon rouge, cru
  'poireau': [30.4, 1.5, 4.5, 0.3, 1.8, 3.9, 0, 0.05], // Poireau, cru
  'citron-vert': [39.3, 1.1, 3.1, 0, 4.3, 2.1, 0, 0.01], // Citron vert ou lime, chair sans peau, sans pépins, cru
  'basilic': [35.2, 3.1, 3.4, 0.6, 1.6, 0.3, 0, 0.01], // Basilic, frais
  'menthe': [57.6, 3.5, 5.3, 0.8, 7.4, 5.3, 0.2, 0.08], // Menthe, fraîche
  'persil': [42.5, 3, 4.1, 0.6, 4.3, 0.8, 0.1, 0.59], // Persil, frais
  'aneth': [48.2, 3.9, 3.9, 1.1, 3.5, 1.2, 0.3, 0.15], // Aneth, frais
  'ciboulette': [30.8, 2.5, 2.9, 0.5, 2.5, 2.1, 0.1, 0.02], // Ciboule ou ciboulette, fraîche
  'mascarpone': [369, 6, 3.1, 37, 0, 3, 25.9, 0.13], // Mascarpone
  'granola': [450, 10, 61.2, 16.5, 6.7, 17.2, 2.6, 0.22], // Muesli croustillant aux fruits à coque et/ou graines uniquement, non enrichi en vitamines et minéraux
  'pesto': [370, 3.9, 6.6, 35.4, 2.5, 3.2, 4.4, 2.64], // Sauce pesto, préemballée
  'ananas-boite': [56, 0.2, 12.9, 0, 1.4, 12.8, null, 0], // Ananas au jus d'ananas, appertisé, égoutté
  'cacahuetes': [635, 22.9, 14.2, 50.8, 8.1, 4.2, 8.6, 1.26], // Cacahuète, grillée, salée
  'boudoirs': [366, 7.8, 74.5, 3.4, 2.9, 48.8, 1.2, 0.3], // Biscuit sec aux oeufs à la cuillère (cuiller) ou boudoir
  'petit-beurre': [450, 7.8, 73.4, 13.3, 2.5, 22, 8.6, 1.04], // Biscuit sec petit beurre
  'petits-pois-surgeles': [77.9, 5.9, 9.5, 0.4, 6.5, 3.8, 0.1, 0.18], // Petits pois, surgelés, crus
  'pita': [249, 7.5, 48.8, 1.5, 3.7, 2.5, 0.2, 1.2], // Pain pita
  'vinaigre-balsamique': [91.7, 0.7, 18, 0, 0.8, 18, 0, 0.07], // Vinaigre balsamique
  'sucre-vanille': [397, 0.1, 98.6, 0.3, 0.4, 97.2, 0.1, 0.01], // Sucre vanillé
  'nuoc-mam': [81.2, 9.3, 10.9, 0, 0.2, 8.3, 0, 22.2], // Sauce nuoc mâm ou sauce au poisson, préemballée
  'sauce-huitre': [50.7, 1.4, 10.6, 0.2, 0.3, 0, 0, 6.83], // Sauce d'huître, préemballée
  'paprika': [318, 14.1, 18.8, 12.9, 34.9, 10.3, 2.1, 0.17], // Paprika, poudre
  'cumin': [427, 17.8, 33.7, 22.3, 10.5, 2.2, 1.5, 0.42], // Cumin, graine
  'cannelle': [243, 4, 27.5, 1.2, 53.1, 2.2, 0.3, 0.03], // Cannelle, poudre
  'origan': [265, 9, 26.4, 4.3, 42.5, 4.1, 1.6, 0.06], // Origan, séché
  'sel': [0, 0, 0, 0, 0, 0, 0, 97.8], // Sel blanc alimentaire, non iodé, non fluoré (marin, ignigène ou gemme)
  'poivre': [331, 13.3, 39.9, 7.5, 25.3, 0.6, 2.9, 0.04], // Poivre noir, poudre
  'pates-cuites': [167, 6.1, 31.4, 1.1, 2.2, 0.9, 0.2, 0.05], // Pâtes sèches, standard, cuites, sans sel ajouté
  'pates-comp-cuites': [179, 7.3, 31.3, 1.4, 5.1, 0.9, 0.3, 0.06], // Pâtes sèches, au blé complet, cuites, sans sel ajouté
  'riz-cuit': [155, 3.1, 33.2, 0.7, 1.4, 0, 0.2, 0.04], // Riz blanc, cuit, sans sel ajouté
  'semoule-cuite': [164, 5.8, 31, 0.9, 2.8, 3.4, 0.2, 0.04], // Semoule ou graine de couscous, cuite, sans sel ajouté
  'quinoa-cuit': [149, 4.7, 27.9, 1.1, 3.8, 0.9, 0.1, 0.01], // Quinoa, bouilli/cuit à l'eau, sans sel ajouté
  'boulgour-cuit': [131, 4.3, 24.1, 1, 3.7, 0, 0.2, 0.03], // Boulgour de blé, cuit, sans sel ajouté
  'pdt-cuite': [81, 1.8, 16.8, 0.3, 1.8, 0.9, 0.1, 0.05], // Pomme de terre, bouillie/cuite à l'eau
  'patate-douce': [79.1, 1.7, 16.3, 0.1, 2.9, 6.1, 0, 0.08], // Patate douce, cuite
  'frites': [258, 3.3, 32.7, 11.9, 3.9, 0.6, 2.9, 0.07], // Frites de pommes de terre, surgelées, cuites en friteuse
  'puree': [117, 2, 11.3, 6.7, 1.8, 1.3, 3.7, 0.6], // Purée de pomme de terre, avec lait et beurre, salée
  'lentilles-cuites': [125, 10.1, 16.2, 0.6, 8.4, 0.2, 0.1, 0.01], // Lentille, bouillie/cuite à l'eau (aliment moyen)
  'chiches-cuits': [148, 8.3, 17.7, 3, 8.2, 0.3, 0.5, 0.03], // Pois chiche, bouilli/cuit à l'eau
  'rouges-cuits': [116, 9.6, 12.3, 0.6, 11.6, 0.5, 0.2, 0.02], // Haricot rouge, bouilli/cuit à l'eau
  'pain-blanc': [287, 8.3, 58.3, 1.4, 2.7, 2.3, 0.5, 1.25], // Pain blanc (par ex. : baguette, boule…)
  'biscotte': [394, 10, 73.2, 5.4, 4.3, 6.9, 1.3, 1.36], // Biscotte classique
  'galette-riz': [381, 8.4, 77.9, 3, 3.4, 0.6, 0.8, 0.22], // Galette de riz complet soufflé
  'croissant': [417, 6.6, 46.2, 22.1, 2.4, 7.5, 14, 1.19], // Croissant, sans précision (aliment moyen)
  'pain-choc': [423, 7.5, 45.4, 22.5, 3, 12.8, 14.7, 0.98], // Pain au chocolat, artisanal
  'brioche': [356, 8, 52.7, 12.1, 2.1, 14.5, 4.7, 0.98], // Brioche nature, préemballée
  'cereales': [402, 8, 73.2, 7.2, 6, 21.2, 2, 0.6], // Céréales pour petit déjeuner (aliment moyen)
  'muesli': [433, 8.9, 63.4, 14.3, 6.9, 19.4, 3.4, 0.44], // Muesli (aliment moyen)
  'fb-0': [48.4, 7.3, 4.2, 0, 0, 3.3, 0, 0.09], // Fromage blanc, nature, 0% MG
  'camembert': [280, 19.5, 0, 22.5, 0, 0, 15.8, 1.45], // Camembert, sans précision sur le type de lait (pasteurisé ou cru)
  'comte': [413, 27.8, 0, 33.8, 0, 0, 21.7, 0.84], // Comté
  'chevre': [285, 18.8, 0, 23.3, 0, 0, 16.2, 1.58], // Fromage de chèvre bûche
  'raclette': [342, 23.4, 0, 27.5, 0, 0, 18.5, 1.69], // Raclette (fromage)
  'fromage-tartiner': [225, 6.2, 3.3, 20.7, 0, 3.3, 13, 0.9], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
  'steak-5': [155, 25.5, 0, 5.8, 0, 0, 2.9, 0.16], // Boeuf, steak haché 5% MG cuit
  'steak-15': [239, 23.6, 0, 16.1, 0, 0, 5.9, 0.21], // Boeuf, steak haché 15% MG cuit
  'boeuf': [128, 27.6, 0, 1.9, 0, 0, 1, 0.16], // Boeuf, steak ou bifteck grillé/poêlé
  'porc': [163, 30.5, 0.7, 4.3, 0, 0, 1.3, 0.08], // Porc, rôti cuit
  'poulet-roti': [171, 24.8, 0, 8, 0, 0, 2.2, 0.26], // Poulet, cuisse, viande rôtie/cuite au four
  'nuggets': [247, 13.1, 18, 13.2, 1.7, 0.2, 2.4, 1.2], // Nuggets ou croquette panée de volaille, préemballé
  'cordon-bleu': [226, 14, 14.6, 12.2, 0.8, 2.2, 3.2, 1.73], // Cordon bleu de volaille, préemballé
  'saucisse': [286, 17.4, 1.2, 23.4, 0.2, 0.8, 9.6, 2.06], // Saucisse (aliment moyen)
  'merguez': [283, 19.8, 1.8, 21.8, 0, 1.6, 12, 2.33], // Merguez, boeuf et mouton, cuite
  'saucisson': [418, 24.2, 5.5, 33.1, 0.7, 2.5, 11.3, 4.75], // Saucisson sec
  'lardons-cuits': [277, 14.7, 4.8, 22.1, 0, 0.9, 8.2, 2.59], // Lardon fumé, cuit
  'saumon': [205, 23.2, 0.6, 12.2, 0, 0, 2.5, 0.13], // Saumon, cuit, sans précision (aliment moyen)
  'cabillaud': [100, 23.3, 0, 0.8, 0, 0, 0.2, 0.2], // Cabillaud, cuit, sans précision (aliment moyen)
  'crevettes': [91.3, 20.5, 0.2, 0.8, 0, 0, 0.2, 1.61], // Crevette, cuite
  'oeuf-dur': [134, 13.5, 0.5, 8.6, 0, 0.5, 3.2, 0.31], // Oeuf dur
  'oeuf-plat': [157, 14.6, 1.4, 10.4, 0, 0.3, 3.2, 0.42], // Oeuf au plat, sans matière grasse
  'omelette': [196, 13.8, 0.9, 15.3, 0, 0.3, 3.3, 0.6], // Omelette nature, faite maison
  'falafel': [211, 7.4, 17.7, 10.8, 6, 3.6, 1.3, 0.87], // Falafel ou boulette de pois-chiche et/ou fève, préemballé
  'houmous': [258, 8.1, 9, 19.9, 5.2, 1.7, 2, 1.08], // Houmous, préemballé
  'raisin': [71, 0.7, 16.3, 0.2, 1.1, 15.4, 0, 0], // Raisin cru (aliment moyen)
  'mangue': [71.1, 0.6, 14.3, 0, 1.6, 12.9, 0, 0], // Mangue, chair sans peau, sans noyau, crue
  'ananas': [51.6, 0.2, 11.7, 0, 1.2, 10.5, 0, 0], // Ananas, chair sans peau, cru
  'pasteque': [35.4, 0.7, 8.3, 0, 0.5, 7.9, 0, 0], // Pastèque, chair sans peau, sans pépins, crue
  'abricot-sec': [239, 2.9, 59.1, 0.5, 8.3, 34.3, 0.2, 0], // Abricot, dénoyauté, sec
  'datte': [287, 1.8, 64.7, 0.2, 7.3, 64.7, 0.1, 0.1], // Datte, chair et peau, sans noyau, sèche
  'legumes-cuits': [28.7, 1.7, 3.7, 0.3, 2.6, 2, 0.1, 0.11], // Légume cuit (aliment moyen)
  'hv-cuits': [27, 1.8, 3.4, 0, 3.2, 2.5, 0, 0], // Haricot vert, bouilli/cuit à l'eau
  'brocoli-cuit': [30, 3.2, 1.8, 0.6, 2.6, 1.1, 0.2, 0.04], // Brocoli, cuit (aliment moyen)
  'carotte-cuite': [33, 0.4, 6.2, 0.2, 3.4, 5.7, 0, 0.11], // Carotte, cuite (aliment moyen)
  'petits-pois': [61.4, 5.8, 4.7, 0.9, 5.8, 1.7, 0.2, 0.02], // Petits pois, cuits
  'ratatouille': [57.1, 1.2, 5, 3.1, 2, 3.9, 0.5, 0.94], // Ratatouille cuisinée, préemballée
  'soupe': [36.8, 0.8, 4.5, 1.4, 1.2, 1.6, 0.6, 0.63], // Soupe aux légumes variés, préemballée à réchauffer
  'pizza': [224, 8.6, 29.6, 7.4, 2.3, 3.4, 3.1, 1.14], // Pizza au fromage ou pizza margherita, préemballée
  'burger': [290, 13.7, 22.3, 15.8, 1.4, 3.9, 4.9, 1.23], // Cheeseburger, de restauration rapide
  'jambon-beurre': [254, 10.4, 38.8, 6, 1.4, 2.1, 2.7, 1.5], // Sandwich baguette, jambon beurre, vente à emporter
  'kebab': [232, 15.2, 17, 10.9, 2.3, 1.1, 4.3, 1.23], // Sandwich grec ou kebab, pita, crudités
  'quiche': [269, 8.4, 21.5, 16.4, 1.4, 2, 9.2, 1.01], // Quiche lorraine, préemballée
  'lasagnes': [134, 6.3, 13.5, 5.7, 1.9, 2.8, 2.5, 0.97], // Lasagnes ou canellonis à la viande (bolognaise), préemballés
  'sushi': [171, 6.7, 26.9, 3.7, 0.9, 4.9, 0.6, 0.55], // Sushi ou maki aux produits de la mer
  'couscous': [128, 7.6, 12.5, 4.7, 2.5, 2, 1.2, 0.78], // Couscous à la viande, préemballé
  'hachis': [138, 6, 9.4, 8.2, 1.4, 1.5, 4.7, 0.83], // Hachis parmentier à la viande, préemballé
  'crepe': [257, 6.3, 41.6, 6.8, 2.2, 19.1, 3.6, 0.52], // Crêpe, nature, préemballée, rayon frais
  'croque': [253, 10.6, 26.1, 11.4, 2, 2.8, 5.5, 1.58], // Croque-monsieur, préemballé
  'riz-cantonais': [164, 5.5, 23.6, 4.9, 1.7, 1.3, 0.8, 0.86], // Riz cantonais, préemballé
  'taboule': [179, 4.9, 23.7, 6.7, 2.5, 4.9, 0.7, 1], // Taboulé ou salade de semoule aux légumes, préemballé
  'salade-composee': [88, 4.1, 4.3, 5.3, 3.1, 2.9, 0.8, 0.41], // Salade composée à base de crudités et poulet, avec sauce, préemballée
  'wrap': [222, 9.6, 23.6, 9.2, 2.9, 2.2, 1.7, 1.18], // Wrap poulet crudités
  'nem': [216, 7.5, 22.4, 10, 2.8, 2.1, 1.8, 1.18], // Nem ou pâté impérial, préemballé, cuit (aliment moyen)
  'gratin-dauphinois': [113, 3.4, 14.5, 4.2, 1.5, 2.1, 2.7, 0.81], // Gratin dauphinois, préemballé
  'raviolis': [95.3, 4.2, 12.5, 2.8, 1.4, 2.2, 1.1, 0.96], // Ravioli au boeuf, sauce tomate, appertisé
  'nouilles': [164, 3.8, 21.1, 6.9, 1, null, 3.2, 0.23], // Nouilles asiatiques instantanées, aromatisées, cuites
  'confiture': [246, 0.2, 59.7, 0.3, 1.1, 56.8, 0, 0.01], // Confiture d'abricot (extra ou classique)
  'pate-tartiner': [549, 5, 57.9, 32.4, 3.2, 56.2, 9.2, 0.12], // Pâte à tartiner chocolat et noisette
  'biscuit': [433, 7.8, 67.8, 13.8, 3, 25, 3.5, 1.02], // Biscuit sec, sans précision
  'cookie': [493, 6.4, 61, 23.8, 4.3, 31.4, 11.4, 0.86], // Cookie au chocolat, préemballé
  'gateau-choc': [445, 5.9, 51, 24, 3.7, 28.6, 5.7, 0.42], // Gâteau au chocolat, préemballé
  'glace': [191, 2.5, 26.1, 8.4, 0, 21.9, 5.4, 0.12], // Glace ou crème glacée, en bac
  'chips': [532, 6, 51, 32.7, 4.7, 1.5, 2.9, 1.35], // Chips de pommes de terre nature ou aromatisées
  'choco-lait': [550, 7.5, 58.9, 30.8, 2.9, 56.3, 18.7, 0.2], // Chocolat au lait, tablette
  'noix': [709, 13.3, 6.9, 67.3, 6.7, 3, 6.5, 0], // Noix, cerneau, séchée
  'cajou': [632, 15.2, 26.7, 49.5, 3.9, 8, 10.5, 1.15], // Noix de cajou, grillée, salée
  'barre': [379, 5.5, 74.1, 7.1, 3.8, 29.6, 3.4, 0.63], // Barre céréalière aux fruits
  'tarte': [227, 2.5, 32.7, 8.8, 3.3, 20.7, 4.7, 0.31], // Tarte ou tartelette aux pommes
  'creme-dessert': [118, 2.9, 17.3, 4.1, 0.1, 14.4, 2.7, 0.16], // Crème dessert au café, rayon frais
  'creme-fraiche': [285, 2.3, 1.4, 29.9, 0, 1.4, 19.5, 0.07], // Crème 30% MG, épaisse, rayon frais
  'cafe-lait': [21.5, 1.4, 2.3, 0.8, 0, 2.3, 0.5, 0.06], // Café au lait, café crème ou cappuccino, instantané ou non, sans sucres ajoutés, prêt à boire
  'the': [0.4, 0.1, 0, 0, 0, 0, 0, 0], // Thé infusé, sans sucres ajoutés
  'jus-orange': [45.6, 0.6, 9.6, 0.1, 0.2, 9.6, 0, 0.01], // Jus d'orange, à base de concentré
  'jus-pomme': [48.9, 0.2, 11.4, 0.1, 0.2, 10.9, 0, 0.02], // Jus de pomme, pur jus
  'cola': [40.1, 0, 10, 0, 0, 10, 0, 0.01], // Cola, sucré
  'cola-zero': [1, 0, 0.2, 0, 0, 0, 0, 0.01], // Cola, sans sucres ajoutés, avec édulcorants
  'limonade': [33, 0, 8.2, 0, 0.1, 8.2, 0, 0], // Limonade, sucrée
  'biere': [39, 0.4, 3.1, 0, 0, 0.1, 0, 0], // Bière "coeur de marché" (4-5° alcool)
  'vin-rouge': [75.7, 0.2, 0, 0, 0, 0, 0, 0], // Vin rouge
  'vin-blanc': [55.3, 0.2, 0.2, 0, 0, 0.2, 0, 0.01], // Vin blanc sec
  'cidre': [36.5, 0.1, 3.7, 0, 0, 3.2, 0, 0.01], // Cidre (aliment moyen)
  'soja': [42.4, 3.2, 1.9, 2.1, 0.7, 0.5, 0.3, 0.05], // Boisson au soja, nature, non enrichie, préemballée
  'boisson-amande': [35.8, 1.1, 0.7, 3.2, 0, 0, 0.3, 0.05], // Boisson à l'amande, nature, sans sucres ajoutés, non enrichie, préemballée
  'choco-chaud': [65.9, 3.8, 9.5, 1.4, 0, 8.7, 0.8, 0.12], // Chocolat chaud, boisson instantanée, sucrée, prête à boire (reconstituée avec du lait demi-écrémé)
  'smoothie': [60.2, 0.6, 12.9, 0.3, 1.1, 11.7, 0.2, 0.01], // Smoothie, sans précision sur la teneur en fruits et les ingrédients autres que fruits
  'sirop': [252, 0.2, 62.5, 0, 0, 58.8, 0, 0.02], // Sirop à diluer, sucré
  'energisante': [40.9, 0.1, 10.2, 0, 0.1, 10.2, 0, 0.1], // Boisson énergisante, sucrée
};
// Référence de chaque ligne : [code Ciqual, nom officiel]
export const CIQUAL_REF = {
  'oeuf': [22000,"Oeuf cru"],
  'dinde': [36304,"Dinde, escalope crue"],
  'dinde-hachee': [36301,"Dinde, viande crue"],
  'poulet': [36017,"Poulet, filet sans peau cru"],
  'poulet-cuit': [36018,"Poulet, filet sans peau grillé/poêlé"],
  'blanc-dinde': [28964,"Jambon de dinde ou blanc de dinde en tranche"],
  'jambon': [28900,"Jambon cuit, supérieur"],
  'steak-hache': [6254,"Boeuf, steak haché 15% MG cru"],
  'lardons': [28720,"Lardon fumé, cru"],
  'banane': [13005,"Banane, chair sans peau, crue"],
  'pomme': [13039,"Pomme, chair et peau, crue"],
  'citron': [13009,"Citron, chair sans peau, sans pépins, cru"],
  'tomate': [20276,"Tomate ronde, crue"],
  'tomates-cerises': [20172,"Tomate cerise, crue"],
  'courgette': [20020,"Courgette, chair et peau, crue"],
  'champignons': [20056,"Champignon de Paris ou champignon de couche, cru"],
  'salade': [25604,"Salade verte, crue, sans assaisonnement"],
  'carotte': [20009,"Carotte, crue"],
  'concombre': [20019,"Concombre, chair et peau, cru"],
  'poivron': [20041,"Poivron, vert, jaune ou rouge, cru"],
  'oignon': [20034,"Oignon, cru"],
  'pomme-de-terre': [4008,"Pomme de terre, sans peau, crue"],
  'fromage-blanc': [19646,"Fromage blanc, nature, 2-3% MG"],
  'lait': [19041,"Lait demi-écrémé, UHT"],
  'beurre': [16400,"Beurre à 80% MG minimum, doux"],
  'parmesan': [12120,"Parmesan"],
  'mozzarella': [19590,"Mozzarella au lait de vache"],
  'gnocchis': [26264,"Gnocchi à la pomme de terre, à cuire"],
  'creme': [19436,"Crème 12 à 20% MG, légère, fluide, rayon frais"],
  'emmental': [12118,"Emmental ou emmenthal, râpé"],
  'cheddar': [12726,"Cheddar"],
  'chapelure': [7500,"Chapelure"],
  'pain-burger': [7259,"Pain pour burger ou hot dog (bun), préemballé"],
  'ketchup': [11008,"Ketchup, préemballé"],
  'pates': [9810,"Pâtes sèches, standard, crues"],
  'pates-completes': [9870,"Pâtes sèches, au blé complet, crues"],
  'petites-pates': [9810,"Pâtes sèches, standard, crues"],
  'riz': [9100,"Riz blanc, cru"],
  'riz-arborio': [9100,"Riz blanc, cru"],
  'avoine': [9310,"Avoine, crue"],
  'farine': [9436,"Farine de blé tendre ou froment T55 (pour pains)"],
  'coulis': [20260,"Tomate, coulis, appertisé (purée de tomates mi-réduite à 11%)"],
  'tomates-concassees': [20137,"Tomate, pelée, appertisée, au jus, non égouttée"],
  'thon': [26039,"Thon, au naturel, appertisé, égoutté"],
  'olives': [13032,"Olive noire, en saumure, égouttée"],
  'pois-chiches': [20532,"Pois chiche, appertisé, égoutté"],
  'haricots-rouges': [20524,"Haricot rouge, appertisé, égoutté"],
  'haricots-blancs': [20511,"Haricot blanc, appertisé, égoutté"],
  'mais': [20066,"Maïs doux, appertisé, égoutté"],
  'lait-coco': [18041,"Lait de coco"],
  'lentilles-corail': [20535,"Lentille corail, sèche"],
  'lentilles': [20585,"Lentille verte, sèche"],
  'chocolat': [31074,"Chocolat noir 70 % de cacao environ, de dégustation, tablette"],
  'amandes': [15041,"Amande, émondée, sans sel ajouté"],
  'beurre-cacahuete': [15202,"Beurre de cacahuète ou pâte d'arachide"],
  'legumes-surgeles': [20101,"Légumes, mélange surgelé, crus"],
  'epinards': [20083,"Epinard, haché ou purée ou en branches, surgelé, cru"],
  'haricots-verts': [20070,"Haricot vert, surgelé, cru"],
  'brocoli': [20204,"Brocoli, surgelé, cru"],
  'fruits-rouges': [13015,"Framboise, crue"],
  'pain-complet': [7111,"Pain de mie complet, préemballé"],
  'pain': [7200,"Pain de mie blanc, préemballé"],
  'tortilla': [7815,"Tortilla souple (à garnir), à base de blé"],
  'miel': [31008,"Miel"],
  'cacao': [18100,"Cacao, sans sucres ajoutés, poudre soluble"],
  'huile': [17440,"Huile de tournesol"],
  'huile-olive': [17270,"Huile d'olive vierge extra"],
  'sauce-soja': [11104,"Sauce soja, préemballée"],
  'vinaigrette': [11110,"Sauce vinaigrette (50 à 75% d'huile), préemballée"],
  'bouillon': [11041,"Bouillon de légumes, déshydraté"],
  'sucre-roux': [31017,"Sucre roux"],
  'levure': [11046,"Levure chimique ou poudre à lever"],
  'curry': [11005,"Curry, poudre"],
  'ail': [11000,"Ail, cru"],
  'chou': [20116,"Chou blanc, cru"],
  'fromage-frais': [12068,"Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse"],
  'yaourt': [19593,"Yaourt ou lait fermenté, nature"],
  'maquereaux': [26123,"Maquereau, filet (grillé ou non), au naturel, appertisé, égoutté"],
  'sardines': [26034,"Sardine, à l'huile, appertisée, égouttée"],
  'poisson-blanc': [26006,"Lieu ou colin d'Alaska, cru"],
  'saumon-cru': [26036,"Saumon, élevage, cru"],
  'semoule': [9681,"Graine de couscous (semoule de blé dur précuite), à cuire"],
  'lasagnes-seches': [9810,"Pâtes sèches, standard, crues"],
  'pate-brisee': [23410,"Pâte brisée, matière grasse végétale, préemballée, crue"],
  'maizena': [9510,"Amidon de maïs ou fécule de maïs"],
  'moutarde': [11013,"Moutarde"],
  'gingembre': [11006,"Gingembre, poudre"],
  'herbes': [11060,"Herbes de Provence, séchées"],
  'nouilles-seches': [9863,"Pâtes ou nouilles asiatiques sèches, au blé et aux oeufs, nature, crues"],
  'tofu': [20904,"Tofu nature, préemballé"],
  'miso': [20916,"Miso"],
  'nori': [20987,"Nori (Porphyra sp., Pyropia), séchée ou déshydratée"],
  'huile-sesame': [17400,"Huile de sésame"],
  'sesame': [15035,"Sésame, graine décortiquée"],
  'cafe': [18004,"Café, non instantané, sans sucres ajoutés, prêt à boire"],
  'sucre': [31016,"Sucre blanc"],
  'gaufre': [23851,"Gaufre moelleuse (type bruxelloise ou liégeoise), nature ou sucrée, préemballée"],
  'pain-graines': [7255,"Pain aux céréales et/ou graines"],
  'jambon-cru': [28800,"Jambon cru"],
  'compote': [13187,"Purée de pommes, type \"compote sans sucres ajoutés\", rayon ambiant"],
  'yaourt-fruits': [19587,"Yaourt ou lait fermenté, aux fruits, sucré"],
  'poire': [13037,"Poire, chair et peau, crue"],
  'orange': [13034,"Orange, chair sans peau, sans pépins, crue"],
  'clementine': [13024,"Clémentine ou mandarine, chair sans peau, sans pépins, crue"],
  'kiwi': [13021,"Kiwi, chair sans peau, avec pépins, cru"],
  'peche': [13043,"Pêche, chair et peau, sans noyau, crue"],
  'fraise': [13014,"Fraise, crue"],
  'poulet-cuisse': [36019,"Poulet, haut de cuisse, viande crue"],
  'boeuf-rumsteck': [6206,"Boeuf, rumsteck cru"],
  'steak-hache-5': [6250,"Boeuf, steak haché 5% MG cru"],
  'porc-filet': [28204,"Porc, filet mignon cru"],
  'crevettes-crues': [10038,"Crevette, surgelée, crue"],
  'patate-douce-crue': [4101,"Patate douce, crue"],
  'pak-choi': [20340,"Chou chinois pak choï ou pak choy (feuilles vertes ressemblant à des blettes), cru"],
  'avocat': [13004,"Avocat, chair sans peau, sans noyau, cru"],
  'ciboule': [11003,"Ciboule ou ciboulette, fraîche"],
  'pousses-soja': [20183,"Graine germée de haricot mungo ou pousse de \"soja\", crue"],
  'feta': [12060,"Fromage type feta, au lait de vache 100%"],
  'yaourt-grec': [19860,"Yaourt à la grecque nature"],
  'mayonnaise': [11054,"Mayonnaise (70% MG min.), préemballée"],
  'vinaigre': [11018,"Vinaigre"],
  'piment': [11088,"Poivre de Cayenne ou piment de Cayenne, poudre"],
  'ail-poudre': [11023,"Ail séché, poudre"],
  'oignon-poudre': [20180,"Oignon, séché"],
  'aubergine': [20053,"Aubergine, crue"],
  'quinoa': [9340,"Quinoa, cru"],
  'cornichons': [11004,"Cornichon, au vinaigre"],
  'oignon-rouge': [20238,"Oignon rouge, cru"],
  'poireau': [20039,"Poireau, cru"],
  'citron-vert': [13067,"Citron vert ou lime, chair sans peau, sans pépins, cru"],
  'basilic': [11033,"Basilic, frais"],
  'menthe': [11027,"Menthe, fraîche"],
  'persil': [11014,"Persil, frais"],
  'aneth': [11093,"Aneth, frais"],
  'ciboulette': [11003,"Ciboule ou ciboulette, fraîche"],
  'mascarpone': [19584,"Mascarpone"],
  'granola': [32145,"Muesli croustillant aux fruits à coque et/ou graines uniquement, non enrichi en vitamines et minéraux"],
  'pesto': [11179,"Sauce pesto, préemballée"],
  'ananas-boite': [13716,"Ananas au jus d'ananas, appertisé, égoutté"],
  'cacahuetes': [15002,"Cacahuète, grillée, salée"],
  'boudoirs': [24430,"Biscuit sec aux oeufs à la cuillère (cuiller) ou boudoir"],
  'petit-beurre': [24015,"Biscuit sec petit beurre"],
  'petits-pois-surgeles': [20084,"Petits pois, surgelés, crus"],
  'pita': [7180,"Pain pita"],
  'vinaigre-balsamique': [11091,"Vinaigre balsamique"],
  'sucre-vanille': [31044,"Sucre vanillé"],
  'nuoc-mam': [11194,"Sauce nuoc mâm ou sauce au poisson, préemballée"],
  'sauce-huitre': [11223,"Sauce d'huître, préemballée"],
  'paprika': [11049,"Paprika, poudre"],
  'cumin': [11042,"Cumin, graine"],
  'cannelle': [11025,"Cannelle, poudre"],
  'origan': [11035,"Origan, séché"],
  'sel': [11017,"Sel blanc alimentaire, non iodé, non fluoré (marin, ignigène ou gemme)"],
  'poivre': [11015,"Poivre noir, poudre"],
  'pates-cuites': [9811,"Pâtes sèches, standard, cuites, sans sel ajouté"],
  'pates-comp-cuites': [9871,"Pâtes sèches, au blé complet, cuites, sans sel ajouté"],
  'riz-cuit': [9104,"Riz blanc, cuit, sans sel ajouté"],
  'semoule-cuite': [9683,"Semoule ou graine de couscous, cuite, sans sel ajouté"],
  'quinoa-cuit': [9341,"Quinoa, bouilli/cuit à l'eau, sans sel ajouté"],
  'boulgour-cuit': [9691,"Boulgour de blé, cuit, sans sel ajouté"],
  'pdt-cuite': [4003,"Pomme de terre, bouillie/cuite à l'eau"],
  'patate-douce': [4102,"Patate douce, cuite"],
  'frites': [4032,"Frites de pommes de terre, surgelées, cuites en friteuse"],
  'puree': [4040,"Purée de pomme de terre, avec lait et beurre, salée"],
  'lentilles-cuites': [20360,"Lentille, bouillie/cuite à l'eau (aliment moyen)"],
  'chiches-cuits': [20507,"Pois chiche, bouilli/cuit à l'eau"],
  'rouges-cuits': [20503,"Haricot rouge, bouilli/cuit à l'eau"],
  'pain-blanc': [7001,"Pain blanc (par ex. : baguette, boule…)"],
  'biscotte': [7300,"Biscotte classique"],
  'galette-riz': [7352,"Galette de riz complet soufflé"],
  'croissant': [7603,"Croissant, sans précision (aliment moyen)"],
  'pain-choc': [7730,"Pain au chocolat, artisanal"],
  'brioche': [7740,"Brioche nature, préemballée"],
  'cereales': [32003,"Céréales pour petit déjeuner (aliment moyen)"],
  'muesli': [32004,"Muesli (aliment moyen)"],
  'fb-0': [19644,"Fromage blanc, nature, 0% MG"],
  'camembert': [12001,"Camembert, sans précision sur le type de lait (pasteurisé ou cru)"],
  'comte': [12110,"Comté"],
  'chevre': [12812,"Fromage de chèvre bûche"],
  'raclette': [12749,"Raclette (fromage)"],
  'fromage-tartiner': [12068,"Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse"],
  'steak-5': [6251,"Boeuf, steak haché 5% MG cuit"],
  'steak-15': [6255,"Boeuf, steak haché 15% MG cuit"],
  'boeuf': [6200,"Boeuf, steak ou bifteck grillé/poêlé"],
  'porc': [28301,"Porc, rôti cuit"],
  'poulet-roti': [36006,"Poulet, cuisse, viande rôtie/cuite au four"],
  'nuggets': [25512,"Nuggets ou croquette panée de volaille, préemballé"],
  'cordon-bleu': [25089,"Cordon bleu de volaille, préemballé"],
  'saucisse': [30780,"Saucisse (aliment moyen)"],
  'merguez': [30155,"Merguez, boeuf et mouton, cuite"],
  'saucisson': [30300,"Saucisson sec"],
  'lardons-cuits': [28725,"Lardon fumé, cuit"],
  'saumon': [25996,"Saumon, cuit, sans précision (aliment moyen)"],
  'cabillaud': [25997,"Cabillaud, cuit, sans précision (aliment moyen)"],
  'crevettes': [10007,"Crevette, cuite"],
  'oeuf-dur': [22010,"Oeuf dur"],
  'oeuf-plat': [22505,"Oeuf au plat, sans matière grasse"],
  'omelette': [22500,"Omelette nature, faite maison"],
  'falafel': [25590,"Falafel ou boulette de pois-chiche et/ou fève, préemballé"],
  'houmous': [25621,"Houmous, préemballé"],
  'raisin': [13395,"Raisin cru (aliment moyen)"],
  'mangue': [13025,"Mangue, chair sans peau, sans noyau, crue"],
  'ananas': [13002,"Ananas, chair sans peau, cru"],
  'pasteque': [13036,"Pastèque, chair sans peau, sans pépins, crue"],
  'abricot-sec': [13001,"Abricot, dénoyauté, sec"],
  'datte': [13011,"Datte, chair et peau, sans noyau, sèche"],
  'legumes-cuits': [20499,"Légume cuit (aliment moyen)"],
  'hv-cuits': [20320,"Haricot vert, bouilli/cuit à l'eau"],
  'brocoli-cuit': [20351,"Brocoli, cuit (aliment moyen)"],
  'carotte-cuite': [20353,"Carotte, cuite (aliment moyen)"],
  'petits-pois': [20037,"Petits pois, cuits"],
  'ratatouille': [25018,"Ratatouille cuisinée, préemballée"],
  'soupe': [25903,"Soupe aux légumes variés, préemballée à réchauffer"],
  'pizza': [25404,"Pizza au fromage ou pizza margherita, préemballée"],
  'burger': [25414,"Cheeseburger, de restauration rapide"],
  'jambon-beurre': [25633,"Sandwich baguette, jambon beurre, vente à emporter"],
  'kebab': [25428,"Sandwich grec ou kebab, pita, crudités"],
  'quiche': [25405,"Quiche lorraine, préemballée"],
  'lasagnes': [25081,"Lasagnes ou canellonis à la viande (bolognaise), préemballés"],
  'sushi': [25456,"Sushi ou maki aux produits de la mer"],
  'couscous': [25152,"Couscous à la viande, préemballé"],
  'hachis': [25009,"Hachis parmentier à la viande, préemballé"],
  'crepe': [23799,"Crêpe, nature, préemballée, rayon frais"],
  'croque': [25547,"Croque-monsieur, préemballé"],
  'riz-cantonais': [25088,"Riz cantonais, préemballé"],
  'taboule': [25608,"Taboulé ou salade de semoule aux légumes, préemballé"],
  'salade-composee': [25670,"Salade composée à base de crudités et poulet, avec sauce, préemballée"],
  'wrap': [25647,"Wrap poulet crudités"],
  'nem': [25674,"Nem ou pâté impérial, préemballé, cuit (aliment moyen)"],
  'gratin-dauphinois': [25056,"Gratin dauphinois, préemballé"],
  'raviolis': [25019,"Ravioli au boeuf, sauce tomate, appertisé"],
  'nouilles': [25243,"Nouilles asiatiques instantanées, aromatisées, cuites"],
  'confiture': [31037,"Confiture d'abricot (extra ou classique)"],
  'pate-tartiner': [31032,"Pâte à tartiner chocolat et noisette"],
  'biscuit': [24000,"Biscuit sec, sans précision"],
  'cookie': [24684,"Cookie au chocolat, préemballé"],
  'gateau-choc': [23585,"Gâteau au chocolat, préemballé"],
  'glace': [39515,"Glace ou crème glacée, en bac"],
  'chips': [4004,"Chips de pommes de terre nature ou aromatisées"],
  'choco-lait': [31004,"Chocolat au lait, tablette"],
  'noix': [15005,"Noix, cerneau, séchée"],
  'cajou': [15019,"Noix de cajou, grillée, salée"],
  'barre': [31113,"Barre céréalière aux fruits"],
  'tarte': [23490,"Tarte ou tartelette aux pommes"],
  'creme-dessert': [39246,"Crème dessert au café, rayon frais"],
  'creme-fraiche': [19410,"Crème 30% MG, épaisse, rayon frais"],
  'cafe-lait': [18151,"Café au lait, café crème ou cappuccino, instantané ou non, sans sucres ajoutés, prêt à boire"],
  'the': [18020,"Thé infusé, sans sucres ajoutés"],
  'jus-orange': [2012,"Jus d'orange, à base de concentré"],
  'jus-pomme': [2074,"Jus de pomme, pur jus"],
  'cola': [18018,"Cola, sucré"],
  'cola-zero': [18060,"Cola, sans sucres ajoutés, avec édulcorants"],
  'limonade': [18010,"Limonade, sucrée"],
  'biere': [5001,"Bière \"coeur de marché\" (4-5° alcool)"],
  'vin-rouge': [5214,"Vin rouge"],
  'vin-blanc': [5215,"Vin blanc sec"],
  'cidre': [5003,"Cidre (aliment moyen)"],
  'soja': [18900,"Boisson au soja, nature, non enrichie, préemballée"],
  'boisson-amande': [18107,"Boisson à l'amande, nature, sans sucres ajoutés, non enrichie, préemballée"],
  'choco-chaud': [18104,"Chocolat chaud, boisson instantanée, sucrée, prête à boire (reconstituée avec du lait demi-écrémé)"],
  'smoothie': [2500,"Smoothie, sans précision sur la teneur en fruits et les ingrédients autres que fruits"],
  'sirop': [18017,"Sirop à diluer, sucré"],
  'energisante': [18352,"Boisson énergisante, sucrée"],
};
