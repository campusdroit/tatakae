// Programme TATAKAE : 3 séances complémentaires, chacune en 3 formats.
// f = complète (~30-35 min) · s = courte (~15-20 min) · m = minimale (5-10 min)
import { EX, estimateSeconds } from './exercises.js';
import { verdict, substitute } from './injuries.js';

export const FORMATS = {
  full: { key: 'full', label: 'Complète', short: 'f', hint: 'Le programme entier' },
  short: { key: 'short', label: 'Courte', short: 's', hint: 'L’essentiel' },
  mini: { key: 'mini', label: 'Minimale', short: 'm', hint: 'Juste pour garder le fil' },
};

export const WORKOUTS = [
  {
    id: 'A', name: 'Bras & dos dessinés', color: 'coral', emoji: '💪',
    tagline: 'Bras toniques, épaules ouvertes, belle posture.',
    focus: ['bras', 'epaules', 'dos'],
    blocks: [
      { label: 'Échauffement', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'arm-circles', in: 'fsm' }, { ex: 'march', in: 'fs' }, { ex: 'chest-opener', in: 'f' } ] },
      { label: 'Circuit bras & dos', rounds: { full: 3, short: 2, mini: 1 }, rest: 25, items: [
        { ex: 'biceps-curl', in: 'fsm' }, { ex: 'incline-pushup', in: 'fsm' }, { ex: 'band-row', in: 'fs' },
        { ex: 'triceps-overhead', in: 'fsm' }, { ex: 'lateral-raise', in: 'fs' }, { ex: 'band-pull-apart', in: 'f' } ] },
      { label: 'Finisher gainage', rounds: { full: 1, short: 1, mini: 0 }, rest: 15, items: [
        { ex: 'forearm-plank', in: 'fs' }, { ex: 'triceps-kickback', in: 'f' } ] },
      { label: 'Retour au calme', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'chest-opener', in: 'fsm' }, { ex: 'breathing', in: 'f' } ] },
    ],
  },
  {
    id: 'B', name: 'Centre & posture', color: 'plum', emoji: '🌀',
    tagline: 'Un ventre plus tonique, un dos qui te remercie.',
    focus: ['centre', 'dos'],
    blocks: [
      { label: 'Échauffement', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'hip-circles', in: 'fsm' }, { ex: 'cat-cow', in: 'fs' }, { ex: 'march', in: 'f' } ] },
      { label: 'Circuit gainage', rounds: { full: 3, short: 2, mini: 1 }, rest: 20, items: [
        { ex: 'dead-bug', in: 'fsm' }, { ex: 'forearm-plank', in: 'fsm' }, { ex: 'toe-taps', in: 'fs' },
        { ex: 'side-plank', in: 'fs' }, { ex: 'crunch', in: 'fsm' }, { ex: 'russian-twist', in: 'f' } ] },
      { label: 'Posture', rounds: { full: 2, short: 1, mini: 0 }, rest: 15, items: [
        { ex: 'band-pull-apart', in: 'fs' }, { ex: 'glute-bridge', in: 'f' } ] },
      { label: 'Retour au calme', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'breathing', in: 'fsm' } ] },
    ],
  },
  {
    id: 'C', name: 'Cardio boxe & fessiers', color: 'sage', emoji: '🥊',
    tagline: 'Ça bouge, ça transpire, sans un seul saut.',
    focus: ['cardio', 'fessiers'],
    blocks: [
      { label: 'Échauffement', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'march', in: 'fsm' }, { ex: 'arm-circles', in: 'fs' }, { ex: 'hip-circles', in: 'f' } ] },
      { label: 'Rounds de boxe', rounds: { full: 3, short: 2, mini: 1 }, rest: 20, items: [
        { ex: 'shadow-box', in: 'fsm' }, { ex: 'step-jack', in: 'fsm' }, { ex: 'punch-up', in: 'fs' }, { ex: 'arm-swings-cardio', in: 'f' } ] },
      { label: 'Fessiers au sol', rounds: { full: 2, short: 1, mini: 1 }, rest: 15, items: [
        { ex: 'glute-bridge', in: 'fsm' }, { ex: 'clamshell', in: 'fs' }, { ex: 'side-leg-raise', in: 'f' }, { ex: 'standing-kickback', in: 'f' } ] },
      { label: 'Retour au calme', rounds: { full: 1, short: 1, mini: 1 }, rest: 0, items: [
        { ex: 'breathing', in: 'fsm' } ] },
    ],
  },
];

export const WK = Object.fromEntries(WORKOUTS.map((w) => [w.id, w]));

// Activités libres (sport collectif, marche, danse…) à enregistrer en un geste.
export const ACTIVITIES = [
  { id: 'run', label: 'Course à pied', emoji: '🏃‍♀️' },
  { id: 'walk', label: 'Marche', emoji: '🚶‍♀️' },
  { id: 'dance', label: 'Danse', emoji: '💃' },
  { id: 'hike', label: 'Randonnée', emoji: '🥾' },
  { id: 'bike', label: 'Vélo', emoji: '🚲' },
  { id: 'swim', label: 'Natation', emoji: '🏊‍♀️' },
  { id: 'team', label: 'Foot, sport collectif', emoji: '🏐' },
  { id: 'racket', label: 'Badminton, raquettes', emoji: '🏸' },
  { id: 'yoga', label: 'Yoga / étirements', emoji: '🧘‍♀️' },
  { id: 'pilates', label: 'Pilates', emoji: '🧘‍♀️' },
  { id: 'other', label: 'Autre', emoji: '✨' },
];
export const ACT = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

// Niveau de progression : les cibles augmentent doucement toutes les 4 séances du même type.
export function levelFor(doneCount) { return Math.min(4, Math.floor(doneCount / 4)); }

function adjustTarget(ex, base, level) {
  return ex.type === 'time' ? base + level * 5 : base + level * 2;
}

// Construit la liste d'étapes d'une séance selon le format, le matériel et les précautions.
export function buildSession(workout, format, { equipment = [], level = 0, injuries = [], avoid = () => false } = {}) {
  const code = FORMATS[format].short;
  const steps = [];
  for (const block of workout.blocks) {
    const rounds = block.rounds[format] || 0;
    const hasGear = (e) => e.equipment.every((g) => g === 'tapis' || equipment.includes(g));
    const wanted = block.items
      .filter((it) => it.in.includes(code))
      .map((it) => {
        let ex = EX[it.ex];
        if (!hasGear(ex) && ex.alt && hasGear(EX[ex.alt])) ex = EX[ex.alt];
        return hasGear(ex) ? ex : null;
      })
      .filter(Boolean);
    // Blessures : garder, alléger, remplacer ou retirer
    const taken = new Set(wanted.filter((e) => verdict(e.id, injuries) !== 'no' && !avoid(e)).map((e) => e.id));
    const items = wanted.map((ex) => {
      const v = verdict(ex.id, injuries);
      if (v !== 'no' && !avoid(ex)) return { ex, light: v === 'light' };
      const sub = substitute(ex, injuries, hasGear, taken, avoid);
      if (sub) taken.add(sub.id);
      return sub && { ex: sub, instead: ex.id, light: verdict(sub.id, injuries) === 'light' };
    }).filter(Boolean);
    for (let r = 1; r <= rounds; r++) {
      items.forEach(({ ex, light, instead }, i) => {
        const t = adjustTarget(ex, ex.target, light || block.label === 'Échauffement' || block.label === 'Retour au calme' ? 0 : level);
        steps.push({
          exId: ex.id, target: light ? Math.max(4, Math.round(t * 0.6)) : t, light: !!light, instead: instead || null,
          round: r, rounds, block: block.label,
          rest: (i === items.length - 1 && r === rounds) ? Math.max(block.rest, block.rest ? 30 : 0) : block.rest,
        });
      });
    }
  }
  // pas de repos après la toute dernière étape
  if (steps.length) steps[steps.length - 1].rest = 0;
  return steps;
}

export function estimateMinutes(steps) {
  const sec = steps.reduce((s, st) => s + estimateSeconds(EX[st.exId], st.target) + st.rest + 8, 0);
  return Math.max(5, Math.round(sec / 60));
}
