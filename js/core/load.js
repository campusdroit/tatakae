// Charge d'entraînement : toutes les activités comptent, prévues ou non, avec la même mesure
// (difficulté ressentie sur 10 × minutes, « session-RPE »). Fonctions pures.
// Elle décrit ce qui a été fait. Elle ne prédit AUCUNE blessure : les ratios de charge en sont incapables.
import { addDays, diffDays } from './dates.js';

const REST = ['yoga', 'pilates'];
// Difficulté : celle qui est notée, sinon une approximation à partir de l'intensité puis du ressenti (1 = dur)
export function rpeOf(w) {
  if (w.rpe) return w.rpe; const calm = w.activity === 'walk' || REST.includes(w.activity);
  if (w.kind === 'activity' && w.intensity) return (calm ? [0, 2, 3, 5] : [0, 3, 5, 7])[w.intensity];
  if (w.feeling) return [0, 7, 5, 4][w.feeling]; return calm ? 2 : 5;
}
export const loadOf = (w) => rpeOf(w) * Math.min(w.minutes || 0, 300);
export const isHard = (w) => rpeOf(w) >= 7 && (w.minutes || 0) >= 15;
const PAIN = { aucune: 0, legere: 1, léger: 1, modéré: 2, importante: 3, fort: 3 };
export const painLevel = (w) => Math.max(0, ...(w.pain || []).map((p) => PAIN[p.level] ?? 1), ...(w.ex || []).map((i) => PAIN[i.fb?.pain] ?? 0)); // 0 aucune, 3 forte

export function loadView(workouts, today, days = [], skip = () => false) {
  const past = workouts.filter((w) => w.date <= today); const sum = (a, b) => past.filter((w) => w.date > addDays(today, -b) && w.date <= addDays(today, -a)).reduce((s, w) => s + loadOf(w), 0);
  const week = sum(0, 7); const first = past.reduce((m, w) => (w.date < m ? w.date : m), today);
  // Habitude : moyenne par semaine des trois semaines d'avant, seulement si elles sont vraiment notées
  const known = diffDays(first, today) >= 21; const usual = known ? sum(7, 28) / 3 : null;
  let hardDays = 0; for (let i = 1; i <= 6 && past.some((w) => w.date === addDays(today, -i) && isHard(w)); i++) hardDays++;
  const steps = (a, b) => { const v = days.filter((d) => d.health?.steps != null && d.id > addDays(today, -b) && d.id <= addDays(today, -a)).map((d) => d.health.steps); return v.length >= 4 ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const s7 = steps(0, 7); const s21 = steps(7, 28);
  let gap = past.length ? diffDays(past.reduce((m, w) => (w.date > m ? w.date : m), first), today) : null; const total = gap;
  if (gap) for (let i = 0; i < Math.min(total, 60); i++) if (skip(addDays(today, -i))) gap--;
  return {
    week: Math.round(week), usual: usual == null ? null : Math.round(usual), up: usual > 0 && week > usual * 1.5 && week - usual >= 150, down: usual > 0 && week < usual * 0.5,
    hardDays, hardWeek: past.filter((w) => w.date > addDays(today, -7) && isHard(w)).length, count: past.filter((w) => w.date > addDays(today, -7)).length, minutes: past.filter((w) => w.date > addDays(today, -7)).reduce((s, w) => s + (w.minutes || 0), 0),
    gap, realGap: total, total: past.length, today: past.filter((w) => w.date === today), last: past[0] || null,
    pain: past.filter((w) => w.date >= addDays(today, -3)).reduce((m, w) => Math.max(m, painLevel(w)), 0),
    steps: s7 && Math.round(s7), stepsUsual: s21 && Math.round(s21), stepsUp: !!(s7 && s21 && s7 > s21 * 1.3 && s7 - s21 > 1500),
  };
}
