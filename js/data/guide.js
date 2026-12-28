// Tutoriel : la visite guidée (VISIT) et le mode d'emploi (GUIDE).
// Chaque phrase décrit ce que l'app fait vraiment, avec le nom exact des boutons. Une fonction ajoutée, renommée ou
// retirée se corrige ici ; tests-guide.sh vérifie les adresses et que chaque rubrique du menu est expliquée.

// [id, titre, bulle du compagnon, posture, repère à montrer, points [icône, titre, texte]]
export const VISIT = [
  ['accueil', 'L’accueil, ta journée', 'Commence toujours ici : tout ce qui compte aujourd’hui.', '@salut', 'accueil', [
    ['play', 'Ta séance du jour', 'Touche « Commencer », ou « Changer » si elle ne te va pas.'],
    ['bowl', 'Ton prochain repas', 'Le reste de la journée se déplie juste en dessous.'],
    ['drop', 'L’eau et l’humeur', 'Un geste suffit pour les noter.']]],
  ['sport', 'Sport, pour bouger', 'Chez toi, en salle ou dehors. Tu choisis.', '@allez', 'sport', [
    ['dumbbell', 'Des séances guidées', 'Chaque exercice est montré, avec les temps de repos.'],
    ['route', 'Courir et marcher', 'Un programme progressif, et ton tracé sur la carte.'],
    ['stretch', 'Apprendre', 'Pompes, tractions, souplesse, équilibre : pas à pas.']]],
  ['nutrition', 'Nutrition, pour bien manger', 'Des repas complets, sans rien interdire.', '@bol', 'nutrition', [
    ['calendar', 'Tes menus de la semaine', 'Un repas ne te plaît pas ? Touche « Changer ».'],
    ['cart', 'Ta liste de courses', 'Elle se fait toute seule, avec un prix estimé.'],
    ['heart', 'J’ai envie de…', 'Écris ton envie, tu reçois la vraie recette.']]],
  ['progres', 'Progrès, à ton rythme', 'Bien plus que la balance.', '@bravo', 'progres', [
    ['progress', 'Tes courbes', 'Séances, énergie, sommeil, mesures.'],
    ['trophy', 'Tes records et badges', 'Ils restent acquis, même après une pause.'],
    ['camera', 'Tes photos', 'Elles restent sur cet appareil.']]],
  ['bien-etre', 'Bien-être, pour t’écouter', 'Note ce que tu veux, laisse le reste.', '@zen', 'bien-etre', [
    ['heart', 'Comment tu te sens', 'Humeur, énergie, sommeil, courbatures.'],
    ['book', 'Comprendre mon corps', 'Des explications claires, avec leurs sources.'],
    ['leaf', 'Body Wellness', 'Des routines douces de quelques minutes.']]],
  ['coach', 'Ton coach', 'Une question ? Touche « Coach », à tout moment.', '@allez', 'coach', [
    ['chat', 'Pose ta question', 'Par exemple « Que cuisiner ce soir ? » ou « J’ai seulement 10 minutes ».'],
    ['target', 'Un conseil par jour', 'Il tient compte de ce que tu as noté, et tu peux le refuser.'],
    ['lock', 'Tout reste chez toi', 'Il répond sans Internet. Quand il ne comprend pas, il le dit.']]],
  ['reglages', 'Tes réglages', 'Touche mon visage, en haut à droite.', '@the', 'moi', [
    ['list', 'Mes préférences', 'Objectifs, rythme, alimentation, rappels.'],
    ['pause', 'Mode pause', 'Vacances ou besoin de souffler : rien n’est perdu.'],
    ['download', 'Sauvegarder', 'Fais-le de temps en temps : tes données sont seulement sur cet appareil.']]],
];

// Une question : { q, steps, to, go, tip, more (autres rubriques couvertes), when (affichée selon le profil) }
export const GUIDE = [
  { id: 'debut', title: 'Premiers pas', icon: 'sun', tone: 'sun', items: [
    { q: 'Que faire chaque jour ?', steps: ['Ouvre l’accueil et regarde ta séance et tes repas.', 'Note l’eau et ton humeur, si tu veux.', 'Fais ta séance, ou choisis-en une plus courte.'], to: 'accueil', go: 'Ouvrir l’accueil', tip: 'Rien n’est obligatoire. Un jour sans rien noter ne fait rien perdre.' },
    { q: 'Retrouver quelque chose', steps: ['Touche la loupe en haut de l’écran.', 'Écris un mot : une recette, un exercice, un réglage…', 'Touche le résultat pour l’ouvrir.'], to: 'recherche', go: 'Ouvrir la recherche', tip: 'Sur Mac, la touche Commande avec K ouvre aussi la recherche.' },
    { q: 'Mettre TATAKAE sur mon écran d’accueil', steps: ['Sur iPhone ou iPad, ouvre le site dans Safari.', 'Touche Partager, puis « Sur l’écran d’accueil ».', 'Ouvre ensuite l’app depuis son icône.'], tip: 'Une fois installée, elle s’ouvre aussi sans Internet. Les vidéos et les nouvelles cartes ont besoin du réseau.' },
    { q: 'Changer mes réponses du début', steps: ['Ouvre Réglages, puis « Mes préférences ».', 'Touche la ligne à changer.', 'Enregistre : le reste ne bouge pas.'], to: 'reglages/preferences', go: 'Ouvrir mes préférences' },
    { q: 'Personnaliser mon compagnon', steps: ['Ouvre Réglages, puis « Mon avatar ».', 'Choisis la coiffure, le teint et la tenue.'], to: 'reglages/avatar', go: 'Ouvrir mon avatar' },
  ] },
  { id: 'sport', title: 'Bouger', icon: 'sport', tone: 'coral', items: [
    { q: 'Suivre mon programme', steps: ['Réponds à quelques questions : ton but, ton niveau, tes jours.', 'Ta séance du jour arrive sur l’accueil.', 'Une étape te convient ? Tu décides quand passer à la suivante.'], to: 'programme', go: 'Ouvrir mon programme', more: ['programme/semaine', 'programme/progres', 'programme/nutrition', 'programme/reglages'] },
    { q: 'Faire une séance guidée', steps: ['Dans Sport, choisis une séance et touche « Commencer ».', 'Suis le personnage, puis le repos.', 'Utilise « Pause », « Passer » ou « Remplacer » quand tu en as besoin.'], to: 'sport', go: 'Ouvrir Sport' },
    { q: 'Créer ma propre séance', steps: ['Ouvre « Mes séances », puis « Créer une séance ».', 'Ajoute tes exercices, séries et repos.', 'Ou touche « M’en proposer une ».'], to: 'sport/mes-seances', go: 'Ouvrir mes séances' },
    { q: 'Enchaîner deux exercices (superset)', steps: ['Ouvre une de tes séances, puis touche « Faire un superset ».', 'Touche « Enchaîner ces deux-là » entre deux exercices.', 'Pendant la séance, le repos arrive à la fin du tour.'], to: 'sport/mes-seances', go: 'Ouvrir mes séances', tip: 'Pour des séries plus légères avant la première : touche l’exercice, puis « Séries d’échauffement ».' },
    { q: 'Apprendre à courir', steps: ['Ouvre « Courir », puis « Créer mon programme ».', 'Choisis ton objectif et tes jours.', 'La course alterne avec la marche au début.'], to: 'sport/course', go: 'Ouvrir Courir', tip: 'Une semaine manquée ne se rattrape pas : tu reprends là où tu en es.' },
    { q: 'Enregistrer une sortie sur la carte', steps: ['Ouvre « Mes parcours ».', 'Choisis course, marche ou randonnée, et accepte la localisation.', 'À la fin, tu retrouves distance, durée et tracé.'], to: 'parcours', go: 'Ouvrir mes parcours', tip: 'Dans la version web, garde l’écran allumé pendant la sortie. Tes trajets restent sur cet appareil.' },
    { q: 'Marcher', steps: ['Choisis la marche japonaise, tranquille, dynamique ou libre.', 'L’app te dit quand accélérer et quand ralentir.'], to: 'sport/marche', go: 'Ouvrir Marcher', tip: 'Une marche sur tapis se note aussi ici.' },
    { q: 'Apprendre un mouvement', steps: ['Choisis un parcours : pompes, tractions, planche, souplesse.', 'Commence à ton étape.', 'La suivante t’est proposée quand tu es à l’aise.'], to: 'sport/parcours', go: 'Ouvrir Apprendre' },
    { q: 'Essayer la calisthénie', steps: ['Touche « Faire le point » : quelques questions, sans test.', 'Choisis une séance prête ou une figure à apprendre.'], to: 'sport/calisthenie', go: 'Ouvrir Calisthénie' },
    { q: 'Suivre une vidéo', steps: ['Choisis un type : Pilates, yoga, renforcement, cardio.', 'Filtre par durée, puis lance la vidéo.', 'Garde tes préférées dans « Favoris ».'], to: 'sport/videos', go: 'Ouvrir Vidéos', tip: 'Regarder une vidéo ne compte pas toute seule : note l’activité après.' },
    { q: 'Voir comment faire un exercice', steps: ['Cherche l’exercice par son nom.', 'Ouvre sa fiche pour voir le mouvement et les conseils.'], to: 'sport/exercices', go: 'Ouvrir Exercices' },
    { q: 'Signaler une blessure ou une douleur', steps: ['Ajoute la zone concernée.', 'Tes séances évitent ou adaptent les exercices qui la sollicitent.'], to: 'sport/blessures', go: 'Ouvrir Blessures', tip: 'Une douleur vive ou qui dure se montre à un médecin ou à un kiné.' },
    { q: 'Noter une activité faite ailleurs', steps: ['Dans Sport, touche « Noter une activité ».', 'Indique le sport et la durée.', 'Tu la retrouves dans l’historique.'], to: 'sport/historique', go: 'Ouvrir l’historique' },
  ] },
  { id: 'nutrition', title: 'Manger', icon: 'food', tone: 'sage', items: [
    { q: 'Changer un repas ou toute la semaine', steps: ['Ouvre le planning.', 'Touche un repas pour en choisir un autre.', 'Indique aussi les jours où tu manges au CROUS.'], to: 'nutrition/planning', go: 'Ouvrir le planning', more: ['nutrition'] },
    { q: 'Changer une recette', steps: ['Ouvre une recette et touche un ingrédient pour le doser, le remplacer ou le retirer.', 'Touche « Ajouter un ingrédient » ou « Changer de sauce » : les valeurs se recalculent.', 'Touche « Enregistrer ma version » pour la garder dans « Mes plats ».'], to: 'nutrition/recettes', go: 'Ouvrir les recettes', tip: 'La recette d’origine ne change pas. Les conseils de cuisson de tes changements s’affichent sous les ingrédients.' },
    { q: 'Télécharger une recette en PDF', steps: ['Ouvre la recette et règle les portions.', 'Touche « Télécharger en PDF ».', 'Enregistre le fichier, imprime-le ou envoie-le.'], to: 'nutrition/recettes', go: 'Ouvrir les recettes', tip: 'Si tu as modifié des ingrédients, le PDF contient ta version.' },
    { q: 'Trouver une recette', steps: ['Cherche un plat ou un ingrédient, ou choisis une catégorie.', 'Dans une catégorie, touche « Filtrer » : temps, budget, protéines, régime, placards.', 'Ouvre la recette pour les étapes et les quantités.'], to: 'nutrition/recettes', go: 'Ouvrir les recettes', tip: 'Seules les recettes adaptées à ton matériel, ton régime et tes allergies sont proposées. L’app ne garantit pas l’absence de traces.' },
    { q: 'Découvrir de nouvelles recettes', steps: ['Ouvre « À découvrir » et lis la fiche, puis la source.', 'Touche « Ajouter à mes recettes » ou « Écarter ».', 'Touche « Envoyer à Armin » pour lui transmettre tes choix.'], to: 'nutrition/decouvrir', go: 'Ouvrir À découvrir', tip: 'Tu as vu une vidéo ? Touche « Ajouter un lien TikTok » et colle aussi sa légende : Armin ne peut pas regarder les vidéos.' },
    { q: 'J’ai une envie précise', steps: ['Écris ton envie avec tes mots.', 'Règle le temps, le budget et les portions si besoin.'], to: 'nutrition/envies', go: 'Écrire mon envie' },
    { q: 'Je n’ai pas envie de cuisiner', steps: ['Ouvre le plan B : des idées en moins de dix minutes.'], to: 'nutrition/planb', go: 'Ouvrir le plan B' },
    { q: 'Faire mes courses', steps: ['Ta liste vient de tes menus.', 'Coche ce que tu achètes.', 'Indique ce que tu as déjà pour ne pas le racheter.'], to: 'nutrition/courses', go: 'Ouvrir les courses', tip: 'Les prix sont des estimations. Un prix inconnu est affiché comme tel.', more: ['nutrition/epicerie'] },
    { q: 'Tenir un budget', steps: ['Indique ton budget du mois.', 'Touche « Préparer mes courses du mois ».', 'Note tes achats pour suivre ce qu’il reste.'], to: 'nutrition/budget', go: 'Préparer mon mois', more: ['nutrition/achats', 'nutrition/depenses'] },
    { q: 'Noter ce que je mange', steps: ['Touche « Mangé » pour un repas du menu.', 'Ou « Ajouter » pour chercher un aliment.', 'Mets un poids, ou une portion à peu près.'], to: 'nutrition/journal', go: 'Ouvrir mon suivi', tip: 'Le suivi est facultatif, et marche aussi sans afficher les calories.', more: ['nutrition/historique', 'nutrition/aliments', 'nutrition/portions'] },
    { q: 'Reprendre un repas déjà noté', steps: ['Ouvre ton suivi alimentaire.', 'Sous un repas vide, touche « Comme hier ».', 'Une erreur ? Touche « Annuler » tout de suite après.'], to: 'nutrition/journal', go: 'Ouvrir mon suivi', tip: 'Seuls les repas encore vides sont remplis, avec les valeurs notées ce jour-là.' },
    { q: 'Créer mes propres plats', steps: ['Ouvre « Mes plats » et ajoute tes ingrédients.', 'Place ensuite ton plat dans tes menus.'], to: 'nutrition/plats', go: 'Ouvrir mes plats' },
    { q: 'Comprendre mes besoins', steps: ['Ton âge, ta taille et ton poids donnent une fourchette.', 'Tu choisis d’afficher ou non les calories.'], to: 'nutrition/besoins', go: 'Ouvrir mes besoins', tip: 'C’est une estimation, pas une règle à suivre au chiffre près.' },
    { q: 'Faut-il des compléments ?', steps: ['Regarde d’abord ce que tes repas apportent déjà.', 'Chaque fiche dit ce qui est utile ou non, avec ses sources.'], to: 'nutrition/complements', go: 'Ouvrir les compléments' },
  ] },
  { id: 'progres', title: 'Suivre mes progrès', icon: 'progress', tone: 'sun', items: [
    { q: 'Lire mes progrès', steps: ['L’aperçu réunit séances, records et badges.', 'Le bilan du mois compare les mêmes jours du mois d’avant.', 'Les tendances montrent tes courbes.'], to: 'progres', go: 'Ouvrir Progrès', more: ['progres/vue', 'progres/bilan', 'progres/tendances'] },
    { q: 'Faire le point sur ma semaine', steps: ['Le dimanche et le lundi, le bilan t’attend sur l’accueil.', 'Il montre ce que tu as fait, puis une seule idée.', 'Tu acceptes l’idée, ou tu gardes ton rythme.'], to: 'progres/semaine', go: 'Ouvrir le bilan' },
    { q: 'Noter mon poids', steps: ['Ajoute un relevé quand tu veux.', 'Regarde la tendance plutôt que le chiffre du jour.'], to: 'progres/poids', go: 'Ouvrir Poids', when: 'weight' },
    { q: 'Prendre mes mesures ou une photo', steps: ['Une fois par mois suffit.', 'Mesure toujours au même endroit.', 'Pour les photos : même lumière et même tenue.'], to: 'progres/mesures', go: 'Ouvrir Mesures', tip: 'Les photos restent sur cet appareil.', more: ['progres/photos'] },
    { q: 'Choisir mes petites habitudes', steps: ['Sur l’accueil, ouvre « Petites habitudes » et coche-les.', 'Touche « Modifier la liste » pour la changer.'], to: 'progres/habitudes', go: 'Voir mes habitudes' },
  ] },
  { id: 'bien-etre', title: 'Me sentir bien', icon: 'heart', tone: 'plum', items: [
    { q: 'Noter comment je me sens', steps: ['Touche une valeur : humeur, énergie, sommeil.', 'Ouvre une ligne pour le reste : stress, corps, cycle.', 'Ton coach s’en sert pour adapter sa proposition.'], to: 'bien-etre', go: 'Ouvrir Bien-être' },
    { q: 'Suivre mon cycle', steps: ['Note le premier jour de tes règles dans le calendrier.', 'Les estimations arrivent avec le temps.'], to: 'coach/cycle', go: 'Ouvrir mon cycle', tip: 'Facultatif. Ces dates ne servent ni à éviter ni à prévoir une grossesse.', when: 'cycle' },
    { q: 'Comprendre mon corps', steps: ['Cherche un mot ou choisis un thème.', 'Le détail et les sources sont en bas de chaque fiche.'], to: 'bien-etre/comprendre', go: 'Ouvrir les fiches' },
    { q: 'Me détendre quelques minutes', steps: ['Choisis une routine : ventre, visage, jambes, respiration.', 'Laisse-toi guider étape par étape.'], to: 'bien-etre/soins', go: 'Ouvrir Body Wellness' },
    { q: 'Respirer avec le soleil', steps: ['Choisis un rythme et une durée, puis « Commencer ».', 'Le soleil monte : inspire. Il descend : expire.', 'Arrête quand tu veux.'], to: 'bien-etre/respirer', go: 'Ouvrir Respirer', tip: 'Vertiges ou picotements : reviens à ton souffle normal.' },
    { q: 'Savoir quand consulter', steps: ['Cette page rassemble les signes à ne pas laisser traîner.'], to: 'bien-etre/alertes', go: 'Voir les signes d’alerte', tip: 'TATAKAE donne des conseils généraux et ne remplace pas un médecin.' },
  ] },
  { id: 'reglages', title: 'Régler et protéger', icon: 'settings', tone: 'sky', items: [
    { q: 'Comprendre les conseils du coach', steps: ['Ouvre la page du coach pour voir sa proposition et ses raisons.', 'Tu peux la refuser et garder ton plan.', 'Règle ton profil et ton lieu si besoin.'], to: 'coach', go: 'Voir le conseil du jour' },
    { q: 'Faire une pause', steps: ['Choisis ce que tu mets en pause et pour combien de temps.', 'Ces jours ne comptent pas dans tes bilans.'], to: 'reglages/pause', go: 'Ouvrir le mode pause', tip: 'Rien n’est effacé, et l’app reste entièrement utilisable.' },
    { q: 'Sauvegarder ou changer d’appareil', steps: ['Dans « Mon compte », touche « Sauvegarder ».', 'Garde le fichier en lieu sûr.', 'Sur l’autre appareil, choisis « Restaurer une sauvegarde ».'], to: 'reglages/compte', go: 'Ouvrir mon compte', tip: 'Il n’y a pas de synchronisation automatique : chaque appareil garde ses données.' },
    { q: 'Recevoir des rappels', steps: ['Ouvre « Mes préférences », puis « Rappels ».', 'Choisis ce que tu veux et l’heure.', 'Ajoute-les au calendrier de ton téléphone.'], to: 'reglages/preferences', go: 'Régler mes rappels', tip: 'L’app ne peut pas t’envoyer de notification quand elle est fermée.' },
    { q: 'Ajouter mes pas et mon sommeil', steps: ['Crée une fois le raccourci expliqué dans la page.', 'Lance-le, puis reviens coller tes données.'], to: 'reglages/sante', go: 'Voir comment faire', tip: 'Cela demande un iPhone et l’app Raccourcis.' },
    { q: 'Dire quel matériel de cuisine j’ai', steps: ['Coche tes appareils.', 'Les recettes impossibles chez toi ne sont plus proposées.'], to: 'nutrition/materiel', go: 'Ouvrir mon matériel' },
  ] },
];
