// Mise en route : les étapes, ce que les réponses changent dans l'app, et la première proposition.
// Aucune donnée en double : les réponses finissent dans le profil, les réglages et « Mon programme », qui restent
// modifiables à leur place habituelle. Tant que rien n'est validé, elles attendent dans `state.onb.a`.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · une seule fois : à la première ouverture d'un compte (ou du mode sans compte), jamais pour quelqu'un qui a déjà des données ;
//  · tout est facultatif, et une question passée n'écrit rien : la valeur existante reste ;
//  · le programme passe par program.js et ses garde-fous (checkGoal, étapes progressives) ; sans les informations
//    nécessaires, pas d'objectif de poids ni de calories, et l'écran le dit ;
//  · grossesse, ou signe d'alerte et maladie sans accord médical : aucun programme n'est créé ;
//  · aucun rappel sans demande.
import { state, saveOnb, saveProfile, saveSettings, saveNutri, saveWeeklyGoals, setOnboarded, addMeasurement, allMeasurements, allWorkouts, allDays, currentKg } from './state.js';
import { today } from './dates.js';
import { uid } from './db.js';
import { summary } from './merge.js';
import * as P from './program.js';
import { createProgram, changeAnswers, runDays, prog } from './programday.js';
import { BODY_BY, activeInjuries } from '../data/injuries.js';

export const AIMS = {
  weight: ['Perdre du poids', 'scale', 'loss'], muscle: ['Développer mes muscles', 'dumbbell', 'gain'], fit: ['Améliorer ma forme', 'bolt', 'move'], endurance: ['Gagner en endurance', 'sport', 'move'],
  mobility: ['Gagner en souplesse', 'stretch', 'move'], restart: ['Reprendre le sport', 'walk', 'move'], health: ['Mieux vivre au quotidien', 'leaf', 'move'], other: ['Autre chose', 'edit', 'move'],
};
export const LIKES = [...P.LIKES, ['run', 'Course', 'sport'], ['calis', 'Calisthénie', 'arm'], ['ball', 'Sports collectifs', 'ball']];
export const COOK = { full: ['Oui, avec un four', 'Plaques, four, micro-ondes', { plaques: true, four: true, microondes: true }], simple: ['Oui, simplement', 'Plaques et micro-ondes', { plaques: true, four: false, microondes: true }], micro: ['Presque pas', 'Micro-ondes, ou sans cuisson', { plaques: false, four: false, microondes: true }] };

// [identifiant, chapitre, clés de réponse]. Les chapitres sont ceux que voit la personne.
export const CHAPTERS = ['Bienvenue', 'Ton compagnon', 'Tes objectifs', 'Ton profil', 'Tes habitudes', 'Ton alimentation', 'Ton organisation', 'Ton programme', 'C’est parti'];
export const STEPS = [
  ['accueil', 0, ['name']], ['decouvrir', 0, []], ['compagnon', 1, []], ['objectifs', 2, ['aims', 'other']], ['priorite', 2, ['prio']],
  ['corps', 3, ['age', 'cm', 'kg', 'goalKg']], ['energie', 3, ['sex', 'activity']], ['niveau', 3, ['now', 'exp']],
  ['envies', 4, ['likes']], ['lieu', 4, ['place', 'equipment']], ['rythme', 4, ['n', 'min', 'days']], ['menager', 4, ['zones', 'flags', 'warn', 'cleared']],
  ['alimentation', 5, ['diet', 'allergies']], ['gouts', 5, ['loves', 'no']], ['repas', 5, ['breakfast', 'snacks', 'desserts', 'cook']], ['courses', 5, ['budget', 'stores']],
  ['suivi', 6, ['trackDays']], ['rappels', 6, ['reminders']], ['resume', 7, []], ['programme', 7, ['start']], ['depart', 8, []],
];
export const stepOf = (id) => STEPS.find((s) => s[0] === id);

// Réponse donnée, sinon ce que l'app sait déjà
export function known(k, p = state.profile, s = state.settings) {
  switch (k) {
    case 'name': return p.firstName || ''; case 'aims': return p.aims || []; case 'prio': return p.aims?.[0] || null; case 'other': return p.aimOther || '';
    case 'age': return p.age; case 'cm': return p.heightCm; case 'kg': return p.weightKg; case 'goalKg': return p.weightGoalKg; case 'sex': return p.sex ?? ''; case 'activity': return state.nutri.activity || null;
    case 'now': return state.prog.a?.now ?? null; case 'exp': return p.sportLevel ? p.sportLevel - 1 : null; case 'likes': return p.sportsLiked?.filter((x) => LIKES.some(([id]) => id === x)) || [];
    case 'place': return state.prog.a?.place === 'salle' ? 'salle' : p.gym ? 'deux' : 'maison'; case 'equipment': return p.equipment || [];
    case 'n': return state.prog.a?.n || p.sessionsPerWeek || 2; case 'min': return state.prog.a?.min || p.sportMinutes || 30; case 'days': return state.prog.a?.days || p.trainingDays || [];
    case 'zones': return [...new Set(activeInjuries(p.injuries).map((i) => i.zone))]; case 'flags': return state.nutri.flags || []; case 'warn': case 'cleared': return false;
    case 'diet': return p.diet || ''; case 'allergies': return p.allergies || []; case 'loves': return (p.likes || []).join(', '); case 'no': return (p.dislikes || []).join(', ');
    case 'breakfast': return !!p.breakfast; case 'snacks': return !!p.snacks; case 'desserts': return !!p.desserts;
    case 'cook': { const o = p.kitchen?.own || {}; return o.four === true ? 'full' : o.plaques === false ? 'micro' : o.plaques === true ? 'simple' : null; }
    case 'budget': return p.budget?.month || null; case 'stores': return p.stores || []; case 'trackDays': return s.trackDays || []; case 'reminders': return s.reminders || {}; case 'start': return true;
    default: return null;
  }
}
export const val = (a, k) => (a[k] !== undefined ? a[k] : known(k));
export const aimsOf = (a) => { const l = val(a, 'aims'); const p = val(a, 'prio'); return p && l.includes(p) ? [p, ...l.filter((x) => x !== p)] : l; };

// Étapes utiles à cette personne : la priorité ne se demande qu'entre deux objectifs, l'énergie que si elle sert à un calcul
export function flow(a) {
  const aims = val(a, 'aims'); const kcal = aims.includes('weight') || aims.includes('muscle');
  return STEPS.filter(([id]) => (id === 'priorite' ? aims.length > 1 : id === 'energie' ? kcal && !!val(a, 'kg') && !!val(a, 'cm') && !!val(a, 'age') : true)).map(([id]) => id);
}

// ---------- Première proposition ----------
const words = (t) => String(t || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
export const profileOf = (a, p = state.profile) => ({ ...p, sex: val(a, 'sex') || '', age: val(a, 'age'), heightCm: val(a, 'cm'), diet: val(a, 'diet'), allergies: val(a, 'allergies'), dislikes: words(val(a, 'no')), kitchen: a.cook ? { ...(p.kitchen || {}), own: { ...(p.kitchen?.own || {}), ...COOK[a.cook][2] } } : p.kitchen });
const SPORT = ['aims', 'likes', 'place', 'n', 'min', 'days', 'now', 'exp'];
export function propose(a) {
  const aims = aimsOf(a); const flags = val(a, 'flags'); const p = profileOf(a); const kg = val(a, 'kg'); const goalKg = val(a, 'goalKg'); let goal = AIMS[aims[0]]?.[2] || 'move'; let note = '';
  const full = p.age && p.heightCm && kg; const cleared = !!val(a, 'cleared');
  if (flags.includes('pregnant')) { const c = P.checkGoal({ profile: p, goal: 'move', flags }); return { stop: true, title: c.title, text: c.text }; }
  if ((val(a, 'warn') || flags.includes('condition')) && !cleared) return { stop: true, title: 'Un avis médical d’abord', text: 'Avec ce que tu as indiqué, demande l’accord d’un médecin avant de commencer un programme. Le reste de l’app t’attend, et tu pourras créer ton programme quand tu l’auras.' };
  if (goal === 'loss') {
    const soft = flags.some((f) => f === 'ed' || f === 'condition') || (p.age && p.age < 18); // ces situations se lisent sans connaître le poids
    if (!soft && (!full || !goalKg)) { goal = 'move'; const miss = [[p.age, 'ton âge'], [p.heightCm, 'ta taille'], [kg, 'ton poids'], [goalKg, 'un poids visé']].filter(([x]) => !x).map(([, t]) => t); note = `Sans ${miss.length > 1 ? `${miss.slice(0, -1).join(', ')} et ${miss.at(-1)}` : miss[0]}, je ne calcule pas d’objectif chiffré. On commence par bouger ; tu pourras compléter dans « Mon programme ».`; }
    else { const c = P.checkGoal({ profile: p, goal, kg, goalKg, flags }); if (!c.ok) { goal = c.alt === 'low' || c.need ? 'move' : c.alt; note = `${c.title}. ${c.text}`; } }
  }
  const days = val(a, 'days').length ? val(a, 'days') : [1, 2, 3, 4, 5, 6, 0]; const n = Math.max(1, Math.min(6, val(a, 'n'), days.length)); const likes = val(a, 'likes').filter((x) => P.LIKES.some(([id]) => id === x));
  if (aims.includes('mobility') && !likes.some((x) => ['mobilite', 'yoga', 'pilates'].includes(x))) likes.push('mobilite');
  if (aims[0] === 'endurance' && !likes.some((x) => ['walk', 'bike', 'swim', 'dance'].includes(x))) likes.push('walk');
  const runs = runDays(); const sp = { goal, goalKg: goal === 'loss' ? goalKg : null, n, min: val(a, 'min'), days, place: val(a, 'place') === 'salle' ? 'salle' : 'maison', likes, fmt: state.prog.a?.fmt || 'mix', now: val(a, 'now') || 0, walk: state.prog.a?.walk || 'peu', exp: val(a, 'exp') || 0, sleep: null, stress: null, activity: val(a, 'activity') || 1.4, habits: state.prog.a?.habits || [], runs: runs.length };
  // Rythme le plus doux des deux : celui que conseille l'app, ou « équilibré ». Sommeil et stress ne sont pas demandés ici.
  let need = null; let pace = goal === 'gain' ? 5 : null;
  if (full && (goal === 'loss' || goal === 'gain')) { const l = P.scenarios({ profile: p, kg, a: sp, flags, today: today() }); const s = l.filter((x) => x.pace <= 10).sort((x, y) => (y.reco - x.reco) || y.pace - x.pace)[0]; pace = s.pace; need = s.need; }
  const st = P.stagesOf(sp, 4); const types = P.mix(st[0].n, { goal, likes, runs: runs.length });
  const quiet = flags.includes('ed') || (p.age && p.age < 18) || state.nutri.show === false;
  return { a: sp, pace, goal, note, stages: st, week: P.layout(types, days, runs), runs, target: !quiet && need?.status === 'ok' ? need.target : null, kg, goalKg: sp.goalKg, sport: SPORT.some((k) => a[k] !== undefined) };
}

// ---------- Enregistrer ----------
// N'écrit que les réponses présentes dans `a`. Rien d'autre du profil n'est touché.
export async function commit(a) {
  const has = (k) => a[k] !== undefined; const p = state.profile; const x = {};
  if (has('name')) x.firstName = a.name.trim();
  if (has('aims') || has('prio')) { x.aims = aimsOf(a); x.aimOther = x.aims.includes('other') ? (val(a, 'other') || '').trim() : ''; const mine = Object.values(AIMS).map((v) => v[0]); x.priorities = [...x.aims.map((k) => (k === 'other' ? x.aimOther : AIMS[k][0])).filter(Boolean), ...(p.priorities || []).filter((t) => !mine.includes(t) && t !== p.aimOther && t !== x.aimOther)]; }
  else if (has('other')) x.aimOther = a.other.trim();
  for (const [k, f] of [['age', 'age'], ['cm', 'heightCm'], ['goalKg', 'weightGoalKg'], ['sex', 'sex'], ['likes', 'sportsLiked'], ['equipment', 'equipment'], ['n', 'sessionsPerWeek'], ['min', 'sportMinutes'], ['diet', 'diet'], ['allergies', 'allergies'], ['breakfast', 'breakfast'], ['snacks', 'snacks'], ['desserts', 'desserts'], ['stores', 'stores']]) if (has(k)) x[f] = a[k];
  if (has('exp') && a.exp != null) x.sportLevel = a.exp + 1; if (has('place')) x.gym = a.place !== 'maison'; if (has('days') && a.days.length) x.trainingDays = a.days;
  if (has('loves')) x.likes = words(a.loves); if (has('no')) x.dislikes = words(a.no); if (has('cook') && a.cook) x.kitchen = profileOf(a).kitchen;
  if (has('budget')) x.budget = { ...(p.budget || {}), ...(a.budget ? { mode: 'month', month: a.budget } : { month: null }) };
  if (has('zones')) { // une zone retirée est mise de côté, jamais supprimée ; une zone déjà notée garde ses précisions
    const l = (p.injuries || []).map((i) => (a.zones.includes(i.zone) || i.active === false ? i : { ...i, active: false }));
    for (const z of a.zones) if (BODY_BY[z] && !l.some((i) => i.zone === z && i.active !== false)) { const old = l.findIndex((i) => i.zone === z); if (old >= 0) l[old] = { ...l[old], active: true }; else l.push({ id: uid(), zone: z, side: '', level: 'menager', note: '', active: true }); }
    x.injuries = l;
  }
  const ms = has('kg') && a.kg ? await allMeasurements() : [];
  if (has('kg') && a.kg && !p.weightKg) { x.weightKg = a.kg; x.weightStartDate = today(); }
  if (Object.keys(x).length) await saveProfile(x);
  if (has('kg') && a.kg) { const last = currentKg(ms); if (a.kg !== last.kg || !ms.length) { const same = ms.find((m) => m.date === today()); await addMeasurement({ ...(same || {}), date: today(), weight: a.kg }); } }
  if (has('flags') || (has('activity') && a.activity)) await saveNutri({ ...(has('flags') ? { flags: a.flags } : {}), ...(a.activity ? { activity: a.activity } : {}) });
  if (has('trackDays') || has('reminders')) await saveSettings({ ...(has('trackDays') ? { trackDays: a.trackDays } : {}), ...(has('reminders') ? { reminders: a.reminders } : {}) });
  if (has('trackDays') && a.trackDays.length) await saveWeeklyGoals({ checkins: a.trackDays.length });
}
// Modifier une réponse depuis les réglages. Un programme en cours suit les changements de rythme, de lieu et d'envies.
export async function edit(a) {
  const run = prog() ? Object.fromEntries(['n', 'min', 'days', 'likes', 'place'].filter((k) => a[k] !== undefined && (k !== 'days' || a.days.length)).map((k) => [k, k === 'likes' ? a.likes.filter((x) => P.LIKES.some(([id]) => id === x)) : k === 'place' ? (a.place === 'salle' ? 'salle' : 'maison') : a[k]])) : {};
  await commit(a); if (Object.keys(run).length) await changeAnswers(run); else if (a.n !== undefined && !prog()) await saveWeeklyGoals({ sessions: a.n });
}
// Valider toute la mise en route. Un programme déjà en cours n'est jamais remplacé.
export async function finish(a) {
  const pr = propose(a); if (prog()) await edit(a); else await commit(a);
  if (!prog()) {
    if (pr.stop) await saveProfile({ trainingDays: [] }); // rien n'est prévu d'office avant l'avis médical
    else if (pr.sport && val(a, 'start')) { await createProgram({ a: pr.a, pace: pr.pace, kg: pr.kg || null, goalKg: pr.goalKg, start: today() }); await saveProfile({ trainingDays: Object.keys(pr.week).map(Number) }); }
    else if (pr.sport) { await saveProfile({ trainingDays: [] }); if (a.n !== undefined) await saveWeeklyGoals({ sessions: a.n }); }
  }
  await saveOnb({ doneAt: Date.now() }); await setOnboarded();
}
// Quitter en route : ce qui est répondu sert déjà, aucun programme n'est créé, et la suite se reprend dans les réglages
export async function leave(a, step) { await commit(a); await saveOnb({ step, later: Date.now() }); await setOnboarded(); }

// À l'ouverture : vrai s'il faut montrer la mise en route. Quelqu'un qui utilise déjà l'app ne la voit jamais.
export async function firstTime() {
  if (state.onboarded) return false;
  const [days, workouts, measurements] = await Promise.all([allDays(), allWorkouts(), allMeasurements()]);
  const s = summary({ days, workouts, measurements }); if (!s.real && !state.prog.status && !state.sessions.length) return true;
  await setOnboarded(); return false;
}
