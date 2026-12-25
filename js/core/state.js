// État de l'application et accès aux données (couche « dépôt »).
// Toute l'UI passe par ici : le jour où une synchronisation arrive,
// c'est le seul fichier à faire évoluer.
import { setAvatar } from '../art/avatar.js';
import { db, kvGet, kvSet, uid } from './db.js';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, DEFAULT_HABITS, DEFAULT_WEEKLY_GOALS } from '../data/defaults.js';
import { generateWeekPlan } from '../data/planner.js';
import { registerCustom } from '../data/exercises.js';
import { weekStart } from './dates.js';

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
  pantry: {},       // « Mes placards » : { produit: { name, qty (unité de base, null = assez), at } }
  prices: [],       // prix notés en magasin { key, name, store, price, qty, date, promo, at }
  walkPrefs: {},    // { sound, vibrate, restricted, cleared }
};

export async function loadState() {
  let profile = await kvGet('profile');
  if (!profile) {
    state.firstLaunch = true;
    let initial = {};
    try {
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
  for (const [k, d] of [['sessions', []], ['programs', []], ['exPrefs', {}], ['customEx', []], ['live', null], ['walk', null], ['walkPrefs', {}], ['pantry', {}], ['prices', []]]) state[k] = await kvGet(k, d);
  registerCustom(state.customEx);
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
export const saveLive = (v) => saveKey('live', v);
export const savePantry = (v) => saveKey('pantry', v);
export const savePrices = (v) => saveKey('prices', v);
export const saveWalk = (v) => saveKey('walk', v);
export const saveWalkPrefs = (patch) => saveKey('walkPrefs', { ...state.walkPrefs, ...patch });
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

// ---------- Séances ----------
export async function addWorkout(log) {
  const rec = { id: uid(), createdAt: Date.now(), ...log };
  await db.put('workouts', rec);
  return rec;
}
export const allWorkouts = async () => (await db.all('workouts')).sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
export const deleteWorkout = (id) => db.del('workouts', id);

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

// ---------- Menus ----------
export async function getWeekPlan(k) {
  const ws = weekStart(k);
  let plan = await db.get('plans', ws);
  if (!plan) {
    plan = generateWeekPlan(ws, state.profile, state.settings);
    await db.put('plans', plan);
  }
  return plan;
}
export async function regenerateWeekPlan(k) {
  const ws = weekStart(k);
  const old = await db.get('plans', ws);
  const plan = generateWeekPlan(ws, state.profile, state.settings, String(Date.now()), old);
  // conserve la liste de courses cochée
  if (old && old.shopping) plan.shopping = old.shopping;
  await db.put('plans', plan);
  return plan;
}
export const allPlans = () => db.all('plans');
export const savePlan = (plan) => db.put('plans', plan);
