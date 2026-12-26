// Sport → Blessures : chacun note ses gênes, les séances sont adaptées.
import { empty } from '../art/blank.js';
import { state, saveProfile } from '../core/state.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet } from '../core/ui.js';
import { BODY, BODY_BY, LEVELS, injuryName, activeInjuries } from '../data/injuries.js';
import { WORKOUTS, buildSession } from '../data/workouts.js';
import { EX } from '../data/exercises.js';
import { BLOCKABLE, PATTERNS } from '../data/library.js';
import { uid } from '../core/db.js';
import { isAvoided } from '../core/training.js';
import { app } from '../app.js';

const save = (injuries) => saveProfile({ injuries });
const all = () => state.profile.injuries || [];

// Ce qui change concrètement dans les trois séances
function changes() {
  const p = state.profile; const seen = new Map();
  for (const w of WORKOUTS) {
    const before = buildSession(w, 'full', { equipment: p.equipment });
    const after = buildSession(w, 'full', { equipment: p.equipment, injuries: p.injuries, avoid: isAvoided });
    const kept = new Set(after.map((s) => s.exId)); const swaps = new Map(after.filter((s) => s.instead).map((s) => [s.instead, s.exId]));
    const light = new Set(after.filter((s) => s.light).map((s) => s.exId));
    for (const { exId } of before) {
      const v = swaps.has(exId) ? `remplacé par ${EX[swaps.get(exId)].name.toLowerCase()}` : !kept.has(exId) ? 'retiré' : light.has(exId) ? 'allégé' : null;
      if (v) seen.set(`${w.id}-${exId}`, { w: w.id, name: EX[exId].name, v });
    }
  }
  return [...seen.values()];
}

function sheet(cur) {
  const sel = { zone: null, side: '', level: 'menager', note: '', ...cur };
  const keep = () => { const n = document.getElementById('i-note'); if (n) sel.note = n.value; };
  const body = () => `<h3 style="margin-bottom:var(--sp-3)">Où ?</h3>
    <div class="chips wrap">${BODY.map((b) => `<button class="chip" data-a="zone" data-v="${b.id}" aria-pressed="${sel.zone === b.id}">${b.label}</button>`).join('')}</div>
    ${BODY_BY[sel.zone]?.two ? `<div class="segmented" style="margin-top:var(--sp-3)">${[['', 'Les deux'], ['gauche', 'Gauche'], ['droit', 'Droite']].map(([v, l]) => `<button data-a="side" data-v="${v}" aria-pressed="${sel.side === v}">${l}</button>`).join('')}</div>` : ''}
    <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Dans les séances</h3>
    <div class="segmented">${Object.entries(LEVELS).map(([v, l]) => `<button data-a="level" data-v="${v}" aria-pressed="${sel.level === v}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:var(--sp-3) 0 var(--sp-4)">${sel.level === 'eviter' ? 'Tout exercice qui sollicite cette zone est remplacé ou retiré.' : 'Les exercices exigeants pour cette zone sont remplacés, les autres sont allégés.'}</p>
    <div class="field"><label for="i-note">Note (facultatif)</label><textarea id="i-note" class="input" placeholder="Ex. gêne dans les escaliers">${esc(sel.note)}</textarea></div>
    <button class="btn block" data-a="save" ${sel.zone ? '' : 'disabled'}>Enregistrer</button>`;
  const s = openSheet({
    title: cur ? 'Modifier' : 'Ajouter une blessure', body,
    actions: {
      zone: (el) => { keep(); sel.zone = el.dataset.v; if (!BODY_BY[sel.zone].two) sel.side = ''; if (sel.zone === 'genou' && !sel.note && !cur) sel.note = state.profile.kneeNote || ''; s.update(body); },
      side: (el) => { keep(); sel.side = el.dataset.v; s.update(body); },
      level: (el) => { keep(); sel.level = el.dataset.v; s.update(body); },
      save: async () => {
        keep(); if (!sel.zone) return;
        const rec = { active: true, ...sel, id: sel.id || uid() };
        await save(cur ? all().map((i) => (i.id === rec.id ? rec : i)) : [...all(), rec]);
        s.close(); toast('Séances adaptées'); app.refresh();
      },
    },
  });
}

export function injuriesView() {
  const list = all(); const ch = activeInjuries(list).length ? changes() : [];
  return page(banner({ tone: 'peach', back: 'sport', title: 'Blessures', sub: 'Note une douleur ou une fragilité, tes séances s’adaptent.' }), `<div class="split">
    <div>${sec('Mes blessures', `${list.length ? `<div class="list">${list.map((i) => `<div class="list-item inj ${i.active === false ? 'off' : ''}">
        <button class="grow" style="text-align:left" data-a="editInjury" data-id="${i.id}"><span class="nm">${esc(injuryName(i))}</span><br><span class="subtle">${i.active === false ? 'Guérie ou en pause' : LEVELS[i.level]}${i.note ? `, ${esc(i.note)}` : ''}</span></button>
        <label class="switch"><input type="checkbox" data-c="injuryActive" data-id="${i.id}" ${i.active === false ? '' : 'checked'} aria-label="Adapter les séances : ${esc(injuryName(i))}"><span></span></label>
        <button class="icon-btn ghost" data-a="delInjury" data-id="${i.id}" aria-label="Supprimer">${icon('trash')}</button></div>`).join('')}</div>` : empty('Rien à signaler. Les séances suivent le programme normal.', { art: 'soleil', row: true })}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="addInjury">${icon('plus')} Ajouter une blessure</button>`)}
      ${sec('Mouvements désactivés', `<p class="muted">Un professionnel de santé te déconseille un type de mouvement ? Désactive-le : il ne sera plus jamais proposé.</p><div class="chips wrap">${BLOCKABLE.map((k) => `<button class="chip" data-a="block" data-v="${k}" aria-pressed="${(state.profile.blockedPatterns || []).includes(k)}">${PATTERNS[k][0]}</button>`).join('')}</div>`)}</div>
    <div>${ch.length ? sec('Ce qui change', `<div class="list">${ch.map((c) => `<div class="list-item"><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="subtle">Séance ${c.w}, <span class="adapt">${esc(c.v)}</span></span></span></div>`).join('')}</div>`) : ''}
      <p class="hint" style="margin:var(--sp-4) 0 0">Ces adaptations sont générales. Pour une blessure récente ou qui dure, demande l’avis d’un médecin ou d’un kiné.</p></div></div>`);
}

export const injuryActions = {
  async block(el) { const k = el.dataset.v; const l = state.profile.blockedPatterns || []; await saveProfile({ blockedPatterns: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }); app.refresh(); },
  addInjury() { sheet(); },
  editInjury(el) { sheet(all().find((i) => i.id === el.dataset.id)); },
  async delInjury(el) {
    if (!(await confirmSheet({ title: 'Supprimer cette blessure ?', message: 'Les séances reprendront sans cette adaptation.', confirm: 'Supprimer', danger: true }))) return;
    await save(all().filter((i) => i.id !== el.dataset.id)); app.refresh();
  },
};
export const injuryChanges = {
  async injuryActive(el) { await save(all().map((i) => (i.id === el.dataset.id ? { ...i, active: el.checked } : i))); app.refresh(); },
};
