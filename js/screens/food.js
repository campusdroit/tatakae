// Journal alimentaire : la journée, l'ajout d'un aliment, le guide des portions.
// Il complète les repas cochés « Mangé » (day.meals) ; les aliments ajoutés sont dans day.food.
// Ton : informer, jamais juger. Aucun repas à sauter, rien à compenser, pas de points.
import { state, getDay, updateDay, allDays, getWeekPlan, saveFoods, saveNutri, needsNow, numbersOn } from '../core/state.js';
import { today, addDays, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { plate } from '../art/plates.js';
import { esc, toast, openSheet, fmtNum, switchInput } from '../core/ui.js';
import { rangeBar, bandChart } from '../core/charts.js';
import { R, SLOTS } from '../data/recipes.js';
import { FOODS, FOOD, FOOD_CATS, GUIDE } from '../data/foods.js';
import { CIQUAL_META } from '../data/ciqual.js';
import * as I from '../core/intake.js';
import { uid } from '../core/db.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { app } from '../app.js';

let date = null; let shown = {}; let seen = null;
const LONG = { ...Object.fromEntries(Object.entries(SLOTS).map(([k, v]) => [k, v.long])), snack: 'Collations', drink: 'Boissons' };
const kc = (n) => `${(n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10).toLocaleString('fr-FR')} kcal`;
const g0 = (n) => `${Math.round(n)} g`;
const num = (v) => { const n = Number(String(v ?? '').trim().replace(',', '.')); return String(v ?? '').trim() && Number.isFinite(n) && n >= 0 ? n : null; };
export const sourceHint = () => `<p class="hint">Valeurs moyennes de la <a href="${CIQUAL_META.url}" target="_blank" rel="noopener">table Ciqual</a> (Anses). Ce sont des estimations : la marque, la cuisson et la portion réelle changent le résultat.</p>`;

function message(t, target, isToday, bmr) {
  if (!t.count) return '';
  if (t.unknown) return 'Un repas noté n’est pas estimé, le total est donc incomplet. Ce n’est pas grave.';
  if (!target) return '';
  if (t.lo > target.hi) return 'Une journée plus copieuse que ton repère, comme il en arrive à tout le monde. Rien à rattraper : au prochain repas, mange normalement, à ta faim.';
  if (t.mains === 3 && t.hi < target.lo) return `Tu as noté moins que ton repère${bmr && t.hi < bmr ? ', et même moins que ce que ton corps dépense au repos' : ''}. ${isToday ? 'Si tu as encore faim, ajoute quelque chose : ce repère n’est pas un maximum.' : 'Il manque peut-être simplement une note.'}`;
  return t.mains === 3 ? 'Dans les environs de ton repère.' : '';
}

function itemRow(slot, x) {
  const n = shown.on ? `<span class="num subtle">${kc(x.n.kcal)}</span>` : '';
  const sub = x.meal ? (x.size ? `Repas ${I.SIZES[x.size].label.toLowerCase()}, ordre de grandeur` : `${String(x.k).replace('.', ',')} portion${x.k >= 2 ? 's' : ''}`) : x.label;
  return `<button class="list-item" data-a="${x.meal ? 'fdMeal' : 'fdEdit'}" data-s="${slot}" data-id="${x.id || ''}">${x.r ? plate(x.r) : ''}<span class="grow"><span class="nm">${esc(x.name)}</span><br><span class="subtle">${esc(sub)}</span></span>${n}</button>`;
}
function slotBlock(slot, day, dp) {
  const s = I.slotIntake(day, slot); const m = day.meals?.[slot]; const p = dp?.[slot]; const planned = !m && p?.r && R[p.r];
  return sec(LONG[slot], `<div class="list">${s.items.map((x) => itemRow(slot, x)).join('')}
    ${s.unknown || (m?.status && !R[m.r] && !m.size) ? `<div class="fd-ask"><div class="nm">${esc(m.text || 'Mangé, sans détail')}</div><p class="hint" style="margin:3px 0 10px">Pas de détail à donner si tu n’en as pas envie. Une idée de la taille suffit :</p><div class="chips wrap">${sizeChips(slot)}</div></div>` : ''}
    ${planned ? `<div class="list-item">${plate(p.r)}<span class="grow"><span class="nm">${esc(planned.name)}</span><br><span class="subtle">Prévu au menu</span></span><button class="btn small secondary" data-a="fdAte" data-s="${slot}">Mangé</button></div>` : ''}</div>
    ${!s.items.length && !planned && !m ? '<p class="empty" style="padding:0 0 4px">Rien de noté.</p>' : ''}`, { cls: 'fd-slot', link: `<button class="link" data-a="fdAdd" data-s="${slot}">${icon('plus')} Ajouter</button>` });
}
const sizeChips = (slot) => Object.entries(I.SIZES).map(([k, v]) => `<button class="chip" data-a="fdSize" data-s="${slot}" data-v="${k}">${v.label}</button>`).join('');

export async function journalView(id) {
  const t = today(); if (seen !== t) { date = t; seen = t; } if (/^\d{4}-\d\d-\d\d$/.test(id || '') && id <= t && shown.asked !== id) { date = id; } shown.asked = id; if (!date || date > t) date = t;
  const [day, days, plan, need] = await Promise.all([getDay(date), allDays(), getWeekPlan(date), needsNow()]);
  const on = numbersOn() && need.status !== 'none'; shown = { ...shown, on, day }; const quiet = need.held || paused('suivi', date); const target = on && !quiet ? need.target : null; const tot = I.dayIntake(day);
  const msg = on && !quiet ? message(tot, target, date === t, need.e?.bmr) : ''; const water = day.water || 0; const goal = state.profile.waterGoalGlasses || 6;
  const fv = Math.floor(tot.fv / 80 + 0.25); const back = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13)); const map = Object.fromEntries(days.map((d) => [d.id, d]));
  const rows = back.map((d) => { const x = map[d] && I.dayIntake(map[d]); return { x: d, y: x && x.mains >= 2 && !x.unknown ? x.kcal : null, full: x?.mains === 3 && !x.unknown, hi: x?.hi }; });
  const low = on && need.e && rows.slice(-8, -1).filter((r) => r.full && r.hi < need.e.bmr).length >= 3;
  const past = days.filter((d) => d.id !== date && (d.food?.length || Object.values(d.meals || {}).some((m) => m?.status))).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30);
  const macro = (l, v, r) => `<div class="line fd-m"><span class="grow">${l}</span><span class="num"><b>${g0(v)}</b>${r ? ` <span class="subtle">repère ${r[0]} à ${r[1]} g</span>` : ''}</span></div>`;
  const menu = awake(plan).days[date];
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Journal', sub: 'Facultatif. Note ce que tu veux, à peu près, quand tu veux.' }), `${pauseNote(['suivi', 'besoins'], 'Aucun repère à suivre. Noter reste possible, sans obligation.')}<div class="split"><div>
    <section class="sec"><div class="daynav"><button class="icon-btn" data-a="fdShift" data-d="-1" aria-label="Jour précédent">${icon('left')}</button><h2>${date === t ? 'Aujourd’hui' : esc(longDate(date))}</h2><button class="icon-btn" data-a="fdShift" data-d="1" aria-label="Jour suivant" ${date >= t ? 'disabled' : ''}>${icon('right')}</button></div>
    ${on ? (tot.count ? `<div class="fd-tot"><span class="subtle">Noté, environ</span><b class="num">${I.r50(tot.kcal).toLocaleString('fr-FR')}<small> kcal</small></b></div>
      ${target ? rangeBar(I.r50(tot.kcal), target.lo, target.hi, `Environ ${I.r50(tot.kcal)} kilocalories notées, repère ${target.lo} à ${target.hi}`) : ''}
      <p class="hint" style="margin:10px 0 0">${I.LEVELS[tot.level] || ''} : entre ${tot.lo.toLocaleString('fr-FR')} et ${tot.hi.toLocaleString('fr-FR')} kcal.</p>` : `<p class="muted">Rien de noté pour ce jour. ${target ? `Ton repère : ${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal.` : ''}</p>`) : ''}
    ${msg ? `<p class="note sage" style="margin-top:16px"><span>${msg}</span></p>` : ''}
    ${low ? `<p class="note" style="margin-top:14px">${icon('info')}<span>Plusieurs jours récents sont notés sous ce que ton corps dépense au repos. S’il manque des notes, tout va bien. Sinon, mange davantage, et parles-en à un médecin ou à un diététicien si c’est difficile.</span></p>` : ''}
    ${on && !quiet && !need.target && need.status !== 'ok' ? `<a class="txt-btn" href="#/nutrition/besoins">Situer ces chiffres : mes besoins ${icon('right')}</a>` : ''}</section>
    ${I.SLOTS_ALL.map((s) => slotBlock(s, day, menu)).join('')}</div>
  <div>${sec('Eau', `<div class="row between"><p style="margin:0">${water} sur ${goal} verres<br><span class="subtle">Le thé, la soupe et le café comptent aussi, en plus.</span></p><div class="stepper"><button data-a="fdWater" data-d="-1" aria-label="Retirer un verre">${icon('minus')}</button><button data-a="fdWater" data-d="1" aria-label="Ajouter un verre">${icon('plus')}</button></div></div>`)}
    ${tot.count ? sec('Dans l’assiette', `<div class="line fd-m"><span class="grow">Fruits et légumes</span><span class="num"><b>env. ${fv}</b> <span class="subtle">portion${fv > 1 ? 's' : ''}, repère 5</span></span></div>
      ${on ? `${macro('Protéines', tot.prot, target?.prot)}${macro('Glucides', tot.carb, target?.carb)}${macro('Lipides', tot.fat, target?.fat)}${macro('Fibres', tot.fib, [25, 30])}` : ''}
      ${tot.rough ? '<p class="hint" style="margin-top:10px">Les repas notés « léger, moyen ou copieux » n’ont pas de détail : les protéines et les fibres sont donc sous-estimées.</p>' : ''}
      ${on ? sourceHint() : ''}`) : ''}
    ${on && rows.filter((r) => r.y).length >= 3 ? sec('Les 14 derniers jours', `${bandChart(rows, { lo: target?.lo, hi: target?.hi, unit: ' kcal', label: 'Énergie estimée par jour, sur 14 jours' })}<p class="hint" style="margin-top:8px">${target ? 'La bande claire est ton repère. ' : ''}Seuls les jours avec au moins deux repas estimés apparaissent. Regarde l’ensemble, pas un jour seul.</p>`) : ''}
    ${sec('Pour t’aider', `<div class="list"><a class="list-item" href="#/nutrition/portions"><span class="thumb sun">${icon('bowl')}</span><span class="grow"><span class="nm">Reconnaître les portions</span><br><span class="subtle">Avec ou sans balance</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/besoins"><span class="thumb coral">${icon('flame')}</span><span class="grow"><span class="nm">Mes besoins énergétiques</span></span>${icon('right', 'chev')}</a></div>
      ${(state.nutri.flags || []).includes('ed') ? '' : `<div class="row between" style="padding:14px 0 0"><div class="grow"><b>Afficher les calories</b><div class="hint">Le journal marche aussi sans chiffres.</div></div>${switchInput('fdShow', numbersOn(), 'Afficher les calories')}</div>`}`)}
    ${past.length ? sec('Jours précédents', `<div class="list">${past.map((d) => { const names = [...Object.values(d.meals || {}).filter((m) => m?.status).map((m) => (R[m.r] && m.status !== 'other' ? R[m.r].name : m.text || 'Mangé')), ...(d.food || []).map((f) => f.name)]; return `<button class="list-item" data-a="fdGo" data-d="${d.id}"><span class="grow"><span class="nm">${esc(longDate(d.id))}</span><br><span class="subtle">${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? '…' : ''}</span></span>${icon('right', 'chev')}</button>`; }).join('')}</div>`) : ''}</div></div>`);
}

// ---------------- Ajouter ----------------
const EYE = /poing|poignée|cuillère|paume|doigt|assiette|bol|couche|portion|morceau|part/i;
const saveDay = async (fn, msg) => { await updateDay(date, fn); if (msg) toast(msg); app.refresh(); };
const nLine = (e) => (shown.on ? `<p class="fd-live"><b class="num">env. ${kc(e.n.kcal)}</b><span class="subtle num">${g0(e.n.prot)} de protéines, ${g0(e.n.carb)} de glucides, ${g0(e.n.fat)} de lipides</span></p>` : '');
const customList = () => state.foods; const findFood = (id) => FOOD[id] || (customList().find((c) => c.id === id) && I.customFood(customList().find((c) => c.id === id)));

async function addSheet(slot) {
  const recent = []; const seen = new Set();
  for (const d of (await allDays()).filter((x) => x.food?.length).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30)) for (const e of [...d.food].reverse()) { const k = e.f || e.r; if (seen.has(k) || (e.f && !findFood(e.f)) || (e.slot === 'drink') !== (slot === 'drink')) continue; seen.add(k); recent.push(e.r ? { recipe: R[e.r] } : { food: findFood(e.f) }); }
  let cat = slot === 'drink' ? 'boissons' : null; let q = '';
  const row = (x) => (x.recipe ? `<button class="list-item" data-a="pickR" data-id="${x.recipe.id}">${plate(x.recipe.id)}<span class="grow"><span class="nm">${esc(x.recipe.name)}</span><br><span class="subtle">Recette, par portion</span></span></button>`
    : `<button class="list-item" data-a="pickF" data-id="${esc(x.food.id)}"><span class="grow"><span class="nm">${esc(x.food.name)}</span><br><span class="subtle">${x.food.custom ? 'D’après l’étiquette' : FOOD_CATS[x.food.cat]}</span></span>${icon('right', 'chev')}</button>`);
  const empty = !shown.day.meals?.[slot]?.status && slot !== 'drink';
  const results = () => {
    const list = q.trim() ? I.searchFoods(q, customList()) : cat ? FOODS.filter((f) => f.cat === cat).map((food) => ({ food })) : recent.filter((x) => x.food || x.recipe).slice(0, 8);
    return `${!q.trim() && !cat && list.length ? '<div class="label" style="margin-top:14px">Récemment</div>' : ''}<div class="list">${list.map(row).join('')}</div>
      ${q.trim() && !list.length ? `<p class="empty">Je ne connais pas « ${esc(q)} ». Tu peux l’ajouter d’après son étiquette${empty ? ', ou noter seulement la taille du repas' : ''}.</p>` : ''}`;
  };
  const sheet = openSheet({
    title: `Ajouter : ${LONG[slot].toLowerCase()}`,
    body: `<input class="input" id="fd-q" data-c="q" data-live placeholder="Aliment ou recette" aria-label="Chercher un aliment ou une recette" autocomplete="off">
      <div class="chips" id="fd-cats" style="margin-top:12px">${Object.entries(FOOD_CATS).map(([k, l]) => `<button class="chip" data-a="cat" data-v="${k}" aria-pressed="${cat === k}">${l}</button>`).join('')}</div>
      <div id="fd-res">${results()}</div>
      ${empty ? `<div class="divider"></div><div class="label">Restaurant, CROUS, repas de famille ?</div><p class="hint" style="margin:4px 0 10px">Sans détail, juste une taille. C’est un ordre de grandeur.</p><div class="chips wrap">${sizeChips(slot).replaceAll('data-a="fdSize"', 'data-a="size"')}</div>` : ''}
      <button class="txt-btn" style="margin-top:14px" data-a="label">${icon('plus')} Ajouter un produit d’après son étiquette</button>`,
    changes: { q: (el) => { q = el.value; document.getElementById('fd-res').innerHTML = results(); } },
    actions: {
      cat: (el) => { cat = cat === el.dataset.v ? null : el.dataset.v; q = ''; document.getElementById('fd-q').value = ''; document.querySelectorAll('#fd-cats .chip').forEach((c) => c.setAttribute('aria-pressed', c.dataset.v === cat)); document.getElementById('fd-res').innerHTML = results(); },
      pickF: (el) => { sheet.close(); amountSheet(slot, findFood(el.dataset.id)); },
      pickR: (el) => { sheet.close(); recipeSheet(slot, R[el.dataset.id]); },
      size: async (el) => { const text = q.trim(); sheet.close(); await saveDay((x) => { x.meals = { ...(x.meals || {}), [slot]: { status: 'other', text: text || 'Repas sans détail', size: el.dataset.v, at: Date.now() } }; }, 'Repas noté'); },
      label: () => { sheet.close(); labelSheet(slot, q.trim()); },
    },
  });
}

function amountSheet(slot, food, entry) {
  let mode = entry?.how === 'g' || !food.portions.length ? 'g' : 'p'; let i = 0; let count = 1; let grams = entry?.g || food.portions[0]?.[1] || 100;
  if (entry && mode === 'p') { const k = food.portions.findIndex(([l]) => entry.label.includes(l)); if (k >= 0) { i = k; count = Math.round((entry.g / food.portions[k][1]) * 4) / 4 || 0.5; } else mode = 'g'; }
  const make = () => { if (mode === 'g') return I.foodEntry(food, grams, 'g', `${fmtNum(grams, 0)} ${food.cat === 'boissons' ? 'ml' : 'g'}`);
    const [l, w] = food.portions[i]; const c = count === 1 ? '' : `${fmtNum(count, 2)} × `; return I.foodEntry(food, w * count, EYE.test(l) ? 'approx' : 'std', `${c}${l}, env. ${fmtNum(w * count, 0)} ${food.cat === 'boissons' ? 'ml' : 'g'}`); };
  const body = () => `${food.portions.length ? `<div class="segmented" style="margin-bottom:18px"><button data-a="mode" data-v="p" aria-pressed="${mode === 'p'}">À peu près</button><button data-a="mode" data-v="g" aria-pressed="${mode === 'g'}">En ${food.cat === 'boissons' ? 'millilitres' : 'grammes'}</button></div>` : ''}
    ${mode === 'p' ? `<div class="chips wrap">${food.portions.map(([l, w], k) => `<button class="chip" data-a="por" data-v="${k}" aria-pressed="${k === i}">${esc(l)} <span class="num" style="opacity:.75">${fmtNum(w, 0)} ${food.cat === 'boissons' ? 'ml' : 'g'}</span></button>`).join('')}</div>
      <div class="row between" style="margin:18px 0"><b>Combien ?</b><div class="stepper"><button data-a="n" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${fmtNum(count, 2)}</span><button data-a="n" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>`
    : `<div class="field"><label for="fd-g">Quantité (${food.cat === 'boissons' ? 'ml' : 'g'})</label><input id="fd-g" class="input" inputmode="decimal" data-c="g" data-live value="${esc(String(grams).replace('.', ','))}"></div>`}
    <div id="fd-n">${nLine(make())}</div><p class="hint">${mode === 'g' ? 'Vérifie si tu parles du poids cru ou cuit.' : 'À l’œil, c’est très bien. Un écart de 20 à 30 % est normal.'}</p>
    <button class="btn block" style="margin-top:12px" data-a="ok">${entry ? 'Enregistrer' : 'Ajouter'}</button>${entry ? `<button class="btn danger block" style="margin-top:10px" data-a="del">Retirer du journal</button>` : ''}`;
  const sheet = openSheet({ title: esc(food.name), body, changes: { g: (el) => { const v = num(el.value); if (v != null) { grams = Math.min(v, 3000); document.getElementById('fd-n').innerHTML = nLine(make()); } } }, actions: {
    mode: (el) => { if (el.dataset.v === 'g' && mode === 'p') grams = Math.round(food.portions[i][1] * count); mode = el.dataset.v; sheet.update(body); },
    por: (el) => { i = Number(el.dataset.v); count = 1; sheet.update(body); },
    n: (el) => { const d = Number(el.dataset.d); const st = count < 2 || (count === 2 && d < 0) ? 0.5 : 1; count = Math.max(0.5, Math.min(30, count + d * st)); sheet.update(body); },
    ok: async () => { const raw = document.getElementById('fd-g'); if (raw && !num(raw.value)) { toast('Indique une quantité', 'info'); return; } const e = { ...make(), slot, id: entry?.id || uid(), at: entry?.at || Date.now() }; sheet.close(); await saveDay((x) => { const l = x.food || []; x.food = entry ? l.map((y) => (y.id === e.id ? e : y)) : [...l, e]; }, entry ? 'Quantité mise à jour' : 'Ajouté'); },
    del: async () => { sheet.close(); await saveDay((x) => { x.food = (x.food || []).filter((y) => y.id !== entry.id); }, 'Retiré'); },
  } });
}

// Portion d'une recette : repas du menu coché « Mangé » (meal) ou recette ajoutée en plus
function recipeSheet(slot, rec, entry, meal) {
  let k = meal ? meal.k || 1 : entry?.k || 1; const free = !meal && !entry && !shown.day.meals?.[slot]?.status && slot !== 'drink';
  const body = () => { const e = I.recipeEntry(rec, k); return `<div class="row" style="margin-bottom:14px">${plate(rec.id)}<div class="grow"><b>Ce que tu as mangé</b><div class="hint">Une portion = la recette divisée par ${rec.servings}.</div></div></div>
    <div class="chips wrap">${[[0.5, 'La moitié'], [1, 'Une portion'], [1.5, 'Une et demie'], [2, 'Deux portions']].map(([v, l]) => `<button class="chip" data-a="k" data-v="${v}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>${nLine(e)}
    <button class="btn block" style="margin-top:12px" data-a="ok">${meal || entry ? 'Enregistrer' : 'Ajouter'}</button>${meal || entry ? '<button class="btn danger block" style="margin-top:10px" data-a="del">Retirer du journal</button>' : ''}`; };
  const sheet = openSheet({ title: esc(rec.name), body, actions: {
    k: (el) => { k = Number(el.dataset.v); sheet.update(body); },
    ok: async () => { sheet.close(); await saveDay((x) => {
      if (meal || free) x.meals = { ...(x.meals || {}), [slot]: { ...(meal || { status: 'eaten', r: rec.id, at: Date.now() }), k } };
      else { const e = { ...I.recipeEntry(rec, k), slot, id: entry?.id || uid(), at: entry?.at || Date.now() }; const l = x.food || []; x.food = entry ? l.map((y) => (y.id === e.id ? e : y)) : [...l, e]; } }, 'Noté'); },
    del: async () => { sheet.close(); await saveDay((x) => { if (meal) { x.meals = { ...x.meals }; delete x.meals[slot]; } else x.food = (x.food || []).filter((y) => y.id !== entry.id); }, 'Retiré'); },
  } });
}

function labelSheet(slot, name) {
  const f = (id, l, hint = '') => `<div class="field"><label for="${id}">${l}</label><input id="${id}" class="input" inputmode="decimal" autocomplete="off" placeholder="${hint}"></div>`;
  const sheet = openSheet({ title: 'D’après l’étiquette', body: `<p class="muted">Recopie la colonne « pour 100 g » (ou 100 ml). Le produit sera retrouvé ensuite dans la recherche.</p>
    <div class="field"><label for="lb-n">Nom</label><input id="lb-n" class="input" autocomplete="off" value="${esc(name)}"></div>
    <div class="input-row">${f('lb-k', 'Énergie (kcal)')}${f('lb-p', 'Protéines (g)', 'Facultatif')}${f('lb-c', 'Glucides (g)', 'Facultatif')}${f('lb-f', 'Lipides (g)', 'Facultatif')}${f('lb-b', 'Fibres (g)', 'Facultatif')}${f('lb-u', 'Une portion (g)', 'Facultatif')}</div><button class="btn block" data-a="ok">Continuer</button>`, actions: {
    ok: async () => {
      const v = (id) => num(document.getElementById(id).value); const n = document.getElementById('lb-n').value.trim(); const k = v('lb-k');
      if (!n || k == null) { toast('Il faut au moins un nom et l’énergie', 'info'); return; }
      const m = [v('lb-p'), v('lb-c'), v('lb-f'), v('lb-b')];
      if (k > 905 || m.some((x) => x > 100)) { toast('Ces valeurs dépassent ce que 100 g peuvent contenir. As-tu pris les kJ ?', 'alert'); return; }
      const food = { id: `p:${uid()}`, name: n, v: [k, ...m], unit: v('lb-u') ? ['Portion', v('lb-u')] : null }; await saveFoods([...state.foods, food]); sheet.close(); amountSheet(slot, I.customFood(food));
    } } });
}

export function portionsView() {
  return page(banner({ tone: 'sage', backBtn: 'nutrition', title: 'Reconnaître les portions', sub: 'Avec les yeux et les mains. La balance, seulement si elle t’aide.' }), `
    <section class="sec"><p class="muted" style="max-width:62ch">Une balance de cuisine peut servir à apprendre : pèse un aliment quelques fois, regarde la place qu’il prend dans ton bol, puis range-la. Ces repères sont des habitudes courantes, pas des limites. Ta faim et ton activité comptent plus qu’eux.</p></section>
    <div class="shop-cols">${GUIDE.map((s) => sec(s.title, `<p class="muted">${s.intro}</p><table class="por"><thead class="sr-only"><tr><th>Aliment</th><th>Poids</th><th>Repère</th></tr></thead><tbody>${s.rows.map((r) => `<tr><th scope="row">${r[0]}</th><td class="num">${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="note sage" style="margin-top:14px"><span>${s.tip}</span></p>`)).join('')}</div>
    ${sec('L’assiette, sans rien peser', `<ul class="dots"><li>La moitié en légumes, crus ou cuits</li><li>Un quart en féculents, davantage les jours de sport</li><li>Un quart en protéines</li><li>Un peu de matière grasse, un fruit ou un laitage si tu en as envie</li></ul>`)}`);
}

export const foodActions = {
  fdShift(el) { date = addDays(date, Number(el.dataset.d)); if (date > today()) date = today(); app.refresh(); },
  fdGo(el) { date = el.dataset.d; app.refresh(); window.scrollTo(0, 0); },
  fdAdd: (el) => addSheet(el.dataset.s),
  fdEdit(el) { const e = (shown.day.food || []).find((x) => x.id === el.dataset.id); if (!e) return; if (e.r && R[e.r]) { recipeSheet(e.slot, R[e.r], e); return; }
    const food = findFood(e.f) || { id: e.f, name: e.name, cat: 'perso', portions: [], v: [e.n.kcal, e.n.prot, e.n.carb, e.n.fat, e.n.fib].map((x) => (x / (e.g || 100)) * 100) }; amountSheet(e.slot, food, e); },
  fdMeal(el) { const s = el.dataset.s; const m = shown.day.meals[s]; if (R[m.r]) { recipeSheet(s, R[m.r], null, m); return; }
    const sheet = openSheet({ title: esc(m.text || 'Repas'), body: `<p class="muted">Quelle taille, à peu près ?</p><div class="chips wrap">${Object.entries(I.SIZES).map(([k, v]) => `<button class="chip" data-a="v" data-v="${k}" aria-pressed="${m.size === k}">${v.label}</button>`).join('')}</div><button class="btn danger block" style="margin-top:20px" data-a="del">Retirer du journal</button>`, actions: {
      v: async (b) => { sheet.close(); await saveDay((x) => { x.meals = { ...x.meals, [s]: { ...x.meals[s], size: b.dataset.v } }; }, 'Noté'); },
      del: async () => { sheet.close(); await saveDay((x) => { x.meals = { ...x.meals }; delete x.meals[s]; }, 'Retiré'); } } }); },
  fdSize: (el) => saveDay((x) => { x.meals = { ...x.meals, [el.dataset.s]: { ...x.meals[el.dataset.s], size: el.dataset.v } }; }, 'Noté'),
  async fdAte(el) { const s = el.dataset.s; const r = (await getWeekPlan(date)).days[date]?.[s]?.r; await saveDay((x) => { x.meals = { ...(x.meals || {}), [s]: { status: 'eaten', r, at: Date.now() } }; }); },
  fdWater: (el) => saveDay((x) => { x.water = Math.max(0, (x.water || 0) + Number(el.dataset.d)); }),
};
export const foodChanges = { async fdShow(el) { await saveNutri({ show: el.checked }); app.refresh(); } };
export { kc };
