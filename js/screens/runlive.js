// Course guidée, plein écran : étapes, chrono, allures, puis bilan. L'état est dans state.runLive, enregistré
// à chaque geste ; le temps vient de l'horloge, il reste donc juste si l'écran s'éteint ou si l'app recharge.
import { state, saveRun, saveRunLive, addWorkout, allWorkouts } from '../core/state.js';
import { today, diffDays } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, openSheet, confirmSheet, switchInput, toast, fmtNum } from '../core/ui.js';
import { beep, buzz, keepAwake, releaseAwake } from '../core/device.js';
import { afterEffort, phrase, companion } from '../core/motivation.js';
import { figure } from '../art/figure.js';
import { BODY } from '../data/injuries.js';
import { elapsedOf, reliefPath, reliefY } from '../core/walk.js';
import { paceOf, paceText, clock, parseNum, toMeters, rates, checkEntry, distGains, distText } from '../core/distance.js';
import * as M from '../core/run.js';
import { stepName, stepTarget, phasesFor, blocksHtml, showResult } from './run.js';
import { NO_KM } from './distance.js';
import { addFix, watch, unwatch, canLocate } from '../core/gps.js';
import { app } from '../app.js';

let past = []; let tick = null; let seen = null; let count = null;
const L = () => state.runLive;
const prefs = () => ({ sound: true, voice: false, vibrate: true, ...state.run.prefs });
const commit = async () => { await saveRunLive(L()); app.refresh(); };
const sumS = (steps) => steps.reduce((t, x) => t + x.s, 0);

// ---------------- GPS (facultatif) ----------------
// l.gps : { m, marks, gap, off }. marks[i] : mètres au début de l'étape i. La position reste en mémoire, jamais enregistrée.
let last = null; let gpsFor = null; let kept = 0;
const mark = (i) => { const g = L()?.gps; if (g && i != null) g.marks[i] ??= g.m; };
const onStep = (l, i) => (l.gps ? l.gps.m - (l.gps.marks[i] ?? 0) : 0);
function gpsText(l, c) { const g = l.gps; if (!g) return ''; if (g.off) return 'GPS indisponible, note la distance à la fin'; if (g.m < 30) return 'Recherche du signal GPS…'; const d = onStep(l, c.i); return `${distText(Math.round(g.m / 10) * 10, 'run')}${c.step.p !== 'walk' && d > 100 && c.into > 30 ? `, ${paceText(paceOf(d, c.into))}` : ''}`; }
function startGps() {
  const l = L(); if (!l?.gps || l.gps.off || !l.startedAt || l.pausedAt || l.done) { unwatch(); last = null; return; }
  if (gpsFor === l.id && last !== null) return; if (gpsFor !== l.id && l.gps.m > 0) l.gps.gap = true; gpsFor = l.id; last = false;
  watch((fix) => { const x = L(); if (x !== l || l.done || l.pausedAt) return; const n = addFix({ m: l.gps.m, gap: l.gps.gap, last: last || null }, fix); l.gps.m = n.m; l.gps.gap = !!n.gap; last = n.last || false; if (Date.now() - kept > 10000) { kept = Date.now(); saveRunLive(l); } },
    () => { l.gps.off = true; unwatch(); toast('GPS non autorisé : tu noteras la distance à la fin', 'info'); app.refresh(); });
}
function conclude(l, t) { // fin de séance : temps, étapes et distance mesurée
  l.stats = M.doneStats(l.steps, t); l.sec = Math.max(1, Math.round(t)); l.done = true; if (l.pain.length) l.body = 'pain'; const g = l.gps; if (!g) return;
  const say = (m, d) => String(Math.round(m / d) * d); if (g.m >= 200) l.dist = String(Math.round(g.m / 10) / 100).replace('.', ',');
  const i = l.steps.findIndex((x) => x.test); if (i >= 0 && l.stats.testDone && g.marks[i] != null && !g.gap) { const d = (g.marks[i + 1] ?? g.m) - g.marks[i]; if (!M.testError(d)) l.testDist = say(d, 10); }
}

// ---------------- Signaux ----------------
function speak(text) {
  try { const S = window.speechSynthesis; if (!S) return; S.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 1; S.speak(u); } catch (_) { /* voix indisponible */ }
}
const spokenPace = (s, v) => { const t = s.p !== 'walk' && !s.test && s.s > 60 ? M.target(s.lo, s.hi, v) : null; if (!t || t.slow) return ''; const p = 3600 / ((t.lo + t.hi) / 2); const r = Math.round(p / 5) * 5; return `, allure ${Math.floor(r / 60)} minutes ${r % 60 || ''} au kilomètre`; };
const spokenTime = (s) => (s.open ? '' : s.s >= 60 ? `, ${Math.floor(s.s / 60)} minute${s.s >= 120 ? 's' : ''}${s.s % 60 ? ` ${s.s % 60}` : ''}` : `, ${s.s} secondes`);
function cue(step) {
  const p = prefs(); const l = L();
  if (p.sound) { if (!step) [659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, i > 1 ? 420 : 200), i * 220)); else if (step.p === 'walk' || step.p === 'jog') beep(523, 420); else { beep(880, 150); setTimeout(() => beep(1175, 240), 190); } }
  if (p.vibrate) buzz(!step ? [120, 80, 120, 80, 320] : step.p === 'walk' || step.p === 'jog' ? [320] : [120, 80, 120]);
  if (p.voice) setTimeout(() => speak(step ? `${stepName(step)}${spokenTime(step)}${spokenPace(step, l.vma)}` : 'Séance terminée'), 500);
}

// ---------------- Vues ----------------
const top = (right = '') => `<div class="player-top"><button class="icon-btn" data-a="rlQuit" aria-label="Fermer">${icon('x')}</button><span class="grow"></span>${right}</div>`;
function sunAt(l, t) { // position sur le relief ; une étape ouverte avance jusqu'à sa durée estimée
  const ph = phasesFor(l.steps); const c = M.at(l.steps, t); const T = sumS(l.steps); const x = c ? sumS(l.steps.slice(0, c.i)) + Math.min(c.into, l.steps[c.i].s - 0.1) : T;
  return { x: Math.max(14, Math.min(386, (x / T) * 400)), y: reliefY(ph, x) };
}
function scene(l, t, who = '') {
  const s = sunAt(l, t); const d = reliefPath(phasesFor(l.steps), true, 480); const c = M.at(l.steps, t); const hard = !l.done && l.startedAt && c && !['walk', 'jog', 'easy'].includes(c.step.p);
  return `<div class="stage walk-stage ${hard ? 'fast' : ''}">${top(l.startedAt && !l.done ? `<button class="icon-btn" data-a="rlSteps" aria-label="Toutes les étapes">${icon('list')}</button><button class="icon-btn" data-a="rlPause" aria-label="${l.pausedAt ? 'Reprendre' : 'Pause'}">${icon(l.pausedAt ? 'play' : 'pause')}</button>` : '')}
    ${who || figure(c?.step.p === 'walk' || l.type === 'marche' ? 'brisk-walk' : '@run', { live: !l.pausedAt })}
    <svg class="relief" viewBox="0 0 400 90" aria-hidden="true"><clipPath id="wkc"><rect id="wk-past" width="${s.x.toFixed(1)}" height="90"/></clipPath><circle id="wk-sun" cx="${s.x.toFixed(1)}" cy="${(s.y - 9).toFixed(1)}" r="13"/><path d="${d}"/><path class="past" clip-path="url(#wkc)" d="${d}"/></svg></div>`;
}
function readyView(l) {
  return `<div class="player">${scene(l, 0)}<div class="player-main"><h1>${esc(l.name)}</h1><p class="muted num">${Math.round(sumS(l.steps) / 60)} minutes${l.steps.some((x) => x.open) ? ' environ' : ''}</p><p class="muted">${esc(l.tips[0])}</p>
      <button class="txt-btn" data-a="rlSteps">${icon('list')} Voir les étapes</button>${canLocate && l.steps.some((x) => x.p !== 'walk') ? `<div class="row between walk-set" style="text-align:left"><span>Mesurer la distance (GPS)<br><span class="subtle">Ta position n’est ni enregistrée ni envoyée</span></span>${switchInput('rlGps', !!state.run.prefs?.gps, 'Mesurer la distance avec le GPS')}</div>` : ''}<p class="hint" style="margin-top:14px">Garde l’écran allumé : téléphone verrouillé, le temps reste juste mais les signaux ne sont pas émis. Arrête-toi en cas de douleur, de vertige ou d’essoufflement inhabituel.</p></div>
    <div class="player-actions"><button class="btn block" data-a="rlStart">${icon('play')} Partir</button></div></div>`;
}
const leftText = (s) => (s >= 60 ? `Encore ${Math.ceil(s / 60)} min` : 'Dernière minute');
function goView(l) {
  const t = elapsedOf(l); const c = M.at(l.steps, t); if (!c) return doneView(l); const s = c.step; const n = l.steps[c.i + 1]; const tg = stepTarget(s, l.vma);
  return `<div class="player">${scene(l, t)}<div class="player-main run-main">${s.n > 1 && !l.pausedAt ? `<p class="over" style="margin:0">Répétition ${s.r} sur ${s.n}</p>` : `<p class="over" style="margin:0">${esc(s.t)}</p>`}<h1>${l.pausedAt ? 'En pause' : esc(stepName(s))}</h1>
      <div class="timer" role="timer"><div class="big"><span id="wk-t">${clock(c.left == null ? Math.floor(c.into) : Math.ceil(c.left))}</span></div></div>
      ${l.gps ? `<p class="num rl-km" id="rl-km">${gpsText(l, c)}</p>` : ''}<p class="run-tg">${s.m && !l.pausedAt ? `<b>${distText(s.m, 'run')} à parcourir.</b> ` : ''}${l.pausedAt ? 'Ta course est enregistrée, reprends quand tu veux.' : tg || 'Souffle, relâche les épaules.'}</p>
      <p class="subtle num" style="margin:12px 0 0">${n ? `Ensuite : ${esc(stepName(n).toLowerCase())}, ${n.open ? 'libre' : n.s >= 60 ? clock(n.s) : `${n.s} s`}. ` : 'Dernière étape. '}<span id="wk-left">${leftText(M.leftAfter(l.steps, t))}</span></p></div>
    <div class="player-actions">${l.pausedAt ? `<button class="btn block" data-a="rlPause">${icon('play')} Reprendre</button>` : s.open ? `<button class="btn block" data-a="rlNext">${s.m ? `J’ai fait ${distText(s.m, 'run')}` : n ? 'Étape suivante' : 'J’ai terminé'}</button>` : s.test ? '' : `<button class="btn secondary block" data-a="rlNext">${n ? 'Étape suivante' : 'Terminer'}</button>`}
      <div class="player-links"><button class="txt-btn warn" data-a="rlPain">${icon('bandage')} Douleur</button>${l.steps.slice(c.i).some((x) => x.p !== 'walk') ? '<button class="txt-btn" data-a="rlWalk">Finir en marchant</button>' : ''}<button class="txt-btn" data-a="rlEnd">Arrêter</button></div></div></div>`;
}

// Bilan : saisie, calculs immédiats, puis un seul enregistrement dans l'historique commun
const isTest = (l) => l.type === 'test' && l.stats?.testDone;
function readDone(l) {
  const d = parseNum(l.dist); if (Number.isNaN(d)) return { error: 'La distance n’est pas lisible. Exemple : 5,2.' };
  let meters = d === null ? null : toMeters(d, 'km'); let test = null;
  if (isTest(l)) { const m = parseNum(l.testDist); if (Number.isNaN(m)) return { error: 'La distance du test n’est pas lisible. Exemple : 1000.' }; if (m !== null) { const e = M.testError(m); if (e) return { error: e }; test = { m: Math.round(m), sec: M.TEST_SEC, vma: M.vmaFrom(m) }; if (meters !== null && meters < test.m) return { error: 'La distance totale ne peut pas être plus courte que celle du test.' }; meters ??= test.m; } }
  const act = l.stats.runSec ? 'run' : 'walk'; const error = meters && !(test && meters === test.m) ? checkEntry(act, meters, l.sec) : null; return { meters, test, act, error };
}
function outcome(l) {
  const r = readDone(l); if (r.error) return `<p class="note coral"><span>${esc(r.error)}</span></p>`;
  const x = r.test ? `<b class="num">VMA estimée : ${fmtNum(r.test.vma)} km/h.</b>` : r.meters ? rates(r.act, r.meters, l.sec).map((y, i) => (i ? y : `<b class="num">${y}</b>`)).join(', soit ') : ''; return x ? `<p class="note sage"><span>${x}</span></p>` : '';
}
function doneView(l) {
  const prev = past[0]; const gap = prev ? diffDays(prev.date, l.date) : null; const pain = l.body === 'pain'; const [k, note] = afterEffort({ minutes: Math.max(1, Math.round(l.sec / 60)), pain, feeling: l.feeling, gap, count: past.length + 1 }); const test = l.type === 'test';
  return `<div class="player run-end">${scene(l, 1e12, companion(k))}<div class="player-main"><h1>${test ? 'Test terminé' : l.type === 'marche' ? 'Marche terminée' : 'Course terminée'}</h1>${phrase(k, note)}<div class="run-done">
      ${test && !isTest(l) ? '<p class="note"><span>Les six minutes n’ont pas été complètes : pas de VMA cette fois. La sortie compte quand même, et tu pourras refaire le test un autre jour.</span></p>' : ''}
      ${isTest(l) ? `<div class="field"><label for="rl-t">Distance parcourue pendant les 6 minutes (m)</label><input id="rl-t" class="input" inputmode="numeric" autocomplete="off" data-c="rlField" data-k="testDist" data-live value="${esc(l.testDist)}" placeholder="Ex. 1000"></div>` : ''}
      <div class="input-row"><div class="field"><label for="rl-min">Durée totale (min)</label><input id="rl-min" class="input" inputmode="decimal" autocomplete="off" data-c="rlTime" value="${clock(l.sec)}"></div><div class="field"><label for="rl-d">Distance totale (km)</label><input id="rl-d" class="input" inputmode="decimal" autocomplete="off" data-c="rlField" data-k="dist" data-live value="${esc(l.dist)}" placeholder="Ex. 3,2"></div></div>
      ${l.gps?.m >= 200 ? `<p class="hint" style="margin:-6px 0 12px">Mesurée par le GPS${l.gps.gap ? ', avec des coupures : vérifie-la' : ', à quelques pour cent près'}. Tu peux la corriger.</p>` : l.stats.runSec ? '<p class="hint" style="margin:-6px 0 12px">Avec la marche. Elle donne ton allure et fait avancer tes kilomètres.</p>' : ''}
      <div id="rl-out" aria-live="polite">${outcome(l)}</div>
      <h3 class="mini-h">Comment ton corps se sent ?</h3><div class="segmented">${[['ok', 'Bien'], ['tired', 'Fatigue normale'], ['pain', 'Douleur']].map(([v, t]) => `<button data-a="rlBody" data-v="${v}" aria-pressed="${l.body === v}">${t}</button>`).join('')}</div>
      <p class="hint" style="margin-top:8px">Fatigue : souffle court, jambes lourdes des deux côtés. Douleur : un point précis, qui pique ou change ta foulée.</p>
      ${pain ? `<div class="chips wrap" style="margin-top:12px">${[...BODY.map((b) => b.label), 'Tibia', 'Pied', 'Autre'].map((z) => `<button class="chip" data-a="rlZone" data-v="${z}" aria-pressed="${l.pain[0]?.zone === z}">${z}</button>`).join('')}</div><div class="segmented" style="margin-top:12px">${['léger', 'modéré', 'fort'].map((x) => `<button data-a="rlLevel" data-v="${x}" aria-pressed="${l.pain[0]?.level === x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>
        <p class="note coral" style="margin-top:14px"><span>${l.pain[0]?.level === 'fort' ? 'Ne cours pas tant que la douleur est là. Si elle dure, gêne la marche ou s’accompagne d’un gonflement, vois un médecin ou un kiné.' : 'La prochaine sortie sera une marche, puis une course courte et facile. Si la douleur dure, parles-en à un professionnel.'}</span></p>` : ''}
      <h3 class="mini-h">Difficulté ${l.rpe ? `<span class="subtle">${l.rpe} sur 10, ${M.RPE[l.rpe].toLowerCase()}</span>` : ''}</h3><div class="rpe" role="group" aria-label="Difficulté de 1 à 10">${Array.from({ length: 10 }, (_, i) => `<button data-a="rlRpe" data-v="${i + 1}" aria-pressed="${l.rpe === i + 1}" aria-label="${i + 1}, ${M.RPE[i + 1].toLowerCase()}">${i + 1}</button>`).join('')}</div>
      <h3 class="mini-h">Sensations</h3><div class="segmented">${[[1, 'Dur'], [2, 'Bien'], [3, 'En forme']].map(([v, t]) => `<button data-a="rlFeel" data-v="${v}" aria-pressed="${l.feeling === v}">${t}</button>`).join('')}</div>
      <div class="field" style="margin-top:20px"><label for="rl-n">Observations (facultatif)</label><input id="rl-n" class="input" data-c="rlField" data-k="note" value="${esc(l.note)}" placeholder="Ex. vent, chemin en forêt"></div></div></div>
    <div class="player-actions"><button class="btn block" data-a="rlSave">Enregistrer</button></div></div>`;
}

// ---------------- Déroulé ----------------
function stopTick() { clearInterval(tick); tick = null; }
async function finish() {
  const l = L(); const t = Math.min(elapsedOf(l), M.lengthOf(l.steps)); stopTick(); conclude(l, t); unwatch(); last = null; releaseAwake(); await commit();
}
function startTick() {
  stopTick(); const l = L(); if (!l?.startedAt || l.pausedAt || l.done) return; seen = M.at(l.steps, elapsedOf(l))?.i ?? null; count = null; mark(seen);
  tick = setInterval(async () => {
    const t = elapsedOf(l); const c = M.at(l.steps, t); if (!c) { cue(null); await finish(); return; }
    if (c.i !== seen) { seen = c.i; mark(seen); cue(c.step); app.refresh(); return; }
    if (c.step.m && onStep(l, c.i) >= c.step.m) { l.steps = M.cut(l.steps, t); const n = M.at(l.steps, t); if (!n) { cue(null); await finish(); return; } seen = n.i; mark(seen); cue(n.step); await commit(); return; }
    const kmEl = document.getElementById('rl-km'); if (kmEl) kmEl.textContent = gpsText(l, c);
    const el = document.getElementById('wk-t'); if (!el) return; const left = c.left == null ? null : Math.ceil(c.left);
    if (left != null && left <= 3 && left !== count && c.step.s > 10) { count = left; if (prefs().sound) beep(620, 90); }
    el.textContent = clock(left ?? Math.floor(c.into)); document.getElementById('wk-left').textContent = leftText(M.leftAfter(l.steps, t));
    const s = sunAt(l, t); const sun = document.getElementById('wk-sun'); sun.setAttribute('cx', s.x.toFixed(1)); sun.setAttribute('cy', (s.y - 9).toFixed(1)); document.getElementById('wk-past').setAttribute('width', s.x.toFixed(1));
  }, 250);
}
const pause = () => { const l = L(); if (!l.pausedAt) l.pausedAt = Date.now(); };
const unpause = () => { const l = L(); if (l.pausedAt) { l.pausedMs += Date.now() - l.pausedAt; l.pausedAt = null; } };
const onVisible = () => { const l = L(); if (document.visibilityState === 'visible' && l?.startedAt && !l.pausedAt && !l.done) { keepAwake(); app.refresh(); } };
function painSheet() {
  const sel = { zone: null, level: null };
  const body = () => `<p class="muted">Tu passes en marche. Si la douleur est vive, arrête-toi. Douleur dans la poitrine, malaise ou essoufflement anormal : appelle le 15 ou le 112.</p>
    <div class="label" style="margin:10px 0 8px">Où ?</div><div class="chips wrap">${[...BODY.map((b) => b.label), 'Tibia', 'Pied', 'Autre'].map((z) => `<button class="chip" data-a="z" data-v="${z}" aria-pressed="${sel.zone === z}">${z}</button>`).join('')}</div>
    <div class="label" style="margin:14px 0 8px">Intensité</div><div class="segmented">${['léger', 'modéré', 'fort'].map((x) => `<button data-a="l" data-v="${x}" aria-pressed="${sel.level === x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>
    <div class="stack-sm" style="margin-top:20px">${sel.level === 'fort' ? '' : '<button class="btn block" data-a="calm">Finir en marchant</button>'}<button class="btn ${sel.level === 'fort' ? '' : 'secondary'} block" data-a="stop">Arrêter la séance</button></div>`;
  const note = () => { const l = L(); l.pain = [{ zone: sel.zone || 'Autre', level: sel.level || 'léger' }]; l.body = 'pain'; l.steps = M.toWalk(l.steps, elapsedOf(l)); };
  const s = openSheet({ title: 'Une douleur ?', body: body(), actions: { z(el) { sel.zone = el.dataset.v; s.update(body()); }, l(el) { sel.level = el.dataset.v; s.update(body()); }, async calm() { note(); unpause(); s.close(); await commit(); }, async stop() { note(); s.close(); await finish(); } } });
}

export default {
  title: 'Course', fullscreen: true,
  async render() {
    past = await allWorkouts(); const l = L(); if (!l) return `<div class="player plain"><div>${top()}</div><div class="player-main" style="align-self:center"><h1>Pas de course en cours</h1></div><div class="player-actions"><a class="btn block" href="#/sport/course">Choisir une séance</a></div></div>`;
    if (l.startedAt && !l.done && !M.at(l.steps, elapsedOf(l))) { conclude(l, M.lengthOf(l.steps)); await saveRunLive(l); } // fin atteinte pendant que l'app était fermée
    return l.done ? doneView(l) : l.startedAt ? goView(l) : readyView(l);
  },
  mount() { document.removeEventListener('visibilitychange', onVisible); document.addEventListener('visibilitychange', onVisible); const l = L(); if (l?.startedAt && !l.done && !l.pausedAt) keepAwake(); startTick(); startGps(); },
  unmount() { stopTick(); unwatch(); last = null; releaseAwake(); document.removeEventListener('visibilitychange', onVisible); },
  actions: {
    async rlStart() { const l = L(); if (state.run.prefs?.gps && canLocate) l.gps = { m: 0, marks: { 0: 0 } }; l.startedAt = Date.now(); l.date = today(); cue(l.steps[0]); keepAwake(); await commit(); },
    async rlPause() { if (L().pausedAt) unpause(); else pause(); await commit(); },
    async rlNext() { const l = L(); l.steps = M.cut(l.steps, elapsedOf(l)); const c = M.at(l.steps, elapsedOf(l)); if (!c) { cue(null); await finish(); return; } cue(c.step); await commit(); },
    async rlWalk() { const l = L(); l.steps = M.toWalk(l.steps, elapsedOf(l)); await commit(); toast('Tu finis en marchant. C’est une vraie séance.', 'walk'); },
    rlSteps() { const l = L(); openSheet({ title: 'Les étapes', body: blocksHtml(l.blocks, l.vma, l.eq || l.vma) }); },
    rlPain: painSheet, async rlEnd() { const l = L(); if (elapsedOf(l) < 60 && !l.pain.length) { stopTick(); releaseAwake(); await saveRunLive(null); toast('Moins d’une minute : rien n’est enregistré', 'info'); app.go('sport/course'); return; } await finish(); },
    async rlBody(el) { const l = L(); l.body = el.dataset.v; l.pain = l.body === 'pain' ? (l.pain.length ? l.pain : [{ zone: 'Autre', level: 'léger' }]) : []; await commit(); },
    async rlZone(el) { const l = L(); l.pain = [{ ...l.pain[0], zone: el.dataset.v }]; await commit(); }, async rlLevel(el) { const l = L(); l.pain = [{ ...l.pain[0], level: el.dataset.v }]; await commit(); },
    async rlRpe(el) { L().rpe = Number(el.dataset.v); await commit(); }, async rlFeel(el) { L().feeling = Number(el.dataset.v); await commit(); },
    async rlSave() {
      const l = L(); if (!l) return; const r = readDone(l); if (r.error) { toast(r.error, 'alert'); return; } if (isTest(l) && !r.test) { toast('Indique la distance des six minutes pour calculer ta VMA', 'info'); document.getElementById('rl-t')?.focus(); return; }
      if (r.act === 'run' && !r.meters && !(await confirmSheet(NO_KM))) { document.getElementById('rl-d')?.focus(); return; }
      // Le même identifiant du début à la fin : un double appui ne crée pas deux courses
      const rec = { id: l.id, kind: 'activity', activity: r.act, title: l.name, date: l.date, minutes: Math.max(1, Math.round(l.sec / 60)), sec: l.sec, ...(r.meters ? { meters: r.meters } : {}), intensity: l.type === 'test' ? 3 : M.intensityOf(l.rpe), note: l.note, feeling: l.feeling, rpe: l.rpe, pain: l.pain, ...(l.body ? { body: l.body } : {}),
        run: { type: l.type, ...(l.plan ? { plan: l.plan, w: l.w, slot: l.slot } : {}), ...(l.light ? { light: true } : {}), complete: l.stats.complete, longest: Math.min(l.stats.longest, l.sec), runSec: Math.min(l.stats.runSec, l.sec), walkSec: Math.min(l.stats.walkSec, l.sec), ...(r.test ? { test: r.test } : {}) } };
      const win = distGains(rec, past)[0]; await addWorkout(rec); await saveRunLive(null);
      if (r.test) showResult(r.test.vma); toast(win ? `Record : ${win.text.split(' : ').at(-1)}` : r.meters ? `Enregistrée, ${distText(r.meters, 'run')}` : 'Enregistrée', win ? 'trophy' : 'check'); app.go(r.test ? 'sport/course/test' : l.type === 'eval' ? 'sport/course/reglage' : 'sport/course');
    },
    async rlQuit() {
      const l = L(); if (!l || !l.startedAt) { await saveRunLive(null); app.go('sport/course'); return; }
      const s = openSheet({ title: 'Quitter ?', body: `<div class="stack-sm">${l.done ? '<button class="btn block" data-a="keep">Revenir au bilan</button>' : '<button class="btn block" data-a="later">Mettre en pause et sortir</button><button class="btn secondary block" data-a="end">Terminer maintenant</button>'}<button class="btn danger block" data-a="drop">Ne pas enregistrer</button></div>`, actions: {
        keep: () => s.close(), later: async () => { pause(); s.close(); await saveRunLive(L()); app.go('sport/course'); }, end: async () => { s.close(); await finish(); }, drop: async () => { s.close(); await saveRunLive(null); app.go('sport/course'); },
      } });
    },
  },
  changes: {
    async rlGps(el) { await saveRun({ prefs: { ...state.run.prefs, gps: el.checked } }); },
    async rlField(el, ev) { const l = L(); l[el.dataset.k] = el.value; const o = document.getElementById('rl-out'); if (o && el.dataset.k !== 'note') o.innerHTML = outcome(l); if (ev.type === 'change') await saveRunLive(l); },
    async rlTime(el) { // « 32 », « 32:30 » ou « 1:02:05 »
      const l = L(); const p = el.value.trim().split(/[:h]/).map((x) => Number(x.replace(',', '.'))); const s = p.length === 1 ? p[0] * 60 : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 3600 + p[1] * 60 + p[2];
      if (!Number.isFinite(s) || s < 30 || s > 86400) { toast('Durée illisible. Exemple : 32:30', 'alert'); el.value = clock(l.sec); return; } l.sec = Math.round(s); await commit();
    },
  },
};
