// Sous-rubriques de chaque espace : une seule liste, reprise par le menu latéral.
import { state } from './state.js';

export const subNav = (id) => ({
  programme: [['programme/semaine', 'Semaine'], ['programme/progres', 'Progression'], ['programme/nutrition', 'Assiette'], ['programme/reglages', 'Réglages']],
  sport: [['sport/mes-seances', 'Mes séances'], ['sport/course', 'Courir'], ['parcours', 'Mes parcours'], ['sport/calisthenie', 'Calisthénie'], ['sport/parcours', 'Apprendre'], ['sport/videos', 'Vidéos'], ['sport/exercices', 'Exercices'], ['sport/marche', 'Marcher'], ['sport/blessures', 'Blessures'], ['sport/historique', 'Historique']],
  nutrition: [['nutrition/journal', 'Suivi alimentaire'], ['nutrition/historique', 'Historique'], ['nutrition/aliments', 'Calculer un aliment'], ['nutrition/plats', 'Mes plats'], ['nutrition/envies', 'J’ai envie de…'], ['nutrition/planning', 'Planning'], ['nutrition/recettes', 'Recettes'], ['nutrition/decouvrir', 'À découvrir'], ['nutrition/courses', 'Courses'], ['nutrition/budget', 'Préparer mon mois'], ['nutrition/achats', 'Mes achats'], ['nutrition/epicerie', 'Épicerie asiatique'], ['nutrition/depenses', 'Dépenses'], ['nutrition/besoins', 'Besoins'], ['nutrition/portions', 'Portions'], ['nutrition/complements', 'Compléments']],
  'bien-etre': [['bien-etre/comprendre', 'Comprendre mon corps'], ['bien-etre/soins', 'Body Wellness'], ['bien-etre/respirer', 'Respirer'], ['bien-etre/alertes', 'Quand consulter']],
  progres: [['progres/vue', 'Aperçu'], ['progres/semaine', 'Bilan de la semaine'], ['progres/bilan', 'Bilan du mois'], ['progres/tendances', 'Tendances'], ...(state.settings.trackWeight ? [['progres/poids', 'Poids']] : []), ['progres/mesures', 'Mesures'], ['progres/photos', 'Photos'], ['progres/habitudes', 'Habitudes']],
}[id] || []);
