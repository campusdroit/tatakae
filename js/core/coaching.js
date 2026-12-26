// Coaching : parcours d'apprentissage, séances dédiées, échauffement, retour au calme, niveau des séances guidées.
// Des règles simples et prudentes sur ce qui est noté : tout se propose, rien ne change sans accord.
// Une étape n'est jamais proposée comme acquise après une douleur, ni sur la base de l'amplitude.
import { state, savePaths, saveSettings } from './state.js';
import { today, diffDays } from './dates.js';
import { EX } from '../data/exercises.js';
import { verdict } from '../data/injuries.js';
import { PATH, THEMES } from '../data/paths.js';
import { levelFor } from '../data/workouts.js';
import { pref, fits, allowed, defaults, exHistory, alternatives, minutesOf, tiredMuscles } from './training.js';

const usable = (place) => (id) => EX[id] && fits(EX[id], place) && allowed(EX[id]);
const isTime = (s) => EX[s.ex].type === 'time';
const val = (h, x) => (h.mode === 'reps' ? x.reps : x.sec) || 0;
const hurt = (h) => ['legere', 'importante'].includes(h?.fb?.pain);

// ---------- Où en est-on ? ----------
export const mine = (id) => state.paths[id] || null;
export const active = () => Object.keys(state.paths).filter((id) => PATH[id] && !state.paths[id].stopped).sort((a, b) => (state.paths[b].at || 0) - (state.paths[a].at || 0));
const put = (id, patch) => savePaths({ ...state.paths, [id]: { ...state.paths[id], ...patch, at: Date.now() } });
export const startPath = (id, step = 0) => put(id, { step, since: today(), stopped: false, done: state.paths[id]?.done || {}, startedAt: state.paths[id]?.startedAt || today() });
export const goStep = (id, step) => put(id, { step, since: today(), finished: false });
export const stopPath = (id) => put(id, { stopped: true });
export function passStep(id) {
  const m = mine(id); const last = m.step >= PATH[id].steps.length - 1; const done = { ...m.done, [m.step]: today() };
  return put(id, last ? { done, finished: true, since: today() } : { done, step: m.step + 1, since: today() });
}

// Une séance compte pour l'étape : toutes les séries à l'objectif, geste maîtrisé, sans douleur ni difficulté excessive
export function hits(path, step, h) {
  const f = h.fb || {};
  return h.sets.length >= step.sets && h.sets.every((x) => val(h, x) >= step.goal) && f.pain === 'aucune' && !!f.diff && f.diff !== 'difficile'
    && (path.soft ? !!f.tech && f.tech !== 'incertaine' : f.tech === 'bonne');
}
const since = (id, i, workouts) => exHistory(PATH[id].steps[i].ex, workouts).filter((h) => h.date >= mine(id).since);

// { n, need, ready, advice: { kind, text } | null, why (objectif atteint mais non compté), tries }
export function progressOf(id, workouts) {
  const path = PATH[id]; const m = mine(id); const step = path.steps[m.step]; const tries = since(id, m.step, workouts); const last = tries[0];
  const n = new Set(tries.filter((h) => hits(path, step, h)).map((h) => h.date)).size; const need = step.days;
  let advice = null;
  if (last?.fb.pain === 'importante') advice = { kind: 'stop', text: 'Tu as signalé une douleur importante. Laisse cet exercice de côté, et demande un avis médical si elle persiste.' };
  else if (hurt(last)) advice = { kind: 'ease', text: 'Une gêne la dernière fois : reprends plus doucement, ou reviens à l’étape d’avant. On ne passe pas à la suite tant qu’elle est là.' };
  else if (n < need && tries.length > 1 && tries.slice(0, 2).every((h) => h.fb.diff === 'difficile')) advice = { kind: 'ease', text: m.step ? 'Deux séances difficiles de suite : l’étape d’avant peut t’aider à consolider.' : 'Deux séances difficiles de suite : fais moins de répétitions, ou choisis une variante plus facile.' };
  // Objectif chiffré atteint la dernière fois, mais non compté : on dit pourquoi
  const f = last?.fb || {}; const done = last && last.sets.length >= step.sets && last.sets.every((x) => val(last, x) >= step.goal);
  const why = !done || advice || hits(path, step, last) ? '' : !f.diff || !f.tech ? 'La dernière fois, l’objectif était atteint. Pour qu’il compte, note aussi la difficulté et la technique après l’exercice.'
    : f.diff === 'difficile' ? 'La dernière fois, l’objectif était atteint mais difficile. Refais-le jusqu’à ce qu’il soit confortable.' : 'La dernière fois, l’objectif était atteint. Prends encore le temps de soigner la technique.';
  return { n, need, tries, advice, why, ready: n >= need && !hurt(last), step };
}

// Dose du jour : ce qui a déjà été fait, jamais au-delà de l'objectif de l'étape
export const doseOf = (id, i, workouts) => doseFor(PATH[id].steps[i], workouts);
export function doseFor(s, workouts) { // s : { ex, from, goal }
  const h = exHistory(s.ex, workouts).find((x) => x.sets.length && x.mode === (isTime(s) ? 'time' : 'reps')); if (!h) return s.from;
  const did = Math.min(...h.sets.map((x) => val(h, x))); const plan = (isTime(s) ? h.plan?.sec : h.plan?.reps) || s.from;
  let v = h.fb.diff === 'difficile' || hurt(h) || did < plan ? Math.min(did, plan) : Math.max(did, plan);
  if (hurt(h) || diffDays(h.date, today()) > 21) v = Math.round(v * 0.8);
  return Math.max(1, Math.min(s.goal, v));
}

// ---------- Construire une séance ----------
const recent = (workouts) => { const t = today(); const s = new Set(); for (const w of workouts) if (diffDays(w.date, t) < 5) (w.ex || []).forEach((i) => s.add(i.ex)); return s; };
// Goûts et variété : l'ordre d'origine reste la base, ce qui est essentiel ne disparaît jamais
export const taste = (id) => { const p = pref(id); return (p.liked || p.fav ? -2 : 0) + (p.keep ? -2 : 0) + (p.meh ? 3 : 0) + (p.vary ? 4 : 0); };
const order = (ids, workouts) => { const r = recent(workouts); return ids.map((id, k) => [id, k + (r.has(id) && !pref(id).keep ? 3 : 0) + taste(id)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); };
const quick = (id, w) => { const d = defaults(id, 'geste'); return { ...d, sets: 1, rest: 10, restNext: 10, ...(d.mode === 'reps' ? { reps: 8, repsMax: null } : { sec: Math.min(60, EX[id].target) }), quick: true, ...(w ? { w } : {}) }; };
const work = (id, sets) => { const e = EX[id]; if (e.kind === 'mob') return { ...quick(id), restNext: 20 }; const d = defaults(id, 'geste'); return { ...d, sets, repsMax: null, restNext: 60, ...(d.mode === 'reps' ? { reps: Math.min(12, Math.max(4, e.target)) } : { sec: Math.min(40, e.target) }) }; };

export function pathSession(id, i, { minutes = 20, place = 'maison' }, workouts) {
  const path = PATH[id]; const s = path.steps[i]; const ok = usable(place); const notes = []; const e = EX[s.ex];
  let main = null; let swapped = null;
  if (ok(s.ex)) main = s.ex;
  else { const alt = alternatives(s.ex, { place }).list.find((x) => x.e.lvl <= e.lvl); swapped = alt?.e.id || null; main = swapped; }
  const dose = doseOf(id, i, workouts); const items = [];
  if (main) { const d = defaults(main, 'geste'); items.push({ ...d, sets: s.sets, repsMax: null, rest: path.soft ? 20 : 75, restNext: path.soft ? 20 : 75, ...(main === s.ex ? (isTime(s) ? { sec: dose } : { reps: dose }) : {}), main: true }); }
  if (swapped) notes.push(`« ${e.name} » n’est pas possible ici ou n’est pas indiqué pour toi en ce moment. « ${EX[swapped].name} » le remplace aujourd’hui, sans valider l’étape.`);
  if (!main) notes.push(`« ${e.name} » n’est pas possible avec ton matériel ou tes restrictions, et je n’ai pas d’équivalent fiable. Tu peux faire les exercices complémentaires, ou choisir une autre étape.`);
  if (main === s.ex && verdict(s.ex, state.profile.injuries) === 'light') notes.push('Cet exercice sollicite un peu une zone notée dans tes blessures : reste bien en dessous de ta limite.');
  const warm = path.warm.filter((x) => ok(x) && x !== main).slice(0, minutes <= 10 ? 1 : minutes <= 20 ? 2 : 3).map((x) => quick(x, 'warm'));
  const cool = path.cool.filter((x) => ok(x) && x !== main).slice(0, minutes <= 10 ? 1 : 2).map((x) => quick(x, 'cool'));
  const there = new Set([...warm, ...cool].map((x) => x.ex)); const time = () => minutesOf([...warm, ...items, ...cool]);
  for (const x of order(s.plus.filter((y) => ok(y) && y !== main && !there.has(y)), workouts)) {
    const it = work(x, 2); if (items.length && minutesOf([...warm, ...items, it, ...cool]) > minutes + 1) continue;
    items.push(it);
  }
  for (const it of items) if (!it.main && time() < minutes - 2 && it.sets < 3) { it.sets += 1; if (time() > minutes + 1) it.sets -= 1; }
  if (main && time() < minutes - 5) notes.push(`Cette étape tient en ${time()} min environ. Inutile de l’allonger : la régularité compte plus.`);
  return { items: [...warm, ...items, ...cool], notes, main, swapped, dose, tired: path.soft || !main ? [] : tiredMuscles([{ ex: main }], workouts) };
}

// Séance dédiée : on remplit le temps demandé, d'abord en variant, ensuite avec un deuxième tour
export function dedicated({ theme, minutes = 15, level = state.profile.sportLevel || 1, place = 'maison' }, workouts) {
  const t = THEMES[theme]; const ok = usable(place); const near = place === 'dehors' ? ok : usable('maison'); const can = (id) => ok(id) || near(id);
  const warm = (t.warm || []).filter(can).slice(0, minutes <= 10 ? 1 : 3).map((x) => quick(x, 'warm'));
  const cool = (t.cool || []).filter(can).slice(0, minutes <= 15 ? 1 : 3).map((x) => quick(x, 'cool'));
  const pool = order(t.pool.filter((x) => can(x) && EX[x].lvl <= level), workouts); const body = []; const time = () => minutesOf([...warm, ...body, ...cool]);
  for (const id of pool) { const it = t.work ? work(id, 2) : quick(id); if (body.length && minutesOf([...warm, ...body, it, ...cool]) > minutes) continue; body.push(it); }
  for (let turn = 0; turn < 2; turn++) for (const it of body) { if (it.sets >= 3) continue; it.sets += 1; if (time() > minutes) it.sets -= 1; }
  const rank = (i) => t.pool.indexOf(i.ex); body.sort((a, b) => rank(a) - rank(b));
  const notes = []; const real = time();
  if (real < minutes - 4) notes.push(`Avec ton niveau, ton matériel et tes restrictions, j’arrive à environ ${real} min utiles. Mieux vaut court et bien fait.`);
  return { items: [...warm, ...body, ...cool], notes };
}

// ---------- Autour d'une séance personnelle ----------
const LOWER = ['jambes', 'fessiers']; const UPPER = ['pecs', 'dos', 'epaules', 'biceps', 'triceps'];
const STRETCH = { pecs: 'wall-chest', dorsaux: 'child-pose', trapezes: 'cross-arm', deltoides: 'cross-arm', deltArr: 'cross-arm', biceps: 'wall-chest', triceps: 'side-bend', abdos: 'sphinx', obliques: 'side-bend', lombaires: 'knee-hug', fessiers: 'glute-stretch', moyen: 'glute-stretch', quadris: 'quad-stretch', ischios: 'ham-stretch', mollets: 'calf-stretch', coeur: 'calf-stretch', adducteurs: 'butterfly', flechisseurs: 'hip-flexor' };
const has = (items, l) => items.some((i) => l.includes(EX[i.ex]?.group));
export function warmupFor(items, place = 'maison') {
  const low = has(items, LOWER); const upr = has(items, UPPER); const ok = usable(place === 'dehors' ? 'dehors' : 'maison'); const there = new Set(items.map((i) => i.ex));
  const l = ['march', ...(low ? ['hip-circles', 'leg-swing', 'ankle-wall'] : []), ...(upr ? ['arm-circles', 'wall-slide', 'cat-cow'] : []), ...(!low && !upr ? ['cat-cow', 'hip-circles', 'arm-circles'] : [])];
  return l.filter((id) => ok(id) && !there.has(id)).slice(0, low && upr ? 6 : 4).map((id) => quick(id, 'warm'));
}
export function cooldownFor(items, place = 'maison') {
  const ok = usable(place === 'dehors' ? 'dehors' : 'maison'); const there = new Set(items.map((i) => i.ex));
  const l = [...new Set([...items.flatMap((i) => (EX[i.ex] && EX[i.ex].kind !== 'mob' ? EX[i.ex].prim : [])).map((m) => STRETCH[m]).filter(Boolean)])].slice(0, 3);
  return [...l, 'breathing'].filter((id) => ok(id) && !there.has(id)).map((id) => quick(id, 'cool'));
}
// Blocs à ajouter dans une séance
export const BLOCKS = {
  warm: { name: 'Échauffement', first: true, make: warmupFor },
  core: { name: 'Renforcement du tronc', ids: ['dead-bug', 'forearm-plank', 'knee-plank', 'incline-plank', 'bird-dog', 'side-plank-knee'] },
  stab: { name: 'Stabilisation', ids: ['one-leg-stand', 'bird-dog', 'ext-rotation', 'side-leg-raise', 'calf-raise', 'tandem-stand'] },
  mob: { name: 'Mobilité', first: true, ids: ['leg-swing', 'ankle-wall', 'open-book', 'wall-slide', 'hip-flexor', 'cat-cow'] },
  cool: { name: 'Étirements et retour au calme', make: cooldownFor },
};
export function blockItems(key, s, workouts = []) {
  const b = BLOCKS[key]; if (b.make) return b.make(s.items, s.place).map(({ w, ...i }) => i);
  const lvl = state.profile.sportLevel || 1; const there = new Set(s.items.map((i) => i.ex)); const ok = usable(s.place);
  return order(b.ids.filter((id) => ok(id) && !there.has(id) && EX[id].lvl <= lvl), workouts).slice(0, key === 'mob' ? 3 : 2).map((id) => work(id, 2));
}

// ---------- Niveau des séances guidées A, B, C ----------
// Il était calculé sur le nombre de séances ; il est maintenant choisi. Au premier passage, on garde le niveau atteint.
export const wkLevel = (id) => state.settings.wkLevel?.[id]?.n || 0;
export async function keepLevels(workouts) {
  if (state.settings.wkLevel) return;
  const n = (id) => ({ n: levelFor(workouts.filter((w) => w.workoutId === id).length), at: 0 });
  await saveSettings({ wkLevel: { A: n('A'), B: n('B'), C: n('C') } });
}
export const setLevel = (id, n) => saveSettings({ wkLevel: { ...state.settings.wkLevel, [id]: { n: Math.max(0, Math.min(4, n)), at: Date.now() } } });
export function levelAdvice(id, workouts) {
  const cur = state.settings.wkLevel?.[id] || { n: 0, at: 0 }; const l = workouts.filter((w) => w.workoutId === id && (w.createdAt || 0) > cur.at); const bad = (w) => w.feeling === 1 || (w.pain || []).length > 0;
  if (cur.n > 0 && l[0] && bad(l[0])) return { kind: 'down', text: 'La dernière fois était dure ou inconfortable : tu peux redescendre d’un niveau.' };
  if (cur.n < 4 && l.length >= 3 && l.slice(0, 2).every((w) => !bad(w) && w.feeling >= 2 && w.format !== 'mini') && diffDays(l[0].date, today()) <= 21) return { kind: 'up', text: 'Tes deux dernières séances se sont bien passées, sans gêne. Tu peux monter d’un niveau : 2 répétitions ou 5 secondes de plus par exercice.' };
  return null;
}
