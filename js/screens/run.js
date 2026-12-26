// Course à pied : accueil du module, évaluation, allures, programme, fiches, progrès.
// Les règles sont dans js/core/run.js, le guidage pendant la course dans js/screens/runlive.js.
import { empty } from '../art/blank.js';
import { state, saveRun, saveRunLive, addWorkout, allWorkouts } from '../core/state.js';
import { today, addDays, shortDate, dayName, diffDays, weekStart, DAY_LABELS } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, kpis } from '../core/layout.js';
import { esc, plural, toast, openSheet, confirmSheet, switchInput, fmtNum } from '../core/ui.js';
import { canBuzz } from '../core/device.js';
import { lineChart } from '../core/charts.js';
import { figure } from '../art/figure.js';
import { uid } from '../core/db.js';
import { paused } from '../core/pause.js';
import { plannedWorkout } from '../core/stats.js';
import { reliefPath } from '../core/walk.js';
import { clock, distText, parseNum, records, withMill } from '../core/distance.js';
import * as M from '../core/run.js';
import { coachNow, applied, keepPlan } from '../core/coachday.js';
import { distanceBody } from './distance.js';
import { discard, GPS_TEXT } from './guided-gps.js';
import { app } from '../app.js';

const run = () => state.run; const active = () => M.on(run());
const offRun = (d) => paused('seances', d);
export const runLim = () => M.runLimits({ injuries: state.profile.injuries, flags: state.nutri.flags, restricted: state.walkPrefs.restricted, cleared: run().cleared });
const mins = (s) => `${Math.max(1, Math.round(s / 60))} min`;
const goalLabel = (r) => M.GOALS[r.goal];
let keepFull = false; // « garder la séance prévue » malgré l'allègement proposé (choix du jour, rangé dans day.coach)
let advice = null; // conseil du coach central pour aujourd'hui, ou null
export const fitToday = (s, workouts, date) => M.adapt(s, run(), workouts, today(), keepFull, date && date > today() ? null : advice); // une course d'un jour à venir garde sa forme

// Le programme se met à jour au changement de semaine : à appeler avant d'afficher
export async function syncRun(workouts, days = null) { const next = M.sync(run(), workouts, today(), offRun); if (next) await saveRun({ weeks: next.weeks, finished: next.finished }); const d = await coachNow({ workouts, days }); keepFull = d.choice === 'plan'; advice = applied(d); return d; }
// Course prévue un jour donné (accueil, calendrier, Coach)
export const plannedRun = (date, workouts) => (runLim().stop ? null : M.plannedOn(run(), date, workouts, today(), offRun));

const entryNow = () => run().weeks.at(-1);
const ref = (workouts) => M.kmRef(run(), workouts); const km = (m) => `${fmtNum(m / 1000, 1)} km`;
const vma = (workouts) => M.vmaNow(run(), workouts)?.v || null;
function week(workouts) {
  const r = run(); const t = today(); const v = vma(workouts); const entry = entryNow(); const rows = M.weekView(r, entry, workouts, ref(workouts)).filter((x) => x.done || x.date >= r.from);
  const left = rows.filter((x) => !x.done); const next = left.find((x) => x.date >= t) || left[0] || null; const fit = fitToday(next ? next.s : M.walkSession(), workouts, next?.date); // même semaine finie, une douleur reste signalée
  const wd = weekStart(t); const goal = M.runMeters(rows.map((x) => x.s), ref(workouts)); const ran = withMill(workouts).filter((x) => (x.activity === 'run' || x.run) && x.date >= wd && x.date >= r.from && x.date <= t);
  return { entry, rows, next, fit, v, t, eq: ref(workouts), goal, ran, meters: ran.reduce((s, x) => s + (x.meters || 0), 0), min: ran.reduce((s, x) => s + (x.minutes || 0), 0), plan: rows.reduce((s, x) => s + M.totalSec(x.s.blocks), 0) / 60 };
}

// ---------------- Éléments communs ----------------
export const phasesFor = (steps) => steps.map((s) => ({ p: s.p, s: s.s }));
export const relief = (blocks, cls = 'mini') => `<svg class="relief ${cls}" viewBox="0 20 400 70" preserveAspectRatio="none" aria-hidden="true"><path d="${reliefPath(phasesFor(M.flatten(blocks)), true, 480)}"/></svg>`;
export const stepName = (s) => s.say || { walk: 'Marche', jog: 'Trot très lent', easy: 'Course facile', act: 'Endurance active', thr: 'Allure seuil', long: 'Répétition', short: 'Vite', fast: 'Vite et relâché' }[s.p];
export function stepTarget(s, v) { // consigne d'allure : chiffrée si la VMA est connue, sinon à la respiration
  if (s.test) return 'La plus grande distance possible, à allure régulière'; if (s.p === 'walk') return '';
  const t = M.target(s.lo, s.hi, v); const feel = M.ZONE[s.p].feel; return !t ? feel : t.slow ? 'Le trot le plus lent possible, ou de la marche' : s.s <= 20 ? `Jusqu’à ${t.speed.split(' à ').at(-1)}` : `${t.pace} (${t.speed})`;
}
const metaOf = (s, eq) => `environ ${km(M.metersOf(s.blocks, eq))}, ${mins(M.totalSec(s.blocks))}`; const cap = (x) => x[0].toUpperCase() + x.slice(1);
const stopNote = (l) => (l.reason === 'restricted' ? '<p>Tu as indiqué que l’effort soutenu t’est déconseillé. La course n’est donc pas proposée. <a class="link" href="#/sport/marche">Marcher</a></p>'
  : `<p>${l.reason === 'medical' ? 'Une grossesse, une maladie ou un traitement suivi' : `Tu as noté : ${esc(l.names.join(', ').toLowerCase())}`}. Courir ajoute des chocs : demande d’abord l’avis d’un médecin ou d’un kiné. En attendant, <a class="link" href="#/sport/marche">la marche</a> développe aussi ton endurance.</p>`);
const clearRow = (l) => (l.sig ? `<div class="row between walk-set"><span>Un médecin ou un kiné m’autorise à courir<br><span class="subtle">${l.names.length ? `Malgré : ${esc(l.names.join(', ').toLowerCase())}` : 'Avec ma situation actuelle'}</span></span>${switchInput('runClear', l.cleared, 'Accord d’un professionnel pour courir')}</div>` : '');
export const resumeRun = () => (state.runLive ? `<a class="resume" href="#/course"><span class="grow"><b>${state.runLive.done ? 'Course à enregistrer' : 'Course en cours'}</b><br>${esc(state.runLive.name)}</span><span class="btn small">${icon('play')} Reprendre</span></a>` : '');

// ---------------- Page principale ----------------
const gauge = (label, a, b, u) => `<div class="gz"><div class="row between"><span>${label}</span><b class="num">${fmtNum(a, 1)}<small> sur ${fmtNum(b, 1)} ${u}</small></b></div><div class="bar"><i style="width:${Math.min(100, (a / (b || 1)) * 100).toFixed(0)}%"></i></div></div>`;
function weekRows(w) {
  return `<div class="run-g">${gauge('Kilomètres', w.meters / 1000, w.goal / 1000, 'km')}${gauge('Minutes', w.min, Math.round(w.plan), 'min')}</div><div class="list">${w.rows.map((x) => { const d = x.done; const late = !d && x.date < w.t; const here = !d && x === w.next; const p = d?.run?.plan === run().id;
    return `<a class="list-item ${late && !here ? 'faded' : ''}" ${d ? `href="#/${d.track ? `parcours/sortie/${d.id}` : d.meters ? 'sport/historique' : `sport/activite/${d.id}`}"` : `href="#/sport/course/seance/${w.entry.i}-${x.slot}"`}><span class="run-day ${d ? 'done' : here ? 'now' : ''}">${d ? icon('check') : `<b>${dayName(x.date).slice(0, 3)}</b>`}</span>
      <span class="grow"><span class="nm">${esc(d ? (p ? x.s.name : d.title) : x.s.name)}</span><br><span class="subtle">${d ? `${esc(dayName(d.date))}, ${d.minutes} min${d.meters ? `, ${distText(d.meters, 'run')}` : '. Ajouter la distance'}` : late && !here ? 'Pas faite, et ce n’est pas grave' : cap(metaOf(x.s, w.eq))}</span></span>${d ? '' : icon('right', 'chev')}</a>`; }).join('')}</div>`;
}
let by = 'km';
function bars(r, now, eq) {
  const all = Array.from({ length: M.weekCount(r) }, (_, k) => { const i = r.start + k; const s = M.weekSessions(r, i, eq); return { i, m: by === 'km' ? M.runMeters(s, eq) / 1000 : s.reduce((t, x) => t + M.totalSec(x.blocks), 0) / 60, light: M.isLight(r, i) }; }); const top = Math.max(...all.map((x) => x.m));
  const cur = Math.max(0, now - r.start);
  return `<div class="segmented" style="margin-bottom:var(--sp-3)">${[['km', 'Kilomètres'], ['min', 'Minutes']].map(([k, t]) => `<button data-a="runBy" data-v="${k}" aria-pressed="${by === k}">${t}</button>`).join('')}</div><div class="run-bars" role="img" aria-label="${by === 'km' ? 'Kilomètres prévus' : 'Minutes prévues'} par semaine, semaine ${cur + 1} sur ${all.length}">${all.map((x, k) => `<i class="${x.i < now ? 'done' : x.i === now ? 'now' : ''} ${x.light ? 'light' : ''}" style="--h:${Math.max(10, (x.m / top) * 100).toFixed(0)}%"><em>${x.i === now || k === all.length - 1 ? fmtNum(x.m, 0) : ''}</em></i>`).join('')}</div>
    <div class="row between small muted"><span>Semaine 1</span><span>${all.length > 1 ? `Semaine ${all.length}` : ''}</span></div><p class="hint" style="margin:var(--sp-2) 0 0">${by === 'km' ? 'Kilomètres estimés par semaine, marche comprise, d’après ton allure.' : 'Minutes par semaine, marche comprise.'} Les semaines plus claires sont volontairement légères.</p>`;
}
function nextCard(w, workouts) {
  const r = run(); const { next, fit, entry, t } = w;
  if (fit.kind === 'block') return `<section class="sec act"><h2>D’abord, laisse passer la douleur</h2><p class="tagline">Tu as signalé une douleur forte à ta dernière sortie. Ne cours pas dessus. Si elle dure plus de quelques jours, gêne la marche ou s’accompagne d’un gonflement, vois un médecin ou un kiné.</p>
    <button class="btn secondary block" data-a="runPainOk">Je n’ai plus mal, reprendre en marchant</button></section>`;
  if (!next) return `<section class="sec act"><h2>${entry.i === r.end ? 'Dernière semaine terminée' : 'Semaine bouclée'}</h2><p class="tagline">${entry.i === r.end ? 'Tu es au bout de ton programme. Tu peux choisir la suite dès maintenant.' : 'Le repos fait partie de l’entraînement. La suite arrive lundi.'}</p>${fit.kind === 'walk' ? '<p class="note coral"><span>Tu as signalé une douleur à ta dernière sortie. Laisse-la passer : la prochaine séance sera une marche. Si elle dure, parles-en à un médecin ou à un kiné.</span></p>' : ''}${entry.i === r.end ? '<a class="btn block" href="#/sport/course/reglage">Choisir la suite</a>' : ''}</section>`;
  const s = fit.s; const last = workouts.find((x) => x.activity === 'run' || x.run); const since = last ? diffDays(last.date, t) : 9; const off = offRun(t);
  const when = next.date === t ? 'Aujourd’hui' : next.date < t ? 'Quand tu veux cette semaine' : dayName(next.date);
  return `<section class="sec act"><p class="over" style="margin:0">${off ? 'Programme en pause' : when}</p><h2>${esc(s.name)}</h2><p class="tagline">${cap(metaOf(s, w.eq))}. ${esc(s.aim)}</p>${relief(s.blocks, 'big')}
    ${fit.note ? `<div class="note" style="margin:var(--sp-3) 0 0"><div>${esc(fit.note)}${fit.kind === 'light' ? '<br><button class="txt-btn" data-a="runKeep">Garder la séance prévue</button>' : ''}</div></div>` : fit.kind === 'kept' ? '<div class="note" style="margin:var(--sp-3) 0 0"><div>Séance complète gardée. Écoute-toi, tu peux finir en marchant.<br><button class="txt-btn" data-a="runKeep">Reprendre la version allégée</button></div></div>' : ''}
    ${since < 2 && fit.kind !== 'walk' ? `<p class="note" style="margin:var(--sp-3) 0 0"><span>Tu as couru ${since < 1 ? 'aujourd’hui' : 'hier'}. ${r.level < 3 || s.hard ? 'Attends au moins un jour : c’est au repos que le corps progresse.' : 'Garde une allure vraiment facile.'}</span></p>` : ''}
    ${!w.v && ['thr', 'long2', 'short', 'goal'].includes(s.type) && r.level > 2 ? '<div class="note" style="margin:var(--sp-3) 0 0"><div>Cette séance se règle sur ta VMA, que l’app ne connaît pas encore.<br><a class="txt-btn" href="#/sport/course/test">Faire le test avant</a></div></div>' : ''}
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="runGo" data-i="${entry.i}" data-slot="${next.slot}">${icon('play')} Commencer</button><a class="txt-btn" href="#/sport/course/seance/${entry.i}-${next.slot}">Voir la fiche ${icon('right')}</a></section>`;
}
const vmaSec = (workouts) => {
  const v = M.vmaNow(run(), workouts); const due = M.retestDue(run(), workouts, today());
  return sec('Ma VMA', v ? `<div class="row between"><div class="kpis one"><div><b class="num">${fmtNum(v.v)}<small> km/h</small></b><span>${v.known ? 'indiquée' : 'estimée'} le ${esc(shortDate(v.date))}</span></div></div></div>
    <p class="muted" style="margin:var(--sp-3) 0 0">${M.vmaLevel(v.v)[0]}. Elle sert à calculer tes allures.</p>${due ? '<p class="note sage" style="margin-top:var(--sp-3)"><span>Ton dernier test date de plus de six semaines. Si tu te sens en forme, tu peux le refaire. Rien ne presse.</span></p>' : ''}
    <div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)"><a class="txt-btn" href="#/sport/course/allures">Mes allures ${icon('right')}</a><a class="txt-btn" href="#/sport/course/test">${due ? 'Refaire le test' : 'Le test'} ${icon('right')}</a></div>`
    : `<p class="muted" style="margin-top:0">${active() && run().level > 2 ? 'C’est elle qui règle tes allures et tes fractionnés. La distance courue en six minutes suffit à l’estimer : fais le test quand tu te sens en forme.' : 'C’est la vitesse à laquelle ton corps utilise le plus d’oxygène. Elle s’estime avec la distance courue en six minutes. Pour débuter, tu peux courir à la respiration et faire le test plus tard.'}</p><div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)"><a class="txt-btn" href="#/sport/course/test">M’évaluer ${icon('right')}</a><a class="txt-btn" href="#/sport/course/allures">Comprendre les allures ${icon('right')}</a></div>`);
};
function settingsSec(l) {
  const p = { sound: true, voice: false, vibrate: true, ...run().prefs };
  return sec('Réglages', `<div class="row between walk-set"><span>Sons<br><span class="subtle">À chaque changement d’étape</span></span>${switchInput('runSound', p.sound, 'Sons')}</div>${active() ? `<div class="row between walk-set"><span>Course uniquement<br><span class="subtle">Les séances de renforcement ne sont plus prévues tant que le programme dure</span></span>${switchInput('runSolo', !!run().solo, 'Course uniquement')}</div>` : ''}<div class="row between walk-set"><span>GPS<br><span class="subtle">${GPS_TEXT} <a class="link" href="#/parcours">Mes parcours</a></span></span>${switchInput('runGps', !!p.trace, 'Suivre la course avec le GPS')}</div><div class="row between walk-set"><span>Voix<br><span class="subtle">Annonce l’étape et l’allure</span></span>${switchInput('runVoice', p.voice, 'Voix')}</div>
    ${canBuzz ? `<div class="row between walk-set"><span>Vibrations</span>${switchInput('runVib', p.vibrate, 'Vibrations')}</div>` : ''}${clearRow(l)}
    ${active() ? `<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-3)"><a class="txt-btn" href="#/sport/course/reglage">Changer d’objectif ou de jours</a><button class="txt-btn" data-a="runStop">Mettre le programme de côté</button></div>` : ''}`);
}
function hubView(workouts) {
  workouts = withMill(workouts);
  const r = run(); const l = runLim(); const art = figure('@run', { live: true }); const n = workouts.filter((w) => w.activity === 'run').length;
  const more = n ? `<a class="txt-btn" href="#/sport/course/progres">Mes progrès en course ${icon('right')}</a>` : '';
  const head = (sub) => banner({ tone: 'peach', back: 'sport/mes-seances', title: 'Course à pied', sub, art });
  if (l.stop) return page(head('Ta sécurité d’abord.'), `${resumeRun()}<div class="narrow">${sec('Avant de courir', `<div class="note coral"><div>${stopNote(l)}</div></div>${l.reason === 'restricted' ? '' : clearRow(l)}`)}${more}</div>`);
  if (!active() || r.finished) {
    return page(head(r.finished ? 'Programme terminé.' : 'Apprendre à courir, pas à pas.'), `${resumeRun()}<div class="split"><div>
      <section class="sec act"><h2>${r.finished ? `${esc(M.phaseName(r) || goalLabel(r))} : c’est fait` : 'Ton programme'}</h2><p class="tagline">${r.finished ? 'Tu es allé au bout. Choisis la suite, ou garde le rythme avec des courses libres.' : 'Quelques questions, et tu as un programme progressif adapté à ton niveau et à tes jours. Il s’ajuste ensuite à ce que tu ressens.'}</p>
        <a class="btn block" href="#/sport/course/reglage">${r.finished ? 'Choisir la suite' : 'Créer mon programme'}</a>${r.stopped ? `<button class="txt-btn" data-a="runResume">Reprendre « ${esc(goalLabel(r))} »</button>` : ''}</section>
      ${sec('Les programmes', M.GROUPS.map(([t, l]) => `<h3 class="mini-h">${t}</h3><div class="list">${l.map((g) => `<button class="list-item" data-a="runPick" data-v="${g}"><span class="grow"><span class="nm">${M.GOALS[g]}</span><br><span class="subtle">${M.GOAL_TXT[g]}</span></span>${icon('right', 'chev')}</button>`).join('')}</div>`).join(''))}
      ${sec('Courir librement', `<p class="muted" style="margin-top:0">Un simple chrono, et ta course rejoint l’historique.</p><button class="btn secondary block" data-a="runFree">${icon('play')} Course libre</button><a class="txt-btn" href="#/sport/activite/tapis">Noter une course sur tapis ${icon('right')}</a>`)}</div><div>${vmaSec(workouts)}${more ? sec('Progrès', more) : ''}${settingsSec(l)}</div></div>`);
  }
  const w = week(workouts); const why = M.WHY[w.entry.why]; const k = w.entry.i - r.start; const phase = M.phaseName(r); const ahead = M.canAhead(r, workouts);
  const p = M.progress(r, workouts, today());
  return page(head(`${esc(goalLabel(r))}. ${M.LEVELS[r.level][0]}.`), `${resumeRun()}${offRun(today()) ? '<p class="note" style="margin-top:var(--sp-3)"><span>Ton programme est en pause. Rien n’est attendu, rien n’est perdu.</span></p>' : ''}<div class="split"><div>${nextCard(w, workouts)}
      ${why && w.fit.kind !== 'block' ? `<p class="note" style="margin-top:var(--sp-3)"><span><b>${why[0]}.</b> ${why[1]}</span></p>` : ''}
      ${ahead ? '<div class="note sage" style="margin-top:var(--sp-3)"><div>Tes trois dernières courses étaient faciles. Si tu en as envie, tu peux avancer d’une semaine. Rester sur ce rythme est très bien aussi.<br><button class="txt-btn" data-a="runAhead">Avancer d’une semaine</button></div></div>' : ''}
      ${sec(`Semaine ${Math.max(1, k + 1)} sur ${M.weekCount(r)}`, weekRows(w), { link: M.isLight(r, w.entry.i) ? '<span class="tag sage">Semaine légère</span>' : '' })}</div>
    <div>${sec('Le programme', `${phase ? `<p class="muted" style="margin-top:0">Première étape : ${phase}. Ton objectif viendra ensuite, sur cette base.</p>` : ''}${bars(r, w.entry.i, w.eq)}`, { link: '<a class="link" href="#/sport/course/programme">Tout voir</a>' })}
      ${n ? sec('Mes progrès', `<div class="facts" style="margin-top:0"><div><b>${p.n}</b><span>${p.n > 1 ? 'courses' : 'course'}</span></div>${p.longest ? `<div><b>${Math.floor(p.longest)}<small> min</small></b><span>sans arrêt</span></div>` : `<div><b>${fmtNum(Math.max(0, ...workouts.filter((x) => x.activity === 'run').map((x) => x.meters || 0)) / 1000, 1)}<small> km</small></b><span>la plus longue</span></div>`}<div><b>${fmtNum(p.meters / 1000, 1)}<small> km</small></b><span>en tout</span></div></div>`, { link: '<a class="link" href="#/sport/course/progres">Détails</a>' }) : ''}
      ${vmaSec(workouts)}${sec('', `<button class="btn secondary block" data-a="runFree">${icon('play')} Course libre</button><a class="txt-btn" href="#/sport/activite/tapis">Noter une course sur tapis ${icon('right')}</a>`)}${settingsSec(l)}</div></div>`);
}

// ---------------- Créer ou changer le programme ----------------
let f = null; let picked = null;
const lifting = () => DAY_LABELS.filter((_, i) => plannedWorkout(addDays(weekStart(today()), i), state.profile)); // jours de renforcement
function setupView(workouts) {
  const l = runLim(); if (l.stop) return hubView(workouts);
  if (!f) { const best = M.progress(run(), workouts, today()).longest; const n = workouts.filter((w) => w.activity === 'run' && diffDays(w.date, today()) < 28).length; f = { cont: best >= 1 ? M.contOf(best) : null, freq: n ? Math.min(3, Math.round(n / 4)) : 0, goal: run().goal && !run().finished ? run().goal : null, days: run().days?.length ? [...run().days] : [], soft: false, solo: run().solo ?? true }; if (picked) { f.goal = picked; picked = null; } }
  const v = vma(workouts); const top = f.cont == null ? 1 : M.levelFrom({ cont: f.cont, freq: f.freq, vma: v }); const level = f.soft ? Math.max(1, top - 1) : top; f.level = level; const cap = M.maxDays(level, f.freq); const least = M.minDays(f.goal); const early = M.tooSoon(f.goal, level, f.cont, ref(workouts));
  if (f.goal && M.already(f.goal, f.cont ?? 0, level)) f.goal = null; if (f.days.length > cap) f.days = f.days.slice(0, cap);
  const near = M.adjacent(f.days); const ready = f.cont != null && f.goal && !early && f.days.length >= least && !(level < 3 && near); const pl = ready ? M.makePlan({ id: 'x', goal: f.goal, level, cont: f.cont, days: f.days, from: today(), eq: ref(workouts), solo: f.solo }) : null; const kms = pl && [pl.start, pl.end].map((i) => Math.round(M.runMeters(M.weekSessions(pl, i, M.kmRef(pl, workouts)), M.kmRef(pl, workouts)) / 1000));
  const chip = (a, x, t, on, dis) => `<button class="chip" data-a="${a}" data-v="${x}" aria-pressed="${on}" ${dis ? 'disabled style="opacity:.42"' : ''}>${t}</button>`; const lift = lifting();
  return page(banner({ tone: 'peach', back: 'sport/course', title: 'Mon programme', sub: 'Réponds selon ce que tu fais aujourd’hui, pas selon ce que tu aimerais faire.' }), `<div class="narrow"><section class="sec">
    <h3 style="margin-bottom:var(--sp-3)">Combien de temps peux-tu courir sans t’arrêter ?</h3><div class="chips wrap">${M.CONT.map(([x, t]) => chip('rsCont', x, t, f.cont === x)).join('')}</div>
    <p class="hint" style="margin-top:var(--sp-3)">En courant lentement. Tu ne sais pas&nbsp;? <a class="link" href="#/sport/course/test">Fais l’évaluation douce</a>, ou choisis en dessous.</p>
    <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Combien de fois par semaine cours-tu en ce moment ?</h3><div class="segmented">${[[0, 'Jamais'], [1, '1 fois'], [2, '2 fois'], [3, '3 et +']].map(([x, t]) => `<button data-a="rsFreq" data-v="${x}" aria-pressed="${f.freq === x}">${t}</button>`).join('')}</div>
    ${f.cont == null ? '' : `<div class="note" style="margin-top:var(--sp-4)"><div><b>Profil : ${M.LEVELS[level][0].toLowerCase()}.</b> ${M.LEVELS[level][1]}.${top > 1 ? `<br><button class="txt-btn" data-a="rsSoft">${f.soft ? 'Revenir au profil proposé' : 'Commencer plus doucement'}</button>` : ''}${f.cont >= 45 && f.freq >= 3 && !v ? '<br>Une VMA connue ouvre le profil avancé.' : ''}</div></div>`}</section>
    <section class="sec"><h3 style="margin-bottom:var(--sp-3)">Ton objectif</h3>${M.GROUPS.map(([h, l]) => `<h4 class="mini-h">${h}</h4><div class="chips wrap">${l.map((x) => chip('rsGoal', x, M.GOALS[x], f.goal === x, f.cont != null && M.already(x, f.cont, level))).join('')}</div>`).join('')}${f.goal ? `<p class="note" style="margin-top:var(--sp-3)"><span>${early ? 'Un peu tôt : passe d’abord par les 10 ou 15 km. À ton allure, la plus longue sortie resterait trop loin des 21 km.' : M.GOAL_TXT[f.goal]}</span></p>` : ''}${f.cont >= 20 ? '<p class="hint" style="margin-top:var(--sp-3)">Les objectifs grisés sont déjà acquis.</p>' : ''}</section>
    <section class="sec"><h3 style="margin-bottom:var(--sp-3)">Tes jours de course</h3><div class="chips wrap">${DAY_LABELS.map((d) => chip('rsDay', d.js, d.label, f.days.includes(d.js))).join('')}</div>
      <p class="hint" style="margin-top:var(--sp-3)">${least === cap ? cap : `De ${least} à ${cap}`} jours, avec du repos entre deux.${level > 2 ? ' Ajoute au plus un jour à ce que tu fais déjà.' : ''}${lift.length && !f.solo ? ` Tes séances de renforcement tombent : ${lift.map((d) => d.label.toLowerCase()).join(', ')}.` : ''}</p>
      ${near ? `<p class="note coral" style="margin-top:var(--sp-3)"><span>${level < 3 ? 'Laisse au moins un jour de repos entre deux courses : tes tendons s’adaptent moins vite que ton souffle.' : 'Deux jours se suivent. Le programme y évitera deux séances exigeantes d’affilée.'}</span></p>` : ''}</section>
    <section class="sec"><h3 style="margin-bottom:var(--sp-3)">Le reste de ta semaine</h3><div class="segmented">${[[1, 'Course uniquement'], [0, 'Avec renforcement']].map(([x, t]) => `<button data-a="rsSolo" data-v="${x}" aria-pressed="${f.solo === !!x}">${t}</button>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">${f.solo ? 'Seules tes courses sont prévues sur l’accueil et dans la semaine. Tes autres séances restent accessibles.' : 'Tes séances de renforcement restent prévues à côté de la course.'}</p></section>
    ${pl ? `<section class="sec act"><h2>${M.weekCount(pl)} semaines, ${f.days.length} courses par semaine</h2><p class="tagline"><b>D’environ ${kms[0]} à ${kms[1]} km par semaine.</b> ${M.phaseName(pl) ? `Première étape : ${M.phaseName(pl)}. ${esc(M.GOALS[f.goal])} viendra ensuite, sur cette base.` : pl.then ? 'D’abord 30 minutes de course facile : c’est la base qui rend le travail de vitesse utile et sûr.' : 'Une semaine sur quatre environ est plus légère.'} Cette durée est un repère : le programme répète une semaine quand c’est utile.</p><button class="btn block" data-a="rsSave">${active() ? 'Remplacer mon programme' : 'Commencer ce programme'}</button></section>` : `<p class="hint" style="margin-top:var(--sp-4)">Choisis ton niveau, ton objectif et au moins ${least === 3 ? 'trois' : 'deux'} jours.</p>`}</div>`);
}

// ---------------- Programme complet et fiche ----------------
function planView(workouts) {
  if (!active()) return hubView(workouts); const r = run(); const now = entryNow().i; const eq = ref(workouts);
  const rows = Array.from({ length: M.weekCount(r) }, (_, k) => { const i = r.start + k; const s = M.weekSessions(r, i, eq); const total = s.reduce((t, x) => t + M.totalSec(x.blocks), 0);
    return `<li class="${i < now ? 'done' : i === now ? 'now' : ''}"><button data-a="runWeek" data-i="${i}"><span class="n">${i < now ? icon('check') : k + 1}</span><span class="grow"><span class="nm">${esc(s.at(-1).name)}${r.kind === 'ladder' && s.at(-1).type !== 'goal' ? `, ${mins(M.runSecOf(s.at(-1).blocks))} de course` : ''}</span><br><span class="subtle">${plural(s.length, 'séance', 'séances')}, environ ${km(M.runMeters(s, eq))}, ${mins(total)}</span></span>${M.isLight(r, i) ? '<span class="tag sage">Légère</span>' : ''}</button></li>`; });
  return page(banner({ tone: 'peach', back: 'sport/course', title: 'Le programme', sub: `${esc(goalLabel(r))}. ${M.LEVELS[r.level][0]}.` }), `<div class="narrow">${sec('Volume', bars(r, now, eq))}${sec(`${M.weekCount(r)} semaines`, `<ol class="path-steps">${rows.join('')}</ol><p class="hint" style="margin-top:var(--sp-3)">Le programme n’avance que si la semaine s’est bien passée. Une semaine peut se répéter, et c’est normal.</p>`)}</div>`);
}
function weekSheet(i, workouts) {
  const r = run(); const v = ref(workouts); const l = M.weekSessions(r, i, v);
  const s = openSheet({ title: `Semaine ${i - r.start + 1}`, body: `<div class="list">${l.map((x, k) => `<button class="list-item" data-a="go" data-k="${k}"><span class="grow"><span class="nm">${esc(x.name)}</span><br><span class="subtle">${metaOf(x, v)}</span></span>${icon('right', 'chev')}</button>`).join('')}</div>`, actions: { go: (el) => { s.close(); app.go(`sport/course/seance/${i}-${el.dataset.k}`); } } });
}
const dur = (s) => (s % 60 === 0 && s >= 60 ? `${s / 60} min` : s > 60 ? clock(s) : `${s} s`);
export function blocksHtml(blocks, v, eq = v) { // v : VMA, pour les allures ; eq : vitesse de référence, pour les distances
  return `<div class="run-blocks">${blocks.map((b) => `<div class="rb"><div class="row between"><h3>${esc(b.t)}</h3>${b.n > 1 ? `<span class="tag">${b.n} fois</span>` : ''}</div>${b.steps.map((s) => { const m = s.m || (s.p !== 'walk' && !s.test ? M.stepMeters(s, eq) : null); const t = stepTarget(s, v); const pct = s.p !== 'walk' && !s.test ? `${s.lo} à ${s.hi} % de VMA` : '';
    return `<div class="rs k-${s.p}"><i></i><span class="grow"><span class="nm">${esc(stepName(s))}</span>${t ? `<br><span class="subtle">${t}</span>` : ''}${pct && v ? `<br><span class="hint">${pct}</span>` : ''}</span><span class="num rs-v"><b>${s.open ? (s.m ? `${s.m / 1000} km` : 'Libre') : dur(s.s)}</b>${m && !s.m ? `<br><small>≈ ${distText(m, m < 1000 ? 'swim' : 'run')}</small>` : ''}</span></div>`; }).join('')}${b.skip ? '<p class="hint" style="margin:var(--sp-1) 0 0 var(--sp-4)">Pas de récupération après la dernière.</p>' : ''}</div>`).join('')}</div>`;
}
function sheetView(id, workouts) {
  const r = run(); if (!active()) return hubView(workouts); const [i, slot] = String(id).split('-').map(Number); const v = vma(workouts); const eq = ref(workouts); const all = i >= 0 && i <= r.end ? M.weekSessions(r, i, eq) : []; let s = all[slot]; if (!s) return planView(workouts);
  const cur = i === entryNow().i && !r.finished; const nx = cur && week(workouts).next; const fit = nx?.slot === slot ? fitToday(s, workouts, nx.date) : { s }; const block = fit.kind === 'block'; if (fit.s) s = fit.s; const m = M.metersOf(s.blocks, eq);
  return page(banner({ tone: 'peach', back: 'sport/course', over: `Semaine ${i - r.start + 1}, séance ${slot + 1} sur ${all.length}`, title: esc(s.name), sub: esc(s.aim), art: figure(s.type === 'marche' ? 'brisk-walk' : '@run', { live: true }) }), `<div class="split"><div>
    <section class="sec">${relief(s.blocks, 'big')}<div class="facts"><div><b>${Math.round(M.totalSec(s.blocks) / 60)}<small> min</small></b><span>en tout</span></div><div><b>${Math.round(M.runSecOf(s.blocks) / 60)}<small> min</small></b><span>de course</span></div><div><b>${m ? fmtNum(m / 1000, 1) : '—'}<small> km</small></b><span>environ</span></div></div></section>
    ${fit.note ? `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(fit.note)}</span></p>` : ''}${sec('La séance', blocksHtml(s.blocks, v, eq))}</div>
    <div>${sec('Conseils', `<ul class="tips">${s.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${v ? '' : '<p class="hint" style="margin-top:var(--sp-3)">Sans VMA, les allures se règlent à la respiration. <a class="link" href="#/sport/course/test">M’évaluer</a></p>'}`)}
      ${sec('Fatigue ou douleur ?', '<p class="muted" style="margin-top:0">Jambes lourdes, souffle court, courbatures des deux côtés : c’est une fatigue normale. Une douleur précise, d’un seul côté, qui augmente ou change ta foulée : arrête-toi et marche.</p><p class="muted">Douleur dans la poitrine, malaise ou essoufflement anormal : arrête tout et appelle le 15 ou le 112.</p>')}
      ${block ? '<p class="note coral"><span>Tu as signalé une douleur forte. Attends qu’elle ait disparu avant de courir.</span></p>' : `<div class="dock"><button class="btn block" data-a="runGo" data-i="${i}" data-slot="${slot}">${icon('play')} Commencer</button></div>`}</div></div>`);
}

// ---------------- Évaluation ----------------
let warn = null; // null : pas répondu, true : une situation à risque, false : aucune
let result = null;
const RISKS = ['Maladie du cœur, des poumons ou traitement suivi', 'Douleur dans la poitrine, malaise ou essoufflement anormal à l’effort', 'Douleur ou blessure en ce moment', 'Grossesse ou accouchement récent', 'Fièvre ou maladie ces deux dernières semaines', 'Reprise après une longue période sans sport, surtout après 40 ans'];
function testView(workouts) {
  const l = runLim(); if (l.stop) return hubView(workouts); const last = workouts.find((w) => w.activity === 'run' || w.run); const sore = !!last?.pain?.length; const no = warn === true || sore; const h = M.vmaHistory(run(), workouts);
  const res = result ? `<section class="sec act"><h2>${fmtNum(result)} km/h de VMA estimée</h2><p class="tagline"><b>${M.vmaLevel(result)[0]}.</b> ${M.vmaLevel(result)[1]}</p><p class="small muted">Une estimation de terrain, à environ 1 km/h près. Ce n’est pas une mesure médicale ni de laboratoire.</p><a class="btn block" href="#/sport/course/allures">Voir mes allures</a><a class="txt-btn" href="#/sport/course${active() ? '' : '/reglage'}">${active() ? 'Revenir à mon programme' : 'Créer mon programme'} ${icon('right')}</a></section>` : '';
  return page(banner({ tone: 'peach', back: 'sport/course', title: 'M’évaluer', sub: 'Deux façons de trouver ton point de départ.' }), `${res}<div class="split"><div>
    ${sec('Évaluation douce', `<p class="muted" style="margin-top:0">Conseillée si tu débutes ou reprends. Tu trottines aussi lentement que possible, et tu t’arrêtes dès que tu ne peux plus parler en phrases complètes. Pas d’effort maximal, pas de VMA : seulement ton point de départ.</p>${sore ? '<p class="note coral" style="margin-top:var(--sp-3)"><span>Tu as signalé une douleur à ta dernière sortie. Attends qu’elle ait disparu.</span></p>' : `<button class="btn block" style="margin-top:var(--sp-3)" data-a="runEval">${icon('play')} Commencer en douceur</button>`}`)}
    ${sec('Test de 6 minutes', `<p class="muted" style="margin-top:0">Le but : parcourir la plus grande distance possible en six minutes, à allure régulière. La distance donne une estimation de ta VMA, qui sert à régler tes allures.</p>
      <h3 class="mini-h">Es-tu dans l’une de ces situations ?</h3><ul class="tips">${RISKS.map((x) => `<li>${x}</li>`).join('')}</ul><div class="segmented" style="margin-top:var(--sp-3)"><button data-a="runRisk" data-v="1" aria-pressed="${warn === true}">Oui, au moins une</button><button data-a="runRisk" data-v="0" aria-pressed="${warn === false}">Non, aucune</button></div>
      ${no ? '<p class="note coral" style="margin-top:var(--sp-3)"><span>Pas de test maximal pour l’instant. Demande l’avis d’un médecin, et commence sans VMA : le programme fonctionne très bien à la respiration.</span></p>' : warn === false ? `<p class="note" style="margin-top:var(--sp-3)"><span>Si courir 5 minutes d’affilée est encore difficile, garde ce test pour plus tard : il sera plus juste, et plus agréable.</span></p><button class="btn block" style="margin-top:var(--sp-3)" data-a="runTest">${icon('play')} Lancer le test guidé</button>` : ''}`)}
    ${no ? '' : sec('Test déjà fait ?', `<div class="field"><label for="vm-m">Distance parcourue en 6 minutes (m)</label><input id="vm-m" class="input" inputmode="numeric" autocomplete="off" placeholder="Ex. 1000" data-c="vmaLive" data-live></div><p id="vm-out" class="muted" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-3)" aria-live="polite"></p><button class="btn secondary block" data-a="vmaSave">Enregistrer ce test</button>
      <div class="field" style="margin-top:var(--sp-4)"><label for="vm-v">Ou ma VMA, si je la connais (km/h)</label><input id="vm-v" class="input" inputmode="decimal" autocomplete="off" placeholder="Ex. 11,5"></div><button class="btn secondary block" data-a="vmaKnown">Enregistrer ma VMA</button>`)}</div>
    <div>${sec('Bien préparer le test', `<h3 class="mini-h" style="margin-top:0">Conditions</h3><ul class="tips"><li>En forme, sans séance difficile la veille, au moins deux heures après un repas.</li><li>Terrain plat et mesuré : une piste d’athlétisme est l’idéal (un tour au couloir 1 fait 400 m).</li><li>Pas de forte chaleur, de verglas ni de vent fort.</li></ul>
      <h3 class="mini-h">Matériel</h3><ul class="tips"><li>Des chaussures de course et ton téléphone, son activé.</li><li>De quoi repérer la distance : tours de piste, le plus précis, ou le GPS de l’app.</li></ul>
      <h3 class="mini-h">Déroulé, environ 24 minutes</h3><ol class="steps"><li>Échauffement : 3 min de marche active, 7 min de trot, 3 accélérations progressives.</li><li>Deux minutes de marche.</li><li>Six minutes de course. Pars à une allure que tu penses tenir jusqu’au bout, accélère seulement dans la dernière minute.</li><li>Au signal, repère où tu es et note la distance.</li><li>Cinq minutes de marche. Ne t’arrête pas d’un coup, bois un peu.</li></ol>
      <p class="muted">Le lendemain, repos ou marche. Arrête-toi tout de suite en cas de douleur dans la poitrine, de vertige ou de malaise, et appelle le 15 ou le 112 si cela ne passe pas.</p>`)}
      ${sec('Comment c’est calculé', '<p class="muted" style="margin-top:0">VMA en km/h = distance en mètres divisée par 100. Exemple : 1 000 m en six minutes donnent 10 km/h.</p><p class="muted">Refaire le test toutes les six à huit semaines suffit largement.</p>')}
      ${h.length ? sec('Mes évaluations', `<div class="kv">${[...h].reverse().map((x) => `<div><span>${esc(shortDate(x.date))}<br><small>${x.known ? 'VMA indiquée' : `${fmtNum(x.m, 0)} m en 6 min`}</small></span><b class="num">${fmtNum(x.v)} km/h</b>${x.known ? `<button class="icon-btn ghost" data-a="vmaDel" data-at="${x.at}" aria-label="Supprimer">${icon('trash')}</button>` : ''}</div>`).join('')}</div>`) : ''}</div></div>`);
}

// ---------------- Allures ----------------
function zonesView(workouts) {
  const x = M.vmaNow(run(), workouts); const v = x?.v; const low = v && M.target(60, 70, v);
  return page(banner({ tone: 'peach', back: 'sport/course', title: 'Mes allures', sub: v ? `Calculées avec ta VMA de ${fmtNum(v)} km/h.` : 'Pour l’instant, à la respiration.' }), `<div class="narrow">
    ${v ? '' : sec('', '<p class="muted" style="margin:0">Sans VMA, fie-toi à ta respiration : c’est déjà une très bonne méthode. Après une évaluation, les vitesses s’afficheront ici.</p><a class="txt-btn" href="#/sport/course/test">M’évaluer</a>')}
    ${low && (low.slow || low.cut) ? '<p class="note" style="margin-top:var(--sp-3)"><span>Avec ta VMA actuelle, l’endurance la plus douce correspond presque à de la marche rapide. Alterner marche et trot très lent est donc la bonne façon de la travailler.</span></p>' : ''}
    ${sec('Les sept allures', `<div class="zones">${M.ZONES.map((z) => { const t = M.target(z.lo, z.hi, v); return `<div class="zone k-${z.p}"><div class="row between"><h3>${z.name}</h3><span class="tag num">${z.lo} à ${z.hi} %</span></div>${t ? `<p class="num z-v"><b>${t.slow ? 'Trot très lent' : t.speed}</b><span>${t.slow ? 'ou marche' : t.pace}</span></p>` : ''}<p><b>${z.feel}.</b> ${z.aim}</p><p class="subtle">${z.use}.</p></div>`; }).join('')}</div>`)}
    ${sec('À savoir', '<p class="muted" style="margin-top:0">Le pourcentage est une part de ta VMA. Chaque séance utilise une fourchette précise : plus une répétition est longue, plus elle est lente. Garde environ quatre cinquièmes de ton temps en allure facile.</p><p class="muted">La chaleur, le vent, les côtes et la fatigue changent tout : la respiration passe toujours avant le chiffre.</p>')}</div>`);
}

// ---------------- Progrès ----------------
function progressView(workouts) {
  const p = M.progress(run(), workouts, today()); const aim = active() ? run().days.length : null; const rec = records(workouts, 'run');
  if (!p.n && !p.vma.length) return page(banner({ tone: 'butter', back: 'sport/course', title: 'Mes progrès' }), `<div class="narrow"><section class="sec">${empty('Tes progrès s’afficheront ici dès ta première course.', { art: 'sentier', link: ['sport/course', 'Choisir une séance'] })}</section></div>`);
  const chart = (t, pts, o, none) => sec(t, pts.length ? lineChart(pts, { label: t, ...o }) : `<p class="muted" style="margin:0">${none}</p>`); const top = Math.max(aim || 1, ...p.byWeek.map((x) => x.n));
  return page(banner({ tone: 'butter', back: 'sport/course', title: 'Mes progrès', sub: 'Regarde la tendance sur plusieurs semaines, pas une course isolée.' }), `${kpis([[p.n, '', p.n > 1 ? 'courses' : 'course'], [p.activeWeeks, '', p.activeWeeks > 1 ? 'semaines avec une course' : 'semaine avec une course'], [p.longest ? Math.floor(p.longest) : '—', 'min', 'sans m’arrêter'], [fmtNum(p.meters / 1000, 1), 'km', 'parcourus']])}
    <div class="split"><div>${p.meters ? sec('Kilomètres', distanceBody(workouts, 'run')) : sec('Kilomètres', '<p class="muted" style="margin:0">Ajoute la distance à la fin d’une course, ou depuis l’historique, pour suivre tes kilomètres et tes records.</p>')}
      ${sec('Régularité', `<div class="run-bars reg-run" role="img" aria-label="Courses par semaine">${p.byWeek.map((x, i) => `<i class="${x.n ? 'done' : 'none'} ${i === p.byWeek.length - 1 ? 'now' : ''}" style="--h:${x.n ? ((x.n / top) * 100).toFixed(0) : 4}%"><em>${x.n || ''}</em></i>`).join('')}</div><div class="row between small muted"><span>${esc(shortDate(p.byWeek[0].w))}</span><span>Cette semaine</span></div><p class="hint" style="margin:var(--sp-2) 0 0">Une semaine vide n’efface rien : l’endurance construite revient vite.</p>`)}</div>
    <div>${chart('VMA', p.vma.map((x) => ({ x: x.date, y: x.v })), { unit: ' km/h' }, 'Elle apparaîtra après ton premier test.')}
      ${chart('Course sans arrêt', p.cont, { unit: ' min', color: 'var(--sage)', yMin: 0 }, 'Mesurée pendant les courses guidées.')}
      ${chart('Allure moyenne', p.pace, { color: 'var(--water)', fmt: (v) => clock(v), unit: ' min/km', flip: true }, 'Note la distance de tes courses pour voir ton allure.')}${p.pace.length > 1 ? '<p class="hint" style="margin:var(--sp-2) var(--sp-1) 0">Plus la courbe monte, plus l’allure est rapide. Une sortie lente est souvent une bonne séance, pas un recul.</p>' : ''}</div></div>`);
}

export function runView(sub, id, workouts) {
  if (sub !== 'test') result = null; if (sub !== 'reglage') f = null;
  return sub === 'reglage' ? setupView(workouts) : sub === 'programme' ? planView(workouts) : sub === 'seance' ? sheetView(id, workouts) : sub === 'test' ? testView(workouts) : sub === 'allures' ? zonesView(workouts) : sub === 'progres' ? progressView(workouts) : hubView(workouts);
}

// ---------------- Départ ----------------
export async function startRun(s, { plan = null, w = null, slot = null } = {}) {
  if (state.runLive && !(await confirmSheet({ title: 'Une course est déjà en cours', message: 'En commencer une autre effacera celle qui n’est pas enregistrée.', confirm: 'Remplacer', cancel: 'La reprendre', danger: true }))) { app.go('course'); return; } if (state.runLive) await discard(state.runLive);
  const ws = await allWorkouts(); const v = vma(ws);
  await saveRunLive({ id: uid(), type: s.type, name: s.name, light: !!s.light, steps: M.flatten(s.blocks), blocks: s.blocks, tips: s.tips, vma: v, eq: ref(ws), plan, w, slot, startedAt: null, pausedAt: null, pausedMs: 0, date: today(), pain: [], done: false, rpe: null, feeling: null, body: null, dist: '', testDist: '', note: '' }); app.go('course');
}
// La séance du programme, adaptée à la dernière course
export async function goSession(i, slot) {
  const ws = await allWorkouts(); await syncRun(ws); const r = run(); const cur = i === entryNow().i && !r.finished; let s = M.weekSessions(r, i, ref(ws))[slot]; const row = cur && week(ws).rows.find((x) => x.slot === slot); const fit = fitToday(s, ws, row?.date); if (fit.kind === 'block') { toast('Attends que la douleur ait disparu', 'alert'); app.go('sport/course'); return; }
  s = fit.s; await startRun(s, cur ? { plan: r.id, w: entryNow().w, slot } : {});
}
const pref = (k) => async (el) => { await saveRun({ prefs: { ...run().prefs, [k]: el.checked } }); };
export const runActions = {
  runGo: (el) => goSession(Number(el.dataset.i), Number(el.dataset.slot)),
  runBy(el) { by = el.dataset.v; app.refresh(); }, runPick(el) { picked = el.dataset.v; app.go('sport/course/reglage'); }, rsSolo(el) { f.solo = el.dataset.v === '1'; app.refresh(); },
  runFree: () => startRun(M.freeSession()), runEval: () => startRun(M.evalSession()),
  runTest: () => startRun(M.testSession()),
  async runKeep() { await keepPlan(!keepFull); app.refresh(); },
  async runPainOk() { const l = (await allWorkouts()).find((w) => w.run || w.activity === 'run'); await saveRun({ painOk: l?.id || null }); app.refresh(); },
  async runAhead() { const r = run(); const e = entryNow(); await saveRun({ weeks: [...r.weeks.slice(0, -1), { ...e, i: Math.min(r.end, e.i + 1), why: 'ahead' }] }); toast('Semaine suivante'); app.refresh(); },
  async runStop() { if (!(await confirmSheet({ title: 'Mettre le programme de côté ?', message: 'Tes courses et ta progression sont gardées. Tu pourras le reprendre.', confirm: 'Mettre de côté' }))) return; await saveRun({ stopped: true }); app.refresh(); },
  async runResume() { const r = run(); const t = today(); const e = entryNow(); const gone = Math.floor(diffDays(e.w, weekStart(t)) / 14); await saveRun({ stopped: false, from: t, weeks: [{ w: weekStart(t), i: Math.max(0, e.i - Math.min(4, gone)), why: gone ? 'back' : 'start' }] }); app.refresh(); },
  async runWeek(el) { weekSheet(Number(el.dataset.i), await allWorkouts()); },
  rsCont(el) { f.cont = Number(el.dataset.v); app.refresh(); }, rsFreq(el) { f.freq = Number(el.dataset.v); app.refresh(); }, rsSoft() { f.soft = !f.soft; app.refresh(); }, rsGoal(el) { f.goal = el.dataset.v; app.refresh(); },
  rsDay(el) { const d = Number(el.dataset.v); const cap = M.maxDays(f.level, f.freq); if (f.days.includes(d)) f.days = f.days.filter((x) => x !== d); else if (f.days.length >= cap) { toast(`${cap} jours au plus avec ce profil`, 'info'); return; } else f.days = [...f.days, d]; app.refresh(); },
  async rsSave() {
    if (active() && !run().finished && !(await confirmSheet({ title: 'Remplacer le programme ?', message: 'Tes courses déjà faites restent dans l’historique et les statistiques.', confirm: 'Remplacer' }))) return;
    await saveRun(M.makePlan({ id: uid(), goal: f.goal, level: f.level, cont: f.cont, days: f.days, from: today(), eq: ref(await allWorkouts()), solo: f.solo })); f = null; toast('Programme prêt'); app.go('sport/course');
  },
  runRisk(el) { warn = el.dataset.v === '1'; app.refresh(); },
  async vmaSave() {
    const m = parseNum(document.getElementById('vm-m').value); const err = M.testError(m); if (err) { toast(err, 'alert'); return; }
    const v = M.vmaFrom(m); await addWorkout({ kind: 'activity', activity: 'run', title: 'Test de 6 minutes', date: today(), minutes: 6, sec: 360, meters: Math.round(m), intensity: 3, note: '', run: { type: 'test', complete: true, longest: 360, runSec: 360, walkSec: 0, test: { m: Math.round(m), sec: 360, vma: v } } }); showResult(v); toast('Test enregistré'); app.refresh();
  },
  async vmaKnown() { const v = parseNum(document.getElementById('vm-v').value); const err = M.vmaError(v); if (err) { toast(err, 'alert'); return; } await saveRun({ vmas: [...(run().vmas || []), { date: today(), v: Math.round(v * 10) / 10, at: Date.now() }] }); toast('VMA enregistrée'); app.go('sport/course/allures'); },
  async vmaDel(el) { if (!(await confirmSheet({ title: 'Supprimer cette VMA ?', message: 'Tes allures reviendront à l’évaluation précédente.', confirm: 'Supprimer', danger: true }))) return; await saveRun({ vmas: (run().vmas || []).filter((x) => String(x.at) !== el.dataset.at) }); app.refresh(); },
};
export const showResult = (v) => { result = v; };
export const runChanges = {
  runGps: pref('trace'), async runSolo(el) { await saveRun({ solo: el.checked }); toast(el.checked ? 'Seules les courses sont prévues' : 'Le renforcement est de nouveau prévu'); },
  runSound: pref('sound'), runVoice: pref('voice'), runVib: pref('vibrate'),
  async runClear(el) { await saveRun({ cleared: el.checked ? runLim().sig : null }); app.refresh(); },
  vmaLive(el) { const m = parseNum(el.value); const o = document.getElementById('vm-out'); o.textContent = m === null ? '' : M.testError(m) || `Soit une VMA estimée à ${fmtNum(M.vmaFrom(m))} km/h.`; },
};
