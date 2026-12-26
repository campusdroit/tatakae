// Distances : saisie, vitesse, allure, cumuls et records. Fonctions pures.
// Une activité garde sa distance en mètres (`meters`) et, si elle est connue, sa durée exacte en secondes (`sec`).
// Rien n'est inventé : sans distance, il n'y a ni vitesse, ni allure, ni record.
import { addDays, weekStart } from './dates.js';

// unit : unité de saisie · opt : distance accessoire · rate : ce que l'on affiche (allure, vitesse ou allure de nage)
// max : vitesse moyenne au-delà de laquelle la saisie est presque sûrement une erreur
export const SPORTS = {
  run: { unit: 'km', rate: 'pace', max: 24, name: 'Course' },
  walk: { unit: 'km', rate: 'pace', max: 10, name: 'Marche' },
  hike: { unit: 'km', rate: 'pace', max: 12, name: 'Randonnée' },
  bike: { unit: 'km', rate: 'speed', max: 60, name: 'Vélo' },
  swim: { unit: 'm', rate: 'swim', max: 8, name: 'Natation' },
  team: { unit: 'km', opt: true, rate: null, max: 20, name: 'Sport collectif' },
  other: { unit: 'km', opt: true, rate: 'speed', max: 60, name: 'Autre' },
};
export const hasDistance = (act) => !!SPORTS[act];

const fr = (n, d) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d });
const pad = (n) => String(n).padStart(2, '0');

// « 5,2 », « 5.2 km », « 1 500 » → nombre ; vide → null ; illisible, nul ou négatif → NaN
export function parseNum(text) {
  const s = String(text ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(/(km|m)$/i, '').replace(',', '.');
  if (!s) return String(text ?? '').trim() ? NaN : null;
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return NaN;
  const n = Number(s); return n > 0 ? n : NaN;
}
export const toMeters = (n, unit) => Math.round(unit === 'm' ? n : n * 1000);

export const secOf = (w) => (w.sec > 0 ? w.sec : (w.minutes || 0) * 60);
export const kmh = (meters, sec) => (meters > 0 && sec > 0 ? (meters / sec) * 3.6 : null);
export const paceOf = (meters, sec) => (meters > 0 && sec > 0 ? sec / (meters / 1000) : null); // secondes par km

export function clock(sec) { // 27:30, 1:02:05
  const s = Math.max(0, Math.round(sec)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}
export const paceText = (sec) => `${clock(sec)} min/km`;
export const speedText = (v) => `${fr(v, 1)} km/h`;
export const distText = (m, act) => (act === 'swim' && m < 10000 ? `${fr(m, 0)} m` : `${fr(m / 1000, 2)} km`);
export const swimText = (meters, sec) => `${clock(sec / (meters / 100))} aux 100 m`;

// Performance d'une activité. Pour un test de VMA, seules les six minutes comptent.
export function perfOf(w) {
  const act = w.activity; const S = SPORTS[act]; if (w.kind !== 'activity' || !S) return null;
  const meters = w.run?.test?.m || w.meters; const sec = w.run?.test ? w.run.test.sec : secOf(w); if (!(meters > 0)) return null;
  return { act, meters, sec, speed: S.rate ? kmh(meters, sec) : null, pace: S.rate === 'pace' ? paceOf(meters, sec) : null };
}
// Textes prêts à afficher : allure d'abord à pied, vitesse d'abord à vélo
export function rates(act, meters, sec) {
  const S = SPORTS[act]; if (!S?.rate || !(meters > 0) || !(sec > 0)) return [];
  const v = speedText(kmh(meters, sec));
  return S.rate === 'pace' ? [paceText(paceOf(meters, sec)), v] : S.rate === 'swim' ? [swimText(meters, sec), v] : [v];
}
export function perfText(w) {
  const p = perfOf(w); return [p && distText(p.meters, p.act), p && rates(p.act, p.meters, p.sec)[0], w.mill && millText(w.mill)].filter(Boolean).join(', ');
}

// ---------- Tapis ----------
// Une marche ou une course sur tapis reste une activité `walk` ou `run`, avec `mill: { inc }` : pente moyenne en %, 0 à plat.
export const MAX_INC = 40;
export function parseInc(text) { // vide → 0 ; illisible ou hors limites → NaN
  const s = String(text ?? '').replace(/[\s%\u00a0\u202f]/g, '').replace(',', '.'); if (!s) return 0; const n = /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; return n <= MAX_INC ? Math.round(n * 10) / 10 : NaN;
}
export const millText = (mill) => (mill.inc ? `tapis à ${fr(mill.inc, 1)} %` : 'tapis à plat');
export const climbOf = (meters, inc) => (meters > 0 && inc > 0 ? Math.round((meters * inc) / Math.hypot(100, inc)) : 0); // m montés
// Tapis fait dans une séance en salle (`ex[].mill`) : lu comme une activité, pour que ses kilomètres comptent. Rien n'est écrit en double.
const MILL = { treadmill: 'walk', 'treadmill-run': 'run' }; export const millAct = (ex) => MILL[ex] || null; const seen = new WeakMap();
export const legsOf = (w) => (w.ex || []).flatMap((i, k) => { const sec = (i.sets || []).reduce((s, x) => s + (x.sec || 0), 0); return MILL[i.ex] && i.mill?.m > 0 && sec ? [{ id: `${w.id}:${k}`, leg: w.id, kind: 'activity', activity: MILL[i.ex], title: w.title, date: w.date, createdAt: w.createdAt, minutes: Math.max(1, Math.round(sec / 60)), sec, meters: i.mill.m, mill: { inc: i.mill.inc || 0 }, pain: w.pain || [] }] : []; });
export function withMill(workouts) {
  if (seen.has(workouts)) return seen.get(workouts); const out = workouts.some((w) => w.ex) ? workouts.flatMap((w) => { const l = legsOf(w); return l.length ? [w, ...l] : [w]; }) : workouts;
  seen.set(workouts, out); seen.set(out, out); return out;
}
// Une saisie qui donne une vitesse impossible est refusée, avec l'explication
export function checkEntry(act, meters, sec) {
  const S = SPORTS[act]; if (!S || !meters) return null;
  if (!(sec > 0)) return 'Ajoute la durée.';
  if (meters < 10) return 'Cette distance paraît trop courte. Vérifie l’unité.';
  const v = kmh(meters, sec);
  return v > S.max ? `Cela ferait ${speedText(v)} de moyenne. Vérifie la distance, l’unité ou la durée.` : null;
}

// ---------- Cumuls ----------
export const totalMeters = (w) => (w.kind === 'activity' && w.meters > 0 ? w.meters : 0);
export function totals(workouts, act, today) {
  const l = withMill(workouts).filter((w) => w.activity === act && totalMeters(w) && w.date <= today);
  const sum = (from) => l.filter((w) => w.date >= from).reduce((s, w) => s + w.meters, 0);
  return { n: l.length, week: sum(weekStart(today)), month: sum(`${today.slice(0, 7)}-01`), year: sum(`${today.slice(0, 4)}-01-01`), all: sum('') };
}
// Sports pour lesquels au moins une distance est notée, du plus pratiqué au moins pratiqué
export function distSports(workouts) {
  const n = {}; for (const w of withMill(workouts)) if (totalMeters(w) && SPORTS[w.activity]) n[w.activity] = (n[w.activity] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a]);
}
export function weekly(workouts, act, today, weeks = 10) { // y = km ; une semaine sans distance vaut null
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, i) => { const from = addDays(first, 7 * i); const to = addDays(from, 6); const m = withMill(workouts).reduce((s, w) => s + (w.activity === act && w.date >= from && w.date <= to ? totalMeters(w) : 0), 0); return { x: from, y: m ? m / 1000 : null }; });
}

// ---------- Records ----------
// Une moyenne ne se compare qu'à distance voisine : d'où les seuils. Les tests de VMA n'y entrent pas.
const FLOORS = { run: [2000, 5000, 10000, 21097], bike: [5000, 20000, 50000], swim: [200, 1000] };
const asRate = (act, p) => rates(act, p.meters, p.sec)[0];
const hurt = (w) => (w.pain || []).length > 0;
export function records(workouts, act) {
  const l = withMill(workouts).filter((w) => w.activity === act && !w.run?.test && !hurt(w)).map((w) => ({ w, p: perfOf(w) })).filter((x) => x.p); if (!l.length) return [];
  const best = (list, v) => list.reduce((m, x) => (v(x) > v(m) || (v(x) === v(m) && x.w.date < m.w.date) ? x : m));
  const far = best(l, (x) => x.p.meters); const long = best(l, (x) => x.p.sec);
  const out = [{ id: 'dist', label: 'Plus longue distance', v: far.p.meters, text: distText(far.p.meters, act), date: far.w.date }, { id: 'time', label: 'Plus longue durée', v: long.p.sec, text: clock(long.p.sec), date: long.w.date }];
  for (const f of FLOORS[act] || []) {
    const ok = l.filter((x) => x.p.meters >= f && x.p.speed); if (!ok.length) continue;
    const top = best(ok, (x) => x.p.speed);
    out.push({ id: `v${f}`, label: `${SPORTS[act].rate === 'speed' ? 'Meilleure vitesse' : 'Meilleure allure'} moyenne sur ${f === 21097 ? 'un semi' : distText(f, act)} ou plus`, v: top.p.speed, text: asRate(act, top.p), date: top.w.date });
  }
  return out;
}
// Records battus par `w` : il faut une activité antérieure comparable, et aucune gêne
export function distGains(w, before) {
  if (!perfOf(w) || hurt(w) || w.run?.test) return [];
  const old = Object.fromEntries(records(before.filter((x) => x.id !== w.id), w.activity).map((r) => [r.id, r]));
  const now = records([w], w.activity).filter((r) => old[r.id] && r.v > old[r.id].v * 1.001);
  const name = SPORTS[w.activity].name;
  return now.map((r) => ({ id: `act:${w.activity}:${r.id}`, kind: 'record', icon: 'trophy', text: `${name}, ${r.label.charAt(0).toLowerCase()}${r.label.slice(1)} : ${r.text}`, sub: `Avant : ${old[r.id].text}` }));
}
