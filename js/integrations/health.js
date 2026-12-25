// Apple Santé : import par un raccourci iPhone et le presse-papiers.
//
// Une application web n'a PAS accès à HealthKit (réservé aux apps natives). Un raccourci
// (app Raccourcis) lit donc les pas ou le sommeil, les copie, et TATAKAE les colle sur demande.
// Pas de lien « tatakae/?pas=… » : une donnée de santé n'a rien à faire dans une adresse, et sur
// iPhone un lien ouvre Safari, dont les données sont séparées de l'app de l'écran d'accueil.
//
// Format, une ligne par jour ou par morceau de nuit (les dates françaises sont comprises) :
//   pas 25 déc. 2026 = 8432
//   sommeil 25 déc. 2026 à 07:12 = 1:35:00 Profond
// Rangé dans day.health = { steps, sleepHours } : jamais mélangé aux saisies ni aux points.
import { today, addDays, key } from '../core/dates.js';

const MONTHS = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'];
const EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const flat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').trim().toLowerCase();
const iso = (y, m, d) => { const k = key(new Date(y, m - 1, d)); return +k.slice(5, 7) === m && +k.slice(8) === d ? k : null; };

function readDate(s) {
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/); if (m) return iso(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  const month = (w) => { const i = MONTHS.findIndex((x) => w.startsWith(x)); return (i >= 0 ? i : EN.findIndex((x) => w.startsWith(x))) + 1; };
  m = s.match(/(\d{1,2})(?:er)? ([a-z]{3,})\.? (\d{4})/); if (m && month(m[2])) return iso(+m[3], month(m[2]), +m[1]);
  m = s.match(/([a-z]{3,})\.? (\d{1,2}), (\d{4})/); if (m && month(m[1])) return iso(+m[3], month(m[1]), +m[2]);
  if (/\bhier\b/.test(s)) return addDays(today(), -1);
  return /\d/.test(s) ? null : today(); // rien d'écrit : aujourd'hui ; date illisible : ligne ignorée
}
function readSteps(s) {
  const m = s.replace(/(\d) (?=\d{3}(\D|$))/g, '$1').match(/\d+(?:[.,]\d+)*/); if (!m) return null;
  const n = /^\d{1,3}([.,]\d{3})+$/.test(m[0]) ? +m[0].replace(/[.,]/g, '') : parseFloat(m[0].replace(',', '.'));
  return Math.round(n);
}
function readHours(s) { // 7:32:10 | 7 h 32 | 45 min | 27120 (secondes) | 7,5
  let m = s.match(/(\d+):(\d{2})(?::(\d{2}))?/); if (m) return +m[1] + +m[2] / 60 + (+m[3] || 0) / 3600;
  const h = s.match(/(\d+(?:[.,]\d+)?) ?h/); const mn = s.match(/(\d+(?:[.,]\d+)?) ?m/) || s.match(/h[a-z]*,? ?(\d+)/); const sec = s.match(/(\d+) ?s/);
  const f = (x) => (x ? parseFloat(x[1].replace(',', '.')) : 0);
  if (h || mn || sec) return f(h) + f(mn) / 60 + f(sec) / 3600;
  m = s.replace(/(\d) (?=\d{3}(\D|$))/g, '$1').match(/\d+(?:[.,]\d+)?/); if (!m) return null;
  const n = parseFloat(m[0].replace(',', '.')); return n > 24 ? n / 3600 : n;
}

// Texte collé → [{ date, steps?, sleepHours? }], lignes non comprises comptées.
export function parseHealth(text) {
  const by = {}; let skipped = 0; const t = today();
  const lines = String(text || '').slice(0, 60000).split(/\r?\n/).map(flat).filter(Boolean);
  for (const l of lines) {
    const kind = /^(pas|steps?)\b/.test(l) ? 'steps' : /^(sommeil|sleep)\b/.test(l) ? 'sleep' : null;
    if (!kind) { skipped++; continue; }
    const rest = l.replace(/^[a-z]+ ?:? ?/, ''); const i = rest.indexOf('=');
    const left = i >= 0 ? rest.slice(0, i) : ''; const right = i >= 0 ? rest.slice(i + 1) : rest;
    let date = readDate(left);
    if (kind === 'sleep') {
      if (/eveil|awake|au lit|in ?bed/.test(right)) continue; // temps au lit et réveils : pas du sommeil
      const hour = left.match(/(\d{1,2}):\d{2}/); if (date && hour && +hour[1] >= 18) date = addDays(date, 1); // début de nuit : nuit du lendemain
    }
    const v = kind === 'steps' ? readSteps(right) : readHours(right);
    if (!date || date > t && kind === 'steps' || date > addDays(t, 1) || date < addDays(t, -400) || v == null || !(v >= 0)) { skipped++; continue; }
    const d = (by[date] ||= { date }); const k = kind === 'steps' ? 'steps' : 'sleepHours'; d[k] = (d[k] || 0) + v;
  }
  const list = [];
  for (const d of Object.values(by)) { // valeurs impossibles : écartées plutôt que corrigées
    if (d.steps > 100000) { delete d.steps; skipped++; }
    if (d.sleepHours != null) { d.sleepHours = Math.round(d.sleepHours * 10) / 10; if (d.sleepHours > 16 || d.sleepHours < 0.5) { delete d.sleepHours; skipped++; } }
    if (d.steps != null || d.sleepHours != null) list.push(d);
  }
  return { list: list.sort((a, b) => b.date.localeCompare(a.date)), skipped };
}
export const sleepOf = (d) => d?.checkin?.sleepHours ?? d?.health?.sleepHours ?? null; // la saisie à la main garde la priorité
