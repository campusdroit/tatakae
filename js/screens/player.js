// Lecteur de séance plein écran : exercice par exercice, minuteur, repos,
// enregistrement des performances, signalement d'inconfort.
import { state, allWorkouts, addWorkout } from '../core/state.js';
import { diffDays, today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, plural, openSheet, confirmSheet, confetti, toast } from '../core/ui.js';
import { WK, FORMATS, buildSession, levelFor } from '../data/workouts.js';
import { EX, ZONES, targetLabel } from '../data/exercises.js';
import { afterEffort, phrase, companion } from '../core/motivation.js';
import { edge } from '../core/layout.js';
import { figure, animateFigures } from '../art/figure.js';
import { activeInjuries, verdict, BODY_BY } from '../data/injuries.js';
import { isAvoided } from '../core/training.js';
import { beep, keepAwake, releaseAwake } from '../core/device.js';
import { openReplace } from './replace.js';
import { app } from '../app.js';

const COVER = { A: 'biceps-curl', B: 'side-plank', C: 'shadow-box' };

let S = null;          // état de la séance en cours
let tick = null;       // intervalle du minuteur

function stopTimer() { clearInterval(tick); tick = null; }

async function init(wid, format) {
  const w = WK[wid] || WK.A;
  const f = FORMATS[format] ? format : 'full';
  const past = await allWorkouts();
  const level = levelFor(past.filter((x) => x.workoutId === w.id).length);
  const steps = buildSession(w, f, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level });
  S = {
    before: { gap: past[0] ? diffDays(past[0].date, today()) : null, count: past.length + 1 },
    key: `${w.id}/${f}`, w, format: f, steps, i: 0, phase: 'ready',
    reps: steps[0]?.target ?? 0, remaining: 0, running: false,
    results: [], pain: [], skipEx: new Set(), startedAt: Date.now(), feeling: null, note: '', saved: false,
  };
}

const cur = () => S.steps[S.i];
const curEx = () => EX[cur().exId];

function nextIndex(from) {
  let j = from + 1;
  while (j < S.steps.length && S.skipEx.has(S.steps[j].exId)) j++;
  return j;
}

function goNext({ withRest = true } = {}) {
  stopTimer();
  const st = cur();
  const j = nextIndex(S.i);
  if (j >= S.steps.length) { S.phase = 'done'; S.i = S.steps.length - 1; beep(660, 200); setTimeout(() => beep(990, 260), 220); confetti(); app.refresh(); return; }
  if (withRest && st.rest > 0) {
    S.phase = 'rest'; S.remaining = st.rest; S.nextI = j;
    app.refresh();
    startCountdown(() => { beep(); enterStep(S.nextI); });
  } else enterStep(j);
}

function enterStep(j) {
  stopTimer();
  S.i = j; S.phase = 'work';
  const ex = curEx();
  S.reps = cur().target;
  if (ex.type === 'time') { S.remaining = cur().target; S.running = false; }
  app.refresh();
}

function startCountdown(onEnd) {
  stopTimer();
  S.running = true;
  tick = setInterval(() => {
    S.remaining -= 1;
    updateTimerDom();
    if (S.remaining > 0 && S.remaining <= 3) beep(660, 90);
    if (S.remaining <= 0) { stopTimer(); S.running = false; onEnd(); }
  }, 1000);
}

// Relance un décompte interrompu (retour sur l'écran, annulation de « quitter »…)
function resume() {
  if (!S || tick) return;
  if (S.phase === 'rest' && S.remaining > 0) startCountdown(() => { beep(); enterStep(S.nextI); });
  else if (S.phase === 'work' && S.running && curEx()?.type === 'time' && S.remaining > 0) {
    startCountdown(() => { beep(990, 220); record(cur().target); goNext(); });
  }
}

function updateTimerDom() {
  const el = document.querySelector('[data-timer]');
  if (!el) return;
  const left = Math.max(0, S.remaining);
  el.querySelector('.big').firstChild.nodeValue = left;
  el.querySelector('.bar i').style.width = `${Math.min(100, (left / Number(el.dataset.total)) * 100)}%`;
}

const timer = (remaining, total) => `<div class="timer" data-timer data-total="${total}" role="timer"><div class="big">${Math.max(0, remaining)}<small>s</small></div>
  <div class="bar" style="--c:var(--ink)"><i style="width:${Math.min(100, (Math.max(0, remaining) / total) * 100)}%"></i></div></div>`;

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

function readyView() {
  const exCount = new Set(S.steps.map((x) => x.exId)).size;
  const gear = ['ton tapis', state.profile.equipment.includes('haltères') && 'tes haltères', state.profile.equipment.includes('élastiques') && 'ton élastique', 'de l’eau'].filter(Boolean);
  return `<div class="player">${stage(S.w.color, figure(COVER[S.w.id], { live: true }))}
    <div class="player-main"><h1>${esc(S.w.name)}</h1>
      <p class="muted num">Séance ${FORMATS[S.format].label.toLowerCase()}, ${plural(exCount, 'exercice', 'exercices')} en ${S.steps.length} étapes</p>
      <p class="muted" style="margin-top:20px">Prépare ${gear.slice(0, -1).join(', ')} et ${gear[gear.length - 1]}. En cas de gêne, le bouton <b>Inconfort</b> adapte la séance.</p></div>
    <div class="player-actions"><button class="btn block" data-a="begin">${icon('play')} Commencer</button></div></div>`;
}

function workView() {
  const st = cur(); const ex = curEx(); const next = S.steps[nextIndex(S.i)]; const isTime = ex.type === 'time';
  return `<div class="player">${stage(ZONES[ex.zone].color, figure(ex.id, { live: true }))}
    <div class="player-main">
      <p class="over" style="margin:0">${esc(st.block)}${st.rounds > 1 ? `, tour ${st.round} sur ${st.rounds}` : ''}</p>
      <h1>${esc(ex.name)}</h1>
      ${isTime ? `${timer(S.remaining, st.target)}
        <button class="btn secondary" data-a="toggleTimer">${S.running ? `${icon('pause')} Pause` : `${icon('play')} ${S.remaining < st.target ? 'Reprendre' : 'Démarrer'}`}</button>`
      : `<div class="rep"><button data-a="reps" data-d="-1" aria-label="Une de moins">${icon('minus')}</button><div class="big">${S.reps}</div><button data-a="reps" data-d="1" aria-label="Une de plus">${icon('plus')}</button></div>
        <p class="subtle">répétitions, objectif ${st.target}</p>`}
      <p class="muted" style="margin:14px 0 0">${st.light ? `<span class="adapt">Version allégée.</span> ${esc(ex.easier)}` : esc(ex.cues[0] || '')}</p></div>
    <div class="player-actions">
      <button class="btn block" data-a="done">${icon('check')} ${isTime ? 'Terminé' : 'Série faite'}</button>
      <div class="player-links"><button class="txt-btn" data-a="howto">Expliquer</button><button class="txt-btn" data-a="easier">Plus facile</button><button class="txt-btn" data-a="swap">Remplacer</button><button class="txt-btn warn" data-a="pain">Inconfort</button><button class="txt-btn" data-a="skip">Passer</button></div>
      ${next ? `<p class="subtle" style="text-align:center;margin:0">Ensuite : ${esc(EX[next.exId].name)}</p>` : ''}</div></div>`;
}

function restView() {
  const next = S.steps[S.nextI]; const ex = EX[next.exId];
  return `<div class="player">${stage('sky', figure(ex.id, { live: true }))}
    <div class="player-main"><p class="over" style="margin:0">Repos</p>${timer(S.remaining, cur().rest)}
      <p class="subtle" style="margin:18px 0 2px">À suivre</p><h2>${esc(ex.name)}</h2><p class="muted num">${targetLabel(ex, next.target)}</p></div>
    <div class="player-actions"><div class="grid-2"><button class="btn secondary" data-a="moreRest">+15 s</button><button class="btn" data-a="skipRest">Je suis prête</button></div></div></div>`;
}

function doneView() {
  const minutes = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
  S.minutes = minutes;
  const doneCount = S.results.filter((r) => !r.skipped).length;
  return `<div class="player">${stage('sage', companion(afterEffort({ minutes, pain: S.pain.length > 0, feeling: S.feeling, ...S.before })[0]))}
    <div class="player-main"><h1>Séance terminée</h1>
      <p class="muted num">${minutes} min, ${plural(doneCount, 'série réalisée', 'séries réalisées')}${S.pain.length ? `, ${plural(S.pain.length, 'inconfort noté', 'inconforts notés')}` : ''}</p>
      ${phrase(...afterEffort({ minutes, pain: S.pain.length > 0, feeling: S.feeling, ...S.before }))}
      <div style="text-align:left;margin-top:22px"><h3 style="margin-bottom:10px">Comment c’était ?</h3>
        <div class="segmented">${[[1, 'Dur'], [2, 'Bien'], [3, 'En forme']].map(([v, l]) => `<button data-a="feeling" data-v="${v}" aria-pressed="${S.feeling === v}">${l}</button>`).join('')}</div>
        <div class="field" style="margin:20px 0 0"><label for="pl-note">Une note (facultatif)</label><input id="pl-note" class="input" data-c="note" value="${esc(S.note)}" placeholder="Ex. haltères plus lourds la prochaine fois"></div>
        ${S.pain.length ? `<div class="note coral" style="margin-top:18px">${icon('bandage')}<div>Tu as signalé une gêne. Pour que les prochaines séances en tiennent compte, ajoute-la dans Sport, Blessures. Si elle persiste, parles-en à un médecin ou à un kiné.</div></div>` : ''}</div></div>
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
    <div class="label" style="margin:10px 0 8px">Où ?</div>
    <div class="chips wrap">${zones.map((z) => `<button class="chip" data-a="z" data-v="${z}" aria-pressed="${sel.zone === z}">${z}</button>`).join('')}</div>
    <div class="label" style="margin:14px 0 8px">Intensité</div>
    <div class="segmented">${levels.map((l) => `<button data-a="l" data-v="${l}" aria-pressed="${sel.level === l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>
    ${sel.zone && sel.level === 'modéré' ? `<div class="note coral" style="margin-top:14px">${icon('alert')}<div><b>On arrête ce mouvement pour aujourd’hui.</b> Ne force pas : remplace-le ou retire-le.</div></div>` : ''}
    ${sel.level === 'fort' ? `<div class="note coral" style="margin-top:12px">Douleur forte : mieux vaut arrêter la séance. Si elle est intense, inhabituelle ou s’accompagne d’un gonflement, consulte un professionnel de santé.</div>` : ''}
    <div class="stack-sm" style="margin-top:16px">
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
      skipEx: () => { log(); S.skipEx.add(ex.id); record(0, true); sheet.close(); goNext({ withRest: false }); toast('Exercice retiré pour aujourd’hui'); },
      stop: () => { log(); record(0, true); sheet.close(); stopTimer(); S.phase = 'done'; app.refresh(); },
    },
  });
}

// ---------------- Écran ----------------
const screen = {
  title: 'Séance',
  fullscreen: true,
  async render(params) {
    const [wid, format] = params;
    const key = `${wid}/${format}`;
    if (!S || S.key !== key || S.saved) await init(wid, format);
    if (!S.steps.length) return `<div class="wrap empty" style="padding-top:80px">Aucun exercice possible avec ton matériel et tes blessures notées.<br><a href="#/sport/blessures">Voir mes blessures</a></div>`;
    if (S.phase === 'ready') return readyView();
    if (S.phase === 'rest') return restView();
    if (S.phase === 'done') return doneView();
    return workView();
  },
  mount() { keepAwake(); resume(); },
  unmount() { stopTimer(); releaseAwake(); },
  actions: {
    begin() { S.startedAt = Date.now(); beep(); enterStep(0); },
    reps(el) { S.reps = Math.max(0, S.reps + Number(el.dataset.d)); app.refresh(); },
    toggleTimer() {
      if (S.running) { stopTimer(); S.running = false; app.refresh(); return; }
      beep(); startCountdown(() => { beep(990, 220); record(cur().target); goNext(); });
      app.refresh();
    },
    done() {
      const ex = curEx();
      record(ex.type === 'time' ? cur().target - Math.max(0, S.remaining) || cur().target : S.reps);
      goNext();
    },
    skip() { record(0, true); goNext({ withRest: false }); },
    skipRest() { stopTimer(); enterStep(S.nextI); },
    moreRest() { S.remaining += 15; updateTimerDom(); },
    easier() {
      const ex = curEx();
      openSheet({ title: 'Version plus facile', body: `<p>${esc(ex.easier)}</p>${ex.kneeNote && activeInjuries(state.profile.injuries).some((i) => i.zone === 'genou') ? `<div class="note coral">${icon('bandage')}<div>${esc(ex.kneeNote)}</div></div>` : ''}<p class="subtle" style="margin-top:12px">Tu ajusteras le nombre de répétitions à la fin de la série.</p>` });
    },
    howto(el, ev) {
      ev.preventDefault();
      const ex = curEx();
      openSheet({ title: esc(ex.name), body: `${figure(ex.id, { live: true, cls: 'sheet-fig' })}<ol class="steps">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol><ul class="dots">${ex.cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` });
      animateFigures();
    },
    swap() {
      const old = cur().exId; stopTimer(); S.running = false;
      openReplace({ id: old, place: 'maison', skip: S.steps.map((x) => x.exId), onPick: (id, { reason, zone }) => {
        if (reason === 'douleur' && zone) S.pain.push({ zone: BODY_BY[zone].label, level: 'léger', exId: old, at: Date.now() });
        const e = EX[id]; S.steps.forEach((x, k) => { if (k >= S.i && x.exId === old) Object.assign(x, { exId: id, target: e.target, light: false, instead: old }); });
        toast('Exercice remplacé'); enterStep(S.i);
      } });
    },
    pain() { painSheet(); },
    feeling(el) { S.feeling = Number(el.dataset.v); app.refresh(); },
    async save() {
      if (S.saved) return;
      S.saved = true;
      await addWorkout({
        kind: 'workout', workoutId: S.w.id, title: S.w.name, format: S.format, date: today(),
        minutes: S.minutes || Math.max(1, Math.round((Date.now() - S.startedAt) / 60000)),
        results: S.results, pain: S.pain, feeling: S.feeling, note: S.note,
      });
      toast('Séance enregistrée');
      app.go('accueil');
    },
    async quit() {
      if (S.phase === 'ready') { app.go('sport'); return; }
      if (S.phase === 'done') { app.go('accueil'); return; }
      const wasRunning = S.running; stopTimer(); S.running = false;
      const doneSome = S.results.some((r) => !r.skipped);
      const ok = await confirmSheet({
        title: 'Faire une pause ici ?',
        message: doneSome ? 'Tu as déjà fait une partie de la séance : elle compte ! Tu peux l’enregistrer telle quelle.' : 'Aucun souci, tu pourras reprendre plus tard.',
        confirm: doneSome ? 'Enregistrer ce que j’ai fait' : 'Quitter la séance', cancel: 'Continuer la séance',
      });
      if (ok) {
        if (doneSome) { S.phase = 'done'; app.refresh(); } else { S = null; app.go('sport'); }
      } else { S.running = wasRunning; app.refresh(); }
    },
  },
  changes: {
    note(el) { S.note = el.value; },
  },
};

export default screen;
