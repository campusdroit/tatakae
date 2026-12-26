// Exercices de calisthénie qui manquaient à la bibliothèque. Même format que library.js ; poses dans js/art/moves.js et js/art3d/moves3d.js.
// La première étape décrit toujours la position de départ. REQ : prérequis [exercice, séries, répétitions ou secondes].
// Un exercice de TECH n'est jamais proposé automatiquement : js/core/calis.js vérifie d'abord les prérequis.
// Les seuils sont des repères généraux et prudents, non validés par un professionnel.
import { MORE, x } from './library.js';

const EACH = 'Les répétitions se comptent pour chaque côté';

// ---------- Pousser ----------
x('scap-pushup', 'Pompes d’omoplates', 'epaules', 'support', ['trapezes', 'pecs'], ['deltoides', 'abdos'], ['tapis'], 'iso', 1, 1, 8, { epaule: 1, poignet: 1, genou: 1 },
  ['À quatre pattes, mains sous les épaules, bras tendus.', 'Laisse la poitrine descendre entre les épaules, sans plier les coudes.', 'Repousse le sol pour écarter les omoplates.'],
  ['Le mouvement ne fait que quelques centimètres'], ['Plier les coudes', 'Arrondir tout le dos'], 'Contre un mur.', 'En planche, jambes tendues.');
x('decline-pushup', 'Pompes, pieds surélevés', 'pecs', 'push-h', ['pecs'], ['deltoides', 'triceps', 'abdos'], ['corps', 'tapis'], 'poly', 3, 3, 6, { epaule: 2, coude: 2, poignet: 2, dos: 1 },
  ['Mains au sol sous les épaules, pieds sur un support bas et stable, corps en ligne.', 'Descends la poitrine vers le sol, coudes à 45°.', 'Repousse le sol sans laisser le bassin tomber.'],
  ['Commence avec un support de la hauteur d’une marche'], ['Creuser le dos', 'Choisir tout de suite un support haut'], 'Pieds au sol.', 'Support un peu plus haut.', 'Cale le support contre un mur : il ne doit ni rouler ni glisser.');
x('diamond-pushup', 'Pompes, mains rapprochées', 'triceps', 'push-h', ['triceps', 'pecs'], ['deltoides', 'abdos'], ['corps', 'tapis'], 'poly', 3, 3, 5, { epaule: 2, coude: 2, poignet: 2 },
  ['En planche bras tendus, mains rapprochées sous la poitrine.', 'Descends en gardant les coudes près des côtes.', 'Repousse le sol, corps toujours en ligne.'],
  ['Les mains n’ont pas besoin de se toucher'], ['Coudes qui partent sur les côtés', 'Poignets douloureux que l’on ignore'], 'Sur les genoux, mains rapprochées.', 'Descends en 3 secondes.');
x('archer-pushup', 'Pompes d’archer', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides', 'abdos'], ['corps', 'tapis'], 'poly', 3, 3, 3, { epaule: 2, coude: 2, poignet: 2 },
  ['En planche, mains nettement plus larges que les épaules, doigts un peu tournés vers l’extérieur.', 'Descends vers une main en gardant l’autre bras tendu.', 'Repousse le sol pour revenir au milieu, puis change de côté.'],
  [EACH, 'Épaules et bassin restent à la même hauteur'], ['Tourner le buste', 'S’affaisser dans l’épaule'], 'Sur les genoux, ou amplitude réduite.', 'Descends en 3 secondes.');
x('bench-dip', 'Dips sur chaise, genoux pliés', 'triceps', 'dip', ['triceps'], ['pecs', 'deltoides'], ['corps'], 'poly', 2, 2, 8, { epaule: 2, coude: 1, poignet: 2 },
  ['Mains au bord d’une chaise calée contre un mur, bras tendus, fesses juste devant l’assise, genoux pliés.', 'Descends de quelques centimètres en pliant les coudes vers l’arrière.', 'Repousse la chaise pour remonter.'],
  ['Reste petit : les coudes ne dépassent pas l’angle droit', 'Épaules loin des oreilles'], ['Descendre trop bas', 'S’éloigner de la chaise'], 'Garde plus de poids dans les pieds.', 'Allonge un peu les jambes.', 'Si l’avant de l’épaule tire, arrête et choisis les pompes mains rapprochées contre un mur.');
x('support-hold', 'Appui tendu aux barres', 'triceps', 'dip', ['triceps', 'dorsaux'], ['deltoides', 'pecs', 'abdos'], ['parallèles'], 'poly', 2, 2, '10', { epaule: 2, coude: 1, poignet: 1 },
  ['Entre deux barres parallèles stables, mains sur les barres, pieds encore au sol.', 'Tends les bras et décolle les pieds.', 'Pousse les épaules vers le bas et tiens, puis repose les pieds.'],
  ['Cou long, coudes tendus'], ['Hausser les épaules', 'Se balancer'], 'Garde la pointe des pieds au sol.', 'Tiens plus longtemps, genoux remontés.', 'Deux chaises ne remplacent pas des barres : elles peuvent basculer.');
x('negative-dip', 'Dips négatifs', 'triceps', 'dip', ['triceps', 'pecs'], ['deltoides'], ['parallèles'], 'poly', 3, 3, 3, { epaule: 2, coude: 2, poignet: 1 },
  ['En appui bras tendus sur les barres, épaules basses.', 'Descends en 3 à 5 secondes, jusqu’à ce que les coudes soient à angle droit.', 'Repose les pieds et remonte en t’aidant des jambes.'],
  ['Seule la descente compte'], ['Se laisser tomber', 'Descendre sous l’angle droit'], 'Garde un pied en appui léger.', 'Descente de 5 secondes.', 'Peu de répétitions et 48 h de repos : les épaules sont très sollicitées.');
x('dip', 'Dips', 'triceps', 'dip', ['triceps', 'pecs'], ['deltoides', 'abdos'], ['parallèles'], 'poly', 3, 3, 3, { epaule: 2, coude: 2, poignet: 1 },
  ['En appui bras tendus sur deux barres parallèles stables, épaules basses.', 'Descends, buste un peu incliné, jusqu’à l’angle droit des coudes.', 'Pousse pour revenir bras tendus.'],
  ['Contrôle la descente'], ['Descendre trop bas', 'Hausser les épaules'], 'Fais seulement la descente.', 'Une pause d’une seconde en bas.', 'Une gêne à l’avant de l’épaule est un signal d’arrêt.');
x('pike-pushup', 'Pompes en V', 'epaules', 'push-v', ['deltoides'], ['triceps', 'trapezes', 'abdos'], ['corps', 'tapis'], 'poly', 3, 3, 4, { epaule: 2, coude: 2, poignet: 2, nuque: 1 },
  ['Mains et pieds au sol, bassin haut, corps en V renversé.', 'Plie les coudes et approche le haut de la tête du sol, un peu devant les mains.', 'Repousse le sol jusqu’à tendre les bras.'],
  ['La tête ne porte jamais de poids'], ['Laisser le bassin descendre', 'Écarter les coudes'], 'Mains sur un support stable.', 'Rapproche les pieds des mains.');

// ---------- Tirer ----------
x('inverted-row', 'Tirage sous une barre basse', 'dos', 'pull-h', ['dorsaux', 'trapezes'], ['biceps', 'deltArr', 'abdos'], ['barre'], 'poly', 2, 2, 6, { epaule: 1, coude: 1, dos: 1 },
  ['Sous une barre fixée à hauteur de hanches, bras tendus, corps en ligne, talons au sol.', 'Tire la poitrine vers la barre en serrant les omoplates.', 'Redescends lentement, bras tendus.'],
  ['Le corps monte d’un seul bloc'], ['Laisser tomber le bassin', 'Hausser les épaules'], 'Barre plus haute, ou genoux pliés.', 'Barre plus basse.', 'La barre doit être bloquée dans un support prévu pour cela. Jamais un balai entre deux chaises.');
x('chinup', 'Tractions, paumes vers toi', 'dos', 'pull-v', ['dorsaux', 'biceps'], ['trapezes', 'abdos'], ['traction'], 'poly', 3, 3, 3, { epaule: 2, coude: 2, poignet: 1 },
  ['En suspension, paumes tournées vers toi, mains à la largeur des épaules.', 'Descends les épaules, puis tire jusqu’à passer le menton au-dessus de la barre.', 'Redescends lentement, bras presque tendus.'],
  ['Les biceps aident davantage que paumes vers l’avant'], ['Donner un élan', 'Avancer la tête'], 'Avec un élastique, ou seulement la descente.', 'Une pause d’une seconde en haut.', 'Vérifie que la barre est bien fixée.');

// ---------- Jambes ----------
x('reverse-lunge', 'Fentes arrière', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios', 'moyen', 'mollets'], ['corps'], 'poly', 2, 2, 6, { genou: 2, hanche: 1, cheville: 1 },
  ['Debout, pieds à la largeur des hanches, un appui à portée de main.', 'Recule un pied et descends à la verticale.', 'Pousse dans le pied avant pour revenir debout. Fais toutes les répétitions, puis change de côté.'],
  [EACH, 'Le poids reste sur le pied avant'], ['Genou avant qui rentre', 'Pas trop court'], 'Descends à moitié, une main sur un appui.', 'Une pause d’une seconde en bas.');
x('bulgarian-squat', 'Fente, pied arrière surélevé', 'jambes', 'squat', ['quadris', 'fessiers'], ['moyen', 'ischios'], ['corps'], 'poly', 3, 3, 6, { genou: 2, hanche: 2, cheville: 1 },
  ['Dos à un support bas et stable, le dessus d’un pied posé dessus, l’autre pied loin devant.', 'Descends à la verticale sur la jambe avant.', 'Remonte en poussant dans tout le pied. Fais toutes les répétitions, puis change de côté.'],
  [EACH, 'Un mur ou un meuble à portée de main'], ['Pousser avec la jambe arrière', 'Pied avant trop près du support'], 'Pied arrière au sol.', 'Descends en 3 secondes.');
x('box-pistol', 'Assis-debout sur une jambe', 'jambes', 'squat', ['quadris', 'fessiers'], ['moyen', 'abdos'], ['corps'], 'poly', 3, 3, 4, { genou: 2, hanche: 1, cheville: 1 },
  ['Debout devant une chaise calée contre un mur, un pied légèrement décollé devant toi.', 'Recule les fesses et assieds-toi lentement sur une seule jambe.', 'Penche le buste et relève-toi. Fais toutes les répétitions, puis change de côté.'],
  [EACH, 'Le genou suit la direction des orteils'], ['Se laisser tomber sur la chaise', 'Genou qui rentre'], 'Pose l’autre pied pour remonter.', 'Assise plus basse.');
x('assisted-pistol', 'Squat sur une jambe avec appui', 'jambes', 'squat', ['quadris', 'fessiers'], ['moyen', 'flechisseurs', 'abdos'], ['corps'], 'poly', 3, 3, 3, { genou: 2, hanche: 1, cheville: 2 },
  ['Debout sur une jambe, l’autre tendue devant, les mains sur un appui fixe.', 'Descends lentement, aussi bas que tu contrôles.', 'Remonte en t’aidant des mains autant que nécessaire. Puis change de côté.'],
  [EACH, 'Talon au sol du début à la fin'], ['Talon qui se décolle', 'Se laisser tomber en bas'], 'Descends moins bas.', 'Aide-toi d’une seule main, puis de deux doigts.', 'Une douleur au genou est un signal d’arrêt, pas une étape normale.');
x('pistol-squat', 'Pistol squat', 'jambes', 'squat', ['quadris', 'fessiers'], ['moyen', 'flechisseurs', 'abdos'], ['corps'], 'poly', 3, 3, 2, { genou: 2, hanche: 2, cheville: 2 },
  ['Debout sur une jambe, l’autre tendue devant toi, bras devant pour l’équilibre.', 'Descends lentement jusqu’en bas, talon au sol.', 'Remonte sans élan. Puis change de côté.'],
  [EACH, 'Un appui reste à portée de main'], ['Rebondir en bas', 'Talon qui se décolle'], 'Avec un appui, ou en t’asseyant sur une chaise.', 'Une pause d’une seconde en bas.', 'Mouvement très exigeant pour les genoux et les chevilles. Il n’est pas nécessaire pour avoir des jambes fortes.');

// ---------- Tronc ----------
x('mountain-climber', 'Mountain climbers lents', 'abdos', 'plank', ['abdos'], ['flechisseurs', 'deltoides', 'obliques'], ['tapis'], 'gainage', 2, 2, 10, { epaule: 1, poignet: 2, hanche: 1, dos: 1 },
  ['En planche bras tendus, mains sous les épaules.', 'Ramène un genou vers la poitrine, sans bouger le bassin.', 'Repose le pied et alterne, lentement et sans saut.'],
  ['Compte chaque genou', 'Ici, la lenteur fait le travail'], ['Monter les fesses', 'Sauter d’un pied à l’autre'], 'Mains sur un plan de travail ou une table stable.', 'Tiens 2 secondes genou à la poitrine.');
x('tuck-hollow', 'Gainage creux, genoux pliés', 'abdos', 'deadbug', ['abdos'], ['flechisseurs'], ['tapis'], 'gainage', 2, 2, '15', { dos: 1, nuque: 1, hanche: 1 },
  ['Sur le dos, genoux au-dessus des hanches, bas du dos plaqué au sol.', 'Décolle la tête et les épaules, bras tendus vers les pieds.', 'Tiens en respirant, puis repose la tête.'],
  ['Le bas du dos ne quitte jamais le sol'], ['Tirer sur la nuque', 'Bloquer la respiration'], 'Garde la tête posée au sol.', 'Allonge une jambe, puis l’autre.');
x('hollow-rock', 'Bascule en gainage creux', 'abdos', 'deadbug', ['abdos'], ['flechisseurs', 'quadris'], ['tapis'], 'gainage', 3, 3, 6, { dos: 2, nuque: 1, hanche: 1 },
  ['Sur le dos, en gainage creux : épaules et jambes décollées, corps en forme de banane.', 'Bascule doucement vers l’avant sans changer de forme.', 'Laisse revenir vers l’arrière, toujours d’un seul bloc.'],
  ['Tout petit mouvement, forme constante'], ['Donner un élan avec les jambes', 'Creuser le dos'], 'Genoux pliés.', 'Bras tendus derrière la tête.');
x('hanging-knee-raise', 'Relevés de genoux à la barre', 'abdos', 'crunch', ['abdos'], ['flechisseurs', 'avantbras', 'dorsaux'], ['traction'], 'gainage', 3, 2, 5, { epaule: 2, coude: 1, hanche: 1, poignet: 1 },
  ['En suspension, épaules actives, loin des oreilles.', 'Monte les genoux vers la poitrine en enroulant le bassin.', 'Redescends lentement, sans te balancer.'],
  ['Immobilise-toi entre deux répétitions'], ['Prendre de l’élan', 'Se laisser pendre dans les épaules'], 'Un genou après l’autre.', 'Tiens 2 secondes en haut.', 'Vérifie que la barre est bien fixée. Descends en reposant les pieds, sans sauter.');
x('hanging-leg-raise', 'Relevés de jambes tendues à la barre', 'abdos', 'crunch', ['abdos', 'flechisseurs'], ['quadris', 'avantbras', 'dorsaux'], ['traction'], 'gainage', 3, 3, 3, { epaule: 2, coude: 1, hanche: 2, dos: 1, poignet: 1 },
  ['En suspension, épaules actives, jambes tendues.', 'Monte les jambes jusqu’à l’horizontale.', 'Redescends lentement, sans te balancer.'],
  ['Genoux souples si l’arrière des cuisses tire'], ['Balancer le corps', 'Creuser le bas du dos en bas'], 'Genoux pliés.', 'Monte un peu plus haut.', 'Vérifie que la barre est bien fixée.');

// ---------- Appuis sur les mains et équilibre ----------
x('wrist-prep', 'Préparation des poignets', 'mobilite', 'mob-haut', ['avantbras'], [], ['tapis'], 'mob', 1, 1, '40', { poignet: 1 },
  ['À quatre pattes, mains à plat, doigts vers l’avant.', 'Avance doucement les épaules au-dessus des mains, puis reviens.', 'À mi-temps, tourne un peu les doigts vers l’extérieur.'],
  ['Peu de poids, petite amplitude'], ['Forcer l’angle du poignet', 'Décoller la paume'], 'Fais-le debout, mains sur une table.', 'Reste une respiration en avant.', 'Fourmillements ou douleur vive : arrête.');
x('crow-lean', 'Corbeau, bascule avant', 'epaules', 'support', ['deltoides', 'abdos'], ['triceps', 'avantbras', 'pecs'], ['tapis'], 'gainage', 2, 2, '10', { poignet: 2, epaule: 1, coude: 1, genou: 1, hanche: 1 },
  ['En position accroupie, mains à plat largeur d’épaules, doigts écartés.', 'Pose les genoux contre l’arrière des bras, coudes légèrement pliés.', 'Avance le poids dans les mains, orteils au sol, et tiens.'],
  ['Regarde le sol devant tes mains, pas tes pieds'], ['Regarder vers soi', 'Fléchir les poignets d’un coup'], 'Pose les pieds sur une cale ou un livre épais.', 'Allège encore les orteils.', 'Place un coussin devant toi.');
x('crow-one-foot', 'Corbeau, un pied décollé', 'epaules', 'support', ['deltoides', 'abdos'], ['triceps', 'avantbras', 'pecs'], ['tapis'], 'gainage', 3, 2, '6', { poignet: 2, epaule: 1, coude: 1, genou: 1, hanche: 1 },
  ['Dans la bascule du corbeau, genoux contre l’arrière des bras.', 'Décolle un pied, talon vers les fesses.', 'Repose-le, puis essaie l’autre.'],
  ['Le poids avance, les pieds suivent'], ['Sauter pour décoller', 'Laisser les coudes s’ouvrir'], 'Reste en bascule, les deux pieds au sol.', 'Les orteils du deuxième pied frôlent le sol.', 'Place un coussin devant toi.');
x('crow', 'Corbeau (crow pose)', 'epaules', 'support', ['deltoides', 'abdos'], ['triceps', 'avantbras', 'pecs'], ['tapis'], 'gainage', 3, 3, '5', { poignet: 2, epaule: 2, coude: 1, genou: 1, hanche: 1 },
  ['En position accroupie, mains à plat largeur d’épaules, genoux contre l’arrière des bras.', 'Avance jusqu’à ce que les deux pieds se décollent, sans sauter.', 'Arrondis le haut du dos, repousse le sol et tiens. Reviens en reposant les pieds.'],
  ['Regard un peu devant les mains'], ['Regarder ses pieds', 'Sauter dans la position'], 'Garde un pied au sol.', 'Rapproche les talons des fesses et tiens plus longtemps.', 'Place un coussin devant toi : la chute se fait vers l’avant.');
x('lsit-feet', 'L-sit, pieds au sol', 'abdos', 'support', ['triceps', 'abdos'], ['dorsaux', 'flechisseurs', 'quadris'], ['corps'], 'gainage', 2, 2, '10', { poignet: 2, epaule: 1, coude: 1, hanche: 1 },
  ['En position assise, jambes devant toi, mains sur deux cales stables de chaque côté des hanches.', 'Pousse dans les mains pour décoller les fesses, talons au sol.', 'Tiens épaules basses, puis redescends doucement.'],
  ['Cherche à t’éloigner des cales, cou long'], ['Hausser les épaules', 'Plier les coudes'], 'Plie les genoux et garde plus de poids dans les pieds.', 'Allège un talon, puis l’autre.', 'Cales larges et stables, posées sur un sol qui ne glisse pas.');
x('tuck-lsit', 'L-sit groupé', 'abdos', 'support', ['abdos', 'triceps'], ['dorsaux', 'flechisseurs'], ['corps'], 'gainage', 3, 3, '6', { poignet: 2, epaule: 2, coude: 1, hanche: 1 },
  ['En position assise entre deux cales stables, genoux pliés, bras tendus.', 'Pousse dans les mains et décolle les fesses, puis les pieds.', 'Tiens genoux près de la poitrine, puis repose les pieds.'],
  ['Épaules basses, coudes tendus'], ['Hausser les épaules', 'Se laisser retomber'], 'Garde un pied au sol.', 'Éloigne un peu les genoux.', 'Cales larges et stables.');
x('one-leg-lsit', 'L-sit, une jambe tendue', 'abdos', 'support', ['abdos', 'triceps'], ['flechisseurs', 'quadris', 'dorsaux'], ['corps'], 'gainage', 3, 3, '5', { poignet: 2, epaule: 2, coude: 1, hanche: 2 },
  ['En L-sit groupé, bras tendus sur deux cales stables.', 'Tends une jambe devant toi, l’autre reste pliée.', 'Tiens, reviens groupé, puis change de jambe à la série suivante.'],
  ['Le bassin reste à la même hauteur'], ['Se pencher en arrière', 'Plier les coudes'], 'Tends la jambe à moitié.', 'Tends presque la deuxième jambe.', 'Une crampe à l’avant de la cuisse est fréquente : repose et relâche.');
x('l-sit', 'L-sit', 'abdos', 'support', ['abdos', 'triceps'], ['flechisseurs', 'quadris', 'dorsaux'], ['corps'], 'gainage', 3, 3, '5', { poignet: 2, epaule: 2, coude: 1, hanche: 2 },
  ['En position assise, jambes tendues, mains sur deux cales stables à côté des hanches.', 'Pousse dans les mains et décolle tout le corps, jambes à l’horizontale.', 'Tiens en respirant, puis redescends doucement.'],
  ['Épaules basses, coudes tendus, pointes de pieds loin devant'], ['Hausser les épaules', 'Bloquer la respiration'], 'Une seule jambe tendue.', 'Tiens plus longtemps, ou des cales plus basses.', 'Cales larges et stables.');
x('pike-hold', 'Position en V, mains au sol', 'epaules', 'inversion', ['deltoides'], ['trapezes', 'triceps', 'abdos'], ['tapis'], 'gainage', 2, 2, '20', { poignet: 2, epaule: 1, nuque: 1 },
  ['À quatre pattes, mains à plat, largeur d’épaules.', 'Monte le bassin, corps en V renversé, genoux souples.', 'Repousse le sol, tête entre les bras, et tiens.'],
  ['Pousse le sol loin de toi'], ['Laisser la tête porter du poids', 'S’affaisser dans les épaules'], 'Mains sur un support stable.', 'Rapproche les pieds des mains.');
x('wall-l', 'Équerre, pieds au mur', 'epaules', 'inversion', ['deltoides'], ['trapezes', 'triceps', 'abdos'], ['tapis'], 'gainage', 3, 3, '10', { poignet: 2, epaule: 2, nuque: 1, coude: 1 },
  ['À quatre pattes, dos au mur, talons contre le mur, mains à une longueur de jambe.', 'Marche avec les pieds sur le mur jusqu’à la hauteur des hanches.', 'Bassin au-dessus des épaules, repousse le sol et tiens. Redescends un pied après l’autre.'],
  ['Regard entre les mains'], ['Creuser le dos', 'Attendre l’épuisement pour redescendre'], 'Pieds plus bas sur le mur.', 'Lève une jambe vers le plafond.', 'Pieds nus ou semelles qui accrochent. Libère l’espace autour de toi.');
x('wall-handstand', 'Équilibre sur les mains, ventre au mur', 'epaules', 'inversion', ['deltoides'], ['trapezes', 'triceps', 'abdos'], ['tapis'], 'gainage', 3, 3, '10', { poignet: 2, epaule: 2, nuque: 1, coude: 1, dos: 1 },
  ['En équerre, pieds au mur, dos vers la pièce.', 'Marche avec les pieds vers le haut et rapproche les mains du mur, peu à peu.', 'Tiens bras tendus, côtes rentrées. Redescends en marchant, avant d’avoir les bras fatigués.'],
  ['Garde toujours la force de redescendre'], ['Creuser le dos', 'Aller trop près du mur dès le début'], 'Reste plus loin du mur, corps en diagonale.', 'Rapproche un peu les mains.', 'Libère l’espace autour de toi. Apprends d’abord à redescendre en marchant.');
x('wall-float', 'Équilibre au mur, un pied décollé', 'epaules', 'inversion', ['deltoides', 'abdos'], ['trapezes', 'triceps', 'avantbras'], ['tapis'], 'gainage', 3, 3, 3, { poignet: 2, epaule: 2, nuque: 1, coude: 1, dos: 1 },
  ['Ventre face au mur, en équilibre sur les mains, bras tendus.', 'Décolle un pied du mur et cherche l’équilibre avec les doigts.', 'Repose-le, puis change de pied.'],
  ['Compte chaque pied', 'Les doigts freinent, comme les orteils quand tu es debout'], ['Pousser fort dans le mur', 'Creuser le dos'], 'Garde les deux pieds au mur.', 'Décolle le deuxième pied une seconde.', 'Libère l’espace autour de toi. Arrête avant la fatigue des bras.');
x('handstand', 'Équilibre sur les mains (handstand)', 'epaules', 'inversion', ['deltoides', 'abdos'], ['trapezes', 'triceps', 'avantbras'], ['tapis'], 'gainage', 3, 3, '3', { poignet: 2, epaule: 2, nuque: 1, coude: 1, dos: 1 },
  ['Debout, un grand pas en avant, bras levés, espace libre autour de toi.', 'Pose les mains à plat et monte une jambe, puis l’autre, sans élan excessif.', 'Aligne poignets, épaules, bassin et pieds. Redescends une jambe après l’autre.'],
  ['Regard entre les mains', 'Chaque essai compte, même une seconde'], ['Monter avec trop d’élan', 'Plier les coudes'], 'Contre un mur.', 'Ajoute une seconde à la fois.', 'Apprends à sortir sur le côté, en pivotant sur une main. Fais-toi accompagner si tu peux.');

// ---------- Prérequis ----------
// À maîtriser avant d'essayer. Les exercices déjà présents dans la bibliothèque y figurent aussi.
export const REQ = {
  'negative-pushup': [['knee-pushup', 3, 8]], pushup: [['knee-pushup', 3, 10]], 'decline-pushup': [['pushup', 3, 10]], 'diamond-pushup': [['pushup', 3, 8]], 'archer-pushup': [['decline-pushup', 3, 8], ['diamond-pushup', 3, 8]],
  'bench-dip': [['incline-pushup', 3, 8]], 'support-hold': [['bench-dip', 3, 8]], 'negative-dip': [['support-hold', 3, 15], ['pushup', 3, 5]], dip: [['negative-dip', 3, 5]],
  'pike-pushup': [['pushup', 3, 8], ['pike-hold', 3, 20]],
  'scap-pull': [['dead-hang', 3, 15]], 'band-pullup': [['scap-pull', 3, 6]], 'negative-pullup': [['scap-pull', 3, 8]], chinup: [['negative-pullup', 3, 3]], pullup: [['negative-pullup', 3, 4]],
  'split-squat': [['squat', 3, 10]], 'reverse-lunge': [['squat', 3, 10]], 'bulgarian-squat': [['split-squat', 3, 10], ['one-leg-stand', 2, 30]], 'box-pistol': [['split-squat', 3, 10], ['one-leg-stand', 2, 30]], 'assisted-pistol': [['box-pistol', 3, 6]], 'pistol-squat': [['assisted-pistol', 3, 6], ['one-leg-reach', 2, 6]],
  'mountain-climber': [['high-plank', 2, 20]], 'plank-tap': [['high-plank', 3, 30]], 'side-plank': [['side-plank-knee', 2, 30]], 'tuck-hollow': [['dead-bug', 2, 8]], 'hollow-hold': [['tuck-hollow', 3, 20]], 'hollow-rock': [['hollow-hold', 3, 20]],
  'hanging-knee-raise': [['dead-hang', 3, 20], ['dead-bug', 2, 8]], 'hanging-leg-raise': [['hanging-knee-raise', 3, 8]],
  'crow-lean': [['high-plank', 2, 20]], 'crow-one-foot': [['crow-lean', 3, 15]], crow: [['crow-one-foot', 3, 8]],
  'lsit-feet': [['high-plank', 2, 20]], 'tuck-lsit': [['lsit-feet', 3, 15], ['tuck-hollow', 2, 20]], 'one-leg-lsit': [['tuck-lsit', 3, 12]], 'l-sit': [['one-leg-lsit', 3, 8], ['hollow-hold', 2, 20]],
  'pike-hold': [['high-plank', 2, 20]], 'wall-l': [['pike-hold', 3, 25], ['high-plank', 3, 30]], 'wall-handstand': [['wall-l', 3, 20]], 'wall-float': [['wall-handstand', 3, 30]], handstand: [['wall-float', 3, 6], ['wall-handstand', 3, 40]],
};
const TECH = ['decline-pushup', 'diamond-pushup', 'archer-pushup', 'support-hold', 'negative-dip', 'dip', 'pike-pushup', 'chinup', 'bulgarian-squat', 'box-pistol', 'assisted-pistol', 'pistol-squat', 'hollow-rock', 'hanging-knee-raise', 'hanging-leg-raise', 'crow-lean', 'crow-one-foot', 'crow', 'lsit-feet', 'tuck-lsit', 'one-leg-lsit', 'l-sit', 'wall-l', 'wall-handstand', 'wall-float', 'handstand'];
for (const e of MORE) if (TECH.includes(e.id)) e.tech = true;
