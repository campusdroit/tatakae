// La fiche d'une recette, et sa version personnelle.
// `mine` est un plat (js/core/dishes.js) qui part de la recette : tout se recalcule à chaque geste avec les mêmes
// valeurs, et « Enregistrer ma version » le range dans « Mes plats ». La recette d'origine ne change jamais.
import { state, saveDishes, numbersOn } from '../core/state.js';
import { today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar } from '../core/layout.js';
import { plate } from '../art/plates.js';
import { esc, toast, openSheet, fmtNum } from '../core/ui.js';
import { suitsFood } from '../data/diets.js';
import { R, BALANCE, fmtQty, inSeason, isAllowed, agrees } from '../data/recipes.js';
import { SAUCES } from '../data/sauces.js';
import { CUISINES } from '../data/cuisines.js';
import { CATEGORIES } from '../data/categories.js';
import { ING, resolve, idsFor, showQty } from '../data/ingredients.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { fit, stepsOf, scaleStep, aidsOf, needText, lacking } from '../data/gear.js';
import { recipeNut, recipeItems, portionWeight, roundG, nutOf, scaleNut, extrasOf } from '../core/intake.js';
import { sourceBlock, choiceBlock } from './discover.js';
import { costOf, costLines, COST_NAME, LEVEL, keepOf, inCat } from '../core/library.js';
import * as A from '../core/adapt.js';
import { asRecipe, dishFromRecipe, dishTotals, itemFrom, itemNut } from '../core/dishes.js';
import { uid } from '../core/db.js';
import { context, money } from './shopping.js';
import { sourceHint } from './food.js';
import { nutTable, kcal1, num, inp, finder, amountSheet, labelSheet } from './foods.js';
import { app } from '../app.js';

let portions = 1; let of = ''; let asked = ''; let way = 0; let mine = null;
export const shown = () => ({ id: of, portions });
const many = (n) => `${n} portion${n > 1 ? 's' : ''}`;
const isFav = (id) => (state.profile.favRecipes || []).includes(id);
const allowed = (id) => suitsFood(id, state.profile) && isAllowed({ name: '', ingredients: [[0, '', ING[id].n]] }, state.profile.dislikes);
const clone = (d) => ({ ...d, items: d.items.map((x) => ({ ...x })) });

export async function recipeView(id, query = {}, plan) {
  const r = R[id]; const want = `${id}|${query.p || ''}`;
  if (r && (of !== id || asked !== want)) { of = id; asked = want; way = 0; mine = null; portions = Math.max(1, Math.min(12, Number(query.p) || r.servings)); }
  if (!r) return page(banner({ back: 'nutrition', title: 'Recette introuvable' }), '');
  const cx = await context([], plan); const mx = { ...cx, memo: new Map() }; const pc = mine ? costOf(asRecipe(mine), mx) : costOf(r, cx); const k = portions / r.servings;
  const f = fit(r, state.profile.kitchen); const ways = f.ok ? f.can : f.all.slice(0, 1); const v = ways[way] || ways[0]; const aids = aidsOf(r, state.profile.kitchen); const tips = mine ? A.notes(r, mine) : [];
  const versions = state.dishes.filter((d) => d.from === r.id && d.items.length); const keep = keepOf(r);
  return `<header class="rec-top">${topbar({ backBtn: r.isSauce ? 'nutrition/sauces' : r.pending ? 'nutrition/decouvrir' : 'nutrition' })}<div class="rec-hero">${plate(id, '', { big: true })}</div></header>
    <div class="wrap"><div class="rec-head"><p class="over num">${times(r, v)}, ${LEVEL[r.level] || esc(r.level)}, ${many(r.servings)}</p>
      <h1>${esc(r.name)}</h1>${r.desc ? `<p class="lead">${esc(r.desc)}</p>` : ''}
      <div class="row wrap" style="gap:var(--sp-2);margin-top:var(--sp-3)">${r.isSauce ? '<span class="tag plum">Sauce maison</span>' : CATEGORIES.filter(([c]) => inCat(r).includes(c)).map(([c, n]) => `<a class="tag plum" href="#/nutrition/recettes/${c}">${n}</a>`).join('')}${r.cuisine ? `<span class="tag">${CUISINES[r.cuisine]}</span>` : ''}${r.balance.map((b) => `<span class="tag ${BALANCE[b].color}">${BALANCE[b].label}</span>`).join('')}</div>
      ${r.pending ? choiceBlock(r) : r.isSauce ? '' : `<button class="btn block" style="margin-top:var(--sp-4);max-width:420px" data-a="planThis" data-id="${r.id}">${icon('calendar')} Mettre au menu</button>
      <button class="txt-btn" data-a="fav" data-id="${r.id}" aria-pressed="${isFav(r.id)}">${icon('star')} ${isFav(r.id) ? 'Dans tes favorites' : 'Ajouter à mes favorites'}</button> <button class="txt-btn" data-a="recEat" data-id="${r.id}">${icon('bowl')} Je l’ai mangée</button>`} <button class="txt-btn" data-a="recPdf">${icon('download')} Télécharger en PDF</button></div>
      <div class="split"><div>${ingredients(r, k, v, tips, versions)}${sourceBlock(r)}</div>
      <div>${numbersOn() ? sec('Valeurs nutritionnelles', mine ? mineNut() : nutBlock(r, portions)) : ''}${sec('Préparation', `${f.ok ? '' : `<p class="note" style="margin:0 0 var(--sp-3)"><span>Il te manque : ${lacking(r, state.profile.kitchen)}. D’après ton matériel, cette recette n’est pas faisable chez toi, elle ne sera donc pas proposée. <a href="#/nutrition/materiel">Voir mon matériel</a></span></p>`}
        ${ways.length > 1 ? `<div class="chips wrap" role="group" aria-label="Mode de cuisson" style="margin-bottom:var(--sp-4)">${ways.map((x, i) => `<button class="chip" data-a="way" data-v="${i}" aria-pressed="${x === v}">${esc(x.label.split(',')[0])}</button>`).join('')}</div>` : ''}
        ${tips.length ? `<p class="note sun" style="margin:0 0 var(--sp-3)">${icon('info')}<span>Étapes de la recette d’origine. Tiens compte des conseils de ta version, sous les ingrédients.</span></p>` : ''}
        <ol class="steps">${stepsOf(r, v).map((x) => `<li>${esc(scaleStep(x, k))}</li>`).join('')}</ol>${k !== 1 && r.time > 5 ? `<p class="hint">Temps prévus pour ${many(r.servings)}. ${k > 1 ? 'Avec plus de portions, prends un plat ou une poêle plus large, ou cuis en deux fois, et compte quelques minutes de plus.' : 'Avec moins, prends un plat plus petit et surveille la fin de cuisson.'}</p>` : ''}${r.months && !inSeason(r, today()) ? '<p class="hint">Pas de saison en ce moment : l’app ne le propose pas dans tes menus, mais tu peux l’y mettre.</p>' : ''}${v.need.length ? `<p class="hint">Matériel : ${needText(v)}.</p>` : ''}${aids.map((x) => `<p class="note" style="margin:0 0 var(--sp-3)"><span>${esc(x)}</span></p>`).join('')}${r.tip ? `<p class="note sage"><span>${esc(r.tip)}</span></p>` : ''}${keep ? `<p class="hint" style="margin-top:var(--sp-3)"><b>Conservation.</b> ${esc(keep)}</p>` : ''}${r.about ? `<p class="hint" style="margin-top:var(--sp-3)"><b>Par rapport à l’originale.</b> ${esc(r.about)}</p>` : ''}`)}
      ${sec('Coût', mine ? costBlock(asRecipe(mine), mx, pc, portions) : costBlock(r, cx, pc, portions))}
      ${r.swaps?.length ? sec('Il manque quelque chose ?', `<ul class="dots">${r.swaps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}</div></div></div>`;
}

// Une ligne écrite peut donner deux ingrédients (« sel et poivre ») : place de chaque ligne dans recipeItems(), et l'inverse
const places = (r) => { const at = []; const back = {}; let n = 0; r.ingredients.forEach(([, , name], i) => { const c = idsFor(name).length || 1; at.push(n); if (c === 1) back[n] = i; n += c; }); return { at, back }; };

// ---------- Ingrédients ----------
const grams = (g) => `${fmtNum(g, g < 10 ? 1 : 0)} g`;
// Une ligne se touche pour changer la quantité, remplacer ou retirer. Au gramme quand c'est pesé, « env. » quand c'est converti.
function linesOf(r, k) {
  const base = recipeItems(r); const { at, back } = places(r); const lines = [];
  if (!mine) r.ingredients.forEach(([q, u, n], i) => { const x = back[at[i]] === i ? base[at[i]] : null; const exact = u === 'g'; lines.push({ key: at[i], s: r.sauce && i >= r.sauceAt, qty: fmtQty(q * k, u), name: n, note: ingNote(r, n), sub: [x?.g && !(u === 'g' && Math.abs(q - x.g) < 0.5) ? `env. ${grams(x.g * k)}${exact ? ' sans les parties non mangées' : ''}` : '', portions > 1 && q ? `${fmtQty(Math.round((q / r.servings) * 100) / 100, u)} par portion` : ''] }); });
  else for (const x of mine.items) { const b = x.b != null ? base[x.b] : null; const orig = b && b.id === x.f && Math.abs((b.g * portions) / r.servings - x.q) <= Math.max(0.3, x.q * 0.04) ? r.ingredients[back[x.b]] || null : null; const us = A.usual(x.f, x.q);
    lines.push({ key: x.id, s: x.s, qty: orig ? fmtQty(orig[0] * k, orig[1]) : grams(x.q), name: orig ? orig[2] : x.name, note: orig || (x.s && x.b == null) ? '' : ` <span class="tag sun">${x.b == null ? 'ajouté' : 'modifié'}</span>`, sub: [orig ? (orig[1] === 'g' ? '' : `env. ${grams(x.q)}`) : us ? `env. ${us}` : '', x.v ? '' : 'valeurs inconnues, non compté'] }); }
  return lines;
}
function ingredients(r, k, v, tips, versions) {
  const lines = linesOf(r, k);
  const row = (x) => `<li><button class="ing" data-a="ingEdit" data-k="${x.key}"><span class="qty">${esc(x.qty)}</span><span class="grow">${esc(x.name)}${x.note}${x.sub.filter(Boolean).length ? `<br><span class="hint num">${esc(x.sub.filter(Boolean).join(', '))}</span>` : ''}</span>${icon('edit', 'chev')}</button></li>`;
  const main = lines.filter((x) => !x.s); const sauce = lines.filter((x) => x.s); const sid = mine ? mine.sauce : r.sauce;
  return sec('Ingrédients', `<div class="row between" style="margin-bottom:var(--sp-2)"><b>Portions</b><div class="stepper"><button data-a="portions" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${portions}</span><button data-a="portions" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
    <p class="hint" style="margin:0 0 var(--sp-2)">Touche un ingrédient pour le doser, le remplacer ou le retirer.</p>
    <ul class="ingredients">${main.map(row).join('')}</ul>
    ${sauce.length ? `<h3 style="margin:var(--sp-4) 0 0">${esc(R[sid]?.name || 'Sauce')}</h3><ul class="ingredients">${sauce.map(row).join('')}</ul>` : ''}
    <div class="row wrap" style="gap:var(--sp-2);margin-top:var(--sp-4)"><button class="chip" data-a="ingAdd">${icon('plus')}Ajouter un ingrédient</button>${r.isSauce || !r.kind.includes('meal') ? '' : `<button class="chip" data-a="ingSauce">${icon('bowl')}${sid ? 'Changer de sauce' : 'Ajouter une sauce'}</button>`}</div>
    ${tips.length ? `<h3 style="margin:var(--sp-4) 0 var(--sp-2)">Avec tes changements</h3>${tips.map((t) => `<p class="${t.warn ? 'note' : 'muted'}" style="margin:0 0 var(--sp-2)">${t.warn ? icon('info') : ''}<span>${esc(t.text)}</span></p>`).join('')}` : ''}
    ${mine ? `<button class="btn block" style="margin-top:var(--sp-4)" data-a="ingSave">${icon('check')} Enregistrer ma version</button><button class="txt-btn" data-a="ingReset">${icon('refresh')} Revenir à la recette</button>` : `${weightBlock(r, portions, v)}`}
    ${versions.length ? `<h3 style="margin:var(--sp-4) 0 0">Mes versions</h3><div class="list">${versions.map((d) => `<a class="list-item" href="#/nutrition/plat/${encodeURIComponent(d.id)}"><span class="grow nm">${esc(d.name)}</span>${icon('right', 'chev')}</a>`).join('')}</div>` : ''}
    ${extrasBlock(r)}${asiaNote(r)}`);
}

// Première modification : la recette devient une version personnelle, aux portions affichées
const start = () => { if (!mine) mine = dishFromRecipe(R[of], portions, uid); };
const lineFor = (key) => (mine ? mine.items.find((x) => x.id === key) : dishFromRecipe(R[of], portions, uid).items[Number(key)]);
// Après une modification qui ramène tout à l'origine, ce n'est plus une version
const settle = () => { if (mine && !A.changes(R[of], mine).count) mine = null; app.refresh(); };
const target = (x) => mine.items.find((y) => (x.b != null ? y.b === x.b : y.id === x.id));
const replace = (x, y) => { start(); const t = target(x); mine.items = mine.items.map((z) => (z === t ? { ...y, id: z.id, ...(z.b != null ? { b: z.b } : {}), ...(z.s ? { s: true } : {}) } : z)); };

function editSheet(key) {
  const x = lineFor(key); if (!x) return;
  const units = [['g', 1], ...A.measures(x.f)]; let g = x.q; let u = 0; const on = numbersOn();
  const swaps = A.swapsFor(x.f, x.q, allowed); let more = false;
  const val = () => inp(g / units[u][1]);
  const live = () => { const n = itemNut({ ...x, q: g }); return `${u ? `Environ ${grams(g)}. Conversion moyenne : pèse si tu veux être précis. ` : ''}${on && n ? `${kcal1(n.kcal)}, ${fmtNum(n.prot, 1)} g de protéines.` : !x.v ? 'Valeurs inconnues : non compté dans le total.' : ''}`; };
  const swapRow = (s) => { const l = A.lineOf(s.id, s.g, 'x'); const a = itemNut(x); const b = itemNut(l); const d = a && b ? Math.round(b.kcal - a.kcal) : null; return `<button class="list-item" data-a="to" data-id="${s.id}" data-g="${s.g}"><span class="grow"><span class="nm">${esc(ING[s.id].n)}</span><br><span class="subtle num">${grams(s.g)}${A.usual(s.id, s.g) ? `, env. ${A.usual(s.id, s.g)}` : ''}${on && d != null ? `, ${Math.abs(d) < 10 ? 'autant d’énergie' : `${d > 0 ? '+' : '−'} ${Math.abs(d)} kcal en tout`}` : ''}</span></span>${icon('right', 'chev')}</button>`; };
  const body = () => `<div class="field"><label for="ig-q">Quantité pour ${many(portions)}</label><input id="ig-q" class="input num" inputmode="decimal" autocomplete="off" data-c="q" data-live value="${esc(val())}"></div>
    ${units.length > 1 ? `<div class="chips wrap" role="group" aria-label="Unité">${units.map(([l], i) => `<button class="chip" data-a="u" data-v="${i}" aria-pressed="${i === u}">${esc(l)}</button>`).join('')}</div>` : ''}
    <p class="hint" id="ig-l" aria-live="polite">${live()}</p>
    <div class="row" style="gap:var(--sp-2);margin-top:var(--sp-3)"><button class="btn grow" data-a="ok">Valider</button><button class="btn secondary" data-a="del">${icon('trash')} Retirer</button></div>
    <h3 style="margin:var(--sp-5) 0 var(--sp-1)">Remplacer par</h3>${swaps.length ? `<p class="hint" style="margin:0">Quantités de départ, à ajuster : une portion courante de chaque aliment.</p><div class="list">${(more ? swaps : swaps.slice(0, 6)).map(swapRow).join('')}</div>${swaps.length > 6 && !more ? '<button class="txt-btn" data-a="more">Voir tout</button>' : ''}` : ''}<button class="txt-btn" data-a="any">${icon('plus')} Chercher un autre aliment</button>`;
  const sheet = openSheet({ title: esc(x.name), body, changes: { q: (el) => { const n = num(el.value); if (n == null) return; g = Math.min(20000, n * units[u][1]); document.getElementById('ig-l').textContent = live(); } }, actions: {
    u: (el) => { u = Number(el.dataset.v); sheet.update(body); }, more: () => { more = true; sheet.update(body); },
    ok: () => { sheet.close(); if (!(g > 0)) return drop(x); if (Math.abs(g - x.q) < 0.05) return undefined; replace(x, { ...x, q: Math.round(g * 10) / 10, conv: u > 0 }); return settle(); },
    del: () => { sheet.close(); drop(x); },
    to: (el) => { sheet.close(); const y = R[of]; const b = x.b != null ? recipeItems(y)[x.b] : null; replace(x, A.lineOf(el.dataset.id, b?.id === el.dataset.id ? Math.round(((b.g * portions) / y.servings) * 10) / 10 : Number(el.dataset.g), x.id)); settle(); toast('Remplacé, valeurs recalculées'); },
    any: () => { sheet.close(); pickAny((y) => { replace(x, y); settle(); }, x); },
  } });
}
function drop(x) { const back = mine && clone(mine); start(); const t = target(x); mine.items = mine.items.filter((y) => y !== t); settle(); toast('Ingrédient retiré', 'check', { label: 'Annuler', run: () => { mine = back; app.refresh(); } }); }
// Tout le reste de la table Ciqual, les produits de marque et les étiquettes
function pickAny(done, old) {
  const amount = (food) => amountSheet(food, { start: { q: old?.q ?? 100, u: 'g' }, okLabel: old ? 'Remplacer' : 'Ajouter', onOk: (e, { q, u }) => done(itemFrom(food, q, u, uid())) });
  const f = finder({ id: 'ra', dishes: false, recipes: false, focus: true, onFood: (food) => { sheet.close(); amount(food); }, onLabel: (n) => { sheet.close(); labelSheet(n, { onDone: amount }); } });
  const sheet = openSheet({ title: old ? 'Remplacer par' : 'Ajouter un ingrédient', body: f.html, actions: f.actions, changes: f.changes });
}
function addSheet() {
  let role = 'veg'; const on = numbersOn();
  const body = () => `<div class="chips wrap" style="margin-bottom:var(--sp-3)">${Object.entries(A.ROLES).map(([k, [l]]) => `<button class="chip" data-a="role" data-v="${k}" aria-pressed="${k === role}">${l}</button>`).join('')}</div>
    <div class="list">${A.addable(role, portions, allowed).map(({ id, g }) => { const n = itemNut(A.lineOf(id, g, 'x')); return `<button class="list-item" data-a="add" data-id="${id}" data-g="${g}"><span class="grow"><span class="nm">${esc(ING[id].n)}</span><br><span class="subtle num">${grams(g)}${A.usual(id, g) ? `, env. ${A.usual(id, g)}` : ''} pour ${many(portions)}${on && n ? `, ${kcal1(n.kcal)}` : ''}</span></span>${icon('plus', 'chev')}</button>`; }).join('')}</div>
    <button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="any">Chercher un autre aliment</button>`;
  const sheet = openSheet({ title: 'Ajouter un ingrédient', body, actions: { role: (el) => { role = el.dataset.v; sheet.update(body); }, any: () => { sheet.close(); pickAny((y) => { start(); mine.items = [...mine.items, y]; settle(); }); },
    add: (el) => { sheet.close(); start(); mine.items = [...mine.items, A.lineOf(el.dataset.id, Number(el.dataset.g), uid())]; settle(); toast('Ajouté. Touche-le pour changer la quantité'); } } });
}
const sauces = () => SAUCES.filter((s) => agrees(s, state.profile));
const sauceRow = (s, attr) => `<${attr}>${plate(s.id)}<span class="grow"><span class="nm">${esc(s.name)}</span><br><span class="subtle">${esc(s.desc)}${numbersOn() ? ` <span class="num">${kcal1(recipeNut(s.id).kcal)} par portion.</span>` : ''}</span></span>`;
function sauceSheet() {
  const cur = mine ? mine.sauce : R[of].sauce; const set = (id) => { start(); mine = A.withSauce(mine, id, uid); settle(); };
  const sheet = openSheet({ title: cur ? 'Changer de sauce' : 'Ajouter une sauce', body: `<p class="hint" style="margin-top:0">Pour ${many(portions)}. Chaque ingrédient de la sauce se dose ensuite comme les autres.</p><div class="list">${sauces().filter((s) => s.id !== cur).map((s) => `${sauceRow(s, `button class="list-item" data-a="pick" data-id="${s.id}"`)}</button>`).join('')}</div>${cur ? '<button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="none">Sans sauce</button>' : ''}`,
    actions: { pick: (el) => { sheet.close(); set(el.dataset.id); toast('Sauce changée, valeurs recalculées'); }, none: () => { sheet.close(); set(null); } } });
}
export const saucesView = () => page(banner({ tone: 'butter', back: 'nutrition/recettes', title: 'Sauces maison', sub: 'À choisir, à doser, à mettre sur ce que tu veux.' }), sec('', `<div class="list">${sauces().map((s) => `${sauceRow(s, `a class="list-item" href="#/nutrition/recette/${s.id}"`)}${icon('right', 'chev')}</a>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">Dans une recette, « Changer de sauce » les propose toutes et recalcule les valeurs.</p>`));

// Garder la version en cours dans « Mes plats » ; rend son identifiant. Sans modification : la recette elle-même.
export async function keepMine(id) {
  if (!mine || of !== id) return id; const d = { ...clone(mine), at: Date.now(), updatedAt: Date.now() };
  const n = state.dishes.filter((x) => x.from === id).length; if (n) d.name = `${d.name} ${n + 1}`;
  await saveDishes([d, ...state.dishes]); mine = null; return d.id;
}
export const recipeActions = {
  ingEdit: (el) => editSheet(el.dataset.k), ingAdd: addSheet, ingSauce: sauceSheet,
  ingReset() { const back = mine; mine = null; app.refresh(); toast('Recette d’origine', 'check', { label: 'Annuler', run: () => { mine = back; app.refresh(); } }); },
  async ingSave() { const id = await keepMine(of); toast('Gardée dans « Mes plats »'); app.go(`nutrition/plat/${encodeURIComponent(id)}`); },
  way(el) { way = Number(el.dataset.v); app.refresh(); },
  async recPdf(el) { el.disabled = true; try { const { recipePdf } = await import('../core/recipe-pdf.js'); await recipePdf(sheetOf()); } catch (e) { console.error(e); toast('Le PDF n’a pas pu être créé', 'alert'); } finally { el.disabled = false; } },
  portions(el) { const n = Math.max(1, Math.min(12, portions + Number(el.dataset.d))); if (mine) mine = A.scaled(mine, n); portions = n; app.refresh(); },
};

// La fiche affichée, prête pour le PDF (js/core/recipe-pdf.js) : portions, cuisson et version personnelle comprises
function sheetOf() {
  const r = R[of]; const k = portions / r.servings; const f = fit(r, state.profile.kitchen); const ways = f.ok ? f.can : f.all.slice(0, 1); const v = ways[way] || ways[0]; const text = (h) => new DOMParser().parseFromString(String(h ?? ''), 'text/html').body.textContent.trim();
  const lines = linesOf(r, k); const pick = (s) => lines.filter((x) => !!x.s === s).map((x) => [x.qty, x.name, text(`${x.note} ${x.sub.filter(Boolean).join(', ')}`)]);
  const tot = mine ? dishTotals(mine) : null; const n = tot ? tot.one : recipeNut(r.id); const miss = (tot || n).missing; const least = (key) => (n.part?.includes(key) ? 'au moins ' : ''); const keep = keepOf(r); const extra = extrasOf(r).filter((x) => allowed(x.id));
  return { id: r.id, name: r.name, desc: r.desc || '', mine: !!mine, facts: `${times(r, v)}, pour ${many(portions)}`, steps: stepsOf(r, v).map((x) => scaleStep(x, k)),
    groups: [['', pick(false)], ...(lines.some((x) => x.s) ? [[R[mine ? mine.sauce : r.sauce]?.name || 'Sauce', pick(true)]] : []), ...(extra.length ? [['Pour finir, si tu veux (par portion)', extra.map((x) => [fmtQty(x.q, x.u), x.name, ''])]] : [])],
    nut: numbersOn() ? [['Énergie', `${least('kcal')}${text(kcal1(n.kcal))}`], ...[['prot', 'Protéines'], ['carb', 'Glucides'], ['fat', 'Lipides'], ['fib', 'Fibres']].map(([key, l]) => [l, `${least(key)}${fmtNum(n[key], 0)} g`])] : [],
    nutNote: `Estimation, selon les produits et ce qui reste dans la poêle.${miss.length ? ` Total incomplet, non compté : ${miss.join(', ')}.` : ''}`,
    notes: [...(mine ? A.notes(r, mine).map((t) => ['Avec mes changements', t.text]) : []), ...(v.need.length ? [['Matériel', text(needText(v)).replace(/^./, (c) => c.toUpperCase())]] : []), ...(r.tip ? [['Astuce', r.tip.replace(/ ?Touche un ingrédient[^.]*\./, '')]] : []), ...(keep ? [['Conservation', keep]] : []), ...(r.about ? [['Par rapport à l’originale', r.about]] : [])] };
}

// ---------- Blocs ----------
// Garnitures facultatives : une portion de chacune, avec ce qu'elle ajoute. Hors des valeurs de la recette et des courses.
function extrasBlock(r) {
  const list = extrasOf(r).filter((x) => allowed(x.id)); if (!list.length) return '';
  const one = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  return `<h3 style="margin:var(--sp-4) 0 0">Pour finir, si tu veux</h3><p class="hint" style="margin:var(--sp-1) 0 var(--sp-2)">Par portion. En plus des valeurs et des courses de la recette.</p><ul class="ingredients">${list.map((x) => `<li><span class="qty">${esc(fmtQty(x.q, x.u))}</span><span>${esc(x.name)}${x.n && numbersOn() ? `<br><span class="hint num">+ ${kcal1(x.n.kcal)}, protéines ${one(x.n.prot)} g, glucides ${one(x.n.carb)} g, lipides ${one(x.n.fat)} g</span>` : ''}</span></li>`).join('')}</ul>`;
}
// Le poids du plat entier, en plus de chaque aliment
function weightBlock(r, count, v) {
  const w = portionWeight(r); if (!w) return ''; const cooked = v.need.length > 0;
  return `<div class="line" style="margin-top:var(--sp-3)"><b class="grow">1 portion, en tout</b><b class="num">env. ${roundG(w.g)} g</b></div>${count > 1 ? `<div class="line"><span class="grow">Le plat, ${many(count)}</span><span class="num">env. ${roundG(w.g * count)} g</span></div>` : ''}
    <p class="hint" style="margin-top:var(--sp-2)">${cooked ? `Poids des ingrédients avant cuisson, sans l’eau ajoutée. Une fois cuit, le plat pèse plus lourd avec des pâtes ou du riz, moins avec de la viande ou des légumes.${count > 1 ? ` Pour servir une portion juste, pèse le plat terminé et divise par ${count}.` : ''}` : 'Somme des ingrédients, sans coquille ni peau.'}${w.missing.length ? ` Non compté : ${esc(w.missing.join(', '))}.` : ''}</p>`;
}
const times = (r, v) => { const all = v.time || r.time; const prep = Math.min(all, r.prep || all); return all > prep ? `Préparation ${prep} min, ${v.need.length ? 'cuisson' : 'repos'} ${all - prep} min` : `Préparation ${all} min`; };
const idOf = (r, name) => resolve(name.split(' (')[0]) || resolve(name);
function ingNote(r, name) { const id = idOf(r, name); const x = [...(r.opt?.includes(id) ? ['facultatif'] : []), ...(onlyAsia(id) ? ['épicerie asiatique'] : [])]; return x.length ? ` <span class="hint">(${x.join(', ')})</span>` : ''; }
// Produits d'Asie de la recette : conservation et remplacement, sans détour obligatoire
function asiaNote(r) {
  const ids = [...new Set(r.ingredients.map(([, , n]) => idOf(r, n)))].filter((id) => ASIA[id]); if (!ids.length) return '';
  return `<details class="more"><summary>Produits d’Asie : remplacer et conserver</summary>${ids.map((id) => `<p class="muted"><b>${esc(ING[id].n)}.</b> ${ASIA[id].also ? 'Souvent aussi au supermarché. ' : ''}${esc(ASIA[id].how)}. À la place : ${esc(ASIA[id].alt)}.</p>`).join('')}<a class="txt-btn" href="#/nutrition/epicerie">Épicerie asiatique${icon('right')}</a></details>`;
}
// Ce qui est vraiment utilisé, et ce qu'il faut payer en magasin si on n'a rien
function costBlock(r, cx, c, count) {
  const k = count / r.servings; const rows = costLines(r, cx, k); const pack = rows.reduce((s, x) => s + (x.pack || 0), 0);
  return `<div class="facts" style="margin:0 0 var(--sp-3)"><div><b class="num">${money(c.cost)}</b><span class="subtle">par portion</span></div><div><b class="num">${money(c.cost * count)}</b><span class="subtle">pour ${many(count)}</span></div></div>
    ${c.level ? `<span class="tag">${COST_NAME[c.level]}</span>` : ''}${mine ? ' <span class="tag sun">Ta version</span>' : ''}${c.unknown ? `<p class="hint">Total incomplet : ${esc(rows.filter((x) => !x.price).map((x) => x.name.toLowerCase()).join(', '))}, prix inconnu.</p>` : ''}
    <details class="more"><summary>Prix par ingrédient</summary><table class="nut"><thead><tr><th>Ingrédient</th><th>Part utilisée</th><th>À l’achat</th></tr></thead><tbody>${rows.map((x) => `<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.used == null ? 'inconnu' : x.used < 0.005 ? 'moins de 0,01 €' : money(x.used)}</td><td class="num">${x.pack == null ? 'inconnu' : `${money(x.pack)}<br><span class="hint">${esc(showQty(x.buy, x.u))}</span>`}</td></tr>`).join('')}</tbody></table>
      <p class="hint" style="margin-top:var(--sp-3)">En partant de placards vides, il faudrait environ ${money(pack)} en magasin : le reste des paquets sert à d’autres repas. Prix estimés à partir de relevés réels, pas les prix du jour.</p></details>`;
}

// D'où vient chaque chiffre : poids pesé ou converti, valeur de référence ou médiane d'étiquettes
const LEGEND = `<p class="hint" style="margin-top:var(--sp-3)"><b>Pesé</b> : un poids écrit en grammes, exact si tu le pèses. <b>Converti</b> : cuillère, pièce ou tranche ramenée à un poids moyen, donc approximatif. <b>Ciqual</b> : table de référence de l’Anses. <b>Étiquettes</b> : valeur médiane de plusieurs emballages, quand la table n’a pas l’aliment. Poids mangeable, sans coquille ni peau. Sauf mention « cuit », les aliments sont comptés crus.</p>`;
const detail = (rows) => `<details class="more"><summary>Détail et sources, par ingrédient</summary><table class="nut"><thead><tr><th>Ingrédient</th><th>Poids</th><th>Énergie</th></tr></thead><tbody>${rows.map((x) => `<tr><th scope="row">${esc(x.name)}<br><span class="hint">${x.v ? esc(x.src || 'Étiquettes') : 'inconnu'}</span></th><td class="num">${x.g ? `${grams(x.g)}<br><span class="hint">${x.exact ? 'pesé' : 'converti'}</span>` : 'inconnu'}</td><td class="num">${x.v ? kcal1(nutOf(x.v, x.g).kcal) : 'non compté'}</td></tr>`).join('')}</tbody></table>${LEGEND}</details>`;
const margin = (n) => `<p class="hint" style="margin-top:var(--sp-2)">Estimation : compte plutôt entre ${kcal1(Math.round((n.kcal * 0.85) / 10) * 10)} et ${kcal1(Math.round((n.kcal * 1.15) / 10) * 10)} la portion, selon les produits et ce qui reste dans la poêle.</p>`;
function nutBlock(r, count) {
  const n = recipeNut(r.id); const k = count / r.servings; const base = recipeItems(r); const { back } = places(r);
  return `${nutTable([['1 portion', n], ...(count > 1 ? [[`Tout, ${many(count)}`, scaleNut(n, count)]] : [])])}${margin(n)}
    ${n.missing.length ? `<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>Total incomplet, non compté : ${esc(n.missing.join(', '))}.</span></p>` : ''}
    ${detail(base.map((x, i) => ({ ...x, g: x.g * k, exact: r.ingredients[back[i]]?.[1] === 'g' })))}${sourceHint()}`;
}
function mineNut() {
  const t = dishTotals(mine); const o = recipeNut(of); const d = Math.round((t.one.kcal - o.kcal) / 5) * 5; const base = recipeItems(R[of]); const { back } = places(R[of]);
  const same = (x) => x.b != null && base[x.b].id === x.f && Math.abs((base[x.b].g * portions) / R[of].servings - x.q) <= 0.3;
  return `<p class="tag sun" style="margin-bottom:var(--sp-3)">Ta version</p>${nutTable([['1 portion', t.one], ...(t.servings > 1 ? [[`Tout, ${many(t.servings)}`, t.all]] : [])])}<p class="hint num" style="margin-top:var(--sp-2)">Recette d’origine : ${kcal1(o.kcal)} la portion${Math.abs(d) >= 10 ? `, soit ${d > 0 ? '+' : '−'} ${Math.abs(d)} kcal pour la tienne` : ''}, et ${fmtNum(o.prot, 0)} g de protéines.</p>${margin(t.one)}
    ${t.missing.length ? `<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>Total incomplet, non compté : ${esc(t.missing.join(', '))}.</span></p>` : ''}
    ${detail(mine.items.map((x) => ({ ...x, g: x.q * (x.u === 'ml' ? x.d || 1 : 1), exact: same(x) ? R[of].ingredients[back[x.b]]?.[1] === 'g' : !x.conv })))}${sourceHint()}`;
}
