// Parcours d'apprentissage : des étapes, un critère simple pour chacune, aucune durée imposée.
// Une étape : ex (exercice clé), sets, from → goal (répétitions, ou secondes si l'exercice est minuté),
// days (jours réussis avant de proposer la suite, 2 par défaut), why (ce que l'étape apprend),
// plus (exercices complémentaires, choisis selon le temps, le matériel et les blessures).
// soft : souplesse, où le critère est le confort et la régularité, jamais l'amplitude.
// Les seuils sont des repères généraux et prudents, non validés par un professionnel.
import { FIGURES } from './calis-figures.js';

export const PATH_GROUPS = { force: 'Force et poids du corps', souplesse: 'Souplesse et mobilité', prepa: 'Préparation physique' };

const st = (name, ex, sets, from, goal, why, plus = [], days = 2) => ({ name, ex, sets, from, goal, why, plus, days });

export const PATHS = [
  {
    id: 'pompes', group: 'force', name: 'Apprendre les pompes', aim: 'De la première poussée contre un mur aux pompes au sol.', cover: 'pushup', tone: 'peach',
    warm: ['arm-circles', 'wall-slide', 'march'], cool: ['wall-chest', 'cross-arm', 'child-pose'],
    steps: [
      st('Contre un mur', 'wall-pushup', 3, 8, 15, 'Tu apprends l’alignement : le corps bouge d’un seul bloc.', ['prone-pull', 'incline-plank', 'glute-bridge', 'close-wall-pushup']),
      st('Mains surélevées', 'incline-pushup', 3, 6, 12, 'Plus l’appui est bas, plus c’est difficile. Commence sur un plan de travail stable.', ['prone-pull', 'knee-plank', 'close-wall-pushup', 'bird-dog']),
      st('Sur les genoux', 'knee-pushup', 3, 5, 12, 'Tu descends jusqu’au sol avec une partie de ton poids.', ['prone-pull', 'knee-plank', 'band-row', 'dead-bug']),
      st('La descente lente', 'negative-pushup', 3, 3, 6, 'La descente freinée construit la force des vraies pompes.', ['prone-pull', 'forearm-plank', 'band-row', 'bird-dog']),
      st('Premières pompes', 'pushup', 3, 2, 6, 'Quelques répétitions propres valent mieux que beaucoup de répétitions pressées.', ['prone-pull', 'forearm-plank', 'band-row', 'superman']),
      st('Plus de répétitions', 'pushup', 3, 6, 12, 'Même geste, davantage de volume.', ['band-row', 'high-plank', 'prone-pull', 'side-plank']),
    ],
  },
  {
    id: 'tractions', group: 'force', name: 'Apprendre les tractions', aim: 'Renforcer le dos et la prise, puis se hisser.', cover: 'pullup', tone: 'butter', need: 'traction',
    needText: 'À partir de la deuxième étape, il faut une barre de traction bien fixée, ou la salle. Sans barre, ce parcours renforce le dos mais ne peut pas mener à une vraie traction.',
    warm: ['arm-circles', 'wall-slide', 'march'], cool: ['child-pose', 'side-bend', 'cross-arm'],
    steps: [
      st('Réveiller le dos', 'prone-pull', 3, 8, 15, 'Tu apprends à tirer avec les omoplates, pas seulement avec les bras.', ['superman', 'band-row', 'band-pulldown', 'incline-plank']),
      st('Tenir la barre', 'dead-hang', 3, 10, 30, 'La prise et les épaules s’habituent à porter ton poids.', ['prone-pull', 'band-pulldown', 'band-row', 'dead-bug']),
      st('Bouger les omoplates', 'scap-pull', 3, 4, 8, 'C’est le tout premier centimètre d’une traction.', ['band-row', 'biceps-curl', 'prone-pull', 'dead-bug']),
      st('Avec un élastique', 'band-pullup', 3, 3, 8, 'Le geste complet, avec une aide. En salle, la machine assistée convient aussi.', ['band-row', 'prone-pull', 'dead-bug', 'biceps-curl']),
      st('La descente lente', 'negative-pullup', 3, 1, 4, 'Peu de répétitions, très contrôlées, avec du repos entre les séances.', ['band-row', 'prone-pull', 'dead-bug']),
      st('Premières tractions', 'pullup', 3, 1, 4, 'Une seule traction propre est déjà une vraie traction.', ['band-row', 'superman', 'dead-bug']),
    ],
  },
  {
    id: 'planche', group: 'force', name: 'Planche et abdominaux', aim: 'Tenir une première planche, puis renforcer tout le tronc.', cover: 'forearm-plank', tone: 'sage',
    warm: ['cat-cow', 'hip-circles', 'march'], cool: ['sphinx', 'knee-hug', 'child-pose'],
    steps: [
      st('Planche inclinée', 'incline-plank', 3, 15, 40, 'Avant-bras sur un appui haut : tu trouves la bonne position.', ['toe-taps', 'bird-dog', 'glute-bridge']),
      st('Sur les genoux', 'knee-plank', 3, 15, 40, 'La même tension, au sol, avec moins de poids à porter.', ['toe-taps', 'side-plank-knee', 'bird-dog', 'glute-bridge']),
      st('Première planche', 'forearm-plank', 3, 10, 30, 'Trente secondes bien alignées, en respirant.', ['dead-bug', 'side-plank-knee', 'bird-dog', 'crunch']),
      st('Tenir plus longtemps', 'forearm-plank', 3, 30, 60, 'Au-delà d’une minute, mieux vaut changer d’exercice que durer.', ['dead-bug', 'side-plank', 'crunch', 'superman']),
      st('Bras tendus', 'high-plank', 3, 20, 45, 'Les épaules et les poignets travaillent davantage.', ['dead-bug', 'side-plank', 'superman', 'russian-twist']),
      st('Avec mouvement', 'plank-tap', 3, 6, 16, 'Le tronc résiste pendant qu’une main quitte le sol.', ['side-plank', 'hollow-hold', 'superman', 'dead-bug']),
    ],
  },
  {
    id: 'force', group: 'force', name: 'Force générale', aim: 'Pousser, tirer, se lever : les gestes de base, du plus simple au plus solide.', cover: 'squat', tone: 'peach',
    warm: ['march', 'hip-circles', 'arm-circles'], cool: ['hip-flexor', 'ham-stretch', 'wall-chest'],
    steps: [
      st('S’asseoir et se lever', 'chair-squat', 3, 6, 15, 'Le geste le plus utile au quotidien, avec une chaise pour repère.', ['wall-pushup', 'glute-bridge', 'prone-pull', 'incline-plank']),
      st('Squat sans charge', 'squat', 3, 6, 15, 'Tu contrôles la descente sans la chaise.', ['incline-pushup', 'hip-hinge', 'prone-pull', 'band-row', 'dead-bug']),
      st('Une jambe à la fois', 'split-squat', 3, 5, 10, 'Chaque jambe porte sa part, avec un appui pour l’équilibre.', ['incline-pushup', 'single-bridge', 'band-row', 'db-row', 'knee-plank']),
      st('Squat avec haltère', 'goblet-squat', 3, 8, 12, 'La charge vient après la technique. À toi de la choisir, légère.', ['db-floor-press', 'rdl-db', 'db-row', 'forearm-plank', 'shoulder-press']),
    ],
  },
  {
    id: 'etirer', group: 'souplesse', soft: true, name: 'Apprendre à bien s’étirer', aim: 'Respirer, doser, tenir : la souplesse générale en douceur.', cover: 'side-bend', tone: 'butter',
    warm: ['march', 'arm-circles', 'cat-cow'], cool: ['breathing'],
    steps: [
      st('Trouver la bonne tension', 'ham-stretch', 2, 20, 30, 'Une tension douce, jamais une douleur. Tu dois pouvoir respirer normalement.', ['wall-chest', 'calf-stretch', 'side-bend', 'knee-hug'], 3),
      st('Ouvrir les hanches', 'hip-flexor', 2, 40, 60, 'La position assise raccourcit cette zone : elle répond bien à la régularité.', ['ham-stretch', 'glute-stretch', 'butterfly', 'child-pose'], 4),
      st('Étirer tout le corps', 'wide-fold', 2, 30, 45, 'Tu enchaînes le haut et le bas sans te presser.', ['hip-flexor', 'open-book', 'quad-stretch', 'wall-chest', 'side-bend'], 4),
      st('Garder le rythme', 'ham-stretch', 2, 40, 60, 'Des étirements un peu plus longs, deux à trois fois par semaine.', ['hip-flexor', 'glute-stretch', 'butterfly', 'open-book', 'calf-stretch'], 6),
    ],
  },
  {
    id: 'ecart', group: 'souplesse', soft: true, name: 'Vers le grand écart', aim: 'Assouplir l’arrière des cuisses et l’avant des hanches, à ton rythme.', cover: 'half-split', tone: 'sage',
    caution: 'Le grand écart n’est pas accessible à tout le monde : la forme des hanches compte autant que l’entraînement. Chaque étape a sa valeur, même sans aller plus loin. Ne force jamais l’amplitude et ne pratique jamais à froid.',
    warm: ['march', 'leg-swing', 'hip-circles'], cool: ['knee-hug', 'butterfly', 'breathing'],
    steps: [
      st('Arrière des cuisses', 'ham-stretch', 2, 30, 45, 'Tu apprends à t’incliner depuis les hanches, dos long.', ['hip-flexor', 'butterfly', 'glute-stretch', 'glute-bridge'], 4),
      st('Avant des hanches', 'hip-flexor', 2, 40, 60, 'L’autre moitié du grand écart, souvent oubliée.', ['ham-stretch', 'quad-stretch', 'glute-bridge', 'butterfly'], 6),
      st('Demi grand écart', 'half-split', 2, 40, 60, 'Une seule jambe allongée, avec les mains sur des appuis.', ['hip-flexor', 'wide-fold', 'single-bridge', 'straight-leg-raise'], 8),
      st('Avec des appuis hauts', 'front-split', 2, 30, 60, 'Les bras portent ton poids. La distance au sol n’est pas un critère.', ['half-split', 'hip-flexor', 'straight-leg-raise', 'butterfly'], 10),
    ],
  },
  {
    id: 'hanches', group: 'souplesse', soft: true, name: 'Hanches et chevilles', aim: 'Bouger plus librement pour marcher, s’accroupir et s’entraîner.', cover: 'hip-flexor', tone: 'peach',
    warm: ['march', 'hip-circles', 'leg-swing'], cool: ['knee-hug', 'calf-stretch'],
    steps: [
      st('Des hanches qui bougent', 'leg-swing', 2, 30, 40, 'De petits mouvements réguliers, sans chercher la hauteur.', ['hip-circles', 'knee-hug', 'butterfly', 'tib-raise'], 3),
      st('Des chevilles plus libres', 'ankle-wall', 2, 40, 60, 'Une cheville mobile aide pour les squats et les escaliers.', ['calf-stretch', 'calf-raise', 'tib-raise', 'hip-flexor'], 4),
      st('Ouvrir l’avant des hanches', 'hip-flexor', 2, 40, 60, 'Tu gagnes de l’amplitude, puis les fessiers apprennent à l’utiliser.', ['glute-bridge', 'butterfly', 'glute-stretch', 'ankle-wall'], 4),
      st('S’accroupir avec un appui', 'deep-squat-hold', 2, 15, 40, 'Hanches et chevilles travaillent ensemble, tes bras gardent le contrôle.', ['ankle-wall', 'butterfly', 'hip-flexor', 'glute-bridge'], 4),
    ],
  },
  {
    id: 'dos', group: 'souplesse', soft: true, name: 'Épaules et dos', aim: 'Délier le haut du corps, surtout après de longues heures assises.', cover: 'open-book', tone: 'butter',
    warm: ['arm-circles', 'cat-cow'], cool: ['child-pose', 'breathing'],
    steps: [
      st('Réveiller la colonne', 'cat-cow', 2, 30, 40, 'Un mouvement lent, calé sur la respiration.', ['side-bend', 'chest-opener', 'neck-tilt', 'child-pose'], 3),
      st('Des épaules qui glissent', 'wall-slide', 2, 6, 10, 'Lever les bras sans cambrer ni hausser les épaules.', ['wall-chest', 'cross-arm', 'chest-opener', 'band-pull-apart'], 3),
      st('Tourner le haut du dos', 'open-book', 2, 40, 60, 'La rotation vient du haut du dos, le bassin reste calme.', ['cat-cow', 'child-pose', 'wall-chest', 'bird-dog'], 4),
      st('Allonger et soutenir', 'sphinx', 2, 20, 40, 'Tu ajoutes un peu de force pour garder ce que tu as gagné.', ['child-pose', 'open-book', 'prone-pull', 'wall-slide'], 4),
    ],
  },
  {
    id: 'stabilite', group: 'prepa', name: 'Stabilité et équilibre', aim: 'Renforcer les muscles qui stabilisent chevilles, genoux, hanches et épaules.', cover: 'one-leg-reach', tone: 'sage',
    caution: 'Ce parcours renforce les muscles autour des articulations et améliore le contrôle. Il ne soigne pas une blessure et ne garantit pas de les éviter toutes.',
    warm: ['march', 'hip-circles', 'leg-swing'], cool: ['calf-stretch', 'glute-stretch', 'cross-arm'],
    steps: [
      st('Un pied devant l’autre', 'tandem-stand', 3, 20, 40, 'Près d’un appui, tu apprends à corriger sans te crisper.', ['calf-raise', 'tib-raise', 'glute-bridge', 'ext-rotation']),
      st('Sur une jambe', 'one-leg-stand', 3, 20, 60, 'Cheville, genou et hanche travaillent ensemble.', ['side-plank-knee', 'calf-raise', 'side-leg-raise', 'ext-rotation', 'tib-raise']),
      st('Le tronc qui résiste', 'bird-dog', 3, 6, 12, 'Le bassin reste immobile pendant que les membres bougent.', ['one-leg-stand', 'side-plank-knee', 'clamshell', 'ext-rotation']),
      st('L’avion', 'one-leg-reach', 3, 3, 8, 'Équilibre et mouvement réunis, une main près de l’appui.', ['single-bridge', 'side-plank', 'calf-raise', 'ext-rotation']),
    ],
  },
  {
    id: 'endurance', group: 'prepa', name: 'Endurance et coordination', aim: 'Tenir l’effort plus longtemps, sans saut et sans s’essouffler d’un coup.', cover: 'cross-crawl', tone: 'peach',
    caution: 'Tu dois pouvoir dire une phrase courte pendant l’effort. Douleur dans la poitrine, malaise ou essoufflement inhabituel : arrête et demande un avis médical.',
    warm: ['march', 'arm-circles', 'hip-circles'], cool: ['calf-stretch', 'side-bend', 'breathing'],
    steps: [
      st('Trouver le rythme', 'march', 4, 30, 60, 'Une allure régulière, bras actifs.', ['chair-squat', 'step-jack', 'incline-plank']),
      st('Se déplacer de côté', 'side-steps', 4, 30, 60, 'Les pas d’abord, les bras ensuite.', ['march', 'calf-raise', 'glute-bridge', 'punch-up']),
      st('Croiser bras et jambes', 'cross-crawl', 4, 30, 60, 'La coordination demande de l’attention : commence lentement.', ['side-steps', 'bird-dog', 'step-jack']),
      st('Enchaîner', 'step-jack', 5, 40, 60, 'Un effort soutenu, toujours sans saut.', ['shadow-box', 'cross-crawl', 'side-steps', 'chair-squat']),
      st('Tenir le tempo', 'shadow-box', 5, 45, 60, 'Souffle, appuis et bras travaillent ensemble.', ['step-jack', 'cross-crawl', 'punch-up', 'forearm-plank']),
    ],
  },
];
// Les figures de calisthénie suivent les mêmes règles, mais vivent dans leur propre espace (js/screens/calis.js)
export const PATH = Object.fromEntries([...PATHS, ...FIGURES].map((p) => [p.id, p]));

// Séances dédiées : une réserve d'exercices, dans l'ordre où ils s'enchaînent bien.
export const THEMES = {
  mobilite: { name: 'Mobilité', hint: 'Des mouvements lents et amples, pour tout le corps.', pool: ['cat-cow', 'hip-circles', 'arm-circles', 'leg-swing', 'open-book', 'ankle-wall', 'wall-slide', 'hip-flexor', 'side-bend', 'deep-squat-hold', 'chest-opener', 'butterfly', 'child-pose', 'neck-tilt', 'breathing'] },
  souplesse: { name: 'Souplesse', hint: 'Hanches, jambes et dos, muscles déjà chauds.', warm: ['march', 'leg-swing'], pool: ['ham-stretch', 'hip-flexor', 'butterfly', 'glute-stretch', 'half-split', 'side-bend', 'wide-fold', 'open-book', 'quad-stretch', 'calf-stretch', 'child-pose', 'knee-hug'] },
  etirements: { name: 'Étirements', hint: 'Relâcher les principaux muscles, sans forcer.', pool: ['ham-stretch', 'wall-chest', 'quad-stretch', 'calf-stretch', 'glute-stretch', 'cross-arm', 'hip-flexor', 'side-bend', 'knee-hug', 'child-pose', 'neck-tilt', 'breathing'] },
  articulaire: { name: 'Renforcement articulaire', work: true, hint: 'Les muscles qui stabilisent chevilles, genoux, hanches et épaules.', warm: ['march', 'hip-circles', 'arm-circles'], pool: ['one-leg-stand', 'glute-bridge', 'ext-rotation', 'calf-raise', 'bird-dog', 'side-leg-raise', 'tib-raise', 'side-plank-knee', 'straight-leg-raise', 'wall-slide', 'one-leg-reach', 'clamshell'], cool: ['calf-stretch', 'glute-stretch'] },
  prepa: { name: 'Préparation physique', work: true, hint: 'Jambes, poussée, tirage, tronc et souffle.', warm: ['march', 'arm-circles', 'hip-circles'], pool: ['chair-squat', 'wall-pushup', 'prone-pull', 'side-steps', 'squat', 'incline-pushup', 'cross-crawl', 'glute-bridge', 'dead-bug', 'step-jack', 'split-squat', 'knee-plank', 'one-leg-stand'], cool: ['hip-flexor', 'wall-chest', 'breathing'] },
};
