// Relie les données réelles au coach central (brain.js). Un seul point d'entrée : coachNow().
// Tout écran qui conseille passe par ici, pour qu'ils disent tous la même chose le même jour.
import { state, allDays, allWorkouts, needsNow, numbersOn, saveProfile, saveCoach, updateDay } from './state.js';
import { today as now, addDays, weekDays, weekStart } from './dates.js';
import { plannedWorkout } from './stats.js';
import { status, alerts } from './cycle.js';
import { loadView, isHard } from './load.js';
import { cycleTrends, dailyTrends, satiety, maturity, weightByCycle } from './learn.js';
import { decide, weekPlan, readProgress, rank } from './brain.js';
import { paused, anyPaused } from './pause.js';
import { sleepOf } from '../integrations/health.js';
import { minutesOf, isAvoided } from './training.js';
import { wkLevel } from './coaching.js';
import { gains } from './wins.js';
import { weightTrend } from './energy.js';
import { dayIntake, recipeNut } from './intake.js';
import { candidates } from './shopping.js';
import { traits } from './library.js';
import { timeOf } from '../data/gear.js';
import { buildSession, estimateMinutes } from '../data/workouts.js';
import { slotState } from './program.js';
import { prog, moveSlot, slot } from './programday.js';
import * as run from './run.js';
import * as walk from './walk.js';

const offRun = (d) => paused('seances', d);
const runStop = () => run.runLimits({ injuries: state.profile.injuries, flags: state.nutri.flags, restricted: state.walkPrefs.restricted, cleared: state.run.cleared }).stop;
// Une séance de renforcement est « intense » si elle a été ressentie comme telle, sinon d'après sa durée et son type
const liftHard = (w, min, workouts) => { const last = workouts.find((x) => (w.custom ? x.sessionId === w.id : x.workoutId === w.id)); return last ? isHard(last) : ['jambes', 'bas', 'full', 'cardio'].includes(w.session?.cat) ? min >= 35 : min >= 45; };
export function guidedMin(w, format = 'full') { return estimateMinutes(buildSession(w, format, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: wkLevel(w.id) })); }

// Ce qui est prévu un jour donné : renforcement et course, avec durée, intensité et lieu
// Équivalent d'une séance guidée pour « Me proposer une séance » : mêmes zones, autre lieu
const CAT = { A: 'haut', B: 'abdos', C: 'jambesFessiers' };
export function plannedItems(date, workouts) {
  const out = []; const w = plannedWorkout(date, state.profile); const on = workouts.filter((x) => x.date === date);
  if (w?.prog) out.push({ kind: 'lift', id: w.id, custom: true, prog: true, date, name: w.name, minutes: w.minutes, hard: w.slot.hard === 3 || (w.slot.type === 'renfo' && w.minutes >= 40), soft: w.slot.type !== 'renfo' && w.slot.type !== 'cardio', place: w.slot.fmt === 'act' ? 'dehors' : w.session.place, cat: w.session.cat, type: w.slot.type, done: slotState(w.slot, on) === 'done', moved: null });
  else if (w) { const min = w.custom ? minutesOf(w.session.items) : guidedMin(w); out.push({ kind: 'lift', id: w.id, custom: !!w.custom, name: w.name, minutes: min, hard: liftHard(w, min, workouts), place: w.custom ? w.session.place : 'maison', cat: w.custom ? w.session.cat : CAT[w.id] || 'full', done: on.some((x) => x.kind !== 'activity' || (x.instead && x.instead === String(w.id))), moved: w.moved || null }); }
  if (run.on(state.run) && !runStop()) {
    const r = run.plannedOn(state.run, date, workouts, now(), offRun);
    if (r) out.push({ kind: 'run', id: `${r.entry.i}-${r.slot}`, name: r.s.name, minutes: Math.round(run.totalSec(r.s.blocks) / 60), meters: run.metersOf(r.s.blocks, run.kmRef(state.run, workouts)), hard: !!r.s.hard, place: 'dehors', done: !!r.done || on.some((x) => x.activity === 'run') });
  }
  return out;
}
// Prochain jour sans rien de prévu, dans les quatre jours
function freeDay(from, workouts) { for (let i = 1; i <= 4; i++) { const d = addDays(from, i); if (!plannedItems(d, workouts).length && !paused('seances', d)) return d; } return null; }
function missedCount(workouts, t) { let n = 0; for (let i = 1; i <= 14; i++) { const d = addDays(t, -i); if (plannedWorkout(d, state.profile) && !workouts.some((w) => w.date === d)) n++; } return n; }

export async function coachNow({ days = null, workouts = null } = {}) {
  const t = now(); [days, workouts] = await Promise.all([days || allDays(), workouts || allWorkouts()]); const p = state.profile; const day = days.find((d) => d.id === t) || { id: t };
  const st = status(days, p, t); const load = loadView(workouts, t, days, (d) => anyPaused(['seances', 'activite'], d)); const numbers = numbersOn();
  const kcal = numbers ? (d) => { const x = dayIntake(d); return x.mains >= 2 && !x.unknown ? x.kcal : null; } : null;
  const need = await needsNow(); const y = days.find((d) => d.id === addDays(t, -1)); const over = numbers && need.target && !need.held && y ? dayIntake(y).lo > need.target.hi : false;
  const felt = days.filter((d) => d.id > addDays(t, -4) && d.id <= t).flatMap((d) => Object.values(d.felt || {})); const lean = felt.filter((f) => f.pang || (f.full && f.full <= 2)).length >= 2; // fringales ou repas qui ne calent pas
  const planned = plannedItems(t, workouts); const lim = walk.limits({ injuries: p.injuries, prefs: state.walkPrefs, workouts });
  const dec = decide({
    today: t, profile: p, day, sleep: sleepOf(day), st, load, trends: st.on && st.natural ? cycleTrends(days, st, { kcal }) : [], daily: dailyTrends(days, workouts), stage: maturity(days, st, t),
    planned, free: freeDay(t, workouts), off: paused('seances'), missed: missedCount(workouts, t), walks: workouts.filter((w) => w.activity === 'walk'), gentle: lim.gentle,
    need: need.held ? null : need, numbers, flags: state.nutri.flags || [], over, lean, alerts: alerts(days, st, t),
  });
  return { ...dec, planned, day, days, workouts, ms: need.ms, need, filling: satiety(days), numbers };
}

// Conseil réellement appliqué aux séances : null si la personne garde son programme
export const applied = (dec) => (dec && dec.choice !== 'plan' && ['lighter', 'swap', 'postpone', 'rest'].includes(dec.train.action) ? dec.train : null);
export const keepPlan = (on) => updateDay(now(), (x) => { x.coach = { ...(x.coach || {}), training: on ? 'plan' : null, at: Date.now() }; });

// Déplacer une séance de renforcement : seule trace gardée, { from, to }. La séance elle-même ne change pas.
export async function moveSession(from, to) {
  if (prog() && slot(from)) { await moveSlot(from, to); return; }
  const l = (state.coach.moves || []).filter((m) => m.from > addDays(now(), -60) && m.from !== from); const src = l.find((m) => m.to === from); // déjà déplacée : on repart du jour d'origine
  await saveCoach({ moves: [...l.filter((m) => m !== src), { from: src ? src.from : from, to }].filter((m) => m.from !== m.to) });
}
export const undoMove = (to, from = null) => (prog() && slot(to) ? (from ? moveSlot(to, from) : null) : saveCoach({ moves: (state.coach.moves || []).filter((m) => m.to !== to) }));

// Les sept jours de la semaine, tous sports réunis
export function coachWeek(dec, date = now()) {
  const wd = weekDays(weekStart(date)); const entries = wd.map((d) => { const did = dec.workouts.filter((w) => w.date === d); return { date: d, items: plannedItems(d, dec.workouts).filter((i) => d >= dec.today || i.done || !did.length), did, hardDone: did.some(isHard), off: paused('seances', d) }; });
  return weekPlan({ entries, today: dec.today, dec, walkMin: dec.walk.min || 20, gym: !!state.profile.gym });
}

// Trois recettes de la bibliothèque pour un repas donné, selon la journée
export function coachMeals(dec, slot, plans = []) {
  const p = state.profile; const recent = new Set(); for (const pl of plans) for (const [d, x] of Object.entries(pl.days || {})) if (d >= addDays(dec.today, -4) && d <= addDays(dec.today, 1)) Object.values(x).forEach((m) => m?.r && recent.add(m.r));
  return rank(candidates(slot, p, dec.today), { want: dec.food.want, nut: (r) => recipeNut(r.id), filling: dec.filling, ids: (r) => traits(r).ids, time: (r) => timeOf(r, p.kitchen), recent, favs: p.favRecipes || [] }).slice(0, 3);
}

// Progression : poids, tour de taille, performances et cycle lus ensemble
export function coachProgress(dec) {
  const { ms, workouts, today: t } = dec; const tape = ms.filter((m) => m.waist != null && m.waist !== '' && m.date > addDays(t, -120)); const mean = (l) => l.reduce((s, m) => s + Number(m.waist), 0) / l.length;
  const a = tape.filter((m) => m.date > addDays(t, -30)); const b = tape.filter((m) => m.date <= addDays(t, -30)).slice(-3); const waist = a.length && b.length ? Math.round((mean(a) - mean(b)) * 10) / 10 : null;
  const recent = workouts.filter((w) => w.date > addDays(t, -28)); const better = new Set(); for (const w of recent) for (const g of gains(w, workouts.filter((x) => x.date < w.date)) || []) better.add(g.id || g.ex || g.text);
  const w = state.settings.trackWeight; const weighed = ms.filter((m) => m.weight != null && m.weight !== '');
  return readProgress({ weight: w ? weightTrend(ms, t) : null, waist, gains: better.size, byCycle: w && dec.st.on && dec.st.natural ? weightByCycle(ms, dec.st) : [], st: w ? dec.st : null, today: t, lastWeigh: weighed.at(-1)?.date || null, goal: state.nutri.goal || null });
}
export const savePhysio = (patch) => saveProfile({ physio: { ...(state.profile.physio || {}), ...patch, at: Date.now() } });
