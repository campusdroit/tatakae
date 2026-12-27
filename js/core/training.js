// Moteur d'entraînement : préférences et restrictions, alternatives, progression,
// récupération, proposition et transformation de séances. Tout est calculé ici,
// sans réseau. Aucune charge n'est inventée ni augmentée sans validation.
import { state } from './state.js';
import { today, diffDays, shortDate } from './dates.js';
import { uid } from './db.js';
import { EX } from '../data/exercises.js';
import { MUSCLES, GEAR, PATTERNS, DIFF } from '../data/library.js';
import { verdict, loadOf, activeInjuries, injuryName } from '../data/injuries.js';
import { LADDERS } from '../data/moves.js';
import { fmtNum } from './ui.js';
import { dedicated, taste } from './coaching.js';
import { ready } from './calis.js';

export const pref = (id) => state.exPrefs[id] || {};
export const isBlocked = (e) => (state.profile.blockedPatterns || []).includes(e.pat);
export const isAvoided = (e) => !!(pref(e.id).avoid || pref(e.id).unable || isBlocked(e));
export const LOADED = ['haltères', 'barre', 'machine', 'poulie'];
export const isLoaded = (e) => e.gear.some((g) => LOADED.includes(g));
export const isCardio = (e) => e.kind === 'cardio' && e.target >= 300;
export const muscles = (l) => l.map((m) => MUSCLES[m]).join(', ');
export const gearText = (e) => e.gear.map((g) => GEAR[g]).join(', ');
export const kgText = (kg) => `${fmtNum(kg, 1)} kg`;
const mainGear = (e) => e.gear.find((g) => LOADED.includes(g) || g === 'élastiques' || g === 'cardio') || 'corps';

// ---------- Faisable ici ? ----------
export function fits(e, place) {
  if (pref(e.id).nogear) return false;
  if (place === 'salle') return true;
  const own = new Set(['corps', 'tapis', ...(state.profile.equipment || [])]);
  if (place === 'dehors') return e.gear.every((g) => ['corps', 'tapis', 'élastiques'].includes(g) && own.has(g));
  return e.id !== 'brisk-walk' && e.gear.every((g) => own.has(g));
}
export const allowed = (e) => !isAvoided(e) && verdict(e.id, state.profile.injuries) !== 'no';
export function whyNot(e) {
  if (pref(e.id).avoid) return 'Marqué « à éviter »';
  if (pref(e.id).unable) return 'Marqué « pas pour moi en ce moment »';
  if (isBlocked(e)) return `Mouvement désactivé : ${PATTERNS[e.pat][0].toLowerCase()}`;
  const hit = activeInjuries(state.profile.injuries).filter((i) => loadOf(e.id)[i.zone]);
  if (verdict(e.id, state.profile.injuries) === 'no') return `Sollicite une zone à protéger : ${hit.map(injuryName).join(', ').toLowerCase()}`;
  return '';
}

// ---------- Historique d'un exercice (du plus récent au plus ancien) ----------
export function exHistory(id, workouts) {
  const out = [];
  for (const w of workouts) {
    if (w.kind === 'custom') {
      for (const i of w.ex || []) if (i.ex === id && (i.sets.length || ['legere', 'importante'].includes(i.fb?.pain))) out.push({ date: w.date, place: w.place, title: w.title, sets: i.sets, plan: i.plan, fb: i.fb || {}, mode: i.mode });
    } else if (w.results) {
      const r = w.results.filter((s) => s.exId === id && !s.skipped);
      const mode = EX[id]?.type === 'time' ? 'time' : 'reps';
      if (r.length) out.push({ date: w.date, title: w.title, mode, sets: r.map((s) => (mode === 'time' ? { sec: s.done } : { reps: s.done })), plan: { sets: r.length, reps: r[0].target, sec: r[0].target }, fb: { pain: (w.pain || []).some((p) => p.exId === id) ? 'legere' : null } });
    }
  }
  return out;
}
export const topKg = (h) => Math.max(0, ...h.sets.map((s) => s.kg || 0)) || null;
export function setsText(h) {
  if (!h.sets.length) return 'arrêté à cause d’une gêne';
  const v = h.sets.map((s) => (h.mode === 'cardio' ? `${fmtNum((s.sec || 0) / 60, 1)} min` : h.mode === 'time' ? `${s.sec} s` : `${s.reps}`));
  const same = v.every((a) => a === v[0]); const kgs = h.sets.map((s) => s.kg || 0); const kgSame = kgs.every((k) => k === kgs[0]);
  if (h.mode === 'reps' && !kgSame) return h.sets.map((s) => `${s.reps}${s.kg ? ` × ${kgText(s.kg)}` : ''}`).join(', ');
  return `${same && v.length > 1 ? `${v.length} × ${v[0]}` : `${v.join(', ')}${h.mode === 'reps' ? ' rép.' : ''}`}${kgs[0] ? ` à ${kgText(kgs[0])}` : ''}`;
}
export const volume = (sets) => sets.reduce((t, s) => t + (s.kg && s.reps ? s.kg * s.reps : 0), 0);

// ---------- Progression ----------
// Haltères possédés (poids d'un haltère, en kg) : à la maison, on ne suggère que ce qui existe
export function ownedKg(p = state.profile) {
  if (Array.isArray(p.dumbbells)) return p.dumbbells;
  return [...new Set((String(p.dumbbellKg || '').match(/\d+(?:[.,]\d+)?/g) || []).map((n) => Number(n.replace(',', '.'))).filter((n) => n > 0 && n <= 100))].sort((a, b) => a - b);
}
export const homeSet = (e, place) => (mainGear(e) === 'haltères' && place !== 'salle' && ownedKg().length ? ownedKg() : null);
// Charge suivante (sens 1) ou précédente (−1) ; null : rien de plus lourd ou de plus léger sous la main
export function nudge(e, kg, dir, place = 'maison') {
  const own = homeSet(e, place); const st = step(e);
  if (!own) return Math.max(0, (kg || 0) + st * dir) || null;
  return (dir > 0 ? own.find((k) => k > (kg || 0)) : [...own].reverse().find((k) => k < (kg || 0))) ?? null;
}
// Variante du même geste, plus facile ou plus difficile, faisable et autorisée
// `can` : condition de plus, par exemple les prérequis d'un exercice technique
export function variant(id, dir, place = 'maison', can = () => true) {
  for (const l of LADDERS) { const k = l.indexOf(id); if (k < 0) continue; for (let j = k + dir; j >= 0 && j < l.length; j += dir) if (fits(EX[l[j]], place) && allowed(EX[l[j]]) && can(l[j])) return l[j]; }
  return null;
}
export const step = (e) => (mainGear(e) === 'haltères' ? 1 : 2.5);
const round = (kg, st) => Math.max(st, Math.round(kg / st) * st);
const goodSets = (h) => { const want = h.mode === 'reps' ? h.plan?.reps : h.plan?.sec; return h.sets.length >= (h.plan?.sets || 1) && h.sets.every((s) => (h.mode === 'reps' ? s.reps : s.sec) >= (want || 0)); };

// Renvoie { kind: up|keep|down|stop|first, patch?, text, why } — jamais appliqué sans accord.
// `variant` : exercice à proposer à la place. `place` : lieu de la séance, sinon celui de la dernière fois.
export function suggest(item, workouts, where = null) {
  const e = EX[item.ex]; if (!e) return null;
  const hist = exHistory(item.ex, workouts); const h = hist[0];
  if (!h) return { kind: 'first', text: isLoaded(e) && item.mode === 'reps' ? 'Première fois : choisis une charge avec laquelle tu ferais facilement 4 à 5 répétitions de plus que prévu.' : 'Première fois : concentre-toi sur le geste, sans chercher la performance.', why: isLoaded(e) && item.mode === 'reps' ? 'Aucune donnée précédente, donc aucune charge proposée.' : '' };
  const fb = h.fb || {}; const kg = topKg(h); const place = where || h.place || 'maison'; const own = homeSet(e, place); const next = kg && own ? own.find((k) => k > kg) ?? null : kg ? kg + step(e) : null; const st = next ? next - kg : step(e); const gap = diffDays(h.date, today());
  const assisted = item.ex === 'assisted-pullup'; const u = (n) => (item.mode === 'reps' ? `${n} répétitions` : item.mode === 'cardio' ? `${fmtNum(n / 60, 1)} min` : `${n} s`);
  const less = own && kg ? [...own].reverse().find((k) => k < kg) : null; // rien de plus léger : on garde la charge et on retire une série
  const lighter = kg && own ? (less ? { kg: less } : null) : kg && !assisted ? { kg: round(kg * 0.9, st) >= kg ? Math.max(0, kg - st) || null : round(kg * 0.9, st) } : null;
  if (fb.pain === 'importante') return { kind: 'stop', text: 'Ne reprends pas cet exercice pour l’instant : remplace-le.', why: `Douleur importante signalée le ${shortDate(h.date)} : demande un avis médical si elle persiste.` };
  if (fb.pain === 'legere') return { kind: 'down', patch: { ...(lighter || {}), sets: Math.max(1, item.sets - 1) }, text: `${lighter?.kg ? `Allège à ${kgText(lighter.kg)}` : 'Garde le même niveau'} avec une série de moins.`, why: `Gêne signalée le ${shortDate(h.date)} : pas de progression tant qu’elle est là.` };
  if (verdict(item.ex, state.profile.injuries) !== 'ok') return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}.`, why: 'Cette zone est notée dans tes blessures : pas de progression proposée.' };
  if (gap > 21) return { kind: 'down', patch: lighter, text: lighter?.kg ? `Reprends à ${kgText(lighter.kg)}.` : 'Reprends en douceur, au même niveau ou un peu moins.', why: `Dernière fois il y a ${gap} jours : on repart un peu plus léger.` };
  if (fb.tech === 'incertaine') return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'} et soigne le geste.`, why: 'Technique incertaine la dernière fois. Revois la démonstration, ou demande à un coach de te regarder.' };
  const done = goodSets(h); const prev = hist[1];
  if (fb.diff === 'difficile' || !done) {
    const again = prev && (prev.fb?.diff === 'difficile' || !goodSets(prev));
    if (again) return { kind: 'down', patch: { ...(lighter || {}), sets: Math.max(2, item.sets - (lighter?.kg ? 0 : 1)) }, variant: lighter?.kg ? null : variant(item.ex, -1, place), text: lighter?.kg ? `Descends à ${kgText(lighter.kg)}.` : 'Retire une série.', why: 'Deux séances difficiles de suite.' };
    return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}.`, why: done ? 'C’était difficile la dernière fois.' : 'Toutes les séries n’étaient pas complètes la dernière fois.' };
  }
  if (fb.tech !== 'bonne' || !fb.diff) return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}.`, why: fb.diff ? 'Technique encore à améliorer.' : 'Pas de ressenti noté la dernière fois.' };
  if (h.plan?.short) return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}.`, why: 'La dernière fois était une version courte : on attend une séance complète avant de progresser.' };
  if (gap < 2) return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}.`, why: 'Moins de 48 h depuis la dernière fois : le muscle récupère encore.' };
  // Progression : tout est réussi, technique bonne, sans douleur
  const beginner = (state.profile.sportLevel || 1) === 1;
  const easy = fb.diff === 'facile'; const twice = prev && !prev.plan?.short && goodSets(prev) && prev.fb?.tech === 'bonne' && prev.fb?.pain === 'aucune' && topKg(prev) === kg;
  if (!(easy && (!beginner || twice)) && !(fb.diff === 'moderee' && twice)) return { kind: 'keep', patch: kg ? { kg } : null, text: `Garde ${kg ? kgText(kg) : 'le même niveau'}, puis on augmentera.`, why: 'Une deuxième séance réussie avec une bonne technique, et tu pourras progresser.' };
  const why = `Toutes les séries réussies${twice ? ' deux fois' : ''}, technique bonne, ressenti ${easy ? 'facile' : 'modéré'}.`;
  if (assisted && kg) return { kind: 'up', patch: { kg: Math.max(0, kg - st) }, text: `Tu peux essayer ${kgText(Math.max(0, kg - st))} d’assistance.`, why };
  if (kg && item.mode === 'reps') {
    if (!next) return item.reps < 20 ? { kind: 'up', patch: { kg, reps: item.reps + 1 }, text: `Garde ${kgText(kg)} et vise ${item.reps + 1} répétitions.`, why: `${why} C’est ton haltère le plus lourd.` } : { kind: 'keep', patch: { kg }, text: `Garde ${kgText(kg)} et ralentis la descente.`, why: `C’est ton haltère le plus lourd. ${e.harder}` };
    if (st / kg > 0.1 && item.reps < (h.plan?.reps || item.reps) + 1 && item.reps < 15) return { kind: 'up', patch: { kg, reps: item.reps + 1 }, text: `Garde ${kgText(kg)} et vise ${item.reps + 1} répétitions.`, why: `${why} Le cran suivant serait trop grand (plus de 10 %).` };
    const back = item.reps > 12; // charge plus lourde : on repart avec moins de répétitions
    return { kind: 'up', patch: back ? { kg: next, reps: 10 } : { kg: next }, text: `Tu peux essayer ${kgText(next)}${back ? ', en revenant à 10 répétitions' : ''}.`, why };
  }
  const cur = item.mode === 'reps' ? item.reps : item.sec; const max = item.mode === 'reps' ? 20 : item.mode === 'cardio' ? 2700 : 60; const add = item.mode === 'reps' ? 2 : item.mode === 'cardio' ? 120 : 5;
  const up1 = cur >= Math.min(max, item.mode === 'reps' ? 15 : max) ? variant(item.ex, 1, place, (id) => !EX[id].tech || ready(id, workouts)) : null;
  if (up1 && EX[up1].kind !== 'mob') return { kind: 'up', patch: null, variant: up1, text: `Tu peux essayer « ${EX[up1].name} », avec moins de répétitions.`, why };
  if (cur >= max) return { kind: 'keep', text: 'Passe à la version plus difficile plutôt que d’allonger.', why: e.harder || why };
  return { kind: 'up', patch: item.mode === 'reps' ? { reps: cur + add } : { sec: cur + add }, text: `Tu peux viser ${u(cur + add)}.`, why };
}

// ---------- Paramètres conseillés ----------
export const GOALS = {
  geste: { label: 'Apprendre les gestes', sets: 2, reps: [10, 12], rest: 75, hint: 'Peu de séries, charges légères, temps de repos confortable.' },
  tonifier: { label: 'Me tonifier', sets: 3, reps: [10, 12], rest: 60, hint: 'Le meilleur compromis pour la silhouette.' },
  force: { label: 'Gagner en force', sets: 4, reps: [6, 8], rest: 120, hint: 'Charges plus lourdes, technique déjà solide.' },
  endurance: { label: 'Endurance musculaire', sets: 3, reps: [15, 18], rest: 40, hint: 'Charges légères, séries longues.' },
};
export function defaults(id, goal = 'tonifier') {
  const e = EX[id]; const beginner = (state.profile.sportLevel || 1) === 1;
  const g = GOALS[goal === 'force' && beginner ? 'tonifier' : goal] || GOALS.tonifier;
  const base = { uid: uid(), ex: id, kg: null, note: '' };
  if (isCardio(e)) return { ...base, mode: 'cardio', sets: 1, sec: e.target, rest: 0, restNext: 60 };
  if (e.type === 'time') return { ...base, mode: 'time', sets: e.kind === 'mob' ? 1 : Math.min(3, g.sets), sec: e.target, rest: e.kind === 'mob' ? 15 : 45, restNext: e.kind === 'mob' ? 15 : 60 };
  const light = !isLoaded(e); const iso = e.kind === 'iso';
  const [lo, hi] = light && goal !== 'endurance' ? [Math.max(g.reps[0], Math.min(15, e.target)), Math.max(g.reps[1], Math.min(15, e.target))] : g.reps;
  return { ...base, mode: 'reps', sets: e.kind === 'mob' ? 1 : g.sets, reps: lo, repsMax: hi, rest: iso ? Math.max(40, g.rest - 15) : g.rest, restNext: 90 };
}
export function lastKg(id, workouts) {
  const h = exHistory(id, workouts).find((x) => topKg(x)); return h ? { kg: topKg(h), date: h.date } : null;
}
export function paramText(i) {
  if (i.mode === 'cardio') return `${i.sets > 1 ? `${i.sets} × ` : ''}${fmtNum(i.sec / 60, 1)} min`;
  const n = i.mode === 'time' ? `${i.sec} s` : `${i.reps}${i.repsMax > i.reps ? `–${i.repsMax}` : ''}`;
  return `${i.sets} × ${n}${i.kg ? ` à ${kgText(i.kg)}` : ''}`;
}
export function minutesOf(items) {
  // Dans un superset, un seul repos par tour, celui du dernier exercice ; une série d'échauffement compte environ une minute
  const inside = (k) => !!items[k].ss && items[k + 1]?.ss === items[k].ss;
  const s = items.reduce((t, i, k) => t + i.sets * (i.mode === 'reps' ? i.reps * 3.5 + 10 : i.sec + 8) + (inside(k) ? 0 : (i.sets - 1) * i.rest + (i.restNext || 0)) + (i.mode === 'reps' ? (i.ramp || 0) * 60 : 0), 0);
  return Math.max(1, Math.round(s / 60));
}

// ---------- Version courte ----------
// Durée proposée : seulement ce qui fait vraiment gagner du temps
export const shortTimes = (items) => [10, 15, 20, 30, 45].filter((m) => m <= minutesOf(items) - 4);
// Durée affichée : sans le repos qui suit le dernier exercice
export const shortMin = (items) => minutesOf(items.map((i, k) => (k === items.length - 1 ? { ...i, restNext: 0 } : i)));
// Garde les exercices principaux (polyarticulaires, puis un muscle pas encore couvert) dans leur ordre.
// On retire des séries et des exercices ; jamais le repos, les répétitions ni la charge. Le modèle n'est pas modifié.
export function shorten(items, minutes, cat = null) {
  const all = items.filter((i) => EX[i.ex]); const fits = (l) => l.reduce((t, i) => t + raw(i), 0) - (l.at(-1)?.restNext || 0) <= minutes * 60;
  const raw = (i) => i.sets * (i.mode === 'reps' ? i.reps * 3.5 + 10 : i.sec + 8) + (i.sets - 1) * i.rest + (i.restNext || 0);
  const base = (e) => (cat === 'mobilite' || cat === 'cardio' ? (e.group === cat ? 4 : 1) : { poly: 3, gainage: 2, iso: 1, cardio: 1, mob: 0 }[e.kind] ?? 1);
  const inOrder = (m) => all.filter((i) => m.has(i.uid)).map((i) => m.get(i.uid));
  const least = (i) => { // le minimum utile : deux séries, ou cinq minutes de cardio
    if (i.mode === 'cardio') return { ...i, sets: 1, sec: Math.min(i.sec, 300) };
    return { ...i, sets: Math.min(i.sets, 2) };
  };
  const kept = new Map(); const rank = []; const seen = new Set(); const todo = [...all];
  while (todo.length) {
    const score = (i) => base(EX[i.ex]) + (EX[i.ex].prim.some((m) => !seen.has(m)) ? 1.5 : 0) - all.indexOf(i) * 0.01;
    const i = todo.reduce((a, b) => (score(b) > score(a) ? b : a)); todo.splice(todo.indexOf(i), 1);
    for (const v of [least(i), ...(rank.length ? [] : [{ ...i, sets: 1 }])]) { // le premier choisi passe même avec une seule série
      const next = new Map(kept).set(i.uid, v); if (!fits(inOrder(next))) continue;
      kept.set(i.uid, v); rank.push(i); EX[i.ex].prim.forEach((m) => seen.add(m)); break;
    }
  }
  // Temps restant : on rend d'abord leurs séries aux exercices principaux
  for (let more = true; more;) {
    more = false;
    for (const i of rank) {
      const v = kept.get(i.uid); const up = v.sets < i.sets ? { ...v, sets: v.sets + 1 } : v.mode === 'cardio' && v.sec < i.sec ? { ...v, sec: Math.min(i.sec, v.sec + 60) } : null;
      if (up && fits(inOrder(new Map(kept).set(i.uid, up)))) { kept.set(i.uid, up); more = true; }
    }
  }
  const out = inOrder(kept).map((v) => { const i = all.find((x) => x.uid === v.uid); return v.sets < i.sets || v.sec < i.sec ? { ...v, cut: true, tplSets: i.sets, tplSec: i.sec } : v; });
  return { items: out, left: all.filter((i) => !kept.has(i.uid)) };
}

// ---------- Alternatives ----------
export const FILTERS = {
  tout: { label: 'Tout' },
  machine: { label: 'Salle, autre machine', place: 'salle', ok: (e) => e.gear.includes('machine') || e.gear.includes('cardio') },
  salleHalt: { label: 'Salle, haltères', place: 'salle', ok: (e) => e.gear.includes('haltères') },
  poulie: { label: 'Salle, poulie ou barre', place: 'salle', ok: (e) => e.gear.includes('poulie') || e.gear.includes('barre') },
  maisonHalt: { label: 'Maison, haltères', place: 'maison', ok: (e) => e.gear.includes('haltères') },
  maisonElast: { label: 'Maison, élastiques', place: 'maison', ok: (e) => e.gear.includes('élastiques') },
  rien: { label: 'Maison, sans matériel', place: 'maison', ok: (e) => e.gear.every((g) => g === 'corps' || g === 'tapis') },
  dehors: { label: 'En extérieur', place: 'dehors', ok: () => true },
};
export const REASONS = {
  occupee: 'Machine occupée', bondee: 'Salle trop pleine', indispo: 'Matériel absent', maison: 'Je suis à la maison',
  temps: 'Manque de temps', fatigue: 'Fatigue inhabituelle', douleur: 'Gêne ou douleur',
};
const inter = (a, b) => a.filter((v) => b.includes(v));

const easierRung = (a, b) => LADDERS.some((l) => l.includes(b) && l.indexOf(b) < l.indexOf(a));
function closeness(a, b) {
  const common = inter(a.prim, b.prim);
  if (!common.length || !a.pat) return null;
  const cover = common.length / a.prim.length;
  if (a.pat === b.pat && cover >= 0.5) return 'equiv';
  if (PATTERNS[a.pat][2].includes(b.pat) && cover >= 0.5) return 'proche';
  return null;
}
const GEARDIFF = {
  haltères: 'Charge libre : chaque côté travaille seul, il faut plus de stabilité.', barre: 'Charge libre à deux mains : technique plus exigeante.',
  machine: 'Mouvement guidé : plus simple à stabiliser.', poulie: 'Tension constante du câble du début à la fin.',
  'élastiques': 'Résistance progressive : c’est la fin du geste qui est la plus dure.', corps: 'Sans charge : ralentis le mouvement pour garder la difficulté.', cardio: 'Sur appareil : allure facile à régler.',
};
export function compare(a, b) {
  const common = inter(a.prim, b.prim); const lost = a.prim.filter((m) => !b.prim.includes(m));
  const plus = [...b.prim, ...b.sec].filter((m) => ![...a.prim, ...a.sec].includes(m)); const minus = a.sec.filter((m) => ![...b.prim, ...b.sec].includes(m));
  const diff = [];
  if (a.pat !== b.pat) diff.push(`${PATTERNS[b.pat][0]} au lieu de : ${PATTERNS[a.pat][0].toLowerCase()}.`);
  if (mainGear(a) !== mainGear(b)) diff.push(GEARDIFF[mainGear(b)]);
  if (!diff.length) diff.push('Même geste, autre position ou autre réglage.');
  return { common, lost, plus, minus, diff, effort: b.int === a.int ? 'Sollicitation comparable' : b.int > a.int ? 'Sollicitation plus forte' : 'Sollicitation plus légère' };
}

// { list: [{ e, tier, ...compare }], excluded: [{ e, why }], none }
export function alternatives(id, { place = null, filter = 'tout', reason = null, zone = null, skip = [], sore = [] } = {}) {
  const a = EX[id]; const f = FILTERS[filter]; const at = f.place || (reason === 'maison' ? 'maison' : place);
  const list = []; const excluded = [];
  if (!a || !a.pat) return { list, excluded, none: true, unknown: true };
  for (const b of Object.values(EX)) {
    if (b.id === id || skip.includes(b.id) || b.custom) continue;
    if (b.tech && !easierRung(a.id, b.id)) continue; // un exercice technique demande des prérequis : jamais proposé comme équivalent
    const tier = closeness(a, b); if (!tier) continue;
    if (at && !fits(b, at)) continue;
    if (f.ok && !f.ok(b)) continue;
    if (reason === 'bondee' && b.gear.some((g) => ['machine', 'poulie', 'cardio', 'banc'].includes(g))) continue;
    if (reason === 'indispo' && b.gear.includes(mainGear(a))) continue;
    if (reason === 'fatigue' && (b.int > a.int || b.lvl > a.lvl)) continue;
    if ([...sore, reason === 'douleur' && zone].some((z) => z && loadOf(b.id)[z])) { excluded.push({ e: b, why: 'Sollicite la zone gênée' }); continue; }
    if (!allowed(b)) { excluded.push({ e: b, why: whyNot(b) }); continue; }
    list.push({ e: b, tier, ...compare(a, b) });
  }
  const lvl = state.profile.sportLevel || 1;
  const score = (x) => (x.tier === 'equiv' ? 0 : 100) + x.lost.length * 20 + Math.abs(x.e.int - a.int) * 6 + (x.e.lvl > lvl ? (x.e.lvl - lvl) * 9 : 0) - (pref(x.e.id).fav ? 8 : 0) + taste(x.e.id) * 3
    + (reason === 'temps' && x.e.gear.some((g) => g !== 'corps' && g !== 'tapis' && g !== 'haltères') ? 10 : 0) + (verdict(x.e.id, state.profile.injuries) === 'light' ? 12 : 0);
  list.sort((x, y) => score(x) - score(y));
  return { list, excluded, none: !list.length, noEquiv: !list.some((x) => x.tier === 'equiv') };
}

// Garde séries et repos ; la charge n'est jamais reprise d'un autre mouvement.
export function carryOver(item, newId, workouts, reason = null) {
  const e = EX[newId]; const d = defaults(newId); const known = lastKg(newId, workouts);
  const out = { ...d, uid: item.uid, sets: d.mode === 'cardio' ? 1 : item.mode === 'cardio' ? d.sets : item.sets, rest: item.mode === 'cardio' ? d.rest : item.rest, restNext: item.restNext, note: '', ...(item.ss && d.mode !== 'cardio' ? { ss: item.ss } : {}), ...(item.ramp && d.mode === 'reps' && isLoaded(e) ? { ramp: item.ramp } : {}) };
  if (d.mode === item.mode && d.mode === 'reps') { out.reps = isLoaded(e) || item.reps >= 12 ? item.reps : 12; out.repsMax = Math.max(out.reps, isLoaded(e) ? item.repsMax || 0 : 15); }
  if (d.mode === item.mode && d.mode !== 'reps') out.sec = item.sec;
  // cardio long remplacé par un mouvement court : intervalles d'une minute
  if (item.mode === 'cardio' && d.mode === 'time') Object.assign(out, { sets: Math.max(3, Math.min(8, Math.round(item.sec / 90))), sec: 60, rest: 30 });
  if ((reason === 'temps' || reason === 'fatigue' || reason === 'douleur') && out.sets > 2) out.sets -= 1;
  if (known && d.mode === 'reps') out.kg = known.kg;
  out.kgFrom = known && d.mode === 'reps' ? known.date : null;
  return out;
}

// Transforme une séance entière pour un autre lieu, muscles d'abord.
export function convert(items, place, workouts, reason = null, sore = []) {
  const hurts = (e) => sore.some((z) => loadOf(e.id)[z]);
  const used = new Set(); const rows = [];
  for (const i of items) {
    const e = EX[i.ex]; if (!e) continue;
    if (fits(e, place) && allowed(e) && !hurts(e) && !used.has(e.id)) { used.add(e.id); rows.push({ from: i, to: i, tier: 'same' }); continue; }
    const r = alternatives(i.ex, { place, reason, sore, skip: [...used, ...items.filter((x) => EX[x.ex] && fits(EX[x.ex], place)).map((x) => x.ex)] });
    const best = r.list[0];
    if (best) { used.add(best.e.id); rows.push({ from: i, to: carryOver(i, best.e.id, workouts, reason), tier: best.tier, info: best }); } else rows.push({ from: i, to: null, tier: 'none' });
  }
  return rows;
}

// ---------- Récupération ----------
export function recovery(workouts) {
  const last = {};
  const note = (m, date, pain) => { if (!last[m] || date > last[m].date) last[m] = { date, pain }; };
  for (const w of workouts.slice(0, 30)) {
    const ids = w.kind === 'custom' ? (w.ex || []).map((i) => i.ex) : (w.results || []).filter((r) => !r.skipped).map((r) => r.exId);
    for (const id of new Set(ids)) if (EX[id] && !['mob', 'cardio'].includes(EX[id].kind)) EX[id].prim.forEach((m) => note(m, w.date));
  }
  return last;
}
export function tiredMuscles(items, workouts) {
  const rec = recovery(workouts); const t = today();
  return [...new Set(items.flatMap((i) => (EX[i.ex] && !['mob', 'cardio'].includes(EX[i.ex].kind) ? EX[i.ex].prim : [])))].filter((m) => rec[m] && diffDays(rec[m].date, t) < 2);
}

// ---------- Catégories et proposition ----------
export const CATS = {
  pecs: ['Pectoraux', ['push-h', 'fly', 'push-h', 'ext-tri']], dos: ['Dos', ['pull-v', 'pull-h', 'pull-h', 'rear', 'back-ext']], epaules: ['Épaules', ['push-v', 'lat-raise', 'rear', 'push-v']],
  biceps: ['Biceps', ['curl', 'curl', 'pull-h']], triceps: ['Triceps', ['ext-tri', 'ext-tri', 'push-h']], bras: ['Bras', ['curl', 'ext-tri', 'curl', 'ext-tri', 'lat-raise']],
  jambes: ['Jambes', ['squat', 'hinge', 'knee-flex', 'knee-ext', 'calf']], fessiers: ['Fessiers', ['hip-ext', 'hip-abd', 'hip-kick', 'hip-abd', 'hinge']],
  jambesFessiers: ['Jambes et fessiers', ['hip-ext', 'squat', 'hinge', 'hip-abd', 'knee-flex', 'calf']], abdos: ['Abdominaux', ['plank', 'deadbug', 'side-plank', 'crunch', 'twist']],
  haut: ['Haut du corps', ['push-h', 'pull-v', 'push-v', 'pull-h', 'curl', 'ext-tri']], bas: ['Bas du corps', ['hip-ext', 'squat', 'knee-flex', 'hip-abd', 'calf', 'hinge']],
  full: ['Full body', ['hip-ext', 'push-h', 'pull-h', 'squat', 'push-v', 'plank', 'curl']], stabilite: ['Équilibre et stabilité', ['balance', 'balance', 'deadbug', 'side-plank', 'hip-abd', 'ankle']], cardio: ['Cardio', ['walk', 'cardio', 'cardio', 'cardio']],
  mobilite: ['Mobilité et récupération', ['mob-haut', 'mob-bas', 'mob-bas', 'mob-haut', 'souffle']], calis: ['Calisthénie', []], perso: ['Personnalisée', []],
};
export const catLabel = (c) => CATS[c]?.[0] || 'Personnalisée';

// Séance proposée : { items, notes } selon lieu, durée, objectif, niveau, blessures, préférences, récupération
// `pats` : familles de gestes à couvrir, sinon celles de la catégorie
export function propose({ cat, place, minutes, goal, pats = null }, workouts) {
  if (cat === 'mobilite') return dedicated({ theme: 'mobilite', minutes, place }, workouts);
  const lvl = state.profile.sportLevel || 1; const rec = recovery(workouts); const t = today(); const used = new Set(); const items = []; const notes = [];
  const pick = (pat) => {
    const pool = Object.values(EX).filter((e) => !e.custom && !e.tech && e.pat === pat && !used.has(e.id) && e.lvl <= Math.max(lvl, 1) + (lvl > 1 ? 1 : 0) && fits(e, place) && allowed(e));
    const s = (e) => (pref(e.id).fav ? -6 : 0) + taste(e.id) + Math.abs(e.lvl - lvl) * 2 + (verdict(e.id, state.profile.injuries) === 'light' ? 5 : 0) + (place === 'salle' ? (isLoaded(e) || e.gear.includes('cardio') ? -4 : 0) : isLoaded(e) ? -3 : e.gear.includes('élastiques') ? -2 : 0) - e.int + (lastKg(e.id, workouts) ? -2 : 0);
    return pool.sort((a, b) => s(a) - s(b))[0];
  };
  const skippedPat = [];
  for (const pat of pats || CATS[cat]?.[1] || []) {
    const e = pick(pat); if (!e) { skippedPat.push(pat); continue; }
    const it = defaults(e.id, goal); const known = lastKg(e.id, workouts); if (known && it.mode === 'reps') it.kg = known.kg;
    if (verdict(e.id, state.profile.injuries) === 'light') { it.sets = Math.max(2, it.sets - 1); if (it.reps) it.repsMax = it.reps; }
    if (isCardio(e)) it.sec = Math.max(300, Math.round((minutes * 60) / 300) * 300);
    if (items.length >= 2 && minutesOf([...items, it]) > minutes + 4) continue;
    used.add(e.id); items.push(it);
    if (isCardio(e)) break;
  }
  const names = [...new Set(skippedPat)].filter((p) => !items.some((i) => EX[i.ex].pat === p)).map((p) => PATTERNS[p][0].toLowerCase());
  if (names.length) notes.push(`Non proposé avec ton matériel, ton niveau ou tes restrictions : ${names.join(' ; ')}.`);
  if (cat === 'jambes' || cat === 'bas' || cat === 'jambesFessiers') { if (activeInjuries(state.profile.injuries).some((i) => i.zone === 'genou')) notes.push('Genoux ménagés : les mouvements qui les chargent fortement sont écartés.'); }
  const tired = tiredMuscles(items, workouts);
  if (tired.length) notes.push(`Déjà travaillés il y a moins de 48 h : ${muscles(tired).toLowerCase()}. Attends demain ou réduis les séries.`);
  if (goal === 'force' && lvl === 1) notes.push('Pour débuter, séries de 10 à 12 plutôt que des charges lourdes : la technique d’abord.');
  if (items.some((i) => i.mode === 'reps' && isLoaded(EX[i.ex]) && !i.kg)) notes.push('Charges à choisir toi-même : je n’en propose pas sans séance précédente.');
  return { items, notes };
}
export const levelName = () => DIFF[state.profile.sportLevel || 1];
