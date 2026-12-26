// Espace Calisthénie : accueil, fondamentaux, figures, niveau, séances, progrès. Règles dans js/core/calis.js.
// Les figures réutilisent l'écran des parcours (paths.js) ; les séances réutilisent la séance en cours et l'éditeur.
import { empty } from '../art/blank.js';
import { state, allWorkouts, putSession, saveCalis } from '../core/state.js';
import { shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, dash, cell, hub, kpis } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, plural, bar } from '../core/ui.js';
import { curves } from '../core/charts.js';
import { figure, exo, animateFigures } from '../art/figure.js';
import { EX, ZONES } from '../data/exercises.js';
import { DIFF } from '../data/library.js';
import { REQ } from '../data/calis.js';
import { PATH } from '../data/paths.js';
import { FAMILIES, FIGURES, LINKED, PILLARS, LEVELS, AIMS, PRESETS, SAFE, STOP, SOURCES } from '../data/calis-figures.js';
import { uid } from '../core/db.js';
import { fits, allowed, whyNot, gearText, minutesOf, setsText } from '../core/training.js';
import { mine, active, progressOf } from '../core/coaching.js';
import { coachNow, applied } from '../core/coachday.js';
import { paused } from '../core/pause.js';
import * as C from '../core/calis.js';
import { pauseNote } from './pause.js';
import { liveBanner } from './sessions.js';
import { startLive } from './live.js';
import { pathView, seg, row, PLACE_SEG } from './paths.js';
import { app } from '../app.js';

const HOME = 'sport/calisthenie';
const chip = (a, v, l, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
const tag = (s) => { const [l, c] = C.STATUS[s]; return `<span class="tag ${c}">${s === 'verrou' ? icon('lock') : s === 'ok' ? icon('check') : ''}${l}</span>`; };
const ex = (id) => `<a class="link" href="#/sport/exercice/${id}">${esc(EX[id].name)}</a>`;
const thumb = (id) => `<span class="thumb fg ${ZONES[EX[id].zone].color}">${exo(id)}</span>`;
const low = (t) => (/^[A-Z]-/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1)); // « L-sit » garde sa majuscule
let show = 'moi'; // fondamentaux : 'moi' (mon matériel), 'rien' (sans matériel), 'tout'

export const safeNote = () => `<p class="note" style="margin-top:var(--sp-4)">${icon('alert')}<span>${STOP}</span></p>`;
const BY = { seance: 'vu en séance', test: 'déclaré par toi', variante: 'acquis avec une variante plus difficile' };

// Prérequis d'une figure ou d'un exercice, avec leur état
const reqRow = (r, ws) => { const m = C.met(r, ws); const [id] = r; return `<a class="list-item" href="#/sport/exercice/${id}">${thumb(id)}<span class="grow"><span class="nm">${esc(EX[id].name)}</span><br><span class="subtle num">${C.reqText(r)}</span>${m.ok ? `<span class="subtle">, ${BY[m.by]}</span>` : m.pain ? '<span class="subtle">, en attente : gêne récente</span>' : m.days ? '<span class="subtle">, réussi un jour sur deux</span>' : ''}</span><span class="tag ${m.ok ? 'sage' : ''}">${m.ok ? icon('check') : ''}${m.ok ? 'Acquis' : 'À préparer'}</span></a>`; };
export function reqList(info, ws) {
  return sec('Avant de commencer', `<p class="muted" style="margin-top:0">${info.lack.length ? 'Ces bases protègent tes articulations. Travaille-les d’abord : la figure s’ouvrira toute seule.' : 'Les bases sont là : tu peux commencer.'}</p><div class="list">${info.f.req.map((r) => reqRow(r, ws)).join('')}</div>
    ${info.lack.length ? `<div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="calPrep" data-id="${info.f.id}">${icon('play')} Préparer ces bases</button><button class="btn secondary block" data-a="calKnow" data-id="${info.f.id}">Je sais déjà le faire</button></div>` : ''}`);
}
export const bridgeSec = (f) => (f.bridge?.length ? sec('Ce qui aide', `<div class="list">${f.bridge.map((b) => `<a class="list-item" href="#/${b.href}"><span class="grow"><span class="nm">${esc(b.name)}</span><br><span class="subtle">${esc(b.why)}</span></span>${icon('right', 'chev')}</a>`).join('')}</div>`) : '');

// Une phrase pour le raccourci de l'espace Sport
export function calisNow() { const id = active().find((x) => PATH[x].group === 'calis' && !mine(x).finished); return id ? `${esc(PATH[id].name)}, étape ${mine(id).step + 1}` : 'Force, équilibre et figures'; }

// ---------- Capacités ----------
const segs = (p) => `<span class="cal-seg ${p.off ? 'off' : ''}" aria-hidden="true">${[0, 1, 2].map((k) => `<i class="${!p.off && p.started && k <= p.lvl ? 'on' : ''}"></i>`).join('')}</span>`;
const lvlText = (p) => (p.off === 'barre' ? 'Sans barre, non évalué' : p.off === 'soin' ? 'Mis de côté, zone à protéger' : p.started ? LEVELS[p.lvl] : 'À découvrir');
const caps = (l) => `<div class="cal-caps">${l.list.map((p) => `<div><span class="nm">${p.name}</span>${segs(p)}<span class="subtle">${lvlText(p)}</span></div>`).join('')}</div>`;

// ---------- Accueil du module ----------
function figRow(f, ws) {
  const i = C.figureInfo(f.id, ws); const s = i.on ? f.steps[i.m.step] : null;
  return `<a class="list-item" href="#/${HOME}/figures/${f.id}"><span class="thumb fg ${{ peach: 'coral', butter: 'sun', sage: 'sage' }[f.tone]}">${figure(f.cover)}</span><span class="grow"><span class="nm">${esc(f.name)}</span><br><span class="subtle">${i.done ? 'Acquis' : s ? `Étape ${i.m.step + 1} sur ${f.steps.length} : ${esc(s.name.toLowerCase())}` : i.open ? 'Tu as les bases pour commencer' : `À préparer : ${plural(i.lack.length, 'base manquante', 'bases manquantes')}`}</span></span>${i.on || i.done || i.open ? icon('right', 'chev') : icon('lock', 'chev')}</a>`;
}
const presetCard = (p, ws) => { const r = C.build(p, ws); const main = r.body?.find((i) => EX[i.ex].kind !== 'mob')?.ex || p.cover; return `<button class="prog ${{ complet: 'coral', haut: 'coral', bas: 'sage', centre: 'sun', appuis: 'plum', endurance: 'sage' }[p.aim]}" data-a="calPreset" data-v="${p.id}"><span class="t"><span class="eyebrow num">${r.items.length ? `environ ${minutesOf(r.items)} min` : 'Indisponible ici'}</span><h3>${p.name}</h3><span class="subtle">${AIMS[p.aim].hint}</span></span>${figure(main)}</button>`; };

async function homeView(ws) {
  const l = C.levels(ws); const on = active().filter((id) => PATH[id].group === 'calis' && !mine(id).finished); const dec = await coachNow({ workouts: ws }); const soft = applied(dec); const past = C.past(ws); const off = paused('seances');
  const id = on[0]; const s = id ? PATH[id].steps[mine(id).step] : null; const g = id ? progressOf(id, ws) : null;
  const first = !l.started && !past.length;
  const today = first ? ['Commence par faire le point', 'Quelques questions, sans test à faire : tes séances partent de ce que tu sais déjà.', `<button class="btn block" data-a="calAsk">Faire le point</button><button class="btn secondary block" data-a="calPreset" data-v="base">Essayer une séance facile</button>`]
    : s ? [esc(PATH[id].name), `${g.ready ? 'Objectif atteint : tu peux choisir de passer à la suite.' : `Étape ${mine(id).step + 1} : ${esc(s.name.toLowerCase())}, ${C.reqText([s.ex, s.sets, s.goal])}.`}`, `<a class="btn block" href="#/${HOME}/figures/${id}">Continuer</a><button class="btn secondary block" data-a="calPreset" data-v="base">Plutôt une séance complète</button>`]
    : ['Une séance à ton niveau', 'Elle prend, pour chaque geste, la variante où tu en es.', `<button class="btn block" data-a="calPreset" data-v="base">Voir la séance</button><a class="btn secondary block" href="#/${HOME}/figures">Choisir une figure</a>`];
  const figs = [...on.map((x) => PATH[x]), ...FIGURES.filter((f) => !on.includes(f.id)).sort((a, b) => C.figureInfo(a.id, ws).lack.length - C.figureInfo(b.id, ws).lack.length)].slice(0, 4);
  return page(banner({ tone: 'peach', back: 'sport', title: 'Calisthénie', sub: 'La force et l’équilibre, avec ton propre poids.', art: figure(s ? s.ex : 'crow', { live: true }) }), `${liveBanner()}${pauseNote(['seances', 'activite'], 'Rien n’est attendu. Tout reste accessible si tu en as envie.')}
    ${dash(cell(6, 12, `<section class="sec act"><p class="over" style="margin:0">${off ? 'Si tu en as envie' : 'Pour toi, maintenant'}</p><h2>${today[0]}</h2><p>${today[1]}</p>
      ${soft && !off ? `<p class="note"><span><b>${esc(soft.title)}.</b> ${esc(soft.text)}</span></p>` : ''}<div class="stack-sm" style="margin-top:var(--sp-4)">${today[2]}</div></section>`),
    cell(6, 12, sec(l.lvl == null || !l.started ? 'Mon niveau' : `Niveau ${LEVELS[l.lvl].toLowerCase()}`, caps(l), { link: `<a class="link" href="#/${HOME}/niveau">Détail</a>` })),
    cell(12, 12, sec('Séances prêtes', `<div class="progs">${PRESETS.map((p) => presetCard(p, ws)).join('')}</div><div class="cal-two"><button class="btn secondary block" data-a="calBuild">${icon('clock')} Selon mon temps</button><button class="btn secondary block" data-a="calPick">${icon('list')} Choisir mes exercices</button></div>`)),
    cell(6, 12, sec('Figures', `<div class="list">${figs.map((f) => figRow(f, ws)).join('')}</div>`, { link: `<a class="link" href="#/${HOME}/figures">Toutes</a>` })),
    cell(6, 12, sec('Explorer', hub([
      [`${HOME}/fondamentaux`, 'list', 'coral', 'Fondamentaux', 'Chaque mouvement, du plus simple au plus dur'], [`${HOME}/seances`, 'history', 'sun', 'Mes séances', past.length ? plural(past.length, 'séance faite', 'séances faites') : 'Les tiennes et les précédentes'],
      [`${HOME}/progres`, 'progress', 'sage', 'Mes progrès', 'Acquis, courbes, objectifs'], ['sport/parcours', 'target', 'plum', 'Mobilité et stabilité', 'Ce qui prépare les figures'],
      ['sport/videos/pilates', 'play', 'sky', 'Pilates', 'Un complément pour le centre'], ['sport/mes-seances', 'dumbbell', 'coral', 'Renforcement', 'Haltères, élastiques et salle']]))))}
    ${safeNote()}`);
}

// ---------- Fondamentaux ----------
const pass = (id) => show === 'tout' || (show === 'rien' ? EX[id].gear.every((g) => g === 'corps' || g === 'tapis') : fits(EX[id], 'maison'));
function familiesView(ws) {
  return page(banner({ tone: 'butter', back: HOME, title: 'Fondamentaux', sub: 'Choisis une famille : les mouvements vont du plus simple au plus exigeant.', art: figure('pushup', { live: true }) }), sec('', `<div class="cal-fams">${FAMILIES.map((f) => { const ok = f.ids.filter((id) => C.mastered(id, ws).ok).length; return `<a href="#/${HOME}/fondamentaux/${f.id}"><span class="thumb fg">${figure(f.cover)}</span><span class="grow"><span class="nm">${f.name}</span><span class="subtle">${f.hint}</span><span class="subtle num">${plural(f.ids.length, 'mouvement', 'mouvements')}${ok ? `, ${plural(ok, 'acquis', 'acquis')}` : ''}</span></span></a>`; }).join('')}</div>`) + safeNote());
}
function familyView(fid, ws) {
  const f = FAMILIES.find((x) => x.id === fid); if (!f) return familiesView(ws); const l = f.ids.filter(pass);
  return page(banner({ tone: 'butter', back: `${HOME}/fondamentaux`, title: f.name, sub: f.hint, art: figure(f.cover, { live: true }) }), `<section class="sec">${seg('calShow', [['moi', 'Mon matériel'], ['rien', 'Sans matériel'], ['tout', 'Tout']], show)}
    ${l.length ? `<ol class="path-steps cal-ladder">${l.map((id, k) => { const e = EX[id]; const s = C.status(id, ws); const no = whyNot(e); return `<li class="${s === 'ok' ? 'done' : ''}"><a href="#/sport/exercice/${id}">${thumb(id)}<span class="grow"><span class="nm">${esc(e.name)}</span><br><span class="subtle">${DIFF[e.lvl]}${e.gear.some((g) => !['corps', 'tapis'].includes(g)) ? `, ${esc(gearText({ gear: e.gear.filter((g) => !['corps', 'tapis'].includes(g)) }).toLowerCase())}` : ''}${no ? `<br>${esc(no)}` : ''}</span></span>${tag(s)}</a></li>`; }).join('')}</ol>` : empty('Aucun mouvement de cette famille avec ce choix.', { art: 'loupe', row: true })}
    <p class="hint" style="margin-top:var(--sp-3)">« À préparer » : quelques bases d’abord. La fiche dit lesquelles.</p></section>${safeNote()}`);
}

// ---------- Figures ----------
function figuresView(ws) {
  const info = FIGURES.map((f) => C.figureInfo(f.id, ws)); const part = (t, l) => (l.length ? sec(t, `<div class="list">${l.map((i) => figRow(i.f, ws)).join('')}</div>`) : '');
  return page(banner({ tone: 'sage', back: HOME, title: 'Figures', sub: 'Chaque figure se construit étape par étape, à partir de bases solides.', art: figure('handstand', { live: true }) }), `<div class="split"><div>
    ${part('En cours', info.filter((i) => i.on))}${part('Accessibles', info.filter((i) => !i.on && !i.done && i.open))}${part('Acquises', info.filter((i) => i.done))}
    ${sec('Déjà dans Apprendre', `<div class="list">${LINKED.map((x) => { const m = mine(x.id); return `<a class="list-item" href="#/sport/parcours/${x.id}"><span class="thumb fg">${figure(PATH[x.id].cover)}</span><span class="grow"><span class="nm">${x.name}</span><br><span class="subtle">${m && !m.stopped && !m.finished ? `Étape ${m.step + 1} sur ${PATH[x.id].steps.length}` : x.sub}</span></span>${icon('right', 'chev')}</a>`; }).join('')}</div>`)}</div><div>
    ${part('À préparer', info.filter((i) => !i.on && !i.done && !i.open))}
    <p class="hint" style="margin-top:var(--sp-4)">Une ou deux figures à la fois suffisent. Aucune n’est nécessaire pour être en forme.</p></div></div>${safeNote()}`);
}

// ---------- Niveau ----------
function levelView(ws) {
  const l = C.levels(ws); const nl = l.lvl == null || l.lvl === 2 ? null : LEVELS[l.lvl + 1].toLowerCase();
  return page(banner({ tone: 'butter', back: HOME, title: 'Mon niveau', sub: l.lvl == null ? 'Il me manque des capacités évaluables pour donner un niveau général.' : l.started ? `${LEVELS[l.lvl]}, d’après ce que tu sais faire.` : 'À découvrir, sans se presser.', art: figure('one-leg-reach', { live: true }) }), `<div class="split"><div>
    <section class="sec act"><h2>${l.lvl === 2 ? 'Tu maîtrises des gestes avancés' : l.started && nl ? `Vers le niveau ${nl}` : 'Faire le point'}</h2>
      <p>${l.started && nl ? `Il faut ${plural(l.need, 'capacité', 'capacités')} à ce niveau. Tu en as ${l.have}.` : 'Quelques questions sur ce que tu sais déjà faire, proprement et sans douleur.'}</p>
      ${l.started && nl ? bar(l.have / l.need) : ''}<button class="btn block" style="margin-top:var(--sp-4)" data-a="calAsk">${l.started ? 'Mettre à jour' : 'Commencer'}</button></section>
    ${sec('Comment c’est calculé', '<p style="margin-top:0">Un geste est acquis quand tu l’as réussi deux jours différents, avec une bonne technique et sans douleur. Ce que tu déclares compte aussi, et reste indiqué comme tel.</p><p>Le temps passé ne compte pas. Une capacité peut rester en retrait, et une zone à protéger n’est jamais retenue contre toi.</p>')}</div>
    <div>${sec('Par capacité', `<div class="list cal-pil">${l.list.map((p) => `<div class="list-item"><span class="thumb fg">${figure(PILLARS.find((x) => x.id === p.id).cover)}</span><span class="grow"><span class="row between"><span class="nm">${p.name}</span>${segs(p)}</span><span class="subtle">${lvlText(p)}${p.proof ? ` : ${esc(low(EX[p.proof[0]].name))}, ${BY[p.by]}` : ''}</span>
      ${p.off === 'barre' ? '<br><button class="txt-btn" data-a="calGym">J’ai accès à une barre</button>' : p.next ? `<br><span class="small">Prochain repère : ${ex(p.next[0])}, <span class="num">${C.reqText(p.next)}</span></span>` : ''}</span></div>`).join('')}</div>`)}</div></div>`);
}
async function askSheet() {
  const ws = await allWorkouts(); await C.clearNo(); let k = 0; let q = null; let n = 0;
  const find = () => { q = null; while (k < PILLARS.length && !(q = C.nextAsk(PILLARS[k], ws))) k += 1; };
  const body = () => { if (!q) { const l = C.levels(ws); return `<p style="margin-top:0">${l.lvl == null ? 'C’est noté. Tes séances partent maintenant de ces bases.' : `Aujourd’hui, ton point de départ est <b>${LEVELS[l.lvl].toLowerCase()}</b>. Il évoluera avec tes séances.`}</p>${caps(l)}<button class="btn block" style="margin-top:var(--sp-4)" data-a="end">Terminer</button>`; }
    const r = C.master(q); const e = EX[q]; return `<p class="over" style="margin:0">${PILLARS[k].name}</p>${exo(q, { live: true, cls: 'sheet-fig' })}<h3>${esc(e.name)}</h3><p class="muted">${esc(e.steps[0])} ${esc(e.steps[1] || '')}</p><p><b>Sais-tu déjà faire ${C.reqText(r)}, proprement et sans douleur ?</b></p>
      <div class="stack-sm"><button class="btn block" data-a="no">Pas encore, ou je ne sais pas</button><button class="btn secondary block" data-a="yes">Oui</button></div><p class="hint" style="margin-top:var(--sp-3)">Inutile d’essayer maintenant, muscles froids. En cas de doute, réponds « pas encore ».</p>`; };
  const go = (yes) => async () => { await C.setTest(q, yes); n += 1; if (!yes) k += 1; find(); s.update(body); s.el.scrollTop = 0; animateFigures(); };
  find(); const s = openSheet({ title: 'Faire le point', body, onClose: () => app.refresh(), actions: { yes: go(true), no: go(false), end: () => { s.close(); if (n) toast('Point de départ enregistré'); } } }); animateFigures();
}

// ---------- Construire une séance ----------
const locOf = () => state.calis.place || 'maison';
async function buildSheet(init = {}) {
  const ws = await allWorkouts(); const v = { aim: 'complet', minutes: 20, place: locOf(), ...init }; let r;
  const body = () => { r = C.build(v, ws); return `<h3 class="mini-h" style="margin-top:0">Je veux travailler</h3><div class="chips wrap">${Object.entries(AIMS).map(([k, a]) => chip('aim', k, a.name, v.aim === k)).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">${AIMS[v.aim].hint}</p>
    <h3 class="mini-h">Durée, en minutes</h3>${seg('min', [10, 15, 20, 30, 45].map((n) => [n, n]), v.minutes)}<h3 class="mini-h">Où ?</h3>${seg('where', PLACE_SEG, v.place)}
    ${r.items.length ? `<p class="muted" style="margin:var(--sp-4) 0 0">Environ ${minutesOf(r.items)} min, avec échauffement et retour au calme.</p><div class="list" style="margin-top:var(--sp-2)">${r.items.map(row).join('')}</div>` : ''}
    ${r.notes.map((n) => `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(n)}</span></p>`).join('')}
    <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="start" ${r.items.length ? '' : 'disabled'}>${icon('play')} Commencer</button><button class="btn secondary block" data-a="keep" ${r.items.length ? '' : 'disabled'}>Garder et personnaliser</button></div>`; };
  const name = () => init.name || `${AIMS[v.aim].name}, ${v.minutes} min`; const rec = () => ({ id: uid(), name: name(), cat: 'calis', place: v.place, goal: 'geste', items: r.items, createdAt: Date.now() });
  const set = (k, num) => (el) => { v[k] = num ? Number(el.dataset.v) : el.dataset.v; if (k !== 'place') init.name = null; else saveCalis({ place: v.place }); s.update(body); };
  const s = openSheet({ title: init.name || 'Séance de calisthénie', wide: true, body, actions: { aim: set('aim'), min: set('minutes', 1), where: set('place'),
    start: async () => { s.close(); await startLive({ ...rec(), id: `cal:${v.aim}` }); },
    keep: async () => { const x = await putSession(rec()); s.close(); toast('Séance enregistrée'); app.go(`sport/modele/${x.id}`); } } });
}
// Exercices choisis un par un, dans l'ordre où on les touche
async function pickSheet() {
  const ws = await allWorkouts(); const v = { fam: FAMILIES[0].id, place: locOf(), ids: [] };
  const line = (id) => { const e = EX[id]; const on = v.ids.includes(id); const st = C.status(id, ws); const shut = st === 'verrou' || st === 'pause' || !allowed(e); const why = whyNot(e) || (st === 'pause' ? 'Gêne récente' : st === 'verrou' ? `D’abord : ${C.missing(id, ws).map((r) => low(EX[r[0]].name)).join(', ')}` : `${DIFF[e.lvl]}`);
    return shut ? `<a class="list-item" href="#/sport/exercice/${id}">${thumb(id)}<span class="grow"><span class="nm">${esc(e.name)}</span><br><span class="subtle">${esc(why)}</span></span>${icon('lock', 'chev')}</a>` : `<button class="list-item" data-a="tog" data-v="${id}" aria-pressed="${on}">${thumb(id)}<span class="grow"><span class="nm">${esc(e.name)}</span><br><span class="subtle">${esc(why)}</span></span><span class="cal-check ${on ? 'on' : ''}">${icon(on ? 'check' : 'plus')}</span></button>`; };
  const body = () => { const l = FAMILIES.find((f) => f.id === v.fam).ids.filter((id) => fits(EX[id], v.place)); const items = v.ids.length ? C.compose(v.ids, v.place, ws) : [];
    return `${seg('where', PLACE_SEG, v.place)}<div class="chips wrap" style="margin-top:var(--sp-3)">${FAMILIES.map((f) => chip('fam', f.id, f.name, v.fam === f.id)).join('')}</div><div class="list" style="margin-top:var(--sp-3)">${l.map(line).join('') || empty('Aucun mouvement ici avec ton matériel.', { art: 'loupe', row: true })}</div>
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="make" ${v.ids.length ? '' : 'disabled'}>${v.ids.length ? `Créer ma séance : ${plural(v.ids.length, 'exercice', 'exercices')}, ${minutesOf(items)} min` : 'Choisis au moins un exercice'}</button>`; };
  const s = openSheet({ title: 'Choisir mes exercices', wide: true, body, actions: { where: (el) => { v.place = el.dataset.v; v.ids = v.ids.filter((id) => fits(EX[id], v.place)); saveCalis({ place: v.place }); s.update(body); }, fam: (el) => { v.fam = el.dataset.v; s.update(body); animateFigures(); },
    tog: (el) => { const id = el.dataset.v; v.ids = v.ids.includes(id) ? v.ids.filter((x) => x !== id) : [...v.ids, id]; s.update(body); },
    make: async () => { const x = await putSession({ id: uid(), name: 'Ma séance de calisthénie', cat: 'calis', place: v.place, goal: 'geste', items: C.compose(v.ids, v.place, ws), createdAt: Date.now() }); s.close(); toast('Séance créée'); app.go(`sport/modele/${x.id}`); } } });
}
function pastRow(w) {
  const f = w.ex?.find((i) => EX[i.ex] && EX[i.ex].kind !== 'mob')?.ex;
  return `<div class="list-item"><a class="grow row" href="#/sport/bilan/${w.id}" style="text-decoration:none"><span class="thumb fg">${f ? figure(f) : icon('arm')}</span><span class="grow"><span class="nm">${esc(w.title)}</span><br><span class="subtle">${esc(shortDate(w.date))}, ${w.minutes || '—'} min</span></span></a>${w.path ? '' : `<button class="btn small secondary" data-a="calRedo" data-id="${w.id}">Refaire</button>`}</div>`;
}
function sessionsView(ws) {
  const mineS = state.sessions.filter((s) => s.cat === 'calis').sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)); const past = C.past(ws);
  return page(banner({ tone: 'peach', back: HOME, title: 'Mes séances', sub: 'Prêtes, créées par toi, ou à refaire.', art: figure('mountain-climber', { live: true }) }), `${liveBanner()}
    <section class="sec"><div class="stack-sm"><button class="btn block" data-a="calBuild">${icon('clock')} Selon mon temps et mon but</button><button class="btn secondary block" data-a="calPick">${icon('list')} Choisir mes exercices</button></div></section>
    <div class="split"><div>${sec('Créées par moi', mineS.length ? `<div class="list">${mineS.map((s) => { const f = s.items.find((i) => EX[i.ex])?.ex; return `<div class="list-item"><a class="grow row" href="#/sport/modele/${s.id}" style="text-decoration:none"><span class="thumb fg">${f ? figure(f) : icon('arm')}</span><span class="grow"><span class="nm">${esc(s.name)}</span><br><span class="subtle">${plural(s.items.length, 'exercice', 'exercices')}, ${s.items.length ? minutesOf(s.items) : 0} min</span></span></a>${s.items.length ? `<button class="icon-btn solid" data-a="sesGo" data-id="${s.id}" aria-label="Commencer ${esc(s.name)}">${icon('play')}</button>` : ''}</div>`; }).join('')}</div>` : empty('Tes séances de calisthénie apparaîtront ici. Elles restent aussi dans « Mes séances ».', { art: 'sentier', row: true }))}</div>
    <div>${sec('Séances précédentes', past.length ? `<div class="list">${past.slice(0, 12).map(pastRow).join('')}</div>` : empty('Aucune séance faite pour l’instant.', { art: 'pierres', row: true }))}</div></div>
    ${sec('Séances prêtes', `<div class="progs">${PRESETS.map((p) => presetCard(p, ws)).join('')}</div>`)}`);
}

// ---------- Objectifs et progrès ----------
const goalRow = (g, ws) => { const s = C.goalState(g, ws); return `<div class="list-item"><a href="#/sport/exercice/${g.ex}" aria-label="Voir ${esc(EX[g.ex].name)}">${thumb(g.ex)}</a><span class="grow"><span class="nm">${esc(EX[g.ex].name)}</span><br><span class="subtle num">${s.done ? `Atteint : ${C.amount(g.ex, s.best)}` : s.best ? `${C.amount(g.ex, s.best)} sur ${g.n}` : `Objectif : ${C.amount(g.ex, g.n)} d’affilée`}</span>${bar(s.pct)}</span><button class="icon-btn ghost" data-a="calGoalDrop" data-id="${g.id}" aria-label="Retirer cet objectif">${icon('x')}</button></div>`; };
async function goalSheet(id = null) {
  const ws = await allWorkouts(); const ids = FAMILIES.flatMap((f) => f.ids).filter((x) => EX[x].kind !== 'mob' && allowed(EX[x]) && ['ok', 'cours', 'pret'].includes(C.status(x, ws)));
  const v = { ex: id || ids[0], n: 0 }; const start = () => { const b = C.best(v.ex, ws); v.n = b ? b + (C.isTime(v.ex) ? 5 : 2) : C.master(v.ex)[2]; }; start();
  const body = () => `${id ? '' : `<div class="field"><label for="cal-ex">Exercice</label><select id="cal-ex" class="input" data-c="ex">${FAMILIES.map((f) => { const l = f.ids.filter((x) => ids.includes(x)); return l.length ? `<optgroup label="${esc(f.name)}">${l.map((x) => `<option value="${x}" ${v.ex === x ? 'selected' : ''}>${esc(EX[x].name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></div>`}
    ${exo(v.ex, { live: true, cls: 'sheet-fig' })}<div class="row between"><span>${C.isTime(v.ex) ? 'Secondes tenues' : 'Répétitions d’affilée'}<br><span class="subtle">${C.best(v.ex, ws) ? `Ta meilleure série propre : ${C.amount(v.ex, C.best(v.ex, ws))}` : 'Pas encore de résultat noté'}</span></span><div class="stepper"><button data-a="less" aria-label="Moins">${icon('minus')}</button><span class="val num">${v.n}</span><button data-a="more" aria-label="Plus">${icon('plus')}</button></div></div>
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="save">Garder cet objectif</button><p class="hint" style="margin-top:var(--sp-3)">Sans date limite. Une seule série propre suffit pour l’atteindre.</p>`;
  const by = () => (C.isTime(v.ex) ? 5 : 1); const up = () => { s.update(body); animateFigures(); };
  const s = openSheet({ title: id ? esc(EX[id].name) : 'Mon objectif', body, changes: { ex: (el) => { v.ex = el.value; start(); up(); } }, actions: { less: () => { v.n = Math.max(1, v.n - by()); up(); }, more: () => { v.n = Math.min(300, v.n + by()); up(); },
    save: async () => { await C.addGoal(v.ex, v.n); s.close(); toast('Objectif gardé'); app.refresh(); } } }); animateFigures();
}
function progressView(ws) {
  const p = C.progress(ws); const l = C.levels(ws); const last = [...p.tried].filter((id) => EX[id].kind !== 'mob').sort((a, b) => C.hist(b, ws)[0].date.localeCompare(C.hist(a, ws)[0].date)).slice(0, 6); const gs = C.goals();
  const COL = ['var(--coral)', 'var(--dusk)', 'var(--sage)'];
  return page(banner({ tone: 'sage', back: HOME, title: 'Mes progrès', sub: 'Ce que tu sais faire aujourd’hui, à ton rythme.', art: figure('l-sit', { live: true }) }), `
    ${kpis([[p.ok.length, '', p.ok.length > 1 ? 'mouvements acquis' : 'mouvement acquis'], [p.tried.length, '', p.tried.length > 1 ? 'mouvements essayés' : 'mouvement essayé'], [p.month, '', p.month > 1 ? 'séances en 30 jours' : 'séance en 30 jours'], [p.minutes, 'min', 'en 30 jours']])}
    <div class="split"><div>${sec('Mes objectifs', `${gs.length ? `<div class="list">${gs.map((g) => goalRow(g, ws)).join('')}</div>` : empty('Choisis un mouvement et un nombre qui te font envie.', { art: 'pierres', row: true })}<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="calGoal">${icon('plus')} Ajouter un objectif</button>`)}
      ${sec('Mes capacités', caps(l), { link: `<a class="link" href="#/${HOME}/niveau">Détail</a>` })}
      ${sec('Mouvements acquis', p.ok.length ? `<div class="list">${p.ok.map((id) => `<a class="list-item" href="#/sport/exercice/${id}">${thumb(id)}<span class="grow"><span class="nm">${esc(EX[id].name)}</span><br><span class="subtle">${BY[C.mastered(id, ws).by]}</span></span>${icon('right', 'chev')}</a>`).join('')}</div>` : empty('Un mouvement apparaît ici après deux jours réussis, ou quand tu le déclares.', { art: 'pierres', row: true, }))}</div>
    <div>${sec('Évolution', last.length ? curves(last.map((id, k) => [esc(EX[id].name), p.points(id), { color: COL[k % 3], unit: C.isTime(id) ? ' s' : ' rép.', decimals: 0 }])) + '<p class="hint" style="margin-top:var(--sp-3)">Meilleure série de chaque séance. Une baisse après une pause est normale.</p>' : empty('Tes courbes commencent à la première séance.', { art: 'courbe' }))}
      ${sec('Historique', p.tried.length ? `<div class="list">${last.map((id) => { const h = C.hist(id, ws).find((x) => x.sets.length); return `<a class="list-item" href="#/sport/exercice/${id}"><span class="grow"><span class="nm">${esc(EX[id].name)}</span><br><span class="subtle">${esc(shortDate(h.date))} : <span class="num">${esc(setsText(h))}</span></span></span>${tag(C.status(id, ws))}</a>`; }).join('')}</div>` : empty('Rien pour l’instant, et rien ne presse.', { art: 'sentier', row: true }), { link: '<a class="link" href="#/sport/historique">Tout voir</a>' })}</div></div>
    ${sec('D’où viennent ces repères', `<p style="margin-top:0">Les étapes et les seuils sont des repères généraux et prudents. Ils ne remplacent pas l’avis d’un coach, d’un kiné ou d’un médecin. Les démonstrations sont des animations, pas des vidéos filmées.</p><ul class="dots cal-src">${SOURCES.map((s) => `<li>${esc(s.say)} <a class="link" href="${s.url}" target="_blank" rel="noopener">${esc(s.org)}, ${esc(s.title.toLowerCase())}</a></li>`).join('')}</ul>`, { cls: 'quiet' })}`);
}

// ---------- Compléments de la fiche d'exercice (library.js) ----------
export function fiche(id, ws) {
  if (!C.inModule(id)) return null; const e = EX[id]; const st = C.status(id, ws); const req = REQ[id] || []; const opens = Object.keys(REQ).filter((x) => REQ[x].some((r) => r[0] === id)); const f = C.figureOf(id); const d = C.doses(id); const m = C.met(C.master(id), ws);
  return { tag: tag(st),
    doses: d.length ? sec('Séries et repos', `<div class="cal-doses">${d.map(([n, s, r]) => `<div><span>${n}</span><b class="num">${s}</b><span class="subtle num">repos ${r} s</span></div>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">Repères généraux. Garde toujours une ou deux répétitions en réserve.</p>`) : '',
    prereq: req.length ? sec('Prérequis', `<div class="list">${req.map((r) => reqRow(r, ws)).join('')}</div>${C.missing(id, ws).length ? '<p class="hint" style="margin-top:var(--sp-3)">Tant qu’il en manque, l’exercice n’est pas proposé dans tes séances.</p>' : ''}`) : '',
    next: sec('Progresser', `<p style="margin-top:0">${m.ok ? `Acquis, ${BY[m.by]}.` : `Acquis quand tu réussis <b class="num">${C.reqText(C.master(id))}</b> deux jours différents, avec une bonne technique et sans douleur.`} ${m.ok || st === 'verrou' ? '' : `<button class="txt-btn" data-a="calSay" data-id="${id}">Je sais déjà le faire</button>`}</p>${opens.length ? `<p><b>Prépare à :</b> ${opens.slice(0, 4).map(ex).join(', ')}.</p>` : ''}${f ? `<p><b>Figure :</b> <a class="link" href="#/${HOME}/figures/${f.id}">${esc(f.name)}</a></p>` : ''}${e.kind !== 'mob' && st !== 'verrou' && st !== 'pause' ? `<button class="btn secondary block" data-a="calGoal" data-id="${id}">${icon('target')} Me fixer un objectif</button>` : ''}`),
    safe: sec('Sécurité', `${SAFE[e.pat] ? `<p style="margin-top:0">${SAFE[e.pat]}</p>` : ''}<p>${STOP}</p>`) };
}
// Ajout d'un exercice technique sans ses bases : on prévient, la personne décide
export async function confirmTech(id) {
  if (!EX[id]?.tech) return true; const lack = C.missing(id, await allWorkouts()); if (!lack.length) return true;
  return confirmSheet({ title: 'Il manque des bases', message: `Pour « ${EX[id].name} », consolide d’abord : ${lack.map((r) => `${low(EX[r[0]].name)} (${C.reqText(r)})`).join(', ')}. L’ajouter quand même ?`, confirm: 'Ajouter quand même', cancel: 'Pas maintenant' });
}

async function pick(view, id, ws) {
  if (view === 'fondamentaux') return id ? familyView(id, ws) : familiesView(ws);
  if (view === 'figures') return PATH[id]?.group === 'calis' ? pathView(id, ws) : figuresView(ws);
  if (view === 'niveau') return levelView(ws);
  if (view === 'seances') return sessionsView(ws);
  if (view === 'progres') return progressView(ws);
  return homeView(ws);
}
// Espace insécable avant « : », « ? », « ! » et dans les guillemets : pas de signe seul en début de ligne
const nb = (h) => h.replace(/ (?=[:;?!»](?:[\s<]|$))/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0');
export const calisView = async (view, id, ws) => nb(await pick(view, id, ws));
export const calisActions = {
  calAsk: () => askSheet(), calBuild: () => buildSheet(), calPick: () => pickSheet(), calGoal: (el) => goalSheet(el.dataset.id || null),
  calPreset(el) { const p = PRESETS.find((x) => x.id === el.dataset.v); return buildSheet({ aim: p.aim, minutes: p.minutes, name: p.name }); },
  calShow(el) { show = el.dataset.v; app.refresh(); },
  async calGym() { await saveCalis({ gym: true }); toast('Noté'); app.refresh(); },
  async calRedo(el) { const w = (await allWorkouts()).find((x) => x.id === el.dataset.id); if (w) await startLive({ id: `cal:refaire`, name: w.title, cat: 'calis', place: w.place || 'maison', goal: 'geste', items: C.redo(w) }); },
  // Les bases manquantes d'une figure, en une séance ; une base elle-même verrouillée cède la place à la sienne
  async calPrep(el) {
    const ws = await allWorkouts(); const place = locOf(); const base = (x, n = 0) => { const l = n < 6 ? C.missing(x, ws) : []; return l.length ? l.flatMap(([y]) => base(y, n + 1)) : [x]; };
    const ids = [...new Set(C.figureInfo(el.dataset.id, ws).lack.flatMap(([x]) => base(x)))].filter((x) => fits(EX[x], place) && allowed(EX[x])); if (!ids.length) { toast('Ces bases demandent du matériel ou une zone à ménager', 'info'); return; }
    const x = await putSession({ id: uid(), name: `Préparer : ${PATH[el.dataset.id].name}`, cat: 'calis', place, goal: 'geste', items: C.compose(ids, place, ws), createdAt: Date.now() }); app.go(`sport/modele/${x.id}`);
  },
  async calKnow(el) {
    const lack = C.figureInfo(el.dataset.id, await allWorkouts()).lack; if (!(await confirmSheet({ title: 'Tu maîtrises déjà ces bases ?', message: `${lack.map((r) => `${EX[r[0]].name}, ${C.reqText(r)}`).join('. ')}. Proprement, et sans douleur.`, confirm: 'Oui', cancel: 'Pas encore' }))) return;
    for (const r of lack) await C.setTest(r[0], true, r); app.refresh();
  },
  async calSay(el) { const { id } = el.dataset; if (!(await confirmSheet({ title: 'Déjà acquis ?', message: `Tu réussis ${C.reqText(C.master(id))}, proprement et sans douleur.`, confirm: 'Oui', cancel: 'Pas encore' }))) return; await C.setTest(id, true); app.refresh(); },
  async calGoalDrop(el) { await C.dropGoal(el.dataset.id); app.refresh(); },
};
export const calisChanges = {};
