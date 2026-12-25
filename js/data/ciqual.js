// Fabriqué par scripts/ciqual.py, ne pas modifier à la main.
// Table de composition nutritionnelle des aliments Ciqual, Anses (Licence Ouverte).
// Pour 100 g de partie comestible : [kcal, protéines, glucides, lipides, fibres] en g ; null = non mesuré.
export const CIQUAL_META = { updated: '2026-12-25', url: 'https://ciqual.anses.fr/' };
export const CIQUAL = {
  'oeuf': [140, 12.8, 0.1, 9.8, 0], // Oeuf cru
  'dinde': [108, 23.7, 0, 1.5, 0], // Dinde, escalope crue
  'dinde-hachee': [108, 22.6, 0, 1.9, 0], // Dinde, viande crue
  'poulet': [110, 23.4, 0, 1.5, 0], // Poulet, filet sans peau cru
  'blanc-dinde': [99.3, 20.9, 0, 1.7, 0.4], // Jambon de dinde ou blanc de dinde en tranche
  'jambon': [113, 21, 0.8, 2.8, 0], // Jambon cuit, supérieur
  'steak-hache': [215, 20.2, 0.5, 14.8, 0], // Boeuf, steak haché 15% MG cru
  'lardons': [277, 14.7, 4.8, 22.1, 0], // Lardon fumé, cuit
  'banane': [87.6, 1.1, 19.7, 0, 2.7], // Banane, chair sans peau, crue
  'pomme': [54, 0.2, 11.6, 0.2, 1.4], // Pomme, chair et peau, crue
  'citron': [24.3, 0.2, 1.6, 0, 0], // Citron, chair sans peau, sans pépins, cru
  'tomate': [17.5, 0.5, 3.4, 0, 1], // Tomate ronde, crue
  'tomates-cerises': [31.8, 1.3, 5.6, 0, 1.2], // Tomate cerise, crue
  'courgette': [16.7, 1.2, 1.8, 0.3, 1], // Courgette, chair et peau, crue
  'champignons': [21, 2.1, 1.8, 0.4, 1], // Champignon de Paris ou champignon de couche, cru
  'salade': [13.5, 1, 1.5, 0.1, 1.3], // Salade verte, crue, sans assaisonnement
  'carotte': [30.2, 0.8, 5.2, 0, 2.9], // Carotte, crue
  'concombre': [16.8, 0.7, 2.9, 0.1, 0.5], // Concombre, chair et peau, cru
  'poivron': [22.6, 0.8, 3.5, 0.3, 1.5], // Poivron, vert, jaune ou rouge, cru
  'oignon': [39, 1.1, 6.2, 0.6, 1.7], // Oignon, cru
  'pomme-de-terre': [80, 2, 16.2, 0.1, 2.2], // Pomme de terre, sans peau, crue
  'fromage-blanc': [75.7, 7.3, 3.9, 3.2, 0], // Fromage blanc, nature, 2-3% MG
  'lait': [47.7, 3.5, 5, 1.6, 0], // Lait demi-écrémé, UHT
  'beurre': [753, 0.6, 0.7, 83, 0], // Beurre à 80% MG minimum, doux
  'parmesan': [411, 31.1, 1.1, 31, 0], // Parmesan
  'mozzarella': [227, 16.5, 0.7, 17.7, 0], // Mozzarella au lait de vache
  'gnocchis': [176, 4.7, 35, 1.4, 2.2], // Gnocchi à la pomme de terre, à cuire
  'creme': [173, 3, 4.3, 16, 0], // Crème 12 à 20% MG, légère, fluide, rayon frais
  'emmental': [368, 27.6, 0.6, 28.2, 0], // Emmental ou emmenthal, râpé
  'cheddar': [399, 24.7, 1.2, 32.6, 0], // Cheddar
  'chapelure': [365, 9.4, 74.3, 1.6, 5.4], // Chapelure
  'pain-burger': [283, 8.2, 47.2, 4.9, 3.5], // Pain pour burger ou hot dog (bun), préemballé
  'ketchup': [108, 1.2, 23.7, 0.2, 1.8], // Ketchup, préemballé
  'pates': [364, 12, 72.7, 1.6, 2.9], // Pâtes sèches, standard, crues
  'pates-completes': [353, 11.8, 67.6, 2.2, 6.1], // Pâtes sèches, au blé complet, crues
  'petites-pates': [364, 12, 72.7, 1.6, 2.9], // Pâtes sèches, standard, crues
  'riz': [350, 7, 77.5, 0.8, 1.5], // Riz blanc, cru
  'riz-arborio': [350, 7, 77.5, 0.8, 1.5], // Riz blanc, cru
  'avoine': [378, 16.9, 55.7, 6.9, 10.6], // Avoine, crue
  'farine': [350, 9, 73.7, 1, 3.2], // Farine de blé tendre ou froment T55 (pour pains)
  'coulis': [45.5, 2, 7.6, 0.2, 2.6], // Tomate, coulis, appertisé (purée de tomates mi-réduite à 11%)
  'tomates-concassees': [21.8, 0.8, 3.1, 0.2, 1.9], // Tomate, pelée, appertisée, au jus, non égouttée
  'thon': [143, 26.8, 0, 3.9, 0], // Thon, au naturel, appertisé, égoutté
  'olives': [173, 1.4, 0, 17.2, 6.2], // Olive noire, en saumure, égouttée
  'pois-chiches': [122, 6.7, 15, 2.7, 5.5], // Pois chiche, appertisé, égoutté
  'haricots-rouges': [108, 8.3, 13, 1, 7], // Haricot rouge, appertisé, égoutté
  'haricots-blancs': [85.5, 5.9, 10.9, 0.5, 7], // Haricot blanc, appertisé, égoutté
  'mais': [105, 2.7, 18.3, 1.7, 3.1], // Maïs doux, appertisé, égoutté
  'lait-coco': [199, 1.9, 4.3, 19.2, 0.8], // Lait de coco
  'lentilles-corail': [328, 27.7, 44.9, 0.8, 15.4], // Lentille corail, sèche
  'lentilles': [327, 25.1, 44.5, 1.8, 16.4], // Lentille verte, sèche
  'chocolat': [591, 10.4, 26.9, 46.3, 12.8], // Chocolat noir 70 % de cacao environ, de dégustation, tablette
  'amandes': [631, 21.4, 8.8, 52.5, 9.9], // Amande, émondée, sans sel ajouté
  'beurre-cacahuete': [643, 22.2, 17.3, 51.4, 5], // Beurre de cacahuète ou pâte d'arachide
  'legumes-surgeles': [65.1, 2.3, 5.7, 2.6, 4.7], // Légumes, mélange surgelé, crus
  'epinards': [28, 3.3, 1, 0.5, 3], // Epinard, haché ou purée ou en branches, surgelé, cru
  'haricots-verts': [33.1, 1.8, 4.8, 0.2, 2.6], // Haricot vert, surgelé, cru
  'brocoli': [26.4, 2.8, 1.5, 0.4, 2.8], // Brocoli, surgelé, cru
  'fruits-rouges': [47.9, 1.2, 5.8, 0.8, 4.3], // Framboise, crue
  'pain-complet': [257, 7.3, 41.8, 4.1, 7.3], // Pain de mie complet, préemballé
  'pain': [279, 7.1, 50.4, 4.4, 2.8], // Pain de mie blanc, préemballé
  'tortilla': [320, 8, 53, 7.5, 2.9], // Tortilla souple (à garnir), à base de blé
  'miel': [331, 0.7, 82.1, 0, 0], // Miel
  'cacao': [387, 22.4, 11.6, 20.6, 29.5], // Cacao, sans sucres ajoutés, poudre soluble
  'huile': [900, 0.2, 0, 100, 0], // Huile de tournesol
  'huile-olive': [899, 0.2, 0, 99.9, 0], // Huile d'olive vierge extra
  'sauce-soja': [39.9, 7.2, 1.7, 0, 0.9], // Sauce soja, préemballée
  'vinaigrette': [475, 0.6, 2.9, 51, 0.8], // Sauce vinaigrette (50 à 75% d'huile), préemballée
  'bouillon': [287, 9.7, 26, 16, 0], // Bouillon de légumes, déshydraté
  'sucre-roux': [393, 0.1, 98.1, 0, 0], // Sucre roux
  'levure': [108, 0.1, 26.9, 0, 0.2], // Levure chimique ou poudre à lever
  'curry': [301, 14.5, 2.6, 14, 53.2], // Curry, poudre
  'paprika': [318, 14.1, 18.8, 12.9, 34.9], // Paprika, poudre
  'cumin': [427, 17.8, 33.7, 22.3, 10.5], // Cumin, graine
  'cannelle': [243, 4, 27.5, 1.2, 53.1], // Cannelle, poudre
  'origan': [265, 9, 26.4, 4.3, 42.5], // Origan, séché
  'sel': [0, 0, 0, 0, 0], // Sel blanc alimentaire, non iodé, non fluoré (marin, ignigène ou gemme)
  'poivre': [331, 13.3, 39.9, 7.5, 25.3], // Poivre noir, poudre
  'pates-cuites': [167, 6.1, 31.4, 1.1, 2.2], // Pâtes sèches, standard, cuites, sans sel ajouté
  'pates-comp-cuites': [179, 7.3, 31.3, 1.4, 5.1], // Pâtes sèches, au blé complet, cuites, sans sel ajouté
  'riz-cuit': [155, 3.1, 33.2, 0.7, 1.4], // Riz blanc, cuit, sans sel ajouté
  'semoule-cuite': [164, 5.8, 31, 0.9, 2.8], // Semoule ou graine de couscous, cuite, sans sel ajouté
  'quinoa-cuit': [149, 4.7, 27.9, 1.1, 3.8], // Quinoa, bouilli/cuit à l'eau, sans sel ajouté
  'boulgour-cuit': [131, 4.3, 24.1, 1, 3.7], // Boulgour de blé, cuit, sans sel ajouté
  'pdt-cuite': [81, 1.8, 16.8, 0.3, 1.8], // Pomme de terre, bouillie/cuite à l'eau
  'patate-douce': [79.1, 1.7, 16.3, 0.1, 2.9], // Patate douce, cuite
  'frites': [258, 3.3, 32.7, 11.9, 3.9], // Frites de pommes de terre, surgelées, cuites en friteuse
  'puree': [117, 2, 11.3, 6.7, 1.8], // Purée de pomme de terre, avec lait et beurre, salée
  'lentilles-cuites': [125, 10.1, 16.2, 0.6, 8.4], // Lentille, bouillie/cuite à l'eau (aliment moyen)
  'chiches-cuits': [148, 8.3, 17.7, 3, 8.2], // Pois chiche, bouilli/cuit à l'eau
  'rouges-cuits': [116, 9.6, 12.3, 0.6, 11.6], // Haricot rouge, bouilli/cuit à l'eau
  'pain-blanc': [287, 8.3, 58.3, 1.4, 2.7], // Pain blanc (par ex. : baguette, boule…)
  'biscotte': [394, 10, 73.2, 5.4, 4.3], // Biscotte classique
  'galette-riz': [381, 8.4, 77.9, 3, 3.4], // Galette de riz complet soufflé
  'croissant': [417, 6.6, 46.2, 22.1, 2.4], // Croissant, sans précision (aliment moyen)
  'pain-choc': [423, 7.5, 45.4, 22.5, 3], // Pain au chocolat, artisanal
  'brioche': [356, 8, 52.7, 12.1, 2.1], // Brioche nature, préemballée
  'cereales': [402, 8, 73.2, 7.2, 6], // Céréales pour petit déjeuner (aliment moyen)
  'muesli': [433, 8.9, 63.4, 14.3, 6.9], // Muesli (aliment moyen)
  'yaourt': [50.1, 3.8, 4.3, 1.7, 0], // Yaourt ou lait fermenté, nature
  'yaourt-fruits': [88.9, 3.2, 12.6, 2.4, 0.6], // Yaourt ou lait fermenté, aux fruits, sucré
  'yaourt-grec': [103, 3, 3.7, 8.2, 0.1], // Yaourt à la grecque nature
  'fb-0': [48.4, 7.3, 4.2, 0, 0], // Fromage blanc, nature, 0% MG
  'camembert': [280, 19.5, 0, 22.5, 0], // Camembert, sans précision sur le type de lait (pasteurisé ou cru)
  'comte': [413, 27.8, 0, 33.8, 0], // Comté
  'chevre': [285, 18.8, 0, 23.3, 0], // Fromage de chèvre bûche
  'feta': [273, 15.4, 1.2, 22.6, 0], // Fromage type feta, au lait de vache 100%
  'raclette': [342, 23.4, 0, 27.5, 0], // Raclette (fromage)
  'fromage-tartiner': [225, 6.2, 3.3, 20.7, 0], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
  'steak-5': [155, 25.5, 0, 5.8, 0], // Boeuf, steak haché 5% MG cuit
  'steak-15': [239, 23.6, 0, 16.1, 0], // Boeuf, steak haché 15% MG cuit
  'boeuf': [128, 27.6, 0, 1.9, 0], // Boeuf, steak ou bifteck grillé/poêlé
  'porc': [163, 30.5, 0.7, 4.3, 0], // Porc, rôti cuit
  'poulet-roti': [171, 24.8, 0, 8, 0], // Poulet, cuisse, viande rôtie/cuite au four
  'nuggets': [247, 13.1, 18, 13.2, 1.7], // Nuggets ou croquette panée de volaille, préemballé
  'cordon-bleu': [226, 14, 14.6, 12.2, 0.8], // Cordon bleu de volaille, préemballé
  'saucisse': [286, 17.4, 1.2, 23.4, 0.2], // Saucisse (aliment moyen)
  'merguez': [283, 19.8, 1.8, 21.8, 0], // Merguez, boeuf et mouton, cuite
  'saucisson': [418, 24.2, 5.5, 33.1, 0.7], // Saucisson sec
  'saumon': [205, 23.2, 0.6, 12.2, 0], // Saumon, cuit, sans précision (aliment moyen)
  'cabillaud': [100, 23.3, 0, 0.8, 0], // Cabillaud, cuit, sans précision (aliment moyen)
  'crevettes': [91.3, 20.5, 0.2, 0.8, 0], // Crevette, cuite
  'sardines': [217, 23.3, 0.3, 13.7, 0], // Sardine, à l'huile, appertisée, égouttée
  'oeuf-dur': [134, 13.5, 0.5, 8.6, 0], // Oeuf dur
  'oeuf-plat': [157, 14.6, 1.4, 10.4, 0], // Oeuf au plat, sans matière grasse
  'omelette': [196, 13.8, 0.9, 15.3, 0], // Omelette nature, faite maison
  'tofu': [147, 13.4, 2.9, 8.5, 0], // Tofu nature, préemballé
  'falafel': [211, 7.4, 17.7, 10.8, 6], // Falafel ou boulette de pois-chiche et/ou fève, préemballé
  'houmous': [258, 8.1, 9, 19.9, 5.2], // Houmous, préemballé
  'orange': [42, 0.8, 8, 0, 2.7], // Orange, chair sans peau, sans pépins, crue
  'clementine': [45.5, 0.8, 9.2, 0, 1.7], // Clémentine ou mandarine, chair sans peau, sans pépins, crue
  'kiwi': [60.9, 0.9, 11, 0.6, 2.4], // Kiwi, chair sans peau, avec pépins, cru
  'raisin': [71, 0.7, 16.3, 0.2, 1.1], // Raisin cru (aliment moyen)
  'fraise': [35.1, 0.6, 6, 0, 3.8], // Fraise, crue
  'poire': [56.6, 0.4, 12.3, 0.3, 2.9], // Poire, chair et peau, crue
  'peche': [37.9, 0.9, 7.5, 0.2, 1.5], // Pêche, chair et peau, sans noyau, crue
  'mangue': [71.1, 0.6, 14.3, 0, 1.6], // Mangue, chair sans peau, sans noyau, crue
  'ananas': [51.6, 0.2, 11.7, 0, 1.2], // Ananas, chair sans peau, cru
  'pasteque': [35.4, 0.7, 8.3, 0, 0.5], // Pastèque, chair sans peau, sans pépins, crue
  'avocat': [203, 1.6, 0, 20.6, 3.6], // Avocat, chair sans peau, sans noyau, cru
  'compote': [56.4, 1.1, 11.6, 0.3, 1.7], // Purée de pommes, type "compote sans sucres ajoutés", rayon ambiant
  'abricot-sec': [239, 2.9, 59.1, 0.5, 8.3], // Abricot, dénoyauté, sec
  'datte': [287, 1.8, 64.7, 0.2, 7.3], // Datte, chair et peau, sans noyau, sèche
  'legumes-cuits': [28.7, 1.7, 3.7, 0.3, 2.6], // Légume cuit (aliment moyen)
  'hv-cuits': [27, 1.8, 3.4, 0, 3.2], // Haricot vert, bouilli/cuit à l'eau
  'brocoli-cuit': [30, 3.2, 1.8, 0.6, 2.6], // Brocoli, cuit (aliment moyen)
  'carotte-cuite': [33, 0.4, 6.2, 0.2, 3.4], // Carotte, cuite (aliment moyen)
  'petits-pois': [61.4, 5.8, 4.7, 0.9, 5.8], // Petits pois, cuits
  'ratatouille': [57.1, 1.2, 5, 3.1, 2], // Ratatouille cuisinée, préemballée
  'soupe': [36.8, 0.8, 4.5, 1.4, 1.2], // Soupe aux légumes variés, préemballée à réchauffer
  'pizza': [224, 8.6, 29.6, 7.4, 2.3], // Pizza au fromage ou pizza margherita, préemballée
  'burger': [290, 13.7, 22.3, 15.8, 1.4], // Cheeseburger, de restauration rapide
  'jambon-beurre': [254, 10.4, 38.8, 6, 1.4], // Sandwich baguette, jambon beurre, vente à emporter
  'kebab': [232, 15.2, 17, 10.9, 2.3], // Sandwich grec ou kebab, pita, crudités
  'quiche': [269, 8.4, 21.5, 16.4, 1.4], // Quiche lorraine, préemballée
  'lasagnes': [134, 6.3, 13.5, 5.7, 1.9], // Lasagnes ou canellonis à la viande (bolognaise), préemballés
  'sushi': [171, 6.7, 26.9, 3.7, 0.9], // Sushi ou maki aux produits de la mer
  'couscous': [128, 7.6, 12.5, 4.7, 2.5], // Couscous à la viande, préemballé
  'hachis': [138, 6, 9.4, 8.2, 1.4], // Hachis parmentier à la viande, préemballé
  'crepe': [257, 6.3, 41.6, 6.8, 2.2], // Crêpe, nature, préemballée, rayon frais
  'croque': [253, 10.6, 26.1, 11.4, 2], // Croque-monsieur, préemballé
  'riz-cantonais': [164, 5.5, 23.6, 4.9, 1.7], // Riz cantonais, préemballé
  'taboule': [179, 4.9, 23.7, 6.7, 2.5], // Taboulé ou salade de semoule aux légumes, préemballé
  'salade-composee': [88, 4.1, 4.3, 5.3, 3.1], // Salade composée à base de crudités et poulet, avec sauce, préemballée
  'wrap': [222, 9.6, 23.6, 9.2, 2.9], // Wrap poulet crudités
  'nem': [216, 7.5, 22.4, 10, 2.8], // Nem ou pâté impérial, préemballé, cuit (aliment moyen)
  'gratin-dauphinois': [113, 3.4, 14.5, 4.2, 1.5], // Gratin dauphinois, préemballé
  'raviolis': [95.3, 4.2, 12.5, 2.8, 1.4], // Ravioli au boeuf, sauce tomate, appertisé
  'nouilles': [164, 3.8, 21.1, 6.9, 1], // Nouilles asiatiques instantanées, aromatisées, cuites
  'confiture': [246, 0.2, 59.7, 0.3, 1.1], // Confiture d'abricot (extra ou classique)
  'pate-tartiner': [549, 5, 57.9, 32.4, 3.2], // Pâte à tartiner chocolat et noisette
  'biscuit': [433, 7.8, 67.8, 13.8, 3], // Biscuit sec, sans précision
  'cookie': [493, 6.4, 61, 23.8, 4.3], // Cookie au chocolat, préemballé
  'gateau-choc': [445, 5.9, 51, 24, 3.7], // Gâteau au chocolat, préemballé
  'glace': [191, 2.5, 26.1, 8.4, 0], // Glace ou crème glacée, en bac
  'chips': [532, 6, 51, 32.7, 4.7], // Chips de pommes de terre nature ou aromatisées
  'choco-lait': [550, 7.5, 58.9, 30.8, 2.9], // Chocolat au lait, tablette
  'noix': [709, 13.3, 6.9, 67.3, 6.7], // Noix, cerneau, séchée
  'cacahuetes': [635, 22.9, 14.2, 50.8, 8.1], // Cacahuète, grillée, salée
  'cajou': [632, 15.2, 26.7, 49.5, 3.9], // Noix de cajou, grillée, salée
  'barre': [379, 5.5, 74.1, 7.1, 3.8], // Barre céréalière aux fruits
  'tarte': [227, 2.5, 32.7, 8.8, 3.3], // Tarte ou tartelette aux pommes
  'creme-dessert': [118, 2.9, 17.3, 4.1, 0.1], // Crème dessert au café, rayon frais
  'creme-fraiche': [285, 2.3, 1.4, 29.9, 0], // Crème 30% MG, épaisse, rayon frais
  'mayonnaise': [692, 1.3, 3.4, 74.5, 0.3], // Mayonnaise (70% MG min.), préemballée
  'sucre': [399, 0, 99.7, 0, 0], // Sucre blanc
  'cafe': [5.8, 0.2, 1.4, 0, 0], // Café, non instantané, sans sucres ajoutés, prêt à boire
  'cafe-lait': [21.5, 1.4, 2.3, 0.8, 0], // Café au lait, café crème ou cappuccino, instantané ou non, sans sucres ajoutés, prêt à boire
  'the': [0.4, 0.1, 0, 0, 0], // Thé infusé, sans sucres ajoutés
  'jus-orange': [45.6, 0.6, 9.6, 0.1, 0.2], // Jus d'orange, à base de concentré
  'jus-pomme': [48.9, 0.2, 11.4, 0.1, 0.2], // Jus de pomme, pur jus
  'cola': [40.1, 0, 10, 0, 0], // Cola, sucré
  'cola-zero': [1, 0, 0.2, 0, 0], // Cola, sans sucres ajoutés, avec édulcorants
  'limonade': [33, 0, 8.2, 0, 0.1], // Limonade, sucrée
  'biere': [39, 0.4, 3.1, 0, 0], // Bière "coeur de marché" (4-5° alcool)
  'vin-rouge': [75.7, 0.2, 0, 0, 0], // Vin rouge
  'vin-blanc': [55.3, 0.2, 0.2, 0, 0], // Vin blanc sec
  'cidre': [36.5, 0.1, 3.7, 0, 0], // Cidre (aliment moyen)
  'soja': [42.4, 3.2, 1.9, 2.1, 0.7], // Boisson au soja, nature, non enrichie, préemballée
  'boisson-amande': [35.8, 1.1, 0.7, 3.2, 0], // Boisson à l'amande, nature, sans sucres ajoutés, non enrichie, préemballée
  'choco-chaud': [65.9, 3.8, 9.5, 1.4, 0], // Chocolat chaud, boisson instantanée, sucrée, prête à boire (reconstituée avec du lait demi-écrémé)
  'smoothie': [60.2, 0.6, 12.9, 0.3, 1.1], // Smoothie, sans précision sur la teneur en fruits et les ingrédients autres que fruits
  'sirop': [252, 0.2, 62.5, 0, 0], // Sirop à diluer, sucré
  'energisante': [40.9, 0.1, 10.2, 0, 0.1], // Boisson énergisante, sucrée
};
