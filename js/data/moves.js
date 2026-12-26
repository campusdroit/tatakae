// Exercices d'apprentissage : poids du corps, tractions, équilibre, souplesse et mobilité.
// Même format que library.js (une ligne x(...)), poses dans js/art/moves.js.
// LADDERS relie les variantes d'un même geste, de la plus accessible à la plus exigeante.
// Durées des exercices « de chaque côté » : total des deux côtés, on change à mi-temps.
import { x } from './library.js';

const BOTH = 'Change de côté à mi-temps.';

// ---------- Pompes et bras ----------
x('close-wall-pushup', 'Pompes serrées contre le mur', 'triceps', 'ext-tri', ['triceps'], ['pecs', 'deltoides'], ['corps'], 'poly', 1, 1, 10, { poignet: 1, epaule: 1, coude: 1 },
  ['Face au mur, à une longueur de bras, mains sous la ligne des épaules.', 'Plie les coudes en les gardant près des côtes.', 'Repousse le mur sans bloquer les coudes.'],
  ['Corps droit de la tête aux talons'], ['Écarter les coudes', 'Creuser le dos'], 'Rapproche les pieds du mur.', 'Recule les pieds de quelques centimètres.');
x('knee-pushup', 'Pompes sur les genoux', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides', 'abdos'], ['corps', 'tapis'], 'poly', 2, 2, 8, { epaule: 2, coude: 1, poignet: 2, genou: 1 },
  ['À quatre pattes, avance les mains : épaules, bassin et genoux forment une ligne.', 'Descends la poitrine entre les mains, coudes à 45°.', 'Repousse le sol en gardant le bassin aligné.'],
  ['Serre les fesses', 'Appui juste au-dessus des genoux, sur un tapis épais'], ['Laisser les fesses en arrière', 'Ne descendre que la tête'], 'Mains sur une table ou un plan de travail.', 'Descends en 3 secondes.');
x('negative-pushup', 'Pompes négatives', 'pecs', 'push-h', ['pecs'], ['triceps', 'deltoides', 'abdos'], ['corps', 'tapis'], 'poly', 2, 3, 4, { epaule: 2, coude: 2, poignet: 2 },
  ['Pars bras tendus, corps droit, sur la pointe des pieds.', 'Descends le plus lentement possible, en 3 à 5 secondes.', 'Pose les genoux, puis remonte comme tu peux : seule la descente compte.'],
  ['Le corps descend d’un seul bloc'], ['Se laisser tomber à la fin', 'Laisser le bassin descendre en premier'], 'Descente de 2 secondes, ou sur les genoux.', 'Descente de 5 secondes.', 'Arrête la série dès que tu ne contrôles plus la descente.');

// ---------- Dos et tractions ----------
x('prone-pull', 'Tirage au sol sur le ventre', 'dos', 'pull-h', ['trapezes', 'dorsaux'], ['deltArr', 'lombaires'], ['tapis'], 'poly', 1, 1, 10, { epaule: 1, dos: 1, nuque: 1 },
  ['Sur le ventre, front près du sol, bras tendus devant toi.', 'Décolle légèrement la poitrine et ramène les coudes vers les côtes.', 'Serre les omoplates, puis allonge les bras.'],
  ['Regard vers le sol, nuque longue'], ['Relever la tête', 'Monter trop haut en cambrant'], 'Garde le front posé au sol.', 'Tiens 3 secondes, omoplates serrées.');
x('superman', 'Extension du dos au sol', 'dos', 'back-ext', ['lombaires'], ['fessiers', 'trapezes'], ['tapis'], 'iso', 1, 1, 10, { dos: 2, nuque: 1, epaule: 1 },
  ['Sur le ventre, bras devant toi, front près du sol.', 'Allonge-toi en décollant à peine les bras et les jambes.', 'Tiens une seconde, puis relâche.'],
  ['Cherche à t’allonger, pas à monter'], ['Donner un élan', 'Casser la nuque vers l’arrière'], 'Lève seulement un bras et la jambe opposée.', 'Tiens 3 secondes en haut.');
x('dead-hang', 'Suspension à la barre', 'dos', 'pull-v', ['dorsaux', 'avantbras'], ['deltoides', 'trapezes'], ['traction'], 'poly', 1, 2, '15', { epaule: 2, coude: 1, poignet: 1 },
  ['Attrape la barre à la largeur des épaules, en montant sur un appui stable.', 'Laisse le corps s’allonger, épaules actives, loin des oreilles.', 'Redescends en reposant les pieds, sans sauter.'],
  ['Respire calmement'], ['Se laisser pendre dans les épaules', 'Lâcher la barre d’un coup'], 'Garde la pointe des pieds au sol ou sur une chaise stable.', 'Tiens plus longtemps, sans serrer les dents.', 'Vérifie que la barre est bien fixée avant chaque séance.');
x('scap-pull', 'Tractions d’omoplates', 'dos', 'pull-v', ['dorsaux', 'trapezes'], ['avantbras'], ['traction'], 'poly', 2, 2, 6, { epaule: 2, coude: 1, poignet: 1 },
  ['En suspension, bras tendus.', 'Sans plier les coudes, descends les épaules : ton corps monte de quelques centimètres.', 'Relâche lentement.'],
  ['Le mouvement est tout petit, c’est normal'], ['Plier les coudes', 'Balancer les jambes'], 'Garde les pieds en appui léger.', 'Tiens 2 secondes, épaules basses.');
x('band-pullup', 'Tractions avec élastique', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes', 'abdos'], ['traction', 'élastiques'], 'poly', 2, 3, 5, { epaule: 2, coude: 2 },
  ['Passe un élastique épais autour de la barre et place un pied ou un genou dedans.', 'Descends les épaules, puis tire la poitrine vers la barre.', 'Redescends lentement, bras presque tendus.'],
  ['Omoplates basses avant de tirer'], ['Rebondir dans l’élastique', 'Avancer la tête pour passer la barre'], 'Élastique plus épais : il aide davantage.', 'Élastique plus fin.', 'Vérifie l’état de l’élastique et tiens-le en plaçant ou en retirant le pied : il peut revenir d’un coup.');
x('negative-pullup', 'Tractions négatives', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes', 'abdos'], ['traction'], 'poly', 3, 3, 3, { epaule: 2, coude: 2 },
  ['Monte sur une chaise stable pour arriver menton au-dessus de la barre.', 'Décolle les pieds et descends en 3 à 5 secondes.', 'Repose les pieds et remonte avec la chaise.'],
  ['Contrôle jusqu’en bas'], ['Se laisser tomber à mi-chemin', 'Hausser les épaules'], 'Garde un pied en appui léger.', 'Descente de 5 secondes.', 'Très exigeant pour les coudes : peu de répétitions, et 48 h de repos.');
x('pullup', 'Tractions', 'dos', 'pull-v', ['dorsaux'], ['biceps', 'trapezes', 'abdos'], ['traction'], 'poly', 3, 3, 3, { epaule: 2, coude: 2 },
  ['En suspension, mains à la largeur des épaules, épaules basses.', 'Tire les coudes vers les côtes jusqu’à passer le menton au-dessus de la barre.', 'Redescends lentement, bras presque tendus.'],
  ['Les paumes vers toi rendent le geste un peu plus facile'], ['Donner un élan avec les jambes', 'Lâcher la descente'], 'Avec un élastique.', 'Une pause d’une seconde en haut.');

// ---------- Jambes et fessiers ----------
x('squat', 'Squat sans charge', 'jambes', 'squat', ['quadris', 'fessiers'], ['ischios', 'abdos'], ['corps'], 'poly', 1, 2, 10, { genou: 2, hanche: 1, cheville: 1, dos: 1 },
  ['Pieds à la largeur des épaules, bras devant toi.', 'Recule les fesses comme pour t’asseoir, dos long.', 'Remonte en poussant dans tout le pied.'],
  ['Genoux dans la direction des orteils', 'Descends seulement tant que c’est confortable'], ['Genoux qui rentrent', 'Talons qui se décollent'], 'Touche une chaise à chaque répétition.', 'Descends en 3 secondes.');
x('split-squat', 'Fente sur place avec appui', 'jambes', 'squat', ['quadris', 'fessiers'], ['moyen', 'mollets'], ['corps'], 'poly', 2, 2, 6, { genou: 2, hanche: 1, cheville: 1 },
  ['Un pied devant, un pied derrière, une main sur un appui stable.', 'Descends à la verticale, sans avancer le buste.', 'Remonte en poussant dans le pied avant. Fais toutes les répétitions, puis change de côté.'],
  ['Les répétitions se comptent pour chaque jambe'], ['Se pencher en avant', 'Genou avant qui rentre'], 'Descends à moitié.', 'Sans appui des mains.');
x('wall-sit', 'Chaise contre le mur', 'jambes', 'squat', ['quadris'], ['fessiers'], ['corps'], 'poly', 1, 2, '20', { genou: 2 },
  ['Dos contre un mur, pieds devant toi.', 'Glisse vers le bas jusqu’à une hauteur confortable.', 'Tiens en respirant, puis remonte en t’aidant des mains.'],
  ['Tout le dos touche le mur'], ['Bloquer la respiration', 'Appuyer les mains sur les cuisses'], 'Reste plus haut.', 'Descends un peu plus, cuisses jamais sous l’horizontale.');
x('hip-hinge', 'Charnière de hanche sans charge', 'jambes', 'hinge', ['ischios', 'fessiers'], ['lombaires'], ['corps'], 'poly', 1, 1, 10, { dos: 1, hanche: 1 },
  ['Debout, mains sur les hanches, genoux souples.', 'Recule les fesses en inclinant le buste, dos long.', 'Serre les fesses pour te redresser.'],
  ['Le mouvement vient des hanches, pas du dos'], ['Arrondir le dos', 'Plier les genoux comme pour un squat'], 'Fesses vers un mur placé juste derrière toi.', 'Descends en 4 secondes.');
x('single-bridge', 'Pont fessier sur une jambe', 'fessiers', 'hip-ext', ['fessiers'], ['ischios', 'moyen', 'abdos'], ['tapis'], 'poly', 2, 2, 8, { genou: 1, dos: 1, nuque: 1, hanche: 1 },
  ['Sur le dos, un pied au sol, l’autre jambe allongée dans l’air.', 'Monte le bassin en poussant dans le talon.', 'Redescends lentement. Fais toutes les répétitions, puis change de côté.'],
  ['Bassin bien horizontal', 'Les répétitions se comptent pour chaque jambe'], ['Laisser tomber un côté du bassin', 'Cambrer en haut'], 'Garde les deux pieds au sol.', 'Tiens 2 secondes en haut.');
x('tib-raise', 'Relevés de pointes', 'jambes', 'ankle', ['tibial'], ['mollets'], ['corps'], 'iso', 1, 1, 12, { cheville: 1 },
  ['Debout, une main sur un appui, talons au sol.', 'Lève la pointe des pieds vers toi.', 'Repose-les sans les laisser tomber.'],
  ['Les fesses ne partent pas en arrière'], ['Basculer tout le corps', 'Aller trop vite'], 'Un pied après l’autre, en position assise.', 'Tiens 2 secondes pointes levées.');

// ---------- Tronc ----------
x('knee-plank', 'Planche sur les genoux', 'abdos', 'plank', ['abdos'], ['obliques', 'deltoides'], ['tapis'], 'gainage', 1, 1, '20', { epaule: 1, dos: 1, coude: 1, genou: 1 },
  ['Avant-bras au sol, coudes sous les épaules, genoux posés.', 'Aligne tête, bassin et genoux.', 'Rapproche les côtes du bassin et respire.'],
  ['Serre doucement les fesses'], ['Laisser le ventre tomber', 'Monter les fesses'], 'Avant-bras sur un canapé ou un banc.', 'Recule les genoux de quelques centimètres.');
x('high-plank', 'Planche bras tendus', 'abdos', 'plank', ['abdos'], ['deltoides', 'triceps', 'obliques'], ['tapis'], 'gainage', 2, 2, '20', { epaule: 2, poignet: 2, dos: 1 },
  ['Mains sous les épaules, bras tendus, pointes de pieds au sol.', 'Repousse le sol et aligne tout le corps.', 'Respire sans bloquer.'],
  ['Regard vers le sol'], ['Épaules qui reculent derrière les mains', 'Bassin qui s’affaisse'], 'Genoux au sol.', 'Pieds plus serrés.');
x('plank-tap', 'Planche, main à l’épaule', 'abdos', 'plank', ['abdos', 'obliques'], ['deltoides'], ['tapis'], 'gainage', 3, 3, 8, { epaule: 2, poignet: 2, dos: 1 },
  ['En planche bras tendus, pieds écartés.', 'Touche une épaule avec la main opposée.', 'Repose et alterne, sans bouger le bassin.'],
  ['Compte chaque toucher'], ['Se balancer d’un côté à l’autre', 'Aller vite'], 'Genoux au sol.', 'Pieds plus serrés.');
x('bird-dog', 'Quatre pattes, bras et jambe opposés', 'abdos', 'deadbug', ['abdos', 'lombaires'], ['fessiers', 'deltoides'], ['tapis'], 'gainage', 1, 1, 8, { dos: 1, genou: 1, epaule: 1, poignet: 1 },
  ['Mains sous les épaules, genoux sous les hanches.', 'Allonge un bras devant et la jambe opposée derrière.', 'Reviens lentement et alterne.'],
  ['Imagine un verre d’eau posé sur le bas du dos'], ['Cambrer en levant la jambe', 'Tourner le bassin'], 'Allonge seulement la jambe, pointe au sol.', 'Tiens 5 secondes à chaque fois.');
x('side-plank-knee', 'Planche latérale sur les genoux', 'abdos', 'side-plank', ['obliques'], ['moyen', 'abdos'], ['tapis'], 'gainage', 1, 1, '30', { epaule: 1, genou: 1, hanche: 1, coude: 1 },
  ['Sur le côté, coude sous l’épaule, genoux pliés.', 'Monte le bassin pour aligner épaule, hanche et genou.', BOTH],
  ['Pousse dans l’avant-bras'], ['S’affaisser dans l’épaule', 'Basculer vers l’avant'], 'Tiens moins longtemps de chaque côté.', 'Allonge la jambe du dessus.');
x('hollow-hold', 'Gainage allongé, jambes levées', 'abdos', 'deadbug', ['abdos'], ['flechisseurs', 'quadris'], ['tapis'], 'gainage', 3, 3, '15', { dos: 2, nuque: 1, hanche: 1 },
  ['Sur le dos, bas du dos plaqué au sol.', 'Décolle les épaules et allonge les jambes en hauteur.', 'Descends les jambes seulement tant que le dos reste collé.'],
  ['Le bas du dos ne quitte jamais le sol'], ['Laisser le dos se creuser', 'Tirer sur la nuque'], 'Genoux pliés à 90°.', 'Jambes un peu plus basses, bras derrière la tête.');

// ---------- Équilibre, coordination, stabilité ----------
x('tandem-stand', 'Équilibre, un pied devant l’autre', 'jambes', 'balance', ['moyen', 'mollets'], ['abdos'], ['corps'], 'gainage', 1, 1, '30', { cheville: 1 },
  ['Près d’un appui, place un talon juste devant l’autre pied.', 'Regarde un point fixe et tiens-toi de toute ta hauteur.', BOTH],
  ['Un appui toujours à portée de main'], ['Regarder ses pieds', 'Bloquer la respiration'], 'Écarte un peu les pieds.', 'Croise les bras sur la poitrine.');
x('one-leg-stand', 'Équilibre sur une jambe', 'jambes', 'balance', ['moyen', 'mollets'], ['fessiers', 'abdos'], ['corps'], 'gainage', 1, 1, '30', { cheville: 1, genou: 1, hanche: 1 },
  ['Près d’un appui, genou de la jambe d’appui souple.', 'Décolle l’autre pied de quelques centimètres.', BOTH],
  ['Bassin horizontal', 'Un appui toujours à portée de main'], ['Verrouiller le genou', 'Pencher le buste'], 'Garde un doigt sur l’appui.', 'Tourne lentement la tête d’un côté à l’autre.');
x('one-leg-reach', 'L’avion, sur une jambe', 'jambes', 'balance', ['moyen', 'fessiers'], ['ischios', 'mollets'], ['corps'], 'gainage', 2, 2, 5, { cheville: 1, genou: 1, hanche: 1, dos: 1 },
  ['Debout sur une jambe, genou souple, un appui à portée de main.', 'Incline le buste pendant que l’autre jambe s’allonge derrière.', 'Reviens lentement. Fais toutes les répétitions, puis change de côté.'],
  ['Dos long, hanches vers le sol', 'Les répétitions se comptent pour chaque jambe'], ['Ouvrir la hanche sur le côté', 'Arrondir le dos'], 'Garde une main sur l’appui et incline-toi peu.', 'Une pause de 2 secondes à l’horizontale.');
x('cross-crawl', 'Genou et coude croisés, debout', 'cardio', 'cardio', ['coeur'], ['obliques', 'flechisseurs'], ['corps'], 'cardio', 1, 1, '40', { genou: 1, hanche: 1, dos: 1 },
  ['Debout, mains près des tempes.', 'Monte un genou et rapproche le coude opposé.', 'Alterne en cherchant un rythme régulier.'],
  ['Lentement d’abord : la coordination passe avant la vitesse'], ['Arrondir le dos', 'Tirer sur la nuque'], 'Touche le genou avec la main opposée.', 'Accélère sans perdre le rythme.');
x('side-steps', 'Pas de côté', 'cardio', 'cardio', ['coeur'], ['moyen', 'quadris'], ['corps'], 'cardio', 1, 1, '40', { genou: 1, cheville: 1, hanche: 1 },
  ['Genoux souples, buste droit.', 'Fais deux pas vers la droite, puis deux vers la gauche.', 'Ajoute les bras quand les pas sont réguliers.'],
  ['Pose le pied sans bruit'], ['Croiser les pieds', 'Laisser les genoux rentrer'], 'Un seul pas de chaque côté.', 'Fléchis un peu plus les genoux.');
x('ext-rotation', 'Rotation externe à l’élastique', 'epaules', 'rear', ['deltArr'], ['trapezes'], ['élastiques'], 'iso', 1, 1, 12, { epaule: 1, coude: 1, poignet: 1 },
  ['Coudes pliés, collés aux côtes, élastique entre les mains.', 'Écarte les mains sans décoller les coudes.', 'Reviens en freinant.'],
  ['Élastique souple : on cherche le contrôle'], ['Décoller les coudes', 'Casser les poignets'], 'Tends moins l’élastique.', 'Tiens 2 secondes mains écartées.');

// ---------- Souplesse et mobilité du bas ----------
x('hip-flexor', 'Étirement de l’avant de la hanche', 'mobilite', 'mob-bas', ['flechisseurs'], ['quadris'], ['tapis'], 'mob', 1, 1, '60', { genou: 1, hanche: 1 },
  ['Un genou posé sur un coussin, l’autre pied devant.', 'Serre la fesse du côté du genou posé, puis avance un peu le bassin.', BOTH],
  ['Buste droit, respiration lente'], ['Cambrer le bas du dos', 'Avancer d’un coup'], 'Debout, un pied loin derrière.', 'Lève le bras du côté du genou posé.', 'Mets un coussin épais sous le genou. S’il reste sensible, fais la version debout.');
x('butterfly', 'Papillon, plantes de pieds jointes', 'mobilite', 'mob-bas', ['adducteurs'], ['lombaires'], ['tapis'], 'mob', 1, 1, '40', { hanche: 1, genou: 1 },
  ['En position assise sur un coussin, plantes de pieds jointes.', 'Grandis-toi, mains sur les chevilles.', 'Laisse descendre les genoux avec leur propre poids.'],
  ['Les genoux descendent tout seuls'], ['Appuyer sur les genoux', 'Faire des rebonds'], 'Éloigne les pieds du bassin.', 'Incline le buste, dos long.');
x('wide-fold', 'Jambes écartées, buste incliné', 'mobilite', 'mob-bas', ['adducteurs', 'ischios'], ['lombaires'], ['tapis'], 'mob', 2, 1, '40', { hanche: 1, dos: 1 },
  ['En position assise sur un coussin, jambes écartées sans forcer.', 'Pointes de pieds et genoux vers le plafond.', 'Avance les mains au sol en gardant le dos long.'],
  ['Écarte moins, reste plus longtemps'], ['Arrondir le dos', 'Laisser les genoux tomber vers l’avant'], 'Plie un peu les genoux.', 'Avance les mains de quelques centimètres sur l’expiration.');
x('half-split', 'Demi grand écart', 'mobilite', 'mob-bas', ['ischios'], ['mollets'], ['tapis'], 'mob', 2, 1, '60', { genou: 1, hanche: 1, dos: 1 },
  ['Un genou posé sur un coussin, l’autre jambe allongée devant, talon au sol.', 'Recule le bassin et incline le buste depuis les hanches.', BOTH],
  ['Genou avant légèrement déverrouillé'], ['Arrondir le dos', 'Verrouiller le genou avant'], 'Mains sur deux piles de livres.', 'Buste un peu plus proche de la jambe.');
x('front-split', 'Grand écart avec appuis', 'mobilite', 'mob-bas', ['ischios', 'flechisseurs'], ['adducteurs', 'fessiers'], ['tapis'], 'mob', 3, 2, '60', { hanche: 2, genou: 2, dos: 1 },
  ['Muscles chauds, mains sur deux appuis stables.', 'Glisse le talon avant et le genou arrière, en portant ton poids avec les bras.', 'Arrête-toi à la première tension nette, respire, remonte avec les bras. ' + BOTH],
  ['Tu dois pouvoir respirer et parler', 'La hauteur du bassin n’a aucune importance'], ['Se laisser tomber de tout son poids', 'Ouvrir la hanche arrière pour descendre plus'], 'Appuis plus hauts, ou coussins empilés sous le bassin.', 'Appuis un peu plus bas, jamais sans appui par surprise.', 'Jamais à froid. Douleur vive, pincement à la hanche ou derrière le genou : arrête l’exercice.');
x('deep-squat-hold', 'Squat profond avec appui', 'mobilite', 'mob-bas', ['adducteurs', 'fessiers'], ['mollets'], ['corps'], 'mob', 2, 1, '30', { genou: 2, hanche: 1, cheville: 1 },
  ['Face à un appui solide, pieds un peu ouverts.', 'Descends en te tenant, aussi bas que c’est confortable.', 'Respire, puis remonte avec les bras.'],
  ['Un livre sous les talons aide beaucoup'], ['Laisser les genoux rentrer', 'Rester malgré un genou douloureux'], 'Assieds-toi sur un tabouret bas.', 'Déplace doucement ton poids d’un pied à l’autre.');
x('ankle-wall', 'Mobilité de cheville au mur', 'mobilite', 'mob-bas', ['mollets'], ['tibial'], ['corps'], 'mob', 1, 1, '60', { cheville: 1, genou: 1 },
  ['Face à un mur, un pied à quelques centimètres.', 'Avance le genou vers le mur sans décoller le talon, puis reviens.', BOTH],
  ['Le talon reste lourd'], ['Décoller le talon', 'Laisser le genou rentrer'], 'Rapproche le pied du mur.', 'Éloigne le pied d’un centimètre.');
x('calf-stretch', 'Étirement du mollet au mur', 'mobilite', 'mob-bas', ['mollets'], [], ['corps'], 'mob', 1, 1, '60', { cheville: 1 },
  ['Mains au mur, une jambe allongée derrière, talon au sol.', 'Avance le bassin jusqu’à sentir une tension douce.', BOTH],
  ['Pied arrière droit devant'], ['Tourner le pied vers l’extérieur', 'Donner des à-coups'], 'Rapproche le pied arrière.', 'Plie un peu le genou arrière pour changer de zone.');
x('quad-stretch', 'Étirement de l’avant de la cuisse', 'mobilite', 'mob-bas', ['quadris'], ['flechisseurs'], ['corps'], 'mob', 1, 1, '60', { genou: 2, cheville: 1 },
  ['Une main sur un appui, attrape une cheville derrière toi.', 'Rapproche le talon de la fesse, genoux côte à côte.', BOTH],
  ['Serre doucement la fesse'], ['Cambrer', 'Tirer sur le pied'], 'Sur le côté, au sol, avec une serviette autour de la cheville.', 'Avance un peu la hanche, sans cambrer.');
x('knee-hug', 'Genoux vers la poitrine', 'mobilite', 'mob-bas', ['lombaires', 'fessiers'], [], ['tapis'], 'mob', 1, 1, '40', { dos: 1, hanche: 1, genou: 1 },
  ['Sur le dos, genoux pliés.', 'Ramène les genoux vers toi, mains derrière les cuisses.', 'Relâche le bas du dos à chaque expiration.'],
  ['Épaules et tête posées'], ['Tirer fort sur les genoux', 'Décoller la tête'], 'Un seul genou à la fois.', 'Petits cercles lents avec les genoux.');
x('leg-swing', 'Balancers de jambe', 'mobilite', 'mob-bas', ['flechisseurs', 'ischios'], ['moyen'], ['corps'], 'mob', 1, 1, '40', { hanche: 1, dos: 1 },
  ['Une main sur un appui stable.', 'Balance une jambe d’avant en arrière, sans élan excessif.', BOTH],
  ['Le buste reste droit'], ['Cambrer quand la jambe recule', 'Monter le plus haut possible'], 'Petite amplitude.', 'Amplitude un peu plus grande, toujours contrôlée.');

// ---------- Souplesse et mobilité du haut ----------
x('child-pose', 'Posture de l’enfant', 'mobilite', 'mob-haut', ['dorsaux', 'lombaires'], ['deltoides'], ['tapis'], 'mob', 1, 1, '40', { genou: 1, epaule: 1, cheville: 1 },
  ['À genoux, grands orteils proches.', 'Recule les fesses vers les talons et allonge les bras devant.', 'Pose le front et respire dans le dos.'],
  ['Écarte les genoux si le ventre gêne'], ['Forcer pour poser les fesses', 'Crisper les épaules'], 'Coussin entre les fesses et les talons.', 'Marche avec les mains d’un côté, puis de l’autre.');
x('sphinx', 'Sphinx', 'mobilite', 'mob-haut', ['abdos', 'lombaires'], ['pecs'], ['tapis'], 'mob', 1, 1, '30', { dos: 1, nuque: 1, epaule: 1 },
  ['Sur le ventre, avant-bras au sol, coudes sous les épaules.', 'Allonge-toi vers le haut, épaules basses.', 'Respire, puis redescends lentement.'],
  ['Le bassin reste posé'], ['Casser la nuque', 'Pousser pour cambrer davantage'], 'Avance les coudes.', 'Tourne lentement la tête d’un côté à l’autre.', 'Si le bas du dos pince, redescends ou choisis la posture de l’enfant.');
x('open-book', 'Rotation du dos sur le côté', 'mobilite', 'mob-haut', ['trapezes', 'pecs'], ['obliques'], ['tapis'], 'mob', 1, 1, '60', { dos: 1, epaule: 1 },
  ['Sur le côté, genoux pliés, bras tendus devant toi.', 'Ouvre le bras du dessus vers l’arrière en le suivant du regard, puis reviens.', BOTH],
  ['Les genoux restent empilés'], ['Laisser le bassin suivre', 'Forcer l’épaule vers le sol'], 'Garde la main sur l’épaule.', 'Reste une respiration bras ouvert.');
x('wall-chest', 'Étirement des pectoraux au mur', 'mobilite', 'mob-haut', ['pecs'], ['deltoides'], ['corps'], 'mob', 1, 1, '60', { epaule: 1 },
  ['Avant-bras contre un mur ou un cadre de porte, coude à hauteur d’épaule.', 'Tourne doucement le buste de l’autre côté.', BOTH],
  ['Épaule basse'], ['Tourner trop loin', 'Cambrer'], 'Coude un peu plus bas.', 'Un petit pas en avant.');
x('wall-slide', 'Glissés de bras contre le mur', 'mobilite', 'mob-haut', ['trapezes', 'deltoides'], ['deltArr'], ['corps'], 'mob', 1, 1, 8, { epaule: 1 },
  ['Dos contre un mur, coudes pliés, avant-bras vers le haut.', 'Fais glisser les bras vers le plafond.', 'Redescends en serrant doucement les omoplates.'],
  ['Côtes basses, bas du dos calme'], ['Cambrer pour monter plus haut', 'Hausser les épaules'], 'Bras légèrement décollés du mur.', 'Descends en 4 secondes.');
x('cross-arm', 'Bras croisé devant soi', 'mobilite', 'mob-haut', ['deltArr'], ['trapezes'], ['corps'], 'mob', 1, 1, '40', { epaule: 1 },
  ['Amène un bras tendu devant ta poitrine.', 'Tiens-le au-dessus du coude avec l’autre bras.', BOTH],
  ['Épaule loin de l’oreille'], ['Tirer sur le coude', 'Tourner le buste'], 'Bras un peu plus bas.', 'Regarde du côté opposé.');
x('side-bend', 'Inclinaison sur le côté', 'mobilite', 'mob-haut', ['obliques', 'dorsaux'], ['moyen'], ['corps'], 'mob', 1, 1, '40', { dos: 1, epaule: 1 },
  ['Debout, pieds à la largeur des hanches.', 'Lève un bras et incline-toi du côté opposé.', BOTH],
  ['Grandis-toi avant de t’incliner'], ['Se pencher en avant', 'Bloquer l’air'], 'Main sur la tête ou sur la hanche.', 'Reste deux respirations.');
x('neck-tilt', 'Inclinaison douce de la nuque', 'mobilite', 'mob-haut', ['trapezes'], [], ['corps'], 'mob', 1, 1, '40', { nuque: 1 },
  ['Dos droit, épaules relâchées.', 'Approche une oreille de l’épaule, sans lever l’épaule.', BOTH],
  ['Amplitude toute petite'], ['Tirer sur la tête avec la main', 'Faire des cercles complets'], 'Incline à peine la tête.', 'Allonge le bras opposé vers le sol.', 'Vertiges, fourmillements ou douleur : arrête et demande un avis médical.');

// ---------- Du plus accessible au plus exigeant ----------
export const LADDERS = [
  ['wall-pushup', 'incline-pushup', 'knee-pushup', 'negative-pushup', 'pushup', 'decline-pushup', 'archer-pushup'],
  ['dead-hang', 'scap-pull', 'band-pullup', 'negative-pullup', 'pullup'],
  ['prone-pull', 'inverted-row'],
  ['bench-dip', 'support-hold', 'negative-dip', 'dip'],
  ['pike-hold', 'pike-pushup'],
  ['pike-hold', 'wall-l', 'wall-handstand', 'wall-float', 'handstand'],
  ['crow-lean', 'crow-one-foot', 'crow'],
  ['lsit-feet', 'tuck-lsit', 'one-leg-lsit', 'l-sit'],
  ['hanging-knee-raise', 'hanging-leg-raise'],
  ['incline-plank', 'knee-plank', 'forearm-plank', 'high-plank', 'plank-tap'],
  ['side-plank-knee', 'side-plank'],
  ['toe-taps', 'dead-bug', 'tuck-hollow', 'hollow-hold', 'hollow-rock'],
  ['chair-squat', 'squat', 'split-squat', 'reverse-lunge', 'bulgarian-squat', 'box-pistol', 'assisted-pistol', 'pistol-squat'],
  ['wall-pushup', 'close-wall-pushup', 'knee-pushup', 'pushup', 'diamond-pushup'],
  ['negative-pullup', 'chinup'],
  ['glute-bridge', 'single-bridge'],
  ['tandem-stand', 'one-leg-stand', 'one-leg-reach'],
  ['ham-stretch', 'half-split', 'front-split'],
];
