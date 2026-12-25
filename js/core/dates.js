// Dates en heure locale, clés au format AAAA-MM-JJ.

const pad = (n) => String(n).padStart(2, '0');

export function key(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parse(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const today = () => key(new Date());
export function addDays(k, n) {
  const d = parse(k); d.setDate(d.getDate() + n); return key(d);
}
export function diffDays(a, b) { // b - a en jours
  return Math.round((parse(b) - parse(a)) / 86400000);
}
// 0 = lundi … 6 = dimanche
export function weekday(k) { return (parse(k).getDay() + 6) % 7; }
// Numéro de jour JS (0 = dimanche) utilisé dans les réglages : 1 = lundi … 0 = dimanche
export function jsDay(k) { return parse(k).getDay(); }
export function weekStart(k = today()) { return addDays(k, -weekday(k)); }
export function weekDays(k = today()) { const s = weekStart(k); return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(s, i)); }
export function monthKey(k) { return k.slice(0, 7); }

const fmt = (opts) => new Intl.DateTimeFormat('fr-FR', opts);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDate = (k = today()) => cap(fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(parse(k)));
export const shortDate = (k) => fmt({ day: 'numeric', month: 'short' }).format(parse(k));
export const dayName = (k) => cap(fmt({ weekday: 'long' }).format(parse(k)));
export const dayShort = (k) => cap(fmt({ weekday: 'short' }).format(parse(k))).replace('.', '');
export const monthName = (mk) => cap(fmt({ month: 'long', year: 'numeric' }).format(parse(mk + '-01')));

export const DAY_LABELS = [
  { js: 1, label: 'Lun' }, { js: 2, label: 'Mar' }, { js: 3, label: 'Mer' }, { js: 4, label: 'Jeu' },
  { js: 5, label: 'Ven' }, { js: 6, label: 'Sam' }, { js: 0, label: 'Dim' },
];

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

// Petit générateur pseudo-aléatoire déterministe (menus stables pour une semaine donnée)
export function seeded(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
