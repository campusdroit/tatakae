// Marche : la page (dans Sport) et le guidage plein écran. Le parcours en cours est dans
// state.walk, enregistré à chaque geste ; le temps vient de l'horloge, il reste donc juste
// même si l'écran s'éteint ou si l'app est rechargée.
import { empty } from '../art/blank.js';
import { state, saveWalk, saveWalkPrefs, allWorkouts } from '../core/state.js';
import { today, shortDate, diffDays, weekStart } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, edge } from '../core/layout.js';
import { esc, plural, openSheet, confirmSheet, toast, switchInput } from '../core/ui.js';
import { beep, buzz, canBuzz, keepAwake, releaseAwake } from '../core/device.js';
import { afterEffort, phrase, companion } from '../core/motivation.js';
import { figure } from '../art/figure.js';
import { BODY } from '../data/injuries.js';
import { INTERVALS, OTHERS, PLAN, planMin, limits, allowed, nextStep, walksOf, phasesOf, totalOf, elapsedOf, at, fastSeconds, soften, hasFastAhead, reliefY, reliefPath } from '../core/walk.js';
import { uid } from '../core/db.js';
import { parseNum, toMeters, checkEntry, distText } from '../core/distance.js';
import { canLocate } from '../core/gps.js';
import { guides } from '../core/outing.js';
import { linked, other, gpsMeters, gpsSetup, lockHint, GPS_TEXT, pickRoute, begin, holdGps, goGps, rejoin, listen, deafen, signalText, mapBtn, settle, millEnd, readMill, store, discard, kmText } from './guided-gps.js';
import { app } from '../app.js';

let going = false; let past = []; let tick = null; let kept = 0; let seen = null;
const W = () => state.walk;
const prefs = () => ({ sound: true, vibrate: true, ...state.walkPrefs });
const lim = () => limits({ injuries: state.profile.injuries, prefs: state.walkPrefs, workouts: past });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const redraw = () => { if (app.current.name === 'marche') app.refresh(); else if (app.current.name === 'sortie' && (W()?.done || !linked(W()))) app.go('marche'); };
const commit = async () => { await saveWalk(W()); redraw(); };
const PACE = {
  slow: ['Marche tranquille', 'Un pas confortable, tu peux discuter sans effort.'],
  fast: ['Marche rapide', 'Un pas vif : tu peux parler, mais par phrases courtes.'],
  free: ['Marche libre', 'À l’allure qui te convient.'],
};
const cue = (kind) => {
  const p = prefs();
  if (p.sound) { if (kind === 'fast') { beep(880, 150); setTimeout(() => beep(1175, 240), 190); } else if (kind === 'slow') beep(523, 420); else { beep(659, 200); setTimeout(() => beep(784, 200), 220); setTimeout(() => beep(1047, 420), 440); } }
  if (p.vibrate) buzz(kind === 'fast' ? [120, 80, 120] : kind === 'slow' ? [320] : [120, 80, 120, 80, 320]);
};

// ---------------- Page Marche ----------------
const relief = (p) => `<svg class="relief mini" viewBox="0 20 400 70" preserveAspectRatio="none" aria-hidden="true"><path d="${reliefPath(phasesOf(p))}"/></svg>`;
const planRow = (p) => `<button class="walk-row" data-a="wkOpen" data-id="${p.id}"><span class="grow"><span class="nm">${p.label}</span><span class="subtle">${p.sub}</span></span><b class="num">${planMin(p) ? `${planMin(p)}<small> min</small>` : 'Libre'}</b>${p.kind === 'interval' ? relief(p) : ''}</button>`;

function cautionNote(l) {
  if (l.reason === 'medical') return '<p>La marche rapide est désactivée, comme tu l’as indiqué. La marche tranquille et la marche libre restent là.</p>';
  if (l.reason === 'pain') return '<p>Tu as signalé une gêne à ta dernière marche. La marche rapide reviendra après un parcours tranquille sans gêne. Si la douleur persiste, parles-en à un médecin ou à un kiné.</p>';
  return `<p>Tu as noté : ${esc(l.names.join(', ').toLowerCase())}. Par prudence, la marche rapide n’est pas proposée.</p>`;
}

export function walkHub(workouts) {
  past = workouts; const l = lim(); const list = workouts.filter((w) => w.activity === 'walk'); const up = nextStep(workouts, l); const p = prefs();
  const week = list.filter((w) => w.date >= weekStart(today()));
  const min = (a) => a.reduce((t, w) => t + (w.minutes || 0), 0);
  return page(banner({ tone: 'peach', back: 'sport', title: 'Marcher', sub: 'Par intervalles, à la japonaise, ou simplement pour prendre l’air.', art: figure('march', { live: true }) }), `
    ${W()?.startedAt ? `<section class="sec"><h2>Marche en cours</h2><p class="muted">${esc(PLAN[W().plan].label)}</p><a class="btn block" href="#/marche">${icon('play')} Reprendre</a></section>` : ''}
    <div class="split"><div>
      ${l.gentle ? sec('Aujourd’hui, en douceur', `<div class="note coral"><div>${cautionNote(l)}</div></div>`)
    : sec('Marche japonaise', `<p class="muted">On alterne marche tranquille et marche rapide. Commence par le format qui te paraît facile.</p>
        ${up ? `<div class="note sage" style="margin:var(--sp-4) 0"><div>Trois fois « ${up.from.label} » en entier, sans gêne. Si tu en as envie, tu peux essayer « ${up.to.label} ». Rester sur le même format est très bien aussi.<br><button class="txt-btn" data-a="wkOpen" data-id="${up.to.id}">Voir « ${up.to.label} » ${icon('right')}</button></div></div>` : ''}
        <div class="walk-rows">${INTERVALS.map(planRow).join('')}</div>`)}
      ${(l.gentle ? (t, b) => b : sec)('Autres marches', `<div class="walk-rows">${OTHERS.filter((o) => allowed(o, l)).map(planRow).join('')}</div><a class="txt-btn" href="#/sport/activite/tapis">Noter une marche sur tapis ${icon('right')}</a>`)}
    </div><div>
      ${sec('Mes marches', list.length ? `<div class="facts" style="margin-top:0"><div><b>${list.length}</b><span>${list.length > 1 ? 'marches' : 'marche'}</span></div><div><b>${min(week)}<small> min</small></b><span>cette semaine</span></div><div><b>${min(list)}<small> min</small></b><span>en tout</span></div></div>
        <div class="list" style="margin-top:var(--sp-4)">${list.slice(0, 5).map((w) => `<${w.track ? `a href="#/parcours/sortie/${w.id}"` : 'div'} class="list-item"><span class="grow"><span class="nm">${esc(w.title)}</span><br><span class="subtle">${esc(shortDate(w.date))}, ${w.minutes} min${w.meters ? `, ${distText(w.meters, 'walk')}` : ''}${w.walk?.fastSec >= 30 ? `, dont ${Math.max(1, Math.round(w.walk.fastSec / 60))} rapides` : ''}${w.pain?.length ? ', gêne signalée' : ''}</span></span>${w.track ? icon('route', 'chev') : ''}</${w.track ? 'a' : 'div'}>`).join('')}</div>` : empty('Tes marches s’afficheront ici.', { art: 'sentier', row: true }), { link: list.length ? '<a class="link" href="#/sport/historique">Historique</a>' : '' })}
      ${sec('Réglages', `
        <div class="row between walk-set"><span>Sons<br><span class="subtle">Au changement d’allure</span></span>${switchInput('wkSound', p.sound, 'Sons')}</div>
        ${canLocate ? `<div class="row between walk-set"><span>GPS<br><span class="subtle">${GPS_TEXT} <a class="link" href="#/parcours">Mes parcours</a></span></span>${switchInput('wkTrace', !!state.walkPrefs.trace, 'Suivre la marche avec le GPS')}</div>` : ''}
        ${canBuzz ? `<div class="row between walk-set"><span>Vibrations</span>${switchInput('wkVib', p.vibrate, 'Vibrations')}</div>` : '<p class="hint">Les vibrations ne sont pas disponibles dans ce navigateur : l’iPhone ne les autorise pas aux applications web.</p>'}
        <div class="row between walk-set"><span>Effort soutenu déconseillé<br><span class="subtle">Masque toute marche rapide</span></span>${switchInput('wkRestr', !!state.walkPrefs.restricted, 'Effort soutenu déconseillé')}</div>
        ${l.sig && !state.walkPrefs.restricted ? `<div class="row between walk-set"><span>J’ai l’accord d’un médecin ou d’un kiné<br><span class="subtle">Pour la marche rapide, malgré : ${esc(l.names.join(', ').toLowerCase())}</span></span>${switchInput('wkClear', l.cleared, 'Accord d’un professionnel pour la marche rapide')}</div>` : ''}`)}
      ${sec('Ce qu’on sait', `<p class="muted">Cette méthode a été étudiée au Japon, à l’université Shinshu. Chez des adultes d’âge moyen et plus âgés, plusieurs mois de pratique régulière ont amélioré l’endurance et la condition cardiovasculaire. Les effets varient d’une personne à l’autre.</p>
        <p class="muted">Elle ne garantit pas de perte de poids. En cas de maladie cardiaque, de grossesse ou de doute, demande d’abord un avis médical.</p>`)}
    </div></div>`);
}

async function openPlan(id) {
  const p = PLAN[id]; if (!p || !allowed(p, lim())) return;
  if (W()?.startedAt) {
    if (!(await confirmSheet({ title: 'Une marche est déjà en cours', message: 'En commencer une autre effacera celle qui n’est pas enregistrée.', confirm: 'Remplacer', cancel: 'La reprendre', danger: true }))) { app.go('marche'); return; }
  }
  if (linked(W())) await discard(W());
  await saveWalk({ id: uid(), plan: id, minutes: p.min, phases: phasesOf(p), startedAt: null, pausedAt: null, pausedMs: 0, date: today(), pain: [], done: false, feeling: null });
  app.go('marche');
}

export const walkActions = { wkOpen: (el) => openPlan(el.dataset.id) };
export const walkChanges = {
  async wkSound(el) { await saveWalkPrefs({ sound: el.checked }); if (el.checked) cue('fast'); },
  async wkTrace(el) { await saveWalkPrefs({ trace: el.checked }); },
  async wkVib(el) { await saveWalkPrefs({ vibrate: el.checked }); if (el.checked) buzz([120, 80, 120]); },
  async wkRestr(el) { await saveWalkPrefs({ restricted: el.checked, ...(el.checked ? { cleared: null } : {}) }); app.refresh(); },
  async wkClear(el) { await saveWalkPrefs({ cleared: el.checked ? lim().sig : null }); app.refresh(); },
};

// ---------------- Guidage ----------------
const top = (right = '') => `<div class="player-top"><button class="icon-btn" data-a="wkQuit" aria-label="Fermer">${icon('x')}</button><span class="grow"></span>${right}</div>`;
const sunAt = (w, t) => { const T = totalOf(w.phases); return T ? { x: Math.max(14, Math.min(386, (t / T) * 400)), y: reliefY(w.phases, t) } : { x: 200, y: 70 }; };
function scene(w, t, cls = '', who = '') {
  const s = sunAt(w, t); const d = w.phases.length ? reliefPath(w.phases) : 'M0 70H400V90H0Z';
  return `<div class="stage walk-stage ${cls}">${top(w.startedAt && !w.done ? mapBtn(w) : '')}
    ${who || figure('march', { live: !w.pausedAt })}
    <svg class="relief" viewBox="0 0 400 90" aria-hidden="true"><clipPath id="wkc"><rect id="wk-past" width="${s.x.toFixed(1)}" height="90"/></clipPath><circle id="wk-sun" cx="${s.x.toFixed(1)}" cy="${(s.y - 9).toFixed(1)}" r="13"/><path d="${d}"/><path class="past" clip-path="url(#wkc)" d="${d}"/></svg></div>`;
}

function readyView(w) {
  const p = PLAN[w.plan]; const interval = p.kind === 'interval';
  return `<div class="player">${scene(w, 0)}<div class="player-main"><h1>${p.label}</h1><p class="muted">${p.sub}</p>
      ${interval ? `<p class="num" style="margin:var(--sp-3) 0 0"><b>${planMin(p)} minutes.</b> Le premier passage tranquille sert d’échauffement.</p>`
    : p.kind === 'free' ? '' : `<div class="stepper" style="margin-top:var(--sp-4)"><button data-a="wkMin" data-d="-5" aria-label="Moins 5 minutes">${icon('minus')}</button><span class="val" style="min-width:96px">${w.minutes} min</span><button data-a="wkMin" data-d="5" aria-label="Plus 5 minutes">${icon('plus')}</button></div>`}
      ${gpsSetup(w, !!state.walkPrefs.trace, 'wkGps')}<p class="hint" style="margin-top:var(--sp-4)">${lockHint(!!state.walkPrefs.trace)}${allowed({ kind: 'interval' }, lim()) && p.pace !== 'slow' ? ' Tu peux ralentir à tout moment. Arrête-toi en cas de douleur, de vertige ou d’essoufflement inhabituel.' : ''}</p></div>
    <div class="player-actions">${other(w) ? '' : `<button class="btn block" data-a="wkStart">${icon('play')} Partir</button>`}</div></div>`;
}

function goView(w) {
  const t = elapsedOf(w); const c = at(w.phases, t); const T = totalOf(w.phases); const pace = c ? c.phase.p : 'free';
  const next = c && w.phases[c.i + 1]; const label = PLAN[w.plan].kind === 'free' ? PACE.free : PACE[pace];
  return `<div class="player">${scene(w, t, pace)}<div class="player-main"><h1>${w.pausedAt ? 'En pause' : label[0]}</h1>
      <div class="timer" role="timer"><div class="big"><span id="wk-t">${mmss(c ? Math.ceil(c.left) : t)}</span></div></div>
      ${w.gps ? `<p class="num rl-km" id="wk-km">${signalText(w)}</p>` : ''}<p class="muted" style="margin:0">${w.pausedAt ? `Le chrono${linked(w) ? ' et le GPS sont arrêtés' : ' est arrêté'}. Reprends quand tu veux.` : label[1]}</p>
      ${T ? `<p class="subtle num" style="margin:var(--sp-3) 0 0">${next && next.p !== pace ? `Ensuite, ${PACE[next.p][0].toLowerCase()}. ` : ''}<span id="wk-left">${leftText(T - t)}</span></p>` : ''}</div>
    <div class="player-actions">${w.pausedAt ? `<button class="btn block" data-a="wkPause">${icon('play')} Reprendre</button><button class="btn secondary block" data-a="wkEnd">${icon('check')} Terminer</button>` : `<div class="two"><button class="btn" data-a="wkPause">${icon('pause')} Pause</button>${hasFastAhead(w.phases, t) ? '<button class="btn secondary" data-a="wkSoft">Ralentir</button>' : '<button class="btn secondary" data-a="wkEnd">Terminer</button>'}</div>`}
      <div class="player-links"><button class="txt-btn warn" data-a="wkPain">${icon('bandage')} Gêne ou douleur</button>${!w.pausedAt && hasFastAhead(w.phases, t) ? '<button class="txt-btn" data-a="wkEnd">Terminer</button>' : ''}</div></div></div>`;
}
const leftText = (s) => (s >= 60 ? `Encore ${Math.ceil(s / 60)} min` : 'Dernière minute');

function doneView(w) {
  const prev = past[0]; const gap = prev ? diffDays(prev.date, w.date) : null;
  const [k, note] = afterEffort({ minutes: w.minutes, pain: w.pain.length > 0, feeling: w.feeling, gap, count: past.length + 1 });
  return `<div class="player">${scene(w, totalOf(w.phases), '', companion(k))}<div class="player-main"><h1>Marche terminée</h1>${phrase(k, note)}
      <div class="row between" style="margin:var(--sp-4) 0 var(--sp-4)"><span>Durée</span><div class="stepper"><button data-a="wkFix" data-d="-1" aria-label="Une minute de moins">${icon('minus')}</button><span class="val" style="min-width:90px">${w.minutes} min</span><button data-a="wkFix" data-d="1" aria-label="Une minute de plus">${icon('plus')}</button></div></div>
      <div class="row between" style="margin:0 0 var(--sp-4)"><label for="wk-d">Distance (facultatif)</label><span class="row" style="gap:var(--sp-2)"><input id="wk-d" class="input num" style="width:104px;text-align:right" inputmode="decimal" autocomplete="off" data-c="wkDist" value="${esc(w.dist || '')}" placeholder="Ex. 2,4"> km</span></div>
      ${w.gps?.m >= 100 ? `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-3);text-align:left">Mesurée par le GPS${w.gps.gap ? ', avec un passage sans signal : vérifie-la' : ', à quelques pour cent près'}. Tu peux la corriger.</p>` : ''}
      ${millEnd(w, 'wkMill', 'wkInc')}<div class="segmented" role="group" aria-label="Ressenti">${[[1, 'Dur'], [2, 'Bien'], [3, 'En forme']].map(([v, l]) => `<button data-a="wkFeel" data-v="${v}" aria-pressed="${w.feeling === v}">${l}</button>`).join('')}</div>
      ${w.pain.length ? '<p class="note coral" style="text-align:left;margin-top:var(--sp-4)"><span>La prochaine fois, seule la marche douce sera proposée. Si la gêne dure, note-la dans Blessures et parles-en à un médecin ou à un kiné.</span></p>' : w.fastSec >= 60 ? '<p class="hint" style="margin-top:var(--sp-4)">Continue à marcher doucement une ou deux minutes avant de t’arrêter.</p>' : ''}</div>
    <div class="player-actions"><button class="btn block" data-a="wkSave">Enregistrer</button></div></div>`;
}

function stopTick() { clearInterval(tick); tick = null; }
async function finish() {
  const w = W(); const t = elapsedOf(w); const T = totalOf(w.phases);
  stopTick(); if (linked(w)) await settle(); if (w.gps) { w.gps.m = gpsMeters(w); if (w.gps.m >= 100) w.dist = kmText(w.gps.m); }
  Object.assign(w, { done: true, complete: !T || t >= T - 1, fastSec: fastSeconds(w.phases, t), minutes: Math.max(1, Math.round((T ? Math.min(t, T) : t) / 60)) });
  holdGps(w); releaseAwake(); await commit();
}
function startTick() {
  stopTick(); const w = W(); if (!w?.startedAt || w.pausedAt || w.done) return;
  seen = at(w.phases, elapsedOf(w))?.i ?? null;
  tick = setInterval(async () => {
    const t = elapsedOf(w); const T = totalOf(w.phases);
    if (T && t >= T) { cue('end'); await finish(); return; }
    const c = at(w.phases, t);
    if (c && c.i !== seen) { if (c.phase.p !== w.phases[seen]?.p) cue(c.phase.p); seen = c.i; await commit(); return; }
    if (w.gps && Date.now() - kept > 10000) { kept = Date.now(); w.gps.m = gpsMeters(w); saveWalk(w); } const kmEl = document.getElementById('wk-km'); if (kmEl) kmEl.textContent = signalText(w);
    const el = document.getElementById('wk-t'); if (!el) return;
    el.textContent = mmss(c ? Math.ceil(c.left) : t);
    if (T) { document.getElementById('wk-left').textContent = leftText(T - t); const s = sunAt(w, t); const sun = document.getElementById('wk-sun'); sun.setAttribute('cx', s.x.toFixed(1)); sun.setAttribute('cy', (s.y - 9).toFixed(1)); document.getElementById('wk-past').setAttribute('width', s.x.toFixed(1)); }
  }, 250);
}
const pause = () => { const w = W(); if (!w.pausedAt) w.pausedAt = Date.now(); holdGps(w); stopTick(); };
const unpause = async () => { const w = W(); await goGps(w); if (w.pausedAt) { w.pausedMs += Date.now() - w.pausedAt; w.pausedAt = null; } };
const softenNow = () => { const w = W(); w.phases = soften(w.phases, elapsedOf(w)); };
const onVisible = () => { if (document.visibilityState === 'visible' && W()?.startedAt && !W().pausedAt && !W().done) { keepAwake(); app.refresh(); } };

function painSheet() {
  const sel = { zone: null, level: null };
  const body = () => `<p class="muted">On passe en marche tranquille. Si la douleur est vive, arrête-toi.</p>
    <div class="label" style="margin:var(--sp-3) 0 var(--sp-2)">Où ?</div><div class="chips wrap">${[...BODY.map((b) => b.label), 'Autre'].map((z) => `<button class="chip" data-a="z" data-v="${z}" aria-pressed="${sel.zone === z}">${z}</button>`).join('')}</div>
    <div class="label" style="margin:var(--sp-3) 0 var(--sp-2)">Intensité</div><div class="segmented">${['léger', 'modéré', 'fort'].map((l) => `<button data-a="l" data-v="${l}" aria-pressed="${sel.level === l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div>
    <div class="stack-sm" style="margin-top:var(--sp-4)">${sel.level === 'fort' ? '' : '<button class="btn block" data-a="calm">Continuer doucement</button>'}<button class="btn ${sel.level === 'fort' ? '' : 'secondary'} block" data-a="stop">Arrêter la marche</button></div>`;
  const note = () => { W().pain.push({ zone: sel.zone || 'Autre', level: sel.level || 'léger' }); softenNow(); };
  const s = openSheet({ title: 'Une gêne ?', body: body(), actions: {
    z(el) { sel.zone = el.dataset.v; s.update(body()); }, l(el) { sel.level = el.dataset.v; s.update(body()); },
    async calm() { note(); await unpause(); s.close(); await commit(); }, async stop() { note(); s.close(); await finish(); },
  } });
}

// La même marche vue sur la carte : js/screens/sortie.js
guides.marche = { path: 'marche', mine: W, done: () => !!W()?.done, time: () => elapsedOf(W()),
  step() { const w = W(); const c = at(w.phases, elapsedOf(w)); return c ? `<b>${PACE[c.phase.p][0]}</b>, encore ${mmss(Math.ceil(c.left))}` : ''; },
  async pause() { pause(); await commit(); }, async resume() { await unpause(); startTick(); await commit(); }, finish, tick() { startTick(); rejoin(W()); }, stop: stopTick };

export default {
  title: 'Marche', fullscreen: true,
  async render() {
    past = await allWorkouts(); const w = W();
    if (!w) return `<div class="player plain"><div>${top()}</div><div class="player-main" style="align-self:center"><h1>Pas de marche en cours</h1></div><div class="player-actions"><a class="btn block" href="#/sport/marche">Choisir une marche</a></div></div>`;
    return w.done ? doneView(w) : w.startedAt ? goView(w) : readyView(w);
  },
  mount() { document.removeEventListener('visibilitychange', onVisible); document.addEventListener('visibilitychange', onVisible); if (W()?.startedAt && !W().done && !W().pausedAt) keepAwake(); startTick(); listen(W, redraw); rejoin(W()); },
  unmount() { stopTick(); deafen(); releaseAwake(); document.removeEventListener('visibilitychange', onVisible); },
  actions: {
    async wkMin(el) { const w = W(); w.minutes = Math.max(5, Math.min(120, w.minutes + Number(el.dataset.d))); w.phases = phasesOf(PLAN[w.plan], w.minutes); await commit(); },
    async wkStart() { const w = W(); if (going || other(w)) return; going = true; try { w.id ||= uid(); if (state.walkPrefs.trace && canLocate) await begin(w, 'walk'); } finally { going = false; } w.startedAt = Date.now(); w.date = today(); cue(w.phases[0]?.p === 'fast' ? 'fast' : 'slow'); keepAwake(); await commit(); },
    async wkPause() { if (W().pausedAt) { await unpause(); keepAwake(); } else pause(); await commit(); },
    gRoute() { pickRoute(W(), null, commit); },
    async wkSoft() { softenNow(); cue('slow'); await commit(); toast('Tranquille jusqu’à la fin', 'walk'); },
    wkPain: painSheet,
    async wkEnd() { await finish(); },
    async wkFix(el) { W().minutes = Math.max(1, Math.min(600, W().minutes + Number(el.dataset.d))); await commit(); },
    async wkFeel(el) { W().feeling = Number(el.dataset.v); await commit(); },
    async wkSave() {
      const w = W(); const p = PLAN[w.plan]; const km = parseNum(w.dist); const meters = km ? toMeters(km, 'km') : null; const bad = Number.isNaN(km) ? 'La distance n’est pas lisible. Exemple : 2,4.' : meters && checkEntry('walk', meters, w.minutes * 60); const mill = readMill(w); if (bad || mill.error) { toast(bad || mill.error, 'alert'); return; }
      const saved = await store(w, { ...(w.id ? { id: w.id } : {}), ...(meters ? { meters } : {}), ...mill, kind: 'activity', activity: 'walk', title: p.kind === 'interval' ? `Marche japonaise, ${p.label.toLowerCase()}` : p.label, date: w.date, minutes: w.minutes, intensity: p.kind === 'calm' || p.kind === 'free' ? 1 : 2, note: '', feeling: w.feeling, pain: w.pain,
        walk: { plan: w.plan, kind: p.kind, complete: w.complete && fastSeconds(w.phases, Infinity) === fastSeconds(phasesOf(p, w.minutes), Infinity), fastSec: w.fastSec } }, past);
      await saveWalk(null); toast('Marche enregistrée'); app.go(saved.track ? `parcours/sortie/${saved.id}?fini=1` : 'sport/marche');
    },
    async wkQuit() {
      const w = W(); if (!w || !w.startedAt) { await saveWalk(null); app.go('sport/marche'); return; }
      const s = openSheet({ title: 'Quitter ?', body: `<div class="stack-sm">${w.done ? '<button class="btn block" data-a="keep">Revenir au bilan</button>' : '<button class="btn block" data-a="later">Mettre en pause et sortir</button><button class="btn secondary block" data-a="end">Terminer maintenant</button>'}<button class="btn danger block" data-a="drop">Ne pas enregistrer</button></div>`, actions: {
        keep: () => s.close(), later: async () => { pause(); releaseAwake(); s.close(); await saveWalk(W()); app.go('sport/marche'); }, end: async () => { s.close(); await finish(); },
        drop: async () => { s.close(); await discard(w); await saveWalk(null); app.go('sport/marche'); },
      } });
    },
  },
  changes: { async wkGps(el) { await saveWalkPrefs({ trace: el.checked }); app.refresh(); }, async wkMill(el) { W().mill = el.checked; await commit(); }, async wkInc(el) { W().inc = el.value; await saveWalk(W()); }, async wkDist(el) { W().dist = el.value; await saveWalk(W()); } },
};
