// Lecteur de séance plein écran : exercice par exercice, minuteur, repos,
// enregistrement des performances, signalement d'inconfort.
// L'état est enregistré à chaque geste (state.guided) : fermer ou recharger l'app ne fait rien perdre.
// Les minuteurs reposent sur une heure de fin, pas sur un décompte : ils restent justes écran verrouillé.
import { state, allWorkouts, addWorkout, saveGuided } from '../core/state.js';
import { diffDays, today, shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, plural, openSheet, confirmSheet, confetti, toast } from '../core/ui.js';
import { WK, FORMATS, buildSession } from '../data/workouts.js';
import { EX, ZONES, targetLabel } from '../data/exercises.js';
import { afterEffort, phrase, companion } from '../core/motivation.js';
import { edge } from '../core/layout.js';
import { figure, animateFigures, viewer, exo } from '../art/figure.js';
import { activeInjuries, verdict, BODY_BY } from '../data/injuries.js';
import { isAvoided } from '../core/training.js';
import { beep, keepAwake, releaseAwake } from '../core/device.js';
import { openReplace } from './replace.js';
import { uid } from '../core/db.js';
import { sessionWins } from '../core/wins.js';
import { winList } from './home.js';
import { wkLevel } from '../core/coaching.js';
import { variant } from '../core/training.js';
import { app } from '../app.js';

const COVER = { A: 'biceps-curl', B: 'side-plank', C: 'shadow-box' };

let S = null;          // état de la séance en cours
let tick = null;       // intervalle du minuteur
let lastBeep = null;
let past = [];         // séances déjà enregistrées, pour le bilan de fin
let away = false;      // l'écran a été quitté depuis le dernier geste
const GAP = 5 * 60000; // au-delà, une absence ne compte pas comme du temps d'effort
const OLD = 30 * 60000; // au-delà, on demande avant de reprendre

function stopTimer() { clearInterval(tick); tick = null; lastBeep = null; }
const left = () => (S.endAt ? Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000)) : Math.max(0, S.remaining));
function pause() { stopTimer(); S.remaining = left(); S.endAt = null; S.running = false; }
const active = () => S && !S.saved && S.phase !== 'ready';
// Temps réellement passé : la durée ne gonfle pas si l'app reste fermée ou oubliée
function touch() { const n = Date.now(); if (S.lastAt && S.phase !== 'done') S.activeMs += Math.min(GAP, Math.max(0, n - S.lastAt)); S.lastAt = n; }
function keep() { if (!active()) return; touch(); saveGuided(S).catch((e) => { console.error(e); toast('Séance non enregistrée : espace insuffisant ?', 'alert'); }); }
const minutesNow = () => Math.max(1, Math.round(S.activeMs / 60000));
export const guidedPath = () => (state.guided ? `seance/${state.guided.key}?reprendre=1` : null);
export const guidedName = () => WK[state.guided?.wid]?.name || 'Séance';

// Séance retrouvée après fermeture : un effort chronométré reprend en pause, jamais compté tout seul
function restore() {
  const g = state.guided;
  if (!WK[g.wid] || !g.steps?.length || !g.steps.every((x) => EX[x.exId])) { saveGuided(null); return; }
  S = { ...g, asleep: true };
  if (S.phase === 'work') { S.endAt = null; S.running = false; }
  away = true;
}

async function init(wid, format) {
  const w = WK[wid] || WK.A;
  const f = FORMATS[format] ? format : 'full';
  const past = await allWorkouts();
  const level = wkLevel(w.id);
  const steps = buildSession(w, f, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level });
  S = {
    before: { gap: past[0] ? diffDays(past[0].date, today()) : null, count: past.length + 1 },
    id: uid(), key: `${w.id}/${f}`, wid: w.id, format: f, date: today(), steps, i: 0, phase: 'ready',
    reps: steps[0]?.target ?? 0, remaining: 0, running: false, endAt: null,
    results: [], pain: [], skipEx: [], activeMs: 0, lastAt: null, feeling: null, note: '', saved: false,
  };
}

const cur = () => S.steps[S.i];
const curEx = () => EX[cur().exId];

function nextIndex(from) {
  let j = from + 1;
  while (j < S.steps.length && S.skipEx.includes(S.steps[j].exId)) j++;
  return j;
}

function finish() { stopTimer(); touch(); S.endAt = null; S.running = false; S.phase = 'done'; S.minutes = minutesNow(); }

function goNext({ withRest = true } = {}) {
  stopTimer();
  const st = cur();
  const j = nextIndex(S.i);
  if (j >= S.steps.length) { finish(); S.i = S.steps.length - 1; keep(); beep(660, 200); setTimeout(() => beep(990, 260), 220); confetti(); app.refresh(); return; }
  if (withRest && st.rest > 0) {
    S.phase = 'rest'; S.remaining = st.rest; S.endAt = Date.now() + st.rest * 1000; S.nextI = j; keep();
    app.refresh();
    startCountdown(() => { beep(); enterStep(S.nextI); });
  } else enterStep(j);
}

function enterStep(j) {
  stopTimer();
  S.i = j; S.phase = 'work'; S.endAt = null; S.running = false;
  const ex = curEx();
  S.reps = cur().target;
  if (ex.type === 'time') S.remaining = cur().target;
  keep();
  app.refresh();
}

function startCountdown(onEnd) {
  stopTimer();
  S.running = true; S.endAt ||= Date.now() + S.remaining * 1000;
  tick = setInterval(() => {
    const n = left(); updateTimerDom();
    if (n > 0 && n <= 3 && lastBeep !== n) { lastBeep = n; beep(660, 90); }
    if (n <= 0) { stopTimer(); S.endAt = null; S.remaining = 0; S.running = false; onEnd(); }
  }, 250);
}

// Relance un décompte interrompu (retour sur l'écran, annulation de « quitter »…)
function resume() {
  if (!S || tick || S.asleep) return;
  if (S.phase === 'rest') startCountdown(() => { beep(); enterStep(S.nextI); });
  else if (S.phase === 'work' && S.running && curEx()?.type === 'time' && S.remaining > 0) {
    startCountdown(() => { beep(990, 220); record(cur().target); goNext(); });
  }
}

function updateTimerDom() {
  const el = document.querySelector('[data-timer]');
  if (!el) return;
  const n = left();
  el.querySelector('.big').firstChild.nodeValue = n;
  el.querySelector('.bar i').style.width = `${Math.min(100, (n / Number(el.dataset.total)) * 100)}%`;
}

const timer = (remaining, total) => `<div class="timer" data-timer data-total="${total}" role="timer"><div class="big">${Math.max(0, remaining)}<small>s</small></div>
  <div class="bar" style="--c:var(--coral)"><i style="width:${Math.min(100, (Math.max(0, remaining) / total) * 100)}%"></i></div></div>`;

function record(done, skipped = false) {
  const st = cur();
  S.results.push({ exId: st.exId, target: st.target, done, skipped, round: st.round });
}

// ---------------- Rendus ----------------

function header() {
  const pct = S.phase === 'done' ? 1 : S.i / S.steps.length;
  return `<div class="player-top">
    <button class="icon-btn" data-a="quit" aria-label="Quitter la séance">${icon('x')}</button>
    <div class="player-progress"><i style="width:${pct * 100}%"></i></div>
    <span class="small num" style="font-weight:600">${Math.min(S.i + 1, S.steps.length)} sur ${S.steps.length}</span></div>`;
}
const stage = (tone, art) => `<div class="stage ${tone}">${header()}${art}${edge}</div>`;

const current = () => app.current.params.join('/');
// Séance retrouvée, ou autre séance déjà en cours : la personne choisit
function resumeView(same) {
  const w = WK[S.wid]; const done = S.results.filter((r) => !r.skipped).length; const when = S.date === today() ? '' : `, commencée le ${shortDate(S.date)}`;
  return `<div class="player">${stage(w.color, figure(COVER[w.id], { live: true }))}
    <div class="player-main"><h1>${same ? 'On reprend ?' : 'Une séance est déjà en cours'}</h1>
      <p class="muted num">${esc(w.name)}${when}. Étape ${S.i + 1} sur ${S.steps.length}, ${done ? plural(done, 'série faite', 'séries faites') : 'aucune série faite'}.</p></div>
    <div class="player-actions"><button class="btn block" data-a="wake">${icon('play')} Reprendre</button>
      ${done ? '<button class="btn secondary block" data-a="saveOld">Enregistrer ce que j’ai fait</button>' : ''}
      <button class="txt-btn" style="justify-content:center" data-a="restart">${same ? 'Repartir de zéro' : 'L’abandonner et commencer l’autre'}</button></div></div>`;
}

function readyView() {
  const exCount = new Set(S.steps.map((x) => x.exId)).size;
  const gear = ['ton tapis', state.profile.equipment.includes('haltères') && 'tes haltères', state.profile.equipment.includes('élastiques') && 'ton élastique', 'de l’eau'].filter(Boolean);
  return `<div class="player">${stage(WK[S.wid].color, figure(COVER[WK[S.wid].id], { live: true }))}
    <div class="player-main"><h1>${esc(WK[S.wid].name)}</h1>
      <p class="muted num">Séance ${FORMATS[S.format].label.toLowerCase()}, ${plural(exCount, 'exercice', 'exercices')} en ${S.steps.length} étapes</p>
      <p class="muted" style="margin-top:var(--sp-4)">Prépare ${gear.slice(0, -1).join(', ')} et ${gear[gear.length - 1]}. En cas de gêne, le bouton <b>Inconfort</b> adapte la séance.</p></div>
    <div class="player-actions"><button class="btn block" data-a="begin">${icon('play')} Commencer</button></div></div>`;
}

function workView() {
  const st = cur(); const ex = curEx(); const next = S.steps[nextIndex(S.i)]; const isTime = ex.type === 'time';
  return `<div class="player">${stage(ZONES[ex.zone].color, viewer(ex.id, { prim: ex.prim || EX[ex.id]?.prim, sec: ex.sec || EX[ex.id]?.sec }))}
    <div class="player-main">
      <p class="over" style="margin:0">${esc(st.block)}${st.rounds > 1 ? `, tour ${st.round} sur ${st.rounds}` : ''}</p>
      <h1>${esc(ex.name)}</h1>
      ${isTime ? `${timer(left(), st.target)}
        <button class="btn secondary" data-a="toggleTimer">${S.running ? `${icon('pause')} Pause` : `${icon('play')} ${left() < st.target ? 'Reprendre' : 'Démarrer'}`}</button>`
      : `<div class="rep"><button data-a="reps" data-d="-1" aria-label="Une de moins">${icon('minus')}</button><div class="big">${S.reps}</div><button data-a="reps" data-d="1" aria-label="Une de plus">${icon('plus')}</button></div>
        <p class="subtle">répétitions, objectif ${st.target}</p>`}
      <p class="muted" style="margin:var(--sp-3) 0 0">${st.light ? `<span class="adapt">Version allégée.</span> ${esc(ex.easier)}` : esc(ex.cues[0] || '')}</p></div>
    <div class="player-actions">
      <button class="btn block" data-a="done">${icon('check')} ${isTime ? 'Terminé' : 'Série faite'}</button>
      <div class="player-links"><button class="txt-btn" data-a="howto">Expliquer</button><button class="txt-btn" data-a="easier">Plus facile</button><button class="txt-btn" data-a="swap">Remplacer</button><button class="txt-btn warn" data-a="pain">Inconfort</button><button class="txt-btn" data-a="skip">Passer</button></div>
      ${next ? `<p class="subtle" style="text-align:center;margin:0">Ensuite : ${esc(EX[next.exId].name)}</p>` : ''}</div></div>`;
}

function restView() {
  const next = S.steps[S.nextI]; const ex = EX[next.exId];
  return `<div class="player">${stage('sky', exo(ex.id, { live: true }))}
    <div class="player-main"><p class="over" style="margin:0">Repos</p>${timer(left(), cur().rest)}
      <p class="subtle" style="margin:var(--sp-4) 0 2px">À suivre</p><h2>${esc(ex.name)}</h2><p class="muted num">${targetLabel(ex, next.target)}</p></div>
    <div class="player-actions"><div class="grid-2"><button class="btn secondary" data-a="moreRest">+15 s</button><button class="btn" data-a="skipRest">C’est reparti</button></div></div></div>`;
}

// Ce que la séance a fait progresser ; rien si rien n'a changé, ou si une gêne a été signalée
export function endWins(w, before) {
  const l = sessionWins(w, before, { profile: state.profile, goals: state.weeklyGoals });
  return l.length ? `<div style="text-align:left"><h3 class="mini-h">Ce qui a progressé</h3>${winList(l)}</div>` : '';
}

function doneView() {
  const { minutes } = S;
  const doneCount = S.results.filter((r) => !r.skipped).length;
  return `<div class="player">${stage('sage', companion(afterEffort({ minutes, pain: S.pain.length > 0, feeling: S.feeling, ...S.before })[0]))}
    <div class="player-main"><h1>Séance terminée</h1>
      <p class="muted num">${minutes} min, ${plural(doneCount, 'série réalisée', 'séries réalisées')}${S.pain.length ? `, ${plural(S.pain.length, 'inconfort noté', 'inconforts notés')}` : ''}</p>
      ${phrase(...afterEffort({ minutes, pain: S.pain.length > 0, feeling: S.feeling, ...S.before }))}
      ${endWins({ id: S.id, date: S.date, kind: 'workout', results: S.results, pain: S.pain }, past)}
      <div style="text-align:left;margin-top:var(--sp-4)"><h3 style="margin-bottom:var(--sp-3)">Comment c’était ?</h3>
        <div class="segmented">${[[1, 'Dur'], [2, 'Bien'], [3, 'En forme']].map(([v, l]) => `<button data-a="feeling" data-v="${v}" aria-pressed="${S.feeling === v}">${l}</button>`).join('')}</div>
        <div class="field" style="margin:var(--sp-4) 0 0"><label for="pl-note">Une note (facultatif)</label><input id="pl-note" class="input" data-c="note" value="${esc(S.note)}" placeholder="Ex. haltères plus lourds la prochaine fois"></div>
        ${S.pain.length ? `<div class="note coral" style="margin-top:var(--sp-4)">${icon('bandage')}<div>Tu as signalé une gêne. Pour que les prochaines séances en tiennent compte, ajoute-la dans Sport, Blessures. Si elle persiste, parles-en à un médecin ou à un kiné.</div></div>` : ''}</div></div>
    <div class="player-actions"><button class="btn block" data-a="save">Enregistrer la séance</button></div></div>`;
}

// ---------------- Inconfort ----------------
function painSheet() {
  const ex = curEx();
  const sel = { zone: null, level: null };
  const zones = ['Genou gauche', 'Genou droit', 'Dos', 'Épaule', 'Coude', 'Poignet', 'Nuque', 'Hanche', 'Cheville', 'Autre'];
  const levels = ['léger', 'modéré', 'fort'];
  const body = () => `
    <p class="muted">Pendant « ${esc(ex.name)} ».</p>
    <div class="label" style="margin:var(--sp-3) 0 var(--sp-2)">Où ?</div>
    <div class="chips wrap">${zones.map((z) => `<button class="chip" data-a="z" data-v="${z}" aria-pressed="${sel.zone === z}">${z}</button>`).join('')}</div>
    <div class="label" style="margin:var(--sp-3) 0 var(--sp-2)">Intensité</div>
    <div class="segmented">${levels.map((l) => `<button data-a="l" data-v="${l}" aria-pressed="${sel.level === l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>
    ${sel.zone && sel.level === 'modéré' ? `<div class="note coral" style="margin-top:var(--sp-3)">${icon('alert')}<div><b>On arrête ce mouvement pour aujourd’hui.</b> Ne force pas : remplace-le ou retire-le.</div></div>` : ''}
    ${sel.level === 'fort' ? `<div class="note coral" style="margin-top:var(--sp-3)">Douleur forte : mieux vaut arrêter la séance. Si elle est intense, inhabituelle ou s’accompagne d’un gonflement, consulte un professionnel de santé.</div>` : ''}
    <div class="stack-sm" style="margin-top:var(--sp-4)">
      ${ex.alt && verdict(ex.alt, state.profile.injuries) === 'ok' ? `<button class="btn secondary block" data-a="alt" ${sel.zone ? '' : 'disabled'}>Remplacer par « ${esc(EX[ex.alt].name)} »</button>` : ''}
      <button class="btn secondary block" data-a="skipEx" ${sel.zone ? '' : 'disabled'}>Retirer cet exercice de la séance</button>
      <button class="btn block" data-a="stop" ${sel.zone ? '' : 'disabled'}>Terminer la séance ici</button>
    </div>`;
  const log = () => S.pain.push({ zone: sel.zone, level: sel.level || 'léger', exId: ex.id, at: Date.now() });
  const sheet = openSheet({
    title: 'Signaler un inconfort',
    body,
    actions: {
      z: (el) => { sel.zone = el.dataset.v; sheet.update(body); },
      l: (el) => { sel.level = el.dataset.v; sheet.update(body); },
      alt: () => {
        log(); const altId = ex.alt;
        S.steps.forEach((s) => { if (s.exId === ex.id) { s.exId = altId; s.target = EX[altId].target; } });
        sheet.close(); enterStep(S.i); toast('Exercice remplacé');
      },
      skipEx: () => { log(); S.skipEx.push(ex.id); record(0, true); sheet.close(); goNext({ withRest: false }); toast('Exercice retiré pour aujourd’hui'); },
      stop: () => { log(); record(0, true); sheet.close(); finish(); keep(); app.refresh(); },
    },
  });
}

// ---------------- Écran ----------------
const screen = {
  title: 'Séance',
  fullscreen: true,
  async render(params, query) {
    const [wid, format] = params;
    const key = `${wid}/${format}`;
    if (S?.saved) S = null;
    if ((!S || S.phase === 'ready') && state.guided) restore();
    if (active() && Date.now() - S.lastAt > OLD) { stopTimer(); if (S.phase === 'work') { S.endAt = null; S.running = false; } S.asleep = true; } // l'effort interrompu repart de son début
    if (query?.reprendre && active()) S.asleep = false;
    if (active() && S.key === key && S.phase === 'done') S.asleep = false;
    if (active() && (S.key !== key || S.asleep)) { S.asleep = true; return resumeView(S.key === key); }
    if (!S || S.key !== key) await init(wid, format);
    if (!S.steps.length) return `<div class="wrap empty" style="padding-top:80px">Aucun exercice possible avec ton matériel et tes blessures notées.<br><a href="#/sport/blessures">Voir mes blessures</a></div>`;
    if (S.phase === 'ready') return readyView();
    if (S.phase === 'rest') return restView();
    if (S.phase === 'done') { past = await allWorkouts(); return doneView(); }
    return workView();
  },
  mount() {
    keepAwake();
    if (away && S && !S.asleep) { away = false; S.lastAt = Date.now(); }
    resume();
  },
  unmount() {
    // On quitte l'écran : un effort en cours se met en pause et reprendra au retour, un repos continue
    if (active() && !S.asleep) { const run = S.running; if (S.phase === 'work' && run) { pause(); S.running = true; } else stopTimer(); keep(); }
    stopTimer(); away = true; releaseAwake();
  },
  actions: {
    begin() { S.lastAt = Date.now(); away = false; beep(); enterStep(0); },
    wake() { S.asleep = false; S.lastAt = Date.now(); const { key } = S; if (current() === key) app.refresh(); else app.go(`seance/${key}`); },
    async saveOld() { S.asleep = false; if (S.phase !== 'done') { S.lastAt = null; finish(); } keep(); if (current() === S.key) app.refresh(); else app.go(`seance/${S.key}`); },
    async restart() {
      if (S.results.some((r) => !r.skipped) && !(await confirmSheet({ title: 'Repartir de zéro ?', message: 'Ce que tu avais fait dans la séance en cours ne sera pas gardé.', confirm: 'Repartir de zéro', cancel: 'Annuler', danger: true }))) return;
      S = null; await saveGuided(null); app.refresh();
    },
    reps(el) { S.reps = Math.max(0, S.reps + Number(el.dataset.d)); keep(); app.refresh(); },
    toggleTimer() {
      if (S.running) { pause(); keep(); app.refresh(); return; }
      beep(); startCountdown(() => { beep(990, 220); record(cur().target); goNext(); });
      keep(); app.refresh();
    },
    done() {
      const ex = curEx();
      record(ex.type === 'time' ? cur().target - left() || cur().target : S.reps);
      goNext();
    },
    skip() { record(0, true); goNext({ withRest: false }); },
    skipRest() { stopTimer(); enterStep(S.nextI); },
    moreRest() { S.endAt = (S.endAt || Date.now()) + 15000; keep(); updateTimerDom(); },
    easier() {
      const ex = curEx();
      const v = variant(ex.id, -1); // variante plus accessible du même geste
      const sh = openSheet({ title: 'Version plus facile', actions: { use: () => { S.steps.forEach((x, k) => { if (k >= S.i && x.exId === ex.id) Object.assign(x, { exId: v, target: EX[v].target, light: false, instead: ex.id }); }); sh.close(); toast('Variante choisie'); enterStep(S.i); } }, body: `<p>${esc(ex.easier)}</p>${ex.kneeNote && activeInjuries(state.profile.injuries).some((i) => i.zone === 'genou') ? `<div class="note coral">${icon('bandage')}<div>${esc(ex.kneeNote)}</div></div>` : ''}<p class="subtle" style="margin-top:var(--sp-3)">Tu ajusteras le nombre de répétitions à la fin de la série.</p>${v ? `<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="use">Faire plutôt : ${esc(EX[v].name.toLowerCase())}</button>` : ''}` });
    },
    howto(el, ev) {
      ev.preventDefault();
      const ex = curEx();
      openSheet({ title: esc(ex.name), body: `${exo(ex.id, { live: true, cls: 'sheet-fig' })}<ol class="steps">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol><ul class="dots">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` });
      animateFigures();
    },
    swap() {
      const old = cur().exId; pause(); app.refresh();
      openReplace({ id: old, place: 'maison', skip: S.steps.map((x) => x.exId), onPick: (id, { reason, zone }) => {
        if (reason === 'douleur' && zone) S.pain.push({ zone: BODY_BY[zone].label, level: 'léger', exId: old, at: Date.now() });
        const e = EX[id]; S.steps.forEach((x, k) => { if (k >= S.i && x.exId === old) Object.assign(x, { exId: id, target: e.target, light: false, instead: old }); });
        toast('Exercice remplacé'); enterStep(S.i);
      } });
    },
    pain() { if (S.running) { pause(); app.refresh(); } painSheet(); },
    feeling(el) { S.feeling = Number(el.dataset.v); keep(); app.refresh(); },
    async save() {
      if (S.saved) return;
      S.saved = true;
      try {
        await addWorkout({
          id: S.id, kind: 'workout', workoutId: S.wid, title: WK[S.wid].name, format: S.format, date: S.date,
          minutes: S.minutes, results: S.results, pain: S.pain, feeling: S.feeling, note: S.note,
        });
        await saveGuided(null);
      } catch (e) { S.saved = false; throw e; }
      toast('Séance enregistrée');
      app.go('accueil');
    },
    async quit() {
      if (S.phase === 'ready' || S.asleep) { app.go('sport'); return; }
      if (S.phase === 'done') { app.go('accueil'); return; }
      const wasRunning = S.running; pause();
      const doneSome = S.results.some((r) => !r.skipped);
      const ok = await confirmSheet({
        title: 'Faire une pause ici ?',
        message: doneSome ? 'Tu as déjà fait une partie de la séance : elle compte ! Tu peux l’enregistrer telle quelle.' : 'Aucun souci, tu pourras reprendre plus tard.',
        confirm: doneSome ? 'Enregistrer ce que j’ai fait' : 'Quitter la séance', cancel: 'Continuer la séance',
      });
      if (ok) {
        if (doneSome) { finish(); keep(); app.refresh(); } else { S = null; await saveGuided(null); app.go('sport'); }
      } else { S.running = wasRunning; app.refresh(); }
    },
  },
  changes: {
    note(el) { S.note = el.value; keep(); },
  },
};

export default screen;
