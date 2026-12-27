// Fabriqué par scripts/etiquettes.py, ne pas modifier à la main.
// Ingrédients absents de la table Ciqual : médiane d’étiquettes réelles, Open Food Facts (licence ODbL).
// Pour 100 g, mêmes colonnes que js/data/ciqual.js ; null = trop peu d’étiquettes l’indiquent.
export const LABELS_META = { updated: '2026-12-27', url: 'https://world.openfoodfacts.org' };
export const LABELS = {
  'ricotta': [150.0, 8.0, 3.7, 11.1, 0.0, 3.4, 7.4, 0.36], // Ricotta
  'cottage': [88.0, 12.0, 3.6, 3.7, 0.0, 3.5, 2.4, 0.8], // Cottage cheese
  'skyr': [60.0, 10.0, 4.0, 0.2, 0.0, 3.9, 0.1, 0.1], // Skyr nature
  'creme-balsamique': [210.0, 0.7, 50.0, 0.0, 0.3, 42.0, 0.0, 0.1], // Crème balsamique
  'mirin': [236.0, 0.0, 59.0, 0.0, 0.0, 42.0, 0.0, 0.15], // Mirin
  'dashi': [240.0, 23.4, 35.2, 0.4, 0.0, 12.7, 0.0, 19.06], // Dashi en poudre
  'curry-japonais': [500.0, 6.0, 45.0, 29.0, 5.0, 10.5, 16.7, 11.1], // Curry japonais en tablettes
  'udon': [139.0, 4.0, 29.0, 0.5, 1.8, 0.5, 0.1, 0.38], // Udon précuits
  'wakame': [253.5, 20.7, 41.6, 0.8, 20.0, 0.0, 0.0, 19.1], // Wakamé séché
  'gochujang': [225.0, 5.0, 45.5, 1.7, 0.0, 25.0, 0.1, 6.12], // Gochujang
  'pate-curry': [117.0, 3.9, 16.0, 2.0, 5.9, 6.7, 0.3, 7.67], // Pâte de curry rouge
  'sriracha': [100.0, 1.2, 21.7, 0.6, 1.6, 18.4, 0.0, 5.59], // Sauce sriracha
  'kimchi': [33.3, 1.6, 5.7, 0.1, 2.3, 2.9, 0.0, 1.77], // Kimchi
  'tteok': [230.0, 4.3, 50.0, 1.0, 0.8, 3.8, 0.2, 0.86], // Tteok (gnocchis de riz coréens)
  'vermicelles-patate': [350.0, 0.0, 85.5, 0.0, 0.0, 0.0, 0.0, 0.03], // Vermicelles de patate douce
  'pate-haricot-noir': [185.0, 12.7, 21.0, 3.3, null, 13.0, 0.5, 8.45], // Pâte de haricots noirs coréenne (chunjang)
  'panko': [366.7, 11.6, 75.0, 1.7, 3.3, 3.6, 0.3, 0.81], // Chapelure panko
  'worcestershire': [100.0, 0.4, 20.0, 0.1, 0.0, 20.0, 0.0, 2.9], // Sauce Worcestershire
  'lait-coco-leger': [65.0, 0.6, 1.3, 6.2, 0.0, 0.9, 5.4, 0.05], // Lait de coco allégé
  'creme-7': [101.0, 3.1, 6.2, 7.0, 0.1, 3.6, 4.6, 0.13], // Crème légère à 7 %
  'huile-pimentee': [650.0, 4.0, 13.3, 62.0, 6.7, 4.6, 7.2, 2.19], // Huile pimentée croustillante
  'tomates-sechees': [200.0, 4.2, 11.4, 13.3, 6.2, 7.7, 1.4, 2.5], // Tomates séchées à l’huile, égouttées
  'nouilles-riz': [355.0, 6.9, 80.0, 0.8, 1.8, 0.0, 0.2, 0.05], // Nouilles de riz plates, sèches
  'vermicelles-riz': [354.0, 6.4, 80.0, 0.8, 1.1, 0.0, 0.3, 0.05], // Vermicelles de riz secs
  'feuilles-riz': [342.0, 1.1, 83.8, 0.0, 0.0, 0.0, 0.0, 1.0], // Galettes de riz à rouler
  'pate-curry-verte': [101.0, 2.2, 13.3, 3.8, 5.2, 5.1, 0.6, 6.32], // Pâte de curry verte
};
// Nombre d’étiquettes retenues
export const LABELS_REF = {
  'ricotta': [59, "Ricotta"],
  'cottage': [84, "Cottage cheese"],
  'skyr': [144, "Skyr nature"],
  'creme-balsamique': [165, "Crème balsamique"],
  'mirin': [62, "Mirin"],
  'dashi': [36, "Dashi en poudre"],
  'curry-japonais': [54, "Curry japonais en tablettes"],
  'udon': [171, "Udon précuits"],
  'wakame': [12, "Wakamé séché"],
  'gochujang': [87, "Gochujang"],
  'pate-curry': [79, "Pâte de curry rouge"],
  'sriracha': [172, "Sauce sriracha"],
  'kimchi': [106, "Kimchi"],
  'tteok': [105, "Tteok (gnocchis de riz coréens)"],
  'vermicelles-patate': [78, "Vermicelles de patate douce"],
  'pate-haricot-noir': [8, "Pâte de haricots noirs coréenne (chunjang)"],
  'panko': [142, "Chapelure panko"],
  'worcestershire': [90, "Sauce Worcestershire"],
  'lait-coco-leger': [78, "Lait de coco allégé"],
  'creme-7': [4, "Crème légère à 7 %"],
  'huile-pimentee': [77, "Huile pimentée croustillante"],
  'tomates-sechees': [166, "Tomates séchées à l’huile, égouttées"],
  'nouilles-riz': [161, "Nouilles de riz plates, sèches"],
  'vermicelles-riz': [103, "Vermicelles de riz secs"],
  'feuilles-riz': [98, "Galettes de riz à rouler"],
  'pate-curry-verte': [85, "Pâte de curry verte"],
};
