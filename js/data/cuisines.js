// Origine d'une recette (champ `cuisine`), affichée en étiquette sur sa fiche et lue par les catégories.
// Sans ce champ : cuisine de tous les jours, sans étiquette. Une nouvelle origine s'ajoute ici.
export const CUISINES = { japon: 'Japonaise', coree: 'Coréenne', chine: 'Chinoise', thailande: 'Thaïlandaise', vietnam: 'Vietnamienne', asie: 'Asiatique', mediterranee: 'Méditerranéenne', france: 'Française', usa: 'Américaine', mexique: 'Tex-mex' };
export const ASIAN = ['japon', 'coree', 'chine', 'thailande', 'vietnam', 'asie'];
export const isAsian = (r) => ASIAN.includes(r.cuisine);
