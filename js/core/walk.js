// Moteur de la marche : formats, prudence, déroulé dans le temps, progression.
// Aucune interface ici. Règles de sécurité :
//  - gêne au dernier parcours, blessure (genou, hanche, cheville, dos) sans accord d'un
//    professionnel, ou effort déconseillé → aucune marche rapide proposée ;
//  - le format supérieur est seulement proposé, jamais appliqué automatiquement.
import { activeInjuries, injuryName } from '../data/injuries.js';

const iv = (id, label, cycles, slow, fast, sub) => ({ id, kind: 'interval', label, cycles, slow, fast, sub });
export const INTERVALS = [
  iv('i1', 'Premiers pas', 3, 120, 60, '3 fois 2 min tranquilles, 1 min rapide'),
  iv('i2', 'Courte', 3, 180, 180, '3 fois 3 min tranquilles, 3 min rapides'),
  iv('i3', 'Intermédiaire', 4, 180, 180, '4 fois 3 min tranquilles, 3 min rapides'),
  iv('i4', 'Classique', 5, 180, 180, '5 fois 3 min tranquilles, 3 min rapides'),
];
export const OTHERS = [
  { id: 'calme', kind: 'calm', label: 'Marche tranquille', pace: 'slow', min: 15, sub: 'Pour s’aérer, sans chercher la vitesse' },
  { id: 'dyn', kind: 'dynamic', label: 'Marche dynamique', pace: 'fast', min: 20, sub: 'Un bon pas, régulier du début à la fin' },
  { id: 'libre', kind: 'free', label: 'Marche libre', pace: 'free', min: 0, sub: 'Un simple chrono, tu t’arrêtes quand tu veux' },
];
export const PLAN = Object.fromEntries([...INTERVALS, ...OTHERS].map((p) => [p.id, p]));
export const planMin = (p) => (p.kind === 'interval' ? Math.round((p.cycles * (p.slow + p.fast)) / 60) : p.min);

// ---------- Prudence ----------
const LEGS = ['genou', 'hanche', 'cheville', 'dos'];
export const walksOf = (workouts) => workouts.filter((w) => w.walk); // du plus récent au plus ancien
export function limits({ injuries, prefs = {}, workouts = [] }) {
  const inj = activeInjuries(injuries).filter((i) => LEGS.includes(i.zone));
  const sig = inj.map((i) => `${i.zone}${i.side || ''}${i.level}`).sort().join('|');
  const last = walksOf(workouts)[0];
  const cleared = !!sig && prefs.cleared === sig; // l'accord ne vaut que pour ces blessures-là
  const reason = prefs.restricted ? 'medical' : last?.pain?.length ? 'pain' : inj.length && !cleared ? 'injury' : null;
  return { gentle: !!reason, reason, sig, cleared, names: inj.map(injuryName) };
}
export const allowed = (p, lim) => !(lim.gentle && (p.kind === 'interval' || p.kind === 'dynamic'));

// ---------- Progression : une proposition après 3 parcours complets, sans gêne ni « dur » ----------
export function nextStep(workouts, lim) {
  if (lim.gentle) return null;
  const list = walksOf(workouts).filter((w) => w.walk.kind === 'interval');
  if (!list.length) return null;
  const i = INTERVALS.findIndex((p) => p.id === list[0].walk.plan);
  if (i < 0 || i === INTERVALS.length - 1) return null;
  const run = list.slice(0, 3);
  const good = run.length === 3 && run.every((w) => w.walk.plan === INTERVALS[i].id && w.walk.complete && !w.pain?.length && w.feeling && w.feeling !== 1);
  return good ? { from: INTERVALS[i], to: INTERVALS[i + 1] } : null;
}

// ---------- Déroulé : tout se déduit de l'heure, rien n'est décompté ----------
export function phasesOf(p, minutes = p.min) {
  if (p.kind === 'free') return [];
  if (p.kind !== 'interval') return [{ p: p.pace, s: minutes * 60 }];
  return Array.from({ length: p.cycles }, () => [{ p: 'slow', s: p.slow }, { p: 'fast', s: p.fast }]).flat();
}
export const totalOf = (phases) => phases.reduce((t, x) => t + x.s, 0);
export const elapsedOf = (w, now = Date.now()) => (w.startedAt ? Math.max(0, ((w.pausedAt || now) - w.startedAt - w.pausedMs) / 1000) : 0);
export function at(phases, t) {
  let start = 0;
  for (let i = 0; i < phases.length; i++) {
    if (t < start + phases[i].s) return { i, phase: phases[i], left: phases[i].s - (t - start), start };
    start += phases[i].s;
  }
  return null; // terminé (ou marche libre)
}
export function fastSeconds(phases, t) {
  let start = 0; let sum = 0;
  for (const x of phases) { if (x.p === 'fast') sum += Math.max(0, Math.min(x.s, t - start)); start += x.s; }
  return Math.round(sum);
}
// Ralentir : la portion rapide en cours est coupée ici, tout le reste devient tranquille.
export function soften(phases, t) {
  const c = at(phases, t); if (!c) return phases;
  const done = Math.floor(t - c.start);
  const cut = c.phase.p === 'fast' && done > 0 ? [{ p: 'fast', s: done }, { p: 'slow', s: c.phase.s - done }] : [{ p: 'slow', s: c.phase.s }];
  return [...phases.slice(0, c.i), ...cut, ...phases.slice(c.i + 1).map((x) => ({ ...x, p: 'slow' }))];
}
export const hasFastAhead = (phases, t) => { const c = at(phases, t); return !!c && phases.slice(c.i).some((x) => x.p === 'fast'); };

// ---------- Relief : tranquille = plaine, rapide = crête. Largeur 400, hauteur 90. ----------
const Y = { slow: 70, free: 70, fast: 28, walk: 70, jog: 62, easy: 52, act: 44, thr: 38, long: 33, short: 29 }; // les allures de course suivent la même échelle
export function reliefY(phases, t) {
  const c = at(phases, Math.min(t, totalOf(phases) - 0.01)); if (!c) return Y.slow;
  const ramp = Math.min(45, c.phase.s / 3); const here = Y[c.phase.p];
  const inT = c.phase.s - c.left; const ease = (k) => Math.sin((k * Math.PI) / 2);
  const prev = c.i ? Y[phases[c.i - 1].p] : here; const next = phases[c.i + 1] ? Y[phases[c.i + 1].p] : here;
  if (inT < ramp) return (prev + here) / 2 + ((here - prev) / 2) * ease(inT / ramp);
  if (c.left < ramp) return (next + here) / 2 + ((here - next) / 2) * ease(c.left / ramp);
  return here;
}
export function reliefPath(phases, close = true, n = 160) {
  const T = totalOf(phases);
  const pts = Array.from({ length: n + 1 }, (_, k) => `${((k / n) * 400).toFixed(1)} ${reliefY(phases, (k / n) * T).toFixed(1)}`);
  return `M${pts.join('L')}${close ? 'V90H0Z' : ''}`;
}
