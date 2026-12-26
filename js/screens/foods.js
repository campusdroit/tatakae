// Aliments : la recherche commune (suivi, plats, calculateur), la quantité, l'étiquette et la
// description en mots. Les sources et le calcul sont dans js/core/foodbase.js et js/core/intake.js.
import { empty } from '../art/blank.js';
import { state, allDays, updateDay, saveFoods, saveFoodPrefs, numbersOn, numbersBlocked } from '../core/state.js';
import { today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { plate } from '../art/plates.js';
import { esc, toast, openSheet, fmtNum, wait } from '../core/ui.js';
import { R, SLOTS } from '../data/recipes.js';
import { FOODS, FOOD_CATS } from '../data/foods.js';
import * as I from '../core/intake.js';
import * as B from '../core/foodbase.js';
import { describe } from '../core/describe.js';
import { dishTotals } from '../core/dishes.js';
import { uid } from '../core/db.js';
import { app } from '../app.js';

export const LONG = { ...Object.fromEntries(Object.entries(SLOTS).map(([k, v]) => [k, v.long])), snack: 'Collations', drink: 'Boissons' };
export const num = (v) => { const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'); const n = Number(t); return t && Number.isFinite(n) && n >= 0 ? n : null; };
export const inp = (n) => (n == null ? '' : String(Math.round(n * 10) / 10).replace('.', ','));
export const kcal1 = (n) => `${Math.round(n).toLocaleString('fr-FR')} kcal`;
const stateTag = (s, name = '') => (s && !(s === 'cru' ? /\bcrue?s?\b/i : s === 'cuit' ? /\bcuite?s?\b/i : /égoutt/i).test(name) ? `<span class="tag ${s === 'cru' ? 'sage' : s === 'cuit' ? 'sun' : ''}">${s}</span>` : '');
export { stateTag };

// ---------- Tableau nutritionnel ----------
// Une valeur absente de la source est dite telle quelle : « non mesuré » ou « au moins »
export const nutValue = (n, k) => { const d = k === 'salt' ? 2 : 1; return !n.part?.includes(k) ? `${fmtNum(n[k], d)} g` : n[k] > 0 ? `au moins ${fmtNum(n[k], d)} g` : 'non connu'; };
export function nutTable(cols) { // [[titre, valeurs], …]
  return `<table class="nut"><thead><tr><th><span class="sr-only">Valeur</span></th>${cols.map(([l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>
    <tr class="k"><th scope="row">Énergie</th>${cols.map(([, n]) => `<td class="num">${n.part?.includes('kcal') ? 'au moins ' : ''}${kcal1(n.kcal)}</td>`).join('')}</tr>
    ${I.MACROS.map(([k, l]) => `<tr class="${l.startsWith('dont') ? 'sub' : ''}"><th scope="row">${l}</th>${cols.map(([, n]) => `<td class="num">${nutValue(n, k)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
export const sourceLine = (food) => { const s = B.sourceOf(food); return `<p class="hint">Source : ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.text)}</a>` : esc(s.text)}.</p>`; };

// ---------- Favoris, récents, produits gardés ----------
export const isFav = (id) => (state.foodPrefs.fav || []).includes(id);
export const toggleFav = (id) => { const f = state.foodPrefs.fav || []; return saveFoodPrefs({ fav: f.includes(id) ? f.filter((x) => x !== id) : [id, ...f] }); };
export const touch = (id) => saveFoodPrefs({ recent: [id, ...(state.foodPrefs.recent || []).filter((x) => x !== id)].slice(0, 30) });
// Un produit d'Open Food Facts consulté est gardé sur l'appareil : il se retrouve ensuite sans réseau
async function keep(food) { if (!food.id.startsWith('o:')) return; const { id, name, brand, v, unit, ml, src, odd } = food; await saveFoods([...state.foods.filter((x) => x.id !== id), { id, name, brand, v, unit, ml, src, ...(odd ? { odd } : {}) }]); }
export const findFood = (id) => B.foodById(id, state.foods);
const lookup = (id) => { if (id.startsWith('r:')) return R[id.slice(2)] ? { recipe: R[id.slice(2)] } : null; if (id.startsWith('d:')) { const d = state.dishes.find((x) => x.id === id); return d ? { dish: d } : null; } const f = findFood(id); return f ? { food: f } : null; };

// ---------- Recherche commune ----------
export function finder({ id, dishes = true, recipes = true, drink = false, skip = null, focus = false, onFood, onDish, onRecipe, onLabel, tail = () => '' }) {
  let q = ''; let cat = drink ? 'boissons' : null; let off = null; let failed = false; let past = []; const on = numbersOn();
  const row = (x) => {
    if (x.recipe) return `<button class="list-item" data-a="fzR" data-id="${x.recipe.id}">${plate(x.recipe.id)}<span class="grow"><span class="nm">${esc(x.recipe.name)}</span><br><span class="subtle">Recette de l’app, par portion</span></span>${icon('right', 'chev')}</button>`;
    if (x.dish) return `<button class="list-item" data-a="fzD" data-id="${esc(x.dish.id)}"><span class="thumb coral">${icon('plate')}</span><span class="grow"><span class="nm">${esc(x.dish.name || 'Plat sans nom')}</span><br><span class="subtle">Mon plat${on ? `, ${kcal1(dishTotals(x.dish).one.kcal)} la portion` : ''}</span></span>${icon('right', 'chev')}</button>`;
    const f = x.food; const v = I.valuesOf(f);
    return `<button class="list-item" data-a="fzF" data-id="${esc(f.id)}"><span class="grow"><span class="nm">${esc(f.name)}</span>${f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? ` <span class="subtle">${esc(f.brand)}</span>` : ''}<br><span class="subtle">${on ? `${kcal1(v[0])} pour 100 ${f.ml && !f.code && f.ml === 1 ? 'ml' : 'g'}, ` : ''}${B.sourceOf(f).short}</span></span>${stateTag(B.stateOf(B.officialName(f)), f.name)}</button>`;
  };
  const block = (title, list) => (list.length ? `<div class="label" style="margin-top:var(--sp-4)">${title}</div><div class="list">${list.map(row).join('')}</div>` : '');
  const online = () => {
    const t = q.trim(); if (t.length < 3) return '';
    const mine = off && off.q === t ? off : null;
    if (mine?.busy) return `<p style="margin-top:var(--sp-4)">${wait('Recherche dans Open Food Facts…')}</p>`;
    if (mine?.error) return `<p class="note" style="margin-top:var(--sp-4)">${icon('info')}<span>${esc(mine.error)}</span></p><button class="txt-btn" data-a="fzNet">${icon('refresh')} Réessayer</button>`;
    if (mine) return `${block('Produits de marque, Open Food Facts', mine.list.map((food) => ({ food })))}${!mine.list.length ? empty(`Aucun produit utilisable dans Open Food Facts pour « ${esc(t)} ».`, { art: 'loupe', row: true }) : ''}<p class="hint" style="margin-top:var(--sp-2)">Fiches remplies par des bénévoles : compare avec l’emballage.${mine.skipped ? ` ${mine.skipped} fiche${mine.skipped > 1 ? 's' : ''} sans valeurs complètes écartée${mine.skipped > 1 ? 's' : ''}.` : ''}</p>`;
    return `<button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="fzNet">${icon('cart')} ${B.isCode(t) ? 'Chercher ce code-barres' : 'Chercher un produit de marque'}</button><p class="hint" style="margin-top:var(--sp-2)">Dans Open Food Facts, sur Internet. Seul ce que tu as écrit ici est envoyé, rien sur toi.</p>`;
  };
  const results = () => {
    const t = q.trim();
    if (!t) {
      if (cat) return `<div class="list">${FOODS.filter((f) => f.cat === cat).map((food) => row({ food })).join('')}</div>`;
      const ok = (x) => x && (dishes || !x.dish) && (recipes || !x.recipe) && x.dish?.id !== skip; const fav = (state.foodPrefs.fav || []).map(lookup).filter(ok);
      const rec = [...new Set([...(state.foodPrefs.recent || []), ...past])].filter((k) => !isFav(k)).map(lookup).filter(ok).slice(0, 8);
      return `${block('Favoris', fav)}${block('Récemment', rec)}`;
    }
    const opt = { custom: state.foods, dishes: dishes ? state.dishes.filter((d) => d.id !== skip) : [], recipes };
    let list = B.isCode(t) ? state.foods.filter((f) => f.id === `o:${t.replace(/\s/g, '')}`).map((c) => ({ food: I.customFood(c) })) : B.search(t, opt); let note = '';
    if (!list.length && !B.isCode(t)) { const c = B.correct(t, state.foods); if (c) { list = B.search(c, opt); if (list.length) note = `<p class="note sage" style="margin-top:var(--sp-3)"><span>Rien pour « ${esc(t)} ». Voici les résultats pour <b>« ${esc(c)} »</b>.</span></p>`; } }
    return `${note}<div class="list" style="margin-top:var(--sp-2)">${list.map(row).join('')}</div>${!list.length && !B.isCode(t) ? (B.tableReady() || failed ? empty(`Rien dans la table Ciqual pour « ${esc(t)} ». Essaie un mot plus simple, un produit de marque ou l’étiquette.`, { art: 'loupe', row: true }) : `<p>${wait('Ouverture de la table des aliments…')}</p>`) : ''}
      ${failed ? '<p class="hint">La table complète n’a pas pu s’ouvrir. Seuls les aliments courants sont proposés.</p>' : ''}${online()}`;
  };
  const draw = () => { const el = document.getElementById(`${id}-res`); if (el) el.innerHTML = results(); };
  B.loadTable().then(draw).catch(() => { failed = true; draw(); });
  allDays().then((days) => { const s = new Set(); for (const d of days.filter((x) => x.food?.length).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30)) for (const e of [...d.food].reverse()) s.add(e.d || (e.r ? `r:${e.r}` : e.f)); past = [...s].filter(Boolean); draw(); });
  const pick = async (food) => { await keep(food); await touch(food.id); onFood(food); };
  return {
    text: () => q.trim(),
    html: () => `<input class="input" type="search" enterkeyhint="search" id="${id}-q" data-c="fzQ" data-live placeholder="Riz blanc cru, yaourt, code-barres…" aria-label="Chercher un aliment" autocomplete="off" autocorrect="off" value="${esc(q)}" ${focus ? 'autofocus' : ''}>
      <div class="chips" id="${id}-cats" style="margin-top:var(--sp-3)">${Object.entries(FOOD_CATS).map(([k, l]) => `<button class="chip" data-a="fzCat" data-v="${k}" aria-pressed="${cat === k}">${l}</button>`).join('')}</div>
      <div id="${id}-res" aria-live="polite">${results()}</div>${tail()}
      <button class="txt-btn" style="margin-top:var(--sp-3)" data-a="fzLabel">${icon('plus')} Saisir les valeurs d’une étiquette</button>`,
    changes: { fzQ: (el) => { q = el.value; draw(); } },
    actions: {
      fzCat: (el) => { cat = cat === el.dataset.v ? null : el.dataset.v; q = ''; document.getElementById(`${id}-q`).value = ''; document.querySelectorAll(`#${id}-cats .chip`).forEach((c) => c.setAttribute('aria-pressed', c.dataset.v === cat)); draw(); },
      fzF: (el) => { const f = findFood(el.dataset.id) || I.customFood(off?.list?.find((x) => x.id === el.dataset.id)); return pick(f); },
      fzR: async (el) => { await touch(`r:${el.dataset.id}`); onRecipe(R[el.dataset.id]); },
      fzD: async (el) => { await touch(el.dataset.id); onDish(state.dishes.find((d) => d.id === el.dataset.id)); },
      fzLabel: () => onLabel(B.isCode(q) ? '' : q.trim()),
      fzNet: async () => { const t = q.trim(); off = { q: t, busy: true }; draw(); let out; try { out = await B.searchOff(t); } catch (e) { out = { error: e.message }; } if (off?.q !== t) return; off = { q: t, ...out }; draw(); },
    },
  };
}

// ---------- Quantité d'un aliment ----------
const EYE = /poing|poignée|cuillère|paume|doigt|assiette|bol|couche|portion|morceau|part/i;
// onOk(ligne du journal, { q, u }) ; `meals` propose de choisir le repas (calculateur)
export function amountSheet(food, { entry, start, okLabel = 'Ajouter', onOk, onDel, meals = false } = {}) {
  let mode = entry ? (entry.how === 'g' || !food.portions.length ? 'g' : 'p') : start || !food.portions.length || meals ? 'g' : 'p';
  let i = 0; let count = 1; const volume = food.ml && (food.cat === 'boissons' || food.custom); let u = start?.u || entry?.u || (volume ? 'ml' : 'g');
  const per = () => (u === 'ml' ? food.ml || 1 : 1); let q = start?.q ?? (entry ? entry.g / per() : food.portions[0]?.[1] || 100); let slot = null; const on = numbersOn();
  if (entry && mode === 'p') { const k = food.portions.findIndex(([l]) => entry.label.includes(l)); if (k >= 0) { i = k; count = Math.round((entry.g / food.portions[k][1]) * 4) / 4 || 0.5; } else mode = 'g'; }
  const make = () => { if (mode === 'g') return { ...I.foodEntry(food, q * per(), 'g', `${fmtNum(q, 1)} ${u}`), u };
    const [l, w] = food.portions[i]; return I.foodEntry(food, w * count, EYE.test(l) ? 'approx' : 'std', `${count === 1 ? '' : `${fmtNum(count, 2)} × `}${l}, env. ${fmtNum(w * count, 0)} ${volume ? 'ml' : 'g'}`); };
  const live = () => { if (!on) return ''; const e = make(); return `<div class="nut-now" aria-live="polite"><b class="num">${mode === 'p' ? 'env. ' : ''}${kcal1(e.n.kcal)}</b><span class="subtle">pour ${esc(e.label.replace(/^.*env\. /, 'env. '))}</span></div>${nutTable([[mode === 'g' ? `${fmtNum(q, 1)} ${u}` : 'Ta portion', e.n], [`100 ${volume ? 'ml' : 'g'}`, I.nutOf(I.valuesOf(food), 100)]])}`; };
  const st = B.stateOf(B.officialName(food));
  const body = () => `${st ? `<p class="hint" style="margin:0 0 var(--sp-3)">${stateTag(st)} ${B.STATE_HINT[st]}</p>` : ''}${food.odd ? `<p class="note" style="margin-bottom:var(--sp-3)">${icon('alert')}<span>Sur cette fiche, l’énergie ne correspond pas aux protéines, glucides et lipides. Vérifie sur l’emballage.</span></p>` : ''}
    ${food.portions.length ? `<div class="segmented" style="margin-bottom:var(--sp-4)"><button data-a="mode" data-v="g" aria-pressed="${mode === 'g'}">Quantité exacte</button><button data-a="mode" data-v="p" aria-pressed="${mode === 'p'}">À peu près</button></div>` : ''}
    ${mode === 'p' ? `<div class="chips wrap">${food.portions.map(([l, w], k) => `<button class="chip" data-a="por" data-v="${k}" aria-pressed="${k === i}">${esc(l)} <span class="num" style="opacity:.75">${fmtNum(w, 0)} ${volume ? 'ml' : 'g'}</span></button>`).join('')}</div>
      <div class="row between" style="margin:var(--sp-4) 0"><b>Combien ?</b><div class="stepper"><button data-a="n" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${fmtNum(count, 2)}</span><button data-a="n" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div><p class="hint">À l’œil, c’est très bien. Un écart de 20 à 30 % est normal.</p>`
    : `<div class="field"><label for="am-q">Quantité</label><div class="qty-row"><button class="icon-btn" data-a="step" data-d="-10" aria-label="10 de moins">${icon('minus')}</button><input id="am-q" class="input num" inputmode="decimal" autocomplete="off" data-c="q" data-live value="${esc(inp(q))}"><button class="icon-btn" data-a="step" data-d="10" aria-label="10 de plus">${icon('plus')}</button>${food.ml ? `<div class="segmented"><button data-a="u" data-v="g" aria-pressed="${u === 'g'}">g</button><button data-a="u" data-v="ml" aria-pressed="${u === 'ml'}">ml</button></div>` : '<span class="muted">g</span>'}</div>${food.ml && food.ml !== 1 ? `<span class="hint">1 ml compte pour environ ${fmtNum(food.ml, 2)} g.</span>` : ''}</div>`}
    <div id="am-n">${live()}</div>
    ${meals ? `<div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Ajouter au suivi d’aujourd’hui</div><div class="chips wrap">${I.COURSES.map((s) => `<button class="chip" data-a="slot" data-v="${s}" aria-pressed="${s === slot}">${LONG[s]}</button>`).join('')}</div>` : ''}
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">${okLabel}</button>${onDel ? '<button class="btn danger block" style="margin-top:var(--sp-3)" data-a="del">Retirer</button>' : ''}
    <div class="row wrap" style="margin-top:var(--sp-2);gap:0 var(--sp-4)"><button class="txt-btn" data-a="fav" aria-pressed="${isFav(food.id)}">${icon('star')} ${isFav(food.id) ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>${food.id.startsWith('o:') ? `<button class="txt-btn" data-a="again">${icon('refresh')} Actualiser la fiche</button>` : ''}${food.id.startsWith('p:') && state.foods.some((x) => x.id === food.id) ? `<button class="txt-btn" data-a="fix">${icon('edit')} Corriger les valeurs</button>` : ''}</div>${sourceLine(food)}`;
  const show = () => { const el = document.getElementById('am-n'); if (el) el.innerHTML = live(); };
  const set = (v) => { q = Math.min(v, 5000); show(); };
  const reopen = (f) => { sheet.close(); amountSheet(f, { entry, start, okLabel, onOk, onDel, meals }); };
  const sheet = openSheet({ title: esc(food.name), body, changes: { q: (el) => { const v = num(el.value); if (v != null) set(v); } }, actions: {
    mode: (el) => { if (el.dataset.v === 'g' && mode === 'p') q = Math.round((food.portions[i][1] * count) / per()); mode = el.dataset.v; sheet.update(body); },
    u: (el) => { if (el.dataset.v === u) return; const g = q * per(); u = el.dataset.v; q = Math.round((g / per()) * 10) / 10; sheet.update(body); },
    step: (el) => { set(Math.max(0, q + Number(el.dataset.d))); document.getElementById('am-q').value = inp(q); },
    por: (el) => { i = Number(el.dataset.v); count = 1; sheet.update(body); },
    n: (el) => { const d = Number(el.dataset.d); const s = count < 2 || (count === 2 && d < 0) ? 0.5 : 1; count = Math.max(0.5, Math.min(30, count + d * s)); sheet.update(body); },
    slot: (el) => { slot = el.dataset.v; sheet.update(body); },
    fav: async () => { await toggleFav(food.id); sheet.update(body); },
    again: async () => { try { const { list } = await B.searchOff(`${food.id.slice(2)}`); if (!list[0]) { toast('Cette fiche n’est plus disponible', 'info'); return; } await keep(list[0]); toast('Fiche à jour'); reopen(I.customFood(list[0])); } catch (e) { toast(e.message, 'alert'); } },
    fix: () => { sheet.close(); labelSheet('', { edit: state.foods.find((x) => x.id === food.id), onDone: (f) => amountSheet(f, { entry, start, okLabel, onOk, onDel, meals }) }); },
    ok: async () => { const raw = document.getElementById('am-q'); if (raw && !num(raw.value)) { toast('Indique une quantité', 'info'); return; } if (meals && !slot) { toast('Choisis d’abord un repas', 'info'); return; } const e = make(); sheet.close(); await onOk(e, { q: mode === 'g' ? q : e.g / per(), u, slot }); },
    del: async () => { sheet.close(); await onDel(); },
  } });
}

// ---------- D'après une étiquette ----------
export function labelSheet(name, { edit = null, onDone }) {
  const v = edit?.v || []; const f = (id, l, x, hint = 'Facultatif') => `<div class="field"><label for="${id}">${l}</label><input id="${id}" class="input" inputmode="decimal" autocomplete="off" placeholder="${hint}" value="${esc(x == null ? '' : String(x).replace('.', ','))}"></div>`;
  const F = [['lb-k', 'Énergie (kcal)', ''], ['lb-p', 'Protéines (g)'], ['lb-c', 'Glucides (g)'], ['lb-f', 'Lipides (g)'], ['lb-b', 'Fibres (g)'], ['lb-s', 'dont sucres (g)'], ['lb-a', 'dont saturés (g)'], ['lb-l', 'Sel (g)']];
  let ml = !!edit?.ml;
  const sheet = openSheet({ title: edit ? 'Corriger les valeurs' : 'D’après l’étiquette', body: `<p class="muted">Recopie la colonne « pour 100 g » (ou 100 ml). Ces valeurs seront marquées « saisie manuelle ».</p>
    <div class="field"><label for="lb-n">Nom</label><input id="lb-n" class="input" autocomplete="off" value="${esc(edit?.name || name)}"></div>
    <div class="segmented" id="lb-ml" style="margin-bottom:var(--sp-4)"><button data-a="ml" data-v="" aria-pressed="${!ml}">Pour 100 g</button><button data-a="ml" data-v="1" aria-pressed="${ml}">Pour 100 ml</button></div>
    <div class="input-row">${[0, 1, 2, 5, 3, 6, 4, 7].map((i) => f(F[i][0], F[i][1], v[i], F[i][2])).join('')}${f('lb-u', 'Une portion (g ou ml)', edit?.unit?.[1])}</div><button class="btn block" data-a="ok">${edit ? 'Enregistrer' : 'Continuer'}</button>`, actions: {
    ml: (el) => { ml = !!el.dataset.v; document.querySelectorAll('#lb-ml button').forEach((b) => b.setAttribute('aria-pressed', !!b.dataset.v === ml)); },
    ok: async () => {
      const g = (id) => num(document.getElementById(id).value); const n = document.getElementById('lb-n').value.trim(); const row = F.map(([id]) => g(id)); const [k, ...m] = row;
      if (F.some(([id]) => document.getElementById(id).value.trim() && g(id) == null)) { toast('Une valeur n’est pas un nombre', 'info'); return; }
      if (!n || k == null) { toast('Il faut au moins un nom et l’énergie', 'info'); return; }
      if (k > 905 || m.some((x) => x > 100) || (row[1] || 0) + (row[2] || 0) + (row[3] || 0) > 105) { toast('Ces valeurs dépassent ce que 100 g peuvent contenir. As-tu pris les kJ ?', 'alert'); return; }
      if (row[5] > row[2] && row[2] != null || row[6] > row[3] && row[3] != null) { toast('Les sucres ou les saturés dépassent leur total. Vérifie les lignes', 'alert'); return; }
      const unit = g('lb-u'); const food = { id: edit?.id || `p:${uid()}`, name: n, v: row, unit: unit ? ['Portion', unit] : null, ml, src: { k: 'label', date: today() } };
      await saveFoods([...state.foods.filter((x) => x.id !== food.id), food]); await touch(food.id); sheet.close(); onDone(I.customFood(food));
    } } });
}

// ---------- Décrire avec des mots ----------
// Propose une liste ; rien n'est enregistré avant que la personne ait vérifié chaque ligne.
export async function describeSheet({ title = 'Décrire avec des mots', okLabel = 'Ajouter', text = '', onDone }) {
  await B.loadTable().catch(() => {}); let rows = null; let said = text;
  const row = (r, i) => (!r.options.length ? `<div class="ds-row"><div class="grow"><b>« ${esc(r.text)} »</b><div class="hint">Je ne reconnais pas cet aliment. Retire-le, puis ajoute-le par la recherche.</div></div><button class="icon-btn" data-a="rm" data-i="${i}" aria-label="Retirer ${esc(r.text)}">${icon('x')}</button></div>`
    : `<div class="ds-row wrap"><select class="input" data-c="pick" data-i="${i}" aria-label="Aliment pour ${esc(r.text)}">${r.options.map((f, k) => `<option value="${k}" ${k === (r.k || 0) ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
      <div class="qty-row"><input class="input num" inputmode="decimal" data-c="q" data-live data-i="${i}" value="${esc(inp(r.q))}" placeholder="?" aria-label="Quantité de ${esc(r.text)}"><span class="muted">${r.u}</span><button class="icon-btn" data-a="rm" data-i="${i}" aria-label="Retirer ${esc(r.text)}">${icon('x')}</button></div>
      <p class="hint">${r.fixed ? `Compris « ${esc(r.fixed)} » pour « ${esc(r.text)} ». ` : ''}${r.ask ? 'Cru ou cuit ? Choisis la version qui correspond à ton poids. ' : ''}<span data-est="${i}">${r.q == null ? 'Quantité à compléter.' : r.est ? 'Quantité estimée, à vérifier.' : ''}</span></p></div>`);
  const body = () => (!rows ? `<p class="muted">Écris ce que tu as mangé ou cuisiné. L’app en tire une liste que tu vérifies avant d’enregistrer.</p>
      <textarea class="input" id="ds-t" rows="4" aria-label="Description" placeholder="Du riz avec du poulet et un peu de mozzarella">${esc(said)}</textarea><button class="btn block" style="margin-top:var(--sp-3)" data-a="go">Proposer une liste</button>
      <p class="hint" style="margin-top:var(--sp-3)">Reconnaissance de mots faite sur ton appareil, sans intelligence artificielle ni envoi. Les tournures compliquées peuvent lui échapper.</p>`
    : `<p class="muted">Vérifie les aliments et les quantités. Les valeurs viennent ensuite de la base, pas de cette lecture.</p>${rows.map(row).join('')}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">${okLabel}</button><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="back">Modifier ma description</button>`);
  const sheet = openSheet({ title, body,
    changes: { pick: (el) => { rows[el.dataset.i].k = Number(el.value); rows[el.dataset.i].ask = false; }, q: (el) => { const r = rows[el.dataset.i]; r.q = num(el.value); r.est = false; const h = document.querySelector(`[data-est="${el.dataset.i}"]`); if (h) h.textContent = r.q ? '' : 'Quantité à compléter.'; } },
    actions: {
      go: () => { said = document.getElementById('ds-t').value; const l = describe(said, { custom: state.foods }); if (!l.length) { toast('Écris au moins un aliment', 'info'); return; } rows = l; sheet.update(body); },
      back: () => { rows = null; sheet.update(body); }, rm: (el) => { rows.splice(Number(el.dataset.i), 1); if (!rows.length) rows = null; sheet.update(body); },
      ok: async () => {
        if (rows.some((r) => !r.options.length)) { toast('Retire d’abord les lignes non reconnues', 'info'); return; }
        if (rows.some((r) => !r.q)) { toast('Il manque une quantité', 'info'); return; }
        const out = rows.map((r) => ({ food: r.options[r.k || 0], q: r.q, u: r.u, est: r.est })); sheet.close(); for (const x of [...out].reverse()) await touch(x.food.id); await onDone(out);
      },
    } });
}
// Une ligne vérifiée → ligne du journal
export const wordsEntry = ({ food, q, u, est }) => ({ ...I.foodEntry(food, q * (u === 'ml' ? food.ml || 1 : 1), est ? 'approx' : 'g', `${est ? 'env. ' : ''}${fmtNum(q, 1)} ${u}`), u });

// ---------- Écran « Calculer un aliment » ----------
export const addEntry = (date, slot, e) => updateDay(date, (x) => { x.food = [...(x.food || []), { ...e, ...I.where(slot), id: uid(), at: Date.now() }]; });
let calc = null;
export function calcView() {
  if (!numbersOn()) return page(banner({ tone: 'peach', back: 'nutrition', title: 'Calculer un aliment' }), `<div class="narrow">${sec('Chiffres masqués', `<p class="muted">Ce calcul n’est pas affiché ${numbersBlocked() ? 'dans ta situation' : 'parce que tu as masqué les calories'}. Le suivi, les plats et les portions marchent aussi sans chiffres.</p><a class="btn secondary block" style="margin-top:var(--sp-4)" href="#/nutrition/journal">Mon suivi</a>`)}</div>`);
  const amount = (food) => amountSheet(food, { meals: true, okLabel: 'Ajouter à mon suivi', onOk: async (e, { slot }) => { await addEntry(today(), slot, e); toast(`Ajouté : ${LONG[slot].toLowerCase()}`); app.refresh(); } });
  calc = finder({ id: 'cal', dishes: false, recipes: false, onFood: amount, onLabel: (n) => labelSheet(n, { onDone: amount }) });
  return page(banner({ tone: 'peach', back: 'nutrition', title: 'Calculer un aliment', sub: 'Cherche, indique le poids, lis le résultat.' }), `<div class="split"><div>${sec('', calc.html())}</div><div>
    ${sec('Cru ou cuit ?', '<p class="muted">Le riz et les pâtes gonflent en cuisant, la viande perd de l’eau. Choisis la ligne qui correspond au moment où tu pèses : « cru » avant cuisson, « cuit » après.</p>')}
    ${sec('Plusieurs ingrédients ?', `<p class="muted">Compose ton plat : l’app additionne tout et donne le total par portion.</p><a class="btn secondary block" style="margin-top:var(--sp-3)" href="#/nutrition/plat/nouveau">${icon('plus')} Créer mon plat</a>`)}
    ${sec('D’où viennent les valeurs', '<p class="muted">Aliments : table <a href="https://ciqual.anses.fr/" target="_blank" rel="noopener">Ciqual</a> de l’Anses, enregistrée dans l’app et disponible hors ligne. Produits de marque : <a href="https://fr.openfoodfacts.org/" target="_blank" rel="noopener">Open Food Facts</a>, base ouverte (licence ODbL). Calcul : valeur pour 100 g × quantité ÷ 100.</p>')}</div></div>`);
}
export const calcActions = Object.fromEntries(['fzCat', 'fzF', 'fzLabel', 'fzNet'].map((k) => [k, (el) => calc.actions[k](el)]));
export const calcChanges = { fzQ: (el) => calc.changes.fzQ(el) };
