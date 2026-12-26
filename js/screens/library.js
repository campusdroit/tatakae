// Bibliothèque d'exercices : recherche, filtres, fiche détaillée, préférences, ajout manuel.
// La même liste sert à choisir un exercice pour une séance (mode « pick »).
import { empty } from '../art/blank.js';
import { state, saveExPrefs, saveCustomEx, putSession } from '../core/state.js';
import { shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, plural } from '../core/ui.js';
import { lineChart } from '../core/charts.js';
import { hasFigure, viewer, exo } from '../art/figure.js';
import { muscleMap } from '../art/muscles.js';
import { EX, ZONES, targetLabel } from '../data/exercises.js';
import { GROUPS, GEAR, KINDS, DIFF, PLACES, PATTERNS } from '../data/library.js';
import { BODY } from '../data/injuries.js';
import { uid } from '../core/db.js';
import { pref, allowed, whyNot, fits, gearText, muscles, defaults, exHistory, setsText, topKg, kgText, alternatives, suggest, isCardio } from '../core/training.js';
import { variant } from '../core/training.js';
import { altCard, peek } from './replace.js';
import { fiche, confirmTech } from './calis.js';
import { app } from '../app.js';

const f = { q: '', group: '', gear: '', kind: '', lvl: '', place: '', fav: false };
let pickFor = null; // id de la séance à compléter
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const matches = (e) => (!f.q || norm(f.q).split(/\s+/).every((w) => norm(`${e.name} ${muscles([...e.prim, ...e.sec])} ${GROUPS[e.group]} ${KINDS[e.kind] || ''} ${gearText(e)} ${PATTERNS[e.pat]?.[0] || ''}`).includes(w))) && (!f.group || e.group === f.group) && (!f.gear || e.gear.includes(f.gear))
  && (!f.kind || e.kind === f.kind) && (!f.lvl || e.lvl === Number(f.lvl)) && (!f.place || (f.place === 'salle' ? !pref(e.id).nogear : fits(e, f.place))) && (!f.fav || pref(e.id).fav);

function card(e) {
  const no = whyNot(e); const p = pref(e.id);
  const n = pickFor ? (state.sessions.find((s) => s.id === pickFor)?.items || []).filter((i) => i.ex === e.id).length : 0;
  return `<div class="exo ${no ? 'dim' : ''}"><a href="#/sport/exercice/${e.id}"><span class="fg ${ZONES[e.zone].color}">${exo(e.id)}${p.fav ? `<i class="fav">${icon('star')}</i>` : ''}</span>${esc(e.name)}<small>${esc(no || gearText(e))}</small></a>
    ${pickFor ? `<button class="add ${n ? 'on' : ''}" data-a="libAdd" data-id="${e.id}" aria-label="Ajouter ${esc(e.name)}">${icon(n ? 'check' : 'plus')}</button>` : ''}</div>`;
}
function listHtml() {
  const l = Object.values(EX).filter(matches);
  const by = {}; l.forEach((e) => { (by[e.group] ||= []).push(e); });
  return `<p class="subtle" style="margin:var(--sp-3) 0 0" role="status">${plural(l.length, 'exercice', 'exercices')}</p>${Object.keys(GROUPS).filter((g) => by[g]).map((g) => sec(GROUPS[g], `<div class="exo-grid">${by[g].map(card).join('')}</div>`)).join('')
    || empty('Aucun exercice ne correspond. Élargis les filtres, ou ajoute le tien.', { art: 'loupe' })}`;
}
const chip = (a, v, l, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${on}">${l}</button>`;

export function libraryView(sid = null) {
  pickFor = sid && state.sessions.some((s) => s.id === sid) ? sid : null;
  const s = pickFor && state.sessions.find((x) => x.id === pickFor);
  const more = [f.gear, f.kind, f.lvl, f.place, f.fav].filter(Boolean).length;
  return page(banner({ tone: 'peach', back: s ? `sport/modele/${s.id}` : 'sport', title: s ? 'Ajouter' : 'Exercices', sub: s ? `À la séance « ${esc(s.name)} »` : 'Touche un mouvement pour le voir en action.' }), `<section class="sec">
      <div class="row"><input class="input grow" type="search" data-c="libQ" data-live value="${esc(f.q)}" placeholder="Rechercher un exercice" aria-label="Rechercher un exercice">
        <button class="icon-btn" data-a="libFilters" aria-label="Filtres">${icon('filter')}${more ? `<b class="dot">${more}</b>` : ''}</button></div>
      <div class="chips" style="margin-top:var(--sp-3)">${chip('libGroup', '', 'Tous', !f.group)}${Object.entries(GROUPS).map(([k, l]) => chip('libGroup', k, l, f.group === k)).join('')}</div>
      <div id="lib-list">${listHtml()}</div>
      <button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="libNew">${icon('plus')} Ajouter mon propre exercice</button></section>
    ${s ? `<div class="dock"><a class="btn block" href="#/sport/modele/${s.id}">Terminé, ${plural(s.items.length, 'exercice', 'exercices')}</a></div>` : ''}`);
}

function filterSheet() {
  const row = (t, k, o) => `<h3 class="mini-h">${t}</h3><div class="chips wrap">${chip(k, '', 'Tous', !f[k])}${Object.entries(o).map(([v, l]) => chip(k, v, l, String(f[k]) === v)).join('')}</div>`;
  const body = () => `${row('Matériel', 'gear', GEAR)}${row('Lieu', 'place', PLACES)}${row('Type', 'kind', KINDS)}${row('Niveau', 'lvl', { 1: DIFF[1], 2: DIFF[2], 3: DIFF[3] })}
    <h3 class="mini-h">Mes préférences</h3><div class="chips wrap">${chip('fav', '1', 'Favoris seulement', f.fav)}</div>
    <div class="grid-2" style="margin-top:var(--sp-4)"><button class="btn secondary" data-a="reset">Effacer</button><button class="btn" data-a="ok">Voir</button></div>`;
  const set = (k) => (el) => { f[k] = el.dataset.v; s.update(body); };
  const s = openSheet({ title: 'Filtres', body, onClose: () => app.refresh(), actions: { gear: set('gear'), place: set('place'), kind: set('kind'), lvl: set('lvl'), fav: () => { f.fav = !f.fav; s.update(body); }, reset: () => { Object.assign(f, { gear: '', kind: '', lvl: '', place: '', fav: false }); s.update(body); }, ok: () => s.close() } });
}

function customSheet() {
  const v = { name: '', group: 'pecs', gear: [], type: 'reps', zones: [], note: '' };
  const PRIM = { pecs: ['pecs'], dos: ['dorsaux'], epaules: ['deltoides'], biceps: ['biceps'], triceps: ['triceps'], jambes: ['quadris'], fessiers: ['fessiers'], abdos: ['abdos'], cardio: ['coeur'], mobilite: ['lombaires'] };
  const keep = () => { v.name = document.getElementById('cx-name').value; v.note = document.getElementById('cx-note').value; };
  const tog = (k) => (el) => { keep(); const x = el.dataset.v; v[k] = v[k].includes(x) ? v[k].filter((y) => y !== x) : [...v[k], x]; s.update(body); };
  const body = () => `<div class="field"><label for="cx-name">Nom</label><input id="cx-name" class="input" value="${esc(v.name)}" placeholder="Ex. marche fermière"></div>
    <h3 class="mini-h">Groupe principal</h3><div class="chips wrap">${Object.entries(GROUPS).map(([k, l]) => chip('group', k, l, v.group === k)).join('')}</div>
    <h3 class="mini-h">Matériel</h3><div class="chips wrap">${Object.entries(GEAR).map(([k, l]) => chip('gear', k, l, v.gear.includes(k))).join('')}</div>
    <h3 class="mini-h">Se mesure en</h3><div class="segmented">${[['reps', 'Répétitions'], ['time', 'Durée']].map(([k, l]) => `<button data-a="type" data-v="${k}" aria-pressed="${v.type === k}">${l}</button>`).join('')}</div>
    <h3 class="mini-h">Zones sollicitées</h3><p class="hint">Pour respecter tes blessures éventuelles.</p><div class="chips wrap">${BODY.map((b) => chip('zone', b.id, b.label, v.zones.includes(b.id))).join('')}</div>
    <div class="field" style="margin-top:var(--sp-4)"><label for="cx-note">Consignes (facultatif)</label><textarea id="cx-note" class="input" placeholder="Une étape par ligne">${esc(v.note)}</textarea></div>
    <p class="hint">Un exercice ajouté à la main n’a pas de démonstration animée.</p><button class="btn block" style="margin-top:var(--sp-3)" data-a="save">Ajouter</button>`;
  const s = openSheet({
    title: 'Mon exercice', body, actions: {
      group: (el) => { keep(); v.group = el.dataset.v; s.update(body); }, type: (el) => { keep(); v.type = el.dataset.v; s.update(body); }, gear: tog('gear'), zone: tog('zones'),
      save: async () => {
        keep(); if (!v.name.trim()) { toast('Donne un nom à l’exercice', 'info'); return; }
        const cx = { id: `perso-${uid().slice(0, 8)}`, name: v.name.trim(), group: v.group, prim: PRIM[v.group], gear: v.gear.length ? v.gear : ['corps'], type: v.type, target: v.type === 'time' ? 30 : 10, steps: v.note.split('\n').map((x) => x.trim()).filter(Boolean), load: Object.fromEntries(v.zones.map((z) => [z, 2])) };
        await saveCustomEx([...state.customEx, cx]);
        if (pickFor) await add(pickFor, cx.id);
        s.close(); toast('Exercice ajouté'); app.refresh();
      },
    },
  });
}

async function add(sid, id) {
  const s = state.sessions.find((x) => x.id === sid); if (!s) return;
  await putSession({ ...s, items: [...s.items, defaults(id, s.goal)] });
}

const PREFS = [['fav', 'Favori', 'star'], ['avoid', 'À éviter', 'x'], ['nogear', 'Pas dans mon équipement', 'dumbbell'], ['unable', 'Pas pour moi en ce moment', 'pause'], ['keep', 'À garder dans mes séances', 'check'], ['vary', 'À varier', 'refresh'], ['meh', 'Je l’aime moins', 'minus']];

// Variantes du même geste, avec leur fiche : la plus proche qui soit faisable et autorisée
const ladder = (id) => [[-1, 'Variante plus accessible'], [1, 'Variante plus exigeante']].map(([d, l]) => { const v = variant(id, d); return v ? `<a class="list-item" href="#/sport/exercice/${v}"><span class="thumb fg ${ZONES[EX[v].zone].color}">${exo(v)}</span><span class="grow"><span class="subtle">${l}</span><br><span class="nm">${esc(EX[v].name)}</span></span>${icon('right', 'chev')}</a>` : ''; }).join('');
export function exerciseView(id, workouts) {
  const e = EX[id]; if (!e) return libraryView();
  const all = exHistory(id, workouts); const hist = all.filter((h) => h.sets.length); const no = whyNot(e); const p = pref(id);
  const alts = e.pat ? alternatives(id) : { list: [] };
  const loaded = hist.some((h) => topKg(h)); const asc = [...hist].reverse();
  const val = (h) => Math.max(...h.sets.map((x) => x.reps || x.sec || 0)) / (h.mode === 'cardio' ? 60 : 1);
  const unit = isCardio(e) ? ' min' : e.type === 'time' ? ' s' : ' rép.';
  const cal = fiche(id, workouts); const rest = cal && e.steps.length > 2 ? e.steps.slice(1) : e.steps; // en calisthénie, la première étape est la position de départ
  const sg = all.length ? suggest(defaults(id), workouts) : null;
  return `${topbar({ backBtn: 'sport/exercices' })}<div class="wrap"><div class="split exo-top"><div class="exo-head">${viewer(id, { prim: e.prim, sec: e.sec, full: true })}</div><div class="exo-id">
    <p class="over" style="margin-top:var(--sp-4)">${GROUPS[e.group]}</p><h1>${esc(e.name)}</h1>
    <p class="tags" style="margin-top:var(--sp-4)"><span class="tag">${esc(gearText(e))}</span>${e.custom ? '<span class="tag">Ajouté par toi</span>' : `<span class="tag">${KINDS[e.kind]}</span><span class="tag">${DIFF[e.lvl]}</span>`}<span class="tag num">${isCardio(e) ? `${e.target / 60} min` : targetLabel(e, e.target)}</span>${cal ? cal.tag : ''}</p>
    ${no ? `<p class="note coral" style="margin-top:var(--sp-4)"><span><b>Non proposé dans tes séances.</b> ${esc(no)}.</span></p>` : ''}
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="libAddTo" data-id="${id}">${icon('plus')} Ajouter à une séance</button></div></div>
    <div class="split"><div>
      ${hasFigure(id) ? sec('Départ et arrivée', `<div class="poses"><figure>${exo(id, { pose: 0 })}<figcaption>Départ</figcaption></figure><figure>${exo(id, { pose: 1, muscles: e.prim, sec: e.sec })}<figcaption>Arrivée</figcaption></figure></div>${e.prim.length ? `<p class="subtle pose-key"><span class="key km"></span>Muscles qui travaillent. Fais tourner le personnage plus haut pour les voir de tous les côtés.</p>` : ''}`) : '<section class="sec"><p class="note"><span>Pas de démonstration pour cet exercice : tu l’as ajouté à la main.</span></p></section>'}
      ${e.steps.length ? sec('Comment faire', `${rest === e.steps ? '' : `<p style="margin-top:0"><b>Position de départ.</b> ${esc(e.steps[0])}</p>`}<ol class="steps">${rest.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${e.cues.length ? `<p><b>À garder en tête.</b> ${esc(e.cues.join('. '))}.</p>` : ''}${e.pat ? `<p><b>Respiration.</b> ${PATTERNS[e.pat][1]}</p>` : ''}`) : ''}
      ${e.err.length ? sec('Erreurs fréquentes', `<ul class="dots">${e.err.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${e.warn ? `<p class="note coral" style="margin-top:var(--sp-3)"><span><b>Précaution.</b> ${esc(e.warn)}</span></p>` : ''}${e.kneeNote && whyNot(e) === '' && (state.profile.injuries || []).some((i) => i.zone === 'genou' && i.active !== false) ? `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(e.kneeNote)}</span></p>` : ''}`) : ''}
      ${cal ? cal.safe : ''}
    </div><div>
      ${cal ? cal.prereq + cal.doses : ''}
      ${sec('Muscles', `<div class="mus-row">${muscleMap(e.prim, e.sec)}<div><p><span class="key k1"></span><b>Principaux</b><br>${esc(muscles(e.prim))}</p>${e.sec.length ? `<p><span class="key k2"></span><b>Secondaires</b><br>${esc(muscles(e.sec))}</p>` : ''}</div></div>`)}
      ${e.easier ? sec('Adapter', `<p><b>Plus facile.</b> ${esc(e.easier)}</p><p><b>Plus difficile.</b> ${esc(e.harder)}</p>${ladder(id)}`) : ''}
      ${cal ? cal.next : ''}
      ${sec('Mes performances', hist.length ? `${lineChart(asc.map((h) => ({ x: h.date, y: loaded ? topKg(h) || 0 : val(h) })), { color: 'var(--coral)', unit: loaded ? ' kg' : unit, label: 'Évolution' })}${loaded && id === 'assisted-pullup' ? '<p class="subtle">Ici, la charge est une aide : quand la courbe descend, tu progresses.</p>' : ''}
        ${loaded ? `<h3 class="mini-h">Meilleure série</h3>${lineChart(asc.map((h) => ({ x: h.date, y: val(h) })), { color: 'var(--dusk)', unit, decimals: 0, label: 'Répétitions' })}` : ''}
        <div class="list">${hist.slice(0, 6).map((h) => `<div class="list-item"><span class="grow"><span class="nm num">${setsText(h)}</span><br><span class="subtle">${esc(shortDate(h.date))}, ${esc(h.title)}</span></span></div>`).join('')}</div>
        ${sg ? `<p class="note sage" style="margin-top:var(--sp-3)"><span><b>Prochaine fois.</b> ${esc(sg.text)} ${esc(sg.why)}</span></p>` : ''}` : empty('Tes charges et répétitions s’afficheront ici après une séance.', { art: 'pierres', row: true }))}
    </div></div>
    ${sec('Alternatives', alts.list.length ? `<div class="alts">${alts.list.slice(0, 6).map((x) => altCard(x, null)).join('')}</div>` : empty(`${e.custom ? 'Pas d’équivalence calculable pour un exercice ajouté à la main.' : 'Aucun équivalent fiable dans la bibliothèque avec tes restrictions actuelles.'}`, { art: 'loupe', row: true }))}
    ${sec('Mes préférences', `<div class="chips wrap">${PREFS.map(([k, l, i]) => `<button class="chip" data-a="libPref" data-id="${id}" data-k="${k}" aria-pressed="${!!p[k]}">${icon(i)} ${l}</button>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">Les propositions et les alternatives en tiennent compte.</p>
      ${e.custom ? `<button class="txt-btn" data-a="libDel" data-id="${id}">${icon('trash')} Supprimer cet exercice</button>` : ''}`)}</div>`;
}

export const libActions = {
  libGroup(el) { f.group = el.dataset.v; app.refresh(); },
  libFilters() { filterSheet(); },
  libNew() { customSheet(); },
  async libAdd(el) { if (!(await confirmTech(el.dataset.id))) return; await add(pickFor, el.dataset.id); toast('Ajouté à la séance'); app.refresh(); },
  libAddTo(el) {
    const id = el.dataset.id; const l = state.sessions;
    const s = openSheet({ title: 'Ajouter à une séance', body: `${l.length ? `<div class="list">${l.map((x) => `<button class="list-item" data-a="to" data-v="${x.id}"><span class="grow nm">${esc(x.name)}</span>${icon('plus')}</button>`).join('')}</div>` : '<p class="muted">Tu n’as pas encore créé de séance.</p>'}<a class="btn secondary block" style="margin-top:var(--sp-3)" href="#/sport/mes-seances">Mes séances</a>`,
      actions: { to: async (b) => { if (!(await confirmTech(id))) return; await add(b.dataset.v, id); s.close(); toast('Ajouté à la séance'); } } });
  },
  async libPref(el) {
    const { id, k } = el.dataset; const cur = { ...pref(id) }; cur[k] = !cur[k]; if (k === 'fav' && cur.fav) cur.avoid = false; if (k === 'avoid' && cur.avoid) cur.fav = false;
    if (k === 'keep' && cur.keep) cur.vary = false; if (k === 'vary' && cur.vary) cur.keep = false; if (k === 'meh' && cur.meh) cur.liked = false;
    await saveExPrefs({ ...state.exPrefs, [id]: cur }); app.refresh();
  },
  async libDel(el) {
    if (!(await confirmSheet({ title: 'Supprimer cet exercice ?', message: 'Il sera retiré de tes séances. Ton historique garde les séries déjà faites.', confirm: 'Supprimer', danger: true }))) return;
    const id = el.dataset.id; for (const s of state.sessions.filter((x) => x.items.some((i) => i.ex === id))) await putSession({ ...s, items: s.items.filter((i) => i.ex !== id) });
    await saveCustomEx(state.customEx.filter((c) => c.id !== id)); app.go('sport/exercices');
  },
  peek: (el) => peek(el.dataset.id),
};
export const libChanges = {
  libQ(el) { f.q = el.value; const box = document.getElementById('lib-list'); if (box) box.innerHTML = listHtml(); },
};
export { allowed };
