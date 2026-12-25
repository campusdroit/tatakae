// Mode pause : des périodes d'exclusion par module, lues par les calculs. Aucune donnée passée n'est
// modifiée ni supprimée : enlever une pause rend exactement les chiffres d'avant.
// Une période : { id, mod, from, end } ; `end` est le jour de la reprise (non compris dans la pause),
// null = sans date. La reprise prévue se fait donc toute seule, même si l'app n'est pas ouverte ce jour-là.
import { state, savePauses } from './state.js';
import { today, addDays, diffDays } from './dates.js';
import { uid } from './db.js';

export const MODULES = {
  suivi: { label: 'Suivi nutritionnel', sub: 'Journal et comparaison à tes repères', icon: 'list', tone: 'sky' },
  menus: { label: 'Menus', sub: 'Préparation des repas de la semaine', icon: 'bowl', tone: 'sage' },
  courses: { label: 'Courses', sub: 'Liste et budget', icon: 'cart', tone: 'sun' },
  besoins: { label: 'Objectifs alimentaires', sub: 'Repères d’énergie et point d’étape', icon: 'target', tone: 'coral' },
  seances: { label: 'Programmes sportifs', sub: 'Séances prévues dans la semaine', icon: 'dumbbell', tone: 'coral' },
  activite: { label: 'Objectif d’activité', sub: 'Nombre de séances par semaine', icon: 'sport', tone: 'sun' },
  quotidien: { label: 'Eau, check-ins et habitudes', sub: 'Les petits objectifs du quotidien', icon: 'drop', tone: 'sky' },
};
export const MODS = Object.keys(MODULES);

const covers = (p, d) => p.from <= d && (!p.end || d < p.end);
export const paused = (mod, d = today()) => state.pauses.some((p) => p.mod === mod && covers(p, d));
export const anyPaused = (mods, d = today()) => mods.some((m) => paused(m, d));
// Jours de `from` à `to` compris où l'un des modules est en pause
export function pausedDays(mods, from, to) {
  if (!state.pauses.some((p) => mods.includes(p.mod) && p.from <= to && (!p.end || p.end > from))) return 0;
  let n = 0; for (let d = from; d <= to; d = addDays(d, 1)) if (anyPaused(mods, d)) n++;
  return n;
}

const order = (mods) => MODS.filter((m) => mods.includes(m));
const isOpen = (p, t) => !p.end || p.end > t;
// La pause en cours ou à venir : { mods, from, end, on } ou null
export function current(t = today()) {
  const l = state.pauses.filter((p) => isOpen(p, t)); if (!l.length) return null;
  const from = l.map((p) => p.from).sort()[0];
  return { mods: order(l.map((p) => p.mod)), from, end: l.some((p) => !p.end) ? null : l.map((p) => p.end).sort().at(-1), on: from <= t };
}
export function pastPauses(t = today()) {
  const g = {}; for (const p of state.pauses) if (!isOpen(p, t)) (g[`${p.from}|${p.end}`] ||= []).push(p);
  return Object.entries(g).map(([key, l]) => ({ key, from: l[0].from, end: l[0].end, mods: order(l.map((p) => p.mod)), seen: l.every((p) => p.seen) })).sort((a, b) => b.end.localeCompare(a.end));
}
// Pause terminée depuis peu, dont la reprise n'a pas encore été vue
export const justEnded = (t = today()) => (current(t)?.on ? null : pastPauses(t).find((p) => !p.seen && diffDays(p.end, t) < 7) || null);

// Commencer, prévoir ou modifier. Un module retiré reprend aujourd'hui, un module ajouté commence aujourd'hui.
export async function setPause({ mods, from, end }, t = today()) {
  const cur = current(t); const out = []; const kept = new Set();
  for (const p of state.pauses) {
    if (!isOpen(p, t)) out.push(p);
    else if (mods.includes(p.mod)) { kept.add(p.mod); out.push({ ...p, from: from === cur.from ? p.from : from, end }); }
    else if (p.from < t) out.push({ ...p, end: t, seen: true });
  }
  const start = cur?.on && from === cur.from ? t : from;
  for (const mod of mods) if (!kept.has(mod)) out.push({ id: uid(), mod, from: start, end, ...(end && end <= t ? { seen: true } : {}) });
  await savePauses(out);
}
// Reprendre maintenant, tout ou un seul module. Rien n'est gardé d'une pause annulée le jour même.
export async function resume(mod = null, t = today()) {
  const part = mod && current(t)?.mods.length > 1;
  await savePauses(state.pauses.flatMap((p) => (!isOpen(p, t) || (mod && p.mod !== mod) ? [p] : p.from >= t ? [] : [{ ...p, end: t, ...(part ? { seen: true } : {}) }])));
}
const same = (key) => (p) => `${p.from}|${p.end}` === key;
export const seenPause = (key) => savePauses(state.pauses.map((p) => (same(key)(p) ? { ...p, seen: true } : p)));
export const extend = (key) => savePauses(state.pauses.map((p) => (same(key)(p) ? { ...p, end: null } : p)));
export const forget = (key) => savePauses(state.pauses.filter((p) => !same(key)(p)));
