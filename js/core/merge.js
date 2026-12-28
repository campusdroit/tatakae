// Fusion d'une sauvegarde avec les données de l'appareil. Fonctions pures, sans écran ni stockage.
// Règles : rien n'est supprimé ; ce qui manque est ajouté ; en cas de différence, le plus récent l'emporte ;
// un réglage resté à sa valeur de départ ne remplace jamais un vrai choix. Une ancienne sauvegarde a
// simplement moins de clés : elle suit le même chemin.
import { DEFAULT_PROFILE, DEFAULT_SETTINGS, DEFAULT_WEEKLY_GOALS } from '../data/defaults.js';

export const DEVICE_KEYS = ['live', 'walk', 'guided', 'runLive', 'backup', 'feed']; // propres à l'appareil : jamais restaurées
const DEFAULTS = { profile: DEFAULT_PROFILE, settings: DEFAULT_SETTINGS, weeklyGoals: DEFAULT_WEEKLY_GOALS };
const LISTS = { habits: 'id', sessions: 'id', programs: 'id', customEx: 'id', foods: 'id', dishes: 'id', pauses: 'id', prices: (x) => `${x.key}|${x.store}|${x.date}` };
const FAVS = new Set(['fav', 'favRecipes', 'mine']); // listes de favoris : on réunit les deux

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const stable = (v) => JSON.stringify(v, (k, x) => (k === 'updatedAt' ? undefined : plain(x) ? Object.fromEntries(Object.keys(x).sort().map((n) => [n, x[n]])) : x)) ?? '';
export const alike = (a, b) => stable(a) === stable(b);
const empty = (v) => v == null || v === '' || (Array.isArray(v) && !v.length) || (plain(v) && !Object.keys(v).length);
const when = (x) => x?.updatedAt || x?.at || 0;
const later = (n, o) => (when(o) > when(n) ? o : n); // n l'emporte à égalité

function union(n, o, key = 'id') {
  const id = typeof key === 'function' ? key : (x) => x?.[key]; const rest = new Map(o.map((x) => [id(x), x]));
  const out = n.map((x) => { const y = rest.get(id(x)); rest.delete(id(x)); return y ? later(x, y) : x; });
  return [...out, ...rest.values()];
}
const keyed = (l) => l.every((x) => plain(x) && x.id != null);
// `n` est prioritaire, `o` complète. `deep` : profondeur des objets que l'on complète clé par clé
function fill(n, o, deep = 1) {
  if (!plain(n) || !plain(o)) return n;
  const out = { ...n };
  for (const [k, v] of Object.entries(o)) {
    if (!(k in n)) out[k] = v;
    else if (Array.isArray(v) && Array.isArray(n[k])) { if (v.length && n[k].length && keyed(v) && keyed(n[k])) out[k] = union(n[k], v); else if (FAVS.has(k)) out[k] = [...new Set([...n[k], ...v])]; }
    else if (deep > 0 && plain(v) && plain(n[k])) out[k] = fill(n[k], v, deep - 1);
  }
  return out;
}

function mergeKv(key, n, o) { // n : ligne la plus récente, o : l'autre
  const a = n.value; const b = o.value;
  if (key === 'onboarded') return a || b;
  if (LISTS[key]) {
    if (!Array.isArray(a)) return b; if (!Array.isArray(b)) return a;
    // Une pause encore ouverte, absente du côté le plus récent, a été annulée : elle ne revient pas
    let l = union(a, key === 'pauses' ? b.filter((p) => p.end || a.some((x) => x.id === p.id)) : b, LISTS[key]);
    if (key === 'programs') { let on = false; l = l.map((p) => (p.active ? (on ? { ...p, active: false } : ((on = true), p)) : p)); }
    return l;
  }
  if (!plain(a)) return empty(a) ? b : a; if (!plain(b)) return a;
  if (empty(a)) return b; if (empty(b)) return a;
  const def = DEFAULTS[key];
  if (def) {
    const out = fill(a, b, 0);
    for (const [k, v] of Object.entries(b)) if (!empty(v) && (empty(a[k]) || (k in def && alike(a[k], def[k])))) out[k] = v;
    return out;
  }
  if (key === 'prog') return a.start !== b.start ? a : fill(a, b, 1); // deux programmes différents ne se mélangent pas
  if (key === 'run') { const vmas = union(a.vmas || [], b.vmas || [], 'date').sort((x, y) => x.date.localeCompare(y.date)); return { ...(a.id !== b.id ? a : fill(a, b, 1)), ...(vmas.length ? { vmas } : {}) }; }
  if (key === 'pantry' || key === 'paths') { const out = { ...b, ...a }; for (const k of Object.keys(a)) if (b[k]) out[k] = later(a[k], b[k]); return out; }
  if (key === 'nutri') { const feel = union(a.feel || [], b.feel || [], 'date').sort((x, y) => String(x.date).localeCompare(String(y.date))); return { ...fill(a, b, 0), ...(feel.length ? { feel } : {}) }; }
  return fill(a, b, 1);
}

// Une fiche de jour : chaque repas garde un seul auteur, jamais un mélange de deux plats
function mergeDay(n, o) {
  const out = fill(n, o, 0);
  for (const k of ['meals', 'habits', 'foodNotes', 'felt', 'health', 'care']) if (plain(n[k]) && plain(o[k])) out[k] = { ...o[k], ...n[k] };
  if (plain(n.checkin) && plain(o.checkin)) out.checkin = fill(n.checkin, o.checkin, 1);
  return out;
}

const chosen = (p) => !!p && (Object.values(p.days || {}).some((d) => Object.values(d || {}).some((m) => m?.pin)) || (plain(p.shopping) && Object.values(p.shopping).some((v) => !empty(v))));
const pickPlan = (n, o) => (chosen(o) && !chosen(n) ? o : n); // des menus créés tout seuls ne remplacent pas des menus choisis

const index = (rows, name) => new Map((rows || []).map((r) => [name === 'kv' ? r.key : r.id, r]));
const act = (w) => `${w.date}|${w.activity || w.title || ''}|${w.minutes ?? ''}`;

// here, file : { table: [lignes] }. Renvoie les lignes à écrire et ce qui va changer, sans rien écrire.
export function mergeAll(here, file) {
  const rows = []; const n = { add: 0, same: 0, mixed: 0 }; const by = {}; const from = {};
  const merged = { days: new Map() };
  for (const name of ['days', 'workouts', 'measurements', 'photos', 'kv', 'plans']) {
    const mine = index(here[name], name); by[name] = 0;
    for (const f of file[name] || []) {
      const id = name === 'kv' ? f.key : f.id; if (name === 'kv' && DEVICE_KEYS.includes(id)) continue;
      const m = mine.get(id);
      if (!m) { rows.push([name, f]); n.add++; by[name]++; if (name === 'days') { merged.days.set(id, f); from[id] = () => 'file'; } continue; }
      if (name === 'photos') { n.same++; continue; }
      const fresh = (f.updatedAt || 0) > (m.updatedAt || 0); const a = fresh ? f : m; const b = fresh ? m : f;
      let out;
      if (name === 'kv') out = { ...a, value: mergeKv(id, a, b) };
      else if (name === 'days') { out = mergeDay(a, b); merged.days.set(id, out); from[id] = (s) => (a.meals?.[s] ? (fresh ? 'file' : 'here') : (fresh ? 'here' : 'file')); }
      else if (name === 'plans') out = pickPlan(a, b);
      else out = fill(a, b, 0);
      out = { ...out, updatedAt: Math.max(f.updatedAt || 0, m.updatedAt || 0) };
      if (name === 'plans') out = follow(out, m, f, merged.days, from);
      if (alike(out, m)) { n.same++; continue; }
      rows.push([name, out]); n.mixed++;
    }
  }
  const known = new Map((here.workouts || []).map((w) => [act(w), w.id])); const ids = new Set((here.workouts || []).map((w) => w.id));
  const twins = (file.workouts || []).filter((w) => !ids.has(w.id) && known.has(act(w))).map((w) => w.date);
  return { rows, ...n, by, twins };
}
// Un repas noté doit rester celui du menu où il a été noté
function follow(plan, here, file, days, from) {
  const out = { ...plan, days: { ...plan.days } };
  for (const d of Object.keys(out.days)) {
    const meals = days.get(d)?.meals; if (!meals) continue; out.days[d] = { ...out.days[d] };
    for (const s of Object.keys(meals)) { const src = (from[d](s) === 'file' ? file : here).days?.[d]?.[s]; if (src) out.days[d][s] = src; }
  }
  return out;
}

const filled = (d) => Object.entries(d).some(([k, v]) => !['id', 'updatedAt', 'waterGoal'].includes(k) && !empty(v) && v !== 0);
export function summary(data) {
  const days = (data.days || []).filter(filled); const kv = index(data.kv, 'kv'); const dates = [...days.map((d) => d.id), ...(data.workouts || []).map((w) => w.date)].sort();
  const s = { days: days.length, workouts: (data.workouts || []).length, measurements: (data.measurements || []).length, photos: (data.photos || []).length, plans: (data.plans || []).length, from: dates[0] || null, to: dates.at(-1) || null, name: kv.get('profile')?.value?.firstName || '' };
  return { ...s, real: !!(s.days || s.workouts || s.measurements || s.photos || kv.get('onboarded')?.value) };
}
