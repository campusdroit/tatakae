// Besoins énergétiques : estimations pédagogiques, jamais des prescriptions. Fonctions pures.
//
// Métabolisme de base : Mifflin-St Jeor (Am J Clin Nutr, 1990), adulte.
//   10 × poids (kg) + 6,25 × taille (cm) − 5 × âge, puis +5 (homme) ou −161 (femme).
// Dépense totale : métabolisme × niveau d'activité hors sport + entraînements (MET − 1).
//
// RÈGLES DE PRUDENCE, À NE PAS ASSOUPLIR (choix de l'app, voir README « Nutrition et énergie ») :
//  · pas de chiffre du tout avant 18 ans, pendant une grossesse ou un allaitement, ou si la
//    relation à l'alimentation est difficile ;
//  · pas de déficit si l'IMC est sous 20, dès 70 ans, ou avec une maladie suivie ;
//  · déficit de 15 % et 500 kcal au plus, jamais sous le métabolisme de base ni sous FLOOR ;
//  · le déficit n'augmente jamais tout seul, surtout pas quand la perte ralentit.
import { legsOf } from './distance.js';
import { addDays, diffDays } from './dates.js';

export const GOALS = {
  loss: { label: 'Perdre du poids', sub: 'En douceur, avec un déficit modéré' },
  keep: { label: 'Maintenir mon poids', sub: 'Manger à hauteur de ce que je dépense' },
  gain: { label: 'Prendre du muscle', sub: 'Un léger surplus, avec de la musculation' },
  recomp: { label: 'Améliorer ma composition', sub: 'Plus de muscle, un peu moins de gras, poids proche' },
};
export const PACES = {
  loss: [[5, 'Très doux'], [10, 'Doux'], [15, 'Modéré']],
  gain: [[5, 'Doux'], [10, 'Modéré']],
};
export const ACTIVITY = [
  { v: 1.4, l: 'Surtout assis', s: 'Bureau, cours, peu de trajets à pied' },
  { v: 1.5, l: 'Assis, avec de la marche', s: 'Trajets à pied, courses, escaliers' },
  { v: 1.65, l: 'Souvent debout', s: 'Service, vente, soins, enfants' },
  { v: 1.8, l: 'Travail physique', s: 'Port de charges, chantier, ménage' },
];
export const FLAGS = [
  ['pregnant', 'Enceinte ou j’allaite'],
  ['condition', 'Maladie ou traitement suivi par un médecin'],
  ['ed', 'Relation difficile avec l’alimentation, aujourd’hui ou par le passé'],
];
const FLOOR = { femme: 1500, homme: 1800, '': 1650 };
export const floorOf = (sex, bmr) => Math.max(bmr, FLOOR[sex] ?? FLOOR['']); // jamais moins, quel que soit le but
const r50 = (n) => Math.round(n / 50) * 50;
const bmiOf = (kg, cm) => kg / (cm / 100) ** 2;
const ok = (v, a, b) => Number.isFinite(Number(v)) && v !== null && v !== '' && Number(v) >= a && Number(v) <= b;

// ---------- Entraînements ----------
// MET moyens, arrondis (Compendium of Physical Activities) : douce, modérée, soutenue
const MET = { run: [6, 8, 10], hike: [4.5, 6, 7.5], walk: [3, 4, 5], bike: [4, 6.5, 8], swim: [4.5, 6, 8], dance: [3.5, 5, 7], team: [4, 7, 8], yoga: [2.5, 3, 4], racket: [4.5, 5.5, 7], pilates: [2.5, 3, 4], other: [3, 4.5, 6], workout: [3.5, 4.5, 6] };
const metOf = (w) => millMet(w) || (w.activity === 'run' ? runMet(w) : (MET[w.kind === 'activity' ? w.activity : 'workout'] || MET.other)[(w.kind === 'activity' ? w.intensity || 2 : 2) - 1]);
// Course : l'équation de l'ACSM (0,2 ml d'oxygène par kg et par mètre couru, 0,1 marché) dès que la distance est
// connue. En dessous de 7 km/h de moyenne, la sortie mêle marche et course : le coût passe de l'un à l'autre.
function runMet(w) {
  const sec = w.sec || w.minutes * 60; const v = w.meters > 0 && sec > 0 ? (w.meters / sec) * 3.6 : 0;
  if (v >= 3 && v <= 24) return 1 + ((0.1 + 0.1 * Math.max(0, Math.min(1, (v - 4) / 3))) * v * (1000 / 60)) / 3.5;
  const r = w.run; if (r?.runSec + r?.walkSec > 0) return (r.runSec * 8 + r.walkSec * 3.5) / (r.runSec + r.walkSec);
  return MET.run[(w.intensity || 2) - 1];
}
// Tapis : mêmes équations de l'ACSM avec la pente (marche 1,8 et course 0,9 ml par kg et par mètre, multipliés par la pente).
// Sans distance, la pente ne se compte pas : on garde l'effort ressenti.
function millMet(w) {
  if (!w.mill || w.run?.test) return 0; const sec = w.sec || w.minutes * 60; const v = w.meters > 0 && sec > 0 ? (w.meters / sec) * 3.6 : 0; if (!(v >= 1 && v <= 24)) return 0;
  const k = Math.max(0, Math.min(1, w.activity === 'run' ? (v - 4) / 3 : v - 7)); return 1 + ((0.1 + 0.1 * k + (1.8 - 0.9 * k) * ((w.mill.inc || 0) / 100)) * v * (1000 / 60)) / 3.5;
}
// Effort au-dessus du repos, en MET × minutes. Séance en salle : le tapis mesuré à part, le reste comme du renforcement.
function net(w, min) {
  const legs = legsOf(w); if (!legs.length) return (metOf(w) - 1) * min; const own = legs.reduce((s, l) => s + l.minutes, 0); const k = Math.min(1, min / own);
  return legs.reduce((s, l) => s + (metOf(l) - 1) * l.minutes, 0) * k + (metOf(w) - 1) * Math.max(0, min - own);
}
// Énergie dépensée en plus du repos pendant une activité : ordre de grandeur, à 20 % près au mieux
export function activityKcal(w, kg) {
  if (!(kg > 0) || !(w.minutes > 0)) return null; const k = (net(w, w.minutes) * kg) / 60; const r = (x) => Math.round(x / 10) * 10; return k < 10 ? null : { mid: k, lo: r(k * 0.8), hi: r(k * 1.2) };
}
export const WINDOW = 28;
// Moyenne par jour sur 4 semaines, à partir des séances réellement notées
// `skip` : jours de pause sportive. La moyenne remonte d'autant dans le passé (8 semaines au plus),
// pour qu'une semaine de vacances ne fasse pas baisser le repère.
export function loggedSport(workouts, kg, today, skip = () => false) {
  let from = today; let seen = 0; for (let i = 0; i < 2 * WINDOW; i++) { const d = addDays(today, -i); if (skip(d)) continue; from = d; if (++seen === WINDOW) break; }
  const all = workouts.filter((w) => w.date <= today && w.minutes > 0 && !skip(w.date)); const list = all.filter((w) => w.date >= from);
  const first = all.reduce((m, w) => (w.date < m ? w.date : m), today); let days = 0; for (let d = first > from ? first : from; d <= today; d = addDays(d, 1)) if (!skip(d)) days++;
  const enough = days >= 14 && list.length >= 3;
  const kcal = list.reduce((s, w) => s + (net(w, Math.min(w.minutes, 240)) * kg) / 60, 0);
  return { enough, perDay: days ? kcal / Math.max(days, 14) : 0, count: list.length, perWeek: (list.length / Math.max(days, 14)) * 7, minutes: list.reduce((s, w) => s + w.minutes, 0) / (Math.max(days, 14) / 7) };
}
export const declaredSport = ({ n = 0, min = 0, intensity = 2 } = {}, kg) => ((MET.workout[intensity - 1] - 1) * kg * ((n * min) / 60)) / 7;

// ---------- Dépense ----------
export function missingInfo(p, kg) {
  const m = [];
  if (!ok(p.age, 10, 110)) m.push('ton âge'); if (!ok(p.heightCm, 120, 230)) m.push('ta taille'); if (!ok(kg, 30, 300)) m.push('ton poids');
  return m;
}
export function expenditure({ sex, age, heightCm, kg, activity, sport }) {
  const base = 10 * kg + 6.25 * heightCm - 5 * age;
  const bmr = base + (sex === 'homme' ? 5 : sex === 'femme' ? -161 : -78); // non précisé : milieu des deux formules
  const err = 0.07 + (sex === 'homme' || sex === 'femme' ? 0 : 83 / bmr);
  const daily = bmr * (activity - 1); const total = bmr + daily + sport;
  return { bmr, daily, sport, total, lo: r50(total * (1 - err)), hi: r50(total * (1 + err)) };
}

// ---------- Objectif ----------
// n : réglages nutrition { goal, pace, activity, sport, flags, paused }. Renvoie toujours pourquoi.
// measured : programme suivi depuis deux semaines. Le sport noté remplace alors celui prévu, même s'il y en a peu.
export function assess({ profile: p, nutri: n, kg, workouts, today, skip, measured = false }) {
  const flags = n.flags || []; const missing = missingInfo(p, kg);
  if (flags.includes('ed')) return { status: 'none', why: 'ed' };
  if (flags.includes('pregnant')) return { status: 'none', why: 'pregnant' };
  if (ok(p.age, 0, 17)) return { status: 'none', why: 'minor' };
  if (missing.length) return { status: 'missing', missing };
  if (!n.goal) return { status: 'todo' };
  const log = loggedSport(workouts, kg, today, skip); const auto = n.sport?.mode !== 'manual' && (log.enough || measured);
  const sport = auto ? log.perDay : declaredSport(n.sport, kg);
  const e = expenditure({ sex: p.sex, age: Number(p.age), heightCm: Number(p.heightCm), kg: Number(kg), activity: n.activity || 1.4, sport });
  const bmi = bmiOf(kg, p.heightCm); const T = e.total; const floor = floorOf(p.sex, e.bmr);
  let goal = n.goal; const notes = [];
  if (n.paused && goal === 'loss') { goal = 'keep'; notes.push('paused'); }
  if (flags.includes('condition') && goal !== 'keep') { goal = 'keep'; notes.push('condition'); }
  if (goal === 'loss' || goal === 'recomp') {
    if (bmi < 20) { goal = 'keep'; notes.push('lowbmi'); } else if (goal === 'loss' && Number(p.age) >= 70) { goal = 'keep'; notes.push('older'); }
  }
  if (bmi < 18.5) notes.push('underweight');
  const pace = Math.min(goal === 'gain' ? 10 : 15, n.pace || (goal === 'gain' ? 5 : 10));
  let lo; let hi;
  if (goal === 'loss') {
    const c = Math.max(T * (1 - pace / 100), T - 500); lo = r50(c * 0.96); hi = Math.min(r50(c * 1.04), Math.floor(T / 50) * 50);
    if (lo < floor) { lo = Math.ceil(floor / 50) * 50; hi = Math.max(hi, lo + 150); notes.push('floor'); }
    if (hi > T) { goal = 'keep'; notes.splice(0, notes.length, ...notes.filter((x) => x !== 'floor'), 'nomargin'); }
  } else if (goal === 'gain') { const c = T * (1 + pace / 100); lo = r50(c * 0.97); hi = r50(c * 1.04); }
  else if (goal === 'recomp') { lo = Math.max(r50(T * 0.93), Math.ceil(floor / 50) * 50); hi = Math.max(r50(T), lo + 150); if (lo > T) { goal = 'keep'; notes.push('nomargin'); } }
  if (goal === 'keep') { lo = r50(T * 0.95); hi = r50(T * 1.05); }
  // Protéines rapportées à un poids de référence au-delà d'un IMC de 27, pour ne pas les surestimer
  const ref = Math.min(kg, 27 * (p.heightCm / 100) ** 2); const f = { loss: [1.2, 1.6], keep: [0.9, 1.3], gain: [1.4, 1.8], recomp: [1.4, 1.8] }[goal];
  const r5 = (x) => Math.round(x / 5) * 5; const mid = (lo + hi) / 2;
  const target = { lo, hi, prot: flags.includes('condition') ? null : f.map((x) => r5(x * ref)), fat: [0.35, 0.4].map((x) => r5((mid * x) / 9)), carb: [0.4, 0.5].map((x) => r5((mid * x) / 4)), fib: [25, 30] };
  return { status: 'ok', goal, wanted: n.goal, pace, e, target, notes, sport: { ...log, auto }, bmi };
}

// ---------- Ressenti et réévaluation ----------
export const FEELS = [
  ['fatigue', 'Fatigue qui dure'], ['hunger', 'Faim excessive'], ['recovery', 'Mal à récupérer du sport'], ['food', 'Rapport tendu à l’alimentation'],
];
// feel : { date, fatigue, hunger, recovery, food } de 0 (non) à 2 (souvent)
export function readFeel(list, goal) {
  const last = list[list.length - 1]; const prev = list[list.length - 2]; if (!last) return { level: 'none' };
  const often = (x) => ['fatigue', 'hunger', 'recovery'].filter((k) => x?.[k] === 2);
  if (last.food === 2) return { level: 'stop', pro: true };
  const pro = last.food === 1 || often(last).some((k) => often(prev).includes(k));
  const some = ['fatigue', 'hunger', 'recovery'].filter((k) => last[k] === 1).length;
  if (often(last).length || some >= 2 || last.food === 1) return { level: goal === 'loss' ? 'soften' : 'care', pro };
  return { level: 'fine', pro: false };
}
// Adoucir : 15 → 10 → 5 → maintien. Il n'existe volontairement pas de fonction inverse.
export const softer = (n) => ((n.pace || 10) > 5 ? { pace: (n.pace || 10) - 5 } : { paused: true });

// Tendance du poids sur 6 semaines : au moins 3 pesées réparties sur 14 jours, sinon rien
export function weightTrend(measurements, today) {
  const pts = measurements.filter((m) => m.weight != null && m.weight !== '' && m.date > addDays(today, -42) && m.date <= today).map((m) => [diffDays(addDays(today, -42), m.date), Number(m.weight)]).sort((a, b) => a[0] - b[0]);
  if (pts.length < 3 || pts[pts.length - 1][0] - pts[0][0] < 14) return null;
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length; const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const d = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0); const week = (pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / d) * 7;
  return { week, pct: (week / my) * 100, n: pts.length, fast: week / my < -0.008 };
}
export function review(n, today) {
  const since = n.reviewAt || n.setAt; if (!since) return { due: false };
  return { due: diffDays(since, today) >= 28, next: addDays(since, 28), long: n.goal === 'loss' && !n.paused && !!n.phaseAt && diffDays(n.phaseAt, today) >= 84 };
}
