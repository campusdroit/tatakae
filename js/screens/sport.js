// Espace Sport : semaine, programmes, détail de séance, exercices, activités, historique.
import { state, allWorkouts, addWorkout, deleteWorkout } from '../core/state.js';
import { today, shortDate, monthName } from '../core/dates.js';
import { icon, ACT_ICONS } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { figure, exo } from '../art/figure.js';
import { weekStrip } from './home.js';
import { esc, toast, confirmSheet, confetti, plural } from '../core/ui.js';
import { plannedWorkout, workoutsOn, lastWorkoutGap } from '../core/stats.js';
import { WORKOUTS, WK, FORMATS, ACTIVITIES, ACT, buildSession, estimateMinutes } from '../data/workouts.js';
import { EX, ZONES, targetLabel } from '../data/exercises.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import { injuriesView, injuryActions, injuryChanges } from './injuries.js';
import { isAvoided } from '../core/training.js';
import { libraryView, exerciseView, libActions, libChanges } from './library.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { sessionsView, editorView, shortSheet, sessionActions, liveBanner } from './sessions.js';
import { recap } from './live.js';
import { walkHub, walkActions, walkChanges } from './walk.js';
import { pathsView, pathView, pathActions, dedSheet } from './paths.js';
import { wkLevel, setLevel, levelAdvice, active, mine } from '../core/coaching.js';
import { PATH } from '../data/paths.js';
import { musclesSec, reportActions } from './report.js';
import { app } from '../app.js';

let ui = { format: 'full', energy: null, activity: { type: 'walk', minutes: 30, intensity: 2, note: '' } };
let cache = { workouts: [] };

const COVER = { A: 'biceps-curl', B: 'side-plank', C: 'shadow-box' };
const FEEL = ['', 'dur', 'bien', 'en forme'];

const hurt = () => activeInjuries(state.profile.injuries);
const injuryNote = () => (hurt().length ? `<p class="note" style="margin-top:24px">${icon('bandage')}<span><b>Séance adaptée</b> pour : ${esc(hurt().map(injuryName).join(', ').toLowerCase())}. <a class="link" href="#/sport/blessures">Modifier</a></span></p>` : '');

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
      <div class="nm">${w.ex ? `<a href="#/sport/bilan/${w.id}">` : ''}${esc(w.title || meta?.name || meta?.label || 'Séance')}${w.ex ? '</a>' : ''}</div>
      <div class="subtle">${esc(shortDate(w.date))}, ${w.minutes || '—'} min${w.kind === 'workout' && FORMATS[w.format] ? `, ${FORMATS[w.format].label.toLowerCase()}` : ''}${w.feeling ? `, ressenti : ${FEEL[w.feeling]}` : ''}</div>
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
  const learning = active().find((x) => !mine(x).finished) || null;
  const free = !planned || workoutsOn(t, workouts).length;
  const sub = off ? 'Ton programme est en pause.' : planned?.custom ? (free ? 'La séance du jour est faite.' : `Aujourd’hui : ${esc(planned.name)}.`) : planned && !workoutsOn(t, workouts).length ? `Aujourd’hui, séance ${planned.id} : ${esc(planned.name.charAt(0).toLowerCase() + planned.name.slice(1))}.` : free && planned ? 'La séance du jour est faite.' : 'Pas de séance prévue aujourd’hui.';
  return page(banner({ tone: 'peach', title: 'Bouger', sub, art: figure(planned ? (planned.custom ? planned.session.items[0].ex : COVER[planned.id]) : 'arm-circles', { live: true }) }), `
    ${liveBanner()}${pauseNote(['seances', 'activite'], 'Rien n’est attendu côté sport. Tout reste accessible si tu en as envie.')}
    <section class="sec"><a class="prog sun mine" href="#/sport/mes-seances"><span class="t"><h3>Mes séances</h3><span class="subtle">${state.sessions.length ? plural(state.sessions.length, 'séance créée', 'séances créées') : 'Crée les tiennes, à la maison ou en salle'}</span></span>${figure('biceps-curl')}</a>
      <a class="prog sage mine" style="margin-top:14px" href="#/sport/parcours${learning ? `/${learning}` : ''}"><span class="t"><h3>${learning ? esc(PATH[learning].name) : 'Apprendre'}</h3><span class="subtle">${learning ? `Étape ${mine(learning).step + 1} sur ${PATH[learning].steps.length} : ${esc(PATH[learning].steps[mine(learning).step].name.toLowerCase())}` : 'Pompes, tractions, souplesse, équilibre : pas à pas'}</span></span>${figure(learning ? PATH[learning].steps[mine(learning).step].ex : 'knee-pushup')}</a>
      ${learning ? '<a class="txt-btn" href="#/sport/parcours">Tous les parcours et séances dédiées</a>' : ''}</section>
    ${sec('Ma semaine', weekStrip(workouts))}
    ${gap != null && gap >= 7 && !off ? `<p class="note coral" style="margin-top:22px"><span>Ta dernière séance date d’il y a ${gap} jours. Pas de rattrapage : la version minimale suffit pour reprendre.</span></p>` : ''}
    ${musclesSec(workouts)}
    ${sec('Séances guidées', `<div class="progs">${WORKOUTS.map((w) => workoutCard(w, workouts)).join('')}</div>
      <p class="hint" style="margin:8px 0 0">${state.programs.some((p) => p.active) ? 'Ton programme personnel est actif : ces séances restent disponibles quand tu veux.' : 'Les séances s’enchaînent A, B puis C sur tes jours prévus.'} Le niveau ne monte que si tu l’acceptes.</p>`)}
    <div class="split">
    ${sec('En dehors du programme', `<div class="list">
      <a class="list-item" href="#/sport/marche"><span class="thumb coral">${icon('walk')}</span><span class="grow"><span class="nm">Marcher</span><br><span class="subtle">${state.walk?.startedAt ? 'Une marche est en cours' : 'Marche japonaise guidée, tranquille ou libre'}</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/sport/activite"><span class="thumb sky">${icon('edit')}</span><span class="grow"><span class="nm">Noter une activité</span><br><span class="subtle">Marche, danse, vélo, sport collectif…</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/sport/exercices"><span class="thumb sun">${icon('stretch')}</span><span class="grow"><span class="nm">Tous les exercices</span><br><span class="subtle">${Object.values(EX).filter((e) => !e.custom).length} mouvements animés</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/sport/blessures"><span class="thumb coral">${icon('bandage')}</span><span class="grow"><span class="nm">Blessures</span><br><span class="subtle">${hurt().length ? `Séances adaptées : ${esc(hurt().map(injuryName).join(', ').toLowerCase())}` : 'Une douleur ? Les exercices s’adaptent'}</span></span>${icon('right', 'chev')}</a></div>`)}
    ${sec('Dernières séances', workouts.length ? `<div class="list">${workouts.slice(0, 4).map(historyItem).join('')}</div>` : '<p class="empty">Tes séances et activités s’afficheront ici.</p>', { link: workouts.length ? '<a class="link" href="#/sport/historique">Historique</a>' : '' })}
    </div>`);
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
      <h3 style="margin-bottom:10px">Ton énergie maintenant</h3>
      <div class="segmented">${[['low', 'Basse'], ['mid', 'Moyenne'], ['high', 'Bonne']].map(([k, l]) => `<button data-a="energy" data-v="${k}" aria-pressed="${ui.energy === k}">${l}</button>`).join('')}</div>
      ${energyHint ? `<p class="small muted" style="margin:10px 0 0">${energyHint}</p>` : ''}
      <h3 style="margin:24px 0 10px">Durée</h3>
      <div class="dur">${Object.values(FORMATS).map((f) => `<button data-a="format" data-v="${f.key}" aria-pressed="${ui.format === f.key}"><b>${est(f.key)}<small> min</small></b>${f.label}</button>`).join('')}</div>
      <button class="btn block" data-a="go" data-w="${w.id}">${icon('play')} Commencer</button>
      <button class="txt-btn" data-a="sesFromWk" data-id="${w.id}">${icon('edit')} Copier et personnaliser</button>
      ${injuryNote()}
      ${adv ? `<div class="note ${adv.kind === 'up' ? 'sage' : 'coral'}" style="margin-top:22px"><div>${esc(adv.text)}<br><button class="btn small secondary" style="margin-top:10px" data-a="wkLevel" data-w="${w.id}" data-d="${adv.kind === 'up' ? 1 : -1}">Passer au niveau ${lvl + 1 + (adv.kind === 'up' ? 1 : -1)}</button></div></div>` : ''}
      <div class="row between" style="margin-top:22px"><span>Niveau de la séance<br><span class="subtle">Tu peux le changer quand tu veux</span></span><div class="stepper"><button data-a="wkLevel" data-w="${w.id}" data-d="-1" ${lvl ? '' : 'disabled'} aria-label="Niveau plus doux">${icon('minus')}</button><span class="val">${lvl + 1}</span><button data-a="wkLevel" data-w="${w.id}" data-d="1" ${lvl < 4 ? '' : 'disabled'} aria-label="Niveau plus exigeant">${icon('plus')}</button></div></div></section>
    <div>${blocks.map((b) => sec(esc(b.label), `<div class="list">${b.items.map((st) => { const ex = EX[st.exId]; return `
      <a class="list-item" href="#/sport/exercice/${ex.id}"><span class="thumb fg ${ZONES[ex.zone].color}">${exo(ex.id)}</span>
        <span class="grow"><span class="nm">${esc(ex.name)}</span><br><span class="subtle">${ZONES[ex.zone].label}${st.light ? ', <span class="adapt">allégé</span>' : st.instead ? `, <span class="adapt">remplace ${esc(EX[st.instead].name.toLowerCase())}</span>` : ''}</span></span>
        <span class="num" style="font-weight:600;white-space:nowrap">${targetLabel(ex, st.target)}</span></a>`; }).join('')}</div>`, { link: b.rounds > 1 ? `<span class="subtle">${b.rounds} tours</span>` : '' })).join('')}</div></div>`);
}

function activityForm() {
  const a = ui.activity;
  return page(banner({ tone: 'peach', back: 'sport', title: 'Qu’as-tu fait ?', sub: 'Une activité compte autant qu’une séance.' }), `<div class="narrow"><section class="sec">
    <div class="chips wrap">${ACTIVITIES.map((x) => `<button class="chip" data-a="actType" data-v="${x.id}" aria-pressed="${a.type === x.id}">${icon(ACT_ICONS[x.id])} ${x.label}</button>`).join('')}</div>
    <div class="row between" style="margin:26px 0"><h3>Durée</h3><div class="stepper">
      <button data-a="actMin" data-d="-5" aria-label="Moins 5 minutes">${icon('minus')}</button><span class="val" style="min-width:92px">${a.minutes} min</span>
      <button data-a="actMin" data-d="5" aria-label="Plus 5 minutes">${icon('plus')}</button></div></div>
    <h3 style="margin-bottom:10px">Intensité ressentie</h3>
    <div class="segmented">${[[1, 'Douce'], [2, 'Modérée'], [3, 'Soutenue']].map(([v, l]) => `<button data-a="actInt" data-v="${v}" aria-pressed="${a.intensity === v}">${l}</button>`).join('')}</div>
    <div class="field" style="margin-top:24px"><label for="act-note">Note (facultatif)</label><input id="act-note" class="input" data-c="actNote" value="${esc(a.note)}" placeholder="Ex. match avec les copines"></div>
    <button class="btn block" data-a="saveActivity">Enregistrer</button></section></div>`);
}

function historyView() {
  const ws = cache.workouts; const months = {};
  ws.forEach((w) => { (months[w.date.slice(0, 7)] ||= []).push(w); });
  return page(banner({ tone: 'peach', back: 'sport', title: 'Historique', sub: ws.length ? plural(ws.length, 'séance ou activité', 'séances et activités') : '' }), `<div class="narrow">
    ${ws.length ? Object.entries(months).map(([m, list]) => sec(monthName(m), `<div class="list">${list.map((w) => `<div>${historyItem(w)}${painDetails(w)}</div>`).join('')}</div>`)).join('')
      : '<section class="sec"><p class="empty">Rien pour l’instant. Tes séances apparaîtront ici.</p></section>'}</div>`);
}

function painDetails(w) {
  if (!w.pain?.length) return '';
  return `<div class="small muted" style="padding:0 0 14px 90px">${w.pain.map((p) =>
    `${esc(p.zone)} (${esc(p.level)})${p.exId && EX[p.exId] ? ` pendant « ${esc(EX[p.exId].name)} »` : ''}`).join('<br>')}</div>`;
}

function recapView(id) {
  const w = cache.workouts.find((x) => x.id === id); if (!w?.ex) return historyView();
  const older = cache.workouts.filter((x) => x.date < w.date || (x.date === w.date && x.createdAt < w.createdAt));
  return page(banner({ tone: 'peach', back: 'sport/historique', over: esc(shortDate(w.date)), title: esc(w.title) }), `<div class="narrow"><section class="sec">${recap(w, older)}${w.note ? `<p class="note" style="margin-top:14px"><span>${esc(w.note)}</span></p>` : ''}</section></div>`);
}

export default {
  title: 'Sport',
  async render(params) {
    cache.workouts = await allWorkouts();
    const [view, id] = params;
    if (view === 'seance') return workoutDetail(id);
    if (view === 'exercice') return exerciseView(id, cache.workouts);
    if (view === 'exercices') return libraryView();
    if (view === 'ajouter') return libraryView(id);
    if (view === 'mes-seances') return sessionsView();
    if (view === 'modele') return editorView(id, cache.workouts);
    if (view === 'parcours') return id ? pathView(id, cache.workouts) : pathsView();
    if (view === 'bilan') return recapView(id);
    if (view === 'blessures') return injuriesView();
    if (view === 'marche') return walkHub(cache.workouts);
    if (view === 'activite') return activityForm();
    if (view === 'historique') return historyView();
    return overview();
  },
  mount(root, [view, id], query) {
    if (view === 'parcours' && query?.seance) { history.replaceState(null, '', '#/sport/parcours'); dedSheet(query.seance); return; } // lien du Coach : #/sport/modele/…?min=15 ouvre directement la version courte
    if (view !== 'modele' || !query?.min) return;
    history.replaceState(null, '', `#/sport/modele/${id}`); shortSheet(id, Number(query.min) || null);
  },
  actions: {
    ...injuryActions, ...libActions, ...sessionActions, ...walkActions, ...reportActions, ...pathActions,
    async wkLevel(el) { const { w, d } = el.dataset; await setLevel(w, wkLevel(w) + Number(d)); app.refresh(); },
    format(el) { ui.format = el.dataset.v; app.refresh(); },
    energy(el) {
      ui.energy = el.dataset.v;
      ui.format = ui.energy === 'low' ? 'mini' : ui.energy === 'mid' ? 'short' : 'full';
      app.refresh();
    },
    go(el) { app.go(`seance/${el.dataset.w}/${ui.format}`); },
    actType(el) { ui.activity.type = el.dataset.v; app.refresh(); },
    actMin(el) { ui.activity.minutes = Math.max(5, Math.min(240, ui.activity.minutes + Number(el.dataset.d))); app.refresh(); },
    actInt(el) { ui.activity.intensity = Number(el.dataset.v); app.refresh(); },
    async saveActivity() {
      const a = ui.activity; const meta = ACT[a.type];
      await addWorkout({ kind: 'activity', activity: a.type, title: meta.label + (a.note ? ` · ${a.note}` : ''), date: today(), minutes: a.minutes, intensity: a.intensity, note: a.note });
      ui.activity = { type: 'walk', minutes: 30, intensity: 2, note: '' };
      confetti();
      toast('Activité enregistrée');
      app.go('sport');
    },
    async delWorkout(el) {
      const ok = await confirmSheet({ title: 'Supprimer cette séance ?', message: 'Elle sera retirée de ton historique.', confirm: 'Supprimer', danger: true });
      if (!ok) return;
      await deleteWorkout(el.dataset.id); toast('Supprimée'); app.refresh();
    },
  },
  changes: {
    ...injuryChanges, ...libChanges, ...walkChanges,
    actNote(el) { ui.activity.note = el.value; },
  },
};
