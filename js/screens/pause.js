// Mode pause : l'écran de réglage, l'encart de l'accueil et le rappel discret des autres écrans.
import { today, addDays, diffDays, longDate, shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, plural, toast, confirmSheet } from '../core/ui.js';
import { MODULES, MODS, paused, current, pastPauses, justEnded, setPause, resume, seenPause, extend, forget } from '../core/pause.js';
import { figure } from '../art/figure.js';
import { app } from '../app.js';

const LENGTHS = [['3', 'Quelques jours'], ['7', 'Une semaine'], ['14', 'Deux semaines'], ['date', 'Jusqu’à une date'], ['none', 'Sans date']];
let draft = null; let editing = false;
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const day = (d) => low(longDate(d));
const short = (d) => shortDate(d).replace(/\.$/, '');
const names = (mods) => (mods.length === MODS.length ? 'Toute l’app' : mods.map((m, i) => (i ? low(MODULES[m].label) : MODULES[m].label)).join(', '));
const back = (end) => (end ? `Reprise ${end === addDays(today(), 1) ? 'demain' : `le ${day(end)}`}` : 'Sans date : tu reprends quand tu veux');
const endOf = (v) => (v.len === 'none' ? null : v.len === 'date' ? v.end || null : addDays(v.from, Number(v.len)));

function start(cur) {
  const t = today(); if (draft?.day === t && draft.key === (cur ? cur.from : '')) return;
  draft = { day: t, key: cur ? cur.from : '', mods: cur ? [...cur.mods] : [...MODS], from: cur ? cur.from : t, len: cur ? (cur.end ? 'date' : 'none') : '7', end: cur?.end || '' };
}

function form(cur) {
  const v = draft; const t = today(); const end = endOf(v); const all = v.mods.length === MODS.length;
  const over = end && end <= t; const bad = !v.mods.length || (v.len === 'date' && (!v.end || v.end <= v.from));
  const when = v.len === 'date' && !v.end ? 'Choisis le jour de ta reprise.' : v.len === 'date' && v.end <= v.from ? 'La reprise doit venir après le début.'
    : !end ? `${v.from === t ? 'Dès aujourd’hui' : `À partir du ${day(v.from)}`}, jusqu’à ce que tu reprennes.` : `Du ${short(v.from)} au ${short(addDays(end, -1))} compris. ${over ? 'Cette période passée ne sera pas comptée dans tes objectifs.' : `Reprise le ${day(end)}.`}`;
  return `<div class="split"><div>${sec('Ce que je mets en pause', `<div class="list">${MODS.map((m) => { const on = v.mods.includes(m); const x = MODULES[m]; return `<button class="list-item" data-a="pzMod" data-k="${m}" role="checkbox" aria-checked="${on}"><span class="thumb ${x.tone}">${icon(x.icon)}</span><span class="grow"><span class="nm">${x.label}</span><br><span class="subtle">${x.sub}</span></span><span class="check ${on ? 'on' : ''}">${icon('check')}</span></button>`; }).join('')}</div>`, { link: `<button class="link" data-a="pzAll">${all ? 'Tout enlever' : 'Tout choisir'}</button>` })}</div>
    <div>${sec('Combien de temps ?', `<div class="chips wrap">${LENGTHS.map(([k, l]) => `<button class="chip" data-a="pzLen" data-v="${k}" aria-pressed="${v.len === k}">${l}</button>`).join('')}</div>
      <div class="input-row" style="margin-top:var(--sp-4)"><div class="field"><label for="pz-from">Début</label><input id="pz-from" class="input" type="date" data-c="pzFrom" value="${v.from}"></div>
      ${v.len === 'date' ? `<div class="field"><label for="pz-end">Je reprends le</label><input id="pz-end" class="input" type="date" data-c="pzEnd" min="${addDays(v.from, 1)}" value="${v.end}"></div>` : ''}</div>
      <p class="${bad ? 'hint' : ''}" style="margin:var(--sp-1) 0 var(--sp-4)" aria-live="polite">${v.mods.length ? when : 'Choisis au moins un élément.'}</p>
      <button class="btn block" data-a="pzSave" ${bad ? 'disabled' : ''}>${icon('pause')} ${cur ? 'Enregistrer' : over ? 'Ajouter cette période' : v.from > t ? 'Prévoir la pause' : 'Mettre en pause'}</button>
      ${cur ? '<button class="txt-btn" style="margin-top:var(--sp-2)" data-a="pzEdit">Annuler</button>' : ''}`)}</div></div>`;
}

function status(cur) {
  const n = diffDays(cur.from, today()) + 1;
  return `<div class="split"><div>${sec(cur.on ? 'En pause' : 'Pause prévue', `<p style="font-size:var(--fs-body);margin:0">${cur.on ? (n > 1 ? `Depuis le ${day(cur.from)}, ${n}e jour.` : 'Depuis aujourd’hui.') : `À partir du ${day(cur.from)}.`}<br><b>${back(cur.end)}.</b></p>
      <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="pzResume">${icon('play')} ${cur.on ? 'Reprendre maintenant' : 'Annuler cette pause'}</button><button class="btn secondary block" data-a="pzEdit">Modifier la pause</button></div>`)}</div>
    <div>${sec(cur.on ? 'En pause actuellement' : 'Ce qui sera en pause', `<div class="list">${cur.mods.map((m) => `<div class="list-item"><span class="thumb ${MODULES[m].tone}">${icon(MODULES[m].icon)}</span><span class="grow nm">${MODULES[m].label}</span>${cur.on && cur.mods.length > 1 && paused(m) ? `<button class="txt-btn" data-a="pzResume" data-k="${m}" aria-label="Reprendre : ${esc(MODULES[m].label)}">Reprendre</button>` : ''}</div>`).join('')}</div>`)}</div></div>`;
}

export function pauseView() {
  const cur = current(); if (!cur) editing = false; start(cur); const past = pastPauses();
  return page(banner({ tone: 'dusk', backBtn: 'reglages', title: 'Mode pause', sub: 'Vacances, famille, déplacement, ou simplement besoin de souffler.', art: figure('@the', { live: true }) }), `
    ${cur && !editing ? status(cur) : form(cur)}
    <div class="split">${sec('Pendant la pause', `<ul class="dots"><li>Les objectifs en pause ne sont plus attendus, et ces jours ne comptent pas dans tes bilans.</li><li>Rien n’est effacé : historique, points, badges et records restent tels quels.</li><li>L’app reste entièrement utilisable. Un repas, une marche ou une séance notés comptent normalement.</li><li>Au retour, ton programme reprend au jour prévu, sans séance à rattraper.</li></ul>
      <p class="hint" style="margin-top:var(--sp-3)">TATAKAE n’envoie pas de notification sur ton téléphone. La pause met en veille les rappels affichés dans l’app.</p>`)}
    ${past.length ? sec('Pauses passées', `<div class="list">${past.slice(0, 12).map((p) => `<div class="list-item"><span class="grow"><span class="nm">Du ${short(p.from)} au ${short(addDays(p.end, -1))}</span><br><span class="subtle">${plural(diffDays(p.from, p.end), 'jour', 'jours')}. ${esc(names(p.mods))}</span></span><button class="icon-btn ghost" data-a="pzForget" data-k="${p.key}" aria-label="Retirer cette période">${icon('trash')}</button></div>`).join('')}</div>`) : ''}</div>`);
}

// Accueil : la pause en cours, ou la reprise qui vient d'avoir lieu
export function pauseCard({ gap = null } = {}) {
  const cur = current();
  if (cur?.on) return `<section class="sec act"><h2>Pause en cours</h2><p class="tagline">${esc(names(cur.mods))}. ${back(cur.end)}.</p>
    <div class="row wrap"><button class="btn small" data-a="pzResume">Reprendre</button><a class="btn secondary small" href="#/reglages/pause">Gérer la pause</a></div>
    ${paused('seances') ? '<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)"><a class="txt-btn" href="#/sport/marche">Marcher quand même</a><a class="txt-btn" href="#/sport/activite">Noter une activité</a></div>' : ''}</section>`;
  const p = justEnded(); if (!p) return '';
  const sport = p.mods.some((m) => m === 'seances' || m === 'activite'); const food = p.mods.some((m) => ['menus', 'courses'].includes(m));
  const tips = [sport && (gap != null && gap >= 10 ? `Côté sport, commence par une version courte${gap > 21 ? ', avec des charges plus légères' : ''}. Le reste reviendra vite.` : sport && 'Côté sport, ton programme reprend au jour prévu, sans rien à rattraper.'), food && 'Tes menus et ta liste repartent des prochains repas.'].filter(Boolean);
  return `<section class="sec act"><h2>C’est la reprise</h2><p class="tagline">Ta pause est terminée, tout ce qui était en veille est réactivé. ${tips.join(' ')}</p>
    <div class="row wrap"><button class="btn small" data-a="pzSeen" data-k="${p.key}">C’est reparti</button><button class="btn secondary small" data-a="pzExtend" data-k="${p.key}">Prolonger la pause</button></div></section>`;
}

// Rappel discret dans les écrans concernés
export function pauseNote(mods, text) {
  if (!mods.some((m) => paused(m))) return '';
  return `<p class="note sage" style="margin-top:var(--sp-4)">${icon('pause')}<span><b>En pause.</b> ${text} <a href="#/reglages/pause">Gérer</a></span></p>`;
}
export const pauseSummary = () => { const c = current(); return !c ? 'Vacances, déplacement, besoin de souffler' : c.on ? `En cours. ${back(c.end)}` : `Prévue à partir du ${day(c.from)}`; };

export const pauseActions = {
  pzMod(el) { const { k } = el.dataset; draft.mods = draft.mods.includes(k) ? draft.mods.filter((m) => m !== k) : MODS.filter((m) => m === k || draft.mods.includes(m)); return app.refresh(); },
  pzAll() { draft.mods = draft.mods.length === MODS.length ? [] : [...MODS]; return app.refresh(); },
  pzLen(el) { draft.len = el.dataset.v; if (draft.len === 'date' && !draft.end) draft.end = addDays(draft.from, 7); return app.refresh(); },
  pzEdit() { editing = !editing; draft = null; return app.refresh(); },
  async pzSave() {
    const end = endOf(draft); const t = today(); const was = !!current();
    await setPause({ mods: draft.mods, from: draft.from, end }); editing = false;
    toast(was ? 'Pause modifiée' : end && end <= t ? 'Période ajoutée' : draft.from > t ? 'Pause prévue' : 'Pause commencée', 'pause'); draft = null; await app.refresh(); window.scrollTo(0, 0);
  },
  async pzResume(el) { const { k } = el.dataset; const on = current()?.on; await resume(k || null); draft = null; toast(!on ? 'Pause annulée' : k ? `${MODULES[k].label} : c’est reparti` : 'C’est reparti, à ton rythme', 'play'); return app.refresh(); },
  async pzSeen(el) { await seenPause(el.dataset.k); return app.refresh(); },
  async pzExtend(el) { await extend(el.dataset.k); draft = null; toast('Pause prolongée, sans date de reprise', 'pause'); app.go('reglages/pause'); },
  async pzForget(el) {
    if (!(await confirmSheet({ title: 'Retirer cette période de pause ?', message: 'Ces jours seront de nouveau comptés dans tes objectifs. Tes notes ne changent pas.', confirm: 'Retirer' }))) return;
    await forget(el.dataset.k); await app.refresh();
  },
};
const DATE = /^\d{4}-\d\d-\d\d$/;
export const pauseChanges = {
  pzFrom(el) { if (DATE.test(el.value)) draft.from = el.value; return app.refresh(); },
  pzEnd(el) { draft.end = DATE.test(el.value) ? el.value : ''; return app.refresh(); },
};
