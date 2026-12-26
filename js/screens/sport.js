// Espace Sport : semaine, programmes, détail de séance, exercices, activités, historique.
import { empty } from '../art/blank.js';
import { state, allWorkouts, deleteWorkout } from '../core/state.js';
import { today, shortDate, monthName } from '../core/dates.js';
import { icon, ACT_ICONS } from '../core/icons.js';
import { banner, page, sec, dash, cell, hub } from '../core/layout.js';
import { figure, exo } from '../art/figure.js';
import { weekStrip } from './home.js';
import { esc, toast, confirmSheet, plural } from '../core/ui.js';
import { plannedWorkout, workoutsOn, lastWorkoutGap } from '../core/stats.js';
import { WORKOUTS, WK, FORMATS, ACT, buildSession, estimateMinutes } from '../data/workouts.js';
import { EX, ZONES, targetLabel } from '../data/exercises.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import { injuriesView, injuryActions, injuryChanges } from './injuries.js';
import { isAvoided } from '../core/training.js';
import { libraryView, exerciseView, libActions, libChanges } from './library.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { sessionsView, editorView, shortSheet, sessionActions, liveBanner } from './sessions.js';
import { recap } from './live.js';
import { resumeOuting } from './sortie.js';
import { walkHub, walkActions, walkChanges } from './walk.js';
import { calisView, calisActions, calisChanges, calisNow } from './calis.js';
import { pathsView, pathView, pathActions, dedSheet } from './paths.js';
import { wkLevel, setLevel, levelAdvice, active, mine } from '../core/coaching.js';
import { PATH } from '../data/paths.js';
import { musclesSec, reportActions } from './report.js';
import { activityForm, distanceActions, distanceChanges } from './distance.js';
import { runView, runActions, runChanges, syncRun, plannedRun, resumeRun } from './run.js';
import { perfText } from '../core/distance.js';
import { videosView, videoActions, videoChanges, sessionVideos } from './videos.js';
import { coachNow } from '../core/coachday.js';
import { prog } from '../core/programday.js';
import { app } from '../app.js';

let ui = { format: 'full', energy: null, hist: 'all' };
let cache = { workouts: [] };

const COVER = { A: 'biceps-curl', B: 'side-plank', C: 'shadow-box' };
const FEEL = ['', 'dur', 'bien', 'en forme'];

const hurt = () => activeInjuries(state.profile.injuries);
const injuryNote = () => (hurt().length ? `<p class="note" style="margin-top:var(--sp-4)">${icon('bandage')}<span><b>Séance adaptée</b> pour : ${esc(hurt().map(injuryName).join(', ').toLowerCase())}. <a class="link" href="#/sport/blessures">Modifier</a></span></p>` : '');

function workoutCard(w, workouts) {
  const lvl = wkLevel(w.id);
  const est = estimateMinutes(buildSession(w, 'full', { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: lvl }));
  return `<a class="prog ${w.color}" href="#/sport/seance/${w.id}"><span class="t"><span class="eyebrow num">Séance ${w.id}, ${est} min</span>
    <h3>${esc(w.name)}</h3><span class="subtle">Niveau ${lvl + 1} sur 5</span></span>${figure(COVER[w.id])}</a>`;
}

function historyItem(w) {
  const isAct = w.kind === 'activity';
  const meta = isAct ? ACT[w.activity] : WK[w.workoutId];
  const pains = (w.pain || []).length;
  return `<div class="list-item">
    ${isAct ? `<div class="thumb fg sky">${icon(ACT_ICONS[w.activity] || 'spark')}</div>` : `<div class="thumb fg ${meta?.color || 'coral'}">${figure(w.ex?.[0]?.ex || COVER[w.workoutId] || 'march')}</div>`}
    <div class="grow">
      <div class="nm">${w.ex ? `<a href="#/sport/bilan/${w.id}">` : isAct ? `<button class="nm-btn" data-a="actOpen" data-id="${w.id}">` : ''}${esc(w.title || meta?.name || meta?.label || 'Séance')}${w.ex ? '</a>' : isAct ? '</button>' : ''}</div>
      <div class="subtle">${esc(shortDate(w.date))}, ${w.minutes || '—'} min${perfText(w) ? `, ${perfText(w)}` : ''}${w.kind === 'workout' && FORMATS[w.format] ? `, ${FORMATS[w.format].label.toLowerCase()}` : ''}${w.feeling ? `, ressenti : ${FEEL[w.feeling]}` : ''}</div>
      ${pains ? `<div class="small" style="font-weight:600;margin-top:2px">${plural(pains, 'inconfort signalé', 'inconforts signalés')}</div>` : ''}
    </div>
    <button class="icon-btn ghost" data-a="delWorkout" data-id="${w.id}" aria-label="Supprimer">${icon('trash')}</button>
  </div>`;
}

// ---------------- Vues ----------------

async function overview() {
  const workouts = cache.workouts;
  const t = today();
  const planned = plannedWorkout(t, state.profile);
  const gap = lastWorkoutGap(workouts); const off = paused('seances');
  const learning = active().find((x) => !mine(x).finished && PATH[x].group !== 'calis') || null;
  const runToday = plannedRun(t, workouts); const runLeft = runToday && !runToday.done;
  const free = !planned || workoutsOn(t, workouts).length;
  const sub = !off && runLeft ? `Aujourd’hui, course : ${esc(runToday.s.name.toLowerCase())}.` : off ? 'Ton programme est en pause.' : planned?.custom ? (free ? 'La séance du jour est faite.' : `Aujourd’hui : ${esc(planned.name)}.`) : planned && !workoutsOn(t, workouts).length ? `Aujourd’hui, séance ${planned.id} : ${esc(planned.name.charAt(0).toLowerCase() + planned.name.slice(1))}.` : free && planned ? 'La séance du jour est faite.' : 'Pas de séance prévue aujourd’hui.';
  return page(banner({ tone: 'peach', title: 'Bouger', sub, art: figure(planned ? (planned.custom ? planned.session.items[0]?.ex || 'arm-circles' : COVER[planned.id]) : 'arm-circles', { live: true }) }), `
    ${resumeOuting('course')}${liveBanner()}${resumeRun()}${pauseNote(['seances', 'activite'], 'Rien n’est attendu côté sport. Tout reste accessible si tu en as envie.')}
    ${dash(cell(6, 6, `<a class="prog sun mine" href="#/sport/mes-seances"><span class="t"><h3>Mes séances</h3><span class="subtle">${state.sessions.length ? plural(state.sessions.length, 'séance créée', 'séances créées') : 'Crée les tiennes, à la maison ou en salle'}</span></span>${figure('biceps-curl')}</a>`, 6),
    cell(6, 6, `<a class="prog sage mine" href="#/sport/parcours${learning ? `/${learning}` : ''}"><span class="t"><h3>${learning ? esc(PATH[learning].name) : 'Apprendre'}</h3><span class="subtle">${learning ? `Étape ${mine(learning).step + 1} sur ${PATH[learning].steps.length} : ${esc(PATH[learning].steps[mine(learning).step].name.toLowerCase())}` : 'Pompes, tractions, souplesse, équilibre : pas à pas'}</span></span>${figure(learning ? PATH[learning].steps[mine(learning).step].ex : 'knee-pushup')}</a>`, 6),
    cell(12, 12, `<a class="sec prog-in" style="margin-top:0" href="#/programme${prog() ? '/semaine' : ''}"><span class="thumb coral">${icon('target')}</span><span class="grow"><b>Mon programme</b><span class="subtle">${prog() ? 'Tes séances de la semaine, étape par étape' : 'Un plan complet à partir de ton but'}</span></span>${icon('right', 'chev')}</a>`),
    cell(5, 12, [sec('Ma semaine', weekStrip(workouts), { link: `<a class="link" href="#/${prog() ? 'programme/semaine' : 'coach/semaine'}">Détail et conseils</a>` }), `${gap != null && gap >= 7 && !off ? `<p class="note coral"><span>Ta dernière séance date d’il y a ${gap} jours. Pas de rattrapage : la version minimale suffit pour reprendre.</span></p>` : ''}`,
      sec('Raccourcis', hub([
      ['parcours', 'route', 'sage', 'Mes parcours', 'GPS, cartes et trajets'],
      ['sport/course', 'sport', 'coral', 'Courir', runLeft ? `Aujourd’hui : ${esc(runToday.s.name.toLowerCase())}` : 'Programme, VMA, allures'],
      ['sport/calisthenie', 'arm', 'coral', 'Calisthénie', calisNow()],
      ['sport/videos', 'play', 'plum', 'Vidéos', 'Pilates, yoga, cardio à suivre'],
      ['sport/marche', 'walk', 'coral', 'Marcher', state.walk?.startedAt ? 'Une marche est en cours' : 'Guidée, tranquille ou libre'],
      ['sport/activite/tapis', 'sport', 'sun', 'Tapis à la salle', 'Marche ou course, plat ou incliné'],
      ['sport/activite', 'edit', 'sky', 'Noter une activité', 'Durée, distance, intensité'],
      ['sport/exercices', 'stretch', 'sun', 'Exercices', `${Object.values(EX).filter((e) => !e.custom).length} mouvements animés`],
      ['sport/parcours', 'target', 'sage', 'Apprendre', 'Pas à pas, et séances dédiées'],
      ['sport/blessures', 'bandage', 'coral', 'Blessures', hurt().length ? `Adapté : ${esc(hurt().map(injuryName).join(', ').toLowerCase())}` : 'Les exercices s’adaptent'],
      ['sport/historique', 'history', 'plum', 'Historique', plural(workouts.length, 'séance ou activité', 'séances et activités')],
    ]))]),
    cell(7, 12, musclesSec(workouts)),
    cell(12, 12, sec('Séances guidées', `<div class="progs">${WORKOUTS.map((w) => workoutCard(w, workouts)).join('')}</div>
      <p class="hint" style="margin:var(--sp-3) 0 0">${prog() ? '« Mon programme » organise ta semaine : ces séances restent disponibles quand tu veux.' : state.programs.some((p) => p.active) ? 'Ton programme personnel est actif : ces séances restent disponibles quand tu veux.' : 'Les séances s’enchaînent A, B puis C sur tes jours prévus.'} Le niveau ne monte que si tu l’acceptes.</p>`)),
    cell(12, 12, sec('Dernières séances', workouts.length ? `<div class="list">${workouts.slice(0, 4).map(historyItem).join('')}</div>` : empty('Tes séances et activités s’afficheront ici.', { art: 'sentier', link: ['sport/activite', 'Noter une activité'] }), { link: workouts.length ? '<a class="link" href="#/sport/historique">Historique</a>' : '' })))}`);
}

async function workoutDetail(id) {
  const w = WK[id];
  if (!w) return overview();
  const n = cache.workouts.filter((x) => x.workoutId === id).length;
  const lvl = wkLevel(id); const adv = levelAdvice(id, cache.workouts);
  const steps = buildSession(w, ui.format, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: lvl });
  const est = (f) => estimateMinutes(buildSession(w, f, { equipment: state.profile.equipment, injuries: state.profile.injuries, avoid: isAvoided, level: lvl }));
  // regroupe par bloc pour l'affichage
  const blocks = [];
  for (const st of steps) {
    let b = blocks.find((x) => x.label === st.block);
    if (!b) { b = { label: st.block, rounds: st.rounds, items: [] }; blocks.push(b); }
    if (!b.items.find((i) => i.exId === st.exId)) b.items.push(st);
  }
  const energyHint = ui.energy === 'low' ? 'La séance minimale suffit, elle garde le fil.'
    : ui.energy === 'mid' ? 'La séance courte est un bon compromis.'
    : ui.energy === 'high' ? 'Tu peux partir sur la séance complète.' : '';
  return page(banner({ tone: { coral: 'peach', plum: 'butter', sage: 'sage' }[w.color], back: 'sport', over: `Séance ${w.id}, niveau ${lvl + 1}${n ? `, faite ${n} fois` : ''}`, title: esc(w.name), sub: esc(w.tagline), art: figure(COVER[w.id], { live: true }) }), `
    <div class="split"><section class="sec">
      <h3 style="margin-bottom:var(--sp-3)">Ton énergie maintenant</h3>
      <div class="segmented">${[['low', 'Basse'], ['mid', 'Moyenne'], ['high', 'Bonne']].map(([k, l]) => `<button data-a="energy" data-v="${k}" aria-pressed="${ui.energy === k}">${l}</button>`).join('')}</div>
      ${energyHint ? `<p class="small muted" style="margin:var(--sp-3) 0 0">${energyHint}</p>` : ''}
      <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Durée</h3>
      <div class="dur">${Object.values(FORMATS).map((f) => `<button data-a="format" data-v="${f.key}" aria-pressed="${ui.format === f.key}"><b>${est(f.key)}<small> min</small></b>${f.label}</button>`).join('')}</div>
      <button class="btn block" data-a="go" data-w="${w.id}">${icon('play')} Commencer</button>
      <button class="txt-btn" data-a="sesFromWk" data-id="${w.id}">${icon('edit')} Copier et personnaliser</button>
      ${injuryNote()}
      ${adv ? `<div class="note ${adv.kind === 'up' ? 'sage' : 'coral'}" style="margin-top:var(--sp-4)"><div>${esc(adv.text)}<br><button class="btn small secondary" style="margin-top:var(--sp-3)" data-a="wkLevel" data-w="${w.id}" data-d="${adv.kind === 'up' ? 1 : -1}">Passer au niveau ${lvl + 1 + (adv.kind === 'up' ? 1 : -1)}</button></div></div>` : ''}
      <div class="row between" style="margin-top:var(--sp-4)"><span>Niveau de la séance<br><span class="subtle">Tu peux le changer quand tu veux</span></span><div class="stepper"><button data-a="wkLevel" data-w="${w.id}" data-d="-1" ${lvl ? '' : 'disabled'} aria-label="Niveau plus doux">${icon('minus')}</button><span class="val">${lvl + 1}</span><button data-a="wkLevel" data-w="${w.id}" data-d="1" ${lvl < 4 ? '' : 'disabled'} aria-label="Niveau plus exigeant">${icon('plus')}</button></div></div></section>
    <div>${blocks.map((b) => sec(esc(b.label), `<div class="list">${b.items.map((st) => { const ex = EX[st.exId]; return `
      <a class="list-item" href="#/sport/exercice/${ex.id}"><span class="thumb fg ${ZONES[ex.zone].color}">${exo(ex.id)}</span>
        <span class="grow"><span class="nm">${esc(ex.name)}</span><br><span class="subtle">${ZONES[ex.zone].label}${st.light ? ', <span class="adapt">allégé</span>' : st.instead ? `, <span class="adapt">remplace ${esc(EX[st.instead].name.toLowerCase())}</span>` : ''}</span></span>
        <span class="num" style="font-weight:600;white-space:nowrap">${targetLabel(ex, st.target)}</span></a>`; }).join('')}</div>`, { link: b.rounds > 1 ? `<span class="subtle">${b.rounds} tours</span>` : '' })).join('')}</div></div>${sessionVideos(await coachNow({ workouts: cache.workouts }), { id: w.id, name: w.name, custom: false, minutes: est(ui.format) })}`);
}

function historyView() {
  const all = cache.workouts; const kinds = [...new Set(all.map((w) => (w.kind === 'activity' ? w.activity : 'seance')))]; if (!kinds.includes(ui.hist)) ui.hist = 'all';
  const ws = ui.hist === 'all' ? all : all.filter((w) => (w.kind === 'activity' ? w.activity : 'seance') === ui.hist); const months = {};
  const chips = kinds.length > 1 ? `<div class="chips" style="margin-top:var(--sp-3)">${['all', ...kinds].map((k) => `<button class="chip" data-a="histPick" data-v="${k}" aria-pressed="${ui.hist === k}">${k === 'all' ? 'Tout' : k === 'seance' ? 'Séances' : ACT[k]?.label || 'Autre'}</button>`).join('')}</div>` : '';
  ws.forEach((w) => { (months[w.date.slice(0, 7)] ||= []).push(w); });
  return page(banner({ tone: 'peach', back: 'sport', title: 'Historique', sub: ws.length ? plural(ws.length, 'séance ou activité', 'séances et activités') : '' }), `<div class="narrow">${chips}
    ${ws.length ? Object.entries(months).map(([m, list]) => sec(monthName(m), `<div class="list">${list.map((w) => `<div>${historyItem(w)}${painDetails(w)}</div>`).join('')}</div>`)).join('')
      : `<section class="sec">${empty(`Rien pour l’instant. Tes séances apparaîtront ici.`, { art: 'sentier', link: ['sport', 'Choisir une séance'] })}</section>`}</div>`);
}

function painDetails(w) {
  if (!w.pain?.length) return '';
  return `<div class="small muted" style="padding:0 0 var(--sp-3) 90px">${w.pain.map((p) =>
    `${esc(p.zone)} (${esc(p.level)})${p.exId && EX[p.exId] ? ` pendant « ${esc(EX[p.exId].name)} »` : ''}`).join('<br>')}</div>`;
}

function recapView(id) {
  const w = cache.workouts.find((x) => x.id === id); if (!w?.ex) return historyView();
  const older = cache.workouts.filter((x) => x.date < w.date || (x.date === w.date && x.createdAt < w.createdAt));
  return page(banner({ tone: 'peach', back: 'sport/historique', over: esc(shortDate(w.date)), title: esc(w.title) }), `<div class="narrow"><section class="sec">${recap(w, older)}${w.note ? `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(w.note)}</span></p>` : ''}</section></div>`);
}

export default {
  title: 'Sport',
  async render(params) {
    cache.workouts = await allWorkouts();
    const [view, id, more] = params;
    await syncRun(cache.workouts);
    if (view === 'seance') return workoutDetail(id);
    if (view === 'exercice') return exerciseView(id, cache.workouts);
    if (view === 'exercices') return libraryView();
    if (view === 'ajouter') return libraryView(id);
    if (view === 'mes-seances') return sessionsView();
    if (view === 'videos') return videosView([id, more]);
    if (view === 'modele') return editorView(id, cache.workouts, state.sessions.some((s) => s.id === id && s.items.length) ? await coachNow({ workouts: cache.workouts }) : null);
    if (view === 'calisthenie') return calisView(id, more, cache.workouts);
    if (view === 'parcours' && String(id || '').startsWith('cal-')) return calisView('figures', id, cache.workouts);
    if (view === 'parcours') return id ? pathView(id, cache.workouts) : pathsView();
    if (view === 'bilan') return recapView(id);
    if (view === 'blessures') return injuriesView();
    if (view === 'marche') return walkHub(cache.workouts);
    if (view === 'activite') return activityForm(id, cache.workouts);
    if (view === 'course') return runView(id, more, cache.workouts);
    if (view === 'historique') return historyView();
    return overview();
  },
  mount(root, [view, id], query) {
    if (view === 'parcours' && query?.seance) { history.replaceState(null, '', '#/sport/parcours'); dedSheet(query.seance); return; } // lien du Coach : #/sport/modele/…?min=15 ouvre directement la version courte
    if (view !== 'modele' || !query?.min) return;
    history.replaceState(null, '', `#/sport/modele/${id}`); shortSheet(id, Number(query.min) || null);
  },
  actions: {
    ...injuryActions, ...libActions, ...sessionActions, ...walkActions, ...reportActions, ...pathActions, ...calisActions, ...distanceActions, ...runActions, ...videoActions,
    histPick(el) { ui.hist = el.dataset.v; app.refresh(); },
    async wkLevel(el) { const { w, d } = el.dataset; await setLevel(w, wkLevel(w) + Number(d)); app.refresh(); },
    format(el) { ui.format = el.dataset.v; app.refresh(); },
    energy(el) {
      ui.energy = el.dataset.v;
      ui.format = ui.energy === 'low' ? 'mini' : ui.energy === 'mid' ? 'short' : 'full';
      app.refresh();
    },
    go(el) { app.go(`seance/${el.dataset.w}/${ui.format}`); },
    async delWorkout(el) {
      const ok = await confirmSheet({ title: 'Supprimer cette séance ?', message: 'Elle sera retirée de ton historique.', confirm: 'Supprimer', danger: true });
      if (!ok) return;
      await deleteWorkout(el.dataset.id); toast('Supprimée'); app.refresh();
    },
  },
  changes: {
    ...injuryChanges, ...libChanges, ...walkChanges, ...calisChanges, ...distanceChanges, ...runChanges, ...videoChanges,
  },
};
