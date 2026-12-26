// Apprendre et progresser : parcours par étapes et séances dédiées. Les règles sont dans js/core/coaching.js.
import { empty } from '../art/blank.js';
import { state, allWorkouts, putSession } from '../core/state.js';
import { shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, plural } from '../core/ui.js';
import { figure, animateFigures, exo } from '../art/figure.js';
import { EX, ZONES } from '../data/exercises.js';
import { PATHS, PATH, PATH_GROUPS, THEMES } from '../data/paths.js';
import { uid } from '../core/db.js';
import { minutesOf, paramText, setsText, muscles } from '../core/training.js';
import { mine, active, startPath, goStep, stopPath, passStep, progressOf, pathSession, dedicated } from '../core/coaching.js';
import { startLive } from './live.js';
import { figureInfo, reach, setTest } from '../core/calis.js';
import { reqList, bridgeSec, safeNote } from './calis.js';
import { app } from '../app.js';

export const seg = (a, o, cur) => `<div class="segmented">${o.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
export const PLACE_SEG = [['maison', 'Maison'], ['salle', 'Salle'], ['dehors', 'Dehors']];
const amount = (s, n) => (EX[s.ex].type === 'time' ? `${n} s` : `${n} ${n > 1 ? 'répétitions' : 'répétition'}`);
const goalText = (s) => `${s.sets} × ${amount(s, s.goal)}`;
const ui = { minutes: 20, place: 'maison' };
const isCal = (id) => PATH[id]?.group === 'calis'; // figure de calisthénie : mêmes étapes, prérequis en plus
const learningOf = () => active().filter((id) => !isCal(id));

export const row = (i) => { const e = EX[i.ex]; return `<div class="list-item"><span class="thumb fg ${ZONES[e.zone].color}">${exo(i.ex)}</span><a class="grow" href="#/sport/exercice/${i.ex}" style="text-decoration:none"><span class="nm">${esc(e.name)}</span><br><span class="subtle num">${paramText(i)}${i.main ? ', exercice clé' : i.w === 'warm' ? ', échauffement' : i.w === 'cool' ? ', retour au calme' : ''}</span></a></div>`; };

function card(p) {
  const m = mine(p.id); const on = m && !m.stopped; const n = p.steps.length;
  return `<a class="list-item" href="#/sport/parcours/${p.id}"><span class="thumb fg ${{ peach: 'coral', butter: 'sun', sage: 'sage' }[p.tone]}">${figure(p.cover)}</span>
    <span class="grow"><span class="nm">${esc(p.name)}</span><br><span class="subtle">${m?.finished ? 'Toutes les étapes sont faites' : on ? `Étape ${m.step + 1} sur ${n} : ${esc(p.steps[m.step].name.toLowerCase())}` : esc(p.aim)}</span></span>${icon('right', 'chev')}</a>`;
}

export function pathsView() {
  const on = learningOf();
  return page(banner({ tone: 'butter', back: 'sport', title: 'Apprendre', sub: 'Un mouvement à la fois, depuis le tout début.', art: figure('knee-pushup', { live: true }) }), `
    ${on.length ? sec('En cours', `<div class="list">${on.map((id) => card(PATH[id])).join('')}</div>${on.length > 3 ? '<p class="hint" style="margin-top:var(--sp-3)">Un ou deux parcours à la fois suffisent : le corps progresse aussi pendant le repos.</p>' : ''}`) : ''}
    ${sec('Une séance tout de suite', `<p class="muted" style="margin-top:0">Choisis un thème, puis la durée et le niveau.</p><div class="chips wrap">${Object.entries(THEMES).map(([k, t]) => `<button class="chip" data-a="dedOpen" data-v="${k}">${t.name}</button>`).join('')}</div>`)}
    <div class="split">${Object.entries(PATH_GROUPS).map(([g, l]) => { const list = PATHS.filter((p) => p.group === g && !on.includes(p.id)); return list.length ? sec(l, `<div class="list">${list.map(card).join('')}</div>`) : ''; }).join('')}</div>
    <p class="hint" style="margin-top:var(--sp-4)">Les étapes et les objectifs sont des repères généraux, sans durée imposée. Ils ne remplacent pas l’avis d’un coach, d’un kiné ou d’un médecin.</p>`);
}

export function pathView(id, workouts) {
  const p = PATH[id]; if (!p) return pathsView();
  const m = mine(id); const on = m && !m.stopped; const cal = isCal(id); const back = cal ? 'sport/calisthenie/figures' : 'sport/parcours'; const info = cal ? figureInfo(id, workouts) : null;
  const steps = (cur) => `<ol class="path-steps">${p.steps.map((s, i) => { const done = m?.done?.[i]; const here = on && !m.finished && i === cur; return `<li class="${done ? 'done' : ''} ${here ? 'now' : ''}"><button data-a="pathStep" data-id="${id}" data-i="${i}"><span class="n">${done ? icon('check') : i + 1}</span><span class="grow"><span class="nm">${esc(s.name)}</span><br><span class="subtle">${esc(EX[s.ex].name)}, ${goalText(s)}</span></span>${here ? '<span class="tag sun">En cours</span>' : ''}</button></li>`; }).join('')}</ol>`;
  const need = p.need && !(state.profile.equipment || []).includes(p.need) ? `<p class="note" style="margin-top:var(--sp-4)"><span>${esc(p.needText)} <a class="link" href="#/reglages">Mon matériel</a></span></p>` : '';
  const caution = p.caution ? `<p class="note coral" style="margin-top:var(--sp-4)"><span>${esc(p.caution)}</span></p>` : '';
  if (!on) {
    return page(banner({ tone: p.tone, back, title: esc(p.name), sub: esc(p.aim), art: figure(p.cover, { live: true }) }), `${caution}${need}${cal ? reqList(info, workouts) : ''}
      ${info?.lack.length ? '' : `<section class="sec"><button class="btn block" data-a="pathStart" data-id="${id}">${icon('play')} ${m ? 'Reprendre' : 'Trouver mon point de départ'}</button></section>`}
      ${sec(plural(p.steps.length, 'étape', 'étapes'), `${steps(-1)}<p class="hint">Touche une étape pour la voir. Tu peux répéter chacune aussi longtemps que tu veux.</p>`)}${cal ? bridgeSec(p) + safeNote() : ''}`);
  }
  const g = progressOf(id, workouts); const s = g.step; const e = EX[s.ex]; const r = pathSession(id, m.step, ui, workouts); const last = m.step === p.steps.length - 1;
  const crit = p.soft ? `À faire : ${plural(s.days, 'séance confortable', 'séances confortables')}, des jours différents, sans douleur. L’amplitude ne compte pas.` : `À réussir ${plural(s.days, 'jour différent', 'jours différents')}, avec une bonne technique et sans douleur.`;
  const now = m.finished ? `<section class="sec"><h2>Parcours terminé</h2><p>Tu as validé la dernière étape${m.since ? ` le ${esc(shortDate(m.since))}` : ''}. Garde le geste avec une séance de temps en temps, ou reviens à l’étape de ton choix.</p></section>`
    : `<section class="sec"><p class="over" style="margin:0">Étape ${m.step + 1} sur ${p.steps.length}</p><h2>${esc(s.name)}</h2><p>${esc(s.why)}</p>
      <div class="path-goal"><span class="thumb fg ${ZONES[e.zone].color}">${exo(s.ex)}</span><div class="grow"><span class="nm">${esc(e.name)}</span><br><span class="num">Objectif : ${goalText(s)}</span><br><a class="link small" href="#/sport/exercice/${s.ex}">Voir la fiche complète</a></div></div>
      <p class="small muted">${crit}</p>
      <div class="setdots left" role="img" aria-label="${g.n} sur ${g.need}">${Array.from({ length: g.need }, (_, k) => `<i class="${k < g.n ? 'on' : ''}"></i>`).join('')}</div>
      <p class="small" style="margin:var(--sp-2) 0 0">${g.n ? `Réussi ${Math.min(g.n, g.need)} fois sur ${g.need}.` : g.why ? 'Tu y es presque.' : 'Pas encore atteint, et rien ne presse.'}</p>
      ${g.why ? `<p class="note" style="margin-top:var(--sp-4)"><span>${esc(g.why)}</span></p>` : ''}
      ${g.advice ? `<p class="note coral" style="margin-top:var(--sp-4)"><span>${esc(g.advice.text)}</span></p>` : ''}
      ${g.ready ? `<div class="note sage" style="margin-top:var(--sp-4)"><div><b>${last ? 'Tu maîtrises la dernière étape.' : 'Tu peux passer à la suite.'}</b> ${last ? '' : `Prochaine étape : ${esc(p.steps[m.step + 1].name.toLowerCase())}. `}C’est toi qui décides.<br><button class="btn small" style="margin-top:var(--sp-3)" data-a="pathNext" data-id="${id}">${last ? 'Terminer le parcours' : 'Étape suivante'}</button></div></div>` : ''}</section>`;
  const session = `<section class="sec"><div class="sec-h"><h2>Ta séance</h2><span class="subtle">environ ${minutesOf(r.items)} min</span></div>
      ${seg('pathMin', [10, 20, 30].map((n) => [n, `${n} min`]), ui.minutes)}<div style="height:10px"></div>${seg('pathPlace', PLACE_SEG, ui.place)}
      ${r.notes.map((n) => `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(n)}</span></p>`).join('')}
      ${r.tired.length ? `<p class="note" style="margin-top:var(--sp-3)"><span><b>Récupération.</b> ${esc(muscles(r.tired))} : déjà travaillé il y a moins de 48 h. Attends plutôt demain.</span></p>` : ''}
      <div class="list" style="margin-top:var(--sp-3)">${r.items.map(row).join('')}</div>
      ${g.advice?.kind === 'stop' ? '' : `<button class="btn block" style="margin-top:var(--sp-4)" data-a="pathGo" data-id="${id}">${icon('play')} Commencer</button>`}</section>`;
  const hist = g.tries.filter((h) => h.sets.length).slice(0, 5);
  return page(banner({ tone: p.tone, back, title: esc(p.name), sub: esc(p.aim), art: figure(m.finished ? p.cover : s.ex, { live: true }) }), `${caution}${need}${info?.lack.length ? reqList(info, workouts) : ''}<div class="split"><div>${now}${session}</div><div>
      ${sec('Les étapes', `${steps(m.step)}<p class="hint">${cal ? 'Tu peux revenir en arrière quand tu veux. Une étape s’ouvre quand la précédente est acquise.' : 'Tu peux changer d’étape à tout moment, dans les deux sens.'}</p>`)}
      ${hist.length && !m.finished ? sec('Mes résultats', `<div class="list">${hist.map((h) => `<div class="list-item"><span class="grow"><span class="nm num">${esc(setsText(h))}</span><br><span class="subtle">${esc(shortDate(h.date))}, ${esc(h.title)}</span></span></div>`).join('')}</div>`) : ''}
      <button class="txt-btn" style="margin-top:var(--sp-4)" data-a="pathStop" data-id="${id}">${icon('pause')} Mettre ${cal ? 'cette figure' : 'ce parcours'} de côté</button>${cal ? bridgeSec(p) + safeNote() : ''}</div></div>`);
}

// Quelques questions pour trouver l'étape de départ : on s'arrête au premier « non »
function placeSheet(id) {
  const p = PATH[id]; let i = 0;
  const body = () => { const s = p.steps[i]; const e = EX[s.ex]; return `${exo(s.ex, { live: true, cls: 'sheet-fig' })}<h3>${esc(e.name)}</h3>
    <p class="muted">${esc(e.steps[0])} ${esc(e.steps[1])}</p>
    <p><b>${p.soft ? `Peux-tu tenir cette position ${amount(s, s.goal)}, deux fois, en respirant normalement et sans douleur ?` : `Sais-tu déjà faire ${goalText(s)}, proprement et sans douleur ?`}</b></p>
    <div class="stack-sm"><button class="btn block" data-a="no">Non, ou je ne sais pas</button><button class="btn secondary block" data-a="yes">Oui, facilement</button></div>
    <p class="hint" style="margin-top:var(--sp-3)">En cas de doute, commence plus bas : tu pourras avancer dès que c’est solide.</p>`; };
  const begin = async (k) => { s.close(); await startPath(id, k); toast(`Tu commences à l’étape ${k + 1}`); app.refresh(); };
  const s = openSheet({ title: 'Ton point de départ', body, actions: { no: () => begin(i), yes: async () => { if (isCal(id)) { const x = p.steps[i]; await setTest(x.ex, true, [x.ex, x.sets, x.goal]); } if (i >= p.steps.length - 1) return begin(i); i += 1; s.update(body); s.el.scrollTop = 0; animateFigures(); return null; } } });
  animateFigures();
}

async function stepSheet(id, i) {
  const ws = isCal(id) ? await allWorkouts() : []; const info = isCal(id) ? figureInfo(id, ws) : null; const shut = !!info && (info.lack.length > 0 || i > Math.max(mine(id)?.step || 0, reach(id, ws)));
  const p = PATH[id]; const s = p.steps[i]; const e = EX[s.ex]; const m = mine(id); const here = m && !m.stopped && !m.finished && m.step === i;
  const sh = openSheet({ title: esc(s.name), body: `${exo(s.ex, { live: true, cls: 'sheet-fig' })}<p>${esc(s.why)}</p><h3 class="mini-h">${esc(e.name)}</h3><ol class="steps">${e.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
    ${e.warn ? `<p class="note coral"><span>${esc(e.warn)}</span></p>` : ''}<p><b>Objectif :</b> ${goalText(s)}.</p>
    <div class="stack-sm"><a class="btn secondary block" href="#/sport/exercice/${s.ex}">Fiche complète</a>${here ? '' : shut ? `<p class="note"><span>${info.lack.length ? 'Cette figure s’ouvre quand ses prérequis sont acquis.' : 'Cette étape s’ouvre quand la précédente est acquise. C’est ce qui te protège les articulations.'}</span></p>` : '<button class="btn block" data-a="go">Me placer à cette étape</button>'}</div>`,
  actions: { go: async () => { sh.close(); await (m && !m.stopped ? goStep(id, i) : startPath(id, i)); toast(`Étape ${i + 1}`); app.refresh(); } } });
  animateFigures();
}

// Séance dédiée : thème, durée, niveau, aperçu, puis départ ou enregistrement
export async function dedSheet(theme, minutes = 15) {
  const workouts = await allWorkouts(); if (!THEMES[theme]) theme = 'mobilite'; const v = { theme, minutes, level: state.profile.sportLevel || 1, place: 'maison' }; let r;
  const body = () => { r = dedicated(v, workouts); const t = THEMES[v.theme]; return `<div class="chips wrap">${Object.entries(THEMES).map(([k, x]) => `<button class="chip" data-a="theme" data-v="${k}" aria-pressed="${v.theme === k}">${x.name}</button>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">${t.hint}</p>
    <h3 class="mini-h">Durée</h3>${seg('min', [10, 15, 20, 30, 45].map((n) => [n, n]), v.minutes)}<h3 class="mini-h">Niveau</h3>${seg('lvl', [[1, 'Débuter'], [2, 'Moyen'], [3, 'Avancé']], v.level)}<h3 class="mini-h">Où ?</h3>${seg('where', PLACE_SEG, v.place)}
    ${r.items.length ? `<p class="muted" style="margin:var(--sp-4) 0 0">Environ ${minutesOf(r.items)} min. Muscles froids : reste en petite amplitude au début.</p><div class="list" style="margin-top:var(--sp-2)">${r.items.map(row).join('')}</div>` : empty('Aucun exercice possible avec ces choix et tes restrictions.', { art: 'loupe', row: true })}
    ${r.notes.map((n) => `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(n)}</span></p>`).join('')}
    <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="start" ${r.items.length ? '' : 'disabled'}>${icon('play')} Commencer</button><button class="btn secondary block" data-a="keep" ${r.items.length ? '' : 'disabled'}>Garder dans Mes séances</button></div>`; };
  const rec = () => ({ id: uid(), name: `${THEMES[v.theme].name}, ${v.minutes} min`, cat: v.theme === 'articulaire' ? 'stabilite' : v.theme === 'prepa' ? 'full' : 'mobilite', place: v.place, goal: 'geste', items: r.items, createdAt: Date.now() });
  const set = (k, num) => (el) => { v[k] = num ? Number(el.dataset.v) : el.dataset.v; s.update(body); };
  const s = openSheet({ title: 'Une séance dédiée', wide: true, body, actions: { theme: set('theme'), min: set('minutes', 1), lvl: set('level', 1), where: set('place'),
    start: async () => { s.close(); await startLive({ ...rec(), id: `ded:${v.theme}` }); },
    keep: async () => { const x = await putSession(rec()); s.close(); toast('Séance enregistrée'); app.go(`sport/modele/${x.id}`); } } });
}

export const pathActions = {
  dedOpen: (el) => dedSheet(el.dataset.v),
  async pathStart(el) { const { id } = el.dataset; const m = mine(id); if (m) { await startPath(id, m.step); app.refresh(); } else placeSheet(id); },
  pathStep(el) { stepSheet(el.dataset.id, Number(el.dataset.i)); },
  async pathNext(el) { const { id } = el.dataset; await passStep(id); toast(mine(id).finished ? 'Parcours terminé' : 'Nouvelle étape'); app.refresh(); window.scrollTo(0, 0); },
  async pathStop(el) { if (!(await confirmSheet({ title: 'Mettre ce parcours de côté ?', message: 'Ton étape et tes résultats sont gardés. Tu pourras reprendre où tu en es.', confirm: 'Mettre de côté' }))) return; await stopPath(el.dataset.id); app.refresh(); },
  pathMin(el) { ui.minutes = Number(el.dataset.v); app.refresh(); },
  pathPlace(el) { ui.place = el.dataset.v; app.refresh(); },
  async pathGo(el) {
    const { id } = el.dataset; const m = mine(id); const p = PATH[id]; const r = pathSession(id, m.step, ui, await allWorkouts());
    await startLive({ id: `path:${id}:${m.step}`, name: `${p.name}, étape ${m.step + 1}`, cat: isCal(id) ? 'calis' : p.soft ? 'mobilite' : 'perso', place: ui.place, goal: 'geste', items: r.items }, { path: { id, step: m.step } });
  },
};
