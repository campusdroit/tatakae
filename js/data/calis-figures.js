// Calisthénie : familles, figures (parcours à prérequis), capacités, séances prêtes, sécurité et sources.
// Une figure a la même forme qu'un parcours de paths.js (groupe « calis »), plus req (prérequis avant de commencer)
// et bridge (ce qui aide, ailleurs dans l'app). Seuils : repères généraux et prudents, non validés par un professionnel.
const st = (name, ex, sets, from, goal, why, plus = [], days = 2) => ({ name, ex, sets, from, goal, why, plus, days });

export const FAMILIES = [
  { id: 'pompes', name: 'Pompes', hint: 'Pousser son propre poids, du mur au sol.', cover: 'pushup', ids: ['wall-pushup', 'incline-pushup', 'scap-pushup', 'knee-pushup', 'negative-pushup', 'pushup', 'diamond-pushup', 'decline-pushup', 'pike-pushup', 'archer-pushup'] },
  { id: 'tractions', name: 'Suspension et tractions', hint: 'Tenir, puis se hisser. Le dos et la prise d’abord.', cover: 'pullup', ids: ['prone-pull', 'inverted-row', 'dead-hang', 'scap-pull', 'band-pullup', 'assisted-pullup', 'negative-pullup', 'chinup', 'pullup'] },
  { id: 'dips', name: 'Dips', hint: 'Pousser vers le bas, épaules toujours contrôlées.', cover: 'dip', ids: ['bench-dip', 'support-hold', 'negative-dip', 'dip'] },
  { id: 'jambes', name: 'Squats et fentes', hint: 'Deux jambes, puis une, à l’amplitude qui te convient.', cover: 'reverse-lunge', ids: ['chair-squat', 'squat', 'wall-sit', 'split-squat', 'reverse-lunge', 'bulgarian-squat', 'box-pistol', 'assisted-pistol', 'pistol-squat', 'glute-bridge', 'single-bridge'] },
  { id: 'gainage', name: 'Gainage', hint: 'De face, de côté, puis en mouvement lent.', cover: 'forearm-plank', ids: ['incline-plank', 'knee-plank', 'forearm-plank', 'high-plank', 'mountain-climber', 'plank-tap', 'side-plank-knee', 'side-plank'] },
  { id: 'creux', name: 'Abdominaux profonds', hint: 'Le bas du dos plaqué au sol, puis à la barre.', cover: 'hollow-hold', ids: ['toe-taps', 'dead-bug', 'tuck-hollow', 'hollow-hold', 'hollow-rock', 'hanging-knee-raise', 'hanging-leg-raise'] },
  { id: 'appuis', name: 'Appuis sur les mains', hint: 'Corbeau, L-sit et équilibre sur les mains.', cover: 'crow', ids: ['wrist-prep', 'crow-lean', 'crow-one-foot', 'crow', 'lsit-feet', 'tuck-lsit', 'one-leg-lsit', 'l-sit', 'pike-hold', 'wall-l', 'wall-handstand', 'wall-float', 'handstand'] },
  { id: 'equilibre', name: 'Stabilité et équilibre', hint: 'Cheville, hanche et regard : la base de tout le reste.', cover: 'one-leg-reach', ids: ['tandem-stand', 'one-leg-stand', 'one-leg-reach', 'bird-dog'] },
];

const HANDS = { href: 'sport/parcours?seance=articulaire', name: 'Séance de renforcement articulaire', why: 'Épaules, hanches et chevilles plus stables.' };
const MOB = { href: 'sport/parcours?seance=mobilite', name: 'Séance de mobilité', why: 'Des épaules et un dos mobiles rendent la position plus facile à tenir.' };
const HIP = { href: 'sport/parcours/hanches', name: 'Parcours hanches et chevilles', why: 'Une cheville mobile garde le talon au sol.' };
const STAB = { href: 'sport/parcours/stabilite', name: 'Parcours équilibre et stabilité', why: 'Tenir sur une jambe sans chercher l’appui.' };
const SOUPLE = { href: 'sport/parcours/etirer', name: 'Parcours pour s’assouplir', why: 'L’arrière des cuisses freine souvent les jambes tendues.' };
const PIL = { href: 'sport/videos/pilates', name: 'Vidéos de Pilates', why: 'Un travail complémentaire du centre, à faire en suivant une vidéo.' };
const INV = 'Tête en bas, la pression monte dans les yeux et la tête. Demande d’abord un avis médical en cas de glaucome, de problème de rétine, d’hypertension, de vertiges, de problème de nuque ou de grossesse.';

export const FIGURES = [
  {
    id: 'cal-hollow', group: 'calis', name: 'Hollow body', aim: 'La forme de base de presque toutes les figures.', cover: 'hollow-hold', tone: 'butter',
    req: [['dead-bug', 2, 8]], bridge: [PIL], warm: ['cat-cow', 'hip-circles', 'march'], cool: ['sphinx', 'knee-hug', 'child-pose'],
    steps: [
      st('Genoux pliés', 'tuck-hollow', 3, 10, 25, 'Tu apprends à garder le bas du dos collé au sol en respirant.', ['dead-bug', 'glute-bridge', 'bird-dog']),
      st('Jambes tendues', 'hollow-hold', 3, 8, 30, 'Plus les jambes sont basses, plus c’est dur. Remonte-les dès que le dos décolle.', ['side-plank-knee', 'glute-bridge', 'superman']),
      st('En bascule', 'hollow-rock', 3, 3, 10, 'Le corps reste d’un seul bloc pendant que tout bouge.', ['side-plank', 'superman', 'glute-bridge']),
    ],
  },
  {
    id: 'cal-crow', group: 'calis', name: 'Crow pose', aim: 'Le corbeau : un premier équilibre sur les mains, près du sol.', cover: 'crow', tone: 'sage',
    req: [['high-plank', 2, 20]], bridge: [HIP, MOB], warm: ['wrist-prep', 'cat-cow', 'arm-circles'], cool: ['child-pose', 'wall-chest', 'butterfly'],
    caution: 'Les poignets portent tout le poids. Place un coussin devant toi et arrête si un poignet fait mal.',
    steps: [
      st('Basculer vers l’avant', 'crow-lean', 3, 8, 15, 'Tu découvres que l’équilibre se trouve en avançant, pas en sautant.', ['scap-pushup', 'high-plank', 'dead-bug']),
      st('Un pied décollé', 'crow-one-foot', 3, 3, 10, 'Un seul pied à la fois : tu peux toujours reposer l’autre.', ['scap-pushup', 'high-plank', 'tuck-hollow']),
      st('Le corbeau', 'crow', 3, 2, 10, 'Une seconde compte déjà. Le temps vient avec les essais.', ['high-plank', 'tuck-hollow', 'scap-pushup']),
    ],
  },
  {
    id: 'cal-lsit', group: 'calis', name: 'L-sit', aim: 'Porter tout son corps sur les mains, jambes à l’horizontale.', cover: 'l-sit', tone: 'butter',
    req: [['high-plank', 2, 20], ['tuck-hollow', 2, 20]], bridge: [SOUPLE], warm: ['wrist-prep', 'arm-circles', 'hip-circles'], cool: ['hip-flexor', 'wall-chest', 'child-pose'],
    caution: 'Deux cales larges et stables suffisent, par exemple des briques de yoga. Des livres empilés glissent : évite-les.',
    steps: [
      st('Pieds au sol', 'lsit-feet', 3, 6, 20, 'Tu apprends à pousser les épaules vers le bas.', ['tuck-hollow', 'scap-pushup', 'glute-bridge']),
      st('Groupé', 'tuck-lsit', 3, 3, 15, 'Les pieds quittent le sol, genoux près de la poitrine.', ['tuck-hollow', 'scap-pushup', 'superman']),
      st('Une jambe tendue', 'one-leg-lsit', 3, 3, 10, 'Alterne la jambe tendue d’une série à l’autre.', ['hollow-hold', 'scap-pushup', 'glute-bridge']),
      st('Le L-sit', 'l-sit', 3, 2, 10, 'Quelques secondes propres valent mieux qu’une longue tenue affaissée.', ['hollow-hold', 'scap-pushup', 'superman']),
    ],
  },
  {
    id: 'cal-handstand', group: 'calis', name: 'Handstand', aim: 'L’équilibre sur les mains, d’abord avec un mur.', cover: 'handstand', tone: 'peach',
    req: [['high-plank', 3, 30]], bridge: [MOB, HANDS], warm: ['wrist-prep', 'wall-slide', 'arm-circles'], cool: ['child-pose', 'wall-chest', 'cross-arm'],
    caution: INV,
    steps: [
      st('En V, mains au sol', 'pike-hold', 3, 12, 30, 'Les épaules s’habituent à porter, tête en bas, pieds au sol.', ['scap-pushup', 'tuck-hollow', 'prone-pull']),
      st('En équerre au mur', 'wall-l', 3, 6, 20, 'Le poids passe au-dessus des mains, et tu apprends à redescendre.', ['scap-pushup', 'tuck-hollow', 'prone-pull']),
      st('Ventre au mur', 'wall-handstand', 3, 6, 40, 'Tu construis l’alignement et l’endurance des épaules.', ['tuck-hollow', 'prone-pull', 'scap-pushup']),
      st('Quitter le mur d’un pied', 'wall-float', 3, 2, 6, 'Les doigts apprennent à corriger l’équilibre.', ['hollow-hold', 'prone-pull', 'scap-pushup']),
      st('Sans mur', 'handstand', 3, 1, 10, 'Des mois de pratique sont normaux. Garde le mur aussi longtemps que tu veux.', ['hollow-hold', 'prone-pull', 'scap-pushup']),
    ],
  },
  {
    id: 'cal-pompes', group: 'calis', name: 'Pompes avancées', aim: 'Mains rapprochées, pieds surélevés, puis archer.', cover: 'archer-pushup', tone: 'peach',
    req: [['pushup', 3, 8]], bridge: [{ href: 'sport/parcours/pompes', name: 'Parcours « Apprendre les pompes »', why: 'Pour construire tes premières pompes, depuis le mur.' }], warm: ['wrist-prep', 'arm-circles', 'wall-slide'], cool: ['wall-chest', 'cross-arm', 'child-pose'],
    steps: [
      st('Plus de volume', 'pushup', 3, 6, 10, 'Dix pompes propres trois fois : la base des variantes.', ['prone-pull', 'band-row', 'forearm-plank']),
      st('Mains rapprochées', 'diamond-pushup', 3, 3, 8, 'Les triceps prennent le relais.', ['prone-pull', 'band-row', 'side-plank-knee']),
      st('Pieds surélevés', 'decline-pushup', 3, 4, 10, 'Davantage de poids dans les bras. Commence très bas.', ['prone-pull', 'band-row', 'forearm-plank']),
      st('L’archer', 'archer-pushup', 3, 1, 5, 'Un bras travaille, l’autre aide.', ['prone-pull', 'band-row', 'side-plank-knee']),
    ],
  },
  {
    id: 'cal-dips', group: 'calis', name: 'Dips', aim: 'Se soulever entre deux barres, sans forcer sur les épaules.', cover: 'dip', tone: 'sage', need: 'parallèles',
    needText: 'À partir de la deuxième étape, il faut de vraies barres parallèles, à la maison, dans un parc ou en salle. Deux chaises peuvent basculer. Sans barres, les pompes mains rapprochées travaillent les mêmes muscles.',
    req: [['incline-pushup', 3, 8], ['pushup', 3, 5]], bridge: [HANDS], warm: ['wrist-prep', 'arm-circles', 'wall-slide'], cool: ['wall-chest', 'cross-arm', 'side-bend'],
    caution: 'Descends seulement jusqu’à l’angle droit des coudes. Une gêne à l’avant de l’épaule est un signal d’arrêt.',
    steps: [
      st('Sur une chaise', 'bench-dip', 3, 5, 10, 'Une petite amplitude, avec l’aide des pieds.', ['prone-pull', 'scap-pushup', 'band-row']),
      st('Tenir aux barres', 'support-hold', 3, 6, 20, 'Épaules basses, coudes tendus : la position de départ.', ['prone-pull', 'scap-pushup', 'dead-bug']),
      st('La descente lente', 'negative-dip', 3, 2, 5, 'Tu freines, les pieds t’aident à remonter.', ['prone-pull', 'band-row', 'dead-bug']),
      st('Premiers dips', 'dip', 3, 1, 5, 'Un dip contrôlé est déjà un vrai dip.', ['prone-pull', 'band-row', 'dead-bug']),
    ],
  },
  {
    id: 'cal-pistol', group: 'calis', name: 'Pistol squat', aim: 'Le squat sur une jambe, avec de l’aide aussi longtemps qu’il le faut.', cover: 'pistol-squat', tone: 'sage',
    req: [['split-squat', 3, 10], ['one-leg-stand', 2, 30]], bridge: [HIP, STAB], warm: ['ankle-wall', 'leg-swing', 'hip-circles'], cool: ['quad-stretch', 'calf-stretch', 'glute-stretch'],
    caution: 'Cette figure sollicite fortement les genoux. Elle est facultative : les trois premières étapes suffisent pour des jambes solides.',
    steps: [
      st('Pied arrière surélevé', 'bulgarian-squat', 3, 4, 8, 'La jambe avant porte presque tout, l’équilibre reste facile.', ['single-bridge', 'one-leg-stand', 'calf-raise']),
      st('S’asseoir sur une jambe', 'box-pistol', 3, 2, 6, 'La chaise fixe la profondeur et te rassure.', ['single-bridge', 'one-leg-reach', 'calf-raise']),
      st('Avec un appui', 'assisted-pistol', 3, 2, 6, 'Les mains donnent juste ce qu’il faut d’aide.', ['one-leg-reach', 'single-bridge', 'calf-raise']),
      st('Équilibre en mouvement', 'one-leg-reach', 3, 4, 8, 'Hanche et cheville apprennent à corriger sans appui.', ['single-bridge', 'side-plank-knee', 'calf-raise']),
      st('Le pistol squat', 'pistol-squat', 3, 1, 4, 'Garde un appui à portée de main, même quand tu n’en as plus besoin.', ['single-bridge', 'side-plank-knee', 'calf-raise']),
    ],
  },
  {
    id: 'cal-barre', group: 'calis', name: 'Jambes à la barre', aim: 'Monter les genoux, puis les jambes, sans se balancer.', cover: 'hanging-leg-raise', tone: 'butter', need: 'traction',
    needText: 'Il faut une barre de traction bien fixée, ou la salle. Sans barre, le hollow body travaille les mêmes muscles au sol.',
    req: [['dead-hang', 3, 20], ['dead-bug', 2, 8]], bridge: [SOUPLE], warm: ['arm-circles', 'wall-slide', 'hip-circles'], cool: ['child-pose', 'sphinx', 'side-bend'],
    steps: [
      st('Genoux à la poitrine', 'hanging-knee-raise', 3, 3, 8, 'Le bassin s’enroule, le corps ne se balance pas.', ['tuck-hollow', 'prone-pull', 'glute-bridge']),
      st('Jambes tendues', 'hanging-leg-raise', 3, 1, 6, 'Jusqu’à l’horizontale, pas plus haut.', ['hollow-hold', 'prone-pull', 'glute-bridge']),
    ],
  },
];
// Figures dont le parcours existe déjà dans « Apprendre » : on y renvoie, sans le recopier
export const LINKED = [{ id: 'pompes', name: 'Push-up', sub: 'Du mur aux premières pompes' }, { id: 'tractions', name: 'Pull-up', sub: 'De la suspension à la traction' }];

// Capacités : `mid` et `top` sont atteints dès qu'un des repères est acquis. `ask` : exercices proposés dans « Faire le point ».
export const PILLARS = [
  { id: 'pousser', name: 'Pousser', cover: 'pushup', mid: [['pushup', 3, 8]], top: [['decline-pushup', 3, 10], ['diamond-pushup', 3, 8], ['dip', 3, 5]], ask: ['incline-pushup', 'knee-pushup', 'pushup'] },
  { id: 'tirer', name: 'Tirer', cover: 'pullup', bar: true, mid: [['negative-pullup', 3, 3], ['inverted-row', 3, 8]], top: [['pullup', 3, 5], ['chinup', 3, 5]], ask: ['dead-hang', 'scap-pull', 'negative-pullup', 'pullup'] },
  { id: 'jambes', name: 'Jambes', cover: 'reverse-lunge', mid: [['split-squat', 3, 10], ['reverse-lunge', 3, 10]], top: [['assisted-pistol', 3, 5], ['bulgarian-squat', 3, 12]], ask: ['squat', 'split-squat', 'box-pistol', 'assisted-pistol'] },
  { id: 'tronc', name: 'Tronc', cover: 'hollow-hold', mid: [['forearm-plank', 3, 40], ['tuck-hollow', 3, 20]], top: [['hollow-hold', 3, 30], ['hanging-knee-raise', 3, 10]], ask: ['dead-bug', 'forearm-plank', 'tuck-hollow', 'hollow-hold'] },
  { id: 'equilibre', name: 'Équilibre et appuis', cover: 'crow', mid: [['one-leg-stand', 3, 45], ['crow-lean', 3, 15], ['pike-hold', 3, 30]], top: [['crow', 3, 10], ['wall-handstand', 3, 20]], ask: ['one-leg-stand', 'high-plank', 'pike-hold', 'crow-lean'] },
];
export const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé'];

// Progressions : la séance prend l'échelon qui correspond à ce qui est acquis
export const TRACKS = {
  pousser: ['wall-pushup', 'incline-pushup', 'knee-pushup', 'negative-pushup', 'pushup', 'diamond-pushup', 'decline-pushup', 'archer-pushup'],
  tirer: ['prone-pull', 'dead-hang', 'scap-pull', 'band-pullup', 'negative-pullup', 'chinup', 'pullup'],
  epaules: ['scap-pushup', 'pike-hold', 'pike-pushup'],
  jambes: ['chair-squat', 'squat', 'split-squat', 'reverse-lunge', 'bulgarian-squat', 'box-pistol', 'assisted-pistol'],
  fessiers: ['glute-bridge', 'single-bridge'],
  planche: ['knee-plank', 'forearm-plank', 'high-plank', 'mountain-climber', 'plank-tap'],
  creux: ['toe-taps', 'dead-bug', 'tuck-hollow', 'hollow-hold', 'hollow-rock'],
  cote: ['side-plank-knee', 'side-plank'],
  equilibre: ['tandem-stand', 'one-leg-stand', 'one-leg-reach'],
  appuis: ['wrist-prep', 'crow-lean', 'crow-one-foot', 'crow'],
};
export const AIMS = {
  complet: { name: 'Tout le corps', hint: 'Pousser, tirer, jambes et centre.', tracks: ['pousser', 'jambes', 'tirer', 'creux', 'fessiers', 'equilibre'] },
  haut: { name: 'Haut du corps', hint: 'Bras, épaules et dos.', tracks: ['pousser', 'tirer', 'epaules', 'planche'] },
  bas: { name: 'Jambes', hint: 'Force et stabilité, sans saut.', tracks: ['jambes', 'fessiers', 'equilibre', 'cote'] },
  centre: { name: 'Sangle abdominale', hint: 'Gainage de face, de côté et au sol.', tracks: ['creux', 'planche', 'cote', 'fessiers'] },
  appuis: { name: 'Équilibre et appuis', hint: 'Mains, poignets et coordination.', tracks: ['appuis', 'epaules', 'equilibre', 'creux'] },
  endurance: { name: 'Endurance', hint: 'Des variantes plus faciles, plus longtemps.', tracks: ['pousser', 'jambes', 'planche', 'tirer', 'fessiers', 'cote'], long: true },
};
export const PRESETS = [
  { id: 'base', name: 'Les bases', aim: 'complet', minutes: 20, cover: 'incline-pushup' }, { id: 'haut', name: 'Bras et dos', aim: 'haut', minutes: 20, cover: 'prone-pull' },
  { id: 'jambes', name: 'Jambes solides', aim: 'bas', minutes: 20, cover: 'reverse-lunge' }, { id: 'centre', name: 'Centre en 10 minutes', aim: 'centre', minutes: 10, cover: 'tuck-hollow' },
  { id: 'mains', name: 'Sur les mains', aim: 'appuis', minutes: 15, cover: 'crow-lean' }, { id: 'souffle', name: 'Tenir plus longtemps', aim: 'endurance', minutes: 30, cover: 'forearm-plank' },
];

// ---------- Sécurité ----------
export const STOP = 'Une douleur n’est jamais une étape normale. Arrête si elle apparaît, et consulte si elle persiste. Douleur dans la poitrine, malaise ou perte de force soudaine : appelle le 15 ou le 112.';
export const SAFE = {
  inversion: INV,
  support: 'Déconseillé avec un poignet, un coude ou une épaule douloureux. Échauffe toujours les poignets avant.',
  dip: 'Déconseillé si l’avant de l’épaule est douloureux ou s’il s’est déjà déboîté. L’amplitude reste petite.',
  'pull-v': 'Déconseillé avec une épaule ou un coude douloureux. Monte sur un appui stable, ne saute pas pour attraper la barre.',
  squat: 'Reste dans une amplitude sans douleur. Avec un genou, une hanche ou une cheville sensible, garde un appui ou une variante plus facile.',
  'push-h': 'Avec un poignet sensible, pose les mains sur un support plus haut. Une épaule douloureuse : arrête.',
  'push-v': 'Déconseillé avec une épaule ou une nuque douloureuse. La tête est plus basse que le bassin : même prudence que pour les positions tête en bas.',
  deadbug: 'Si le bas du dos se décolle ou fait mal, remonte les jambes ou plie les genoux. Pendant la grossesse ou après un accouchement, demande un avis avant ce type d’abdominaux.',
  crunch: 'Épaule ou coude douloureux : choisis une variante au sol. Pendant la grossesse ou après un accouchement, demande un avis avant ce type d’abdominaux.',
  plank: 'Respire tout au long de l’effort. Avec une hypertension non équilibrée, évite de tenir longtemps en bloquant le souffle.',
};
// Pages réellement lues le 26/12/2026 (résumés pour les deux études)
export const SOURCES = [
  { org: 'J Strength Cond Res, 2018', title: 'Progression par variantes de pompes et force', url: 'https://pubmed.ncbi.nlm.nih.gov/29466268/', say: 'Petit essai de 4 semaines chez 23 hommes entraînés : passer à des variantes de pompes plus difficiles a amélioré la force.' },
  { org: 'PLoS One, 2015', title: 'Pression dans l’œil et positions tête en bas', url: 'https://pubmed.ncbi.nlm.nih.gov/26698309/', say: 'Quatre postures de yoga tête en bas ont fait monter la pression de l’œil en une minute, avec retour à la normale en deux minutes.' },
  { org: 'OMS', title: 'Activité physique', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity', say: 'Renforcement des grands groupes musculaires conseillé au moins deux jours par semaine.' },
];
