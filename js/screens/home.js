// Accueil : le paysage du moment, une phrase qui résume la journée, puis de quoi commencer.
import { state, getDay, updateDay, allDays, allWorkouts, getWeekPlan, allMeasurements, allPhotos } from '../core/state.js';
import { today, longDate, greeting, diffDays, weekDays, dayShort } from '../core/dates.js';
import { icon, habitIcon } from '../core/icons.js';
import { esc, bar, MOODS, scale, toast, plural } from '../core/ui.js';
import { topbar, sec } from '../core/layout.js';
import { plannedWorkout, workoutsOn, weekSummary, computePoints, levelFor, daysAway } from '../core/stats.js';
import { stepsCard } from './health.js';
import { comebackMessage, restDayMessage, forToday, phrase } from '../core/motivation.js';
import { buildSession, estimateMinutes, levelFor as wLevel, FORMATS, WK } from '../data/workouts.js';
import { R, SLOTS } from '../data/recipes.js';
import { landscape, moment, glass, rise } from '../art/scenes.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { isAvoided, minutesOf } from '../core/training.js';
import { startLive } from './live.js';
import { guidedPath, guidedName } from './player.js';
import { backup, backupDue, snoozeBackup } from '../core/backup.js';
import { outsideSheet } from './planning.js';
import { app } from '../app.js';

let ctx = {};
let format = null; // durée choisie (null = suggestion)

const COVER = { A: 'biceps-curl', B: 'side-plank', C: 'shadow-box' };
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// Prochain repas selon l'heure et ce qui est déjà coché
function nextSlot(dayPlan, day) {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const until = { breakfast: 10.5, lunch: 14.5, snack: 18, dinner: 24 };
  return ['breakfast', 'lunch', 'snack', 'dinner'].find((s) => dayPlan[s] && h < until[s] && !day.meals?.[s]?.status) || null;
}

function summary(planned, done, dayPlan, slot) {
  const m = slot && dayPlan[slot];
  const dish = m ? (R[m.r] ? lower(R[m.r].name) : m.text) : null;
  const when = { breakfast: 'au petit-déjeuner', lunch: 'à midi', snack: 'en collation', dinner: 'ce soir' }[slot];
  const move = done.length ? `${done[0].kind === 'activity' ? 'Activité' : 'Séance'} faite, ${done[0].minutes || '—'} min.` : planned ? `Au programme : ${esc(lower(planned.name))}.` : 'Pas de séance aujourd’hui.';
  return `${move}${dish ? ` Et ${when}, ${esc(dish)}.` : ''}`;
}

function session(planned, done, away) {
  if (state.live) return `<section class="sec act"><h2>Séance en cours</h2><p class="tagline">${esc(state.live.name)}</p><a class="btn block" href="#/live">${icon('play')} Reprendre</a></section>`;
  if (state.walk?.startedAt) return `<section class="sec act"><h2>Marche en cours</h2><a class="btn block" href="#/marche" style="margin-top:16px">${icon('play')} Reprendre</a></section>`;
  if (state.guided) return `<section class="sec act"><h2>Séance en cours</h2><p class="tagline">${esc(guidedName())}</p><a class="btn block" href="#/${guidedPath()}">${icon('play')} Reprendre</a></section>`;
  if (done.length) {
    const w = done[0];
    return `<section class="sec act"><h2>C’est fait pour aujourd’hui</h2>
      <p class="tagline">${esc(w.title || 'Séance')}, ${w.minutes || '—'} min.</p>
      <a class="txt-btn" href="#/sport/historique">Voir l’historique ${icon('right')}</a></section>`;
  }
  const back = away != null && away >= 4;
  if (!planned && !back) {
    return `<section class="sec act"><h2>Jour de repos</h2><p class="tagline">${esc(restDayMessage())}</p>
      <div class="row wrap"><a class="btn secondary small" href="#/sport/marche">Aller marcher</a><a class="btn secondary small" href="#/sport/mes-seances">Choisir une séance</a><a class="btn secondary small" href="#/sport/activite">Noter une activité</a></div></section>`;
  }
  if (planned?.custom) {
    const s = planned.session;
    return `<section class="sec act"><h2>${esc(s.name)}</h2><p class="tagline">${plural(s.items.length, 'exercice', 'exercices')}, environ ${minutesOf(s.items)} min</p>
      <button class="btn block" data-a="sesGo" data-id="${s.id}">${icon('play')} Commencer</button><a class="txt-btn" href="#/sport/modele/${s.id}" style="margin-top:4px">Voir les exercices ${icon('right')}</a></section>`;
  }
  const w = planned || ctx.fallback;
  const lvl = wLevel(ctx.workouts.filter((x) => x.workoutId === w.id).length);
  const est = (f) => estimateMinutes(buildSession(w, f, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: lvl }));
  const f = format || (back ? 'mini' : 'full');
  return `<section class="sec act"><h2>${esc(w.name)}</h2>
    <p class="tagline">${esc(back ? comebackMessage(away) : w.tagline)}</p>
    <div class="dur" role="group" aria-label="Durée">${Object.values(FORMATS).map((x) => `<button data-a="format" data-v="${x.key}" aria-pressed="${f === x.key}"><b>${est(x.key)}<small> min</small></b>${x.label}</button>`).join('')}</div>
    <button class="btn block" data-a="start" data-w="${w.id}" data-f="${f}">${icon('play')} Commencer</button>
    <a class="txt-btn" href="#/sport/seance/${w.id}" style="margin-top:4px">Voir les exercices ${icon('right')}</a></section>`;
}

function meals(dayPlan, day, slot) {
  const slots = ['breakfast', 'lunch', 'snack', 'dinner'].filter((s) => dayPlan[s]);
  if (!slots.length) return '';
  const m = slot && dayPlan[slot]; const r = m && R[m.r];
  const lead = m ? `<div class="lead-meal"><a class="next-meal" href="#/nutrition${r ? `/recette/${r.id}` : ''}">
      <span class="t"><span class="eyebrow">${SLOTS[slot].long}</span><h3>${esc(r ? r.name : m.text || 'Libre')}</h3>
      ${r ? `<span class="subtle num">${m.leftover ? 'Restes à réchauffer' : `${r.time} min de préparation`}</span>` : ''}</span>${r ? plate(r.id) : emptyPlate()}</a>
      <button class="ate" data-a="meal" data-slot="${slot}" aria-label="${esc(SLOTS[slot].long)} mangé">${icon('check')} Mangé</button></div>` : '';
  return sec('À table', `${lead}
    ${slots.filter((s) => s !== slot).map((s) => { const x = dayPlan[s]; const rr = R[x.r]; const on = day.meals?.[s]?.status; return `<div class="line ${on ? 'done' : ''}">
      ${rr ? plate(rr.id) : emptyPlate()}
      <a class="grow" href="#/nutrition${rr ? `/recette/${rr.id}` : ''}"><div class="subtle">${SLOTS[s].long}</div><div class="nm">${esc(rr ? rr.name : x.text || 'Libre')}</div></a>
      <button class="check ${on ? 'on' : ''}" data-a="meal" data-slot="${s}" aria-pressed="${!!on}" aria-label="${esc(SLOTS[s].long)} mangé">${icon('check')}</button></div>`; }).join('')}
    ${r ? `<button class="txt-btn" data-a="outside" data-s="${slot}" style="margin-right:20px">Finalement, je mange à l’extérieur</button>` : ''}
    <a class="txt-btn" href="#/nutrition/planb">Pas envie de cuisiner ? Le plan B ${icon('right')}</a>`, { link: '<a class="link" href="#/nutrition">La semaine</a>' });
}

function water(day) {
  const goal = state.profile.waterGoalGlasses || 6; const n = day.water || 0; const ml = state.settings.glassMl || 250;
  return sec('Eau', `<div class="water" aria-hidden="true">${Array.from({ length: Math.min(12, Math.max(goal, n)) }, (_, i) => glass(i < n)).join('')}</div>
    <div class="row between"><p style="margin:0">${n >= goal ? 'Objectif atteint' : `Encore ${plural(goal - n, 'verre', 'verres')}`}<br><span class="subtle num">${((n * ml) / 1000).toLocaleString('fr-FR')} L sur ${((goal * ml) / 1000).toLocaleString('fr-FR')} L</span></p>
    <div class="stepper"><button data-a="water" data-d="-1" aria-label="Retirer un verre">${icon('minus')}</button><button class="icon-btn solid" data-a="water" data-d="1" aria-label="Ajouter un verre">${icon('plus')}</button></div></div>`);
}

function habits(day) {
  const list = state.habits.filter((h) => h.active);
  if (!list.length) return '';
  return sec('Petites habitudes', `<div class="habits">${list.map((h) => { const on = !!day.habits?.[h.id]; return `<button class="hab" data-a="habit" data-id="${esc(h.id)}" aria-pressed="${on}">${habitIcon(h)}<span>${esc(h.label)}</span><span class="check ${on ? 'on' : ''}">${icon('check')}</span></button>`; }).join('')}</div>`,
    { link: '<a class="link" href="#/progres/habitudes">Modifier</a>' });
}

export function weekStrip(workouts) {
  const t = today();
  return `<div class="week">${weekDays(t).map((d) => {
    const pw = plannedWorkout(d, state.profile); const done = workoutsOn(d, workouts).length > 0;
    return `<div class="wd ${done ? 'done' : pw ? 'plan' : ''} ${d === t ? 'today' : ''}">${dayShort(d)}<i>${done ? icon('check') : pw ? (pw.custom ? icon('dumbbell') : pw.id) : '·'}</i><span class="sr-only">${done ? 'séance faite' : pw ? pw.custom ? `${esc(pw.name)}, prévue` : `séance ${pw.id} prévue` : 'repos'}</span></div>`;
  }).join('')}</div>`;
}

function week(sum, level) {
  const g = sum.goals;
  return sec('Cette semaine', `${weekStrip(ctx.workouts)}
    <div class="facts">
      <div><b>${sum.sessions}<small>/${g.sessions}</small></b><span>séances</span></div>
      <div><b>${sum.checkins}<small>/${g.checkins}</small></b><span>check-ins</span></div>
      <div><b>${sum.waterDays}<small>/${g.waterDays}</small></b><span>jours bien hydratés</span></div></div>
    <a class="row" href="#/progres" style="text-decoration:none;margin-top:24px"><span style="width:52px">${rise(level.index)}</span>
      <span class="grow"><span class="row between small" style="margin-bottom:7px"><b>${esc(level.name)}</b><span class="subtle num">${level.next ? `${level.toNext} points avant ${esc(level.next.name)}` : 'Dernière étape'}</span></span>${bar(level.progress)}</span></a>`,
  { link: '<a class="link" href="#/progres">Tout voir</a>' });
}

const saveNote = (days, workouts) => (backupDue(days, workouts) ? sec('Garde une copie de tes données', `<p class="muted">Elles ne sont que sur cet appareil. Une sauvegarde prend quelques secondes.</p>
  <div class="row wrap" style="margin-top:14px"><button class="btn small" data-a="backup">Sauvegarder</button><button class="btn secondary small" data-a="later">Plus tard</button></div>`) : '');

function milestone() {
  const m = state.profile.milestone;
  if (!m || !m.date) return '';
  const n = diffDays(today(), m.date);
  if (n < 0) return '';
  return `<section class="sec"><div class="mile"><b class="num">${n}</b><p style="margin:0">${n > 1 ? 'jours' : 'jour'} avant<br><strong>${esc(m.label || 'mon objectif')}</strong></p></div></section>`;
}

export default {
  title: 'Accueil',
  async render() {
    const t = today();
    const [day, days, workouts, plan, measurements, photos] = await Promise.all([
      getDay(t), allDays(), allWorkouts(), getWeekPlan(t), allMeasurements(), allPhotos(),
    ]);
    const p = state.profile;
    const planned = plannedWorkout(t, p);
    const done = workoutsOn(t, workouts);
    ctx = { day, days, workouts, plan, fallback: WK.A };
    const away = daysAway(days, workouts);
    const sum = weekSummary(t, { days, workouts, profile: p, goals: state.weeklyGoals });
    const level = levelFor(computePoints({ days, workouts, measurements, photos, profile: p }));
    const dp = plan.days[t] || {}; const slot = nextSlot(dp, day);
    const low = (day.checkin?.mood && day.checkin.mood <= 2) || (day.checkin?.energy && day.checkin.energy <= 2);
    const pose = done.length ? '@bravo' : low ? '@the' : away != null && away >= 4 ? '@allez' : !planned && moment() === 'nuit' ? '@zen' : '@salut'; // accueille, encourage ou se repose
    return `
      <header class="home-top ${moment()}">
        ${landscape()}
        <div class="home-fig" aria-hidden="true">${figure(pose, { live: true })}</div>
        ${topbar()}
        <div class="ban-in"><p class="over">${esc(longDate(t))}</p>
          <h1>${greeting()}${p.firstName ? `,<br>${esc(p.firstName)}` : ''}</h1>
          <p class="lead">${summary(planned, done, dp, slot)}</p></div>
      </header>
      <div class="cols home-cols">
        <div><div class="wrap">${session(planned, done, away)}${sec('', phrase(...forToday({ away, done: done[0], planned: !!planned, checkin: day.checkin })), { cls: 'say' })}${meals(dp, day, slot)}</div></div>
        <div>
          <div class="band"><div class="wrap"><div class="sec-h"><h2>Comment tu te sens ?</h2><a class="link" href="#/bien-etre">Détailler</a></div>
            ${scale({ name: 'mood', value: day.checkin?.mood, items: MOODS })}</div></div>
          <div class="wrap">${water(day)}${stepsCard(days)}${habits(day)}${week(sum, level)}${milestone()}${saveNote(days, workouts)}</div>
        </div>
      </div>`;
  },

  actions: {
    sesGo: (el) => startLive(state.sessions.find((s) => s.id === el.dataset.id)),
    format(el) { format = el.dataset.v; app.refresh(); },
    start: (el) => { format = null; app.go(`seance/${el.dataset.w}/${el.dataset.f}`); },
    async water(el) {
      const d = Number(el.dataset.d);
      const goal = state.profile.waterGoalGlasses || 6;
      const day = await updateDay(today(), (x) => { x.water = Math.max(0, (x.water || 0) + d); });
      if (d > 0 && day.water === goal) toast('Objectif d’eau atteint', 'drop');
      app.refresh();
    },
    async mood(el) {
      const v = Number(el.dataset.v);
      await updateDay(today(), (x) => { x.checkin = { ...(x.checkin || {}), mood: v, at: Date.now() }; });
      toast('Humeur notée'); app.refresh();
    },
    async habit(el) {
      const id = el.dataset.id;
      await updateDay(today(), (x) => { x.habits = { ...(x.habits || {}), [id]: !x.habits?.[id] }; });
      app.refresh();
    },
    backup: () => backup({ after: () => app.refresh() }),
    async later() { await snoozeBackup(); app.refresh(); },
    outside: (el) => outsideSheet(today(), el.dataset.s),
    async meal(el) {
      const slot = el.dataset.slot;
      const m = ctx.plan.days[today()]?.[slot]; const r = m?.r; const text = m?.custom ? [m.text, m.note].filter(Boolean).join(' : ') : undefined;
      await updateDay(today(), (x) => {
        x.meals = { ...(x.meals || {}) };
        if (x.meals[slot]?.status) delete x.meals[slot];
        else x.meals[slot] = { status: 'eaten', r, ...(text ? { text } : {}), at: Date.now() };
      });
      app.refresh();
    },
  },
};
