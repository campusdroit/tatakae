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
  kimchi: { also: true, keep: 60, how: 'Au frigo, bien fermé : il devient plus acide avec le temps, parfait en cuisson', alt: 'Du chou émincé, sauté avec ail, vinaigre et une pointe de piment : sans le goût fermenté' },
  tteok: { keep: 60, how: 'Sous vide au frais ou au sec selon la marque. Entamés, ils se congèlent', alt: 'Des gnocchis de pommes de terre : bien plus tendres, la sauce reste la même' },
  'vermicelles-patate': { keep: 365, how: 'Au sec : un an, voir la date du paquet', alt: 'Des vermicelles de soja, plus fins : trempe-les au lieu de les bouillir' },
  'pate-haricot-noir': { keep: 180, how: 'Au frigo, bien fermé : plusieurs mois', alt: 'Du miso brun avec 1 c. à café de cacao : même couleur, goût différent' },
  sriracha: { also: true, keep: 180, how: 'Au frigo une fois ouverte : plusieurs mois', alt: 'La moitié de harissa, avec un peu de miel et de vinaigre' },
  panko: { also: true, keep: 180, how: 'Au sec, bien fermée : plusieurs mois', alt: 'Du pain sec râpé gros, ou de la chapelure ordinaire : un peu moins croustillant' },
  'pate-curry': { also: true, keep: 30, how: 'Au frigo : environ un mois. Se congèle par cuillerées', alt: '2 c. à café de curry en poudre, avec ail et gingembre' },
  'pate-curry-verte': { also: true, keep: 30, how: 'Au frigo : environ un mois. Se congèle par cuillerées', alt: 'De la pâte de curry rouge : moins herbacée, tout aussi parfumée' },
  'nuoc-mam': { also: true, keep: 365, how: 'Au frigo une fois ouvert : un an', alt: 'De la sauce soja avec un filet de citron : goût différent, même rôle salé' },
  'sauce-huitre': { also: true, keep: 180, how: 'Au frigo une fois ouverte : plusieurs mois', alt: 'Pour 1 c. à soupe : 1 c. à soupe de sauce soja et 1 c. à café de miel' },
  'nouilles-riz': { also: true, keep: 365, how: 'Au sec : un an, voir la date du paquet', alt: 'Des tagliatelles fines, bien cuites : moins élastiques' },
  'vermicelles-riz': { also: true, keep: 365, how: 'Au sec : un an, voir la date du paquet', alt: 'Des cheveux d’ange, cuits puis rincés à l’eau froide' },
  'feuilles-riz': { also: true, keep: 365, how: 'Au sec : un an. Très cassantes, à garder à plat', alt: 'De grandes feuilles de salade à rouler' },
  tofu: { also: true, keep: 3, how: 'Entamé, au frigo dans de l’eau : 3 jours', alt: 'Des œufs ou des pois chiches' },
};
// Vendu seulement, ou presque, en épicerie asiatique
export const onlyAsia = (id) => !!ASIA[id] && !ASIA[id].also;
