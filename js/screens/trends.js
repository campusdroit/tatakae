// Tendances : 4 semaines comparées aux 4 précédentes. Le poids n'est qu'une ligne parmi
// d'autres, et seulement s'il est suivi. Peu de données : on le dit, on ne conclut pas.
import { empty } from '../art/blank.js';
import { state } from '../core/state.js';
import { today, addDays, diffDays } from '../core/dates.js';
import { SPORTS, totalMeters, withMill } from '../core/distance.js';
import { icon, ACT_ICONS } from '../core/icons.js';
import { sec } from '../core/layout.js';
import { fmtNum } from '../core/ui.js';
import { series } from '../core/stats.js';
import { EX } from '../data/exercises.js';
import { weightTrend } from '../core/energy.js';
import { pausedDays } from '../core/pause.js';

const avg = (l) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null);
export function trendsView({ days, workouts, measurements }) {
  const t = today(); const mid = addDays(t, -27); const from = addDays(t, -55);
  const split = (list, d = (x) => x.x) => [list.filter((x) => d(x) >= from && d(x) < mid), list.filter((x) => d(x) >= mid && d(x) <= t)];
  const w = split(workouts, (x) => x.date); const rows = [];
  const put = (ic, l, a, b, { unit = '', eps = 0, d = 1, min = 0 } = {}) => rows.push({ ic, l, now: b == null ? null : `${fmtNum(b, d)}${unit}`, diff: a == null || b == null || min ? null : Math.abs(b - a) <= eps ? 'stable' : `${b > a ? '+' : '−'}${fmtNum(Math.abs(b - a), d)}${unit}` });
  const daysAvg = (k, min = 4) => split(series(days, k, from)).map((l) => (l.length >= min ? avg(l.map((x) => x.y)) : null));
  const en = daysAvg('energy'); put('bolt', 'Énergie', en[0], en[1], { unit: ' sur 5', eps: 0.2 });
  const sl = daysAvg('sleepHours'); put('moon', 'Sommeil', sl[0], sl[1], { unit: ' h', eps: 0.2 });
  // Moyennes sur les jours réellement suivis : quelqu'un qui commence n'est pas divisé par 28
  const seen = (d) => d.checkin || d.water || d.food?.length || Object.values(d.habits || {}).some(Boolean) || Object.keys(d.meals || {}).length;
  const first = [...days.filter(seen).map((d) => d.id), ...workouts.map((x) => x.date)].filter((d) => d <= t).sort()[0] || t;
  const raw = [first > from ? diffDays(first, mid) : 28, first > mid ? diffDays(first, t) + 1 : 28];
  const less = (mods) => [raw[0] - pausedDays(mods, first > from ? first : from, addDays(mid, -1)), raw[1] - pausedDays(mods, first > mid ? first : mid, t)];
  const span = less(['seances', 'activite']); const spanH = less(['quotidien']); // jours suivis dans chaque période, sans les pauses
  const hasOld = span[0] >= 14; const weeks = span.map((n) => Math.max(7, n) / 7);
  put('dumbbell', 'Séances et activités par semaine', hasOld ? w[0].length / weeks[0] : null, w[1].length ? w[1].length / weeks[1] : null, { eps: 0.2 });
  const end = w.map((l, i) => l.filter((x) => x.kind === 'activity').reduce((s, x) => s + (x.minutes || 0), 0) / weeks[i]);
  put('walk', 'Endurance, par semaine', hasOld ? end[0] : null, end[1] || null, { unit: ' min', eps: 5, d: 0 });
  for (const k of ['run', 'walk', 'bike', 'swim', 'hike']) { const km = w.map((l, i) => withMill(l).reduce((s, x) => s + (x.activity === k ? totalMeters(x) : 0), 0) / 1000 / weeks[i]); if (km[0] || km[1]) put(ACT_ICONS[k], `${SPORTS[k].name}, distance par semaine`, hasOld ? km[0] : null, km[1] || null, { unit: ' km', eps: 0.2 }); }
  const act = state.habits.filter((h) => h.active).map((h) => h.id);
  const hab = split(days, (x) => x.id).map((l, i) => { const n = l.filter((d) => d.habits && Object.values(d.habits).some(Boolean)); const late = i && !n.some((d) => d.id === t) ? 1 : 0; return n.length >= 4 && act.length && (i || hasOld) ? // aujourd'hui ne compte que s'il est commencé
    (n.reduce((s, d) => s + act.filter((h) => d.habits[h]).length, 0) / (Math.max(1, spanH[i] - late) * act.length)) * 100 : null; });
  put('check', 'Habitudes cochées', hab[0] == null ? null : Math.min(100, hab[0]), hab[1] == null ? null : Math.min(100, hab[1]), { unit: ' %', eps: 3, d: 0 });
  const waist = split(measurements.filter((m) => m.waist != null && m.waist !== ''), (x) => x.date).map((l) => (l.length ? Number(l.at(-1).waist) : null));
  put('scale', 'Tour de taille', waist[0], waist[1], { unit: ' cm', eps: 0.5 });

  const aid = (k) => (k === 'assisted-pullup' ? -1 : 1); // aux tractions assistées, moins d'aide est un progrès
  // Force : meilleure charge (ou répétitions) des exercices présents dans les deux périodes
  const best = (l) => { const m = {}; for (const x of l) for (const e of x.ex || []) for (const s of e.sets || []) { if (s.skipped) continue; const v = [s.kg || 0, (e.mode === 'reps' ? s.reps : s.sec) || 0]; const c = m[e.ex]; const z = aid(e.ex); if (!c || v[0] * z > c[0] * z || (v[0] === c[0] && v[1] > c[1])) m[e.ex] = v; } return m; };
  const [a, b] = w.map(best); const both = Object.keys(b).filter((k) => a[k] && EX[k]); const up = both.filter((k) => b[k][0] * aid(k) > a[k][0] * aid(k) || (b[k][0] === a[k][0] && b[k][1] > a[k][1]));
  const feel = (state.nutri.feel || []).filter((x) => x.clothes); const CL = { up: 'plus à l’aise', same: 'pareil', down: 'moins à l’aise' };
  const wt = state.settings.trackWeight ? weightTrend(measurements, t) : null;
  const text = (ic, l, v, s) => `<div class="list-item"><span class="thumb fg-ic">${icon(ic)}</span><span class="grow"><span class="nm">${l}</span><br><span class="subtle">${s}</span></span><b class="num">${v}</b></div>`;
  const known = rows.filter((r) => r.now != null); const none = rows.filter((r) => r.now == null);
  return `<div class="split">${sec(raw[1] < 28 ? 'Tes débuts' : 'Ces 4 dernières semaines', `<p class="muted">${raw[1] < 28 ? `D’après ${raw[1] > 1 ? `tes ${raw[1]} premiers jours` : 'ton premier jour'} de suivi.` : hasOld ? 'Comparées aux 4 précédentes.' : 'La comparaison viendra avec quelques semaines de plus.'} Regarde l’ensemble : aucun de ces repères ne suffit seul.${span[1] < raw[1] || span[0] < raw[0] ? ' Les jours de pause ne sont pas comptés dans les moyennes.' : ''}</p><div class="list">
      ${both.length ? text('dumbbell', 'Force', `${up.length} sur ${both.length}`, `exercice${both.length > 1 ? 's' : ''} en progrès : charge ou répétitions${up.length ? ` (${up.slice(0, 2).map((k) => EX[k].name).join(', ')})` : ''}`) : ''}
      ${known.map((r) => text(r.ic, r.l, r.now, r.diff ? (r.diff === 'stable' ? 'Stable' : `${r.diff} par rapport au mois d’avant`) : 'Pas encore de comparaison')).join('')}
      ${feel.length ? text('user', 'Dans tes vêtements', CL[feel.at(-1).clothes], 'À ton dernier point d’étape') : ''}
      ${wt ? text('scale', 'Poids', Math.abs(wt.week) < 0.1 ? 'stable' : `${wt.week > 0 ? '+' : '−'}${fmtNum(Math.abs(wt.week), 1)} kg/sem.`, 'Tendance sur six semaines, facultative') : ''}</div>
      ${!known.length && !both.length ? empty('Il faut quelques semaines de notes pour voir une tendance. Rien ne presse.', { art: 'courbe' }) : ''}`)}
    <div>${none.length || !both.length || !feel.length ? sec('Pas encore assez de notes', `<p class="muted">${[...(!both.length ? ['Force'] : []), ...none.map((r) => r.l.split(',')[0].replace(' par semaine', '')), ...(!feel.length ? ['Sensation dans tes vêtements'] : [])].join(', ')}. Tout est facultatif : suis seulement ce qui t’aide.</p>`) : ''}
    ${sec('Comment te sens-tu ?', `<p class="muted">Fatigue, faim, récupération, vêtements : un point toutes les quatre semaines suffit.</p><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="nReview">Faire le point</button>`)}
    ${sec('À garder en tête', '<p class="muted">Se peser n’est jamais obligatoire. Le muscle, l’eau et le cycle font varier la balance sans rien dire de tes efforts.</p>')}</div></div>`;
}
