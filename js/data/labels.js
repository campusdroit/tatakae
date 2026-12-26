// Fabriqué par scripts/etiquettes.py, ne pas modifier à la main.
// Ingrédients absents de la table Ciqual : médiane d’étiquettes réelles, Open Food Facts (licence ODbL).
// Pour 100 g, mêmes colonnes que js/data/ciqual.js ; null = trop peu d’étiquettes l’indiquent.
export const LABELS_META = { updated: '2026-12-26', url: 'https://world.openfoodfacts.org' };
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
};
