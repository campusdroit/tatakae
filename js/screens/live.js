// Séance en cours (séances personnelles). Tout l'état est dans state.live, enregistré
// à chaque geste : fermer l'app, recharger ou perdre la batterie ne fait rien perdre.
// Les minuteurs reposent sur des heures de fin, pas sur un décompte : ils restent justes.
import { parseNum, parseInc, toMeters, checkEntry, distText, millText, millAct } from '../core/distance.js';
import { incField, INC_BAD, INC_HINT } from './distance.js';
import { state, saveLive, putSession, allWorkouts, addWorkout, saveSettings, saveExPrefs } from '../core/state.js';
import { today, shortDate, diffDays } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { edge } from '../core/layout.js';
import { esc, plural, openSheet, confirmSheet, toast, fmtNum } from '../core/ui.js';
import { beep, keepAwake, releaseAwake } from '../core/device.js';
import { afterEffort, phrase } from '../core/motivation.js';
import { hasFigure, viewer, exo } from '../art/figure.js';
import { EX, ZONES } from '../data/exercises.js';
import { BODY, BODY_BY, loadOf } from '../data/injuries.js';
import { uid } from '../core/db.js';
import { muscles, paramText, isLoaded, isCardio, exHistory, setsText, topKg, kgText, volume, suggest, step, lastKg, carryOver, shortMin } from '../core/training.js';
import { nudge, pref, homeSet } from '../core/training.js';
import * as Chain from '../core/chain.js';
import { warmupFor, cooldownFor, progressOf, mine } from '../core/coaching.js';
import { PATH } from '../data/paths.js';
import { openReplace, peek } from './replace.js';
import { paramSheet, convertSheet } from './sessions.js';
import { endWins } from './player.js';
import { app } from '../app.js';

let past = []; let tick = null; let lastBeep = null;
const L = () => state.live;
const soreZones = () => [...new Set(L().pain.map((p) => p.zoneId).filter(Boolean))];
const cur = () => L().items[L().i];
const save = () => { if (L()) L().lastAt = Date.now(); return saveLive(L()); };
const commit = async () => { await save(); app.refresh(); };
const mmss = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}`);

// `short` : minutes choisies pour une version courte (les exercices sont déjà réduits par shorten())
// `path` : étape d'un parcours { id, step }. Échauffement et retour au calme : dernier choix de la personne.
export async function startLive(s, { short = null, path = null } = {}) {
  if (!s?.items.length) return;
  if (L()) {
    const ok = await confirmSheet({ title: 'Une séance est déjà en cours', message: `« ${esc(L().name)} » n’est pas terminée. La remplacer effacera ce qui n’a pas été enregistré.`, confirm: 'Remplacer', cancel: 'Reprendre l’autre', danger: true });
    if (!ok) { app.go('live'); return; }
  }
  const items = s.items.filter((i) => EX[i.ex]).map((i) => ({ ...i, uid: uid(), src: i.uid, log: [] }));
  await saveLive({ id: uid(), sessionId: s.id, name: s.name, cat: s.cat, place: s.place, goal: s.goal, short, ...(path ? { path } : {}), phase: 'ready', i: 0, items, date: today(), startedAt: null, pausedMs: 0, pausedAt: null, restEnd: null, run: null, pain: [], lastAt: Date.now() });
  if (canFrame() && !short) { for (const w of ['warm', 'cool']) if (state.settings[`${w}Up`] && !framed(w)) frame(w, true); await save(); }
  app.go('live');
}

// Échauffement et retour au calme ajoutés autour d'une séance personnelle ; le modèle n'est pas modifié
const canFrame = () => !L().path && !/^(ded|cal):/.test(String(L().sessionId));
const framed = (w) => L().items.some((i) => i.w === w);
function frame(w, on) {
  const l = L(); const own = l.items.filter((i) => i.w !== w); const base = own.filter((i) => !i.w);
  const add = on ? (w === 'warm' ? warmupFor : cooldownFor)(base, l.place).filter((i) => !own.some((x) => x.ex === i.ex)).map((i) => ({ ...i, log: [] })) : [];
  l.items = w === 'warm' ? [...add, ...own] : [...own, ...add];
}

// ---------- Temps ----------
const now = () => L().pausedAt || Date.now();
const activeMin = () => Math.max(1, Math.round((now() - L().startedAt - L().pausedMs) / 60000));
const restLeft = () => Math.max(0, Math.ceil((L().restEnd - now()) / 1000));
const ran = () => { const r = L().run; return r ? r.acc + (r.since ? (now() - r.since) / 1000 : 0) : 0; };
const setLeft = () => Math.max(0, Math.ceil(cur().sec - ran()));

function stopTick() { clearInterval(tick); tick = null; }
function startTick() {
  stopTick(); if (!L() || L().pausedAt) return;
  const rest = L().phase === 'rest'; if (!rest && !L().run?.since) return;
  tick = setInterval(async () => {
    if (!L() || L().pausedAt) return stopTick();
    const left = rest ? restLeft() : setLeft(); const total = rest ? L().restTotal : cur().sec;
    const el = document.querySelector('[data-timer]');
    if (el) { el.querySelector('.big span').textContent = mmss(left); el.querySelector('.big small').textContent = left >= 60 ? '' : 's'; el.querySelector('.bar i').style.width = `${Math.min(100, (left / total) * 100)}%`; }
    if (left <= 3 && left > 0 && lastBeep !== left) { lastBeep = left; beep(660, 90); }
    if (left === 0) { stopTick(); lastBeep = null; beep(990, 260); if (rest) await enterWork(); else await logSet(cur().sec); }
  }, 250);
}

// ---------- Déroulé ----------
function prime() { // valeurs proposées pour la série à faire : la série précédente, sinon le plan
  const it = cur(); const p = it.log[it.log.length - 1];
  const known = it.kg ?? (it.mode === 'reps' ? lastKg(it.ex, past)?.kg ?? null : null);
  L().now = { reps: it.reps, kg: p ? p.kg ?? null : known };
}
async function enterWork() { L().phase = 'work'; L().restEnd = null; L().run = null; prime(); await commit(); }
function rest(sec) { L().phase = 'rest'; L().restTotal = Math.max(1, sec); L().restEnd = Date.now() + sec * 1000; }

const blankFb = () => ({ diff: null, energy: null, tech: null, pain: 'aucune', zone: null, note: '' });
async function logSet(sec) {
  const it = cur();
  it.log.push(it.mode === 'reps' ? { reps: L().now.reps, kg: L().now.kg || null } : { sec: Math.max(1, Math.round(sec)) });
  L().run = null; L().lastUid = it.uid;
  const chain = Chain.nextSet(L().items, L().i); // superset : la série suivante est celle de l'exercice enchaîné
  if (chain && !chain.done) { L().i = chain.i; if (chain.rest > 0) rest(chain.rest); else { L().phase = 'work'; L().restEnd = null; prime(); beep(); } await commit(); return; }
  if (chain) { const g = Chain.groupOf(L().items, L().i); const s = L().items[g.at(-1)].restNext || 0; L().restEnd = Date.now() + s * 1000; L().restTotal = Math.max(1, s); L().i = Chain.toRate(L().items, L().i); cur().fb = blankFb(); L().phase = 'feedback'; await commit(); return; }
  if (it.quick && it.log.length >= it.sets) { // échauffement, étirement : pas de questionnaire, on enchaîne
    it.fb = { diff: null, energy: null, tech: null, pain: null, note: '' }; L().restTotal = Math.max(1, it.restNext || 1); L().restEnd = Date.now() + (it.restNext || 0) * 1000;
    await advance(); return;
  }
  if (it.log.length >= it.sets) { L().phase = 'feedback'; it.fb = { diff: null, energy: null, tech: null, pain: 'aucune', zone: null, note: '' }; L().restEnd = Date.now() + (it.restNext || 0) * 1000; L().restTotal = Math.max(1, it.restNext || 1); } else if (it.rest > 0) rest(it.rest); else { prime(); }
  await commit();
}
const pendingAfter = (i) => { const l = L().items; const near = Chain.pendingIn(l, i); if (near >= 0) return near; for (let k = 1; k <= l.length; k++) { const j = (i + k) % l.length; if (!l[j].fb && !l[j].skipped) return j; } return -1; };
async function advance(withRest = true) {
  const j = pendingAfter(L().i);
  if (j < 0) { L().phase = 'done'; L().minutes = activeMin(); L().restEnd = null; await commit(); return; }
  L().i = j; L().run = null; prime();
  if (withRest && L().restEnd - Date.now() > 3000) L().phase = 'rest'; else { L().phase = 'work'; L().restEnd = null; }
  await commit();
}

// Remplacement pendant la séance : les séries déjà faites restent attachées à l'exercice d'origine
async function replaceWith(id, { reason, zone, harder } = {}) {
  const it = cur(); const next = { ...carryOver(it, id, past, reason), src: it.src, log: [], from: it.from || it.ex, tplSets: it.tplSets || it.sets, ...(it.cut ? { cut: true } : {}), reason: reason || null };
  next.uid = uid();
  if (harder) { // variante plus exigeante : ce qui a déjà été réussi dessus, sinon environ 60 % du volume habituel
    const k = next.mode === 'reps' ? 'reps' : 'sec'; const h = exHistory(id, past).find((x) => x.sets.length && x.mode === (k === 'reps' ? 'reps' : 'time'));
    next[k] = Math.max(1, h ? Math.min(it[k] || Infinity, ...h.sets.map((s) => s[k] || 1)) : Math.round((it[k] || next[k]) * 0.6)); if (k === 'reps') next.repsMax = null; next.varied = true;
  }
  if (reason === 'douleur') { it.fb = { diff: null, energy: null, tech: null, pain: 'legere', zone, note: '' }; if (zone) L().pain.push({ zone: BODY_BY[zone].label, zoneId: zone, level: 'léger', exId: it.ex, at: Date.now() }); }
  if (it.log.length || reason === 'douleur') {
    it.partial = true; it.fb ||= { diff: null, energy: null, tech: null, pain: 'aucune', note: '' }; it.src = null;
    if (next.mode !== 'cardio') next.sets = Math.max(1, Math.min(next.sets, it.sets - it.log.length));
    L().items.splice(L().i + 1, 0, next); L().i += 1;
  } else L().items[L().i] = next;
  toast('Exercice remplacé'); await enterWork();
}

// ---------- Vues ----------
const top = (pct, right) => `<div class="player-top"><button class="icon-btn" data-a="lvQuit" aria-label="Quitter">${icon('x')}</button><div class="player-progress"><i style="width:${pct * 100}%"></i></div>${right}</div>`;
const pctOf = () => { const l = L().items.filter((i) => !i.skipped); const t = l.reduce((s, i) => s + (i.partial ? i.log.length : i.sets), 0); return t ? l.reduce((s, i) => s + i.log.length, 0) / t : 0; };
const head = () => top(pctOf(), `<button class="icon-btn" data-a="lvPlan" aria-label="Voir le plan de la séance">${icon('list')}</button><button class="icon-btn" data-a="lvPause" aria-label="Pause">${icon('pause')}</button>`);
const stage = (e, cls) => `<div class="stage ${cls || ZONES[e.zone].color}">${head()}${viewer(e.id, { prim: e.prim, sec: e.sec })}</div>`;
const timer = (left, total) => `<div class="timer" data-timer role="timer"><div class="big"><span>${mmss(left)}</span><small>${left >= 60 ? '' : 's'}</small></div><div class="bar" style="--c:var(--coral)"><i style="width:${Math.min(100, (left / total) * 100)}%"></i></div></div>`;
const setDots = (it) => (it.sets > 1 ? `<div class="setdots" aria-hidden="true">${Array.from({ length: it.sets }, (_, k) => `<i class="${k < it.log.length ? 'on' : k === it.log.length ? 'now' : ''}"></i>`).join('')}</div>` : '');

function readyView() {
  const l = L();
  return `<div class="player"><div class="stage ${ZONES[EX[l.items[0].ex].zone].color}">${top(0, '')}${exo(l.items[0].ex, { live: true })}${edge}</div>
    <div class="player-main"><h1>${esc(l.name)}</h1><p class="muted">${plural(l.items.length, 'exercice', 'exercices')}${l.short ? `, version courte, environ ${shortMin(l.items)} min` : ''}</p>
      <div class="list" style="text-align:left">${l.items.map((i) => `<div class="list-item" style="min-height:50px"><span class="grow nm">${esc(EX[i.ex].name)}</span><span class="subtle num">${paramText(i)}</span></div>`).join('')}</div>
      ${canFrame() && !l.short ? `<div class="chips wrap" style="margin-top:var(--sp-4)"><button class="chip" data-a="lvFrame" data-v="warm" aria-pressed="${framed('warm')}">Échauffement, ${shortMin(warmupFor(l.items.filter((i) => !i.w), l.place))} min</button><button class="chip" data-a="lvFrame" data-v="cool" aria-pressed="${framed('cool')}">Retour au calme, ${shortMin(cooldownFor(l.items.filter((i) => !i.w), l.place))} min</button></div>` : ''}
      <p class="hint" style="margin-top:var(--sp-3)">${framed('warm') ? 'Commence' : 'Échauffe-toi 5 minutes, et commence'} chaque exercice chargé par une série légère. Une douleur ? Arrête et touche « Remplacer ».</p></div>
    <div class="player-actions"><button class="btn block" data-a="lvBegin">${icon('play')} Commencer</button></div></div>`;
}

function lastTime(it) {
  const h = exHistory(it.ex, past)[0]; const sg = suggest(it, past, L().place); if (!sg) return '';
  const goal = L().path && it.main ? PATH[L().path.id].steps[L().path.step] : null; // dans un parcours, c'est l'étape qui fixe l'objectif
  const top1 = goal && sg.kind === 'up' && (it.mode === 'reps' ? it.reps : it.sec) >= goal.goal;
  const tip = goal ? `<b>Objectif de l’étape :</b> ${goal.sets} × ${goal.goal}${it.mode === 'reps' ? ' répétitions' : ' s'}. Fais moins si le geste se dégrade.<br>` : '';
  if (it.varied) return `<div class="note sage" style="text-align:left;margin-top:var(--sp-4)"><div>${h ? `<b>La dernière fois :</b> ${esc(setsText(h))}.<br>` : ''}Variante plus exigeante : garde un geste propre, quitte à en faire moins.</div></div>`;
  if (top1) return `<div class="note sage" style="text-align:left;margin-top:var(--sp-4)"><div>${tip}<b>La dernière fois :</b> ${esc(setsText(h))}.</div></div>`;
  const change = sg.patch && Object.entries(sg.patch).some(([k, v]) => v !== (k === 'kg' ? L().now.kg : it[k]));
  return `<div class="note ${sg.kind === 'stop' || sg.kind === 'down' ? 'coral' : 'sage'}" style="text-align:left;margin-top:var(--sp-4)"><div>${tip}${h ? `<b>La dernière fois :</b> ${esc(setsText(h))}.<br>` : ''}${it.log.length ? '' : `${esc(sg.text)} ${esc(sg.why)}${change ? `<br><button class="txt-btn" data-a="lvApply">Appliquer</button>` : ''}${sg.variant ? `<br><button class="txt-btn" data-a="lvVariant" data-id="${sg.variant}">Essayer : ${esc(EX[sg.variant].name.toLowerCase())}</button>` : ''}${pref(it.ex).vary ? '<br>Tu voulais varier cet exercice : touche « Remplacer » si tu en as envie.' : ''}`}</div></div>`;
}

// Superset : ce qui suit, sans repos ou après le tour
function chainText() {
  const l = L(); const it = cur(); const s = Chain.nextSet(l.items.map((x) => (x === it ? { ...x, log: [...x.log, {}] } : x)), l.i); if (!s || s.done || s.i === l.i) return '';
  return s.rest ? 'Dernier du tour, puis repos' : `Puis, sans repos : ${EX[l.items[s.i].ex].name}`;
}
// Série d'échauffement : plus légère que la charge prévue, jamais notée dans l'historique
function rampView(it, e) {
  const s = Chain.rampSet(it, L().now.kg, { own: homeSet(e, L().place), bar: e.gear.includes('barre') });
  return `<div class="player">${stage(e, 'sky')}<div class="player-main"><p class="over" style="margin:0">Échauffement ${s.n} sur ${s.of}</p><h1>${esc(e.name)}</h1>
      <div class="twin ${s.kg ? '' : 'one'}"><div><div class="big num">${s.reps}</div><p class="subtle">répétitions</p></div>${s.kg ? `<div><div class="big num">${String(s.kg).replace('.', ',')}</div><p class="subtle">kg${e.gear.includes('haltères') ? ' par haltère' : ''}</p></div>` : ''}</div>
      <p class="muted">${s.kg ? `Plus léger que ta série de ${kgText(L().now.kg)}. Soigne le geste, sans te fatiguer.` : L().now.kg ? 'Sans charge, ou avec ce que tu as de plus léger. Soigne le geste, sans te fatiguer.' : 'Avec une charge nettement plus légère que celle de tes séries, à toi de choisir.'}</p></div>
    <div class="player-actions"><button class="btn block" data-a="lvRamp">${icon('check')} C’est fait</button><div class="player-links"><button class="txt-btn warn" data-a="lvReplace">${icon('refresh')} Remplacer</button><button class="txt-btn" data-a="lvHow">Expliquer</button><button class="txt-btn" data-a="lvNoRamp">Passer l’échauffement</button></div></div></div>`;
}
function workView() {
  const it = cur(); const e = EX[it.ex]; const n = L().now; const sore = L().pain.find((p) => p.zoneId && loadOf(e.id)[p.zoneId]); const run = L().run;
  if (Chain.rampLeft(it)) return rampView(it, e);
  const kg = isLoaded(e) || n.kg != null || (e.custom && it.mode === 'reps');
  return `<div class="player">${stage(e)}<div class="player-main">
      <p class="over" style="margin:0">${it.mode === 'cardio' && it.sets === 1 ? 'Cardio' : `Série ${it.log.length + 1} sur ${it.sets}${Chain.letter(L().items, L().i) ? ', superset' : ''}`}</p><h1>${esc(e.name)}</h1><p class="subtle" style="margin:0">${esc(chainText() || muscles(e.prim))}</p>${setDots(it)}
      ${sore ? `<p class="note coral" style="text-align:left;margin:var(--sp-3) 0"><span>Cet exercice sollicite aussi la zone signalée (${esc(sore.zone.toLowerCase())}). Mieux vaut le remplacer.</span></p>` : ''}
      ${it.mode === 'reps' ? `<div class="twin ${kg ? '' : 'one'}"><div><div class="rep"><button data-a="lvReps" data-d="-1" aria-label="Une répétition de moins">${icon('minus')}</button><div class="big">${n.reps}</div><button data-a="lvReps" data-d="1" aria-label="Une répétition de plus">${icon('plus')}</button></div><p class="subtle num">rép., prévu ${it.reps}${it.repsMax > it.reps ? `–${it.repsMax}` : ''}</p></div>
        ${kg ? `<div><div class="rep"><button data-a="lvKg" data-d="-1" aria-label="Moins lourd">${icon('minus')}</button><input class="big kg" inputmode="decimal" data-c="lvKgIn" value="${n.kg == null ? '' : String(n.kg).replace('.', ',')}" placeholder="–" aria-label="Charge en kilos"><button data-a="lvKg" data-d="1" aria-label="Plus lourd">${icon('plus')}</button></div><p class="subtle">kg${e.gear.includes('haltères') ? ' par haltère' : e.id === 'assisted-pullup' ? ' d’assistance' : ''}${it.kg ? `, prévu ${kgText(it.kg)}` : ''}</p></div>` : ''}</div>`
    : `${timer(setLeft(), it.sec)}<button class="btn secondary" data-a="lvRun">${run?.since ? `${icon('pause')} Pause` : `${icon('play')} ${run ? 'Reprendre' : 'Démarrer'}`}</button>`}
      ${it.note ? `<p style="margin:var(--sp-3) 0 0"><b>Note :</b> ${esc(it.note)}</p>` : ''}${lastTime(it)}</div>
    <div class="player-actions"><button class="btn block" data-a="lvDone">${icon('check')} ${it.mode === 'reps' ? 'Série faite' : 'Terminé'}</button>
      <div class="player-links"><button class="txt-btn warn" data-a="lvReplace">${icon('refresh')} Remplacer</button>${hasFigure(e.id) || e.steps.length ? '<button class="txt-btn" data-a="lvHow">Expliquer</button>' : ''}<button class="txt-btn" data-a="lvSet">Régler</button><button class="txt-btn" data-a="lvSkip">Passer</button></div></div></div>`;
}

function restView() {
  const it = cur(); const e = EX[it.ex]; const same = it.log.length > 0; const prev = it.log[it.log.length - 1];
  return `<div class="player">${stage(e, 'sky')}<div class="player-main"><p class="over" style="margin:0">Repos</p>${timer(restLeft(), L().restTotal)}
      <p class="subtle" style="margin:var(--sp-4) 0 2px">${same ? `À suivre, série ${it.log.length + 1} sur ${it.sets}` : Chain.rampLeft(it) ? `À suivre, échauffement ${(it.rampDone || 0) + 1} sur ${it.ramp}` : 'À suivre'}</p><h2>${esc(e.name)}</h2>${Chain.rampLeft(it) ? '' : `<p class="muted num">${paramText({ ...it, sets: 1, kg: same ? prev.kg : it.kg }).replace('1 × ', '')}</p>`}
      ${same ? `<button class="txt-btn" data-a="lvUndo">Corriger la série précédente</button>` : `<button class="txt-btn" data-a="lvReplace">${icon('refresh')} Remplacer</button>`}</div>
    <div class="player-actions"><div class="grid-2"><button class="btn secondary" data-a="lvMore">+15 s</button><button class="btn" data-a="lvGo">C’est reparti</button></div></div></div>`;
}

// Tapis : ce que l'appareil affiche, noté à la main. Vide, la séance compte quand même en minutes.
const millForm = (it) => { const v = it.millIn || {}; const one = it.log.length === 1; return `<h3 class="mini-h">Ce qu’affiche le tapis</h3>${one ? `<div class="mill-row"><label for="mill-min">Durée</label><span class="row" style="gap:var(--sp-2)"><input id="mill-min" class="input num" inputmode="decimal" autocomplete="off" data-c="lvMill" data-k="min" data-live value="${esc(v.min ?? fmtNum(it.log[0].sec / 60, 1))}"> min</span></div>` : ''}
    <div class="mill-row"><label for="mill-km">Distance <span class="subtle">(facultatif)</span></label><span class="row" style="gap:var(--sp-2)"><input id="mill-km" class="input num" inputmode="decimal" autocomplete="off" data-c="lvMill" data-k="km" data-live value="${esc(v.km || '')}" placeholder="Ex. 2,5"> km</span></div>${incField(v.inc || '', 'lvMill')}<p class="hint" style="margin-top:var(--sp-2)">${INC_HINT}</p>`; };
function readMill(it) { // { sec, mill } ou { error }
  const v = it.millIn; if (!v) return {}; const one = it.log.length === 1; const min = one && v.min != null ? parseNum(v.min) : null; if (Number.isNaN(min) || min > 600) return { error: 'La durée n’est pas lisible. Exemple : 20.' };
  const km = parseNum(v.km); if (Number.isNaN(km)) return { error: 'La distance n’est pas lisible. Exemple : 2,5.' }; const inc = parseInc(v.inc); if (Number.isNaN(inc)) return { error: INC_BAD };
  const sec = min ? Math.round(min * 60) : null; const m = km ? toMeters(km, 'km') : null; const error = m && checkEntry(millAct(it.ex), m, sec || it.log.reduce((s, x) => s + (x.sec || 0), 0)); return error ? { error } : { sec, mill: m || inc ? { ...(m ? { m } : {}), inc } : null };
}
const millLine = (i) => (i.mill ? `, ${i.mill.m ? `${distText(i.mill.m, millAct(i.ex))}, ` : ''}${millText(i.mill)}` : '');
const seg = (k, title, o, v) => `<h3 class="mini-h">${title}</h3><div class="segmented" role="group" aria-label="${title}">${o.map(([a, l]) => `<button data-a="lvFb" data-k="${k}" data-v="${a}" aria-pressed="${v === a}">${l}</button>`).join('')}</div>`;
function feedbackView() {
  const it = cur(); const f = it.fb; const last = pendingAfter(L().i) < 0;
  return `<div class="player plain"><div>${head()}</div><div class="player-main left"><p class="over" style="margin:0">${esc(EX[it.ex].name)}</p><h1>Comment c’était ?</h1>
      <p class="muted num">${esc(setsText({ sets: it.log, mode: it.mode }))} <button class="txt-btn" style="margin-left:var(--sp-2)" data-a="lvUndo">Corriger</button></p>
      ${millAct(it.ex) && it.log.length ? millForm(it) : ''}
      ${seg('diff', 'Difficulté', [['facile', 'Facile'], ['moderee', 'Modérée'], ['difficile', 'Difficile']], f.diff)}
      ${seg('tech', 'Technique', [['bonne', 'Bonne'], ['ameliorer', 'À améliorer'], ['incertaine', 'Incertaine']], f.tech)}
      ${seg('energy', 'Énergie', [['faible', 'Faible'], ['moyenne', 'Moyenne'], ['bonne', 'Bonne']], f.energy)}
      ${seg('pain', 'Douleur', [['aucune', 'Aucune'], ['legere', 'Légère'], ['importante', 'Importante']], f.pain)}
      ${f.pain !== 'aucune' ? `<div class="chips wrap" style="margin-top:var(--sp-3)">${BODY.map((b) => `<button class="chip" data-a="lvFb" data-k="zone" data-v="${b.id}" aria-pressed="${f.zone === b.id}">${b.label}</button>`).join('')}</div>` : ''}
      ${f.pain === 'importante' ? '<p class="note coral" style="margin-top:var(--sp-3)"><span><b>Arrête-toi là pour cette zone.</b> Ne force pas. Si la douleur persiste ou t’inquiète, consulte un médecin ou un kiné.</span></p>' : ''}
      <details class="more" ${f.like || f.next ? 'open' : ''}><summary>Mes goûts <span class="subtle">(facultatif)</span></summary>
        ${seg('like', 'Tu l’as aimé ?', [['oui', 'Oui'], ['non', 'Pas trop']], f.like)}${seg('next', 'Les prochaines fois', [['garder', 'Le garder'], ['varier', 'Varier']], f.next)}
        <p class="hint" style="margin-top:var(--sp-3)">Un exercice utile à ta progression n’est jamais retiré tout seul.</p></details>
      <div class="field" style="margin-top:var(--sp-4)"><label for="lv-note">Commentaire (facultatif)</label><input id="lv-note" class="input" data-c="lvNote" value="${esc(f.note)}"></div></div>
    <div class="player-actions"><button class="btn block" data-a="lvNext">${last ? 'Voir le bilan' : 'Exercice suivant'}</button><button class="txt-btn" style="justify-content:center" data-a="lvAdd">${icon('plus')} Ajouter une série</button></div></div>`;
}

function pauseView() {
  return `<div class="player plain"><div></div><div class="player-main" style="align-self:center"><h1>En pause</h1><p class="muted">Ta séance est enregistrée. Tu peux fermer l’application et la reprendre plus tard.</p></div>
    <div class="player-actions"><button class="btn block" data-a="lvPause">${icon('play')} Reprendre</button><button class="btn secondary block" data-a="lvQuit">Arrêter</button></div></div>`;
}

// ---------- Bilan (fin de séance et historique) ----------
const REPDIFF = { facile: 'facile', moderee: 'modéré', difficile: 'difficile' }; const TECH = { bonne: 'technique bonne', ameliorer: 'technique à améliorer', incertaine: 'technique incertaine' };
export const workoutVolume = (w) => (w.ex || []).filter((i) => i.ex !== 'assisted-pullup').reduce((t, i) => t + volume(i.sets), 0);
export function recap(w, before) {
  const list = w.ex.filter((i) => !i.w); const extra = w.ex.length - list.length; // échauffement et retour au calme : comptés à part
  const sets = list.reduce((t, i) => t + i.sets.length, 0); const reps = list.reduce((t, i) => t + i.sets.reduce((a, s) => a + (s.reps || 0), 0), 0); const vol = workoutVolume(w);
  const prev = !w.short && before.find((x) => !x.short && x.kind === 'custom' && x.sessionId === w.sessionId && x.id !== w.id); const pv = prev ? workoutVolume(prev) : 0; const ps = prev ? prev.ex.filter((i) => !i.w).reduce((t, i) => t + i.sets.length, 0) : 0;
  const hist = before.filter((x) => x.id !== w.id); const d = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtNum(Math.abs(n), 0)}`;
  return `<div class="facts" style="margin-top:0"><div><b>${w.minutes}<small> min</small></b><span>durée</span></div><div><b>${sets}</b><span>${sets > 1 ? 'séries' : 'série'}</span></div><div><b>${reps}</b><span>répétitions</span></div></div>
    ${vol ? `<p style="margin:var(--sp-4) 0 0"><b class="num">${fmtNum(vol, 0)} kg</b> soulevés au total <span class="subtle">(charge notée × répétitions)</span></p>` : ''}
    ${prev ? `<p class="note sage" style="margin-top:var(--sp-4)"><span><b>Par rapport au ${esc(shortDate(prev.date))} :</b> ${d(sets - ps)} série${Math.abs(sets - ps) > 1 ? 's' : ''}${vol && pv ? `, ${d(vol - pv)} kg au total` : ''}, ${d(w.minutes - prev.minutes)} min.</span></p>` : ''}
    <div class="list" style="margin-top:var(--sp-3)">${list.map((i) => { const e = EX[i.ex]; const h = exHistory(i.ex, hist).find((x) => x.sets.length); const f = i.fb || {}; const kg = topKg(i); const hk = h && topKg(h); const why = [REPDIFF[f.diff], TECH[f.tech]].filter(Boolean).join(', ');
    return `<div class="list-item"><span class="thumb fg ${e ? ZONES[e.zone].color : ''}">${exo(i.ex)}</span><span class="grow"><span class="nm">${esc(e?.name || i.name || 'Exercice')}</span><br><span class="num">${i.sets.length ? esc(setsText(i) + millLine(i)) : 'Non fait'}</span>
      ${why ? `<br><span class="subtle">${why}</span>` : ''}${f.pain && f.pain !== 'aucune' ? `<br><span class="adapt small">Douleur ${f.pain === 'legere' ? 'légère' : 'importante'}${f.zone ? ` : ${BODY_BY[f.zone].label.toLowerCase()}` : ''}</span>` : ''}${f.note ? `<br><span class="subtle">« ${esc(f.note)} »</span>` : ''}
      ${i.from && EX[i.from] ? `<br><span class="subtle">À la place de ${esc(EX[i.from].name.toLowerCase())}</span>` : ''}${h && i.sets.length ? `<br><span class="subtle">Avant : ${esc(setsText(h))}${kg && hk && kg !== hk ? ` (${kg > hk ? '+' : '−'}${kgText(Math.abs(kg - hk))})` : ''}</span>` : ''}</span></div>`; }).join('')}</div>${extra ? `<p class="small muted" style="margin:var(--sp-3) 0 0">Et ${plural(extra, 'exercice', 'exercices')} d’échauffement ou de retour au calme.</p>` : ''}`;
}
const millMin = (l) => l.items.filter((i) => i.mill).reduce((t, i) => t + i.log.reduce((a, x) => a + (x.sec || 0), 0) / 60, 0);
const asWorkout = () => { const l = L(); const m = Math.max(l.minutes || activeMin(), Math.round(millMin(l))); return { // une durée de tapis corrigée à la main ne dépasse jamais celle de la séance
  id: l.id, kind: 'custom', sessionId: l.sessionId, title: l.name, cat: l.cat, place: l.place, date: l.date, minutes: m, format: m < 15 ? 'mini' : m < 25 ? 'short' : 'full', feeling: l.feeling || null, note: l.note || '', pain: l.pain, ...(l.short ? { short: true } : {}), ...(l.path ? { path: l.path } : {}),
  ex: l.items.filter((i) => i.log.length || i.partial).map((i) => ({ ex: i.ex, name: EX[i.ex]?.name, mode: i.mode, plan: { sets: i.partial ? i.log.length : i.sets, reps: i.reps, kg: i.kg, sec: i.sec, ...(i.cut ? { short: true } : {}) }, sets: i.log, ...(i.mill ? { mill: i.mill } : {}), fb: i.fb || null, from: i.from || null, reason: i.reason || null, ...(i.w ? { w: i.w } : {}) })),
}; };
// Après une séance de parcours : où en est l'étape, sans féliciter une douleur
function pathNote(w) {
  const l = L(); const m = l.path && mine(l.path.id); if (!m || m.stopped || m.finished || m.step !== l.path.step) return '';
  const g = progressOf(l.path.id, [w, ...past]); const t = g.advice ? g.advice.text : g.why ? g.why.replace('La dernière fois, l’objectif était atteint', 'Objectif atteint') : g.ready ? 'Objectif de l’étape atteint. Tu pourras choisir de passer à la suite.' : g.n ? `Objectif atteint ${g.n} fois sur ${g.need}. Encore ${plural(g.need - g.n, 'séance réussie', 'séances réussies')}, un autre jour, et l’étape sera solide.` : 'Cette séance compte, même si l’objectif de l’étape n’est pas encore atteint. Répète-la autant que tu veux.';
  return `<p class="note ${g.advice ? 'coral' : 'sage'}" style="margin-top:var(--sp-4)"><span><b>${esc(PATH[l.path.id].steps[m.step].name)}.</b> ${esc(t)}</span></p>`;
}
// Goûts notés après un exercice : gardés dans les préférences, modifiables dans la fiche
async function saveTastes(items) {
  const all = { ...state.exPrefs }; let n = 0;
  for (const i of items) {
    const f = i.fb || {}; if (!f.like && !f.next) continue; const p = { ...all[i.ex] }; n++;
    if (f.like) { p.liked = f.like === 'oui'; p.meh = f.like === 'non'; } if (f.next) { p.keep = f.next === 'garder'; p.vary = f.next === 'varier'; }
    all[i.ex] = p;
  }
  if (n) await saveExPrefs(all);
}
// Ce qui a changé par rapport au modèle : charges utilisées, remplacements
const template = () => state.sessions.find((s) => s.id === L().sessionId);
const newItems = () => { const t = template(); if (!t) return []; return t.items.map((o) => { const i = L().items.find((x) => x.src === o.uid && x.log.length); if (!i) return o; const kg = i.log[i.log.length - 1].kg ?? null; const { log, src, fb, mill, millIn, from, reason, partial, skipped, rampDone, kgFrom, tplSets, tplSec, cut, varied, ...rest } = i; return { ...rest, sets: tplSets || i.sets, ...(tplSec && i.mode !== 'reps' ? { sec: tplSec } : {}), uid: o.uid, kg: i.mode === 'reps' ? kg : null }; }); };
const changed = () => { const t = template(); return !!t && newItems().some((n, k) => ['ex', 'kg', 'sets', 'reps', 'sec', 'rest'].some((f) => (n[f] ?? null) !== (t.items[k][f] ?? null))); };

function doneView() {
  const w = asWorkout(); const l = L(); const none = !w.ex.some((i) => i.sets.length);
  return `<div class="player plain"><div>${top(1, '')}</div><div class="player-main left"><h1>${none ? 'Rien d’enregistré' : 'Ton bilan'}</h1><p class="muted">${esc(l.name)}</p>${none ? '<p>Aucune série notée pour l’instant.</p>' : `${phrase(...afterEffort({ minutes: w.minutes || 1, pain: l.pain.length > 0, feeling: l.feeling, gap: past[0] ? diffDays(past[0].date, today()) : null, count: past.length + 1 }), { who: true })}${endWins(w, past)}<div style="height:18px"></div>${recap(w, past)}${pathNote(w)}
      <h3 class="mini-h">Ressenti global</h3><div class="segmented">${[[1, 'Dur'], [2, 'Bien'], [3, 'En forme']].map(([v, t]) => `<button data-a="lvFeel" data-v="${v}" aria-pressed="${l.feeling === v}">${t}</button>`).join('')}</div>
      ${l.pain.length ? `<p class="note coral" style="margin-top:var(--sp-4)"><span>Tu as signalé une douleur. Note-la dans <a class="link" href="#/sport/blessures">Blessures</a> pour que les prochaines séances en tiennent compte.</span></p>` : ''}
      <div class="field" style="margin-top:var(--sp-4)"><label for="lv-gnote">Note (facultatif)</label><input id="lv-gnote" class="input" data-c="lvGNote" value="${esc(l.note || '')}"></div>
      ${changed() ? `<label class="row between" style="margin:var(--sp-1) 0 var(--sp-3);gap:var(--sp-3)"><span>Garder ces réglages pour la prochaine fois<br><span class="subtle">Charges utilisées et exercices remplacés</span></span><span class="switch"><input type="checkbox" data-c="lvKeep" ${l.keep ? 'checked' : ''}><span></span></span></label>` : ''}`}</div>
    <div class="player-actions">${none ? '<button class="btn block" data-a="lvDrop">Fermer</button>' : `<button class="btn block" data-a="lvSave">${icon('check')} Enregistrer</button>`}${pendingAfter(l.i) >= 0 ? '<button class="txt-btn" style="justify-content:center" data-a="lvBack">Continuer la séance</button>' : ''}</div></div>`;
}

const finish = async () => { L().phase = 'done'; L().minutes = activeMin(); L().restEnd = null; L().run = null; L().pausedAt = null; await commit(); };
const unpause = () => { const l = L(); if (!l.pausedAt) return; const gap = Date.now() - l.pausedAt; l.pausedMs += gap; if (l.restEnd) l.restEnd += gap; if (l.run?.since) l.run.since += gap; l.pausedAt = null; };

export default {
  title: 'Séance en cours', fullscreen: true,
  async render() {
    if (!L()) return `<div class="player plain"><div>${top(0, '')}</div><div class="player-main" style="align-self:center"><h1>Pas de séance en cours</h1></div><div class="player-actions"><a class="btn block" href="#/sport/mes-seances">Mes séances</a></div></div>`;
    past = await allWorkouts(); const l = L();
    if (l.pausedAt && l.phase !== 'done') return pauseView();
    if (l.phase === 'rest' && !restLeft()) { l.phase = 'work'; l.restEnd = null; prime(); await save(); }
    return { ready: readyView, work: workView, rest: restView, feedback: feedbackView, done: doneView }[l.phase]();
  },
  mount() {
    const l = L(); if (!l) return;
    // App fermée longtemps sans pause : le trou n'est pas compté dans la durée
    if (l.startedAt && !l.pausedAt && !l.run?.since && l.phase !== 'done' && Date.now() - l.lastAt > 600000) { l.pausedMs += Date.now() - l.lastAt; save(); }
    // Durée écoulée pendant que l'app était fermée : on n'invente pas une série réussie
    if (l.run?.since && ran() >= cur().sec + 5) { l.run = { acc: cur().sec, since: null }; save().then(() => app.refresh()); toast('Durée atteinte : confirme avec « Terminé »', 'info'); return; }
    keepAwake(); startTick();
  },
  unmount() { stopTick(); releaseAwake(); if (L()) save(); },
  actions: {
    async lvBegin() { L().startedAt = Date.now(); L().date = today(); beep(); await enterWork(); },
    lvReps(el) { L().now.reps = Math.max(0, L().now.reps + Number(el.dataset.d)); return commit(); },
    lvKg(el) { const d = Number(el.dataset.d); const k = nudge(EX[cur().ex], L().now.kg, d, L().place); L().now.kg = d > 0 ? k ?? L().now.kg : k; return commit(); },
    async lvRun() { const r = L().run; if (r?.since) L().run = { acc: ran(), since: null }; else { beep(); L().run = { acc: r?.acc || 0, since: Date.now() }; } await commit(); },
    async lvDone() { if (cur().mode === 'reps') return logSet(); if (!L().run) { const ok = await confirmSheet({ title: 'Le chrono n’a pas démarré', message: `Noter ${isCardio(EX[cur().ex]) ? `${fmtNum(cur().sec / 60, 1)} min` : `${cur().sec} s`} quand même ?`, confirm: 'Noter', cancel: 'Annuler' }); if (!ok) return; return logSet(cur().sec); } return logSet(Math.min(ran(), cur().sec)); },
    async lvRamp() { const it = cur(); it.rampDone = (it.rampDone || 0) + 1; rest(Math.max(15, Math.min(60, it.rest || 45))); await commit(); },
    async lvNoRamp() { const it = cur(); it.rampDone = it.ramp; await commit(); },
    lvHow() { peek(cur().ex); },
    async lvApply() { const it = cur(); const { patch } = suggest(it, past, L().place) || {}; if (!patch) return; if ('kg' in patch) L().now.kg = patch.kg; Object.assign(it, patch); if (it.repsMax <= it.reps) it.repsMax = null; L().now.reps = it.reps; toast('Appliqué'); await commit(); },
    lvVariant(el) { const down = ['down', 'stop'].includes(suggest(cur(), past, L().place)?.kind); return replaceWith(el.dataset.id, { harder: !down }); },
    async lvFrame(el) { const w = el.dataset.v; const on = !framed(w); frame(w, on); await saveSettings({ [`${w}Up`]: on }); await commit(); },
    lvSet() { return paramSheet(cur(), async (v) => { const it = cur(); const modeChanged = v.mode !== it.mode; Object.assign(it, v); it.sets = Math.max(it.sets, it.log.length + 1); if (modeChanged) L().run = null; L().now = { reps: it.reps, kg: it.kg }; await commit(); }); },
    lvReplace() {
      const l = L(); const it = cur();
      openReplace({ sore: soreZones(), id: it.ex, place: l.place, skip: l.items.filter((i) => !i.skipped).map((i) => i.ex), init: l.pain.some((p) => p.zoneId && loadOf(it.ex)[p.zoneId]) ? { reason: 'douleur', zone: l.pain.find((p) => p.zoneId && loadOf(it.ex)[p.zoneId]).zoneId } : null,
        onPick: replaceWith,
        onDrop: async ({ reason, zone }) => { it.skipped = !it.log.length; it.fb = { diff: null, energy: null, tech: null, pain: reason === 'douleur' ? 'legere' : 'aucune', zone, note: '' }; if (reason === 'douleur') { it.partial = true; it.skipped = false; if (zone) l.pain.push({ zone: BODY_BY[zone].label, zoneId: zone, level: 'léger', exId: it.ex, at: Date.now() }); } else if (it.log.length) it.partial = true; await advance(false); },
        onAll: async (reason, zone) => {
          const todo = l.items.filter((i) => !i.fb && !i.skipped && !i.log.length);
          if (!todo.length) { toast('Plus rien à adapter', 'info'); return; }
          await convertSheet(todo, reason === 'maison' || l.place !== 'salle' ? 'maison' : 'salle', async (rows, place) => {
            const map = new Map(rows.map((r) => [r.from.uid, r])); let kept = 0;
            l.items = l.items.map((i) => { const r = map.get(i.uid); if (!r) return i; if (!r.to) return { ...i, skipped: true }; kept++; return r.tier === 'same' ? i : { ...r.to, uid: uid(), src: i.src, log: [], from: i.from || i.ex, reason: reason || null }; });
            l.place = place; toast('Séance adaptée'); if (cur().skipped) await advance(false); else await enterWork(); return kept;
          }, { reason, sore: [...soreZones(), ...(reason === 'douleur' && zone ? [zone] : [])] });
        } });
    },
    lvSkip() {
      const it = cur(); const more = L().items.filter((i) => !i.fb && !i.skipped).length > 1;
      const s = openSheet({ title: 'Passer', body: `<div class="stack-sm">${more && !it.log.length ? '<button class="btn block" data-a="later">Le faire plus tard</button>' : ''}<button class="btn secondary block" data-a="skip">${it.log.length ? 'Arrêter cet exercice ici' : 'Ne pas le faire aujourd’hui'}</button></div>`, actions: {
        later: async () => { s.close(); const l = L(); const [x] = l.items.splice(l.i, 1); delete x.ss; l.items.push(x); l.i = Math.min(l.i, l.items.length - 1); while (l.items[l.i].fb || l.items[l.i].skipped) l.i = pendingAfter(l.i); await enterWork(); },
        skip: async () => { s.close(); const l = L(); if (it.log.length) { l.phase = 'feedback'; it.fb = { diff: null, energy: null, tech: null, pain: 'aucune', zone: null, note: '' }; l.restEnd = null; l.run = null; await commit(); } else { it.skipped = true; await advance(false); } },
      } });
    },
    lvPlan() {
      const l = L(); const st = (i) => (i.skipped ? 'Passé' : i.fb ? 'Fait' : i.log.length ? `${i.log.length} sur ${i.sets}` : paramText(i));
      const s = openSheet({ title: 'Le plan', body: `<div class="list">${l.items.map((i, k) => { const free = !i.fb && !i.skipped; return `<button class="list-item" data-a="to" data-k="${k}" ${free ? '' : 'disabled'} style="${free ? '' : 'opacity:.55'}"><span class="thumb fg ${ZONES[EX[i.ex].zone].color}">${exo(i.ex)}</span><span class="grow"><span class="nm">${esc(EX[i.ex].name)}</span><br><span class="subtle num">${st(i)}</span></span>${k === l.i ? '<span class="tag coral">En cours</span>' : ''}</button>`; }).join('')}</div>`,
        actions: { to: async (el) => { s.close(); if (l.phase === 'feedback') { toast('Termine d’abord ton retour', 'info'); return; } l.i = Number(el.dataset.k); await enterWork(); } } });
    },
    async lvPause() { const l = L(); if (l.pausedAt) unpause(); else l.pausedAt = Date.now(); await commit(); },
    async lvMore() { L().restEnd += 15000; L().restTotal += 15; await commit(); },
    lvGo() { return enterWork(); },
    async lvUndo() { if (L().phase === 'rest') { const k = L().items.findIndex((x) => x.uid === L().lastUid); if (k >= 0 && L().items[k].log.length) L().i = k; } const it = cur(); const s = it.log.pop(); it.fb = null; L().phase = 'work'; L().restEnd = null; L().run = null; prime(); if (s) L().now = { reps: s.reps ?? it.reps, kg: s.kg ?? null }; await commit(); },
    async lvAdd() { const it = cur(); it.sets = it.log.length + 1; it.fb = null; rest(it.rest || 30); await commit(); },
    lvFb(el) { const f = cur().fb; const { k, v } = el.dataset; f[k] = (k === 'like' || k === 'next') && f[k] === v ? null : v; if (k === 'pain' && v === 'aucune') f.zone = null; return commit(); },
    async lvNext() {
      const f = cur().fb; if (f.pain !== 'aucune' && !f.zone) { toast('Indique où tu as mal', 'info'); return; }
      const r = readMill(cur()); if (r.error) { toast(r.error, 'alert'); return; }
      if (f.pain !== 'aucune') L().pain.push({ zone: BODY_BY[f.zone].label, zoneId: f.zone, level: f.pain === 'importante' ? 'fort' : 'léger', exId: cur().ex, at: Date.now() });
      const j = Chain.toRate(L().items, L().i); if (j >= 0 && Chain.groupOf(L().items, L().i).length > 1) { L().i = j; cur().fb = blankFb(); await commit(); return; }
      await advance();
    },
    lvFeel(el) { L().feeling = Number(el.dataset.v); return commit(); },
    async lvBack() { const l = L(); const j = l.items[l.i].fb || l.items[l.i].skipped ? pendingAfter(l.i) : l.i; l.i = j; await enterWork(); },
    async lvSave() {
      const l = L(); if (l.saving) return; l.saving = true;
      if (l.keep && changed()) await putSession({ ...template(), items: newItems() });
      const back = l.path ? (l.cat === 'calis' ? `sport/calisthenie/figures/${l.path.id}` : `sport/parcours/${l.path.id}`) : l.cat === 'calis' ? 'sport/calisthenie' : 'sport'; await saveTastes(l.items); await addWorkout(asWorkout()); await saveLive(null); toast('Séance enregistrée'); app.go(back);
    },
    async lvDrop() { await saveLive(null); app.go('sport/mes-seances'); },
    lvQuit() {
      const l = L(); if (!l) { app.go('sport'); return; }
      const any = l.items.some((i) => i.log.length);
      if (l.phase === 'ready') { return saveLive(null).then(() => app.go('sport/mes-seances')); }
      const s = openSheet({ title: 'Arrêter ?', body: `<div class="stack-sm"><button class="btn block" data-a="later">Reprendre plus tard</button>${any && l.phase !== 'done' ? '<button class="btn secondary block" data-a="end">Terminer maintenant et voir le bilan</button>' : ''}<button class="btn danger block" data-a="drop">Abandonner sans enregistrer</button></div>`, actions: {
        later: async () => { s.close(); if (!l.pausedAt && l.phase !== 'done') l.pausedAt = Date.now(); await save(); app.go('sport'); },
        end: async () => { s.close(); if (l.phase === 'feedback') { /* retour déjà en cours : gardé tel quel */ } unpause(); await finish(); },
        drop: async () => { if (any && !(await confirmSheet({ title: 'Abandonner la séance ?', message: 'Les séries notées aujourd’hui seront perdues.', confirm: 'Abandonner', danger: true }))) return; s.close(); await saveLive(null); app.go('sport/mes-seances'); },
      } });
    },
  },
  changes: {
    async lvMill(el) { const it = cur(); it.millIn = { ...it.millIn, [el.dataset.k]: el.value }; const r = readMill(it); if (!r.error) { if (r.sec) it.log[0].sec = r.sec; if (r.mill) it.mill = r.mill; else delete it.mill; } await save(); },
    async lvKgIn(el) { const n = Number(el.value.replace(',', '.')); L().now.kg = el.value.trim() && Number.isFinite(n) && n > 0 && n <= 500 ? n : null; await save(); },
    async lvNote(el) { cur().fb.note = el.value; await save(); },
    async lvGNote(el) { L().note = el.value; await save(); },
    async lvKeep(el) { L().keep = el.checked; await save(); },
  },
};
