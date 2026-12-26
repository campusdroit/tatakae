// Moteur de la course à pied : VMA, allures, programme, adaptation, déroulé. Fonctions pures, aucune interface.
//
// Repères : test de 6 min (demi-Cooper), VMA = mètres / 100 ; pourcentages de VMA croisés entre plusieurs
// sources (voir README « Course à pied ») ; marche et course alternées, sur le principe de Couch to 5K (NHS).
// Ce sont des repères généraux de terrain, non validés pour cette app par un professionnel.
//
// RÈGLES DE PRUDENCE, À NE PAS ASSOUPLIR :
//  · genou, hanche, cheville ou dos noté dans Blessures, grossesse ou maladie suivie : pas de programme sans
//    l'accord déclaré d'un professionnel ; effort soutenu déconseillé : ni programme, ni test ;
//  · douleur à la dernière course : la suivante est une marche (douleur forte : rien, jusqu'à ce qu'elle ait
//    disparu), puis aucune séance intense pendant dix jours ;
//  · une semaine manquée ne se rattrape jamais, le programme n'avance pas tout seul après une semaine difficile ;
//  · débutant : ni fractionné, ni seuil, et toujours un jour de repos entre deux courses.
import { addDays, diffDays, jsDay, weekDays, weekStart } from './dates.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import { clock, kmh, secOf, withMill } from './distance.js';

// ---------- VMA ----------
export const TEST_SEC = 360;
export const vmaFrom = (meters) => Math.round(meters / 10) / 10; // 1 000 m → 10 km/h
export const testError = (m) => (!(m > 0) ? 'Indique la distance en mètres, par exemple 1000.' : m < 300 ? 'C’est très peu pour six minutes. La distance se note en mètres : 1 km = 1000.' : m > 2500 ? 'C’est plus que le record du monde. Vérifie la distance, en mètres.' : null);
export const vmaError = (v) => (!(v >= 5 && v <= 25) ? 'Une VMA se situe entre 5 et 25 km/h.' : null);
export function vmaHistory(run, workouts) { // du plus ancien au plus récent
  const l = workouts.filter((w) => w.run?.test?.vma).map((w) => ({ date: w.date, v: w.run.test.vma, m: w.run.test.m, id: w.id, at: w.createdAt || 0 }));
  for (const x of run.vmas || []) l.push({ date: x.date, v: x.v, known: true, at: x.at || 0 });
  return l.sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at);
}
export const vmaNow = (run, workouts) => vmaHistory(run, workouts).at(-1) || null;
export function vmaLevel(v) {
  if (v < 9) return ['Tu poses les bases', 'Alterner marche et course est exactement ce qu’il te faut. C’est à ce stade que l’on progresse le plus vite.'];
  if (v < 11) return ['Des bases en place', 'Ton endurance se construit surtout en courant lentement, plus souvent que vite.'];
  if (v < 13.5) return ['Un bon niveau de loisir', 'Tu peux profiter de séances variées, en gardant une majorité de course facile.'];
  if (v < 16) return ['Un niveau entraîné', 'Le seuil et le fractionné deviennent des leviers utiles, avec une vraie récupération.'];
  return ['Un très bon niveau', 'Les progrès viennent surtout de la régularité et du dosage de l’intensité.'];
}
// Refaire le test : au moins 6 semaines et 8 courses plus tard, jamais après chaque séance
export function retestDue(run, workouts, today) {
  const last = vmaNow(run, workouts); if (!last) return false;
  return diffDays(last.date, today) >= 42 && workouts.filter((w) => w.activity === 'run' && w.date > last.date).length >= 8;
}

// ---------- Zones ----------
// p : allure de l'étape · lo, hi : % de VMA · feel : la même consigne sans chiffre
export const ZONES = [
  { p: 'jog', name: 'Récupération active', lo: 50, hi: 60, feel: 'Un trot minuscule, ou de la marche', aim: 'Faire redescendre le souffle entre deux efforts, sans s’arrêter net.', use: 'Entre les répétitions, et après une séance dure' },
  { p: 'easy', name: 'Endurance fondamentale', lo: 60, hi: 70, feel: 'Tu peux parler en phrases complètes', aim: 'Habituer le cœur, les muscles et les tendons à durer. C’est la base de tout le reste.', use: 'La majorité des courses, et la sortie longue' },
  { p: 'act', name: 'Endurance active', lo: 70, hi: 80, feel: 'Tu parles encore, par phrases courtes', aim: 'Tenir une allure un peu plus soutenue sans se mettre dans le rouge.', use: 'Blocs de 8 à 20 minutes' },
  { p: 'thr', name: 'Seuil', lo: 80, hi: 88, feel: 'Quelques mots seulement, mais l’effort reste régulier', aim: 'Repousser le moment où l’effort devient difficile à tenir.', use: 'Blocs de 6 à 15 minutes' },
  { p: 'long', name: 'Fractionné long', lo: 88, hi: 95, feel: 'Souffle fort, tu gardes la même allure jusqu’au bout', aim: 'Passer du temps près de ta VMA, pour la faire monter.', use: 'Répétitions de 2 à 4 minutes' },
  { p: 'short', name: 'Fractionné court', lo: 100, hi: 105, feel: 'Vite, mais sans sprinter', aim: 'Solliciter fortement le cœur et les poumons, par petites doses.', use: 'Répétitions de 30 secondes à 1 minute' },
  { p: 'fast', name: 'Vitesse', lo: 110, hi: 120, feel: 'Rapide et relâché, jamais crispé', aim: 'Améliorer la foulée et la coordination à grande allure.', use: 'Répétitions de 15 à 20 secondes, bien récupérées' },
];
export const ZONE = Object.fromEntries(ZONES.map((z) => [z.p, z]));
const TROT = 6; // km/h : en dessous, on marche plus qu'on ne court
export const WALK_KMH = 5.5;
const r5 = (s) => Math.round(s / 5) * 5; const f1 = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
// Vitesse et allure pour une fourchette de VMA. `slow` : la cible tombe sous un trot, on court au plus lent ou on marche.
export function target(lo, hi, vma) {
  if (!vma || !lo) return null;
  const a = (vma * lo) / 100; const b = (vma * hi) / 100;
  if (b <= TROT + 0.3) return { slow: true, lo: a, hi: b, speed: 'environ 6 km/h', pace: 'autour de 10:00 min/km' };
  const l = Math.max(a, TROT); return { lo: l, hi: b, cut: a < TROT, speed: `${f1(l)} à ${f1(b)} km/h`, pace: `${clock(r5(3600 / b))} à ${clock(r5(3600 / l))} min/km` };
}
export const stepSpeed = (s, vma) => (s.p === 'walk' ? WALK_KMH : vma ? Math.max(TROT, (vma * (s.lo + s.hi)) / 200) : null);
export const stepMeters = (s, vma) => { if (s.m) return s.m; const v = stepSpeed(s, vma); return v ? Math.round((v / 3.6) * s.s / 10) * 10 : null; };

// ---------- Kilomètres ----------
// Vitesse de référence pour convertir minutes et kilomètres, exprimée comme une VMA : d'abord l'allure des dernières
// courses faciles, sinon la VMA, sinon un repère par profil. Elle ne sert qu'aux distances, jamais aux allures affichées.
const EQ = [9.5, 9.5, 10.5, 12, 14]; const EASY = 0.65; const FAST = ['act', 'thr', 'long2', 'short', 'fast', 'goal', 'test', 'marche'];
export function easySpeeds(workouts, until = '9999') { // km/h en course, marche déduite, de la plus récente à la plus ancienne
  return withMill(workouts).filter((w) => w.activity === 'run' && w.meters > 0 && !(w.mill?.inc > 2) && w.date <= until && !w.run?.test && !FAST.includes(w.run?.type) && !(w.rpe >= 7)).map((w) => { const r = w.run; return r?.runSec >= 120 ? kmh(w.meters - (r.walkSec || 0) * (WALK_KMH / 3.6), r.runSec) : kmh(w.meters, secOf(w)); }).filter((v) => v >= 5 && v <= 18);
}
export function kmRef(run, workouts, until) {
  const v = vmaNow({ vmas: (run?.vmas || []).filter((x) => !until || x.date <= until) }, until ? workouts.filter((w) => w.date <= until) : workouts)?.v || null;
  const l = easySpeeds(workouts, until).slice(0, 5).sort((a, b) => a - b); if (l.length < 2) return v || EQ[run?.level || 1];
  const e = l[Math.floor(l.length / 2)] / EASY; return v ? Math.max(v * 0.85, Math.min(v * 1.15, e)) : e;
}
export const runMeters = (sessions, eq) => sessions.reduce((t, s) => t + (metersOf(s.blocks, eq) || 0), 0);

// ---------- Séances ----------
const st = (p, s, lo = ZONE[p]?.lo, hi = ZONE[p]?.hi, o = {}) => ({ p, s, ...(p === 'walk' ? {} : { lo, hi }), ...o });
const walk = (s, o) => st('walk', s, 0, 0, o);
const bl = (t, n, steps, o = {}) => ({ t, n, steps, ...o }); // skip : la dernière répétition n'a pas de récupération
const MAIN = 'Corps de séance'; const WARM = 'Échauffement'; const COOL = 'Retour au calme';
const warmWalk = () => bl(WARM, 1, [walk(300, { say: 'Marche active' })]);
const coolWalk = () => bl(COOL, 1, [walk(300, { say: 'Marche tranquille' })]);
const warmRun = (min = 10, lines = true) => [bl(WARM, 1, [st('easy', min * 60, 60, 68)]), ...(lines ? [bl('Accélérations progressives', 3, [st('act', 15, 85, 95, { say: 'Accélère en douceur' }), walk(45)])] : [])];
const coolRun = (min = 6) => bl(COOL, 1, [st('easy', min * 60, 55, 65), walk(120)]);
const LINES = (n) => bl('Lignes droites, relâchées', n, [st('fast', 15, 90, 100, { say: 'Accélère sans forcer' }), walk(60)]);

const TIPS = {
  easy: ['Cours assez lentement pour pouvoir discuter. Trop lent n’existe pas.', 'Petits pas légers, pieds posés sous le corps plutôt que loin devant.', 'Épaules basses, mains relâchées, regard devant toi.'],
  walk: ['Marche franchement : c’est une vraie partie de la séance, pas une pause.', 'Repars avant d’être complètement au repos, doucement.'],
  hard: ['Pars un peu plus lentement que tu ne le voudrais : la dernière répétition doit ressembler à la première.', 'Si l’allure s’effondre ou si ta foulée change, arrête la série. La séance est faite.', 'Pose le pied sous toi, sans allonger la foulée.'],
  fast: ['Rapide veut dire relâché : mâchoire, épaules et mains détendues.', 'Récupère vraiment en marchant. Sans récupération, on ne travaille plus la vitesse.', 'Choisis un sol plat et régulier.'],
};
const ses = (type, name, aim, blocks, tips, o = {}) => ({ type, name, aim, blocks, tips, ...o });
const min = (m) => Math.round(m * 60);

function marcheCourse(runs, rec) { // runs en minutes
  const same = runs.every((r) => r === runs[0]); const eq = (r) => st('easy', min(r));
  if (runs.length === 1) return courseFacile(runs[0], { beginner: true });
  return ses('mc', 'Marche et course', 'Apprendre à courir sans t’essouffler : le cœur et les tendons s’habituent par petites doses.',
    [warmWalk(), ...(same ? [bl(MAIN, runs.length, [eq(runs[0]), walk(rec)], { skip: true })] : [bl(MAIN, 1, runs.flatMap((r, i) => (i ? [walk(rec), eq(r)] : [eq(r)])))]), coolWalk()], [TIPS.easy[0], TIPS.walk[0], TIPS.easy[1]]);
}
function courseFacile(m, { beginner = false, lines = 0, long = false } = {}) { // en minutes
  return ses(long ? 'long' : 'ef', long ? 'Sortie longue' : beginner ? 'Course continue' : 'Endurance fondamentale', long ? 'Tenir plus longtemps, à une allure toujours confortable.' : 'Construire ton endurance : c’est l’allure qui fait le plus progresser à long terme.',
    [beginner || !long ? warmWalk() : bl(WARM, 1, [walk(180, { say: 'Marche active' })]), bl(MAIN, 1, [st('easy', min(m), 60, long ? 68 : 70)]), ...(lines ? [LINES(lines)] : []), coolWalk()], [TIPS.easy[0], beginner ? 'Si tu dois marcher une minute, marche. Tu reprends ensuite, et la séance compte pareil.' : TIPS.easy[1], TIPS.easy[2]], { hard: long });
}
const Q = {
  act: (l, d) => { const [n, m] = (l > 3 ? [[2, 15], [2, 18], [2, 20], [2, 20]] : [[2, 8], [2, 10], [2, 12], [2, 15]])[d]; return ses('act', 'Endurance active', 'Tenir une allure un peu plus soutenue, sans t’essouffler.', [...warmRun(10, false), bl(MAIN, n, [st('act', min(m)), st('jog', 120)], { skip: true }), coolRun()], [TIPS.hard[0], TIPS.easy[2]], { hard: true }); },
  thr: (l, d) => { const [n, m] = (l > 3 ? [[3, 8], [3, 10], [3, 12], [2, 15]] : [[3, 6], [4, 6], [3, 8], [3, 10]])[d]; return ses('thr', 'Travail au seuil', 'Repousser le moment où l’effort devient difficile à tenir.', [...warmRun(), bl(MAIN, n, [st('thr', min(m), l > 3 ? 83 : 80, l > 3 ? 88 : 85), st('jog', 120)], { skip: true }), coolRun()], [TIPS.hard[0], TIPS.hard[1]], { hard: true }); },
  long: (l, d) => { const [n, m, r] = (l > 3 ? [[5, 3, 120], [6, 3, 120], [5, 4, 150], [6, 4, 150]] : [[5, 2, 90], [6, 2, 90], [5, 3, 120], [6, 3, 120]])[d]; return ses('long2', 'Fractionné long', 'Passer du temps près de ta VMA, pour la faire progresser.', [...warmRun(), bl(MAIN, n, [st('long', min(m), l > 3 ? 91 : 88, l > 3 ? 95 : 93), st('jog', r)], { skip: true }), coolRun()], TIPS.hard, { hard: true }); },
  short: (l, d) => { const n = (l > 3 ? [10, 12, 14, 15] : [6, 8, 10, 12])[d]; const set = () => bl(`${MAIN}, série`, n, [st('short', 30, 100, l > 3 ? 105 : 103), st('jog', 30)], { skip: true }); return ses('short', 'Fractionné court, 30/30', 'Solliciter fortement le cœur et les poumons, par petites doses.', [...warmRun(), set(), bl('Récupération', 1, [walk(180)]), set(), coolRun()], TIPS.hard, { hard: true }); },
  fast: (l, d) => { const n = (l > 3 ? [8, 10, 12, 12] : [6, 8, 9, 10])[d]; return ses('fast', 'Vitesse relâchée', 'Améliorer ta foulée et ta coordination quand tu cours vite.', [...warmRun(12), bl(MAIN, n, [st('fast', l > 3 ? 20 : 15, l > 3 ? 112 : 108, l > 3 ? 120 : 115), walk(105)], { skip: true }), coolRun()], TIPS.fast, { hard: true }); },
};
// Sortie longue en kilomètres : c'est la distance qui compte, la durée n'est qu'une estimation
function sortieLongue(km, eq) {
  const v = Math.max(TROT, (eq || EQ[3]) * 0.64); return ses('long', `Sortie longue, ${f1(km)} km`, 'Allonger la distance, à une allure toujours confortable.', [bl(WARM, 1, [walk(180, { say: 'Marche active' })]), bl(MAIN, 1, [st('easy', r5((km / v) * 3600), 60, 68, { open: true, m: km * 1000 })]), coolWalk()], [TIPS.easy[0], 'La distance compte, pas le chrono. Marche une minute si tu en as besoin, puis repars.', ...(km >= 12 ? ['Prends de l’eau et de quoi manger un peu au-delà d’une heure et quart.'] : [TIPS.easy[2]])], { hard: true });
}
const PACE = { easy: [60, 72], race5: [88, 93], race10: [83, 88] };
function goalRun(meters, level, vma, p = 'act') {
  if (PACE[p] && p !== 'easy') { // la distance courue à son meilleur rythme régulier
    const z = PACE[p]; const v = ((vma || EQ[level]) * (z[0] + z[1])) / 200; return ses('goal', `${meters / 1000} km, à ton meilleur rythme`, 'Mesurer tes progrès sur la distance. Un seul repère : une allure régulière.', [...warmRun(), bl(MAIN, 1, [st(p === 'race5' ? 'long' : 'thr', r5((meters / v) * 3.6), ...z, { open: true, m: meters })]), coolWalk()], ['Pars un peu plus lentement que l’allure visée, et accélère dans le dernier quart seulement.', TIPS.hard[1], 'Choisis un parcours plat et mesuré.'], { hard: true });
  }
  const long = meters > 12000; const v = vma ? (vma * (p === 'easy' ? 67 : long ? 72 : level > 3 ? 85 : 78)) / 100 : p === 'easy' ? 7.5 : 9; const s = r5((meters / Math.max(TROT, v)) * 3.6);
  const z = p === 'easy' ? PACE.easy : long ? [67, 77] : level > 3 ? [82, 88] : [74, 82];
  return ses('goal', `${f1(meters / 1000)} km à ton rythme`, 'Aller au bout de la distance. Le temps n’a aucune importance.', [...(p === 'easy' ? [warmWalk()] : warmRun(8, false)), bl(MAIN, 1, [st(p, s, ...z, { open: true, m: meters })]), coolWalk()],
    ['Pars lentement : le premier kilomètre doit te sembler trop facile.', 'Marche quand tu en as besoin, la distance compte quand même.', 'Repère la distance à l’avance, sur une piste ou un parcours mesuré.'], { hard: true });
}
export const walkSession = (m = 25) => ses('marche', 'Marche de contrôle', 'Bouger sans impact et vérifier que la douleur a disparu.', [bl(MAIN, 1, [walk(min(m), { say: 'Marche tranquille' })])], ['Arrête-toi si la douleur revient.', 'Si elle dure plus de quelques jours, ou si elle gêne la marche, vois un médecin ou un kiné.']);
export const freeSession = () => ses('libre', 'Course libre', 'Courir comme tu en as envie.', [bl(MAIN, 1, [st('easy', 1800, 60, 80, { open: true, say: 'Course libre' })])], [TIPS.easy[0]]);
export const evalSession = () => ses('eval', 'Évaluation en douceur', 'Trouver ton point de départ sans te mettre dans le rouge.', [warmWalk(), bl('Course très facile', 1, [st('easy', 1200, 60, 70, { open: true, say: 'Cours tout doucement' })]), coolWalk()], ['Cours le plus lentement possible.', 'Dès que tu ne peux plus parler en phrases complètes, touche « Étape suivante » et marche. Ce n’est pas un échec : c’est le résultat.']);
export const testSession = () => ses('test', 'Test de 6 minutes', 'Estimer ta VMA.', [bl(WARM, 1, [walk(180, { say: 'Marche active' }), st('easy', 420, 60, 65)]), bl('Accélérations progressives', 3, [st('act', 15, 85, 95, { say: 'Accélère en douceur' }), walk(45)]), bl('Avant le test', 1, [walk(120, { say: 'Marche et prépare-toi' })]),
  bl('Test', 1, [{ p: 'short', s: TEST_SEC, test: true, say: 'Le test' }]), bl(COOL, 1, [walk(300, { say: 'Marche tranquille' })])], ['Vise une allure régulière, que tu penses pouvoir tenir six minutes.', 'À la fin des six minutes, repère l’endroit exact où tu es, puis continue à marcher.']);

// Étapes à la suite : chaque répétition devient une étape de l'entraînement guidé
export function flatten(blocks) {
  return blocks.flatMap((b, bi) => Array.from({ length: b.n }, (_, r) => b.steps.filter((_x, i) => !(b.skip && r === b.n - 1 && i === b.steps.length - 1 && i)).map((x) => ({ ...x, b: bi, t: b.t, r: r + 1, n: b.n }))).flat());
}
export const totalSec = (blocks) => flatten(blocks).reduce((s, x) => s + x.s, 0);
export const runSecOf = (blocks) => flatten(blocks).reduce((s, x) => s + (x.p === 'walk' ? 0 : x.s), 0);
export function metersOf(blocks, vma) { if (!vma) return null; return flatten(blocks).reduce((s, x) => s + (stepMeters(x, vma) || 0), 0); }
// Version allégée : moins de répétitions, ou une course plus courte. L'allure et les récupérations ne changent pas.
export function lighten(s, k = 0.75) {
  const main = (b) => b.t.startsWith(MAIN) || b.t.startsWith('Lignes');
  const blocks = s.blocks.map((b) => (!main(b) ? b : b.n > 1 ? { ...b, n: Math.max(1, Math.round(b.n * k)) } : { ...b, steps: b.steps.map((x) => (x.open && x.m ? { ...x, m: Math.max(2000, Math.round((x.m * k) / 500) * 500), s: Math.round(x.s * k) } : x.p === 'walk' || x.open || x.s < 240 ? x : { ...x, s: Math.max(180, Math.round((x.s * k) / 60) * 60) })) }));
  const km = blocks.flatMap((b) => b.steps).find((x) => x.m)?.m; return { ...s, blocks, light: true, ...(s.type === 'long' && km ? { name: `Sortie longue, ${f1(km / 1000)} km` } : {}) };
}

// ---------- Profils et objectifs ----------
export const LEVELS = [null, ['Débutant complet', 'Alterner marche et course, tout en douceur'], ['Débutant intermédiaire', 'Allonger le temps de course continue'], ['Intermédiaire', 'Varier les allures, développer l’endurance et la VMA'], ['Avancé', 'Doser seuil, fractionné et vitesse']];
export const GOALS = { learn: 'Apprendre à courir', c20: 'Courir 20 min sans m’arrêter', c30: 'Courir 30 min sans m’arrêter', k5: 'Courir 5 km', k10: 'Courir 10 km', k15: 'Courir 15 km', half: 'Courir un semi-marathon', k5t: 'Aller plus vite sur 5 km', k10t: 'Aller plus vite sur 10 km', endu: 'Améliorer mon endurance', vma: 'Améliorer ma VMA', speed: 'Améliorer ma vitesse' };
export const GROUPS = [['Commencer', ['learn', 'c20', 'c30']], ['Tenir une distance', ['k5', 'k10', 'k15', 'half']], ['Progresser', ['k5t', 'k10t', 'endu', 'vma', 'speed']]];
export const GOAL_TXT = { learn: 'Marche et course alternées, à partir de zéro.', c20: 'Allonger la course jusqu’à 20 minutes d’affilée.', c30: 'La base de tous les autres programmes.', k5: 'Aller au bout de 5 km, sans se soucier du temps.', k10: 'Des sorties longues qui montent, puis les 10 km.', k15: 'L’étape entre 10 km et semi-marathon.', half: '21,1 km, avec 16 semaines de sorties longues. Trois jours au moins.', k5t: 'Fractionné et seuil, puis un 5 km à ton meilleur rythme.', k10t: 'Seuil et fractionné long, puis un 10 km à ton meilleur rythme.', endu: 'Plus de kilomètres faciles, semaine après semaine.', vma: 'Fractionné court et long, bien dosé.', speed: 'Foulée, vitesse et relâchement.' };
// Semi à petite allure et sans base assez longue : la plus longue sortie resterait trop loin des 21 km
export const tooSoon = (goal, level, cont, eq) => goal === 'half' && level > 2 && cont < 45 && (eq || EQ[level]) < 10;
export const minDays = (goal) => (goal === 'half' ? 3 : 2);
export const CONT = [[0, 'Pas encore'], [2, '1 à 4 min'], [5, '5 à 9 min'], [10, '10 à 19 min'], [20, '20 à 29 min'], [30, '30 à 44 min'], [45, '45 min ou plus']];
export const contOf = (min) => CONT.map((x) => x[0]).filter((v) => v <= Math.max(0, min) && !(v === 2 && min < 1)).at(-1) || 0;

// Montée progressive : minutes de course de la séance la plus longue, récupération marchée (s), semaine légère
const L = 1;
export const LADDER = [
  [[1, 1, 1, 1, 1, 1, 1, 1], 90], [[1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5], 90], [[2, 2, 2, 2, 2, 2], 90], [[2, 2, 2, 2, 2], 90, L], [[3, 3, 3, 3, 3], 90], [[5, 5, 5], 120], [[6, 6, 6], 120], [[4, 4, 4], 120, L],
  [[8, 8, 4], 120], [[10, 10], 120], [[15, 5], 120], [[10, 5], 120, L], [[20], 0], [[23], 0], [[26], 0], [[20], 0, L], [[28], 0], [[30], 0], [[33], 0], [[25], 0, L], [[36], 0], [[40], 0], ['k5', 0],
];
const START = { 0: 0, 2: 2, 5: 5, 10: 9, 20: 13, 30: 18, 45: 18 };
const END = { learn: 14, c20: 12, c30: 17, k5: 22, k10: 22, k15: 22, half: 22, k5t: 22, k10t: 22, endu: 21, vma: 17, speed: 17 };
const AFTER = { k10: 'k10', k15: 'k15', half: 'half', k5t: 'k5t', k10t: 'k10t', vma: 'vma', speed: 'speed' }; // objectifs qui demandent d'abord une base
const LONGEST = { 30: 35, 45: 50 };
const CAP = { endu: [70, 90], vma: [60, 70], speed: [50, 60], k5: [60, 70], k10: [75, 90], k15: [105, 110], half: [140, 150], k5t: [60, 70], k10t: [75, 90] }; // minutes
const GROW = { k15: 8, half: 8 }; const LAST = { k10: 11, k10t: 11, k15: 11, half: 15 }; const FINAL = { k5: [5000], k10: [10000], k15: [15000], half: [21100], k5t: [5000, 'race5'], k10t: [10000, 'race10'] };

export function levelFrom({ cont, freq, vma }) {
  if (cont < 10) return 1; if (cont < 30 || freq < 2) return 2;
  return cont >= 45 && freq >= 3 && vma ? 4 : 3;
}
export const maxDays = (level, freq = 3) => (level < 3 ? 3 : level === 3 ? (freq >= 3 ? 4 : 3) : 5);
export const already = (goal, cont, level) => (level > 2 ? ['learn', 'c20', 'c30'].includes(goal) : START[cont] > END[goal]);
export const adjacent = (days) => days.some((d) => days.includes((d + 1) % 7));
// Programme : seulement ses réglages. Les séances se recalculent, elles ne sont pas enregistrées.
// `base` : vitesse facile du départ (km/h), pour que les kilomètres prévus ne changent pas en cours de route
export function makePlan({ id, goal, level, cont, days, from, eq = null, solo = false }) {
  const base = { id, goal, level, days, from, solo, base: Math.max(TROT, Math.round((eq || EQ[level]) * 6.4) / 10), finished: null, stopped: false };
  if (level > 2) return { ...base, kind: 'cycle', long: LONGEST[cont] || 35, start: 0, end: LAST[goal] || 7, then: null, weeks: [{ w: weekStart(from), i: 0, why: 'start' }] };
  const start = level === 1 ? Math.min(START[cont], 5) : START[cont]; let end = END[goal]; let then = AFTER[goal] || null;
  if (end - start + 1 > 18) { end = END.c30; then = goal; } // trop long pour un seul programme : une première étape d'abord
  return { ...base, kind: 'ladder', start, end, then, weeks: [{ w: weekStart(from), i: start, why: 'start' }] };
}
export const weekCount = (run) => run.end - run.start + 1;
export const phaseName = (run) => (run.kind === 'ladder' && run.then && run.end === END.c30 ? '30 minutes de course continue' : run.kind === 'ladder' && run.then && run.end === END.k5 ? '5 km' : null);

const QUALITY = { endu: [['act', 'thr'], ['act']], vma: [['short', 'long'], ['thr']], speed: [['fast', 'short'], ['act']], k5: [['long', 'short'], ['thr']], k10: [['thr', 'long'], ['act', 'short']], k15: [['thr', 'act'], ['act', 'thr']], half: [['thr', 'long'], ['act', 'thr']], k5t: [['long', 'short'], ['thr']], k10t: [['thr', 'long'], ['act', 'short']] };
export const isLight = (run, i) => (run.kind === 'ladder' ? !!LADDER[i]?.[2] : i % 4 === 3 && !(i === run.end && FINAL[run.goal])); // la semaine de l'objectif n'est pas annoncée légère
// Séances d'une semaine du programme, dans l'ordre idéal
export function weekSessions(run, i, vma = null) { // vma : vitesse de référence (kmRef), pour les distances
  const n = run.days.length;
  if (run.kind === 'ladder') {
    const [runs, rec] = LADDER[i];
    if (runs === 'k5') return [courseFacile(30), ...(n > 2 ? [courseFacile(22)] : []), goalRun(5000, run.level, vma, 'easy')];
    const cut = (k) => (runs.length > 2 ? runs.slice(0, Math.max(2, Math.round(runs.length * k))) : runs.length === 2 ? [runs[0], ...(k > 0.8 ? [runs[1]] : [Math.max(3, Math.round(runs[1] / 2))])] : [Math.round(runs[0] * k)]);
    const make = (k, lines) => { const r = k === 1 ? runs : cut(k); return r.length === 1 && lines ? courseFacile(r[0], { lines }) : marcheCourse(r, rec); };
    return n > 2 ? [make(0.85), make(0.75, i >= 14 && !isLight(run, i) ? 4 : 0), make(1)] : [make(0.85), make(1)];
  }
  const lv = run.level; const light = i % 4 === 3; const load = i - Math.floor(i / 4); const [cap3, cap4] = CAP[run.goal] || CAP.endu;
  const full = (k) => Math.min(lv > 3 ? cap4 : cap3, run.long + (GROW[run.goal] || 5) * k); const speed = run.base || EQ[lv] * 0.64;
  const km = (m) => Math.max(3, Math.round((m * speed) / 30) / 2); const long = light ? r5(full(load - 1) * 0.72) : full(load);
  const ef = Math.max(20, Math.min(lv > 3 ? 50 : 40, r5(long * 0.7)));
  const pick = (list) => { const k = Math.max(0, light ? load - 1 : load); return Q[list[k % list.length]](lv, Math.min(3, Math.floor(k / list.length))); };
  const [q1, q2] = QUALITY[run.goal] || QUALITY.endu; const last = i === run.end;
  const first = last || light ? courseFacile(Math.max(20, ef - 5), { lines: 5 }) : pick(q1);
  const tail = last && FINAL[run.goal] ? goalRun(FINAL[run.goal][0], lv, vma, FINAL[run.goal][1]) : sortieLongue(km(long), vma);
  const second = light || (lv < 4 && load < 3) ? courseFacile(ef, { lines: light ? 0 : 5 }) : pick(q2);
  const mid = n === 2 ? [] : n === 3 ? [courseFacile(ef, { lines: light ? 0 : 5 })] : n === 4 ? [courseFacile(ef), second] : [courseFacile(ef), second, courseFacile(ef)];
  return [first, ...mid, tail];
}
// Jours : deux séances exigeantes ne se suivent pas si on peut l'éviter, la plus longue tombe plutôt le week-end
const monday = (d) => (d + 6) % 7;
export function dayOrder(run, sessions) {
  const days = [...run.days].sort((a, b) => monday(a) - monday(b)); if (run.kind === 'ladder') return days;
  const perms = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));
  const n = days.length; let best = null;
  for (const o of perms(sessions.map((_, i) => i))) { // o[k] : séance du k-ième jour
    let c = 0; for (let k = 0; k < n; k++) { const j = (k + 1) % n; const gap = (monday(days[j]) - monday(days[k]) + 7) % 7 || 7; if (n > 1 && gap === 1 && sessions[o[k]].hard && sessions[o[j]].hard) c += 5; if (o[k] === n - 1 && monday(days[k]) < 5) c += 1; c += Math.abs(o[k] - k) * 0.1; }
    if (!best || c < best.c - 1e-9) best = { c, o };
  }
  const out = []; best.o.forEach((s, k) => { out[s] = days[k]; }); return out;
}

// ---------- La semaine en cours ----------
export const on = (run) => !!run?.goal && !run.stopped;
const RUNS = (workouts) => withMill(workouts).filter((w) => w.run || w.activity === 'run'); // du plus récent au plus ancien
export function weekView(run, entry, workouts, vma = null) {
  const sessions = weekSessions(run, entry.i, vma); const js = dayOrder(run, sessions); const wd = weekDays(entry.w); const date = (d) => wd.find((x) => jsDay(x) === d);
  const inWeek = RUNS(workouts).filter((w) => wd.includes(w.date) && w.date >= run.from).reverse();
  const rows = sessions.map((s, slot) => ({ slot, s, date: date(js[slot]), done: inWeek.find((w) => w.run?.plan === run.id && w.run.slot === slot && ((w.minutes || 0) >= 5 || w.pain?.length)) || null }));
  // Une course notée à la main compte aussi : elle prend la place de la séance du jour, sinon de la première qui reste
  for (const w of inWeek) { if (w.run?.plan === run.id || (w.minutes || 0) < 10) continue; const free = rows.filter((r) => !r.done && r.date >= run.from); const r = free.find((x) => x.date === w.date) || free.sort((a, b) => a.date.localeCompare(b.date))[0]; if (r) r.done = w; }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}
const PAIN = { fort: 3, modéré: 2, léger: 1 }; const worst = (w) => Math.max(0, ...(w?.pain || []).map((p) => PAIN[p.level] || 1)); // 0 : aucune douleur

// Fin de semaine : avancer, répéter ou redescendre. `why` explique la semaine suivante.
export function sync(run, workouts, today, isPaused = () => false) {
  if (!on(run) || run.finished) return null;
  const weeks = [...run.weeks]; const now = weekStart(today); let changed = false; let finished = null;
  // Ces compteurs repartent des semaines déjà jugées : ouvrir l'app chaque semaine ou une fois par mois donne le même résultat
  const tail = (list) => { let n = 0; for (let k = weeks.length - 1; k >= 0 && list.includes(weeks[k].why); k--) n++; return n; }; let miss = tail(['missed', 'back']); let held = tail(['pause']);
  const judge = (e) => {
    const rows = weekView(run, e, workouts, kmRef(run, workouts, addDays(e.w, 6))); const due = rows.filter((r) => r.date >= run.from); const open = due.filter((r) => !isPaused(r.date) || r.done);
    const done = rows.filter((r) => r.done); const l = done.map((r) => r.done);
    if (!open.length) { if (!due.length) return [0, 'start']; held++; return [held % 2 === 0 && held <= 8 ? -1 : 0, 'pause']; }
    held = 0;
    if (!done.length) { miss++; return [miss > 1 && miss < 6 ? -1 : 0, miss > 1 ? 'back' : 'missed']; }
    miss = 0; const last = [...l].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    if (worst(last)) return [-1, 'pain'];
    if (done.length / open.length < 0.6) return [0, 'few'];
    // Bien moins de kilomètres que prévu dans les séances faites : on refait la semaine avant d'en ajouter
    if (l.every((w) => w.meters > 0 && !w.run?.test) && l.reduce((t, w) => t + w.meters, 0) < 0.6 * runMeters(done.map((r) => r.s), kmRef(run, workouts, addDays(e.w, 6)))) return [0, 'km'];
    const hard = l.filter((w) => w.rpe >= 8 || w.feeling === 1 || w.run?.complete === false).length;
    return hard * 2 > l.length ? [0, 'hard'] : [1, 'next'];
  };
  while (weeks.at(-1).w < now) {
    const e = weeks.at(-1); const [d, why] = judge(e); const i = Math.max(0, e.i + d); changed = true;
    if (i > run.end) { finished = addDays(e.w, 6); break; }
    weeks.push({ w: addDays(e.w, 7), i, why });
  }
  return changed ? { ...run, weeks, finished } : null;
}
export const WHY = {
  missed: ['La même semaine t’attend', 'Rien à rattraper : tu reprends là où tu en étais.'],
  back: ['On reprend un peu plus bas', 'Après une coupure, repartir plus doucement protège les tendons. Le reste reviendra vite.'],
  few: ['On refait cette semaine', 'Les courses faites comptent toutes. Refaire la semaine consolide les bases.'],
  km: ['On garde ce kilométrage', 'Tu as couru moins de kilomètres que prévu. On refait la semaine avant d’en ajouter, sans rien rattraper.'],
  hard: ['On consolide', 'La semaine passée était exigeante. La même dose, sans rien ajouter.'],
  pain: ['On redescend d’un cran', 'Tu as signalé une douleur. La semaine est plus légère, sans intensité.'],
  pause: ['Reprise après ta pause', 'Rien n’est perdu. On repart sans rattraper les jours de pause.'],
  ahead: ['Tu as avancé d’une semaine', 'Tes dernières courses étaient faciles. Tu peux revenir en arrière si besoin.'],
};
// La séance réellement conseillée aujourd'hui, selon la dernière course
// `coach` : décision du coach central pour aujourd'hui (js/core/brain.js), ou null. Elle ne peut qu'alléger, jamais annuler
// une règle de prudence : douleur et reprise après douleur passent avant.
export function adapt(s, run, workouts, today, keep = false, coach = null) {
  const r = adaptRun(s, run, workouts, today, keep); if (!coach || !r.s || ['walk', 'soft', 'kept'].includes(r.kind)) return r; if (keep) return { ...r, kind: 'kept' };
  if (['swap', 'rest', 'postpone'].includes(coach.action)) return { s: walkSession(20), kind: 'light', note: coach.action === 'swap' ? 'Vu ce que tu as noté aujourd’hui, une marche tranquille remplace la course. Tu peux aussi courir un autre jour de la semaine.' : 'Repos conseillé aujourd’hui. La course peut attendre un autre jour de la semaine ; si tu veux bouger, marche tranquillement.' };
  if (r.kind === 'light') return r;
  return { s: s.hard || s.type === 'goal' ? courseFacile(Math.round(25 * Math.min(1, coach.k + 0.2))) : lighten(s, coach.k), kind: 'light', note: s.hard ? 'Une course courte et facile remplace la séance intense, selon ce que tu as noté aujourd’hui.' : 'Course raccourcie selon ce que tu as noté aujourd’hui.' };
}
function adaptRun(s, run, workouts, today, keep = false) {
  const l = RUNS(workouts).filter((w) => w.date <= today); const last = l[0]; if (!last) return { s };
  const w = worst(last);
  if (w === 3 && run.painOk !== last.id) return { s: null, kind: 'block' };
  if (w) return { s: walkSession(), kind: 'walk', note: 'Tu as signalé une douleur à ta dernière sortie. Une marche d’abord : si tout va bien, la course revient à la suivante.' };
  if (l.some((x) => worst(x) && diffDays(x.date, today) <= 10)) return { s: s.blocks.some((b) => b.steps.some((x) => ['thr', 'long', 'short', 'fast', 'act'].includes(x.p))) || ['long', 'goal'].includes(s.type) ? courseFacile(20) : lighten(s, 0.7), kind: 'soft', note: 'Reprise en douceur après ta douleur : une course courte et facile, sans intensité.' };
  const gap = diffDays(last.date, today);
  const reason = gap >= 10 ? `Ta dernière course date d’il y a ${gap} jours : on reprend plus court.` : gap <= 7 && (last.rpe >= 8 || last.feeling === 1) ? 'Ta dernière course était difficile : celle-ci est allégée d’environ un quart.' : null;
  if (!reason || (s.type === 'goal' && gap < 10)) return { s };
  return keep ? { s, kind: 'kept' } : { s: s.type === 'goal' || (last.rpe >= 9 && s.hard && gap < 10) ? courseFacile(25) : lighten(s, gap >= 10 ? 0.7 : 0.75), kind: 'light', note: reason };
}
// Avancer d'une semaine : proposé après trois courses faciles, complètes et sans douleur, jamais appliqué seul
export function canAhead(run, workouts) {
  if (!on(run) || run.finished) return false;
  const e = run.weeks.at(-1); if (e.i >= run.end || run.weeks.slice(-2).some((x) => ['ahead', 'pain', 'back'].includes(x.why))) return false;
  const l = RUNS(workouts).slice(0, 3); return l.length === 3 && l.every((w) => w.run?.plan === run.id && w.run.complete && w.rpe && w.rpe <= 3 && !w.pain?.length);
}
// Séance de course prévue un jour donné, pour l'accueil et le calendrier
export function plannedOn(run, date, workouts, today, isPaused = () => false) {
  if (!on(run) || run.finished || date < run.from || isPaused(date)) return null;
  const e = run.weeks.find((x) => x.w === weekStart(date)); if (!e) return null;
  const r = weekView(run, e, workouts, kmRef(run, workouts)).find((x) => x.date === date); return r ? { ...r, entry: e } : null;
}

// ---------- Prudence ----------
const LEGS = ['genou', 'hanche', 'cheville', 'dos'];
export function runLimits({ injuries, flags = [], restricted = false, cleared = null }) {
  const inj = activeInjuries(injuries).filter((i) => LEGS.includes(i.zone)); const med = flags.filter((f) => f === 'pregnant' || f === 'condition');
  const sig = [...inj.map((i) => `${i.zone}${i.side || ''}${i.level}`), ...med].sort().join('|'); const ok = !!sig && cleared === sig;
  return { stop: restricted || (!!sig && !ok), reason: restricted ? 'restricted' : med.length ? 'medical' : inj.length ? 'injury' : null, sig, cleared: ok, names: inj.map(injuryName) };
}

// ---------- Déroulé ----------
const len = (x) => (x.open ? 1e9 : x.s); // une étape ouverte dure jusqu'à ce que la personne passe à la suite
export function at(steps, t) {
  let start = 0; for (let i = 0; i < steps.length; i++) { const l = len(steps[i]); if (t < start + l) return { i, step: steps[i], start, into: t - start, left: steps[i].open ? null : l - (t - start) }; start += l; } return null;
}
export const lengthOf = (steps) => steps.reduce((s, x) => s + len(x), 0);
export const leftAfter = (steps, t) => { const c = at(steps, t); return c ? steps.slice(c.i + 1).reduce((s, x) => s + x.s, 0) + (c.step.open ? Math.max(0, c.step.s - c.into) : c.left) : 0; };
// Étape suivante : l'étape en cours s'arrête à l'instant `t`, le reste ne bouge pas
export function cut(steps, t) {
  const c = at(steps, t); if (!c) return steps; const { open, ...x } = c.step;
  return [...steps.slice(0, c.i), { ...x, s: Math.max(1, Math.round(c.into)), ...(c.into < (open ? 0 : x.s * 0.9) ? { skipped: true } : {}) }, ...steps.slice(c.i + 1)];
}
// Finir en marchant : tout ce qui reste à courir devient de la marche
export function toWalk(steps, t) {
  const c = at(steps, t); if (!c) return steps; const w = (x) => ({ ...walk(x.s), b: x.b, t: x.t, r: x.r, n: x.n, soft: true }); const left = Math.max(60, Math.min(900, Math.round(c.step.open ? 300 : c.left)));
  return [...steps.slice(0, c.i), ...(c.step.p === 'walk' ? [c.step] : [{ ...c.step, open: false, s: Math.max(1, Math.round(c.into)), skipped: true }, { ...w(c.step), s: left }]), ...steps.slice(c.i + 1).map((x) => (x.p === 'walk' ? x : { ...w(x), s: x.open ? 300 : x.s }))];
}
// Ce qui a vraiment été fait jusqu'à `t`
export function doneStats(steps, t) {
  let start = 0; let runSec = 0; let walkSec = 0; let streak = 0; let longest = 0; let full = true; let test = 0;
  for (const x of steps) {
    const d = Math.max(0, Math.min(len(x), t - start)); start += len(x);
    if (x.p === 'walk') { walkSec += d; if (d > 0) streak = 0; } else { runSec += d; streak += d; longest = Math.max(longest, streak); }
    if (x.test) test = d; if (x.t !== COOL && (d < x.s - 2 && !x.open || x.skipped || x.soft)) full = false;
  }
  return { runSec: Math.round(runSec), walkSec: Math.round(walkSec), longest: Math.round(longest), complete: full, testDone: test >= TEST_SEC - 2 };
}
export const RPE = ['', 'Très facile', 'Facile', 'Confortable', 'Un peu soutenu', 'Soutenu', 'Assez dur', 'Dur', 'Très dur', 'Presque maximal', 'Maximal'];
export const intensityOf = (rpe) => (!rpe ? 2 : rpe <= 3 ? 1 : rpe <= 6 ? 2 : 3);

// ---------- Progrès ----------
export function progress(run, workouts, today, weeks = 8) {
  const l = withMill(workouts).filter((w) => w.activity === 'run' && w.date <= today); const asc = [...l].reverse(); const first = addDays(weekStart(today), -7 * (weeks - 1));
  let top = 0; const cont = []; for (const w of asc) { const m = (w.run?.longest || 0) / 60; if (m >= 1) { cont.push({ x: w.date, y: Math.round(m * 10) / 10 }); top = Math.max(top, m); } }
  const pace = asc.filter((w) => w.meters >= 1000 && !(w.mill?.inc > 2) && !w.run?.test && w.minutes).map((w) => ({ x: w.date, y: (w.sec || w.minutes * 60) / (w.meters / 1000) }));
  const byWeek = Array.from({ length: weeks }, (_, i) => { const from = addDays(first, 7 * i); return { w: from, n: l.filter((w) => w.date >= from && w.date <= addDays(from, 6)).length }; });
  return { n: l.length, minutes: l.reduce((s, w) => s + (w.minutes || 0), 0), meters: l.reduce((s, w) => s + (w.meters || 0), 0), longest: top, cont, pace, byWeek, activeWeeks: new Set(l.map((w) => weekStart(w.date))).size, vma: vmaHistory(run, workouts) };
}
