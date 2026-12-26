// Catégories culinaires affichées sur les fiches et dans les filtres (champ `cuisine` d'une recette).
// Sans ce champ : cuisine de tous les jours, sans catégorie. Une nouvelle cuisine s'ajoute ici.
export const CUISINES = { japon: 'Japonaise', coree: 'Coréenne', asie: 'Asiatique', mediterranee: 'Méditerranéenne', france: 'Française', usa: 'Américaine', mexique: 'Tex-mex' };
export const ASIAN = ['japon', 'coree', 'asie'];
export const isAsian = (r) => ASIAN.includes(r.cuisine);
