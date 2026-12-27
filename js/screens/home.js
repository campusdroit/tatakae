// Accueil : le paysage du moment, une phrase qui résume la journée, puis de quoi commencer.
import { guideCard, guideActions } from './guide.js';
import { state, getDay, updateDay, allDays, allWorkouts, getWeekPlan, allMeasurements, allPhotos } from '../core/state.js';
import { today, longDate, greeting, diffDays, weekDays, dayShort, addDays, weekday, monthKey, monthName, parse } from '../core/dates.js';
import { icon, habitIcon } from '../core/icons.js';
import { esc, bar, rings, MOODS, scale, toast, plural, fmtNum } from '../core/ui.js';
import { topbar, sec, dash, cell } from '../core/layout.js';
import { plannedWorkout, workoutsOn, weekSummary, computePoints, levelFor, daysAway, lastWorkoutGap, hasCheckin } from '../core/stats.js';
import { smallWins } from '../core/wins.js';
import { stepsCard } from './health.js';
import { comebackMessage, restDayMessage, forToday, phrase } from '../core/motivation.js';
import { buildSession, estimateMinutes, FORMATS, WK } from '../data/workouts.js';
import { R, SLOTS, MEAL_OF } from '../data/recipes.js';
import { eatenMeal } from '../core/intake.js';
import { landscape, moment, rise } from '../art/scenes.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { isAvoided, minutesOf, shortTimes } from '../core/training.js';
import { startLive } from './live.js';
import { resumeOuting } from './sortie.js';
import { shortSheet } from './sessions.js';
import { guidedPath, guidedName } from './player.js';
import { backup, backupDue, snoozeBackup } from '../core/backup.js';
import { outsideSheet } from './planning.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { wkLevel } from '../core/coaching.js';
import { pauseCard, pauseActions } from './pause.js';
import { plannedRun, syncRun, goSession, fitToday } from './run.js';
import { totalSec } from '../core/run.js';
import { applied } from '../core/coachday.js';
import { coachActions, choiceButtons } from './coachday.js';
import { progCard, progActions } from './program.js';
import { prog, slot as progSlot } from '../core/programday.js';
import { slotState } from '../core/program.js';
import { weekCard } from './week.js';
import { app } from '../app.js';

let ctx = {};
let format = null; // durée choisie (null = suggestion)
let span = 'semaine'; // période affichée dans « Ta progression »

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
  const r = ctx.run; const move = r && !r.done ? `Au programme : ${esc(lower(r.s.name))}${planned && !done.length ? ` et ${esc(lower(planned.name))}` : ''}.` : done.length ? `${done[0].kind === 'activity' ? 'Activité' : 'Séance'} faite, ${done[0].minutes || '—'} min.` : planned ? `Au programme : ${esc(lower(planned.name))}.` : paused('seances') ? 'Pause en cours, rien n’est attendu.' : 'Pas de séance aujourd’hui.';
  return `${move}${dish ? ` Et ${when}, ${esc(dish)}.` : ''}`;
}

// Aujourd'hui en un regard, et tout se note ici : eau, humeur, habitudes. Les mêmes données qu'ailleurs, sans score.
let habitsOpen = false; // dépliant gardé ouvert pendant qu'on coche
function daySummary(planned, done, day, dayPlan) {
  const off = paused('seances'); const quiet = paused('quotidien'); const min = done.reduce((s, w) => s + (w.minutes || 0), 0); const goal = state.profile.waterGoalGlasses || 6; const n = day.water || 0;
  const list = state.habits.filter((h) => h.active); const ticks = list.filter((h) => day.habits?.[h.id]).length; const slots = Object.keys(dayPlan).filter((s) => !MEAL_OF[s]); const ate = slots.filter((s) => day.meals?.[s]?.status).length;
  const third = list.length ? { l: 'Habitudes', a: ticks, b: list.length } : { l: 'Repas notés', a: ate, b: slots.length };
  const rows = [
    { l: 'Bouger', c: 'var(--coral)', v: done.length ? 1 : 0, t: done.length ? `${min || '—'}<small> min</small>` : off ? '<small>En pause</small>' : planned ? '<small>Prévu, à ton rythme</small>' : '<small>Jour de repos</small>' },
    { l: 'Eau', c: 'var(--water)', v: n / goal, t: `${n}<small>${quiet ? '' : `/${goal}`}<span class="sr-only"> verres</span></small>`, x: `<div class="stepper"><button data-a="water" data-d="-1" aria-label="Retirer un verre" ${n ? '' : 'disabled'}>${icon('minus')}</button><button data-a="water" data-d="1" aria-label="Ajouter un verre">${icon('plus')}</button></div>` },
    { l: third.l, c: 'var(--sage)', v: third.b ? third.a / third.b : 0, t: `${third.a}<small>${quiet ? '' : `/${third.b}`}</small>` },
  ];
  return sec('Aujourd’hui', `<div class="day-sum">${rings(rows)}<div class="ds">${rows.map((r) => `<div style="--c:${r.c}" ${r.x ? 'class="act"' : ''}><span><span class="l">${r.l}</span><b class="num">${r.t}</b></span>${r.x || ''}</div>`).join('')}</div></div>
    <div class="day-mood"><div class="row between"><h3>Comment tu te sens ?</h3><a class="txt-btn" href="#/bien-etre">Détailler</a></div>${scale({ name: 'mood', value: day.checkin?.mood, items: MOODS })}</div>
    ${list.length ? `<details class="fold day-hab" ${habitsOpen ? 'open' : ''}><summary data-a="habOpen"><span>Petites habitudes</span>${icon('right', 'chev')}</summary>${habits(day)}</details>` : ''}`);
}

// Le coach en une ligne. Le détail (assiette, récupération, idées de repas) reste sur sa page ; un signe à montrer
// à un professionnel de santé reste toujours visible ici.
function coachLine(d) {
  return `<section class="sec coach-line"><a class="row" href="#/coach"><span class="thumb coral">${icon('chat')}</span><span class="grow"><span class="subtle">Ton coach</span><b>${esc(d.line)}</b></span>${icon('right', 'chev')}</a>
    ${d.medical.length ? `<p class="note coral" style="margin-top:var(--sp-3)">${icon('alert')}<span>${esc(d.medical[0])} <a class="txt-btn" href="#/coach">Voir</a></span></p>` : ''}
    <button class="txt-btn" data-a="coCheck">${d.state.known ? 'Mettre à jour mon état' : 'Dire comment je me sens'}</button></section>`;
}

// Conseil du coach posé sur la séance prévue : une proposition, avec de quoi la refuser
const adv = () => applied(ctx.dec);
function advice() {
  const x = ctx.dec.train; const b = choiceButtons(ctx.dec); if (!b) return ''; const kept = ctx.dec.choice === 'plan';
  return `<div class="note" style="margin:0 0 var(--sp-3)"><div>${kept ? 'Tu gardes le programme prévu. Écoute-toi.' : `<b>${esc(x.title)}.</b> ${esc(x.text)}`}<div class="row wrap" style="gap:0 var(--sp-4)">${kept || x.swap !== 'soft' ? '' : '<a class="txt-btn" href="#/sport/marche">Marcher</a>'}${b}</div></div></div>`;
}
function session(planned, done, away) {
  if (state.live) return `<section class="sec act"><h2>Séance en cours</h2><p class="tagline">${esc(state.live.name)}</p><a class="btn block" href="#/live">${icon('play')} Reprendre</a></section>`;
  if (state.walk?.startedAt) return `<section class="sec act"><h2>Marche en cours</h2><a class="btn block" href="#/marche" style="margin-top:var(--sp-4)">${icon('play')} Reprendre</a></section>`;
  if (state.guided) return `<section class="sec act"><h2>Séance en cours</h2><p class="tagline">${esc(guidedName())}</p><a class="btn block" href="#/${guidedPath()}">${icon('play')} Reprendre</a></section>`;
  if (state.runLive) return `<section class="sec act"><h2>${state.runLive.done ? 'Course à enregistrer' : 'Course en cours'}</h2><p class="tagline">${esc(state.runLive.name)}</p><a class="btn block" href="#/course">${icon('play')} Reprendre</a></section>`;
  if (ctx.run && !ctx.run.done) {
    const r = ctx.run; const fit = fitToday(r.s, ctx.workouts, r.date); const s = fit.s; const at = `sport/course/seance/${r.entry.i}-${r.slot}`; const other = planned && !done.length;
    return `<section class="sec act"><h2>${esc(s ? s.name : 'Course à pied')}</h2><p class="tagline">${s ? `Course à pied, ${Math.round(totalSec(s.blocks) / 60)} min. ${esc(s.aim)}` : 'Tu as signalé une douleur forte. Laisse-la passer avant de courir.'}</p>${s && fit.note ? `<div class="note" style="margin:0 0 var(--sp-3)"><div>${esc(fit.note)}<br>${adv() || ctx.dec.choice === 'plan' ? choiceButtons(ctx.dec) : ''}</div></div>` : ''}
      ${s ? `<button class="btn block" data-a="runGo" data-i="${r.entry.i}" data-slot="${r.slot}">${icon('play')} Commencer</button>` : ''}<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-1)"><a class="txt-btn" href="#/${s ? at : 'sport/course'}">${s ? 'Voir la fiche' : 'Ouvrir la course à pied'} ${icon('right')}</a>${other ? `<a class="txt-btn" href="#/${planned.prog ? `programme/seance/${planned.date}` : planned.custom ? `sport/modele/${planned.id}` : `sport/seance/${planned.id}`}">Aussi prévu : ${esc(planned.name)}</a>` : ''}</div></section>`;
  }
  if (planned?.prog && slotState(planned.slot, done) !== 'done' && !paused('seances')) { const half = slotState(planned.slot, done) === 'part'; if (half || !done.length) return progCard(planned.date, ctx.dec, done).replace(/(<p class="tagline">.*?<\/p>)/s, (m) => m + (half ? '' : advice())); }
  if (done.length) {
    const w = done[0];
    return `<section class="sec act"><h2>C’est fait pour aujourd’hui</h2>
      <p class="tagline">${esc(w.title || 'Séance')}, ${w.minutes || '—'} min.</p>
      <a class="txt-btn" href="#/sport/historique">Voir l’historique ${icon('right')}</a></section>`;
  }
  if (paused('seances')) return ''; // l'encart de pause prend la place
  const back = away != null && away >= 4; const soft = back || lastWorkoutGap(ctx.workouts) >= 10; // longue coupure, même en pause : on propose plus court
  if (!planned && (!back || prog())) {
    return `<section class="sec act"><h2>${progSlot(today())?.off ? 'Pas de sport aujourd’hui' : 'Jour de repos'}</h2><p class="tagline">${progSlot(today())?.off ? 'C’est noté. Rien à rattraper.' : esc(restDayMessage())}</p>
      <div class="row wrap"><a class="btn secondary small" href="#/sport/marche">Aller marcher</a><a class="btn secondary small" href="#/sport/mes-seances">Choisir une séance</a><a class="btn secondary small" href="#/sport/activite">Noter une activité</a></div></section>`;
  }
  if (planned?.custom) {
    const s = planned.session;
    return `<section class="sec act"><h2>${esc(s.name)}</h2><p class="tagline">${plural(s.items.length, 'exercice', 'exercices')}, environ ${minutesOf(s.items)} min${soft && shortTimes(s.items).length ? '. Après une coupure, une version courte suffit pour reprendre' : ''}</p>${advice()}
      ${adv() && shortTimes(s.items).length ? `<button class="btn block" data-a="sesShort" data-id="${s.id}" data-m="${Math.max(10, Math.round(minutesOf(s.items) * adv().k))}">${icon('play')} Version allégée</button>` : `<button class="btn block" data-a="sesGo" data-id="${s.id}">${icon('play')} Commencer</button>`}<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-1)">${adv() && shortTimes(s.items).length ? `<button class="txt-btn" data-a="sesGo" data-id="${s.id}">Séance complète</button>` : shortTimes(s.items).length ? `<button class="txt-btn" data-a="sesShort" data-id="${s.id}">J’ai moins de temps</button>` : ''}<a class="txt-btn" href="#/sport/modele/${s.id}">Voir les exercices ${icon('right')}</a></div></section>`;
  }
  const w = planned || ctx.fallback;
  const lvl = wkLevel(w.id);
  const est = (f) => estimateMinutes(buildSession(w, f, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: lvl }));
  const x = adv(); const f = format || (x ? (x.action === 'lighter' ? x.format : 'mini') : ctx.dec.choice !== 'plan' && ctx.dec.train.format !== 'full' ? ctx.dec.train.format : soft && ctx.dec.choice !== 'plan' ? 'mini' : 'full');
  return `<section class="sec act"><h2>${esc(w.name)}</h2>
    <p class="tagline">${esc(back ? comebackMessage(away) : w.tagline)}</p>${planned ? advice() : ''}
    <div class="dur" role="group" aria-label="Durée">${Object.values(FORMATS).map((x) => `<button data-a="format" data-v="${x.key}" aria-pressed="${f === x.key}"><b>${est(x.key)}<small> min</small></b>${x.label}</button>`).join('')}</div>
    <button class="btn block" data-a="start" data-w="${w.id}" data-f="${f}">${icon('play')} Commencer</button>
    <a class="txt-btn" href="#/sport/seance/${w.id}" style="margin-top:var(--sp-1)">Voir les exercices ${icon('right')}</a></section>`;
}

let mealsOpen = false;
function meals(dayPlan, day, slot) {
  const slots = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'].filter((s) => dayPlan[s]);
  if (!slots.length) return '';
  const m = slot && dayPlan[slot]; const r = m && R[m.r];
  const lead = m ? `<div class="lead-meal"><a class="next-meal" href="#/nutrition${r ? `/recette/${r.id}` : ''}">
      <span class="t"><span class="eyebrow">${SLOTS[slot].long}</span><h3>${esc(r ? r.name : m.text || 'Libre')}</h3>
      ${r ? `<span class="subtle num">${m.leftover ? 'Restes à réchauffer' : r.dish ? 'Un de tes plats' : `${r.time} min de préparation`}</span>` : ''}</span>${r ? plate(r.id) : emptyPlate()}</a>
      <button class="ate" data-a="meal" data-slot="${slot}" aria-label="${esc(SLOTS[slot].long)} mangé">${icon('check')} Mangé</button></div>` : '';
  const rest = slots.filter((s) => s !== slot); const left = rest.filter((s) => !day.meals?.[s]?.status).length;
  return sec(lead ? 'Prochain repas' : 'À table', `${lead}<details class="fold day-meals" ${mealsOpen || !lead ? 'open' : ''}><summary data-a="mealsOpen"><span>${lead ? 'Le reste de la journée' : 'Les repas du jour'}${left ? '' : ' <span class="subtle">tout est noté</span>'}</span>${icon('right', 'chev')}</summary><div class="lines">
    ${rest.map((s) => { const x = dayPlan[s]; const rr = R[x.r]; const on = day.meals?.[s]?.status; return `<div class="line ${on ? 'done' : ''}">
      ${rr ? plate(rr.id) : emptyPlate()}
      <a class="grow" href="#/nutrition${rr ? `/recette/${rr.id}` : ''}"><div class="subtle">${SLOTS[s].long}</div><div class="nm">${esc(rr ? rr.name : x.text || 'Libre')}</div></a>
      <button class="check ${on ? 'on' : ''}" data-a="meal" data-slot="${s}" aria-pressed="${!!on}" aria-label="${esc(SLOTS[s].long)} mangé">${icon('check')}</button></div>`; }).join('')}</div></details>
    <div class="row wrap acts">${r ? `<button class="txt-btn" data-a="outside" data-s="${slot}" >Finalement, je mange à l’extérieur</button>` : ''}
    <a class="txt-btn" href="#/nutrition/planb">Pas envie de cuisiner ? Le plan B ${icon('right')}</a></div>`, { link: '<a class="link" href="#/nutrition">La semaine</a>' });
}

function habits(day) {
  return `<div class="habits">${state.habits.filter((h) => h.active).map((h) => { const on = !!day.habits?.[h.id]; return `<button class="hab" data-a="habit" data-id="${esc(h.id)}" aria-pressed="${on}">${habitIcon(h)}<span>${esc(h.label)}</span><span class="check ${on ? 'on' : ''}">${icon('check')}</span></button>`; }).join('')}</div><a class="txt-btn" href="#/progres/habitudes">Modifier la liste</a>`;
}

export function weekStrip(workouts, ref = today()) {
  const t = today();
  return `<div class="week">${weekDays(ref).map((d) => {
    const run = plannedRun(d, workouts); const lift = plannedWorkout(d, state.profile); const pw = run ? { run: true, name: `Course : ${run.s.name}${lift ? `, et ${lift.name}` : ''}` } : lift; const done = workoutsOn(d, workouts).length > 0; const off = paused('seances', d);
    return `<div class="wd ${done ? 'done' : off ? 'off' : pw ? 'plan' : ''} ${d === t ? 'today' : ''}">${dayShort(d)}<i>${done ? icon('check') : off ? icon('pause') : pw ? (pw.run ? icon('sport') : pw.prog ? icon(pw.slot.fmt === 'video' ? 'play' : pw.type.icon) : pw.custom ? icon('dumbbell') : pw.id) : '·'}</i><span class="sr-only">${done ? 'séance faite' : off ? 'en pause' : pw ? pw.custom || pw.run ? `${esc(pw.name)}, prévue` : `séance ${pw.id} prévue` : 'repos'}</span></div>`;
  }).join('')}</div>`;
}

// Mois en cours : un rond par jour où quelque chose a bougé
export function monthGrid(workouts, mk = monthKey(today())) {
  const t = today(); const first = `${mk}-01`; const n = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5)), 0).getDate();
  const did = new Set(workouts.filter((w) => monthKey(w.date) === mk).map((w) => w.date));
  return `<div class="month" role="img" aria-label="${esc(monthName(mk))} : ${plural(did.size, 'jour', 'jours')} avec une séance ou une activité">${'<span></span>'.repeat(weekday(first))}${Array.from({ length: n }, (_, i) => { const d = addDays(first, i); return `<i class="${did.has(d) ? 'on' : ''} ${d === t ? 'today' : ''} ${d > t ? 'next' : ''} ${!did.has(d) && paused('seances', d) ? 'off' : ''}">${i + 1}</i>`; }).join('')}</div>`;
}

const fact = (v, goal, label) => `<div><b>${v}${goal == null ? '' : v >= goal ? `<small class="ok" title="Objectif atteint">${icon('check')}</small>` : `<small>/${goal}</small>`}</b><span>${label}${goal != null && v >= goal ? '<span class="sr-only">, objectif atteint</span>' : ''}</span></div>`;
export const winList = (l) => `<div class="wins">${l.map((w) => `<div class="win"><span class="thumb ${{ record: 'coral', back: 'coral', count: 'sun', week: 'sun' }[w.kind] || 'sage'}">${icon(w.icon)}</span><p><b>${esc(w.text)}</b><br><span class="subtle">${esc(w.sub)}</span></p></div>`).join('')}</div>`;

let winsOpen = false;
function progress(sum, level, days, workouts) {
  const g = sum.goals; const mk = monthKey(today()); const inMonth = workouts.filter((w) => monthKey(w.date) === mk);
  const min = inMonth.reduce((s, w) => s + (w.minutes || 0), 0); const ticks = days.filter((d) => monthKey(d.id) === mk).reduce((s, d) => s + Object.values(d.habits || {}).filter(Boolean).length, 0);
  const wins = smallWins({ days, workouts, profile: state.profile, goals: state.weeklyGoals, habits: state.habits });
  return sec('Ta progression', `${span === 'mois' ? monthGrid(workouts) : weekStrip(workouts)}
    <div class="facts">${span === 'mois'
    ? `${fact(inMonth.length, null, inMonth.length > 1 ? 'séances et activités' : 'séance ou activité')}<div><b>${min >= 120 ? fmtNum(min / 60, 1) : min}<small> ${min >= 120 ? 'h' : 'min'}</small></b><span>en mouvement</span></div>${fact(ticks, null, ticks > 1 ? 'habitudes cochées' : 'habitude cochée')}`
    : `${fact(sum.sessions, g.sessions, sum.sessions > 1 ? 'séances' : 'séance')}${fact(sum.checkins, g.checkins, 'check-ins')}${fact(sum.waterDays, g.waterDays, 'jours bien hydratés')}`}</div>
    <a class="txt-btn" href="#/progres/${span === 'mois' ? 'bilan">Voir le bilan du mois' : 'semaine">Voir le bilan de la semaine'} ${icon('right')}</a>
    <details class="fold day-wins" ${winsOpen ? 'open' : ''}><summary data-a="winsOpen"><span>${wins.length ? `${plural(wins.length, 'petite victoire', 'petites victoires')} et ton étape` : 'Ton étape'}</span>${icon('right', 'chev')}</summary>${wins.length ? winList(wins) : ''}
    <a class="row stagebar" href="#/progres"><span style="width:52px">${rise(level.index)}</span>
      <span class="grow"><span class="row between small" style="margin-bottom:var(--sp-2)"><b>${esc(level.name)}</b><span class="subtle num">${level.next ? `${level.toNext} points avant ${esc(level.next.name)}` : 'Dernière étape'}</span></span>${bar(level.progress)}</span></a>${milestone()}</details>`,
  { link: `<div class="segmented" role="group" aria-label="Période">${[['semaine', 'Semaine'], ['mois', 'Mois']].map(([k, l]) => `<button data-a="span" data-v="${k}" aria-pressed="${span === k}">${l}</button>`).join('')}</div>`, cls: 'prog-sec' });
}

function milestone() {
  const m = state.profile.milestone;
  if (!m || !m.date) return '';
  const n = diffDays(today(), m.date);
  if (n < 0) return '';
  return `<p class="mile"><b class="num">${n}</b><span>${n > 1 ? 'jours' : 'jour'} avant <strong>${esc(m.label || 'mon objectif')}</strong></span></p>`;
}

const saveNote = (days, workouts) => (backupDue(days, workouts) ? sec('Garde une copie de tes données', `<p class="muted">Elles ne sont que sur cet appareil. Une sauvegarde prend quelques secondes.</p>
  <div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn small" data-a="backup">Sauvegarder</button><button class="btn secondary small" data-a="later">Plus tard</button></div>`) : '');

// Jour de suivi choisi dans « Mes préférences » : une invitation, qui disparaît dès qu'un ressenti est noté
const checkDay = (day) => (!(state.settings.trackDays || []).includes(parse(today()).getDay()) || paused('quotidien') || hasCheckin(day) ? '' : sec('Ton point de la semaine', `<p class="muted">Deux minutes pour noter comment tu te sens. Si ce n’est pas le moment, aucun souci.</p>
  <div class="row wrap" style="margin-top:var(--sp-3)"><a class="btn small" href="#/bien-etre">Faire le point</a>${state.settings.trackWeight && (state.profile.aims || []).includes('weight') ? '<a class="btn secondary small" href="#/progres/poids">Noter mon poids</a>' : ''}</div>`));

// Un seul message ponctuel à la fois, le plus utile d'abord : bilan de la semaine (dimanche et lundi), copie des données, point du jour, découvrir, prévoir.
const programNote = () => (prog() ? '' : `<a class="sec prog-in" href="#/programme"><span class="thumb coral">${icon('target')}</span><span class="grow"><b>${state.prog.draft ? 'Reprendre mon programme' : 'Crée ton programme'}</b><span class="subtle">Ton but, une durée réaliste et des séances prêtes, semaine après semaine.</span></span>${icon('right', 'chev')}</a>`);
const notice = (day, days, workouts) => weekCard(days, workouts) || saveNote(days, workouts) || checkDay(day) || guideCard() || programNote();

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
    ctx.dec = await syncRun(workouts, days); ctx.run = plannedRun(t, workouts);
    const away = daysAway(days, workouts);
    const sum = weekSummary(t, { days, workouts, profile: p, goals: state.weeklyGoals });
    const level = levelFor(computePoints({ days, workouts, measurements, photos, profile: p }));
    const real = plan.days[t] || {}; const dp = { ...awake(plan).days[t], ...Object.fromEntries(Object.entries(real).filter(([s]) => day.meals?.[s]?.status)) }; const slot = nextSlot(dp, day);
    const low = (day.checkin?.mood && day.checkin.mood <= 2) || (day.checkin?.energy && day.checkin.energy <= 2);
    const pose = done.length ? '@bravo' : low ? '@the' : paused('seances') ? '@the' : away != null && away >= 4 ? '@allez' : !planned && !ctx.run && moment() === 'nuit' ? '@zen' : '@salut'; // accueille, encourage ou se repose
    return `
      <div class="home-hero"><header class="home-top ${moment()}">
        ${landscape()}
        <div class="home-fig" aria-hidden="true">${figure(pose, { live: true, box: '58 -4 92 150', bare: true, dark: moment() === 'nuit' })}</div>
        ${topbar()}
        <div class="ban-in"><p class="over">${esc(longDate(t))}</p>
          <h1>${greeting()}${p.firstName ? `,<br>${esc(p.firstName)}` : ''}</h1>
          <p class="lead">${summary(planned, done, dp, slot)}</p></div>
      </header>
      <div class="home-side">${resumeOuting('course', 'marche')}${pauseCard({ gap: lastWorkoutGap(workouts) })}${session(planned, done, away)}${daySummary(planned || ctx.run, done, day, dp)}</div></div>
      <div class="wrap">${dash(
    cell(12, 12, coachLine(ctx.dec)),
    cell(12, 12, notice(day, days, workouts)),
    cell(7, 12, meals(dp, day, slot)),
    cell(5, 12, [progress(sum, level, days, workouts), stepsCard(days)]),
    cell(12, 12, sec('', phrase(...forToday({ away, done: done[0], planned: !!planned || !!ctx.run, checkin: day.checkin, paused: paused('seances') })), { cls: 'say' })),
  )}</div>`;
  },

  actions: {
    ...guideActions,
    ...pauseActions, ...coachActions, ...progActions,
    runGo: (el) => goSession(Number(el.dataset.i), Number(el.dataset.slot)),
    sesShort: (el) => shortSheet(el.dataset.id, Number(el.dataset.m) || null),
    sesGo: (el) => startLive(state.sessions.find((s) => s.id === el.dataset.id)),
    habOpen(el) { habitsOpen = !el.parentElement.open; el.parentElement.open = habitsOpen; },
    mealsOpen(el) { mealsOpen = !el.parentElement.open; el.parentElement.open = mealsOpen; },
    winsOpen(el) { winsOpen = !el.parentElement.open; el.parentElement.open = winsOpen; },
    span(el) { span = el.dataset.v; app.refresh(); },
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
        else x.meals[slot] = { ...eatenMeal(r), ...(text ? { text } : {}) };
      });
      app.refresh();
    },
  },
};
