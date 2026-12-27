// Mes séances : créer, régler, proposer, transformer, organiser en programme.
import { empty } from '../art/blank.js';
import { state, putSession, saveSessions, savePrograms, saveProfile, allWorkouts } from '../core/state.js';
import { DAY_LABELS } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, plural, fmtNum } from '../core/ui.js';
import { figure, exo } from '../art/figure.js';
import { EX, ZONES } from '../data/exercises.js';
import { PLACES, DIFF } from '../data/library.js';
import { WK, buildSession } from '../data/workouts.js';
import { uid } from '../core/db.js';
import { CATS, catLabel, GOALS, propose, convert, minutesOf, paramText, defaults, fits, allowed, whyNot, carryOver, suggest, exHistory, setsText, tiredMuscles, muscles, isLoaded, isAvoided, kgText, shorten, shortTimes, shortMin } from '../core/training.js';
import { ownedKg, pref } from '../core/training.js';
import * as Chain from '../core/chain.js';
import { BLOCKS, blockItems } from '../core/coaching.js';
import { openReplace } from './replace.js';
import { startLive } from './live.js';
import { guidedPath, guidedName } from './player.js';
import { on as runOn, weekCount, GOALS as RUN_GOALS } from '../core/run.js';
import { resumeRun } from './run.js';
import { sessionVideos } from './videos.js';
import { slotSession } from '../core/programday.js';
import { app } from '../app.js';

const find = (id) => state.sessions.find((s) => s.id === id) || slotSession(id); // ou la séance du jour de « Mon programme »
const chip = (a, v, l, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${on}">${l}</button>`;
const seg = (a, o, cur) => `<div class="segmented">${o.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
const placesSeg = (cur) => seg('place', Object.entries(PLACES).map(([k, l]) => [k, l.replace('À la ', '').replace('En ', '').replace(/^./, (c) => c.toUpperCase())]), cur);
const TONES = { cardio: 'sky', mobilite: 'plum', jambes: 'sage', fessiers: 'sage', jambesFessiers: 'sage', bas: 'sage', abdos: 'sun', full: 'sun' };

const guidedBanner = () => (state.guided ? `<a class="resume" href="#/${guidedPath()}"><span class="grow"><b>Séance en cours</b><br>${esc(guidedName())}</span><span class="btn small">${icon('play')} Reprendre</span></a>` : '');
export const liveBanner = () => guidedBanner() + (state.live ? `<a class="resume" href="#/live"><span class="grow"><b>Séance en cours</b><br>${esc(state.live.name)}</span><span class="btn small">${icon('play')} Reprendre</span></a>` : '');

function row(s) {
  const first = s.items.find((i) => EX[i.ex]);
  return `<div class="list-item"><a class="grow row" href="#/sport/modele/${s.id}" style="text-decoration:none"><span class="thumb fg ${TONES[s.cat] || 'coral'}">${first ? figure(first.ex) : icon('dumbbell')}</span>
    <span class="grow"><span class="nm">${esc(s.name)}</span><br><span class="subtle">${PLACES[s.place]}, ${s.items.length ? `${plural(s.items.length, 'exercice', 'exercices')}, ${minutesOf(s.items)} min` : 'à compléter'}</span></span></a>
    <button class="icon-btn ghost ${s.fav ? 'isfav' : ''}" data-a="sesFav" data-id="${s.id}" aria-pressed="${!!s.fav}" aria-label="Favorite">${icon('star')}</button>
    ${s.items.length ? `<button class="icon-btn solid" data-a="sesGo" data-id="${s.id}" aria-label="Commencer ${esc(s.name)}">${icon('play')}</button>` : ''}</div>`;
}

export function sessionsView() {
  const l = [...state.sessions].sort((a, b) => !!b.fav - !!a.fav || (b.updatedAt || 0) - (a.updatedAt || 0));
  return page(banner({ tone: 'peach', back: 'sport', title: 'Mes séances', sub: 'Compose, règle, recommence autant que tu veux.', art: figure('goblet-squat' in EX && allowed(EX['goblet-squat']) ? 'goblet-squat' : 'band-pull-apart', { live: true }) }), `${liveBanner()}${resumeRun()}
    ${kneeOffer()}
    <a class="prog run-prog" href="#/sport/course"><span class="t"><h3>Course à pied</h3><span class="subtle">${runOn(state.run) ? `${esc(RUN_GOALS[state.run.goal])}, semaine ${Math.max(1, state.run.weeks.at(-1).i - state.run.start + 1)} sur ${weekCount(state.run)}` : 'Un programme pour apprendre à courir et progresser'}</span></span>${figure('@run')}</a>
    <div class="split"><div><section class="sec"><div class="stack-sm"><button class="btn block" data-a="sesNew">${icon('plus')} Créer une séance</button><button class="btn secondary block" data-a="sesPropose">${icon('spark')} M’en proposer une</button></div></section>
      ${sec('Mes séances', l.length ? `<div class="list">${l.map(row).join('')}</div>` : empty('Aucune séance pour l’instant. Crée la tienne, ou pars d’une proposition.', { art: 'sentier' }))}</div>
    <div>${sec('Mes programmes', `${state.programs.length ? `<div class="list">${state.programs.map((p) => `<button class="list-item" data-a="progEdit" data-id="${p.id}"><span class="grow"><span class="nm">${esc(p.name)}</span><br><span class="subtle">${p.active ? 'Actif, ' : ''}${DAY_LABELS.filter((d) => find(p.days[d.js])).map((d) => d.label).join(', ') || 'aucun jour choisi'}</span></span>${p.active ? '<span class="tag sage">Actif</span>' : ''}${icon('right', 'chev')}</button>`).join('')}</div>` : empty('Un programme place tes séances dans la semaine. Quand il est actif, il remplace les séances A, B et C sur l’accueil.', { art: 'carnet', row: true })}
      ${state.sessions.length ? `<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="progNew">${icon('calendar')} Créer un programme</button>` : ''}`)}</div></div>`);
}

// Reprend l'ancienne note sur les genoux, seulement si la personne le demande
const kneeOffer = () => (state.profile.kneeNote && !(state.profile.injuries || []).some((i) => i.zone === 'genou') ? `<div class="note coral" style="margin-top:var(--sp-4)">${icon('bandage')}<div><b>Tes genoux.</b> Ton profil contient une note à leur sujet. Veux-tu que les séances les ménagent ?<br><button class="txt-btn" data-a="sesKnee">Oui, les ménager</button></div></div>` : '');

let linking = null; // séance dont on choisit les supersets
export function editorView(id, workouts, dec = null) {
  const s = find(id); if (!s) return sessionsView();
  const tired = tiredMuscles(s.items, workouts); const bad = s.items.filter((i) => EX[i.ex] && !fits(EX[i.ex], s.place));
  return page(banner({ tone: 'peach', back: 'sport/mes-seances', over: `${catLabel(s.cat)}, ${PLACES[s.place].toLowerCase()}`, title: esc(s.name), sub: s.items.length ? `${plural(s.items.length, 'exercice', 'exercices')}, environ ${minutesOf(s.items)} min` : 'Ajoute ton premier exercice.', extra: `<button class="txt-btn" style="color:inherit" data-a="sesInfo" data-id="${id}">${icon('edit')} Modifier</button>` }), `<div class="narrow"><section class="sec">
    ${tired.length ? `<p class="note" style="margin-bottom:var(--sp-4)"><span><b>Récupération.</b> Déjà travaillés il y a moins de 48 h : ${esc(muscles(tired).toLowerCase())}. Attends demain ou réduis les séries.</span></p>` : ''}
    ${bad.length ? `<p class="note coral" style="margin-bottom:var(--sp-4)"><span>${plural(bad.length, 'exercice n’est pas faisable', 'exercices ne sont pas faisables')} ${PLACES[s.place].toLowerCase()} avec ton matériel. <button class="txt-btn" data-a="sesConvert" data-id="${id}" data-v="${s.place}">Adapter</button></span></p>` : ''}
    ${s.items.length ? `<ol class="edit-list">${s.items.map((i, n) => { const e = EX[i.ex]; if (!e) return ''; const no = whyNot(e); return `<li class="${Chain.letter(s.items, n) ? 'in-ss' : ''}">
      <a class="thumb fg ${ZONES[e.zone].color}" href="#/sport/exercice/${e.id}" aria-label="Voir ${esc(e.name)}">${exo(e.id)}</a>
      <button class="grow" data-a="itParams" data-id="${id}" data-u="${i.uid}"><span class="nm">${esc(e.name)}</span><span class="num">${paramText(i)}</span><span class="subtle">${i.mode === 'cardio' ? '' : Chain.linked(s.items, n) ? 'puis le suivant, sans repos' : `repos ${i.rest} s`}${i.ramp ? `, ${plural(i.ramp, 'série', 'séries')} d’échauffement` : ''}${i.note ? `, ${esc(i.note)}` : ''}</span>${no ? `<span class="adapt small">${esc(no)}</span>` : pref(e.id).vary ? '<span class="adapt small">Tu voulais varier cet exercice</span>' : ''}</button>
      <div class="tools"><button class="icon-btn ghost" data-a="itMove" data-id="${id}" data-u="${i.uid}" data-d="-1" ${n ? '' : 'disabled'} aria-label="Monter">${icon('up')}</button><button class="icon-btn ghost" data-a="itMove" data-id="${id}" data-u="${i.uid}" data-d="1" ${n < s.items.length - 1 ? '' : 'disabled'} aria-label="Descendre">${icon('down')}</button>
      <button class="icon-btn ghost" data-a="itReplace" data-id="${id}" data-u="${i.uid}" aria-label="Remplacer ${esc(e.name)}">${icon('refresh')}</button><button class="icon-btn ghost" data-a="itDel" data-id="${id}" data-u="${i.uid}" aria-label="Retirer ${esc(e.name)}">${icon('trash')}</button></div></li>${Chain.linked(s.items, n) ? `<li class="ss-row on"><button class="chip" data-a="itUnlink" data-id="${id}" data-n="${n}" aria-pressed="true">${icon('refresh')}Superset : enchaînés sans repos</button></li>` : linking === id && Chain.canLink(s.items, n) ? `<li class="ss-row"><button class="txt-btn" data-a="itLink" data-id="${id}" data-n="${n}">${icon('plus')} Enchaîner ces deux-là</button></li>` : ''}`; }).join('')}</ol>` : ''}
    <a class="btn secondary block" style="margin-top:var(--sp-4)" href="#/sport/ajouter/${id}">${icon('plus')} Ajouter des exercices</a>
    ${s.items.some((_, n) => Chain.canLink(s.items, n)) ? `<button class="txt-btn" style="margin-top:var(--sp-3)" data-a="sesLink" data-id="${id}" aria-pressed="${linking === id}">${icon('refresh')} ${linking === id ? 'Fermer les supersets' : 'Faire un superset'}</button>${linking === id ? '<p class="hint" style="margin:0">Deux ou trois exercices enchaînés sans repos, puis un repos à la fin du tour. Choisis des muscles différents pour garder de bons gestes.</p>' : ''}<br>` : ''}<button class="txt-btn" style="margin-top:var(--sp-3)" data-a="sesBlock" data-id="${id}">${icon('stretch')} Ajouter un échauffement, du gainage ou des étirements</button></section>
    ${s.items.length ? `<section class="sec"><div class="list"><button class="list-item" data-a="sesConvert" data-id="${id}"><span class="thumb sky">${icon('home')}</span><span class="grow"><span class="nm">Adapter à un autre lieu</span><br><span class="subtle">Mêmes muscles, autre matériel</span></span>${icon('right', 'chev')}</button>
      <button class="list-item" data-a="sesDup" data-id="${id}"><span class="thumb sun">${icon('plus')}</span><span class="grow nm">Dupliquer</span></button>
      <button class="list-item" data-a="sesDel" data-id="${id}"><span class="thumb coral">${icon('trash')}</span><span class="grow nm">Supprimer la séance</span></button></div></section>${dec ? sessionVideos(dec, { id: s.id, name: s.name, custom: true, minutes: minutesOf(s.items) }, s) : ''}
    <div class="dock"><button class="btn block" data-a="sesGo" data-id="${id}">${icon('play')} Commencer</button>${shortTimes(s.items).length ? `<button class="txt-btn dock-alt" data-a="sesShort" data-id="${id}">J’ai moins de temps</button>` : ''}</div>` : `<section class="sec"><button class="txt-btn" data-a="sesDel" data-id="${id}">${icon('trash')} Supprimer la séance</button></section>`}</div>`);
}

// ---------- Feuilles ----------
function infoSheet(cur) {
  const v = { name: '', cat: 'perso', place: 'maison', ...cur }; const keep = () => { v.name = document.getElementById('s-name').value; };
  const body = () => `<div class="field"><label for="s-name">Nom</label><input id="s-name" class="input" value="${esc(v.name)}" placeholder="${v.cat === 'perso' ? 'Ex. ma séance du dimanche' : catLabel(v.cat)}"></div>
    <h3 class="mini-h">Où ?</h3>${placesSeg(v.place)}<h3 class="mini-h">Catégorie</h3><div class="chips wrap">${Object.keys(CATS).map((k) => chip('cat', k, catLabel(k), v.cat === k)).join('')}</div>
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="save">${cur ? 'Enregistrer' : 'Créer'}</button>`;
  const s = openSheet({ title: cur ? 'Modifier la séance' : 'Nouvelle séance', body, actions: {
    place: (el) => { keep(); v.place = el.dataset.v; s.update(body); }, cat: (el) => { keep(); v.cat = el.dataset.v; s.update(body); },
    save: async () => { keep(); const name = v.name.trim() || (v.cat === 'perso' ? 'Ma séance' : catLabel(v.cat)); const rec = await putSession({ id: uid(), items: [], createdAt: Date.now(), ...v, name }); s.close(); if (cur) app.refresh(); else app.go(`sport/ajouter/${rec.id}`); },
  } });
}

export async function proposeSheet(cur = {}) {
  const workouts = await allWorkouts();
  const v = { cat: 'haut', place: state.profile.gym ? 'salle' : 'maison', minutes: 30, goal: (state.profile.sportLevel || 1) === 1 ? 'geste' : 'tonifier', ...cur }; let out = null;
  const body = () => (out ? `<p class="muted">${catLabel(v.cat)}, ${PLACES[v.place].toLowerCase()}, environ ${minutesOf(out.items)} min.</p>
      ${out.items.length ? `<div class="list">${out.items.map((i) => `<div class="list-item"><span class="thumb fg ${ZONES[EX[i.ex].zone].color}">${exo(i.ex)}</span><span class="grow"><span class="nm">${esc(EX[i.ex].name)}</span><br><span class="subtle num">${paramText(i)}${i.rest ? `, repos ${i.rest} s` : ''}</span></span></div>`).join('')}</div>` : empty('Aucun exercice ne convient avec ces critères et tes restrictions.', { art: 'loupe', row: true })}
      ${out.notes.map((n) => `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(n)}</span></p>`).join('')}
      <div class="grid-2" style="margin-top:var(--sp-4)"><button class="btn secondary" data-a="back">Changer</button><button class="btn" data-a="keep" ${out.items.length ? '' : 'disabled'}>Enregistrer</button></div>`
    : `<h3 class="mini-h">Je veux travailler</h3><div class="chips wrap">${Object.keys(CATS).filter((k) => k !== 'perso' && k !== 'calis').map((k) => chip('cat', k, catLabel(k), v.cat === k)).join('')}</div>
      <h3 class="mini-h">Où ?</h3>${placesSeg(v.place)}<h3 class="mini-h">Temps disponible</h3>${seg('min', [15, 30, 45, 60].map((m) => [m, `${m} min`]), v.minutes)}
      ${v.cat === 'cardio' || v.cat === 'mobilite' ? '' : `<h3 class="mini-h">Objectif</h3><div class="chips wrap">${Object.entries(GOALS).map(([k, g]) => chip('goal', k, g.label, v.goal === k)).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">${GOALS[v.goal].hint}</p>`}
      <h3 class="mini-h">Mon niveau</h3>${seg('lvl', [1, 2, 3].map((n) => [n, DIFF[n]]), state.profile.sportLevel || 1)}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="make">Proposer</button>`);
  const set = (k, num) => (el) => { v[k] = num ? Number(el.dataset.v) : el.dataset.v; s.update(body); };
  const s = openSheet({ title: 'Une séance pour toi', body, actions: { cat: set('cat'), place: set('place'), min: set('minutes', 1), goal: set('goal'), lvl: async (el) => { await saveProfile({ sportLevel: Number(el.dataset.v) }); s.update(body); },
    make: () => { out = propose(v, workouts); s.update(body); s.el.scrollTop = 0; }, back: () => { out = null; s.update(body); },
    keep: async () => { const rec = await putSession({ id: uid(), name: `${catLabel(v.cat)}, ${v.minutes} min`, cat: v.cat, place: v.place, goal: v.goal, items: out.items, createdAt: Date.now() }); s.close(); toast('Séance enregistrée'); app.go(`sport/modele/${rec.id}`); } } });
}

const stepRow = (k, l, val, d) => `<div class="row between prow"><span>${l}</span><div class="stepper"><button data-a="st" data-k="${k}" data-d="${-d}" aria-label="${l} : moins">${icon('minus')}</button><span class="val">${val}</span><button data-a="st" data-k="${k}" data-d="${d}" aria-label="${l} : plus">${icon('plus')}</button></div></div>`;

export async function paramSheet(item, onSave) {
  const e = EX[item.ex]; const v = { ...item }; const workouts = await allWorkouts(); const hist = exHistory(item.ex, workouts); const cardio = v.mode === 'cardio';
  const keep = () => { const k = document.getElementById('p-kg'); if (k) { const n = Number(k.value.replace(',', '.')); v.kg = k.value.trim() && Number.isFinite(n) && n > 0 && n <= 500 ? n : null; } v.note = document.getElementById('p-note').value; };
  const body = () => { const sg = hist.length ? suggest(v, workouts) : null; return `
    ${cardio || e.kind === 'cardio' ? '' : seg('mode', [['reps', 'Répétitions'], ['time', 'Durée']], v.mode)}
    ${cardio ? '' : stepRow('sets', 'Séries', v.sets, 1)}
    ${v.mode === 'reps' ? `${stepRow('reps', 'Répétitions', v.reps, 1)}${stepRow('repsMax', 'Jusqu’à', v.repsMax > v.reps ? v.repsMax : '—', 1)}` : cardio ? stepRow('sec', 'Durée', `${fmtNum(v.sec / 60, 1)} min`, 60) : stepRow('sec', 'Durée', `${v.sec} s`, 5)}
    ${v.mode === 'reps' ? `<div class="row between prow"><label for="p-kg">Charge${e.gear.includes('haltères') ? ' (par haltère)' : ''}</label><span class="row" style="gap:var(--sp-2)"><input id="p-kg" class="input" style="width:104px;text-align:right" inputmode="decimal" value="${v.kg == null ? '' : String(v.kg).replace('.', ',')}" placeholder="${isLoaded(e) ? 'À choisir' : 'Sans'}"> kg</span></div>` : ''}
    ${v.sets > 1 ? stepRow('rest', 'Repos entre séries', `${v.rest} s`, 5) : ''}${stepRow('restNext', 'Repos après l’exercice', `${v.restNext} s`, 15)}
    ${v.mode === 'reps' && isLoaded(e) && !v.w ? `${stepRow('ramp', 'Séries d’échauffement', v.ramp || 0, 1)}<p class="hint" style="margin:var(--sp-1) 0 var(--sp-2)">Quelques répétitions plus légères avant la première série. Elles ne comptent pas dans ton bilan.</p>` : ''}
    ${hist.length ? `<p class="note sage" style="margin:var(--sp-4) 0"><span><b>La dernière fois :</b> ${esc(setsText(hist[0]))}. ${esc(sg.text)} ${esc(sg.why)}${sg.patch && Object.keys(sg.patch).some((k) => sg.patch[k] !== v[k]) ? '<br><button class="txt-btn" data-a="apply">Appliquer</button>' : ''}</span></p>` : v.mode === 'reps' && isLoaded(e) ? `<p class="hint" style="margin:var(--sp-3) 0">Pas de charge conseillée sans séance précédente. Commence léger : tu dois pouvoir faire 4 à 5 répétitions de plus.${e.gear.includes('haltères') && ownedKg().length ? ` Tes haltères à la maison : ${ownedKg().map(kgText).join(', ')}.` : ''}</p>` : ''}
    <div class="field" style="margin-top:var(--sp-4)"><label for="p-note">Note</label><input id="p-note" class="input" value="${esc(v.note || '')}" placeholder="Ex. siège au cran 4"></div>
    <button class="btn block" data-a="save">Enregistrer</button>`; };
  const LIM = { sets: [1, 10], reps: [1, 50], repsMax: [1, 60], ramp: [0, 3], rest: [0, 300], restNext: [0, 600], sec: cardio ? [60, 7200] : [5, 600] };
  const s = openSheet({ title: esc(e.name), body, actions: {
    st: (el) => { keep(); const { k } = el.dataset; const d = Number(el.dataset.d); const base = k === 'repsMax' ? Math.max(v.repsMax || 0, v.reps) : v[k]; v[k] = Math.max(LIM[k][0], Math.min(LIM[k][1], (base || 0) + d)); if (v.repsMax <= v.reps) v.repsMax = null; s.update(body); },
    mode: (el) => { keep(); v.mode = el.dataset.v; if (v.mode === 'time') { v.sec ||= 30; v.kg = null; } else { v.reps ||= 10; } s.update(body); },
    apply: () => { keep(); Object.assign(v, suggest(v, workouts).patch); if (v.repsMax <= v.reps) v.repsMax = null; s.update(body); },
    save: async () => { keep(); s.close(); await onSave(v); },
  } });
}

// Transformation pour un autre lieu : aperçu, puis copie ou remplacement
export async function convertSheet(items, place0, onApply, { reason = null, copy = false, sore = [] } = {}) {
  const workouts = await allWorkouts(); let place = place0; const T = { same: ['Inchangé', ''], equiv: ['Équivalent', 'sage'], proche: ['Proche', 'sun'], none: ['Sans équivalent', 'coral'] };
  let rows; const calc = () => { rows = convert(items, place, workouts, reason, sore); }; calc();
  const body = () => { const keep = rows.filter((r) => r.to).length; return `<p class="muted">Chaque exercice est remplacé par un mouvement qui travaille les mêmes muscles.</p>${placesSeg(place)}
    <div class="list" style="margin-top:var(--sp-3)">${rows.map((r) => `<div class="list-item">${r.to ? `<span class="thumb fg ${ZONES[EX[r.to.ex].zone].color}">${exo(r.to.ex)}</span>` : `<span class="thumb coral">${icon('x')}</span>`}<span class="grow">${r.tier === 'same' ? '' : `<span class="subtle">${esc(EX[r.from.ex].name)}</span><br>`}<span class="nm">${r.to ? esc(EX[r.to.ex].name) : 'Retiré : aucun mouvement équivalent'}</span>${r.to && r.tier !== 'same' ? `<br><span class="subtle num">${paramText(r.to)}${isLoaded(EX[r.to.ex]) && !r.to.kg && r.to.mode === 'reps' ? ', charge à choisir' : ''}</span>` : ''}</span><span class="tag ${T[r.tier][1]}">${T[r.tier][0]}</span></div>`).join('')}</div>
    <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="apply" ${keep ? '' : 'disabled'}>${copy ? 'Créer une copie adaptée' : 'Adapter la séance'}</button>${copy ? `<button class="btn secondary block" data-a="over" ${keep ? '' : 'disabled'}>Remplacer l’original</button>` : ''}</div>`; };
  const s = openSheet({ title: 'Adapter la séance', wide: true, body, actions: { place: (el) => { place = el.dataset.v; calc(); s.update(body); }, apply: async () => { s.close(); await onApply(rows, place, copy); }, over: async () => { s.close(); await onApply(rows, place, false); } } });
}

function programSheet(cur) {
  const v = cur ? { ...cur, days: { ...cur.days } } : { id: uid(), name: '', days: {}, active: true }; const keep = () => { v.name = document.getElementById('g-name').value; document.querySelectorAll('.sheet [data-day]').forEach((x) => { if (x.value) v.days[x.dataset.day] = x.value; else delete v.days[x.dataset.day]; }); };
  const body = () => `<div class="field"><label for="g-name">Nom</label><input id="g-name" class="input" value="${esc(v.name)}" placeholder="Ex. trois jours par semaine"></div>
    ${DAY_LABELS.map((d) => `<div class="row between prow"><label for="g-${d.js}">${d.label}</label><select id="g-${d.js}" class="input" style="width:68%" data-day="${d.js}"><option value="">Repos</option>${state.sessions.map((x) => `<option value="${x.id}" ${v.days[d.js] === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`).join('')}
    <div class="row between prow"><span>Programme actif<br><span class="subtle">Affiché sur l’accueil à la place de A, B, C</span></span><button class="chip" data-a="act" aria-pressed="${v.active}">${v.active ? 'Oui' : 'Non'}</button></div>
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="save">Enregistrer</button>${cur ? `<button class="txt-btn" style="margin-top:var(--sp-2)" data-a="del">${icon('trash')} Supprimer le programme</button>` : ''}`;
  const s = openSheet({ title: cur ? 'Mon programme' : 'Nouveau programme', body, actions: { act: () => { keep(); v.active = !v.active; s.update(body); },
    save: async () => { keep(); v.name = v.name.trim() || 'Mon programme'; const rest = state.programs.filter((p) => p.id !== v.id).map((p) => (v.active ? { ...p, active: false } : p)); await savePrograms([...rest, v]); s.close(); toast('Programme enregistré'); app.refresh(); },
    del: async () => { if (!(await confirmSheet({ title: 'Supprimer ce programme ?', message: 'Tes séances sont conservées.', confirm: 'Supprimer', danger: true }))) return; await savePrograms(state.programs.filter((p) => p.id !== v.id)); s.close(); app.refresh(); } } });
}

// « J'ai moins de temps » : aperçu de la version courte, puis départ. Le modèle reste tel quel.
export function shortSheet(id, wanted = null) {
  const s = find(id); const times = s ? shortTimes(s.items) : []; if (!times.length) return false;
  let min = wanted ? [...times].reverse().find((m) => m <= wanted) || times[0] : times.includes(20) ? 20 : times.at(-1); let r;
  const body = () => { r = shorten(s.items, min, s.cat); return `${seg('min', times.map((m) => [m, `${m} min`]), min)}
    ${r.items.length ? `<div class="list" style="margin-top:var(--sp-3)">${r.items.map((i) => `<div class="list-item"><span class="thumb fg ${ZONES[EX[i.ex].zone].color}">${exo(i.ex)}</span><span class="grow"><span class="nm">${esc(EX[i.ex].name)}</span><br><span class="subtle num">${paramText(i)}${i.cut ? ` <span class="adapt">${i.mode === 'cardio' ? `au lieu de ${fmtNum(i.tplSec / 60, 1)} min` : `au lieu de ${plural(i.tplSets, 'série', 'séries')}`}</span>` : ''}</span></span></div>`).join('')}</div>` : empty('Aucun exercice ne tient dans ce temps. Essaie un peu plus long, ou une marche.', { art: 'loupe', row: true })}
    ${r.left.length ? `<p class="small muted" style="margin:var(--sp-3) 0 0">Pour une autre fois : ${esc(r.left.map((i) => EX[i.ex].name.toLowerCase()).join(', '))}.</p>` : ''}
    <p class="hint" style="margin:var(--sp-3) 0 0">Mêmes charges et mêmes repos, environ ${shortMin(r.items)} min sans l’échauffement. Ta séance d’origine ne change pas.</p>
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="start" ${r.items.length ? '' : 'disabled'}>${icon('play')} Commencer</button>`; };
  const sh = openSheet({ title: 'J’ai moins de temps', body, actions: { min: (el) => { min = Number(el.dataset.v); sh.update(body); }, start: async () => { sh.close(); await startLive({ ...s, items: r.items }, { short: min }); } } });
  return true;
}

const upd = async (id, fn) => { const s = find(id); await putSession({ ...s, items: fn([...s.items]) }); app.refresh(); };

// Blocs complémentaires : choisis selon la séance, puis modifiables comme le reste
async function blockSheet(id) {
  const workouts = await allWorkouts(); const s = find(id);
  const l = Object.entries(BLOCKS).map(([k, b]) => [k, b, blockItems(k, s, workouts)]);
  const sh = openSheet({ title: 'Ajouter un bloc', body: `<div class="list">${l.map(([k, b, items]) => `<button class="list-item" data-a="add" data-v="${k}" ${items.length ? '' : 'disabled'}><span class="grow"><span class="nm">${b.name}</span><br><span class="subtle">${items.length ? esc(items.map((i) => EX[i.ex].name.toLowerCase()).join(', ')) : 'Rien à ajouter ici'}</span></span>${icon('plus')}</button>`).join('')}</div>`,
    actions: { add: async (el) => { const [, b, items] = l.find((x) => x[0] === el.dataset.v); sh.close(); await upd(id, (cur) => (b.first ? [...items, ...cur] : [...cur, ...items])); toast('Bloc ajouté'); } } });
}

export const sessionActions = {
  sesBlock: (el) => blockSheet(el.dataset.id),
  sesLink(el) { linking = linking === el.dataset.id ? null : el.dataset.id; app.refresh(); },
  sesNew() { infoSheet(); },
  sesInfo(el) { infoSheet(find(el.dataset.id)); },
  sesPropose() { return proposeSheet(); },
  async sesFav(el) { const s = find(el.dataset.id); await saveSessions(state.sessions.map((x) => (x.id === s.id ? { ...s, fav: !s.fav } : x))); app.refresh(); },
  async sesGo(el) { await startLive(find(el.dataset.id)); },
  sesShort(el) { shortSheet(el.dataset.id); },
  async sesDup(el) { const s = find(el.dataset.id); const rec = await putSession({ ...s, id: uid(), name: `${s.name} (copie)`, fav: false, createdAt: Date.now(), items: s.items.map((i) => ({ ...i, uid: uid() })) }); toast('Séance dupliquée'); app.go(`sport/modele/${rec.id}`); },
  async sesDel(el) {
    if (!(await confirmSheet({ title: 'Supprimer cette séance ?', message: 'Les entraînements déjà faits restent dans ton historique.', confirm: 'Supprimer', danger: true }))) return;
    const { id } = el.dataset; await saveSessions(state.sessions.filter((s) => s.id !== id));
    await savePrograms(state.programs.map((p) => ({ ...p, days: Object.fromEntries(Object.entries(p.days).filter(([, v]) => v !== id)) }))); app.go('sport/mes-seances');
  },
  async sesConvert(el) {
    const s = find(el.dataset.id); const to = el.dataset.v || (s.place === 'salle' ? 'maison' : 'salle');
    await convertSheet(s.items, to, async (rows, place, copy) => { const items = rows.filter((r) => r.to).map((r) => (copy ? { ...r.to, uid: uid() } : r.to)); const rec = await putSession(copy ? { ...s, id: uid(), fav: false, name: `${s.name}, ${PLACES[place].toLowerCase()}`, place, items, createdAt: Date.now() } : { ...s, place, items }); toast('Séance adaptée'); if (copy) app.go(`sport/modele/${rec.id}`); else app.refresh(); }, { copy: !el.dataset.v });
  },
  async sesKnee() { await saveProfile({ injuries: [...(state.profile.injuries || []), { id: uid(), zone: 'genou', side: '', level: 'menager', note: state.profile.kneeNote, active: true }] }); toast('Genoux ménagés dans les séances'); app.refresh(); },
  // copie d'une séance A, B ou C
  async sesFromWk(el) {
    const w = WK[el.dataset.id]; const steps = buildSession(w, 'full', { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided }); const seen = new Map();
    steps.forEach((s) => { const k = `${s.block}-${s.exId}`; if (!seen.has(k)) { const d = defaults(s.exId); seen.set(k, { ...d, sets: s.rounds, ...(d.mode === 'reps' ? { reps: s.target, repsMax: null } : { sec: s.target }) }); } });
    const rec = await putSession({ id: uid(), name: `${w.name}, ma version`, cat: 'perso', place: 'maison', items: [...seen.values()], createdAt: Date.now() }); toast('Copiée dans Mes séances'); app.go(`sport/modele/${rec.id}`);
  },
  itLink(el) { const { id, n } = el.dataset; return upd(id, (l) => Chain.link(l, Number(n), uid())); },
  itUnlink(el) { const { id, n } = el.dataset; return upd(id, (l) => Chain.unlink(l, Number(n), uid())); },
  itMove(el) { const { id, u, d } = el.dataset; return upd(id, (l) => { const i = l.findIndex((x) => x.uid === u); const j = i + Number(d); if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; return Chain.clean(l, uid()); }); },
  itDel(el) { const { id, u } = el.dataset; toast('Exercice retiré'); return upd(id, (l) => Chain.clean(l.filter((x) => x.uid !== u), uid())); },
  itParams(el) { const { id, u } = el.dataset; return paramSheet(find(id).items.find((i) => i.uid === u), (v) => upd(id, (l) => l.map((x) => (x.uid === u ? v : x)))); },
  async itReplace(el) {
    const { id, u } = el.dataset; const s = find(id); const it = s.items.find((i) => i.uid === u); const workouts = await allWorkouts();
    openReplace({ id: it.ex, place: s.place, skip: s.items.map((i) => i.ex), onPick: (nid, { reason }) => { toast('Exercice remplacé'); return upd(id, (l) => l.map((x) => (x.uid === u ? carryOver(x, nid, workouts, reason) : x))); } });
  },
  progNew() { programSheet(); },
  progEdit(el) { programSheet(state.programs.find((p) => p.id === el.dataset.id)); },
};
export { kgText };
