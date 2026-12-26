// Produits des cuisines d'Asie : où les acheter, combien de temps ils se gardent, par quoi les remplacer.
// also : aussi vendu en supermarché (et relevé en rayon par Open Prices). Il ne justifie donc pas à lui
// seul un détour en épicerie asiatique, mais rejoint cette liste quand on y va de toute façon.
// keep : jours pendant lesquels un paquet entamé reste normalement bon, d'où une seule question avant d'en racheter.
export const ASIA = {
  nouilles: { also: true, keep: 365, how: 'Au sec : un an, voir la date du paquet', alt: 'Des spaghettis fins : moins élastiques, mais le plat reste bon' },
  udon: { keep: 60, how: 'Au frais ou au sec selon la marque, voir la date du sachet', alt: 'De gros spaghettis ou des tagliatelles bien cuites' },
  miso: { keep: 180, how: 'Au frigo, bien fermé : plusieurs mois', alt: 'Pas d’équivalent exact : 1 c. à soupe de sauce soja sale le bouillon, sans le goût fermenté' },
  mirin: { keep: 180, how: 'Bien fermé, au frais : plusieurs mois. Le vrai mirin contient de l’alcool', alt: '1 c. à soupe de mirin : 1 c. à soupe d’eau et 1 c. à café de sucre' },
  dashi: { keep: 180, how: 'Au sec, bien fermé : plusieurs mois', alt: 'Un peu de bouillon de légumes. Il existe aussi du dashi aux algues, sans poisson' },
  'huile-sesame': { also: true, keep: 180, how: 'À l’abri de la lumière : plusieurs mois', alt: 'Une huile neutre : le parfum grillé manquera' },
  sesame: { also: true, keep: 180, how: 'Bocal fermé : plusieurs mois', alt: 'S’en passer, ou quelques cacahuètes hachées' },
  nori: { keep: 90, how: 'Sachet bien refermé : elle ramollit à l’humidité', alt: 'Rien ne la remplace, mais le plat reste bon sans' },
  wakame: { keep: 365, how: 'Au sec : un an. Il gonfle beaucoup, 1 c. à café suffit', alt: 'S’en passer, ou quelques épinards' },
  'curry-japonais': { keep: 120, how: 'Entamé, au frigo dans une boîte fermée : quelques mois', alt: 'Par portion : 10 g de beurre, 1 c. à soupe de farine et 2 c. à café de curry, dorés ensemble' },
  gochujang: { keep: 180, how: 'Au frigo, bien fermé : plusieurs mois', alt: '1 c. à café de harissa et autant de miel : goût différent, mais piquant et doux' },
  'pate-curry': { also: true, keep: 30, how: 'Au frigo : environ un mois. Se congèle par cuillerées', alt: '2 c. à café de curry en poudre, avec ail et gingembre' },
  tofu: { also: true, keep: 3, how: 'Entamé, au frigo dans de l’eau : 3 jours', alt: 'Des œufs ou des pois chiches' },
};
// Vendu seulement, ou presque, en épicerie asiatique
export const onlyAsia = (id) => !!ASIA[id] && !ASIA[id].also;
