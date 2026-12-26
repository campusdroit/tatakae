// Affichage : « Muscles de la semaine » (Sport) et « Bilan du mois » (Progrès).
import { empty } from '../art/blank.js';
import { state } from '../core/state.js';
import { today, addDays, weekStart, monthKey, monthName } from '../core/dates.js';
import { icon, habitIcon } from '../core/icons.js';
import { sec } from '../core/layout.js';
import { esc, plural, fmtNum, bar } from '../core/ui.js';
import { muscles as names, recovery } from '../core/training.js';
import { SPORTS, distSports, distText, totalMeters } from '../core/distance.js';
import { musclesOf, monthReport, shiftMonth } from '../core/report.js';
import { MUSCLES } from '../data/library.js';
import { muscleMap } from '../art/muscles.js';
import { monthGrid, winList } from './home.js';
import { app } from '../app.js';

let week = 'now'; let month = null; // mois affiché : lu dans l'adresse (?mois=2026-11), sinon le mois en cours
const low = (s) => s.toLowerCase();
// Kilomètres du mois, par sport : ils ne s'additionnent pas entre eux
const dist = (x) => distSports(x.workouts).map((k) => `${low(SPORTS[k].name)} ${distText(x.workouts.reduce((s, w) => s + (w.activity === k ? totalMeters(w) : 0), 0), k)}`).join(', ');
const join = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] || '');

// Silhouette et séries par muscle, à partir de musclesOf()
function muscleBody(m, max = 6) {
  const top = m.main[0]?.[1] || 1; const rest = m.main.slice(max).map(([k]) => k);
  return `<div class="mus-row wk">${muscleMap([...m.main.map(([k]) => k), ...(m.heart ? ['coeur'] : [])], m.help.map(([k]) => k))}
    <div>${m.main.slice(0, max).map(([k, n]) => `<div class="mu"><span>${MUSCLES[k]}</span><span class="num subtle">${plural(n, 'série', 'séries')}</span>${bar(n / top)}</div>`).join('') || '<p class="muted">Du cardio, sans travail musculaire ciblé.</p>'}</div></div>
    ${rest.length ? `<p class="small" style="margin:var(--sp-3) 0 0">Aussi travaillés : ${esc(low(names(rest)))}.</p>` : ''}
    <p class="small muted" style="margin:var(--sp-3) 0 0"><span class="key k1"></span>Visés${m.help.length ? ` <span class="key k2" style="margin-left:var(--sp-3)"></span>Ont aidé : ${esc(low(names(m.help.map(([k]) => k))))}` : ''}</p>`;
}

export function musclesSec(workouts) {
  const t = today(); const from = addDays(weekStart(t), week === 'now' ? 0 : -7); const m = musclesOf(workouts.filter((w) => w.date >= from && w.date <= addDays(from, 6)));
  const rec = recovery(workouts); const tired = Object.keys(rec).filter((k) => rec[k].date >= addDays(t, -1));
  return sec('Muscles travaillés', `${m.main.length || m.heart ? muscleBody(m) : empty(`${week === 'now' ? 'Rien de noté pour l’instant cette semaine. Ta prochaine séance s’affichera ici.' : 'Aucune séance notée la semaine dernière.'}`, { art: 'sentier', row: true })}
    ${week === 'now' && tired.length ? `<p class="note" style="margin-top:var(--sp-4)">${icon('leaf')}<span>Travaillés hier ou aujourd’hui, à laisser récupérer : ${esc(low(names(tired)))}.</span></p>` : ''}`,
  { link: `<div class="segmented" role="group" aria-label="Semaine">${[['now', 'Cette semaine'], ['last', 'Semaine passée']].map(([k, l]) => `<button data-a="muWeek" data-v="${k}" aria-pressed="${week === k}">${l}</button>`).join('')}</div>`, cls: 'mus-sec' });
}

export function monthView({ days, workouts }, query = {}) {
  const t = today(); const cur = monthKey(t); month = /^\d{4}-(0[1-9]|1[0-2])$/.test(query.mois || '') && query.mois <= cur ? query.mois : cur;
  const r = monthReport(month, { days, workouts, habits: state.habits, profile: state.profile }, t); const { cur: c, prev: p } = r;
  const name = monthName(month); const before = monthName(r.prevKey).split(' ')[0].toLowerCase();
  const nav = `<div class="daynav"><button class="icon-btn ghost" data-a="moGo" data-d="-1" aria-label="Mois précédent" ${r.hasPrev ? '' : 'disabled'}>${icon('left')}</button><h2>${esc(name)}</h2><button class="icon-btn ghost" data-a="moGo" data-d="1" aria-label="Mois suivant" ${r.hasNext ? '' : 'disabled'}>${icon('right')}</button></div>`;
  if (r.empty) return `<section class="sec">${nav}${empty(`${c.paused ? 'Tu étais en pause. Rien n’était attendu, et rien n’est perdu.' : r.now ? 'Le mois commence. Ton bilan se remplira avec ce que tu notes.' : 'Rien de noté ce mois-là. Ça arrive, et rien n’est perdu.'}`, { art: 'sentier' })}</section>`;
  const time = (v) => (v >= 120 ? `${fmtNum(v / 60, 1)} h` : `${Math.round(v)} min`);
  const was = (v) => (p ? `<small class="was num">${v} en ${esc(before)}</small>` : '');
  const cell = (v, u, label, old) => `<div><b>${v}${u ? `<small> ${u}</small>` : ''}</b><span>${label}</span>${old}</div>`;
  const [tv, tu] = time(c.minutes).split(' ');
  const feel = [['bolt', 'Énergie', 'energy', ' sur 5'], ['moon', 'Sommeil', 'sleep', ' h'], ['heart', 'Humeur', 'mood', ' sur 5']].filter((x) => c[x[2]] != null);
  const span = Math.max(1, c.span); const hs = c.habits.filter((x) => x.n); const old = Object.fromEntries((p?.habits || []).map((x) => [x.h.id, x.n]));
  return `<div class="split"><div><section class="sec">${nav}${monthGrid(workouts, month)}
      <div class="facts mo">${cell(c.sessions, '', c.sessions > 1 ? 'séances et activités' : 'séance ou activité', was(p?.sessions))}${cell(tv, tu, 'en mouvement', was(p && time(p.minutes)))}${cell(c.water, '', c.water > 1 ? 'jours bien hydratés' : 'jour bien hydraté', was(p?.water))}</div>
      ${c.active ? `<p style="margin:var(--sp-4) 0 0">Tu as bougé ${plural(c.active, 'jour', 'jours')}${c.muscles.main.length ? `. Muscles les plus travaillés : ${esc(join(c.muscles.main.slice(0, 2).map(([k]) => low(MUSCLES[k]))))}` : ''}.</p>` : ''}
      ${dist(c) ? `<p style="margin:var(--sp-2) 0 0">Distances : ${dist(c)}.${p && dist(p) ? ` <span class="subtle">En ${esc(before)} : ${dist(p)}.</span>` : ''}</p>` : ''}
      <p class="hint" style="margin:var(--sp-3) 0 0">${p ? (r.partial ? `Comparé aux mêmes jours, du 1er au ${Number(p.to.slice(8))} ${esc(before)}. Un mois plus calme n’efface rien.` : `Comparé au mois de ${esc(before)}. Un mois plus calme n’efface rien.`) : c.paused ? `${plural(c.paused, 'jour', 'jours')} de pause ce mois-ci : pas de comparaison, ce ne serait pas juste.` : r.pausePrev ? `Tu as fait une pause en ${esc(before)} : pas de comparaison, ce ne serait pas juste.` : r.now ? 'La comparaison viendra le mois prochain.' : 'Le mois d’avant n’était pas encore suivi : rien à comparer.'}</p></section>
      ${r.wins.length ? sec('Ce qui a progressé', winList(r.wins.slice(0, 4))) : ''}
    </div><div>
      ${c.muscles.main.length || c.muscles.heart ? sec('Muscles travaillés', muscleBody(c.muscles)) : ''}
      ${hs.length ? sec('Habitudes', hs.map((x) => `<div class="goal" style="--c:var(--sage)"><div class="row between"><span class="row" style="gap:var(--sp-2)">${habitIcon(x.h)}${esc(x.h.label)}</span><span class="num">${plural(x.n, 'jour', 'jours')}</span></div>${bar(Math.min(1, x.n / span))}${p ? `<small class="was num">${old[x.h.id] || 0} en ${esc(before)}</small>` : ''}</div>`).join(''), { link: '<a class="link" href="#/progres/habitudes">Mes habitudes</a>' }) : ''}
      ${feel.length ? sec('Comment tu allais', `<div class="list">${feel.map(([ic, l, k, u]) => `<div class="list-item"><span class="thumb fg-ic">${icon(ic)}</span><span class="grow"><span class="nm">${l}</span>${p?.[k] != null ? `<br><span class="subtle num">${fmtNum(p[k], 1)}${u} en ${esc(before)}</span>` : ''}</span><b class="num">${fmtNum(c[k], 1)}${u}</b></div>`).join('')}</div><p class="hint" style="margin:var(--sp-2) 0 0">Moyennes des jours où tu l’as noté.</p>`) : ''}
    </div></div>`;
}

export const reportActions = {
  muWeek(el) { week = el.dataset.v; app.refresh(); },
  moGo(el) { history.replaceState(null, '', `#/progres/bilan?mois=${shiftMonth(month, Number(el.dataset.d))}`); app.refresh(); },
};
