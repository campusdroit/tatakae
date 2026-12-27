// Mes plats : créer, modifier, dupliquer un plat, ou adapter une recette de l'app.
// Chaque geste est enregistré tout de suite. Un nouveau plat n'existe qu'à partir du premier ajout.
import { empty } from '../art/blank.js';
import { state, saveDishes, saveFoodPrefs, numbersOn, allPlans, savePlan, getDay } from '../core/state.js';
import { today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, fmtNum, confirmSheet } from '../core/ui.js';
import { R } from '../data/recipes.js';
import * as I from '../core/intake.js';
import { dishTotals, dishFromRecipe, itemFrom, itemNut, portionsFor } from '../core/dishes.js';
import { notes } from '../core/adapt.js';
import { loadTable, sourceOf } from '../core/foodbase.js';
import { uid } from '../core/db.js';
import { finder, amountSheet, labelSheet, describeSheet, nutTable, kcal1, num, inp, stateTag, isFav, toggleFav, LONG, addEntry, findFood } from './foods.js';
import { app } from '../app.js';

let cur = null; let draft = null; // plat ouvert ; draft : pas encore enregistré
const fresh = () => ({ id: `d:${uid()}`, name: '', servings: 1, items: [], at: Date.now() });
const known = () => state.dishes.some((d) => d.id === cur.id);
async function save() {
  const has = known(); cur.updatedAt = Date.now(); draft = null;
  // Premier enregistrement : l'adresse devient celle du plat, recharger la page le retrouve
  if (app.current.path.startsWith('nutrition/plat/')) { const to = `nutrition/plat/${encodeURIComponent(cur.id)}`; history.replaceState(null, '', `#/${to}`); app.current.path = decodeURIComponent(to); }
  await saveDishes(has ? state.dishes.map((d) => (d.id === cur.id ? cur : d)) : [cur, ...state.dishes]);
}
const keep = () => (cur.items.length || known() ? save() : null); // un plat vide ne s'enregistre pas
const copyOf = (d) => JSON.parse(JSON.stringify(d));

export function dishesView() {
  const on = numbersOn(); const list = state.dishes;
  return page(banner({ tone: 'butter', back: 'nutrition', title: 'Mes plats', sub: 'Tes propres recettes, calculées à partir de leurs ingrédients.' }), `<div class="split"><div>
    ${sec('', `<a class="btn block" href="#/nutrition/plat/nouveau">${icon('plus')} Créer mon plat</a><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="dsWords">${icon('chat')} Le décrire avec des mots</button>`)}
    ${sec('Enregistrés', list.length ? `<div class="list">${list.map((d) => { const t = dishTotals(d); return `<a class="list-item" href="#/nutrition/plat/${encodeURIComponent(d.id)}"><span class="thumb coral">${icon('plate')}</span><span class="grow"><span class="nm">${esc(d.name || 'Plat sans nom')}</span><br><span class="subtle">${d.servings} portion${d.servings > 1 ? 's' : ''}${on ? `, ${kcal1(t.one.kcal)} et ${Math.round(t.one.prot)} g de protéines la portion` : ''}${t.missing.length ? ', incomplet' : ''}</span></span>${icon('right', 'chev')}</a>`; }).join('')}</div>` : empty('Aucun plat pour l’instant.', { art: 'bol' }))}</div>
    <div>${sec('Partir d’une recette', `<p class="muted">Ouvre une recette de l’app et touche un ingrédient pour le changer. « Enregistrer ma version » la range ici.</p><a class="btn secondary block" style="margin-top:var(--sp-3)" href="#/nutrition/recettes">Voir les recettes</a>`)}
    ${sec('Bon à savoir', '<p class="muted">Un plat mis au menu ajoute ses ingrédients à ta liste de courses. L’app ne place jamais tes plats à ta place : c’est toi qui choisis le jour.</p>')}</div></div>`);
}

const totals = () => {
  if (!cur.items.length) return empty('Ajoute un premier ingrédient : le total apparaîtra ici.', { art: 'bol', row: true });
  const t = dishTotals(cur); if (!numbersOn()) return `<p class="muted">Poids des ingrédients : ${fmtNum(t.g, 0)} g${t.servings > 1 ? `, soit ${fmtNum(t.g / t.servings, 0)} g par portion` : ''}.</p>`;
  const n = t.servings;
  return `<div class="nut-now"><b class="num">${kcal1(t.one.kcal)}</b><span class="subtle">${n > 1 ? `par portion, ${n} portions` : 'pour la portion'}</span></div>
    ${t.missing.length ? `<p class="note" style="margin:var(--sp-3) 0 var(--sp-1)">${icon('info')}<span>Total incomplet : ${esc(t.missing.join(', '))} non compté${t.missing.length > 1 ? 's' : ''}, faute de valeurs.</span></p>` : ''}
    ${nutTable([['Plat', t.all], ['Portion', t.one], ...(t.per100 ? [['100 g', t.per100]] : [])])}<p class="hint">Poids des ingrédients : ${fmtNum(t.g, 0)} g${t.servings > 1 ? `, soit ${fmtNum(t.g / t.servings, 0)} g par portion` : ''}. La cuisson change le poids, presque pas l’énergie, sauf si du gras reste dans la poêle.</p>`;
};
const topK = () => (numbersOn() && cur.items.length ? kcal1(dishTotals(cur).all.kcal) : '');
const itemK = (x) => { const n = itemNut(x); return !numbersOn() ? '' : n ? kcal1(n.kcal) : 'non compté'; };
const itemRow = (x) => `<div class="ds-row wrap"><button class="ds-name" data-a="dsItem" data-id="${x.id}"><span class="nm">${esc(x.name)}</span> ${stateTag(x.state, x.name)}<br><span class="subtle">${x.v ? esc(x.src || '') : 'Valeurs inconnues, à remplacer'}</span></button>
  <div class="qty-row"><input class="input num" inputmode="decimal" autocomplete="off" data-c="dsQ" data-live data-id="${x.id}" value="${esc(inp(x.q))}" aria-label="Quantité de ${esc(x.name)}"><span class="muted">${x.u}</span><b class="num ds-k" data-k="${x.id}">${itemK(x)}</b><button class="icon-btn" data-a="dsDel" data-id="${x.id}" aria-label="Retirer ${esc(x.name)}">${icon('x')}</button></div></div>`;

export function dishView(id, query = {}) {
  if (id === 'nouveau') {
    const key = query.de || ''; if (!draft || draft.key !== key) draft = { key, dish: R[key] ? dishFromRecipe(R[key], Math.max(1, Math.min(12, Number(query.p) || R[key].servings)), uid) : fresh() };
    cur = draft.dish;
  } else if (cur?.id !== id || !state.dishes.some((d) => d.id === id)) { const d = state.dishes.find((x) => x.id === id); cur = d ? copyOf(d) : null; }
  if (!cur) return page(banner({ back: 'nutrition/plats', title: 'Plat introuvable' }), '');
  const from = R[cur.from]; const saved = known();
  return page(banner({ tone: 'butter', backBtn: 'nutrition/plats', title: saved ? 'Mon plat' : from ? 'Adapter la recette' : 'Créer mon plat', sub: from ? `D’après « ${esc(from.name)} ». La recette d’origine ne change pas.` : '' }), `<div class="split"><div>
    ${sec('', `<div class="field"><label for="ds-n">Nom du plat</label><input id="ds-n" class="input" maxlength="80" autocomplete="off" data-c="dsName" value="${esc(cur.name)}" placeholder="Riz, poulet et épinards"></div>
      <div class="row between"><b>Nombre de portions</b><div class="stepper"><button data-a="dsServ" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${cur.servings}</span><button data-a="dsServ" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>`)}
    ${sec('Ingrédients', `${cur.items.map(itemRow).join('') || empty('Aucun ingrédient pour l’instant.', { art: 'panier', row: true })}
      <button class="btn ${cur.items.length ? 'secondary' : ''} block" style="margin-top:var(--sp-4)" data-a="dsAdd">${icon('plus')} Ajouter un ingrédient</button><button class="txt-btn" data-a="dsWordsHere">${icon('chat')} Décrire avec des mots</button>`, { link: `<b class="num" id="ds-top">${topK()}</b>` })}
    ${from && cur.items.some((x) => x.b != null) ? sec('Préparer', `${notes(from, cur).map((x) => `<p class="${x.warn ? 'note' : 'muted'}" style="margin:0 0 var(--sp-2)">${x.warn ? icon('info') : ''}<span>${esc(x.text)}</span></p>`).join('')}<a class="txt-btn" href="#/nutrition/recette/${from.id}?p=${Math.min(12, cur.servings)}">Voir les étapes de la recette${icon('right')}</a>`) : ''}
    ${sec('', `<details class="more" style="margin:0;border:0"><summary>Peser le plat terminé, facultatif</summary><p class="muted">Si tu connais le poids du plat une fois cuit, tu pourras noter ta part en grammes.</p><div class="field"><label for="ds-w">Poids du plat terminé (g)</label><input id="ds-w" class="input" inputmode="decimal" autocomplete="off" data-c="dsCooked" value="${esc(inp(cur.cooked))}"></div></details>`)}</div>
    <div>${sec('Valeurs nutritionnelles', `<div id="ds-tot" aria-live="polite">${totals()}</div>`)}
    ${sec('', `${cur.items.length ? `<button class="btn block" data-a="dsEat">${icon('bowl')} Ajouter à mon suivi</button>` : ''}${saved && cur.items.length ? `<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="planThis" data-id="${cur.id}">${icon('calendar')} Mettre au menu</button>` : ''}
      ${saved ? `<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)"><button class="txt-btn" data-a="dsFav" aria-pressed="${isFav(cur.id)}">${icon('star')} ${isFav(cur.id) ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button><button class="txt-btn" data-a="dsCopy">${icon('plus')} Dupliquer</button><button class="txt-btn" data-a="dsKill">${icon('trash')} Supprimer</button></div><p class="hint">Enregistré sur cet appareil à chaque modification.</p>`
    : from ? `<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="dsSave">${icon('check')} Enregistrer dans mes plats</button>` : '<p class="hint">Le plat s’enregistre dès le premier ingrédient.</p>'}`)}</div></div>`);
}
const redraw = () => { const el = document.getElementById('ds-tot'); if (el) { el.innerHTML = totals(); document.getElementById('ds-top').textContent = topK(); } };
function pickIngredient(old) {
  const amount = (food) => amountSheet(food, { start: { q: old?.q ?? (food.ml === 0.92 ? 5 : 100), u: old?.u === 'ml' && food.ml ? 'ml' : 'g' }, okLabel: old ? 'Remplacer' : 'Ajouter au plat', onOk: async (e, { q, u }) => {
    const x = itemFrom(food, q, u, old?.id || uid()); cur.items = old ? cur.items.map((y) => (y.id === old.id ? { ...x, ...(old.b != null ? { b: old.b } : {}), ...(old.s ? { s: true } : {}) } : y)) : [...cur.items, x]; await save(); app.refresh(); } });
  const f = finder({ id: 'di', dishes: false, recipes: false, focus: true, onFood: (food) => { sheet.close(); amount(food); }, onLabel: (n) => { sheet.close(); labelSheet(n, { onDone: amount }); } });
  const sheet = openSheet({ title: old ? 'Remplacer l’ingrédient' : 'Ajouter un ingrédient', body: f.html, actions: f.actions, changes: f.changes });
}
const addWords = (rows) => { cur.items = [...cur.items, ...rows.map((r) => itemFrom(r.food, r.q, r.u, uid()))]; };

// Quelle part a été mangée : en portions, ou en grammes si le plat terminé a été pesé
export function dishSheet(dish, { entry, okLabel = 'Ajouter', onOk, onDel, meals = false }) {
  const t = dishTotals(dish); const on = numbersOn(); let k = entry?.k || 1; let g = entry?.g || null; let slot = null;
  const make = () => I.dishEntry(dish, t, k, g);
  const live = () => (on ? `<div class="nut-now"><b class="num">${kcal1(make().n.kcal)}</b><span class="subtle">pour ${make().label}</span></div>${nutTable([['Ta part', make().n], ['Portion', t.one]])}` : '');
  const body = () => `<div class="row between" style="margin-bottom:var(--sp-4)"><div><b>Portions mangées</b>${entry ? '' : `<div class="hint">Le plat en compte ${t.servings}.</div>`}</div><div class="stepper"><button data-a="n" data-d="-0.25" aria-label="Moins">${icon('minus')}</button><span class="val num">${fmtNum(k, 2)}</span><button data-a="n" data-d="0.25" aria-label="Plus">${icon('plus')}</button></div></div>
    ${t.weight ? `<div class="field"><label for="dp-g">Ou le poids de ta part (g)</label><input id="dp-g" class="input" inputmode="decimal" data-c="g" data-live value="${esc(inp(g))}" placeholder="Sur ${fmtNum(t.weight, 0)} g"></div>` : ''}
    <div id="dp-n" aria-live="polite">${live()}</div>${t.missing.length ? `<p class="hint">Non compté : ${esc(t.missing.join(', '))}.</p>` : ''}
    ${meals ? `<div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Quel repas d’aujourd’hui ?</div><div class="chips wrap">${I.SLOTS_ALL.filter((s) => s !== 'drink').map((s) => `<button class="chip" data-a="slot" data-v="${s}" aria-pressed="${s === slot}">${LONG[s]}</button>`).join('')}</div>` : ''}
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">${okLabel}</button>${onDel ? '<button class="btn danger block" style="margin-top:var(--sp-3)" data-a="del">Retirer</button>' : ''}`;
  const sheet = openSheet({ title: esc(dish.name || 'Mon plat'), body, changes: { g: (el) => { const v = num(el.value); g = v || null; k = v ? portionsFor(dish, v) : 1; document.getElementById('dp-n').innerHTML = live(); } }, actions: {
    n: (el) => { g = null; k = Math.max(0.25, Math.min(20, Math.round((k + Number(el.dataset.d)) * 4) / 4)); sheet.update(body); }, slot: (el) => { slot = el.dataset.v; sheet.update(body); },
    ok: async () => { if (meals && !slot) { toast('Choisis d’abord un repas', 'info'); return; } sheet.close(); await onOk(make(), slot); }, del: async () => { sheet.close(); await onDel(); } } });
}

// Noter un plat dans la journée, depuis n'importe quel écran
export const eatDish = (dish) => dishSheet(dish, { meals: true, okLabel: 'Ajouter à mon suivi', onOk: async (e, slot) => { await addEntry(today(), slot, e); toast(`Ajouté : ${LONG[slot].toLowerCase()}`); app.refresh(); } });

export const dishActions = {
  dsAdd: () => pickIngredient(null),
  dsItem: async (el) => {
    const x = cur.items.find((y) => y.id === el.dataset.id); await loadTable().catch(() => {}); const food = x.f && findFood(x.f);
    const s = food && x.v ? sourceOf(food) : null;
    const sheet = openSheet({ title: esc(x.name), body: `${x.v && numbersOn() ? nutTable([[`${fmtNum(x.q, 1)} ${x.u}`, itemNut(x)], ['100 g', I.nutOf(x.v, 100)]]) : x.v ? '' : '<p class="muted">Cet ingrédient n’a pas de valeurs dans la base, il n’est donc pas compté. Remplace-le par un aliment connu si tu veux un total complet.</p>'}${s ? `<p class="hint">Source : ${esc(s.text)}.</p>` : ''}
      <button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="swap">Remplacer cet ingrédient</button><button class="btn danger block" style="margin-top:var(--sp-3)" data-a="del">Retirer du plat</button>`, actions: { swap: () => { sheet.close(); pickIngredient(x); }, del: () => { sheet.close(); return dishActions.dsDel(el); } } });
  },
  async dsDel(el) { const back = cur.items; const id = cur.id; cur.items = back.filter((x) => x.id !== el.dataset.id); await save(); app.refresh(); toast('Ingrédient retiré', 'check', { label: 'Annuler', run: async () => { if (cur?.id !== id) return; cur.items = back; await save(); app.refresh(); } }); },
  async dsServ(el) { cur.servings = Math.max(1, Math.min(30, cur.servings + Number(el.dataset.d))); await keep(); app.refresh(); },
  dsWords: () => describeSheet({ title: 'Décrire mon plat', okLabel: 'Créer le plat', onDone: async (rows) => { cur = fresh(); addWords(rows); await save(); app.go(`nutrition/plat/${encodeURIComponent(cur.id)}`); } }),
  dsWordsHere: () => describeSheet({ title: 'Décrire les ingrédients', okLabel: 'Ajouter au plat', onDone: async (rows) => { addWords(rows); await save(); app.refresh(); } }),
  async dsSave() { await save(); toast('Enregistré dans tes plats'); app.refresh(); },
  dsEat() { dishSheet(cur, { meals: true, okLabel: 'Ajouter à mon suivi', onOk: async (e, slot) => { await save(); await addEntry(today(), slot, e); toast(`Ajouté : ${LONG[slot].toLowerCase()}`); app.refresh(); } }); },
  async dsFav() { await toggleFav(cur.id); app.refresh(); },
  async dsCopy() { cur = { ...copyOf(cur), id: `d:${uid()}`, name: `${cur.name || 'Plat sans nom'} (copie)`, at: Date.now() }; await save(); toast('Copie créée'); app.refresh(); },
  async dsKill() {
    if (!await confirmSheet({ title: 'Supprimer ce plat ?', message: 'Il disparaît de tes plats et des repas à venir où tu l’avais prévu. Les repas déjà notés dans ton suivi gardent leurs valeurs.', confirm: 'Supprimer', danger: true })) return;
    const id = cur.id; const name = cur.name || 'Plat sans nom'; const t = today();
    for (const p of await allPlans()) { let hit = false; // à venir : la case se libère ; passé ou déjà noté : le nom reste
      for (const [d, slots] of Object.entries(p.days)) for (const [s, m] of Object.entries(slots)) if (m?.r === id) { hit = true; if (d >= t && !(await getDay(d)).meals?.[s]) delete slots[s]; else m.text = name; }
      if (hit) await savePlan(p); }
    await saveDishes(state.dishes.filter((d) => d.id !== id)); await saveFoodPrefs({ fav: (state.foodPrefs.fav || []).filter((x) => x !== id), recent: (state.foodPrefs.recent || []).filter((x) => x !== id) }); cur = null; app.go('nutrition/plats');
  },
};
export const dishChanges = {
  async dsQ(el) { const x = cur.items.find((y) => y.id === el.dataset.id); const v = num(el.value); if (!x || v == null) return; x.q = Math.min(v, 20000); document.querySelector(`[data-k="${CSS.escape(x.id)}"]`).textContent = itemK(x); redraw(); await keep(); },
  async dsName(el) { cur.name = el.value.trim(); await keep(); },
  async dsCooked(el) { const v = num(el.value); cur.cooked = v || null; redraw(); await keep(); },
};
