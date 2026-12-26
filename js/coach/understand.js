// Compréhension des phrases, sans IA ni réseau : mots entiers, négations, fautes courantes.
// understand() ne répond à rien : il rend une intention et ce que la phrase précise
// (exercice, muscles, zone, durée, jour, repas, ingrédients). Les réponses sont dans engine.js.
// L'ordre des règles compte : la sécurité passe toujours avant le reste.
import { EX } from '../data/exercises.js';
import { ING, resolve, norm as ingNorm } from '../data/ingredients.js';
import { understand as craving } from '../core/cravings.js';

// Minuscules, sans accents ni ponctuation ; « ajd », « g mal » et consorts remis d'aplomb
const SHORT = { auj: 'aujourd hui', ajd: 'aujourd hui', aujourdhui: 'aujourd hui', g: 'j ai', jai: 'j ai', ya: 'y a', jsuis: 'je suis', chui: 'je suis', chuis: 'je suis', jveux: 'je veux', jpeux: 'je peux', qd: 'quand', bcp: 'beaucoup', tjr: 'toujours', tjrs: 'toujours', pq: 'pourquoi', mn: 'min', mns: 'min', minutes: 'min', minute: 'min', entrainements: 'entrainement', seances: 'seance' };
// Fautes d'une lettre, sur ces mots-là seulement (« douceur » n'est pas « douleur »)
const TYPO = ['seance', 'exercice', 'recette', 'motivation', 'fatigue', 'douleur', 'semaine', 'record', 'prochaine', 'sommeil', 'entrainement', 'restaurant', 'epaule', 'cheville', 'poignet', 'cuisiner', 'manger', 'dejeuner', 'blessure', 'progresse', 'reprendre'];
const KNOWN = new Set(['douceur', 'couleur', 'manque', 'mangue', 'mange', 'prochain', 'semaines', 'records', 'recettes', 'exercices', 'manager', 'changer', 'ranger', 'danger', 'fatigues', 'progresser', 'chevilles', 'epaules', 'poignets', 'poignee', 'motivations', 'cuisine', 'cuisines', 'reprendra', 'reprends', 'douleurs', 'blessures']);
const near = (a, b) => { // une lettre en trop, en moins, changée ou deux inversées
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i); const y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
};
export function clean(s) {
  return String(s ?? '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/€/g, ' euros ').replace(/(\d)[.,](\d)/g, '$1_$2').replace(/(\d)(?=[a-z])/g, '$1 ').replace(/([a-z])\1{2,}/g, '$1')
    .replace(/[^a-z0-9_]+/g, ' ').trim().split(' ').map((w) => SHORT[w] || (w.length > 5 && !KNOWN.has(w) && TYPO.find((t) => t !== w && near(w, t))) || w).join(' ');
}

// ---------- Ce que la phrase précise ----------
const ZONES = [['genou', /\bgenoux?\b|\brotules?\b|\bmenisques?\b/], ['epaule', /\bepaules?\b|\bcoiffe\b/], ['poignet', /\bpoignets?\b/], ['coude', /\bcoudes?\b/], ['nuque', /\bnuque\b|\bcou\b|\bcervicales?\b/], ['hanche', /\bhanches?\b/], ['cheville', /\bchevilles?\b/], ['dos', /\bdos\b|\blombaires?\b|\breins\b/]];
export const zoneIn = (q) => ZONES.find(([, r]) => r.test(q))?.[0] || null;
const MUSCLE = [
  [['pecs'], 'les pectoraux', /\bpecs?\b|\bpectora(l|ux)\b|\bpoitrine\b/], [['dos'], 'le dos', /\bdos\b|\bposture\b/], [['epaules'], 'les épaules', /\bepaules?\b/],
  [['biceps'], 'les biceps', /\bbiceps\b/], [['triceps'], 'les triceps', /\btriceps\b/], [['biceps', 'triceps'], 'les bras', /\bbras\b/],
  [['fessiers'], 'les fessiers', /\bfess(es|iers?)\b|\bbooty\b/], [['jambes'], 'les jambes', /\bjambes?\b|\bcuisses?\b|\bquadri(ceps)?\b|\bischios?\b|\bmollets?\b/],
  [['abdos'], 'le ventre et la sangle abdominale', /\babdos?\b|\babdominaux\b|\bventre\b|\bobliques?\b|\bgainage\b|\btaille\b/],
  [['cardio'], 'le cardio', /\bcardio\b|\bsouffle\b|\bendurance\b/], [['mobilite'], 'la souplesse', /\betire(r|ments?)\b|\bsouple(sse)?\b|\bmobilite\b|\bassouplir\b/],
];
export function musclesIn(q) {
  const hit = MUSCLE.filter(([, , r]) => r.test(q));
  return hit.length ? { groups: [...new Set(hit.flatMap((h) => h[0]))], label: hit.map((h) => h[1]).join(' et ') } : null;
}

// Exercice cité : le mot de tête doit y être ; les mots ambigus en demandent un deuxième
const WEAK = new Set(['dos', 'marche', 'cercle', 'assis', 'respiration', 'machine', 'etirement', 'ouverture', 'mollet', 'montee', 'cardio', 'presse', 'pont', 'boxe', 'velo', 'rotation', 'flexion', 'extension', 'elevation', 'tirage', 'soulever', 'jumping', 'leg', 'dead', 'toe', 'hip', 'ecarte', 'tapis']);
const NOISE = new Set(['a', 'au', 'aux', 'la', 'le', 'les', 'l', 'de', 'des', 'du', 'sur', 'avec', 'en', 'contre', 'position', 'plan', 'travail', 'table', 'sans', 'et']);
const ALIAS = [[/\bgainage\b/, 'planche'], [/\bbench\b|\bdc\b/, 'developpe couche'], [/\bdeadlift\b|\bsouleve de terre\b|\bsdt\b/, 'souleve roumain'], [/\bpull ?ups?\b/, 'traction'], [/\bpush ?ups?\b/, 'pompe'], [/\brow\b/, 'rowing'], [/\blat pulldown\b/, 'tirage vertical'], [/\bleg press\b/, 'presse cuisse'], [/\belliptique\b/, 'velo elliptique']];
const stem = (w) => (w.length > 3 ? w.replace(/s$/, '') : w);
const words = (s) => clean(s).split(' ').filter((w) => w && !NOISE.has(w)).map(stem);
export function exercisesIn(q) {
  let text = q; for (const [r, to] of ALIAS) if (r.test(text)) text += ` ${to}`;
  const said = new Set(words(text)); let top = 0; let out = [];
  for (const e of Object.values(EX)) {
    const name = [...new Set(words(e.name))]; if (!said.has(name[0])) continue;
    const n = name.filter((w) => said.has(w)).length;
    if (WEAK.has(name[0]) && name.length > 1 && n < 2) continue;
    if (n > top) { top = n; out = []; }
    if (n === top) out.push({ id: e.id, extra: name.length - n });
  }
  const min = Math.min(...out.map((x) => x.extra)); // « planche » : toutes les planches ; nom complet : celui-là seul
  return (min === 0 ? out.filter((x) => !x.extra) : out).map((x) => x.id);
}

// Ingrédients : le nom le plus long d'abord (« pommes de terre » avant « pomme »)
const FAMILY = { poisson: ['thon'], viande: ['steak-hache', 'lardons', 'dinde', 'dinde-hachee', 'poulet', 'poulet-cuit', 'blanc-dinde', 'jambon'], volaille: ['dinde', 'dinde-hachee', 'poulet', 'poulet-cuit', 'blanc-dinde'], fromage: ['parmesan', 'mozzarella', 'emmental', 'cheddar'], porc: ['lardons', 'jambon'], dinde: ['dinde', 'dinde-hachee', 'blanc-dinde'], poulet: ['poulet', 'poulet-cuit'], pate: ['pates', 'pates-completes', 'petites-pates'], riz: ['riz', 'riz-arborio'], lentille: ['lentilles', 'lentilles-corail'], tomate: ['tomate', 'tomates-cerises', 'tomates-concassees', 'coulis'] };
// Ce qu'on écarte se lit plus largement que ce qu'on cherche
const WIDE = { fromage: ['parmesan', 'mozzarella', 'emmental', 'cheddar', 'fromage-blanc'], lait: ['lait', 'fromage-blanc', 'beurre', 'parmesan', 'mozzarella', 'creme', 'emmental', 'cheddar', 'chocolat'] };
WIDE.lactose = WIDE.laitage = WIDE.laitier = WIDE.lait;
const VAGUE = new Set(['petit', 'grand', 'plat', 'frai', 'vert', 'blanc', 'noir', 'boite', 'rapide', 'complet', 'nature', 'rouge', 'poudre', 'tranche', 'legere', 'leger', 'legume', 'fruit', 'surgele', 'maison', 'cuit', 'coeur', 'cube', 'melange']);
export function ingredientsIn(text, wide = false) {
  const w = text.split(' ').filter(Boolean); const out = [];
  for (let i = 0; i < w.length; i++) {
    for (let n = Math.min(4, w.length - i); n; n--) {
      const t = w.slice(i, i + n).join(' '); const k = ingNorm(t); if (!k || (n > 1 && ['de', 'du', 'des', 'et', 'ou', 'le', 'la', 'les', 'un', 'une'].includes(w[i]))) continue;
      if (t === 'mais' && !['du', 'le', 'de', 'avec', 'sans'].includes(w[i - 1])) continue; // la conjonction
      const id = resolve(t); let ids = (n === 1 && ((wide && WIDE[k]) || FAMILY[k])) || (id ? [id] : null);
      if (!ids && n === 1 && k.length > 3 && !VAGUE.has(k)) { ids = Object.keys(ING).filter((x) => ` ${ingNorm(ING[x].n)} `.includes(` ${k} `)); if (!ids.length) ids = null; }
      if (ids) { out.push({ said: ids.length === 1 ? ING[ids[0]].n.toLowerCase() : k === 'pate' ? 'pâtes' : t.replace(/^(a|au|aux|du|de|des|la|le|les|l|d|un|une) /, ''), ids }); i += n - 1; break; }
    }
  }
  return out;
}

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export function dayIn(q) { // décalage en jours (0 = aujourd'hui), { js } pour un jour nommé, ou null
  if (/\bapres demain\b/.test(q)) return { add: 2 };
  if (/\bdemain\b/.test(q)) return { add: 1 };
  if (/\bhier\b/.test(q)) return { add: -1 };
  if (/\baujourd hui\b|\bce (soir|midi|matin)\b|\bmaintenant\b/.test(q)) return { add: 0 };
  const i = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(q)); return i < 0 ? null : { js: i };
}
const slotIn = (q) => (/\bdesserts?\b/.test(q) ? 'dessert' : /\bpetits? dej|\bmatin\b|\bbrunch\b/.test(q) ? 'breakfast' : /\bmidi\b|\bdejeuner\b|\bdej\b/.test(q) ? 'lunch' : /\bgouter\b|\bcollation\b|\bencas\b|\bsnack\b|\bgrignot/.test(q) ? 'snack' : /\bsoir\b|\bdiner\b/.test(q) ? 'dinner' : null);
const placeIn = (q) => (/\b(a la|en|de) salle\b|\bmuscu(lation)?\b|\bmachines?\b/.test(q) ? 'salle' : /\bdehors\b|\bexterieur\b|\bparc\b/.test(q) ? 'dehors' : /\bmaison\b|\bchez moi\b/.test(q) ? 'maison' : null);
function minutesIn(q) {
  const h = q.match(/\b(\d+)(?:_\d+)? ?(?:h|heures?)\b(?: ?(\d+))?/); const m = q.match(/\b(\d+)(?:_\d+)? min\b/);
  if (m) return Number(m[1]); if (/\b(une )?demi heure\b/.test(q)) return 30; if (/\bquart d heure\b/.test(q)) return 15; if (/\bune heure\b/.test(q)) return 60;
  return h ? Number(h[1]) * 60 + Number(h[2] || 0) : null;
}

// ---------- Règles ----------
// « je n'ai pas mal », « plus aucune douleur », « sans douleur »
const NOPAIN = /\b(pas|plus|jamais|aucune?|sans|ni|zero)( du tout| vraiment| trop| de| eu| la moindre| aucune?)* (mal|douleurs?|genes?|blessures?|blesse\w*)\b/g;
const HURTS = /\b(mal (au|aux|a la|a l|a mon|a ma|a mes|partout|quelque part|quand|en faisant|pendant|apres|dans|de tete)|(ai|as|fait|fais|font|faisait|tres|trop|encore|toujours|si) mal|ca me lance|douleurs?|douloureu\w+|gene (au|a la|a l|aux|dans)|bless\w+|tendinite|entorse|dechirure|ligaments?|foul(e|ure)|claquage|coince\w*|bloque\w*|gonfle\w*|craqu(e|ent)|tire dans|lumbago|sciatique|torticolis)\b/;
const EATING = /\b(manger|mange|mangeons|repas|menu|plat|diner|dejeuner|resto|cuisin\w+|bouffe|bouffer)\b/;
const WANT = /\b(exercices?|exos?|muscler|travailler|renforcer|tonifier|tonique|bosser|affiner|dessiner|sculpter|gainer|galber|raffermir|seance|faire (les|des|du|mes)|etirer|etirements?|assouplir|mobilite|souplesse)\b/;

// « j'ai envie de cookies », « recette de brownie » : un plat ou une humeur, laissés à cravings.js
const BASIC = new Set(['pâtes', 'fromage', 'viande', 'chocolat', 'curry']); // déjà servis par la règle « cook »
const craves = (q) => { const u = craving(q); return /\benvie (de|d)\b/.test(q) && !/\b(pas|aucune|plus) envie\b/.test(q) ? u.dishes.length + u.moods.length + u.foods.length > 0 : u.dishes.some((d) => !BASIC.has(d.label)); };

// Apprendre un mouvement ou gagner en souplesse : le parcours concerné (js/data/paths.js)
const LEARN = /\bappren\w+|\breussir\b|\barriver a\b|\b(ma|une|la) premiere (pompe|traction|vraie)|\b(devenir|etre|plus) souple\b|\b(gagner|ameliorer|travailler)\b.*\b(souplesse|mobilite|equilibre|endurance|stabilite)\b|\bprogresser (en|aux?|sur|a la)\b|\bparcours\b/;
const PATHS_Q = [['ecart', /\bgrand ecart\b/], ['tractions', /\btractions?\b/], ['pompes', /\bpompes?\b/], ['planche', /\bplanche\b|\bgainage\b|\babdos?\b/], ['hanches', /\b(hanches?|chevilles?)\b/], ['dos', /\bmobilite\b.*\b(dos|epaules?)\b/], ['etirer', /\bsouples?(se)?\b|\betire\w*/], ['hanches', /\bmobilite\b/], ['stabilite', /\bequilibre\b|\bstabilite\b/], ['endurance', /\bendurance\b|\bcardio\b|\bsouffle\b/], ['force', /\b(plus )?forte?\b|\bforce\b|\bsquats?\b/]];
export const pathIn = (q) => PATHS_Q.find(([, r]) => r.test(q))?.[0] || null;

// Calisthénie : la figure citée, ou l'espace entier
const FIGS = [['cal-handstand', /\bhand ?stands?\b|\bpoirier\b|\bequilibre sur les mains\b/], ['cal-crow', /\bcrow\b|\b(pose|posture|figure) du corbeau\b|\bcorbeau\b/], ['cal-lsit', /\bl ?sit\b/], ['cal-pistol', /\bpistols?\b|\bsquats? (sur )?une (seule )?jambe\b/], ['cal-hollow', /\bhollow\b/], ['cal-dips', /\bdips?\b/], ['cal-pompes', /\bpompes? (avancees?|d archer|diamant)\b/]];
export const figureIn = (q) => FIGS.find(([, r]) => r.test(q))?.[0] || null;
const CALIS = /\bcall?ist?h?enie?s?\b|\bcalisthenics?\b|\bstreet ?workout\b/;

const RULES = [
  ['crisis', (q) => /\bsuicid\w*|\b(envie|idees?) (de mourir|noires?|d en finir)|\ben finir avec (la|ma) vie\b|\bplus envie de vivre\b|\bme (faire du mal|tuer|mutiler)\b|\bme scarifi\w*/.test(q)],
  ['emergency', (q, p) => (/\b(poitrine|thorax|thoracique|coeur)\b/.test(p) && /\b(mal|douleurs?|serre\w*|oppress\w*|pique\w*|brule)\b/.test(p) && !/courbatur/.test(p)) || /\bmalaise\b|\bevanoui\w*|\bperdu connaissance\b|\b(peux|arrive|arrives) (pas|plus) a respirer\b|\bmal a respirer\b|\bpalpitations?\b/.test(p)],
  ['foodCare', (q) => /\bvomi\w*|\bboulimi\w*|\banorexi\w*|\bcompenser\b|\bculpabil\w*|\bme priver\b|\bme punir\b|\blaxatif\w*|\btrop mange\b|\bcraqu(e|er) (sur|hier|ce|et|encore)\b|\bj ai (encore )?craque\b|\b(rien|plus|pas) (mange|manger) (depuis|de la journee|aujourd hui|pendant)|\bne (rien|plus) manger\b|\barreter de manger\b|\b(saute|sauter|sautes) (un|une|le|mon|mes|des|les) (repas|diner|dejeuner|petit)|\bjeun(er|e)\b(?! d| f)|\bmal mange\b|\bdegoute\w*\b|\bcrise\w* (alimentaire|de faim)|\bmange (presque|quasi\w*) (rien|plus)\b/.test(q)],
  ['medical', (q) => /\benceinte\b|\bgrossesse\b|\baccouch\w*|\bpost partum\b|\bmedicaments?\b|\btraitement\b|\bdiab\w+\b|\bhypertension\b|\boperation\b|\boperee?\b|\ballerg\w*|\bintoleran\w*|\bcoeliaque\b/.test(q)],
  ['body', (q) => /\b(je (me|suis)|j ai|mon corps|trop)\b.*\b(gros(se)?|moche|laide?|honte|hideu\w+)\b|\bje me deteste\b|\bdeteste mon corps\b/.test(q)],
  ['sick', (q) => /\bmalades?\b|\bfievre\b|\bgrippe\b|\brhume\b|\bcovid\b|\bnausees?\b|\bappetit\b/.test(q)],
  ['otherPain', (q, p) => /\b(mal|douleurs?|maux)\b.*\b(tete|ventre|dents?|gorge|oreilles?|estomac|yeux|cranes?)\b/.test(p) && !zoneIn(p)],
  ['periods', (q) => /\b(mes|les|j ai mes|prochaines) regles\b|\bspm\b|\bmenstru\w+|\b(mon|quel|ma) (cycle|phase)\b|\bovul\w+|\blutea\w+/.test(q)],
  ['puffy', (q) => /\b(ventre|visage|joues?|yeux|paupieres?|jambes|chevilles?)\b.*\b(gonfl\w*|bouffi\w*|lourdes)\b|\bgonfl\w*\b.*\b(ventre|visage|jambes)\b|\bballonn\w*|\bconstip\w*|\bretention d eau\b/.test(q)],
  ['sore', (q, p) => /\bcourbatur\w*/.test(p)],
  ['tired', (q) => /\bmal dormi\b|\bdors mal\b|\bpas (bien |assez |beaucoup )?dormi\b/.test(q)],
  ['pain', (q, p) => HURTS.test(p) || (zoneIn(p) && /\b(fragiles?|sensibles?|abime\w*|soulager|mal)\b/.test(p))],
  ['noPain', (q, p) => p !== q],
  ['video', (q) => /\bvideos?\b|\byoutube\b|\bizzy\b|\banouk hamel\b|\bmove with nicole\b|\blidia mera\b/.test(q) && !/\b(recettes?|cuisin\w+|repas|plat)\b/.test(q)],
  ['calis', (q) => CALIS.test(q) || (!!figureIn(q) && !/\bcombien\b|\brecords?\b|\bremplac\w+|\baime pas\b/.test(q))],
  ['alternative', (q, p, x) => /\bremplac\w+|\balternatives?\b|\ba la place\b|\bautre (exercice|exo|mouvement)\b|\bvariante\b/.test(q) || (x.ex.length && /\baime pas\b|\bdeteste\b|\barrive pas\b|\bpas a faire\b|\btrop dur/.test(q))],
  ['dislike', (q) => /\b(aime|aimes) pas\b|\bdeteste\b/.test(q) && ingredientsIn(q).length > 0],
  ['record', (q, p, x) => /\brecords?\b|\bmeilleure? (perf\w*|serie|charge|score|temps)\b|\bperf(ormances?|s)?\b|\bcombien (je|j ai|est ce que je) (soul\w+|porte\w*|pousse\w*|tir\w+|tien\w*)|\b(quelle|quel|combien) (charge|poids|kg|kilos?)\b.*\b(pour|au|aux|a la|en|sur|dernier|derniere)\b/.test(q) || (x.ex.length > 0 && /\bcombien\b|\bderniere? fois\b/.test(q))],
  ['learn', (q) => !/\bequilibre\w*\b.*\b(repas|menu|aliment\w*)|\b(repas|menu|manger|alimentation)\b/.test(q) && (/\bgrand ecart\b/.test(q) || (LEARN.test(q) && !!pathIn(q)) || /\bparcours\b.*\b(sport|apprentissage)\b/.test(q))],
  ['howto', (q, p, x) => x.ex.length > 0 && /\bcomment\b|\bbien faire\b|\btechnique\b|\bc est quoi\b|\bexplique\w*|\bmontre\w*|\bbonne position\b|\bexecut\w+/.test(q)],
  ['pause', (q) => /\b(mode|mettre|met|mets|mettez|faire|fais|prendre|prends|besoin d une|en|une) (tout |tatakae |l app(li)? |le sport |mes seances |mes menus )?(en |une )?(petite )?pause\b|\bvacances\b|\bdeplacement\b|\ben voyage\b|\b(pars|partir|part|parti|partie|m absente|absente?)\b.*\b(jours?|semaines?|famille|parents|voyage|week end|chez)\b/.test(q) && !/\brepren\w+|\breprise\b|\b(apres|depuis|series?|exercices?|repos|repas|recettes?|mang\w+|menus? de|par semaine)\b/.test(q)],
  ['budget', (q) => /\d euros?\b|\bbudget\b|\b(pas|moins) chers?\b|\beconomi\w+|\bballes\b/.test(q)],
  ['shopping', (q) => /\b(faire|liste|mes|les) (de |des |mes |les )?courses\b|\bquoi acheter\b|\bqu? ?(est ce que je |je )?dois (je )?acheter\b|\bsupermarche\b/.test(q)],
  ['outside', (q) => /\bcrous\b|\brestau\w*|\bresto\b|\bfast ?food\b|\blivraison\b|\bje commande\b|\bcommander\b|\bcantine\b|\b(mange|manger|dejeune|dine|diner|repas)\w* (dehors|a l exterieur|chez)\b/.test(q)],
  ['worked', (q) => /\bmuscles?\b.*\b(travaill\w+|semaine|sollicite\w*|fait)\b|\b(ai|j ai) travaille (quoi|quels?)\b/.test(q) && !/\b(exercices?|exos?|veux|comment)\b/.test(q)],
  ['run', (q) => /\bcourir\b|\bje cours\b|\bcours[ea]? a pied\b|\bfootings?\b|\bjoggings?\b|\brunning\b|\bvma\b|\bfractionnes?\b|\bendurance fondamentale\b|\b(prochaine|derniere|ma|une) course\b|\bcourses? a pied\b|\b(5|10|cinq|dix) ?km\b/.test(q)],
  ['monthly', (q) => /\bmois\b/.test(q) && /\b(bilan|resume|seance|combien|mon|ce|dernier|stats?|statistiques?)\b/.test(q) && !/\b(depuis|perdre|perdu|poids|balance|pese\w*|kg|kilos?|courses?|budget|repas|diners?|dejeuners?|recettes?|mang\w+|calories?|euros?|arrete\w*|reprendre)\b/.test(q)],
  ['lastSession', (q) => /\bderniere? (seance|entrainement|activite)\b|\bseance d hier\b|\bj ai fait (quoi|hier)\b|\bqu ai je fait\b|\bqu est ce que j ai fait\b/.test(q)],
  ['create', (q) => /\b(creer|ajouter|composer|construire|modifier|inventer)\b.*\b(seance|programme|entrainement)\b/.test(q)],
  ['frequency', (q) => /\bcombien de (fois|jours)\b|\btous les jours\b|\bcombien de temps\b.*\b(seance|sport|entraine\w*|repos)\b/.test(q) && /\b(sport|seance|entraine\w*|repos|semaine|bouger|muscu\w*)\b/.test(q)],
  ['warmup', (q) => /\bechauff\w+/.test(q)],
  ['nextSession', (q) => /\bprochaine? (seance|entrainement|sport)\b|\b(seance|entrainement|sport|programme|planning)\b.*\b(aujourd hui|demain|ce soir|ce matin|jour|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|prevue?|semaine prochaine)\b|\b(quelle|quoi comme|c est quoi (ma|la)) (est ma |est la )?(seance|sport|entrainement)\b|\bquand (est ce que |est )?(je|ma|mon|dois je)\b.*\b(seance|entraine\w*|sport)\b|\b(que|quoi) faire (comme|en|au) (sport|seance|entrainement|salle)\b|\bje fais quoi (aujourd hui|demain|comme sport)\b|\bjour de repos\b/.test(q) && !/\bcombien\b|\bbilan\b|\bmotiv|\bflemme\b|\benvie\b|\bfatigue|\bpas le temps\b/.test(q)],
  ['progress', (q) => /\bprogress\w*|\bprogres\b|\bevolu\w+|\bvictoires?\b|\bca (sert|paie|marche) (a )?(rien|vraiment|pas)\b|\bpas de resultats?\b|\bresultats?\b|\b(mon|mes|quel|combien de) (niveau|etape|points?)\b/.test(q)],
  ['weekly', (q) => /\bbilan\b|\bresume\b|\bou j en suis\b|\bou en suis je\b|\bstats?\b|\bstatistiques?\b|\bma semaine\b|\bcombien de seance\b|\b(mes|mon) objectifs?\b|\bobjectifs? de la semaine\b/.test(q)],
  ['walk', (q) => /\bmarcher\b|\bmarches?\b(?! pas| pour| bien| mal| plus)|\bnombre de pas\b|\bpromenade\b|\bbalade\b/.test(q) && !/\bca marche\b/.test(q)],
  ['muscle', (q, p, x) => x.muscles && WANT.test(q) && !/\bventre (plat|tonique|plus)\b|\bperdre\b|\baffin\w+/.test(q)],
  ['belly', (q) => /\b(ventre|abdos?|silhouette|taille|poignees d amour|cuisses|bras|hanches|fesses)\b/.test(q) && /\b(plat|tonique|plus|perdre|affin\w+|maigrir|gras|graisse|avoir|mince\w*|secher|bruler)\b/.test(q)],
  ['weight', (q) => /\b(mon|de) poids\b(?! du corps)|\bbalance\b|\bpese\w*|\bpesees?\b|\bperdu\b.*\b(kg|kilos?)\b|\bpris\b.*\b(kg|kilos?|poids)\b|\bstagn\w+/.test(q) && !/\bperdre\b/.test(q)],
  ['energy', (q) => /\bcalories?\b|\bkcal\b|\bdeficit\b|\bregime\b|\bgrossir\b|\bmange (assez|trop peu)\b|\bportions?\b|\bmetabolisme\b|\b(assez|combien|trop|besoin) de (proteines?|glucides?|lipides?)\b|\bmaigrir\b|\bmincir\b|\bperdre (du|le|de la|des|\d+)|\bbesoins?\b(?! d(e|un|une|aide))/.test(q)],
  ['craving', (q) => craves(q)],
  ['cook', (q, p, x) => /\bcuisin\w+|\brecettes?\b|\bmenus?\b|\bquoi (manger|bouffer|grignoter)\b|\b(que|on|je) mange\w*\b|\bmanger\b|\brepas\b|\b(petit )?dej(euner)?\b|\bdiner\b|\bgouter\b|\bcollation\b|\bdessert\b|\bencas\b|\bj ai (tres |trop |super )?faim\b|\bfringale\b|\bgrignoter\b|\bfrigo\b|\bplacards?\b/.test(q) || (/\b(avec|reste|restes|j ai|faire|sans)\b/.test(q) && ingredientsIn(q).length > 0 && !x.ex.length && !/\bverres?\b/.test(q))],
  ['water', (q) => /\b(eau|boire|bois|bu|hydrat\w+|verres?|soif)\b/.test(q)],
  ['comeback', (q) => /\brepren\w+|\breprise\b|\bpause\b|\babandonn\w*|\blongtemps\b|\barrete (le sport|depuis|tout)\b|\bm y remettre\b|\bremettre au sport\b|\brecommenc\w+|\bpas fait (ma|mes|la|de) (seance|sport)|\b(rate|loupe|manque|saute) (une|ma|mes|des|la|plusieurs) seance/.test(q)],
  ['motivation', (q) => /\bmotiv\w*|\bflemme\b|\bpas envie\b|\baucune envie\b|\bplus envie\b|\bprocrastin\w*|\bpas le courage\b|\bdecourag\w+|\bdemotiv\w*|\benvie de rien\b|\bmal a m y mettre\b|\bnul\w*\b/.test(q)],
  ['stress', (q) => /\bstress\w*|\banxi\w+|\bangoiss\w*|\btendue?\b|\btriste\b|\bdeprim\w*|\bpas bien\b|\bca va pas\b|\bmoral\b|\bpleur\w*|\bnerveu\w+|\bme detendre\b|\brelax\w*/.test(q)],
  ['fine', (q) => /\bpas (trop |du tout |tres |vraiment )?(fatigue\w*|creve\w*|epuise\w*)\b|\b(plein|pleine) (d energie|de motivation|forme)\b|\ben (pleine )?forme\b|\bpas mal\b|\b(super|top|genial\w*|excellente?|cool|contente?|fiere?) ?(seance|journee|de moi)?\b/.test(q) && !/\b(pas|plus) (en (pleine )?forme|contente?|fiere?|super|top)\b/.test(q)],
  ['tired', (q) => /\bfatigu\w*|\bepuise\w*|\bcreve\w*|\bcrevee?\b|\bko\b|\bsommeil\b|\bdorm\w*|\bdors\b|\bnuits?\b|\binsomni\w*|\benergie\b|\ben forme\b|\bcoucher?\b/.test(q)],
  ['shortTime', (q, p, x) => (x.min && x.min <= 120) || /\b(pas|peu|manque) (beaucoup |trop )?(le |de )?temps\b|\bpresse\w*|\bseance (courte|rapide|express)\b|\brapide\w*\b|\bvite\b/.test(q)],
  ['nextSession', (q) => /^(je fais quoi|que faire|quoi faire|qu est ce que je (fais|dois faire)|que me conseilles? tu|(tes|mes|ton|un) conseils?)( pour moi)?( aujourd hui| ce soir| ce matin| maintenant)?$/.test(q) || /\bseance\b|\bentraine\w*|\bsport\b|\bbouger\b|\bprogramme\b|\bmuscu\w*/.test(q)],
  ['zone', (q, p, x) => !!x.zone && (x.zone !== 'dos' && x.zone !== 'epaule' || /\b(sans|menager|proteger|epargner)\b/.test(q))],
  ['muscle', (q, p, x) => !!x.muscles],
  ['activity', (q) => /\bvelo\b|\bdans(e|er)\b|\bnat(ation|er)\b|\bpiscine\b|\byoga\b|\bpilates\b|\bfoot(ball)?\b|\brugby\b|\btennis\b|\brando\w*|\bescalade\b/.test(q)],
  ['avatar', (q) => /\bavatar\b|\bpersonnage\b/.test(q)],
  ['howto', (q, p, x) => x.ex.length > 0],
  ['backup', (q) => /\bsauvegard\w*|\bexport\w*|\bperdre mes donnees\b|\bchanger de telephone\b|\bdonnees\b/.test(q)],
  ['thanks', (q) => /\bmerci\b|\bparfait\b|\btop\b|\bd accord\b|\bok\b|^ca marche\b/.test(q)],
  ['hello', (q) => /^(bonjour|salut|coucou|hello|bonsoir|hey|yo)\b/.test(q)],
  ['help', (q) => /\baide\w*\b|\btu (peux|sais) faire\b|\bqui es tu\b|\btu es qui\b|\bcomment ca marche\b|\b(une|l) ia\b|\brobot\b/.test(q)],
  ['cook', (q) => q.split(' ').length <= 6 && (ingredientsIn(q).length > 0 || /\bavec (du|de la|de l|des)\b/.test(q))],
];
const FOLLOW = new Set(['cook', 'nextSession', 'record', 'muscle', 'alternative', 'howto', 'lastSession']);

// `last` : intention précédente, pour comprendre « et demain ? » ou « et les squats ? »
export function understand(question, last = null) {
  const q = clean(question); const p = q.replace(NOPAIN, ' ').replace(/\bpas mal\b/g, ' ').replace(/ +/g, ' ').trim();
  const about = q.replace(/\bsans [a-z ]*/, ''); // « sans fromage » n'est pas une envie de fromage
  const x = { ex: exercisesIn(q), muscles: musclesIn(q), zone: zoneIn(p), min: minutesIn(q), day: dayIn(q), slot: slotIn(q), place: placeIn(q), slim: /\bperdre\b|\bplat\b|\bgras\b/.test(q) };
  const noPain = p !== q && NOPAIN.test(q); NOPAIN.lastIndex = 0;
  let intent = null; if (last?.muscles && last.intent === 'muscle' && !x.muscles && x.place && /^(et|ou)\b/.test(q)) x.muscles = last.muscles;
  if (last && FOLLOW.has(last.intent) && /^(et|ou|pour|avec|sans)\b/.test(q) && q.split(' ').length <= 6 && !HURTS.test(p)) {
    if (last.intent === 'cook' ? x.day || x.slot || x.min || ingredientsIn(q).length : ['nextSession', 'lastSession'].includes(last.intent) ? x.day : last.intent === 'muscle' ? x.muscles || x.place : x.ex.length) intent = last.intent;
  }
  if (!intent) for (const [name, test] of RULES) { if (name === 'noPain' ? noPain && q.split(' ').length <= 9 && !WANT.test(q) : test(q, p, x)) { intent = name; break; } }
  if (intent === 'cook' || intent === 'dislike') {
    const no = q.match(/\bsans ([a-z ]*?)(?= avec | pour | en moins | ce | demain|$)/); const strip = (t) => t.replace(/\bpetits? dej\w*|\bpetit plat\b/g, ' ');
    x.without = no ? ingredientsIn(no[1], true) : []; x.with = ingredientsIn(strip(no ? q.replace(no[0], ' ') : about));
    // ce qui suit « sans » ou « avec » et que je ne reconnais pas : à dire, jamais à ignorer
    const after = q.match(/\bavec (?:du |de la |de l |des |d |un |une |le |la |les )?([a-z]+)/);
    x.missed = no && !x.without.length ? { no: true, said: no[1].trim() } : after && !x.with.length ? { said: after[1] } : null;
    x.protein = /\bproteine\w*/.test(q); x.quick = /\brapide\w*|\bvite\b|\bpresse\w*|\bflemme\b|\bpas le courage\b|\bfacile\b|\bsimple\b/.test(q);
  }
  const euro = q.match(/\b(\d+(?:_\d+)?) (?:euros?|balles)\b/) || (intent === 'budget' && q.match(/\b(\d+(?:_\d+)?)\b/));
  return { q, intent: intent || 'unknown', ...x, euros: euro ? euro[1].replace('_', '.') : null };
}
