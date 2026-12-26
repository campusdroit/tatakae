// Relie « Mon programme » (program.js) aux données : construit les semaines, choisit vidéos et exercices, applique les accords.
// Les séances viennent de l'existant : training.js et coaching.js pour les exercices, videos.js pour la bibliothèque.
import { state, saveProg, saveNutri, saveProfile, saveWeeklyGoals, allWorkouts, allDays, allMeasurements, currentKg, numbersOn } from './state.js';
import { uid } from './db.js';
import { today, addDays, weekStart, weekDays, jsDay, diffDays } from './dates.js';
import * as P from './program.js';
import * as V from './videos.js';
import { VIDEOS } from '../data/videos.js';
import { propose, minutesOf } from './training.js';
import { dedicated, warmupFor, cooldownFor } from './coaching.js';
import { paused } from './pause.js';
import { painLevel } from './load.js';
import { weightTrend, readFeel, softer } from './energy.js';
import { status } from './cycle.js';
import { slotIntake } from './intake.js';
import * as run from './run.js';

export const library = () => { const mine = state.videos.mine || []; const m = new Set(mine.map((v) => v.id)); return [...mine, ...VIDEOS.filter((v) => !m.has(v.id))]; };
export const videoOf = (id) => library().find((v) => v.id === id) || null;
export const prog = () => (P.on(state.prog) ? state.prog : null);
const runStop = () => run.runLimits({ injuries: state.profile.injuries, flags: state.nutri.flags, restricted: state.walkPrefs.restricted, cleared: state.run.cleared }).stop;
export const runDays = () => (run.on(state.run) && !state.run.finished && !runStop() ? state.run.days || [] : []);

// ---------- Contenu d'une séance ----------
const PATS = [['squat', 'push-h', 'pull-h', 'hip-ext', 'plank', 'curl'], ['hinge', 'push-v', 'rear', 'hip-abd', 'side-plank', 'ext-tri', 'calf'], ['hip-ext', 'push-h', 'pull-h', 'balance', 'deadbug', 'calf', 'lat-raise']];
const NAMES = ['Tout le corps, jambes et poussées', 'Tout le corps, dos et hanches', 'Tout le corps, équilibre et centre'];
const drop = (l, w, n) => l.filter((i) => i.w === w).slice(0, n);
function strength(i, min, goal, place, workouts, warm = true) {
  const room = Math.max(10, min - (warm ? 5 : 1)); const r = propose({ cat: 'full', place, minutes: room - 2, goal, pats: PATS[i % 3] }, workouts); if (!r.items.length) return r;
  const out = [...(warm ? drop(warmupFor(r.items, place), 'warm', min >= 30 ? 4 : 2) : []), ...r.items]; while (out.length > 4 && minutesOf(out) > min + 3) out.pop();
  return { items: [...out, ...drop(cooldownFor(r.items, place), 'cool', min >= 30 ? 2 : 1)], notes: r.notes };
}
const calm = (type, min, place, workouts) => dedicated({ theme: type === 'mobilite' ? 'mobilite' : type === 'yoga' ? 'souplesse' : 'articulaire', minutes: min, place }, workouts);
// Vidéos de la bibliothèque qui conviennent vraiment : type, durée proche, niveau, matériel, blessures
export function fitting(type, min, { cats = P.TYPES[type].cats, skip = [], shift = 0, n = 6, strict = true, soft = type === 'yoga' || type === 'mobilite' } = {}) {
  const lvl = state.profile.sportLevel || 1; const t = today();
  return V.recommend({ list: library().filter((v) => !skip.includes(v.id) && v.sec && (!strict || P.nearTime(v.sec, min))), want: { mode: 'free', cats, soft, target: min, max: null, down: 0 }, level: lvl, equipment: state.profile.equipment || [], injuries: state.profile.injuries, data: state.videos, time: null, today: weekStart(t), shift, n });
}
// fmt demandé, puis repli honnête : sans vidéo qui convienne, les exercices de l'app
export function build(type, { i = 0, w = 0, min, goal, place, fmt, skip = [], shift = 0, workouts }) {
  const T = P.TYPES[type]; const likes = (state.prog?.a?.likes || []).filter((l) => P.ACT[l]); const act = likes.length ? likes[(i + w) % likes.length] : 'walk';
  const s = { id: `pg-${uid()}`, type, i, min, goal, place, fmt, name: T.name, items: [], video: null, act: null, notes: [] };
  const asVideo = () => { const v = fitting(type, min, { skip, shift })[0]?.v; if (!v) return null; return { ...s, fmt: 'video', video: v.id, min: V.minOf(v), hard: v.hard || 2 }; };
  const asApp = () => {
    if (type === 'cardio') return { ...s, fmt: 'act', act, name: P.ACT[act], hard: 2 };
    const r = type === 'renfo' ? strength(i, min, goal, place, workouts) : calm(type, min, place, workouts); if (!r.items.length) return null;
    return { ...s, fmt: 'app', name: type === 'renfo' ? NAMES[i % 3] : type === 'mobilite' ? 'Mobilité' : type === 'yoga' ? 'Souplesse' : 'Stabilité et centre du corps', items: r.items, notes: r.notes, min: minutesOf(r.items), hard: type === 'renfo' ? 2 : 1 };
  };
  const asMixed = () => {
    if (type !== 'renfo' || min < 25) return null; const v = fitting('mobilite', 11, { cats: ['core', 'mobilite'], skip, shift, soft: false }).find((x) => V.minOf(x.v) <= 15)?.v; if (!v) return null;
    const first = !v.cats.includes('core'); const r = strength(i, min - V.minOf(v), goal, place, workouts, !first); if (!r.items.length) return null;
    return { ...s, fmt: 'mixed', name: NAMES[i % 3], items: r.items, notes: r.notes, video: v.id, first, min: minutesOf(r.items) + V.minOf(v), hard: 2 };
  };
  const order = { video: [asVideo, asApp], app: [asApp, asVideo], act: [asApp], mixed: [asMixed, asApp, asVideo] }[fmt] || [asApp, asVideo];
  for (const f of order) { const r = f(); if (r) return r; } return { ...s, fmt: 'act', type: 'cardio', act: 'walk', name: P.ACT.walk, hard: 1 };
}

// ---------- Semaines ----------
const eased = (p, ws) => !!p.easeUntil && ws <= weekStart(addDays(p.easeUntil, -1));
export function weekPlanOf(p, ws, workouts, { from = null, keep = {} } = {}) {
  const s = P.stageOf(p); const w = Math.max(0, P.weekNo(p, ws)); const light = P.isLightWeek(p, ws); const ease = eased(p, ws); const k = ease ? 0.6 : light ? 0.75 : 1; const min = Math.max(15, Math.round((s.min * k) / 5) * 5);
  const busy = runDays(); const kept = Object.keys(keep); const start = [ws, p.start, from || ws].sort().at(-1); const avail = weekDays(ws).filter((d) => d >= start && !keep[d]);
  let types = P.mix(ease ? Math.max(1, s.n - 1) : s.n, { goal: p.a.goal, likes: p.a.likes, runs: busy.length });
  if (start > ws || kept.length) { const share = Math.max(1, Math.round((types.length * avail.length) / 7)); for (const d of kept) { const i = types.indexOf(keep[d].type); if (i >= 0) types.splice(i, 1); else types.pop(); } types = types.slice(0, kept.length ? undefined : share); }
  const lay = P.layout(types, p.a.days.filter((d) => avail.some((x) => jsDay(x) === d)), busy); const days = { ...keep }; const skip = Object.values(keep).map((x) => x.video).filter(Boolean); const count = {}; for (const x of Object.values(keep)) count[x.type] = (count[x.type] || 0) + 1;
  for (const d of avail) { const type = lay[jsDay(d)]; if (!type) continue; const i = count[type] = (count[type] ?? 0) + 1; const x = build(type, { i: i - 1, w, min: type === 'mobilite' ? Math.min(min, 20) : type === 'yoga' ? Math.min(min, 30) : min, goal: s.goal, place: p.a.place || 'maison', fmt: P.formatOf(type, i - 1, w, p.a.fmt), skip, shift: w, workouts }); if (x.video) skip.push(x.video); days[d] = x; }
  return { n: types.length + kept.length, light, ease, days };
}
const slim = (s) => { const { items, notes, ...r } = s; return { ...r, ex: items?.length || r.ex || 0 }; };
let busySync = null;
// Semaine en cours et suivante prêtes ; les semaines de plus d'un mois ne gardent que l'essentiel
export function syncProgram() { return busySync ||= doSync().finally(() => { busySync = null; }); }
async function doSync() {
  const p = prog(); if (!p) return; const t = today(); const ws = [weekStart(t), addDays(weekStart(t), 7)].filter((w) => addDays(w, 6) >= p.start && !p.weeks[w]); if (!ws.length) return;
  const workouts = await allWorkouts(); const weeks = { ...p.weeks }; for (const w of ws) weeks[w] = weekPlanOf(p, w, workouts);
  const old = addDays(weekStart(t), -28); for (const k of Object.keys(weeks)) if (k < old && !weeks[k].slim) weeks[k] = { ...weeks[k], slim: true, days: Object.fromEntries(Object.entries(weeks[k].days).map(([d, s]) => [d, slim(s)])) };
  await saveProg({ weeks });
}
// Après un changement accepté : ce qui est passé, fait ou choisi à la main reste en place
async function rebuild(patch) {
  const p = { ...state.prog, ...patch }; const t = today(); const ws = weekStart(t); const workouts = await allWorkouts(); const keep = Object.fromEntries(Object.entries(p.weeks[ws]?.days || {}).filter(([d, s]) => d < t || s.edit || P.slotState(s, workouts.filter((w) => w.date === d))));
  const next = addDays(ws, 7); const keepNext = Object.fromEntries(Object.entries(p.weeks[next]?.days || {}).filter(([, s]) => s.edit));
  await saveProg({ ...patch, weeks: { ...p.weeks, [ws]: weekPlanOf(p, ws, workouts, { from: t, keep }), [next]: weekPlanOf(p, next, workouts, { keep: keepNext }) } });
}
export const slot = (date) => P.slotOn(state.prog, date);
export async function putSlot(date, s) {
  const ws = weekStart(date); const w = state.prog.weeks[ws] || { days: {} }; const days = { ...w.days }; if (s) days[date] = { ...s, edit: true }; else delete days[date];
  await saveProg({ weeks: { ...state.prog.weeks, [ws]: { ...w, days } } });
}
// Déplacer : les deux jours échangent leur contenu, rien ne se cumule
export async function moveSlot(from, to) { const a = slot(from); const b = slot(to); if (!a) return; await putSlot(to, { ...a, off: false }); await putSlot(from, b || null); }
export const freeDays = (date, workouts = []) => { const t = today(); const end = addDays(weekStart(date > t ? date : t), 6); const l = []; for (let d = t; d <= end; d = addDays(d, 1)) if (d !== date && !paused('seances', d) && !workouts.some((w) => w.date === d)) l.push({ d, taken: slot(d), run: runDays().includes(jsDay(d)) }); return l; };
// Séance de renforcement manquée cette semaine : un jour libre restant, sans coller deux séances. Jamais pour une autre semaine.
export function catchUp(workouts) {
  const p = prog(); if (!p) return null; const t = today(); const did = (d) => P.slotState(slot(d), workouts.filter((w) => w.date === d)); const heavy = (d) => slot(d)?.type === 'renfo' && !slot(d).off && (d >= t || did(d));
  const miss = weekDays(t).find((d) => d < t && d >= p.start && slot(d)?.type === 'renfo' && !slot(d).off && !paused('seances', d) && !did(d) && !workouts.some((w) => w.date === d)); if (!miss) return null;
  const to = freeDays(miss, workouts).find((x) => !x.taken && !x.run && !heavy(addDays(x.d, -1)) && !heavy(addDays(x.d, 1))); return to ? { from: miss, to: to.d, name: slot(miss).name } : null;
}

// ---------- Changer la séance du jour ----------
const ctx = (s, date) => ({ i: s.i || 0, w: Math.max(0, P.weekNo(state.prog, date)), min: s.min, goal: s.goal || P.stageOf(state.prog).goal, place: s.place || state.prog.a.place || 'maison' });
export async function swapSlot(date, kind, v = null) {
  const s = slot(date); const workouts = await allWorkouts(); const c = { ...ctx(s, date), workouts }; let n = null;
  if (kind === 'app') n = build(s.type, { ...c, min: s.want || s.min, fmt: 'app' });
  if (kind === 'mixed') n = build('renfo', { ...c, fmt: 'mixed' });
  if (kind === 'video') { const x = videoOf(v); n = { ...s, fmt: 'video', items: [], act: null, notes: [], video: v, name: P.TYPES[s.type].name, min: V.minOf(x) || s.min, hard: x.hard || 2 }; }
  if (kind === 'type') n = build(v, { ...c, i: 0, fmt: P.formatOf(v, 0, c.w, state.prog.a.fmt) });
  if (kind === 'min') n = build(s.type, { ...c, min: v, fmt: s.fmt });
  if (kind === 'own') { const o = state.sessions.find((x) => x.id === v); n = { ...s, fmt: 'own', type: ['mobilite'].includes(o.cat) ? 'mobilite' : o.cat === 'cardio' ? 'cardio' : 'renfo', own: v, name: o.name, items: [], video: null, act: null, notes: [], min: minutesOf(o.items), hard: 2 }; }
  if (kind === 'act') n = { ...s, fmt: 'act', type: 'cardio', act: v, items: [], video: null, notes: [], name: P.ACT[v], hard: 2 };
  if (!n) return null; const fell = (kind === 'app' && n.fmt === 'video') || (kind === 'mixed' && n.fmt !== 'mixed') || (kind === 'min' && Math.abs(n.min - v) > Math.max(6, v * 0.25));
  await putSlot(date, { ...n, id: s.id, moved: s.moved }); return { slot: n, fell };
}
export const skipDay = (date, off = true) => putSlot(date, { ...slot(date), off });

// ---------- Ce que voient les autres écrans ----------
export function sessionOf(s) {
  if (s.fmt === 'own') { const o = state.sessions.find((x) => x.id === s.own); return o ? { ...o, id: s.id, own: o.id } : null; }
  return s.items?.length ? { id: s.id, name: s.name, cat: s.type === 'renfo' ? 'full' : s.type === 'cardio' ? 'cardio' : 'mobilite', place: s.place || 'maison', goal: s.goal, items: s.items } : null;
}

export function slotSession(id) { if (!prog() || !String(id).startsWith('pg-')) return undefined; for (const w of Object.values(state.prog.weeks)) for (const s of Object.values(w.days)) if (s.id === id) return sessionOf(s) || undefined; return undefined; }

// ---------- Créer, faire évoluer, arrêter ----------
export async function createProgram({ a, pace, kg, goalKg, start }) {
  const t = today(); const goal = a.goal === 'move' ? null : a.goal; const old = state.prog || {}; const st = P.stageAt(0, a); const n = state.nutri;
  const past = [...(old.past || []), ...(old.id ? [{ id: old.id, start: old.start, end: t, goal: old.a?.goal, startKg: old.startKg, goalKg: old.goalKg }] : [])];
  await saveProg({ id: uid(), status: 'on', at: Date.now(), start, a, startKg: kg, goalKg: a.goal === 'loss' ? goalKg : null, stage: { n: 0, since: start }, weeks: {}, dismissed: {}, changes: [], past, easeUntil: null, holdAt: null, reached: null, draft: null });
  if (goal) { const same = n.goal === goal && (n.pace || 10) === (pace || n.pace || 10) && !n.paused; await saveNutri({ goal, ...(pace ? { pace } : {}), activity: a.activity, sport: { mode: 'auto', n: st.n, min: st.min, intensity: 2 }, setAt: n.setAt || t, ...(same && n.phaseAt ? {} : { phaseAt: t, paused: false }) }); }
  if (a.goal === 'loss') await saveProfile({ weightGoalKg: goalKg }); await saveWeeklyGoals({ sessions: st.n }); await syncProgram();
}
const log = (kind, why) => [{ date: today(), kind, why }, ...(state.prog.changes || [])].slice(0, 40);
export async function applyAct(act, why = '') {
  const p = state.prog; const t = today(); const nut = async (s) => { await saveNutri({ sport: { ...(state.nutri.sport || {}), mode: state.nutri.sport?.mode === 'manual' ? 'manual' : 'auto', n: s.n, min: s.min, intensity: 2 } }); await saveWeeklyGoals({ sessions: s.n }); };
  if (act.do === 'soft') { const s = softer(state.nutri); await saveNutri({ ...s, softAt: t, phaseAt: t }); await saveProg({ changes: log('soft', why), ...(s.paused ? { holdAt: t } : {}) }); }
  if (act.do === 'hold') { const ms = await allMeasurements(); const s = P.smoothKg(ms, t); await saveNutri({ paused: true, phaseAt: t }); await saveProg({ holdAt: t, changes: log('hold', why), ...(s && p.goalKg && s.kg <= p.goalKg + 0.2 ? { reached: t } : {}) }); }
  if (act.do === 'resume') { await saveNutri({ paused: false, pace: Math.min(10, state.nutri.pace || 10), phaseAt: t }); await saveProg({ holdAt: null, changes: log('resume', why) }); }
  if (act.do === 'ease') await rebuild({ easeUntil: addDays(t, 14), changes: log('ease', why) });
  if (act.do === 'up') { const n = (p.stage?.n || 0) + 1; await nut(P.stageAt(n, p.a)); await rebuild({ stage: { n, since: t }, changes: log('up', why) }); }
  if (act.do === 'fit') { const a = { ...p.a, n: Math.min(p.a.n, act.n), min: Math.min(p.a.min, act.min), now: Math.min(p.a.now || 0, act.n) }; await nut(P.stageAt(0, a)); await rebuild({ a, stage: { n: 0, since: t }, changes: log('fit', why) }); }
}
export const dismiss = (k) => saveProg({ dismissed: { ...(state.prog.dismissed || {}), [k]: today() } });
export async function changeAnswers(patch) { const a = { ...state.prog.a, ...patch }; await rebuild({ a, changes: log('answers', 'Réglages modifiés') }); }
export const stopProgram = () => saveProg({ status: 'off', endedAt: today() });
export const resumeProgram = async () => { await saveProg({ status: 'on', endedAt: null }); await syncProgram(); };

// ---------- Point complet ----------
export function weekStats(p, workouts, t = today()) {
  const out = []; for (let w = weekStart(p.start); w < weekStart(t); w = addDays(w, 7)) { const days = weekDays(w).filter((d) => d >= p.start); const pl = days.filter((d) => p.weeks[w]?.days?.[d] && !paused('seances', d)); const done = new Set(workouts.filter((x) => days.includes(x.date)).map((x) => x.date)).size; out.push({ start: w, planned: pl.length, done, off: days.some((d) => paused('seances', d)) }); } return out;
}
export async function programNow({ days = null, workouts = null, ms = null } = {}) {
  const p = prog(); if (!p) return null; [days, workouts, ms] = await Promise.all([days || allDays(), workouts || allWorkouts(), ms || allMeasurements()]); const t = today(); const weeks = weekStats(p, workouts, t); const n = state.nutri;
  const lastFeel = (n.feel || []).at(-1); const feel = lastFeel && diffDays(lastFeel.date, t) <= 28 && lastFeel.date > (n.softAt || '') ? readFeel(n.feel, n.goal).level : 'none'; const recent = days.filter((d) => d.id > addDays(t, -10) && d.id <= t);
  const strain = recent.filter((d) => (d.checkin?.fatigue || 0) >= 4 || (d.checkin?.soreness || 0) >= 4).length; const since = p.easeUntil && p.easeUntil > t ? t : addDays(t, -14); const pain = new Set(workouts.filter((w) => w.date > since && painLevel(w) >= 1).map((w) => w.date)).size;
  const track = state.settings.trackWeight && p.a.goal === 'loss'; const smooth = track ? P.smoothKg(ms, t) : null; const st = status(days, state.profile, t); const near = smooth && diffDays(smooth.date, t) <= 7; const water = !!near && st.on && (st.pre || st.bleeding || st.phase === 'menstruelle');
  const tape = ms.filter((m) => m.waist != null && m.waist !== '' && m.date >= addDays(p.start, -7)); const waist = tape.length >= 2 ? Number(tape.at(-1).waist) - Number(tape[0].waist) : null; const noted = days.filter((d) => d.id > addDays(t, -14) && ['lunch', 'dinner'].every((s) => slotIntake(d, s))).length >= 7;
  const trend = track ? weightTrend(ms, t) : null; const calm = p.easeUntil && p.easeUntil > t;
  const review = P.reviewProgram({ prog: p, today: t, weeks: weeks.filter((w) => !w.off), trend, smooth, feel, pain: calm ? 0 : pain, strain: calm ? 0 : strain, water, nutri: n, waist, noted, numbers: numbersOn() });
  return { p, stage: P.stageOf(p), weeks, review, smooth, trend, water, waist, pain, workouts, days, ms, kg: smooth?.kg ?? currentKg(ms).kg };
}
// Projection depuis un poids et une étape donnés, avec les réglages actuels
export function project(kg, k0 = state.prog.stage?.n || 0) {
  const p = state.prog; const pr = state.profile; const base = { sex: pr.sex, age: Number(pr.age), heightCm: Number(pr.heightCm), kg, goalKg: p.goalKg, activity: state.nutri.activity || p.a.activity || 1.4, pace: state.nutri.pace || 10, sportAt: (w, x) => { const s = P.stageAt(k0 + Math.floor(w / 4), p.a); return P.sportPerDay(P.typesAt({ ...p.a, runs: runDays().length }, s.k), s.min, x); } };
  return { fast: P.simulate(base), slow: P.simulate({ ...base, adherence: 0.65 }) };
}
