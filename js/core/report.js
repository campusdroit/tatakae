// Muscles travaillés et bilan du mois : des additions de ce qui est noté, rien d'autre.
// Jamais de note, de moyenne à atteindre ni de muscle « en retard ».
import { today, addDays, diffDays, monthKey, parse, key } from './dates.js';
import { EX } from '../data/exercises.js';
import { series, waterGoalReached } from './stats.js';
import { gains } from './wins.js';
import { pausedDays } from './pause.js';

const ENDURANCE = ['run', 'walk', 'hike', 'dance', 'bike', 'swim', 'team', 'racket']; // le yoga, le pilates et « autre » ne disent rien du souffle

// Séries réellement faites, par exercice
function setsOf(w) {
  if (w.ex) return w.ex.filter((i) => !i.w).map((i) => [i.ex, (i.sets || []).filter((s) => !s.skipped).length]);
  const n = {}; for (const r of w.results || []) if (!r.skipped && r.done) n[r.exId] = (n[r.exId] || 0) + 1;
  return Object.entries(n);
}

// main : muscles visés par au moins une série, du plus au moins travaillé ; help : ceux qui ont seulement aidé.
// L'échauffement et la mobilité ne comptent pas comme un travail musculaire.
export function musclesOf(workouts) {
  const main = {}; const help = {}; let sets = 0; let heart = 0;
  for (const w of workouts) {
    if (w.kind === 'activity') { if (ENDURANCE.includes(w.activity)) heart += w.minutes || 0; continue; }
    for (const [id, n] of setsOf(w)) {
      const e = EX[id]; if (!e || !n || e.kind === 'mob') continue;
      if (e.kind === 'cardio') { heart ||= 1; continue; } // le souffle, pas une série de muscle
      sets += n; e.prim.forEach((m) => { main[m] = (main[m] || 0) + n; }); (e.sec || []).forEach((m) => { help[m] = (help[m] || 0) + n; });
    }
  }
  const by = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  return { main: by(main), help: by(help).filter(([m]) => !main[m]), sets, heart: heart > 0 };
}

// ---------- Bilan du mois ----------
export const shiftMonth = (mk, n) => { const d = parse(`${mk}-01`); d.setMonth(d.getMonth() + n); return monthKey(key(d)); };
const lastDay = (mk) => addDays(`${shiftMonth(mk, 1)}-01`, -1);
const isUsed = (d) => !!d.checkin || !!d.water || !!d.food?.length || Object.values(d.habits || {}).some(Boolean) || Object.values(d.meals || {}).some((m) => m?.status);
export function firstNote(days, workouts, t = today()) {
  return [...days.filter(isUsed).map((d) => d.id), ...workouts.map((w) => w.date)].filter((d) => d <= t).sort()[0] || null;
}

export function period(from, to, { days, workouts, habits, profile }) {
  const inside = (d) => d >= from && d <= to; const ds = days.filter((d) => inside(d.id)); const ws = workouts.filter((w) => inside(w.date));
  const mean = (k) => { const v = series(ds, k, from).map((x) => x.y); return v.length >= 4 ? v.reduce((a, b) => a + b, 0) / v.length : null; }; // moins de 4 notes : pas de moyenne
  return {
    from, to, span: diffDays(from, to) + 1 - pausedDays(['quotidien'], from, to), paused: pausedDays(['seances', 'activite', 'quotidien'], from, to), workouts: ws, sessions: ws.length, minutes: ws.reduce((s, w) => s + (w.minutes || 0), 0), active: new Set(ws.map((w) => w.date)).size,
    muscles: musclesOf(ws), energy: mean('energy'), sleep: mean('sleepHours'), mood: mean('mood'), water: ds.filter((d) => waterGoalReached(d, profile)).length,
    habits: habits.map((h) => ({ h, n: ds.filter((d) => d.habits?.[h.id]).length })).filter((x) => x.h.active || x.n).sort((a, b) => b.n - a.n),
  };
}

// Mois en cours : comparé aux mêmes jours du mois d'avant, sinon la comparaison serait injuste.
// Pas de comparaison si le suivi n'avait pas commencé au début du mois d'avant.
export function monthReport(mk, data, t = today()) {
  const now = mk === monthKey(t); const from = `${mk}-01`; const to = now ? t : lastDay(mk);
  const pk = shiftMonth(mk, -1); const pFrom = `${pk}-01`; const pEnd = lastDay(pk); const same = addDays(pFrom, diffDays(from, to)); const pTo = now && same < pEnd ? same : pEnd;
  const first = firstNote(data.days, data.workouts, t);
  const cur = period(from, to, data); const before = first && first <= addDays(pFrom, 6) ? period(pFrom, pTo, data) : null;
  const prev = before && !cur.paused && !before.paused ? before : null; // un mois avec une pause ne se compare pas
  // Progrès : la dernière meilleure performance de chaque exercice, face à celle d'avant le mois
  const best = new Map(); const asc = [...cur.workouts].sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
  for (const w of asc) {
    const older = data.workouts.filter((x) => x.date < w.date || (x.date === w.date && (x.createdAt || 0) < (w.createdAt || 0)));
    for (const g of gains(w, older)) best.set(g.id, { ...g, sub: best.get(g.id)?.sub || g.sub });
  }
  return { mk, now, partial: now && pTo < pEnd, cur, prev, prevKey: pk, pausePrev: before?.paused || 0, wins: [...best.values()].reverse(), first, hasNext: !now, hasPrev: !!first && monthKey(first) < mk, empty: !cur.sessions && !cur.water && cur.energy == null && !cur.habits.some((x) => x.n) };
}
