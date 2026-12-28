// État de l'application et accès aux données (couche « dépôt »).
// Toute l'UI passe par ici : le jour où une synchronisation arrive,
// c'est le seul fichier à faire évoluer.
import { setAvatar } from '../art/avatar.js';
import { db, kvGet, kvSet, uid } from './db.js';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, DEFAULT_HABITS, DEFAULT_WEEKLY_GOALS } from '../data/defaults.js';
import { adaptedWeekPlan, keptMeals } from '../data/planner.js';
import { keepPortions } from './meals.js';
import { registerCustom } from '../data/exercises.js';
import { weekStart, today, diffDays } from './dates.js';
import { assess } from './energy.js';
import { isMain } from './account.js';
import { paused, anyPaused } from './pause.js';
import { registerDishes } from './dishes.js';
import { delTrack } from './trackdb.js';
import { register, emptyFound } from './found.js';

export const state = {
  profile: { ...DEFAULT_PROFILE },
  settings: { ...DEFAULT_SETTINGS },
  habits: DEFAULT_HABITS.map((h) => ({ ...h })),
  weeklyGoals: { ...DEFAULT_WEEKLY_GOALS },
  firstLaunch: false,
  sessions: [],     // séances personnelles (modèles réutilisables)
  programs: [],     // programmes hebdomadaires { id, name, days: { 1: sessionId }, active }
  exPrefs: {},      // { exId: { fav, avoid, nogear, unable } }
  customEx: [],     // exercices ajoutés à la main
  live: null,       // séance en cours, enregistrée à chaque geste
  walk: null,       // marche en cours
  guided: null,     // séance guidée A, B ou C en cours, enregistrée à chaque geste
  backup: {},       // rappel de sauvegarde { at, later } ; propre à l'appareil, jamais exporté
  pantry: {},       // « Mes placards » : { produit: { name, qty (unité de base, null = assez), at } }
  prices: [],       // prix notés en magasin { key, name, store, price, qty, date, promo, at }
  nutri: {},        // besoins : { goal, pace, activity, sport, flags, paused, show, setAt, phaseAt, reviewAt, feel: [] }
  foods: [],        // produits ajoutés : étiquette (p:…) ou Open Food Facts (o:code) { id, name, brand, v (8 valeurs pour 100 g ou ml), unit, ml, src }
  dishes: [],       // plats personnels (js/core/dishes.js)
  foodPrefs: {},    // { fav: [], recent: [] } : identifiants d'aliments, r:recette, d:plat
  pauses: [],       // mode pause : périodes { id, mod, from, end, seen } (js/core/pause.js)
  calis: {},        // calisthénie : { tests: { ex: { sets, n, at } } (n à 0 : pas encore), goals: [{ id, ex, n, at, off }] }
  paths: {},        // parcours : { id: { step, since, startedAt, done: { étape: date }, finished, stopped, at } }
  walkPrefs: {},    // { sound, vibrate, restricted, cleared }
  run: {},          // course à pied : { id, goal, level, days, weeks…, vmas, cleared, prefs } (js/core/run.js)
  runLive: null,    // course guidée en cours
  videos: {},       // vidéos YouTube : { fav, seen, rate, mine, aims, blocked } (js/core/videos.js)
  prog: {},         // « Mon programme » : { status, start, a (réponses), stage, weeks: { lundi: { days } }, changes… } (js/core/program.js)
  body: {},         // « Comprendre mon corps » : { read: { fiche: date }, fav, last } (js/core/body.js)
  care: {},         // Body Wellness : { fav: [routines], vid: { routine: vidéo } } (js/core/care.js)
  onb: {},          // mise en route : { step, a (réponses pas encore validées), doneAt } (js/core/onboarding.js)
  found: { got: {}, out: {}, links: [], told: {} }, // « À découvrir » : recettes ajoutées ou écartées, liens pour Armin (js/core/found.js)
  feed: null,       // dernier fichier de la veille, propre à l'appareil : il se retélécharge
  coach: {},        // coach central : { moves: [{ from, to }] }, séances de renforcement déplacées (js/core/coachday.js)
};

export async function loadState() {
  let profile = await kvGet('profile');
  if (!profile) {
    state.firstLaunch = true;
    let initial = {};
    if (isMain()) try { // un second compte ne reçoit pas le profil de la première personne
      const mod = await import('../../profil.local.js');
      initial = mod.default || {};
    } catch (_) { /* pas de profil local : valeurs neutres */ }
    profile = { ...DEFAULT_PROFILE, ...initial };
    await kvSet('profile', profile);
  }
  state.profile = { ...DEFAULT_PROFILE, ...profile };
  state.settings = { ...DEFAULT_SETTINGS, ...(await kvGet('settings', {})) };
  setAvatar(state.settings.avatar);
  state.habits = await kvGet('habits', DEFAULT_HABITS.map((h) => ({ ...h })));
  state.weeklyGoals = { ...DEFAULT_WEEKLY_GOALS, ...(await kvGet('weeklyGoals', {})) };
  for (const [k, d] of [['sessions', []], ['programs', []], ['exPrefs', {}], ['customEx', []], ['live', null], ['walk', null], ['guided', null], ['backup', {}], ['walkPrefs', {}], ['run', {}], ['runLive', null], ['paths', {}], ['pantry', {}], ['prices', []], ['nutri', {}], ['foods', []], ['dishes', []], ['foodPrefs', {}], ['pauses', []], ['coach', {}], ['videos', {}], ['prog', {}], ['body', {}], ['care', {}], ['calis', {}], ['onb', {}], ['found', {}], ['feed', null]]) state[k] = await kvGet(k, d);
  registerCustom(state.customEx); registerDishes(state.dishes); state.found = { ...emptyFound(), ...state.found }; register(state.feed, state.found);
  state.onboarded = await kvGet('onboarded', false);
  return state;
}

export async function saveProfile(patch) {
  state.profile = { ...state.profile, ...patch };
  await kvSet('profile', state.profile);
}
// Séances personnelles, programmes, préférences d'exercices : listes entières dans kv,
// donc déjà comprises dans Sauvegarder / Restaurer.
async function saveKey(k, v) { state[k] = v; await kvSet(k, v); }
export const saveSessions = (v) => saveKey('sessions', v);
export const savePrograms = (v) => saveKey('programs', v);
export const saveExPrefs = (v) => saveKey('exPrefs', v);
export const savePaths = (v) => saveKey('paths', v);
export const saveCalis = (patch) => saveKey('calis', { ...state.calis, ...patch });
export const saveLive = (v) => saveKey('live', v);
export const saveGuided = (v) => saveKey('guided', v);
export const saveBackup = (patch) => saveKey('backup', { ...state.backup, ...patch });
export const savePantry = (v) => saveKey('pantry', v);
export const savePrices = (v) => saveKey('prices', v);
export const saveNutri = (patch) => saveKey('nutri', { ...state.nutri, ...patch });
export const savePauses = (v) => saveKey('pauses', v);
export const saveFoods = (v) => saveKey('foods', v);
export async function saveDishes(v) { registerDishes(v); await saveKey('dishes', v); }
export async function saveFound(patch) { await saveKey('found', { ...state.found, ...patch }); register(state.feed, state.found); }
export async function saveFeed(v) { await saveKey('feed', v); register(state.feed, state.found); }
export const saveFoodPrefs = (patch) => saveKey('foodPrefs', { ...state.foodPrefs, ...patch });
export const saveWalk = (v) => saveKey('walk', v);
export const saveWalkPrefs = (patch) => saveKey('walkPrefs', { ...state.walkPrefs, ...patch });
export const saveRun = (patch) => saveKey('run', { ...state.run, ...patch });
export const saveCoach = (patch) => saveKey('coach', { ...state.coach, ...patch });
export const saveProg = (patch) => saveKey('prog', { ...state.prog, ...patch });
export const saveOnb = (v) => saveKey('onb', v);
export async function setOnboarded() { state.onboarded = true; await kvSet('onboarded', true); }
export const saveBody = (v) => saveKey('body', v);
export const saveCare = (v) => saveKey('care', v);
export const saveVideos = (v) => saveKey('videos', v);
export const saveRunLive = (v) => saveKey('runLive', v);
export async function saveCustomEx(v) { await saveKey('customEx', v); registerCustom(v); }
export async function putSession(s) {
  const rec = { ...s, updatedAt: Date.now() };
  await saveSessions(state.sessions.some((x) => x.id === s.id) ? state.sessions.map((x) => (x.id === s.id ? rec : x)) : [...state.sessions, rec]);
  return rec;
}

export async function saveSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  if (patch.avatar) setAvatar(patch.avatar);
  await kvSet('settings', state.settings);
}
export async function saveHabits(habits) {
  state.habits = habits;
  await kvSet('habits', habits);
}
export async function saveWeeklyGoals(patch) {
  state.weeklyGoals = { ...state.weeklyGoals, ...patch };
  await kvSet('weeklyGoals', state.weeklyGoals);
}

// ---------- Jours ----------
export async function getDay(k) {
  return (await db.get('days', k)) || { id: k };
}
// Écritures à la file : deux touches rapprochées ne peuvent pas s'écraser.
let dayQueue = Promise.resolve();
export function updateDay(k, fn) {
  const run = dayQueue.then(async () => {
    const day = await getDay(k);
    const next = fn(day) || day;
    await db.put('days', next);
    return next;
  });
  dayQueue = run.catch(() => {});
  return run;
}
export const allDays = () => db.all('days');

// Avant de changer l'objectif d'eau : les jours passés (et aujourd'hui, si c'est déjà atteint) gardent le leur,
// pour qu'un objectif déjà atteint (et ses points) le reste.
export async function keepWaterGoals() {
  const t = today(); const goal = state.profile.waterGoalGlasses || 6;
  for (const d of await allDays()) if (d.water && d.waterGoal == null && (d.id < t || (d.id === t && d.water >= goal))) await updateDay(d.id, (x) => { x.waterGoal = goal; });
}

// ---------- Séances ----------
// Un `id` déjà connu remplace l'enregistrement : c'est ainsi qu'une activité se corrige, sans doublon.
export async function addWorkout(log) {
  const rec = { id: uid(), createdAt: Date.now(), ...log };
  await db.put('workouts', rec);
  return rec;
}
export const allWorkouts = async () => (await db.all('workouts')).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
export const deleteWorkout = async (id) => { await db.del('workouts', id); await delTrack(id).catch((e) => console.error(e)); }; // les positions GPS partent avec l'activité

// ---------- Mesures & photos ----------
export async function addMeasurement(m) {
  const rec = { id: uid(), ...m };
  await db.put('measurements', rec);
  return rec;
}
export const allMeasurements = async () => (await db.all('measurements')).sort((a, b) => a.date.localeCompare(b.date));
export const deleteMeasurement = (id) => db.del('measurements', id);
export async function addPhoto(p) {
  const rec = { id: uid(), ...p };
  await db.put('photos', rec);
  return rec;
}
export const allPhotos = async () => (await db.all('photos')).sort((a, b) => a.date.localeCompare(b.date));
export const deletePhoto = (id) => db.del('photos', id);

// ---------- Besoins ----------
// Poids actuel : la dernière pesée, sinon le poids de départ du profil
export const currentKg = (ms, p = state.profile) => { const l = ms.filter((m) => m.weight != null && m.weight !== '').pop(); return l ? { kg: Number(l.weight), date: l.date } : { kg: p.weightKg, date: p.weightStartDate || null }; };
export async function needsNow() {
  const [ms, workouts] = await Promise.all([allMeasurements(), allWorkouts()]); const w = currentKg(ms);
  return { ...assess({ profile: state.profile, nutri: state.nutri, kg: w.kg, workouts, today: today(), skip: (d) => anyPaused(['seances', 'activite'], d), measured: state.prog.status === 'on' && diffDays(state.prog.start, today()) >= 14 }), held: paused('besoins'), kg: w.kg, kgDate: w.date, ms, workouts };
}
// Chiffres affichés partout, sauf si la personne les masque ou si sa situation l'impose
// (relation difficile à l'alimentation, grossesse, moins de 18 ans : règles de js/core/energy.js)
export const numbersBlocked = () => (state.nutri.flags || []).some((f) => f === 'ed' || f === 'pregnant') || (!!state.profile.age && Number(state.profile.age) < 18);
export const numbersOn = () => state.nutri.show !== false && !numbersBlocked();
export const targetNow = async () => (numbersOn() && state.nutri.goal && !paused('besoins') ? (await needsNow()).target || null : null);

// ---------- Menus ----------
export async function getWeekPlan(k) {
  const ws = weekStart(k);
  let plan = await db.get('plans', ws);
  if (!plan) {
    plan = adaptedWeekPlan(ws, state.profile, state.settings, '', null, await targetNow());
    await db.put('plans', plan);
  }
  return keepPortions(plan);
}
// Menus d'une semaine sans rien enregistrer : sert à préparer un mois avant de l'adopter
export async function draftWeekPlan(k, target = null) { const ws = weekStart(k); return keepPortions(await db.get('plans', ws) || adaptedWeekPlan(ws, state.profile, state.settings, '', null, target)); }
export async function regenerateWeekPlan(k) {
  const ws = weekStart(k);
  const old = await db.get('plans', ws);
  const t = today(); const logs = Object.fromEntries((await allDays()).map((d) => [d.id, d]));
  const keep = old ? keptMeals(old, t, (d, s) => logs[d]?.meals?.[s]?.status) : null;
  const plan = adaptedWeekPlan(ws, state.profile, state.settings, String(Date.now()), old, await targetNow(), keep);
  // conserve la liste de courses cochée
  if (old && old.shopping) plan.shopping = old.shopping;
  await db.put('plans', plan);
  return { plan, old };
}
export const allPlans = () => db.all('plans');
export const savePlan = (plan) => db.put('plans', plan);
