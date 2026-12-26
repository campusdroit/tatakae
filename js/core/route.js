// Parcours préparés : longueur, durée estimée, suivi pendant une sortie et indications. Fonctions pures.
// Un parcours : { id, name, act, way: [[lon, lat]], loop, snap, pts: [[lon, lat]], steps: [{ m, text }], meters, up, straight, createdAt }
// Le suivi marche sans réseau parce que tout est déjà dans le parcours ; aucun nouvel itinéraire n'est calculé en route.
import { between } from './gps.js';
import { perfOf } from './distance.js';
import { addDays } from './dates.js';

const gap = (a, b) => between({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] });
export function cumul(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + gap(pts[i - 1], pts[i])); return c; }
export const lengthOf = (pts) => cumul(pts).at(-1) || 0;
// Points régulièrement espacés, pour interroger les altitudes sans tout envoyer
export function sample(pts, max = 150) {
  const c = cumul(pts); const T = c.at(-1); if (!(T > 0)) return pts.slice(0, 1); const n = Math.min(max, Math.max(2, Math.ceil(T / 25) + 1)); const out = []; let i = 1;
  for (let k = 0; k < n; k++) { const s = (T * k) / (n - 1); while (i < pts.length - 1 && c[i] < s) i += 1; const r = c[i] > c[i - 1] ? Math.min(1, (s - c[i - 1]) / (c[i] - c[i - 1])) : 0; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * r, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * r]); }
  return out;
}

// Durée : d'abord ta vitesse habituelle des trois derniers mois, sinon une allure de marche courante. Pour courir, rien sans tes données.
export function estimate(r, workouts, today) {
  const l = workouts.filter((w) => w.activity === r.act && w.date >= addDays(today, -90) && w.date <= today).map(perfOf).filter((p) => p && p.sec > 300);
  const own = l.length ? l.reduce((s, p) => s + p.meters, 0) / l.reduce((s, p) => s + p.sec, 0) : null;
  const v = own || { walk: 4.5 / 3.6, hike: 4 / 3.6 }[r.act]; if (!v) return null;
  return { sec: r.meters / v + (r.act === 'hike' && !own && r.up ? r.up * 6 : 0), own: !!own };
}

// ---------- Suivi ----------
const OFF = 45; const BACK = 30; // m : écart qui alerte, puis qui rassure
export const newFollow = () => ({ m: 0, d: null, off: false, n: 0, near: false, end: false });
function nearest(pts, c, fix, from, to) { // projection sur le tracé, entre deux distances depuis le départ
  const kx = 111320 * Math.cos((fix.lat * Math.PI) / 180); const ky = 110574; let best = { d: Infinity, m: 0 };
  for (let i = 1; i < pts.length; i++) {
    if (c[i] < from || c[i - 1] > to) continue;
    const ax = (pts[i - 1][0] - fix.lon) * kx; const ay = (pts[i - 1][1] - fix.lat) * ky; const bx = (pts[i][0] - fix.lon) * kx; const by = (pts[i][1] - fix.lat) * ky; const dx = bx - ax; const dy = by - ay; const q = dx * dx + dy * dy;
    let r = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0; const L = c[i] - c[i - 1]; if (L > 0) r = Math.max((from - c[i - 1]) / L, Math.min((to - c[i - 1]) / L, r));
    const d = Math.hypot(ax + r * dx, ay + r * dy); if (d < best.d - 0.5) best = { d, m: c[i - 1] + r * L };
  }
  return best;
}
// `c` : cumul(pts), calculé une fois. On cherche d'abord un peu plus loin : une boucle qui se recroise ne trompe pas le suivi.
export function follow(f, pts, c, fix) {
  const T = c.at(-1); let b = nearest(pts, c, fix, Math.max(0, f.m - 60), Math.min(T, f.m + Math.min(400, T * 0.3)));
  if (b.d > OFF && f.n >= 3) { const x = nearest(pts, c, fix, f.m, T); if (x.d <= BACK) b = x; } // raccourci : on reprend plus loin
  const far = b.d > Math.max(OFF, Math.min(fix.acc || 0, 35) * 1.5); const n = far ? f.n + 1 : b.d <= BACK ? 0 : f.n; const near = f.near || b.d <= OFF;
  const m = far ? f.m : b.m; return { m, d: b.d, n, near, off: near && (n >= 3 || (f.off && b.d > BACK)), end: f.end || (near && !far && T - m < 25) };
}
export function nextStep(r, m) { const s = (r.steps || []).find((x) => x.m > m + 5); return s ? { in: s.m - m, text: s.text } : null; }

const TURN = { left: 'à gauche', right: 'à droite', 'slight left': 'légèrement à gauche', 'slight right': 'légèrement à droite', 'sharp left': 'franchement à gauche', 'sharp right': 'franchement à droite', uturn: 'demi-tour' };
const FULL = { r: 'rue', av: 'avenue', bd: 'boulevard', che: 'chemin', pl: 'place', all: 'allée', imp: 'impasse', rte: 'route', sq: 'square', q: 'quai', pas: 'passage' }; // abréviations de l'IGN
const nice = (s) => s.toLowerCase().replace(/^(\w+)\.? (?=\S)/, (x, k) => (FULL[k] ? `${FULL[k]} ` : x)).replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Les|Et|Au|Aux|D|L)\b(?=[\s'’])/g, (x) => x.toLowerCase()).replace(/^./, (x) => x.toUpperCase());
// Étapes de l'IGN → indications en français, placées à leur distance depuis le début du tronçon
export function readSteps(portions, base = 0) {
  const out = []; let m = base;
  for (const s of portions.flatMap((p) => p.steps || [])) {
    const t = s.instruction || {}; const mod = TURN[t.modifier];
    if (!['depart', 'arrive', 'new name', 'notification'].includes(t.type) && mod) out.push({ m, text: `${mod === 'demi-tour' ? 'Demi-tour' : `${/roundabout|rotary/.test(t.type) ? 'Au rond-point, ' : ''}${mod}`.replace(/^./, (x) => x.toUpperCase())}${s.attributes?.name?.trim?.() ? `, ${nice(s.attributes.name.trim())}` : ''}` });
    m += s.distance || 0;
  }
  return out;
}
export const stepDist = (m) => (m < 30 ? 'Maintenant' : `Dans ${m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`}`);
