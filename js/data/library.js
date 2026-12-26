// Bibliothèque : classement, muscles, erreurs fréquentes et exercices ajoutés
// (salle, poulie, barre, élastiques…). Fusionnée dans EX par exercises.js.
// Pour ajouter un exercice : une ligne x(...) ici + ses deux poses dans js/art/figure.js.
// Les exercices d'apprentissage, de souplesse et d'équilibre sont dans moves.js.
// `pat` (famille de mouvement) est la clé des alternatives : même geste, même rôle.

export const GROUPS = {
  pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  jambes: 'Jambes', fessiers: 'Fessiers', abdos: 'Abdominaux', cardio: 'Cardio', mobilite: 'Mobilité',
};
export const MUSCLES = {
  pecs: 'Pectoraux', dorsaux: 'Grand dorsal', trapezes: 'Milieu du dos', deltoides: 'Épaules', deltArr: 'Arrière d’épaule',
  biceps: 'Biceps', triceps: 'Triceps', avantbras: 'Avant-bras', abdos: 'Abdominaux', obliques: 'Obliques', lombaires: 'Bas du dos',
  fessiers: 'Grand fessier', moyen: 'Moyen fessier', quadris: 'Quadriceps', ischios: 'Ischio-jambiers', mollets: 'Mollets',
  adducteurs: 'Intérieur des cuisses', flechisseurs: 'Avant de la hanche', tibial: 'Avant de la jambe', coeur: 'Cœur et souffle',
};
export const GEAR = {
  corps: 'Poids du corps', tapis: 'Tapis', 'haltères': 'Haltères', 'élastiques': 'Élastiques', banc: 'Banc', barre: 'Barre et disques',
  poulie: 'Câbles', machine: 'Machine', cardio: 'Appareil cardio', traction: 'Barre de traction', 'parallèles': 'Barres parallèles',
};
export const KINDS = { poly: 'Polyarticulaire', iso: 'Isolation', gainage: 'Gainage', cardio: 'Cardio', mob: 'Mobilité' };
export const DIFF = ['', 'Débutante', 'Intermédiaire', 'Avancée'];
export const PLACES = { maison: 'À la maison', salle: 'En salle', dehors: 'En extérieur' };

// Familles de mouvement : [nom, respiration, familles voisines]
export const PATTERNS = {
  'push-h': ['Poussée devant soi', 'Inspire en revenant, expire en poussant.', ['fly']],
  fly: ['Écarté des bras', 'Inspire en ouvrant, expire en refermant.', ['push-h']],
  'push-v': ['Poussée au-dessus de la tête', 'Expire en poussant vers le haut, inspire en redescendant.', ['lat-raise']],
  'lat-raise': ['Élévation des bras', 'Expire en montant, inspire en descendant.', ['push-v']],
  'pull-h': ['Tirage vers soi', 'Expire en tirant, inspire en revenant.', ['pull-v', 'rear']],
  'pull-v': ['Tirage vers le bas', 'Expire en tirant, inspire en laissant remonter.', ['pull-h']],
  rear: ['Ouverture arrière', 'Expire en ouvrant, inspire en revenant.', ['pull-h']],
  curl: ['Flexion du coude', 'Expire en montant, inspire en descendant.', []],
  'ext-tri': ['Extension du coude', 'Expire en tendant les bras, inspire au retour.', []],
  squat: ['Flexion des jambes (squat, presse)', 'Inspire en descendant, expire en poussant dans les pieds.', ['knee-ext']],
  'knee-ext': ['Extension du genou', 'Expire en tendant la jambe, inspire au retour.', ['squat']],
  'knee-flex': ['Flexion du genou', 'Expire en ramenant le talon, inspire au retour.', ['hinge']],
  hinge: ['Charnière de hanche', 'Inspire en t’inclinant, expire en te redressant.', ['hip-ext', 'knee-flex']],
  'hip-ext': ['Extension de hanche', 'Expire en montant le bassin, inspire en descendant.', ['hinge']],
  'hip-kick': ['Extension d’une jambe', 'Expire en reculant la jambe, inspire au retour.', ['hip-ext']],
  'hip-abd': ['Écart de la jambe', 'Expire en écartant, inspire en revenant.', []],
  calf: ['Extension de cheville', 'Expire en montant, inspire en descendant.', []],
  ankle: ['Contrôle de la cheville', 'Respire normalement.', ['calf']],
  balance: ['Équilibre', 'Respire calmement, regard sur un point fixe.', []],
  'back-ext': ['Extension du dos', 'Expire en t’allongeant, inspire en relâchant.', ['hinge']],
  dip: ['Poussée vers le bas', 'Inspire en descendant, expire en poussant.', ['ext-tri']],
  support: ['Appui sur les mains', 'Respire calmement, sans bloquer l’air.', []],
  inversion: ['Tête en bas', 'Respire calmement, sans bloquer l’air.', []],
  plank: ['Gainage de face', 'Respire calmement, sans bloquer l’air.', ['deadbug']],
  'side-plank': ['Gainage de côté', 'Respire calmement, sans bloquer l’air.', ['twist']],
  deadbug: ['Contrôle du tronc au sol', 'Expire en allongeant, inspire en revenant.', ['plank']],
  crunch: ['Enroulement du buste', 'Expire en enroulant, inspire en revenant.', ['deadbug']],
  twist: ['Rotation du buste', 'Expire à chaque rotation.', ['side-plank']],
  walk: ['Marche et endurance', 'Respiration libre : tu dois pouvoir parler.', ['cardio']],
  jog: ['Course sur appareil', 'Respiration libre : tu dois pouvoir parler.', ['walk']],
  cardio: ['Cardio sans impact', 'Expire à chaque effort, sans bloquer l’air.', ['walk']],
  'mob-haut': ['Mobilité du haut du corps', 'Respiration lente et profonde.', []],
  'mob-bas': ['Mobilité du bassin et des jambes', 'Respiration lente, expire en relâchant.', []],
  souffle: ['Respiration', 'Inspire 4 secondes, expire 6 secondes.', []],
};
// Familles que chacun peut désactiver (Sport → Blessures)
export const BLOCKABLE = ['squat', 'knee-ext', 'knee-flex', 'hinge', 'hip-ext', 'push-v', 'push-h', 'pull-v', 'dip', 'support', 'inversion', 'plank', 'crunch', 'twist', 'calf'];

// Exercices d'origine : groupe, famille, muscles principaux, secondaires, type, niveau, intensité, erreurs
export const META = {
  'arm-circles': ['mobilite', 'mob-haut', ['deltoides'], ['trapezes'], 'mob', 1, 1, ['Hausser les épaules vers les oreilles', 'Aller trop vite']],
  march: ['cardio', 'walk', ['coeur'], ['quadris'], 'cardio', 1, 1, ['Taper le pied au sol', 'Se pencher en arrière en montant le genou']],
  'hip-circles': ['mobilite', 'mob-bas', ['lombaires'], ['moyen'], 'mob', 1, 1, ['Bouger les épaules plutôt que le bassin']],
  'cat-cow': ['mobilite', 'mob-bas', ['lombaires'], ['abdos'], 'mob', 1, 1, ['Forcer sur la nuque', 'Enchaîner sans respirer']],
  'chest-opener': ['mobilite', 'mob-haut', ['pecs'], ['deltoides'], 'mob', 1, 1, ['Cambrer le bas du dos', 'Avancer le menton']],
  breathing: ['mobilite', 'souffle', ['abdos'], [], 'mob', 1, 1, ['Gonfler la poitrine plutôt que le ventre']],
  'biceps-curl': ['biceps', 'curl', ['biceps'], ['avantbras'], 'iso', 1, 2, ['Balancer le buste pour monter la charge', 'Avancer les coudes']],
  'band-curl': ['biceps', 'curl', ['biceps'], ['avantbras'], 'iso', 1, 1, ['Relâcher l’élastique d’un coup', 'Casser les poignets']],
  'triceps-overhead': ['triceps', 'ext-tri', ['triceps'], ['deltoides'], 'iso', 2, 2, ['Écarter les coudes', 'Cambrer le dos']],
  'triceps-kickback': ['triceps', 'ext-tri', ['triceps'], ['deltArr'], 'iso', 1, 1, ['Laisser tomber le coude', 'Lancer l’haltère avec l’épaule']],
  'wall-pushup': ['pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], 'poly', 1, 1, ['Creuser le dos', 'Coudes à l’horizontale des épaules']],
  'incline-pushup': ['pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], 'poly', 2, 2, ['Laisser le bassin s’affaisser', 'Ne descendre que la tête']],
  'shoulder-press': ['epaules', 'push-v', ['deltoides'], ['triceps'], 'poly', 2, 2, ['Cambrer pour pousser plus lourd', 'Pousser les haltères vers l’avant']],
  'lateral-raise': ['epaules', 'lat-raise', ['deltoides'], ['trapezes'], 'iso', 1, 2, ['Prendre trop lourd et donner de l’élan', 'Monter les mains plus haut que les coudes']],
  'band-row': ['dos', 'pull-h', ['trapezes', 'dorsaux'], ['biceps', 'deltArr'], 'poly', 1, 1, ['Arrondir le dos', 'Tirer avec les bras sans serrer les omoplates']],
  'db-row': ['dos', 'pull-h', ['trapezes', 'dorsaux'], ['biceps', 'deltArr'], 'poly', 2, 2, ['Tourner le buste en tirant', 'Arrondir le bas du dos']],
  'band-pull-apart': ['epaules', 'rear', ['deltArr', 'trapezes'], [], 'iso', 1, 1, ['Hausser les épaules', 'Plier les coudes']],
  'dead-bug': ['abdos', 'deadbug', ['abdos'], ['obliques'], 'gainage', 1, 1, ['Laisser le bas du dos se décoller', 'Aller trop vite']],
  'forearm-plank': ['abdos', 'plank', ['abdos'], ['obliques', 'deltoides'], 'gainage', 2, 2, ['Fesses trop hautes ou bassin qui tombe', 'Bloquer la respiration']],
  'incline-plank': ['abdos', 'plank', ['abdos'], ['obliques'], 'gainage', 1, 1, ['Creuser le dos', 'Rentrer la tête dans les épaules']],
  'side-plank': ['abdos', 'side-plank', ['obliques'], ['moyen', 'abdos'], 'gainage', 2, 2, ['Laisser tomber le bassin', 'S’affaisser sur l’épaule']],
  'toe-taps': ['abdos', 'deadbug', ['abdos'], ['quadris'], 'gainage', 1, 1, ['Creuser le dos quand le pied descend']],
  crunch: ['abdos', 'crunch', ['abdos'], ['obliques'], 'iso', 1, 1, ['Tirer sur la nuque', 'Monter trop haut avec élan']],
  'russian-twist': ['abdos', 'twist', ['obliques'], ['abdos'], 'iso', 2, 2, ['Ne bouger que les bras', 'Arrondir le dos']],
  'glute-bridge': ['fessiers', 'hip-ext', ['fessiers'], ['ischios'], 'poly', 1, 1, ['Cambrer en haut du mouvement', 'Pousser sur la pointe des pieds']],
  clamshell: ['fessiers', 'hip-abd', ['moyen'], ['fessiers'], 'iso', 1, 1, ['Basculer le bassin en arrière']],
  'side-leg-raise': ['fessiers', 'hip-abd', ['moyen'], ['obliques'], 'iso', 1, 1, ['Tourner la pointe de pied vers le plafond', 'Monter trop haut']],
  'straight-leg-raise': ['jambes', 'knee-ext', ['quadris'], ['abdos'], 'iso', 1, 1, ['Plier le genou en montant', 'Creuser le dos']],
  'standing-kickback': ['fessiers', 'hip-kick', ['fessiers'], ['ischios'], 'iso', 1, 1, ['Se pencher en avant', 'Cambrer pour aller plus loin']],
  'calf-raise': ['jambes', 'calf', ['mollets'], [], 'iso', 1, 1, ['Rebondir en bas', 'Rouler sur l’extérieur du pied']],
  'shadow-box': ['cardio', 'cardio', ['coeur'], ['deltoides', 'obliques'], 'cardio', 1, 2, ['Verrouiller les coudes', 'Baisser la garde']],
  'step-jack': ['cardio', 'cardio', ['coeur'], ['moyen', 'deltoides'], 'cardio', 1, 2, ['Laisser le genou rentrer vers l’intérieur']],
  'punch-up': ['cardio', 'cardio', ['coeur'], ['deltoides', 'biceps'], 'cardio', 1, 2, ['Relâcher le ventre']],
  'arm-swings-cardio': ['cardio', 'cardio', ['coeur'], ['deltoides'], 'cardio', 1, 1, ['Cambrer pendant les moulinets']],
};

const ZONE = { pecs: 'pecs', dos: 'dos', epaules: 'epaules', biceps: 'bras', triceps: 'bras', jambes: 'jambes', fessiers: 'fessiers', abdos: 'centre', cardio: 'cardio', mobilite: 'mobilite' };
export const MORE = [];
export const x = (id, name, group, pat, prim, sec, gear, kind, lvl, int, target, load, steps, cues, err, easier, harder, warn = '') => {
  const time = typeof target === 'string';
  MORE.push({ lib: true, id, name, group, pat, prim, sec, gear, kind, lvl, int, zone: ZONE[group], type: time ? 'time' : 'reps', target: parseInt(target, 10), load, steps, cues, err, easier, harder, warn, equipment: gear.filter((g) => g !== 'corps') });
};

// ---------- Pectoraux ----------
x('db-bench', 'Développé couché haltères', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], ['haltères', 'banc'], 'poly', 2, 2, 10, { epaule: 2, coude: 1, poignet: 1 },
  ['Sur le banc, pieds au sol, haltères au-dessus de la poitrine.', 'Descends les haltères sur les côtés de la poitrine, coudes à 45° du buste.', 'Pousse vers le plafond sans cogner les haltères.'],
  ['Omoplates serrées contre le banc'], ['Coudes ouverts à 90°', 'Décoller les fesses du banc'], 'Haltères plus légers, amplitude réduite.', 'Descente en 3 secondes.', 'Pose les haltères sur tes cuisses avant de te relever.');
x('bar-bench', 'Développé couché à la barre', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], ['barre', 'banc'], 'poly', 3, 3, 8, { epaule: 2, coude: 1, poignet: 2 },
  ['En position allongée, yeux sous la barre, mains un peu plus larges que les épaules.', 'Sors la barre et descends-la au milieu de la poitrine.', 'Pousse jusqu’à tendre les bras, sans verrouiller.'],
  ['Pieds ancrés, omoplates serrées'], ['Faire rebondir la barre sur la poitrine', 'Poignets cassés vers l’arrière'], 'Barre à vide, ou machine guidée.', 'Une pause d’une seconde en bas.', 'Demande une assistance ou règle les sécurités avant de charger.');
x('chest-press', 'Presse à pectoraux', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], ['machine'], 'poly', 1, 2, 12, { epaule: 1, coude: 1, poignet: 1 },
  ['Règle le siège : poignées à hauteur du milieu de la poitrine.', 'Dos plaqué, pousse les poignées devant toi.', 'Reviens lentement sans laisser les poids se toucher.'],
  ['Épaules basses, contre le dossier'], ['Siège trop bas', 'Avancer les épaules en fin de poussée'], 'Charge plus légère, amplitude confortable.', 'Retour en 3 secondes.');
x('db-floor-press', 'Développé au sol haltères', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides'], ['haltères', 'tapis'], 'poly', 1, 2, 12, { epaule: 1, coude: 1, poignet: 1 },
  ['Sur le tapis, genoux pliés, haltères au-dessus de la poitrine.', 'Descends jusqu’à poser doucement les coudes au sol.', 'Pousse vers le plafond.'],
  ['Le sol limite l’amplitude et protège l’épaule'], ['Laisser tomber les coudes', 'Écarter les coudes à 90°'], 'Un bras après l’autre.', 'Pause d’une seconde coudes au sol.');
x('band-press', 'Développé debout à l’élastique', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides', 'abdos'], ['élastiques'], 'poly', 1, 1, 15, { epaule: 1, coude: 1, poignet: 1 },
  ['Élastique dans le dos (ou fixé derrière toi), extrémités en mains.', 'Un pied devant, pousse les mains droit devant la poitrine.', 'Reviens lentement en contrôlant la tension.'],
  ['Ventre gainé, buste immobile'], ['Se pencher en avant pour pousser', 'Laisser l’élastique tirer d’un coup'], 'Élastique plus souple.', 'Raccourcis l’élastique.', 'Vérifie la fixation et l’état de l’élastique.');
x('pushup', 'Pompes au sol', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides', 'abdos'], ['corps', 'tapis'], 'poly', 3, 3, 8, { epaule: 2, coude: 2, poignet: 2 },
  ['Mains sous les épaules, corps en ligne droite.', 'Descends la poitrine vers le sol, coudes à 45°.', 'Repousse le sol sans casser l’alignement.'],
  ['Fesses serrées, nuque longue'], ['Bassin qui s’affaisse', 'Coudes ouverts en croix'], 'Mains sur une table ou un banc.', 'Descente en 4 secondes.');
x('cable-fly', 'Écartés à la poulie', 'pecs', 'fly', ['pecs'], ['deltoides'], ['poulie'], 'iso', 2, 2, 12, { epaule: 2, coude: 1 },
  ['Debout entre les deux poulies, un pied devant, bras ouverts.', 'Ramène les mains devant la poitrine en arc de cercle.', 'Ouvre lentement jusqu’à l’alignement des épaules.'],
  ['Coudes légèrement pliés, angle fixe'], ['Plier et tendre les coudes comme une poussée', 'Ouvrir trop loin derrière'], 'Charge légère, amplitude réduite.', 'Tiens une seconde mains jointes.');
// ---------- Dos ----------
x('lat-pulldown', 'Tirage vertical', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes'], ['poulie'], 'poly', 1, 2, 12, { epaule: 1, coude: 1 },
  ['En position assise, cuisses calées, mains un peu plus larges que les épaules.', 'Tire la barre vers le haut de la poitrine en descendant les coudes.', 'Laisse remonter lentement, bras presque tendus.'],
  ['Pense « coudes dans les poches »'], ['Tirer derrière la nuque', 'Se balancer en arrière'], 'Charge plus légère, prise serrée.', 'Retour en 3 secondes.');
x('band-pulldown', 'Tirage vertical à l’élastique', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes'], ['élastiques'], 'poly', 1, 1, 15, { epaule: 1, coude: 1 },
  ['Fixe l’élastique en hauteur (attache de porte) et installe-toi au sol, juste en dessous.', 'Tire les mains vers les épaules en descendant les coudes.', 'Laisse remonter sans relâcher la tension.'],
  ['Épaules loin des oreilles'], ['Tirer seulement avec les bras', 'Cambrer'], 'Élastique plus souple.', 'Tiens 2 secondes en bas.', 'Teste la fixation de l’élastique avant de tirer fort.');
x('assisted-pullup', 'Tractions assistées', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes', 'abdos'], ['machine'], 'poly', 2, 3, 8, { epaule: 2, coude: 2 },
  ['Règle l’assistance : plus elle est élevée, plus c’est facile.', 'Pieds sur le support, tire la poitrine vers la barre.', 'Redescends lentement, bras presque tendus.'],
  ['Omoplates basses avant de tirer'], ['Lancer le corps', 'Rester en suspension, épaules relâchées'], 'Plus d’assistance.', 'Moins d’assistance.', 'Ici, la charge indiquée est une aide : la progression consiste à la diminuer.');
x('cable-row', 'Tirage horizontal à la poulie', 'dos', 'pull-h', ['trapezes', 'dorsaux'], ['biceps', 'deltArr'], ['poulie'], 'poly', 1, 2, 12, { dos: 1, epaule: 1, coude: 1 },
  ['En position assise, pieds calés, genoux souples, dos droit.', 'Tire la poignée vers le nombril en serrant les omoplates.', 'Reviens lentement sans arrondir le dos.'],
  ['Buste immobile'], ['Se balancer d’avant en arrière', 'Hausser les épaules'], 'Charge plus légère.', 'Tiens 2 secondes omoplates serrées.');
x('bar-row', 'Rowing à la barre', 'dos', 'pull-h', ['trapezes', 'dorsaux'], ['biceps', 'deltArr', 'lombaires'], ['barre'], 'poly', 3, 3, 8, { dos: 2, epaule: 1, coude: 1, genou: 1 },
  ['Barre en mains, genoux souples, buste incliné, dos plat.', 'Tire la barre vers le bas du ventre.', 'Redescends en contrôlant.'],
  ['Dos plat du début à la fin'], ['Arrondir le dos', 'Se redresser à chaque répétition'], 'Rowing haltère avec appui sur un banc.', 'Pause d’une seconde en haut.', 'Évite-le en cas de douleur au bas du dos.');
x('db-pullover', 'Pull-over au sol', 'dos', 'pull-v', ['dorsaux'], ['pecs', 'triceps'], ['haltères', 'tapis'], 'iso', 2, 2, 12, { epaule: 2 },
  ['En position allongée, genoux pliés, un haltère tenu à deux mains au-dessus de la poitrine.', 'Descends-le derrière la tête, coudes légèrement pliés.', 'Ramène-le au-dessus de la poitrine.'],
  ['Bas du dos plaqué'], ['Cambrer quand les bras reculent', 'Plier de plus en plus les coudes'], 'Amplitude réduite.', 'Descente en 4 secondes.');
// ---------- Épaules ----------
x('machine-shoulder', 'Développé épaules à la machine', 'epaules', 'push-v', ['deltoides'], ['triceps'], ['machine'], 'poly', 1, 2, 12, { epaule: 2, coude: 1, nuque: 1 },
  ['Règle le siège : poignées à hauteur d’épaules.', 'Pousse vers le haut, dos contre le dossier.', 'Redescends lentement.'],
  ['Épaules basses'], ['Hausser les épaules', 'Décoller le dos'], 'Charge légère, amplitude confortable.', 'Descente en 3 secondes.');
x('band-shoulder-press', 'Développé épaules à l’élastique', 'epaules', 'push-v', ['deltoides'], ['triceps', 'abdos'], ['élastiques'], 'poly', 1, 1, 12, { epaule: 2, coude: 1, nuque: 1 },
  ['Debout sur l’élastique, mains à hauteur d’épaules.', 'Pousse les mains vers le plafond.', 'Redescends en freinant.'],
  ['Ventre gainé, côtes basses'], ['Cambrer', 'Avancer la tête'], 'Un seul pied sur l’élastique.', 'Pause d’une seconde en haut.');
x('cable-lateral', 'Élévation latérale à la poulie', 'epaules', 'lat-raise', ['deltoides'], ['trapezes'], ['poulie'], 'iso', 2, 2, 12, { epaule: 2 },
  ['De profil à la poulie basse, poignée dans la main opposée.', 'Lève le bras sur le côté jusqu’à hauteur d’épaule.', 'Redescends lentement. Change de côté.'],
  ['Coude légèrement plié'], ['Pencher le buste', 'Monter plus haut que l’épaule'], 'Charge minimale.', 'Tiens 2 secondes en haut.');
x('band-lateral', 'Élévations latérales à l’élastique', 'epaules', 'lat-raise', ['deltoides'], ['trapezes'], ['élastiques'], 'iso', 1, 1, 12, { epaule: 2 },
  ['Debout sur l’élastique, une extrémité dans chaque main.', 'Lève les bras sur les côtés jusqu’à hauteur d’épaules.', 'Redescends en freinant.'],
  ['Épaules loin des oreilles'], ['Donner de l’élan', 'Tendre complètement les coudes'], 'Monte à mi-hauteur.', 'Écarte les pieds sur l’élastique.');
x('face-pull', 'Tirage visage à la poulie', 'epaules', 'rear', ['deltArr', 'trapezes'], ['biceps'], ['poulie'], 'iso', 2, 2, 12, { epaule: 1, coude: 1 },
  ['Poulie à hauteur du visage, corde en mains, bras tendus.', 'Tire la corde vers le visage en ouvrant les coudes.', 'Reviens lentement.'],
  ['Coudes à hauteur d’épaules'], ['Prendre trop lourd', 'Se pencher en arrière'], 'Charge minimale.', 'Tiens 2 secondes en fin de tirage.');
// ---------- Bras ----------
x('cable-curl', 'Curl à la poulie', 'biceps', 'curl', ['biceps'], ['avantbras'], ['poulie'], 'iso', 1, 2, 12, { coude: 2, poignet: 1 },
  ['Face à la poulie basse, barre en mains, coudes au corps.', 'Plie les bras pour monter la barre.', 'Redescends lentement.'],
  ['Coudes immobiles'], ['Reculer le buste', 'Avancer les coudes'], 'Charge plus légère.', 'Descente en 4 secondes.');
x('bar-curl', 'Curl à la barre', 'biceps', 'curl', ['biceps'], ['avantbras'], ['barre'], 'iso', 2, 3, 10, { coude: 2, poignet: 2, dos: 1 },
  ['Debout, barre en mains, largeur d’épaules.', 'Monte la barre sans bouger les coudes.', 'Redescends en contrôlant.'],
  ['Ventre gainé'], ['Balancer le dos', 'Casser les poignets'], 'Barre légère ou haltères.', 'Descente en 3 secondes.');
x('triceps-pushdown', 'Extension triceps à la poulie', 'triceps', 'ext-tri', ['triceps'], ['avantbras'], ['poulie'], 'iso', 1, 2, 12, { coude: 2, poignet: 1 },
  ['Face à la poulie haute, coudes collés au corps.', 'Tends les bras vers le bas.', 'Remonte jusqu’à 90°, sans bouger les coudes.'],
  ['Épaules basses, buste fixe'], ['Écarter les coudes', 'Appuyer avec le poids du corps'], 'Charge plus légère.', 'Tiens une seconde bras tendus.');
x('band-pushdown', 'Extension triceps à l’élastique', 'triceps', 'ext-tri', ['triceps'], ['avantbras'], ['élastiques'], 'iso', 1, 1, 15, { coude: 2 },
  ['Élastique fixé en hauteur, coudes collés au corps.', 'Tends les bras vers le bas.', 'Remonte en freinant l’élastique.'],
  ['Seuls les avant-bras bougent'], ['Laisser les coudes remonter', 'Relâcher brusquement'], 'Élastique plus souple.', 'Tiens 2 secondes bras tendus.', 'Teste la fixation de l’élastique avant de tirer fort.');
// ---------- Jambes ----------
x('leg-press', 'Presse à cuisses', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios'], ['machine'], 'poly', 1, 3, 12, { genou: 2, dos: 1, hanche: 1 },
  ['Dos et bassin plaqués, pieds largeur de bassin au milieu du plateau.', 'Plie les jambes en gardant les genoux dans l’axe des pieds.', 'Pousse dans les talons sans verrouiller les genoux.'],
  ['Le bas du dos ne décolle jamais'], ['Descendre trop bas et enrouler le bassin', 'Verrouiller les genoux en haut'], 'Amplitude réduite, charge légère.', 'Descente en 3 secondes.', 'Sollicite fortement les genoux : à valider avec un professionnel en cas de fragilité.');
x('goblet-squat', 'Squat avec haltère', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios', 'abdos'], ['haltères'], 'poly', 2, 2, 10, { genou: 2, dos: 1, hanche: 1, cheville: 1 },
  ['Haltère tenu contre la poitrine, pieds largeur d’épaules.', 'Recule les fesses et descends, dos droit.', 'Remonte en poussant dans tout le pied.'],
  ['Genoux dans l’axe des orteils'], ['Genoux qui rentrent', 'Talons qui décollent'], 'Descends jusqu’à une chaise.', 'Descente en 3 secondes.', 'Sollicite fortement les genoux : arrête si une douleur apparaît.');
x('chair-squat', 'Assis-debout sur chaise', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios'], ['corps'], 'poly', 1, 1, 10, { genou: 2, hanche: 1 },
  ['Devant une chaise stable, pieds largeur de bassin.', 'Recule les fesses et assieds-toi doucement.', 'Relève-toi en poussant dans les talons.'],
  ['Contrôle la descente'], ['Se laisser tomber sur la chaise', 'Genoux qui rentrent'], 'Chaise plus haute, aide des mains.', 'Effleure la chaise sans t’asseoir.', 'Sollicite les genoux : réduis l’amplitude au moindre inconfort.');
x('bar-squat', 'Squat à la barre', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios', 'lombaires', 'abdos'], ['barre'], 'poly', 3, 3, 8, { genou: 2, dos: 2, hanche: 1, cheville: 1, epaule: 1 },
  ['Barre sur le haut du dos, pieds largeur d’épaules.', 'Recule les fesses et descends, buste fier.', 'Remonte en gardant le dos droit.'],
  ['Inspire et gaine avant de descendre'], ['Arrondir le bas du dos', 'Genoux qui rentrent'], 'Squat avec haltère.', 'Pause d’une seconde en bas.', 'Technique à apprendre avec un coach, sécurités réglées.');
x('leg-extension', 'Extension de jambes', 'jambes', 'knee-ext', ['quadris'], [], ['machine'], 'iso', 1, 2, 12, { genou: 2 },
  ['Dos calé, genoux alignés sur l’axe de la machine.', 'Tends les jambes sans à-coup.', 'Redescends lentement.'],
  ['Contracte la cuisse en haut'], ['Lancer la charge', 'Décoller les fesses'], 'Amplitude réduite.', 'Tiens 2 secondes jambes tendues.', 'Contrainte directe sur le genou : à éviter en cas de douleur, sauf avis d’un kiné.');
x('leg-curl', 'Leg curl assis', 'jambes', 'knee-flex', ['ischios'], ['mollets'], ['machine'], 'iso', 1, 2, 12, { genou: 1 },
  ['Dos calé, coussin derrière les chevilles.', 'Ramène les talons sous l’assise.', 'Reviens lentement, jambes presque tendues.'],
  ['Bassin immobile'], ['Donner un à-coup', 'Laisser remonter les poids d’un coup'], 'Charge plus légère.', 'Retour en 4 secondes.');
x('band-leg-curl', 'Flexion de jambe à l’élastique', 'jambes', 'knee-flex', ['ischios'], ['mollets'], ['élastiques'], 'iso', 1, 1, 12, { genou: 1 },
  ['Élastique fixé bas devant toi, autour d’une cheville, mains en appui.', 'Ramène le talon vers la fesse.', 'Redescends en freinant. Change de jambe.'],
  ['Genoux côte à côte'], ['Avancer le genou', 'Cambrer'], 'Sans élastique.', 'Tiens 2 secondes en haut.');
x('rdl-db', 'Soulevé roumain haltères', 'jambes', 'hinge', ['ischios', 'fessiers'], ['lombaires'], ['haltères'], 'poly', 2, 2, 10, { dos: 2, genou: 1, hanche: 1 },
  ['Debout, haltères devant les cuisses, genoux souples.', 'Recule les fesses et fais glisser les haltères le long des jambes, dos plat.', 'Redresse-toi en serrant les fessiers.'],
  ['Le mouvement vient des hanches'], ['Arrondir le dos', 'Plier les genoux comme un squat'], 'Descends jusqu’aux genoux seulement.', 'Descente en 4 secondes.');
x('rdl-bar', 'Soulevé roumain à la barre', 'jambes', 'hinge', ['ischios', 'fessiers'], ['lombaires', 'avantbras'], ['barre'], 'poly', 3, 3, 8, { dos: 2, genou: 1, hanche: 1 },
  ['Debout, barre contre les cuisses, genoux souples.', 'Recule les fesses, la barre reste collée aux jambes, dos plat.', 'Redresse-toi en serrant les fessiers.'],
  ['Regard devant toi, au sol'], ['Barre loin des jambes', 'Dos rond'], 'Version haltères.', 'Pause d’une seconde en bas.', 'Technique à apprendre avec un coach avant de charger.');
x('calf-machine', 'Mollets à la machine', 'jambes', 'calf', ['mollets'], [], ['machine'], 'iso', 1, 2, 15, { cheville: 2, dos: 1, genou: 1 },
  ['Épaules sous les coussins, avant des pieds sur la marche.', 'Monte sur la pointe des pieds.', 'Redescends lentement.'],
  ['Genoux souples'], ['Rebondir', 'Verrouiller les genoux'], 'Charge minimale.', 'Tiens 2 secondes en haut.');
// ---------- Fessiers ----------
x('hip-thrust-bar', 'Hip thrust à la barre', 'fessiers', 'hip-ext', ['fessiers'], ['ischios'], ['barre', 'banc'], 'poly', 2, 3, 10, { genou: 1, dos: 1, hanche: 1 },
  ['Haut du dos sur le banc, barre protégée sur les hanches.', 'Pousse dans les talons pour monter le bassin.', 'Redescends sans poser.'],
  ['Menton rentré, côtes basses'], ['Cambrer en haut', 'Pieds trop près des fesses'], 'Sans charge, ou au sol.', 'Tiens 2 secondes en haut.');
x('hip-thrust-db', 'Hip thrust avec haltère', 'fessiers', 'hip-ext', ['fessiers'], ['ischios'], ['haltères', 'banc'], 'poly', 1, 2, 12, { genou: 1, dos: 1, hanche: 1 },
  ['Haut du dos sur un banc ou un canapé, haltère sur les hanches.', 'Monte le bassin jusqu’à l’alignement genoux-épaules.', 'Redescends lentement.'],
  ['Tibias verticaux en haut'], ['Cambrer en haut', 'Pousser sur les orteils'], 'Sans haltère.', 'Tiens 3 secondes en haut.');
x('hip-thrust-machine', 'Hip thrust à la machine', 'fessiers', 'hip-ext', ['fessiers'], ['ischios'], ['machine'], 'poly', 1, 3, 12, { genou: 1, dos: 1, hanche: 1 },
  ['Dos contre le coussin, ceinture ou coussin sur les hanches.', 'Pousse dans les talons pour monter le bassin.', 'Redescends en contrôlant.'],
  ['Serre les fessiers en haut'], ['Cambrer', 'Amplitude trop courte'], 'Charge minimale.', 'Tiens 2 secondes en haut.');
x('abductor-machine', 'Machine abducteurs', 'fessiers', 'hip-abd', ['moyen'], ['fessiers'], ['machine'], 'iso', 1, 2, 15, { hanche: 2 },
  ['En position assise, dos calé, coussins à l’extérieur des genoux.', 'Écarte les jambes sans à-coup.', 'Reviens lentement, sans laisser claquer les poids.'],
  ['Bassin immobile'], ['Se balancer', 'Refermer trop vite'], 'Charge minimale.', 'Tiens 2 secondes jambes ouvertes.');
x('band-abduction', 'Abduction debout à l’élastique', 'fessiers', 'hip-abd', ['moyen'], ['fessiers'], ['élastiques'], 'iso', 1, 1, 12, { hanche: 2, genou: 1, cheville: 1 },
  ['Élastique autour des chevilles, une main en appui.', 'Écarte une jambe sur le côté, buste droit.', 'Reviens en freinant. Change de jambe.'],
  ['Pointe de pied vers l’avant'], ['Pencher le buste', 'Balancer la jambe'], 'Élastique au-dessus des genoux.', 'Tiens 2 secondes.');
x('cable-abduction', 'Abduction à la poulie', 'fessiers', 'hip-abd', ['moyen'], ['fessiers'], ['poulie'], 'iso', 2, 2, 12, { hanche: 2, genou: 1, cheville: 1 },
  ['De profil à la poulie basse, sangle à la cheville extérieure.', 'Écarte la jambe sur le côté.', 'Reviens lentement. Change de jambe.'],
  ['Main en appui, buste droit'], ['Pencher le buste', 'Tourner le pied vers l’extérieur'], 'Charge minimale.', 'Tiens 2 secondes.');
x('cable-kickback', 'Kickback fessier à la poulie', 'fessiers', 'hip-kick', ['fessiers'], ['ischios'], ['poulie'], 'iso', 2, 2, 12, { genou: 1, dos: 1, hanche: 1 },
  ['Face à la poulie basse, sangle à la cheville, mains en appui.', 'Emmène la jambe vers l’arrière en serrant le fessier.', 'Reviens lentement. Change de jambe.'],
  ['Bassin face à la machine'], ['Cambrer', 'Donner un coup de pied'], 'Charge minimale.', 'Tiens une seconde en arrière.');
// ---------- Abdominaux ----------
x('ab-machine', 'Machine à abdominaux', 'abdos', 'crunch', ['abdos'], ['obliques'], ['machine'], 'iso', 1, 2, 12, { dos: 2, nuque: 1 },
  ['Dos calé, mains sur les poignées.', 'Enroule le buste vers l’avant en expirant.', 'Reviens lentement.'],
  ['Le ventre travaille, pas les bras'], ['Tirer avec les bras', 'Mettre trop lourd'], 'Charge minimale.', 'Tiens une seconde enroulée.');
// ---------- Cardio ----------
x('treadmill', 'Marche sur tapis roulant', 'cardio', 'walk', ['coeur'], ['mollets', 'fessiers'], ['cardio'], 'cardio', 1, 1, '900', { genou: 1, cheville: 1 },
  ['Commence à plat, à une allure confortable.', 'Regard devant, bras libres.', 'Termine par 2 minutes plus lentes.'],
  ['Tu dois pouvoir parler'], ['S’accrocher aux barres', 'Partir trop vite'], 'Plus lent, sans pente.', 'Ajoute 2 à 4 % de pente.');
x('treadmill-run', 'Course sur tapis roulant', 'cardio', 'jog', ['coeur'], ['mollets', 'quadris', 'fessiers'], ['cardio'], 'cardio', 2, 2, '900', { genou: 2, cheville: 2, hanche: 1, dos: 1 },
  ['Marche 3 minutes, puis accélère peu à peu.', 'Petites foulées, au milieu du tapis.', 'Reviens à la marche avant de t’arrêter.'],
  ['Tu peux parler par phrases courtes', 'Clip de sécurité attaché'], ['S’accrocher aux barres', 'Descendre du tapis en marche'], 'Alterne marche et course.', 'Ajoute 1 % de pente avant d’accélérer.', 'Si tu reprends la course, commence par de courtes périodes.');
x('bike', 'Vélo d’appartement', 'cardio', 'walk', ['coeur'], ['quadris', 'mollets'], ['cardio'], 'cardio', 1, 2, '900', { genou: 1, hanche: 1 },
  ['Règle la selle : jambe presque tendue en bas.', 'Pédale de façon régulière.', 'Termine par 2 minutes sans résistance.'],
  ['Épaules relâchées'], ['Selle trop basse', 'Résistance trop forte d’emblée'], 'Résistance minimale.', 'Alterne 1 min soutenue, 2 min douces.', 'Une selle trop basse augmente la contrainte sur les genoux.');
x('elliptical', 'Vélo elliptique', 'cardio', 'walk', ['coeur'], ['fessiers', 'quadris'], ['cardio'], 'cardio', 1, 2, '900', { genou: 1, epaule: 1 },
  ['Pieds à plat sur les pédales, mains sur les poignées.', 'Pousse et tire de façon fluide.', 'Garde le dos droit.'],
  ['Talons posés'], ['Se pencher sur la machine', 'Rester sur la pointe des pieds'], 'Résistance minimale.', 'Alterne les allures.');
x('brisk-walk', 'Marche rapide', 'cardio', 'walk', ['coeur'], ['mollets', 'fessiers'], ['corps'], 'cardio', 1, 1, '1200', { genou: 1, cheville: 1 },
  ['Choisis un parcours plat et de bonnes chaussures.', 'Marche d’un pas soutenu, bras actifs.', 'Ralentis les 3 dernières minutes.'],
  ['Tu dois pouvoir parler'], ['Faire de trop grands pas'], '10 minutes suffisent.', 'Ajoute quelques montées.');
// ---------- Mobilité ----------
x('ham-stretch', 'Étirement arrière des cuisses', 'mobilite', 'mob-bas', ['ischios'], ['lombaires'], ['tapis'], 'mob', 1, 1, '40', { dos: 1 },
  ['En position assise, jambes devant toi, genoux légèrement pliés.', 'Incline le buste depuis les hanches.', 'Relâche en expirant.'],
  ['Étirement doux, jamais douloureux'], ['Arrondir le dos pour aller plus loin', 'Donner des à-coups'], 'Plie davantage les genoux.', 'Tiens 60 secondes.');
x('glute-stretch', 'Étirement des fessiers au sol', 'mobilite', 'mob-bas', ['fessiers'], ['moyen'], ['tapis'], 'mob', 1, 1, '40', { hanche: 1, genou: 1 },
  ['En position allongée, cheville posée sur la cuisse opposée.', 'Attrape l’arrière de la cuisse et ramène-la vers toi.', 'Respire, puis change de côté.'],
  ['Épaules relâchées au sol'], ['Appuyer sur le genou', 'Décoller la tête'], 'Garde le pied au sol.', 'Tiens 60 secondes.');
