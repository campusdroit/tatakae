// Bibliothèque d'exercices — sans saut ni matériel lourd.
// kneeNote n'est montrée qu'aux personnes ayant noté un genou dans leurs blessures ;
// les zones sollicitées par chaque exercice sont dans injuries.js.
// Rien ici ne remplace l'avis d'un kiné ou d'un coach.

import { META, MORE } from './library.js';
import './moves.js'; // complète MORE
import './calis.js'; // complète MORE

export const ZONES = {
  pecs: { label: 'Pectoraux', color: 'coral' },
  jambes: { label: 'Jambes', color: 'sage' },
  bras: { label: 'Bras', color: 'coral' },
  dos: { label: 'Dos & posture', color: 'plum' },
  epaules: { label: 'Épaules', color: 'coral' },
  centre: { label: 'Ventre & gainage', color: 'sun' },
  fessiers: { label: 'Fessiers & hanches', color: 'sage' },
  cardio: { label: 'Cardio doux', color: 'sky' },
  mobilite: { label: 'Mobilité', color: 'plum' },
};

export const EXERCISES = [
  // ---------- Échauffement / mobilité ----------
  {
    id: 'arm-circles', name: 'Cercles de bras', zone: 'mobilite', type: 'time', target: 40, equipment: [], emoji: '🔄',
    steps: ['Debout, pieds largeur de hanches, genoux souples.', 'Bras tendus sur les côtés, fais de petits cercles vers l’avant.', 'Agrandis progressivement les cercles, puis change de sens à mi-temps.'],
    cues: ['Épaules basses, loin des oreilles', 'Respire tranquillement'],
    easier: 'Cercles plus petits, coudes légèrement fléchis.', harder: 'Tiens une bouteille d’eau dans chaque main.',
  },
  {
    id: 'march', name: 'Marche sur place active', zone: 'cardio', type: 'time', target: 60, equipment: [], emoji: '🚶‍♀️',
    steps: ['Marche sur place en balançant les bras.', 'Monte les genoux seulement à hauteur confortable.', 'Pose le pied doucement, sans taper.'],
    cues: ['Pas de saut', 'Le genou reste aligné avec le pied'],
    easier: 'Monte à peine les genoux, garde un rythme lent.', harder: 'Accélère le rythme des bras.',
    kneeNote: 'Si un genou tire, garde les pieds presque au sol.',
  },
  {
    id: 'hip-circles', name: 'Rotations de bassin', zone: 'mobilite', type: 'time', target: 30, equipment: [], emoji: '⭕',
    steps: ['Debout, mains sur les hanches, genoux souples.', 'Dessine de grands cercles avec le bassin.', 'Change de sens à mi-temps.'],
    cues: ['Le haut du corps reste calme'], easier: 'Cercles plus petits.', harder: 'Cercles plus lents et plus amples.',
  },
  {
    id: 'cat-cow', name: 'Dos rond / dos creux (debout)', zone: 'mobilite', type: 'reps', target: 8, equipment: [], emoji: '🐈',
    steps: ['Debout, mains posées sur les cuisses, buste légèrement penché.', 'Inspire en creusant le dos et en ouvrant la poitrine.', 'Expire en arrondissant le dos, menton vers la poitrine.'],
    cues: ['Mouvement lent, guidé par la respiration'],
    easier: 'Amplitude réduite.', harder: 'Version à quatre pattes si les genoux le permettent (coussin dessous).',
    kneeNote: 'Version debout choisie pour éviter l’appui sur les genoux.',
  },
  {
    id: 'chest-opener', name: 'Ouverture de poitrine', zone: 'mobilite', type: 'time', target: 30, equipment: [], emoji: '🌸',
    steps: ['Mains croisées derrière le dos (ou une serviette tenue à deux mains).', 'Tire doucement les mains vers le bas et l’arrière.', 'Ouvre la poitrine et respire profondément.'],
    cues: ['Pas de cambrure forcée'], easier: 'Tiens une serviette pour écarter les mains.', harder: 'Monte légèrement les bras.',
  },
  {
    id: 'breathing', name: 'Respiration ventrale', zone: 'mobilite', type: 'time', target: 60, equipment: ['tapis'], emoji: '🌬️',
    steps: ['Sur le dos, genoux pliés, pieds au sol.', 'Une main sur le ventre : inspire par le nez en gonflant le ventre.', 'Expire longuement par la bouche en rentrant doucement le nombril.'],
    cues: ['Expiration plus longue que l’inspiration'], easier: 'En position assise sur une chaise.', harder: 'Ajoute 3 s de pause poumons vides.',
  },

  // ---------- Bras ----------
  {
    id: 'biceps-curl', name: 'Curl biceps haltères', zone: 'bras', type: 'reps', target: 12, equipment: ['haltères'], emoji: '💪',
    steps: ['Debout ou en position assise, un haltère dans chaque main, paumes vers l’avant.', 'Coudes collés au corps, monte les haltères vers les épaules.', 'Redescends lentement en 3 secondes.'],
    cues: ['Coudes immobiles', 'La descente lente fait tout le travail', 'Pas d’élan avec le dos'],
    easier: 'Un bras après l’autre, ou sans poids.', harder: 'Descente en 4 s + 2 s de pause en haut.',
    alt: 'band-curl',
  },
  {
    id: 'band-curl', name: 'Curl biceps élastique', zone: 'bras', type: 'reps', target: 15, equipment: ['élastiques'], emoji: '💪',
    steps: ['Pieds sur le milieu de l’élastique, extrémités en mains.', 'Coudes collés au corps, plie les bras.', 'Reviens lentement.'],
    cues: ['Garde la tension en bas du mouvement'], easier: 'Élastique plus léger ou pieds plus rapprochés.', harder: 'Raccourcis l’élastique.',
  },
  {
    id: 'triceps-overhead', name: 'Extension triceps au-dessus de la tête', zone: 'bras', type: 'reps', target: 12, equipment: ['haltères'], emoji: '🙆‍♀️',
    steps: ['En position assise ou debout, un haltère tenu à deux mains au-dessus de la tête.', 'Plie les coudes pour descendre l’haltère derrière la nuque.', 'Tends les bras sans verrouiller les coudes.'],
    cues: ['Coudes pointés vers le plafond', 'Ventre gainé, pas de cambrure'],
    easier: 'Un bras à la fois, ou une bouteille d’eau.', harder: 'Descente en 3 s.',
    alt: 'triceps-kickback',
  },
  {
    id: 'triceps-kickback', name: 'Kickback triceps', zone: 'bras', type: 'reps', target: 12, equipment: ['haltères'], emoji: '🦾',
    steps: ['Buste penché en avant, dos plat, une main en appui sur une chaise si besoin.', 'Coude collé au corps, plié à 90°.', 'Tends le bras vers l’arrière, puis reviens lentement.'],
    cues: ['Seul l’avant-bras bouge', 'Serre le triceps en fin de mouvement'],
    easier: 'Sans poids, en serrant fort.', harder: '2 s de pause bras tendu.',
  },
  {
    id: 'wall-pushup', name: 'Pompes contre le mur', zone: 'bras', type: 'reps', target: 12, equipment: [], emoji: '🧱',
    steps: ['Face à un mur, mains à hauteur d’épaules, un peu plus écartées.', 'Recule les pieds pour être légèrement inclinée, corps gainé.', 'Plie les coudes pour approcher la poitrine du mur, puis repousse.'],
    cues: ['Corps en planche, du talon à la tête', 'Coudes à 45° du corps'],
    easier: 'Rapproche les pieds du mur.', harder: 'Mains sur un plan de travail ou une table stable (plus incliné).',
  },
  {
    id: 'incline-pushup', name: 'Pompes inclinées (table/plan de travail)', zone: 'bras', type: 'reps', target: 10, equipment: [], emoji: '🙌',
    steps: ['Mains sur le bord d’une table stable ou d’un plan de travail.', 'Pieds en arrière, corps gainé en ligne droite.', 'Descends la poitrine vers le bord, puis repousse.'],
    cues: ['Fesses alignées, ni en l’air ni affaissées'], easier: 'Version au mur.', harder: 'Appui plus bas (chaise calée contre un mur).',
    alt: 'wall-pushup',
  },

  // ---------- Épaules & dos ----------
  {
    id: 'shoulder-press', name: 'Développé épaules, position assise', zone: 'epaules', type: 'reps', target: 12, equipment: ['haltères'], emoji: '🏋️‍♀️',
    steps: ['En position assise sur une chaise, dos droit, haltères à hauteur des épaules.', 'Pousse les haltères vers le plafond.', 'Redescends lentement jusqu’aux épaules.'],
    cues: ['Ne cambre pas : ventre gainé', 'Expire en poussant'], easier: 'Un bras après l’autre.', harder: 'Descente en 3 s.',
  },
  {
    id: 'lateral-raise', name: 'Élévations latérales', zone: 'epaules', type: 'reps', target: 12, equipment: ['haltères'], emoji: '🕊️',
    steps: ['Debout, haltères le long du corps, coudes légèrement fléchis.', 'Monte les bras sur les côtés jusqu’à hauteur d’épaules.', 'Redescends lentement.'],
    cues: ['Pense « écarter » plutôt que « monter »', 'Épaules basses'], easier: 'Sans poids ou monte à mi-hauteur.', harder: '2 s de pause en haut.',
  },
  {
    id: 'band-row', name: 'Rowing à l’élastique', zone: 'dos', type: 'reps', target: 15, equipment: ['élastiques'], emoji: '🚣‍♀️',
    steps: ['En position assise jambes tendues (ou légèrement fléchies), élastique autour des pieds.', 'Tire les mains vers le nombril, coudes près du corps.', 'Serre les omoplates, puis reviens lentement.'],
    cues: ['Dos droit, poitrine ouverte'], easier: 'Élastique plus léger.', harder: 'Tiens 2 s omoplates serrées.',
    alt: 'db-row',
  },
  {
    id: 'db-row', name: 'Rowing haltère penchée', zone: 'dos', type: 'reps', target: 12, equipment: ['haltères'], emoji: '🚣‍♀️',
    steps: ['Une main en appui sur une chaise, buste penché, dos plat.', 'Haltère dans l’autre main, bras tendu.', 'Tire le coude vers le plafond le long du corps, puis redescends.'],
    cues: ['Genoux souples, poids réparti sur les deux pieds'], easier: 'Sans poids.', harder: 'Descente en 3 s.',
  },
  {
    id: 'band-pull-apart', name: 'Écarté à l’élastique', zone: 'dos', type: 'reps', target: 15, equipment: ['élastiques'], emoji: '🎀',
    steps: ['Debout, élastique tenu à deux mains devant toi, bras tendus à hauteur d’épaules.', 'Écarte les bras en étirant l’élastique jusqu’à la poitrine.', 'Reviens lentement.'],
    cues: ['Serre les omoplates', 'Ne hausse pas les épaules'], easier: 'Mains plus écartées sur l’élastique.', harder: 'Mains plus rapprochées.',
  },

  // ---------- Centre ----------
  {
    id: 'dead-bug', name: 'Dead bug', zone: 'centre', type: 'reps', target: 10, equipment: ['tapis'], emoji: '🪲',
    steps: ['Sur le dos, bras tendus vers le plafond, genoux pliés à 90° au-dessus des hanches.', 'Bas du dos plaqué au sol, descends un bras et la jambe opposée.', 'Reviens et alterne. 10 = 5 de chaque côté.'],
    cues: ['Le bas du dos ne décolle pas', 'Expire en allongeant'], easier: 'Bouge seulement les bras, pieds au sol.', harder: 'Mouvement plus lent, jambe plus près du sol.',
    kneeNote: 'Garde le genou fléchi si l’extension gêne.',
  },
  {
    id: 'forearm-plank', name: 'Planche sur les avant-bras', zone: 'centre', type: 'time', target: 25, equipment: ['tapis'], emoji: '🪵',
    steps: ['Avant-bras au sol, coudes sous les épaules.', 'Jambes tendues, pointes de pieds au sol, corps aligné.', 'Tiens en respirant calmement.'],
    cues: ['Rentre légèrement le nombril', 'Serre les fessiers'], easier: 'Planche inclinée, avant-bras sur une chaise ou un canapé.', harder: 'Ajoute 10 s.',
    alt: 'incline-plank',
  },
  {
    id: 'incline-plank', name: 'Planche inclinée', zone: 'centre', type: 'time', target: 30, equipment: [], emoji: '📐',
    steps: ['Avant-bras sur une chaise stable ou le canapé.', 'Recule les pieds, corps bien aligné.', 'Tiens en respirant.'],
    cues: ['Fesses ni hautes ni basses'], easier: 'Mains sur un plan de travail.', harder: 'Support plus bas.',
  },
  {
    id: 'side-plank', name: 'Planche latérale', zone: 'centre', type: 'time', target: 20, equipment: ['tapis'], emoji: '📏',
    steps: ['Sur le côté, avant-bras au sol sous l’épaule.', 'Jambes tendues l’une sur l’autre (ou pied du dessus devant).', 'Monte le bassin et tiens. Change de côté à mi-temps.'],
    cues: ['Bassin haut, corps aligné'], easier: 'Genoux pliés au sol (avec un coussin sous le genou si besoin).', harder: 'Lève le bras du dessus.',
    kneeNote: 'Version genoux pliés seulement si l’appui ne gêne pas.',
  },
  {
    id: 'toe-taps', name: 'Toe taps au sol', zone: 'centre', type: 'reps', target: 12, equipment: ['tapis'], emoji: '👣',
    steps: ['Sur le dos, genoux pliés à 90° au-dessus des hanches.', 'Bas du dos plaqué, descends un pied toucher le sol.', 'Remonte et alterne.'],
    cues: ['Ventre rentré tout du long'], easier: 'Moins d’amplitude.', harder: 'Les deux pieds en même temps.',
  },
  {
    id: 'crunch', name: 'Crunch contrôlé', zone: 'centre', type: 'reps', target: 12, equipment: ['tapis'], emoji: '🌀',
    steps: ['Sur le dos, genoux pliés, pieds au sol.', 'Mains derrière la tête sans tirer sur la nuque.', 'Enroule le haut du dos en expirant, puis redescends lentement.'],
    cues: ['Regard vers le plafond', 'Le mouvement est petit'], easier: 'Mains sur les cuisses, glisse-les vers les genoux.', harder: '2 s de pause en haut.',
  },
  {
    id: 'russian-twist', name: 'Rotation du buste assise', zone: 'centre', type: 'reps', target: 16, equipment: ['tapis'], emoji: '🔃',
    steps: ['En position assise, genoux pliés, pieds au sol, buste légèrement incliné en arrière.', 'Mains jointes (ou un haltère), tourne le buste d’un côté puis de l’autre.', '16 = 8 de chaque côté.'],
    cues: ['Dos long', 'Pieds au sol : pas de bascule'], easier: 'Buste plus droit.', harder: 'Tiens un haltère.',
  },

  // ---------- Fessiers & hanches (sans charge sur les genoux) ----------
  {
    id: 'glute-bridge', name: 'Pont fessier', zone: 'fessiers', type: 'reps', target: 12, equipment: ['tapis'], emoji: '🌉',
    steps: ['Sur le dos, genoux pliés, pieds à plat largeur de hanches.', 'Pousse dans les talons pour monter le bassin.', 'Serre les fessiers en haut, puis redescends doucement.'],
    cues: ['Pousse dans les talons', 'Ne cambre pas : côtes basses'], easier: 'Amplitude réduite.', harder: 'Élastique au-dessus des genoux ou 3 s de pause en haut.',
    kneeNote: 'Éloigne un peu les pieds si l’avant du genou tire.',
  },
  {
    id: 'clamshell', name: 'Coquillage', zone: 'fessiers', type: 'reps', target: 12, equipment: ['tapis', 'élastiques'], emoji: '🐚',
    steps: ['Sur le côté, genoux pliés, élastique au-dessus des genoux (facultatif).', 'Pieds collés, ouvre le genou du dessus.', 'Referme lentement. Change de côté à mi-série.'],
    cues: ['Le bassin ne bascule pas en arrière'], easier: 'Sans élastique.', harder: 'Élastique plus dur, 2 s de pause.',
  },
  {
    id: 'side-leg-raise', name: 'Abduction au sol', zone: 'fessiers', type: 'reps', target: 12, equipment: ['tapis'], emoji: '🦵',
    steps: ['Sur le côté, jambe du dessous pliée pour la stabilité.', 'Jambe du dessus tendue, lève-la jusqu’à hauteur de hanche.', 'Redescends lentement. Change de côté à mi-série.'],
    cues: ['Pointe de pied vers l’avant', 'Mouvement lent'], easier: 'Monte moins haut.', harder: 'Élastique aux chevilles.',
  },
  {
    id: 'straight-leg-raise', name: 'Élévation de jambe tendue', zone: 'fessiers', type: 'reps', target: 10, equipment: ['tapis'], emoji: '📐',
    steps: ['Sur le dos, une jambe pliée pied au sol, l’autre tendue.', 'Contracte la cuisse de la jambe tendue, puis lève-la à hauteur du genou opposé.', 'Redescends lentement. 10 par jambe.'],
    cues: ['Cuisse bien contractée avant de lever'], easier: 'Moins haut.', harder: '2 s de pause en haut.',
    kneeNote: 'Exercice souvent utilisé en rééducation : demande à ton kiné le bon dosage.',
  },
  {
    id: 'standing-kickback', name: 'Extension de hanche debout', zone: 'fessiers', type: 'reps', target: 12, equipment: ['élastiques'], emoji: '🦩',
    steps: ['Debout, mains en appui sur une chaise ou un mur.', 'Jambe tendue, emmène-la vers l’arrière en serrant le fessier.', 'Reviens sans poser le pied. Change de côté à mi-série.'],
    cues: ['Dos droit, pas de cambrure', 'Genou d’appui souple'], easier: 'Sans élastique, amplitude réduite.', harder: 'Élastique aux chevilles.',
    kneeNote: 'Le genou d’appui reste légèrement fléchi et stable.',
  },
  {
    id: 'calf-raise', name: 'Montées sur pointes', zone: 'fessiers', type: 'reps', target: 15, equipment: [], emoji: '🩰',
    steps: ['Debout, mains en appui sur un mur.', 'Monte sur la pointe des pieds.', 'Redescends lentement.'],
    cues: ['Genoux tendus mais pas verrouillés'], easier: 'En position assise.', harder: 'Sur une seule jambe.',
  },

  // ---------- Cardio sans impact ----------
  {
    id: 'shadow-box', name: 'Boxe dans le vide', zone: 'cardio', type: 'time', target: 40, equipment: [], emoji: '🥊',
    steps: ['Pieds largeur d’épaules, un pied légèrement devant, genoux souples.', 'Enchaîne directs et crochets à l’air.', 'Les pieds restent ancrés : pas de pivot sur les genoux.'],
    cues: ['Expire à chaque coup', 'Garde les mains hautes'], easier: 'Rythme plus lent.', harder: 'Tiens des haltères légers (bras jamais verrouillés).',
    kneeNote: 'Pas de rotation des pieds ni de sautillement.',
  },
  {
    id: 'step-jack', name: 'Jumping jack sans saut', zone: 'cardio', type: 'time', target: 40, equipment: [], emoji: '⭐',
    steps: ['Debout, bras le long du corps.', 'Écarte un pied sur le côté en montant les bras au-dessus de la tête.', 'Reviens et alterne les côtés.'],
    cues: ['Aucun saut', 'Bras bien tendus'], easier: 'Monte les bras à hauteur d’épaules.', harder: 'Accélère.',
  },
  {
    id: 'punch-up', name: 'Uppercuts rapides', zone: 'cardio', type: 'time', target: 30, equipment: [], emoji: '🔥',
    steps: ['Debout, genoux souples, poings devant le visage.', 'Envoie des uppercuts rapides en alternant.', 'Garde le ventre serré.'],
    cues: ['Vitesse > force'], easier: 'Plus lent.', harder: 'Haltères très légers.',
  },
  {
    id: 'arm-swings-cardio', name: 'Cardio bras (moulinets rapides)', zone: 'cardio', type: 'time', target: 30, equipment: [], emoji: '🌪️',
    steps: ['Debout ou en position assise.', 'Fais des moulinets rapides avec les bras, vers l’avant.', 'Change de sens à mi-temps.'],
    cues: ['Respire'], easier: 'En position assise.', harder: 'Tiens de très petites charges.',
  },
];

// Classement, muscles et erreurs fréquentes des exercices d'origine, puis ajout de la bibliothèque
for (const e of EXERCISES) {
  const [group, pat, prim, sec, kind, lvl, int, err] = META[e.id];
  Object.assign(e, { group, pat, prim, sec, kind, lvl, int, err, gear: e.equipment.length ? e.equipment : ['corps'] });
}
EXERCISES.push(...MORE);

export const EX = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

// Exercices créés par l'utilisatrice (sans démonstration : on ne montre jamais un faux mouvement)
export function registerCustom(list) {
  for (const id of Object.keys(EX)) if (EX[id].custom) delete EX[id];
  const zone = { pecs: 'pecs', dos: 'dos', epaules: 'epaules', biceps: 'bras', triceps: 'bras', jambes: 'jambes', fessiers: 'fessiers', abdos: 'centre', cardio: 'cardio', mobilite: 'mobilite' };
  for (const c of list || []) EX[c.id] = { pat: '', sec: [], kind: 'poly', lvl: 1, int: 2, cues: [], err: [], steps: [], easier: '', harder: '', load: {}, ...c, custom: true, zone: zone[c.group] || 'mobilite', equipment: c.gear.filter((g) => g !== 'corps') };
}

// Estimation du temps d'une série (pour estimer la durée des séances)
export function estimateSeconds(ex, target) {
  return ex.type === 'time' ? target : Math.round(target * 3.2);
}

export function targetLabel(ex, target) {
  return ex.type === 'time' ? `${target} s` : `${target} rép.`;
}
