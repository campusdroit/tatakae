// Calisthénie : ce qui est acquis, prérequis, niveau par capacité, séances adaptées, objectifs, progrès.
// Rien n'est stocké en double : tout se calcule depuis l'historique commun. `state.calis` ne garde que
// ce que la personne a déclaré (tests) et ses objectifs.
// Règles à ne pas assouplir :
//  - « acquis » = réussi deux jours différents, technique bonne, sans douleur ni difficulté excessive ;
//    une déclaration compte aussi, mais reste affichée comme telle ;
//  - une douleur récente suspend l'acquis ; le temps passé ne donne jamais un niveau ;
//  - un exercice technique dont les prérequis manquent n'est jamais proposé, et le dire suffit : rien n'est interdit.
import { state, saveCalis } from './state.js';
import { today, diffDays } from './dates.js';
import { uid } from './db.js';
import { EX } from '../data/exercises.js';
import { REQ } from '../data/calis.js';
import { LADDERS } from '../data/moves.js';
import { PATH } from '../data/paths.js';
import { FAMILIES, FIGURES, PILLARS, TRACKS, AIMS } from '../data/calis-figures.js';
import { exHistory, fits, allowed, defaults, minutesOf, tiredMuscles, muscles } from './training.js';
import { hits, doseFor, warmupFor, cooldownFor, mine } from './coaching.js';

export const isTime = (id) => EX[id].type === 'time';
export const amount = (id, n) => (isTime(id) ? `${n} s` : `${n} ${n > 1 ? 'répétitions' : 'répétition'}`);
export const reqText = ([id, sets, n]) => `${sets} × ${amount(id, n)}`;
const PAIN_DAYS = 21;

// ---------- Historique, relu une seule fois par liste de séances ----------
const memo = new WeakMap();
export function hist(id, workouts) {
  let m = memo.get(workouts); if (!m) memo.set(workouts, (m = new Map()));
  if (!m.has(id)) m.set(id, exHistory(id, workouts)); return m.get(id);
}
const hurt = (h) => ['legere', 'importante'].includes(h?.fb?.pain);
export const painful = (id, workouts) => { const h = hist(id, workouts)[0]; return hurt(h) && diffDays(h.date, today()) <= PAIN_DAYS; };
const good = (id, sets, n, workouts) => new Set(hist(id, workouts).filter((h) => hits({}, { sets, goal: n }, h)).map((h) => h.date)).size;
const test = (id) => state.calis.tests?.[id] || null;
const seen = (id, sets, n, workouts) => good(id, sets, n, workouts) >= 2;
const said = (id, sets, n) => { const t = test(id); return !!t && t.sets >= sets && t.n >= n; };
// Une variante plus exigeante, réussie proprement, vaut pour les plus faciles du même geste
const harder = (id) => [...new Set(LADDERS.filter((l) => l.includes(id)).flatMap((l) => l.slice(l.indexOf(id) + 1)))];
const solid = (id) => [2, Math.max(1, Math.ceil(EX[id].target * 0.6))];

// Un repère [exercice, séries, nombre] est-il acquis ? { ok, by: seance | test | variante, days, pain }
export function met([id, sets, n], workouts) {
  if (painful(id, workouts)) return { ok: false, pain: true, days: 0 };
  const days = good(id, sets, n, workouts); if (days >= 2) return { ok: true, by: 'seance', days };
  if (said(id, sets, n)) return { ok: true, by: 'test', days };
  if (harder(id).some((x) => { const [s, k] = solid(x); return !painful(x, workouts) && (seen(x, s, k, workouts) || said(x, s, k)); })) return { ok: true, by: 'variante', days };
  return { ok: false, days };
}
export const missing = (id, workouts) => (REQ[id] || []).filter((r) => !met(r, workouts).ok);
export const ready = (id, workouts) => !missing(id, workouts).length;

// Seuil « maîtrisé » d'un exercice : ce que demande la suite, sinon trois séries de son repère habituel
const MASTER = {};
for (const [id, s, n] of Object.values(REQ).flat()) if (!MASTER[id] || n > MASTER[id][2]) MASTER[id] = [id, s, n];
export const master = (id) => MASTER[id] || [id, 3, EX[id].target];
export const mastered = (id, workouts) => met(master(id), workouts);

// État d'un exercice : acquis, en cours, prêt, ou à préparer
export function status(id, workouts) {
  if (painful(id, workouts)) return 'pause';
  if (mastered(id, workouts).ok) return 'ok';
  if (hist(id, workouts).some((h) => h.sets.length)) return 'cours';
  return ready(id, workouts) ? 'pret' : 'verrou';
}
export const STATUS = { ok: ['Acquis', 'sage'], cours: ['En cours', 'sun'], pret: ['Accessible', ''], verrou: ['À préparer', ''], pause: ['Gêne récente', 'coral'] };

// ---------- Tests déclarés ----------
export const setTest = (id, yes, [, sets, n] = master(id)) => saveCalis({ tests: { ...state.calis.tests, [id]: { sets, n: yes ? n : 0, at: Date.now() } } });
// Prochaine question de « Faire le point » pour une capacité : on s'arrête au premier « pas encore »
export function nextAsk(p, workouts) {
  for (const id of p.ask) {
    if (!both(id) || painful(id, workouts)) continue;
    if (mastered(id, workouts).ok) continue;
    return ready(id, workouts) && !(test(id) && test(id).n === 0) ? id : null;
  }
  return null;
}
export const clearNo = () => saveCalis({ tests: Object.fromEntries(Object.entries(state.calis.tests || {}).filter(([, t]) => t.n > 0)) });

// ---------- Niveau : par capacité, puis général ----------
const usable = (id, place) => !!EX[id] && fits(EX[id], place) && allowed(EX[id]);
const both = (id) => allowed(EX[id]) && (fits(EX[id], 'maison') || !!(state.calis.gym && fits(EX[id], 'salle')));
export function pillar(p, workouts) {
  const all = [...p.mid, ...p.top]; const known = (id) => !!test(id) || hist(id, workouts).some((h) => h.sets.length);
  const can = all.filter(([id]) => allowed(EX[id]));
  // Pas de barre, ou zone à protéger : la capacité est mise à part, jamais comptée contre la personne
  const off = !can.length ? 'soin' : p.bar && !all.some(([id]) => known(id)) && !can.some(([id]) => both(id)) ? 'barre' : null;
  const has = (l) => l.map((r) => [r, met(r, workouts)]).find(([, m]) => m.ok) || null;
  const top = has(p.top); const mid = top || has(p.mid); const lvl = top ? 2 : mid ? 1 : 0; const by = (top || mid)?.[1].by || null;
  // Ce qui ferait passer au niveau suivant : le repère le plus proche, faisable d'abord
  const goals = lvl === 2 ? [] : (lvl === 1 ? p.top : p.mid).filter(([id]) => allowed(EX[id])); const next = goals.find(([id]) => both(id) && ready(id, workouts)) || goals.find(([id]) => both(id)) || goals[0] || null;
  const started = known(p.ask[0]) || all.some(([id]) => known(id)) || p.ask.some(known);
  return { id: p.id, name: p.name, lvl, off, by, proof: (top || mid)?.[0] || null, next, options: goals, started };
}
export function levels(workouts) {
  const l = PILLARS.map((p) => pillar(p, workouts)); const on = l.filter((x) => !x.off); const started = on.some((x) => x.started);
  const need = Math.max(1, on.length - 1); const at = (k) => on.filter((x) => x.lvl >= k).length; // une capacité peut rester en retrait
  const lvl = on.length < 3 ? null : at(2) >= need ? 2 : at(1) >= need ? 1 : 0;
  return { list: l, lvl, started, need, have: lvl === 2 ? need : at((lvl || 0) + 1), left: lvl === 2 || lvl == null ? [] : on.filter((x) => x.lvl < lvl + 1) };
}

// ---------- Figures ----------
export const figureInfo = (id, workouts) => { const f = PATH[id]; const lack = f.req.filter((r) => !met(r, workouts).ok); const m = mine(id); return { f, m, on: !!m && !m.stopped && !m.finished, done: !!m?.finished, lack, open: !lack.length }; };
// Étape la plus haute où l'on peut se placer : la suivante attend les prérequis de son exercice
export function reach(id, workouts) { const s = PATH[id].steps; let k = 0; while (k < s.length - 1 && ready(s[k + 1].ex, workouts) && met([s[k].ex, s[k].sets, s[k].goal], workouts).ok) k += 1; return k; }
export const familyOf = (id) => FAMILIES.find((f) => f.ids.includes(id)) || null;
export const inModule = (id) => !!familyOf(id);
export const figureOf = (id) => FIGURES.find((f) => f.steps.some((s) => s.ex === id)) || null;

// ---------- Séances ----------
// L'échelon de travail : le plus haut accessible qui n'est pas encore acquis ; sinon le dernier acquis
export function rung(track, workouts, place = 'maison', easier = false) {
  const l = TRACKS[track].filter((id) => usable(id, place) && !painful(id, workouts)); let pick = null; let prev = null;
  for (const id of l) { if (!ready(id, workouts)) break; prev = pick; pick = id; if (!mastered(id, workouts).ok) break; }
  return easier && prev ? prev : pick;
}
const step = (id) => { const [, sets, n] = master(id); return { ex: id, sets, from: Math.max(1, Math.ceil(n * 0.6)), goal: n }; };
export const restFor = (id) => (EX[id].kind === 'mob' ? 15 : EX[id].int >= 3 ? 90 : EX[id].int === 2 ? 60 : 45);
export function itemFor(id, workouts, { sets = null, long = false } = {}) {
  const s = step(id); const d = defaults(id, 'geste'); if (d.mode === 'cardio') return d;
  const n = EX[id].kind === 'mob' ? EX[id].target : long ? Math.round(s.goal * 1.2) : doseFor(s, workouts); const rest = long ? 40 : restFor(id);
  return { ...d, sets: sets || (EX[id].kind === 'mob' ? 1 : s.sets), rest, restNext: rest, repsMax: null, ...(isTime(id) ? { sec: Math.min(long ? 60 : 90, n) } : { reps: n }) };
}
export function build({ aim = 'complet', minutes = 20, place = 'maison' }, workouts) {
  const a = AIMS[aim]; const notes = []; const ids = [];
  for (const t of a.tracks) { const id = rung(t, workouts, place, a.long); if (id && !ids.includes(id)) ids.push(id); }
  if (!ids.length) return { items: [], notes: ['Aucun exercice possible ici avec ton matériel et tes restrictions.'] };
  const body = []; const hands = (l) => l.some((i) => ['support', 'inversion', 'dip'].includes(EX[i.ex].pat) && i.ex !== 'wrist-prep');
  const wrap = (l) => { const w = warmupFor(l, place).slice(0, minutes <= 10 ? 1 : minutes <= 20 ? 3 : 5); const p = hands(l) && usable('wrist-prep', place) && !l.some((i) => i.ex === 'wrist-prep') ? [{ ...itemFor('wrist-prep', workouts), w: 'warm', quick: true }] : []; return [...p, ...w, ...l, ...cooldownFor(l, place).slice(0, minutes <= 15 ? 1 : 2)]; };
  for (const id of ids) { const it = itemFor(id, workouts, { sets: 2, long: a.long }); if (EX[id].kind === 'mob') it.sets = 1; if (body.length && minutesOf(wrap([...body, it])) > minutes + 1) continue; body.push(it); }
  for (const it of body) if (EX[it.ex].kind !== 'mob') { it.sets = 3; if (minutesOf(wrap(body)) > minutes) it.sets = 2; }
  const items = wrap(body); const real = minutesOf(items);
  if (real < minutes - 4) notes.push(`J’arrive à environ ${real} min utiles avec ton matériel et ton niveau actuel. Inutile de rallonger.`);
  if (aim !== 'bas' && a.tracks.includes('tirer') && !(state.profile.equipment || []).includes('traction') && place === 'maison') notes.push('Sans barre, le dos travaille au sol. C’est utile, mais cela ne remplace pas une traction.');
  const tired = tiredMuscles(body, workouts); if (tired.length) notes.push(`Déjà travaillés il y a moins de 48 h : ${muscles(tired).toLowerCase()}. Attends plutôt demain.`);
  return { items, notes, body };
}
// Exercices choisis un par un : dose calculée, échauffement ajouté
export const compose = (ids, place, workouts) => { const l = ids.map((id) => itemFor(id, workouts)); return [...warmupFor(l, place).slice(0, 3).map(({ w, ...i }) => i), ...l]; };

// ---------- Séances précédentes ----------
export const isCalis = (w) => w.kind === 'custom' && (w.cat === 'calis' || String(w.path?.id || '').startsWith('cal-'));
export const past = (workouts) => workouts.filter(isCalis);
export const redo = (w) => (w.ex || []).filter((i) => EX[i.ex]).map((i) => { const d = defaults(i.ex, 'geste'); const p = i.plan || {}; return { ...d, sets: p.sets || Math.max(1, i.sets.length), ...(d.mode === 'reps' ? { reps: p.reps || d.reps, repsMax: null, kg: p.kg || null } : { sec: p.sec || d.sec }), ...(i.w ? { w: i.w, quick: true } : {}) }; });

// ---------- Objectifs personnels ----------
export const goals = () => (state.calis.goals || []).filter((g) => !g.off && EX[g.ex]);
export const addGoal = (ex, n) => saveCalis({ goals: [...(state.calis.goals || []), { id: uid(), ex, n, from: today(), at: Date.now() }] });
export const dropGoal = (id) => saveCalis({ goals: (state.calis.goals || []).map((g) => (g.id === id ? { ...g, off: true, at: Date.now() } : g)) });
const value = (h, x) => (h.mode === 'reps' ? x.reps : x.sec) || 0;
// Meilleure série propre : sans douleur, technique non incertaine
export const best = (id, workouts, from = '') => Math.max(0, ...hist(id, workouts).filter((h) => h.date >= from && !hurt(h) && h.fb?.tech !== 'incertaine').flatMap((h) => h.sets.map((x) => value(h, x))));
export const goalState = (g, workouts) => { const b = best(g.ex, workouts); return { best: b, done: b >= g.n, pct: Math.min(1, b / g.n) }; };

// ---------- Progrès ----------
export function progress(workouts) {
  const ids = FAMILIES.flatMap((f) => f.ids); const tried = ids.filter((id) => hist(id, workouts).some((h) => h.sets.length)); const ok = ids.filter((id) => mastered(id, workouts).ok);
  const month = past(workouts).filter((w) => diffDays(w.date, today()) < 30);
  const points = (id) => [...hist(id, workouts)].reverse().filter((h) => h.sets.length).map((h) => ({ x: h.date, y: Math.max(...h.sets.map((x) => value(h, x))) }));
  return { ids, tried, ok, month: month.length, minutes: month.reduce((t, w) => t + (w.minutes || 0), 0), points };
}
// Doses indicatives d'une fiche, selon l'aisance. Repères généraux, jamais imposés.
export function doses(id) {
  const e = EX[id]; if (e.kind === 'mob' || e.kind === 'cardio' || e.custom) return []; const u = isTime(id) ? ' s' : ''; const [, , n] = master(id); const low = Math.max(1, Math.round(n * 0.5));
  return [['Pour découvrir', `2 × ${low}${u}`, restFor(id) + 15], ['Pour consolider', `3 × ${n}${u}`, restFor(id)], ['Très à l’aise', `4 × ${n}${u}`, restFor(id)]];
}
