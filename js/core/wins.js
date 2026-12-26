// Petites victoires : seulement des faits lus dans les notes, jamais de points ni de série à tenir.
// S'il n'y a rien de vrai à dire, la liste est vide et l'écran n'affiche rien.
import { today, addDays, diffDays, weekStart } from './dates.js';
import { fmtNum, plural } from './ui.js';
import { EX } from '../data/exercises.js';
import { exHistory, topKg, kgText } from './training.js';
import { weekSummary } from './stats.js';
import { distGains } from './distance.js';

const ROUND = [1, 5, 10, 25, 50, 75, 100, 150, 200, 300, 400, 500];
const aid = (id) => (id === 'assisted-pullup' ? -1 : 1); // aux tractions assistées, moins d'aide est un progrès

// Meilleure série d'un exercice dans une séance : la charge d'abord, puis les répétitions ou la durée
function best(id, h) {
  const v = (s) => (h.mode === 'reps' ? s.reps : s.sec) || 0; const kg = topKg(h);
  if (!kg) return { kg: null, v: Math.max(0, ...h.sets.map(v)) };
  const top = aid(id) < 0 ? Math.min(...h.sets.filter((s) => s.kg).map((s) => s.kg)) : kg;
  return { kg: top, v: Math.max(0, ...h.sets.filter((s) => s.kg === top).map(v)) };
}
const beats = (id, a, b) => (a.kg ? a.kg * aid(id) > b.kg * aid(id) || (a.kg === b.kg && a.v > b.v) : a.v > b.v);
const say = (id, b, mode) => {
  const n = mode === 'reps' ? `${b.v} répétitions` : mode === 'cardio' || b.v >= 300 ? `${fmtNum(b.v / 60, 1)} min` : `${b.v} s`;
  return b.kg ? `${kgText(b.kg)}${aid(id) < 0 ? ' d’aide' : ''}, ${n}` : n;
};

// Exercices où la séance `w` dépasse tout ce qui a été noté avant elle.
// Une première fois n'est pas un record, et un exercice douloureux n'est jamais fêté.
export function gains(w, before) {
  if (w.kind === 'activity') return distGains(w, before);
  const ids = [...new Set((w.ex || []).map((i) => i.ex).concat((w.results || []).map((r) => r.exId)))].filter((id) => EX[id]);
  const older = before.filter((x) => x.id !== w.id); const out = [];
  for (const id of ids) {
    const now = exHistory(id, [w]).filter((h) => h.sets.length && !['legere', 'importante'].includes(h.fb.pain))[0]; if (!now) continue;
    const b = best(id, now); if (!b.v) continue;
    const past = exHistory(id, older).filter((h) => h.sets.length && h.mode === now.mode && !!topKg(h) === !!b.kg).map((h) => best(id, h));
    if (!past.length || !past.every((p) => beats(id, b, p))) continue;
    const top = past.reduce((m, p) => (beats(id, p, m) ? p : m));
    out.push({ id, kind: 'record', icon: 'trophy', text: `${EX[id].name} : ${say(id, b, now.mode)}`, sub: `Avant : ${say(id, top, now.mode)}` });
  }
  return out;
}

// Meilleure performance notée d'un exercice, tous jours confondus (celles avec gêne sont écartées)
export function record(id, workouts) {
  const all = exHistory(id, workouts).filter((h) => h.sets.length && !['legere', 'importante'].includes(h.fb.pain));
  const loaded = all.filter((h) => topKg(h)); const list = (loaded.length ? loaded : all.filter((h) => h.mode === all[0].mode)).map((h) => ({ h, b: best(id, h) })).filter((x) => x.b.v);
  if (!list.length) return null;
  const top = list.reduce((m, x) => (beats(id, x.b, m.b) ? x : m));
  return { id, text: say(id, top.b, top.h.mode), date: top.h.date, n: all.length, last: all[0] };
}

const older = (workouts, w) => workouts.filter((x) => x.id !== w.id && (x.date < w.date || (x.date === w.date && (x.createdAt || 0) < (w.createdAt || 0))));

// Accueil : au plus `max` faits récents, de natures différentes
export function smallWins({ days, workouts, profile, goals, habits }, max = 3, t = today()) {
  const all = []; const recent = workouts.filter((w) => w.date <= t && w.date > addDays(t, -7)); // la plus récente d'abord
  const when = (d) => (d === t ? 'Aujourd’hui' : d === addDays(t, -1) ? 'Hier' : 'Ces sept derniers jours');
  const rec = recent.map((w) => [w, gains(w, older(workouts, w))[0]]).find((x) => x[1]);
  if (rec) all.push(rec[1]);
  for (const w of recent) { const n = older(workouts, w).length + 1; if (ROUND.includes(n)) { all.push({ kind: 'count', icon: 'flame', text: n === 1 ? 'Ta première séance est faite' : `${n} séances et activités faites`, sub: when(w.date) }); break; } }
  for (const w of recent) { const last = older(workouts, w).map((x) => x.date).sort().pop(); const gap = last ? diffDays(last, w.date) : 0; if (gap >= 7) { all.push({ kind: 'back', icon: 'refresh', text: `Tu as repris après ${gap} jours`, sub: 'Rien n’était perdu' }); break; } }
  const sum = weekSummary(t, { days, workouts, profile, goals });
  if (sum.done.sessions) all.push({ kind: 'week', icon: 'calendar', text: 'Objectif de séances atteint', sub: `${plural(sum.sessions, 'séance', 'séances')} cette semaine` });
  const week = days.filter((d) => d.id > addDays(t, -7) && d.id <= t);
  const top = habits.filter((h) => h.active).map((h) => ({ h, n: week.filter((d) => d.habits?.[h.id]).length })).sort((a, b) => b.n - a.n)[0];
  if (top?.n >= 4) all.push({ kind: 'habit', icon: 'leaf', text: top.h.label, sub: `${top.n} jours sur les 7 derniers` });
  if (sum.done.waterDays) all.push({ kind: 'water', icon: 'drop', text: 'Bonne hydratation cette semaine', sub: `Objectif atteint ${sum.waterDays} jours` });
  return all.slice(0, max);
}

// Fin de séance : ce qu'elle a changé, elle seule
export function sessionWins(w, before, { profile, goals, days = [] }, max = 3) {
  if ((w.pain || []).length) return []; // une gêne signalée : on ne fête pas la performance
  const all = gains(w, before).slice(0, max); const past = before.filter((x) => x.id !== w.id);
  const sum = weekSummary(w.date, { days, workouts: [], profile, goals }); goals = sum.goals; const n = (l) => l.filter((x) => sum.days.includes(x.date)).length;
  if (weekStart(w.date) === weekStart(today()) && goals.sessions != null && n(past) < goals.sessions && n([...past, w]) >= goals.sessions) all.push({ kind: 'week', icon: 'calendar', text: 'Objectif de la semaine atteint', sub: `${plural(n([...past, w]), 'séance', 'séances')} sur ${goals.sessions}` });
  return all.slice(0, max);
}
