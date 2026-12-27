// Bilan de la semaine : une page courte, puis une proposition. Tout le calcul est dans js/core/week.js.
import { state, saveSettings, saveWeeklyGoals } from '../core/state.js';
import { today, addDays, shortDate, weekStart } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { sec } from '../core/layout.js';
import { esc, plural, fmtNum, toast, MOODS } from '../core/ui.js';
import { empty } from '../art/blank.js';
import { weekReport, nextIdea, weekToShow } from '../core/week.js';
import { prog } from '../core/programday.js';
import { MUSCLES } from '../data/library.js';
import { weekStrip, winList } from './home.js';
import { app } from '../app.js';

let answer = null; // semaine dont la proposition a reçu une réponse
const data = ({ days, workouts }) => ({ days, workouts, habits: state.habits, profile: state.profile });
const short = (d) => shortDate(d).replace(/\.$/, '');

export function weekView(ctx, query = {}) {
  const t = today(); const q = /^\d{4}-\d\d-\d\d$/.test(query.du || '') && query.du <= t ? weekStart(query.du) : weekStart(t);
  const r = weekReport(q, data(ctx), t); const { cur: c, prev: p } = r;
  if (state.settings.weekSeen !== r.from && (r.full || r.hasNext) && !(state.settings.weekSeen > r.from)) saveSettings({ weekSeen: r.from }).catch((e) => console.error(e));
  const nav = `<div class="daynav"><button class="icon-btn ghost" data-a="wkGo" data-d="${addDays(r.from, -7)}" aria-label="Semaine précédente" ${r.hasPrev ? '' : 'disabled'}>${icon('left')}</button><h2>${r.now ? 'Cette semaine' : `Du ${esc(short(r.from))} au ${esc(short(r.end))}`}</h2><button class="icon-btn ghost" data-a="wkGo" data-d="${addDays(r.from, 7)}" aria-label="Semaine suivante" ${r.hasNext ? '' : 'disabled'}>${icon('right')}</button></div>`;
  if (r.empty) return `<section class="sec">${nav}${empty(c.paused ? 'Tu étais en pause. Rien n’était attendu, et rien n’est perdu.' : r.now ? 'La semaine commence. Ton bilan se remplira avec ce que tu notes.' : 'Rien de noté cette semaine-là. Ça arrive, et rien n’est perdu.', { art: 'sentier' })}</section>`;
  const was = (v) => (p ? `<small class="was num">${v} la semaine d’avant</small>` : ''); const fact = (v, u, l, o) => `<div><b>${v}${u ? `<small> ${u}</small>` : ''}</b><span>${l}</span>${o}</div>`;
  const feel = [c.mood != null && `Humeur : ${MOODS[Math.round(c.mood) - 1].l.toLowerCase()} en moyenne`, c.energy != null && `Énergie : ${fmtNum(c.energy, 1)} sur 5`, c.sleep != null && `Sommeil : ${fmtNum(c.sleep, 1)} h par nuit`].filter(Boolean);
  const hs = c.habits.filter((x) => x.n).slice(0, 3); const idea = nextIdea(r, { goal: state.weeklyGoals.sessions, sleepGoal: state.profile.sleepGoalHours, program: !!prog() });
  return `<div class="split"><div><section class="sec">${nav}${weekStrip(ctx.workouts, r.from)}
      <div class="facts">${fact(c.sessions, '', c.sessions > 1 ? 'séances et activités' : 'séance ou activité', was(p?.sessions))}${fact(c.minutes, 'min', 'en mouvement', was(p?.minutes))}${fact(c.water, '', c.water > 1 ? 'jours bien hydratés' : 'jour bien hydraté', was(p?.water))}</div>
      ${c.muscles.main.length ? `<p style="margin:var(--sp-4) 0 0">Muscles les plus travaillés : ${esc(c.muscles.main.slice(0, 2).map(([k]) => MUSCLES[k].toLowerCase()).join(' et '))}.</p>` : ''}
      <p class="hint" style="margin:var(--sp-3) 0 0">${p ? (r.full ? 'Une semaine plus calme n’efface rien.' : 'Comparé aux mêmes jours de la semaine d’avant.') : c.paused ? 'Il y a eu une pause : pas de comparaison, ce ne serait pas juste.' : 'La comparaison viendra avec une deuxième semaine.'}</p></section>
      ${r.wins.length ? sec('Ce qui a progressé', winList(r.wins.slice(0, 3))) : ''}</div>
    <div>${!r.now || r.full ? (() => { const said = answer === r.from; return `<section class="sec act"><h2>${r.now || !r.hasNext || r.end === addDays(weekStart(t), -1) ? 'Pour la semaine qui vient' : 'L’idée de cette semaine-là'}</h2><div class="insight" style="margin-top:var(--sp-3)"><span class="thumb coral">${icon(idea.icon)}</span><p><b>${esc(idea.title)}</b><br>${esc(idea.text)}</p></div>${idea.set && !said && r.end >= addDays(weekStart(t), -1) ? `<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn small" data-a="wkYes" data-n="${idea.set.sessions}" data-w="${r.from}">D’accord</button><button class="btn secondary small" data-a="wkNo" data-w="${r.from}">Garder mon objectif</button></div>` : ''}</section>`; })() : ''}
      ${feel.length || hs.length ? sec('Comment tu allais', `<ul class="dots">${[...feel, ...hs.map((x) => `${x.h.label} : ${plural(x.n, 'jour', 'jours')}`)].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${feel.length ? '<p class="hint" style="margin:var(--sp-2) 0 0">Moyennes des jours où tu l’as noté.</p>' : ''}`) : ''}
    </div></div>`;
}

// Accueil, dimanche et lundi : une invitation, qui disparaît une fois le bilan ouvert
export function weekCard(days, workouts) {
  const from = weekToShow(data({ days, workouts }), state.settings.weekSeen); if (!from) return '';
  return `<a class="sec prog-in" href="#/progres/semaine?du=${from}"><span class="thumb sun">${icon('calendar')}</span><span class="grow"><b>Ta semaine en 30 secondes</b><span class="subtle">Ce que tu as fait, et une idée pour la suite</span></span>${icon('right', 'chev')}</a>`;
}

export const weekActions = {
  wkGo(el) { history.replaceState(null, '', `#/progres/semaine?du=${el.dataset.d}`); app.refresh(); },
  async wkYes(el) { answer = el.dataset.w; const before = state.weeklyGoals.sessions; await saveWeeklyGoals({ sessions: Number(el.dataset.n) }); toast('Objectif ajusté', 'check', { label: 'Annuler', run: async () => { answer = null; await saveWeeklyGoals({ sessions: before }); app.refresh(); } }); app.refresh(); },
  wkNo(el) { answer = el.dataset.w; toast('Objectif gardé'); app.refresh(); },
};
