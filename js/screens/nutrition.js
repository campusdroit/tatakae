// Espace Nutrition : menus de la semaine, recettes, remplacement, liste de courses,
// plan B des soirs sans motivation, journal et besoins énergétiques (facultatifs).
import { phrase } from '../core/motivation.js';
import { state, getWeekPlan, savePlan, getDay, updateDay, saveProfile, targetNow, numbersOn } from '../core/state.js';
import { today, addDays, weekDays, dayShort, longDate, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar, edge } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { RECIPES, R, SLOTS, BALANCE, fmtQty, isFor } from '../data/recipes.js';
import { suggestionsFor } from '../data/planner.js';
import { portionCost, setMeal } from '../core/shopping.js';
import { shoppingView, composeView, pantryView, shoppingActions, shoppingChanges, shoppingMount, context, fillerFor, money } from './shopping.js';
import { planningView, spendingView, planningActions, planningChanges, outsideSheet, askRegen, mealName, tag } from './planning.js';
import { recipeNut, planNut, topUps, r50 } from '../core/intake.js';
import { needsView, energyActions, energyChanges } from './energy.js';
import { journalView, portionsView, foodActions, foodChanges, sourceHint, kc } from './food.js';
import { cravingsView, gearView, kitchenActions, kitchenChanges } from './kitchen.js';
import { fit, stepsOf, timeOf, aidsOf, needText, hasInventory, canCook, has, lacking } from '../data/gear.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { app } from '../app.js';

let sel = null;                 // jour sélectionné
let filter = 'tout';            // filtre bibliothèque
let ahead = false;              // menus de la semaine prochaine
let portions = 1; let portionsOf = ''; let asked = ''; let way = 0; // portions et mode de cuisson choisies dans la recette ouverte
const isFav = (id) => (state.profile.favRecipes || []).includes(id);
let ctx = {};

const recRow = (r, extra = '') => `${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${timeOf(r, state.profile.kitchen)} min, ${esc(r.level)}${extra}</span></span>`;
const recCard = (r) => `<a class="rec" href="#/nutrition/recette/${r.id}">${plate(r.id)}${esc(r.name)}<small class="num">${timeOf(r, state.profile.kitchen)} min${r.batch ? ', se garde' : ''}</small></a>`;

function mealLine(date, slot, m, dayRec) {
  const r = m && R[m.r]; const log = dayRec.meals?.[slot]; const status = log?.status;
  const attrs = `data-d="${date}" data-s="${slot}"`;
  return `<article class="meal">
    ${r ? `<a href="#/nutrition/recette/${r.id}" tabindex="-1" aria-hidden="true">${plate(r.id)}</a>` : emptyPlate()}
    <div><span class="eyebrow">${SLOTS[slot].long}</span>
      <h3>${r ? `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>` : esc(mealName(m))}</h3>
      <div style="margin-bottom:4px">${tag(m, log)}</div>
      ${r ? `<div class="subtle num">${m.leftover ? '2 min à réchauffer' : `${timeOf(r, state.profile.kitchen)} min, ${esc(r.level)}${m.n ? `, ${m.n} portion${m.n > 1 ? 's' : ''}` : ''}`}</div>${!m.leftover && status !== 'eaten' && !canCook(r, state.profile.kitchen) ? `<div class="subtle">Demande : ${lacking(r, state.profile.kitchen)}. Tu peux changer ce repas.</div>` : ''}` : m?.note ? `<div class="subtle">${esc(m.text)}</div>` : ''}
      </div><div class="meal-acts">
        <button class="txt-btn ${status === 'eaten' ? 'on' : ''}" data-a="eat" ${attrs} aria-pressed="${status === 'eaten'}">${status === 'eaten' ? `${icon('check')} Mangé` : 'Mangé'}</button>
        ${status === 'other' ? `<button class="txt-btn on" data-a="undoOther" ${attrs} aria-pressed="true">${icon('check')} ${esc(log.text || 'Autre chose')}</button>` : `<button class="txt-btn" data-a="outside" ${attrs}>${m?.custom ? 'Préciser ou annuler' : 'À l’extérieur'}</button>`}
        <button class="txt-btn" data-a="swap" ${attrs}>Changer</button></div></article>`;
}

// Menus du jour face au repère : s'ils sont en dessous, on propose d'ajouter, jamais de retirer
function dayFood(dp, target) {
  if (!target) return '';
  const p = planNut(dp); if (p.share < 0.85) return ''; // un repas pris ailleurs : on ne chiffre pas la journée
  const need = target.lo * p.share - p.kcal; const no = (state.profile.dislikes || []).map((x) => x.toLowerCase());
  const add = need > 100 ? topUps(need, (f) => no.some((x) => x && f.name.toLowerCase().includes(x))) : [];
  return `<p class="note sage" style="margin:16px 0 0"><span>Ces menus apportent environ <b class="num">${r50(p.kcal).toLocaleString('fr-FR')} kcal</b> et ${Math.round(p.prot / 5) * 5} g de protéines. ${add.length ? `C’est un peu léger pour ton repère : tu peux ajouter ${add.map((x) => `${esc(x.food.name.toLowerCase().split(',')[0])} (${x.g} g)`).join(', ')}, ou te resservir.` : 'C’est cohérent avec ton repère.'}</span></p>`;
}

async function weekView() {
  const target = await targetNow();
  const t = today(); const plan = ctx.plan; const days = weekDays(ahead ? addDays(t, 7) : t);
  if (!sel || !days.includes(sel)) sel = ahead ? days[0] : t;
  const dayRec = await getDay(sel); const off = paused('menus', sel);
  const dp = { ...awake(plan).days[sel], ...Object.fromEntries(Object.entries(plan.days[sel] || {}).filter(([s]) => dayRec.meals?.[s]?.status)) };
  const slots = ['breakfast', 'lunch', 'snack', 'dinner'].filter((s) => dp[s] || s === 'lunch' || s === 'dinner');
  const batch = ['lunch', 'dinner'].map((s) => dp[s]).filter((m) => m && !m.leftover && R[m.r]?.batch && !m.n && R[m.r].servings > 1)[0];
  const cover = R[(dp.dinner || dp.lunch || {}).r];
  return page(banner({ tone: 'sage', title: 'Manger', sub: 'Des menus simples pour la semaine, selon tes goûts et ton planning.', art: cover ? plate(cover.id, 'big-dish') : '', cls: 'ban-food' }), `
    <section class="sec"><div class="days" role="tablist">${days.map((d) => `<button data-a="day" data-d="${d}" role="tab" class="${d === t ? 'now' : ''}" aria-selected="${d === sel}">${dayShort(d)}<b>${parse(d).getDate()}</b></button>`).join('')}</div><button class="txt-btn" data-a="week">${ahead ? 'Revenir à cette semaine' : 'Voir la semaine prochaine'}</button></section>
    <div class="cols"><div>
      <section class="sec"><div class="who-h" style="margin-top:0"><h2>${sel === t ? 'Aujourd’hui' : esc(longDate(sel))}</h2><span aria-hidden="true">${figure('@bol', { live: true, box: '66 50 74 96', bare: true })}</span></div>
      ${off ? `<p class="note sage" style="margin-bottom:10px">${icon('pause')}<span><b>Menus en pause ce jour-là.</b> Rien à préparer. Tu peux noter un repas si tu en as envie. <a href="#/reglages/pause">Gérer</a></span></p>` : ''}
      ${slots.map((s) => mealLine(sel, s, dp[s], dayRec)).join('')}
      ${batch ? `<p class="note sage" style="margin:6px 0 0"><span>« ${esc(R[batch.r].name)} » donne ${R[batch.r].servings} portions. Les restes sont déjà prévus pour les midis suivants.</span></p>` : ''}</section>
      ${dayFood(dp, target)}</div>
    <div>${sec('Pour t’aider', `<div class="list">
      <a class="list-item" href="#/nutrition/envies"><span class="thumb coral">${icon('love')}</span><span class="grow"><span class="nm">J’ai envie de…</span><br><span class="subtle">Une recette selon ton envie et ta cuisine</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/planning"><span class="thumb plum">${icon('calendar')}</span><span class="grow"><span class="nm">Planning de la semaine</span><br><span class="subtle">CROUS, repas dehors, changements</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/courses"><span class="thumb sage">${icon('cart')}</span><span class="grow"><span class="nm">Liste de courses</span><br><span class="subtle">Sans doublons, avec ton budget</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/planb"><span class="thumb sun">${icon('clock')}</span><span class="grow"><span class="nm">Plan B</span><br><span class="subtle">Manger en moins de 10 minutes</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/recettes"><span class="thumb coral">${icon('book')}</span><span class="grow"><span class="nm">Recettes</span><br><span class="subtle">${RECIPES.filter((r) => isFor(r, state.profile)).length} idées</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/depenses"><span class="thumb sun">${icon('scale')}</span><span class="grow"><span class="nm">Mes dépenses</span><br><span class="subtle">Courses, CROUS, restaurants, commandes</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/besoins"><span class="thumb coral">${icon('flame')}</span><span class="grow"><span class="nm">Mes besoins</span><br><span class="subtle">${target ? `Repère : ${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal par jour` : 'Comprendre ta dépense et ton objectif'}</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/portions"><span class="thumb sage">${icon('bowl')}</span><span class="grow"><span class="nm">Portions</span><br><span class="subtle">Les reconnaître, avec ou sans balance</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/journal"><span class="thumb sky">${icon('list')}</span><span class="grow"><span class="nm">Journal</span><br><span class="subtle">Facultatif</span></span>${icon('right', 'chev')}</a></div>
      <button class="btn secondary block" style="margin-top:18px" data-a="regen">${icon('refresh')} Proposer d’autres menus</button>`)}</div></div>`);
}

async function recipeView(id, query = {}) {
  const r = R[id]; const want = `${id}|${query.p || ''}`;
  if (r && (portionsOf !== id || asked !== want)) { portionsOf = id; asked = want; way = 0; portions = Math.max(1, Math.min(12, Number(query.p) || r.servings)); }
  if (!r) return page(banner({ back: 'nutrition', title: 'Recette introuvable' }), '');
  const pc = portionCost(r, await context([], ctx.plan)); const k = portions / r.servings;
  const f = fit(r, state.profile.kitchen); const ways = f.ok ? f.can : f.all.slice(0, 1); const v = ways[way] || ways[0]; const aids = aidsOf(r, state.profile.kitchen);
  return `<header class="rec-top">${topbar({ backBtn: 'nutrition' })}<div class="rec-hero">${plate(id, '', { big: true })}</div></header>
    <div class="wrap"><div class="rec-head"><p class="over num">${v.time || r.time} min, ${esc(r.level)}, ${r.servings} portion${r.servings > 1 ? 's' : ''}, env. ${money(pc.cost)} la portion${pc.unknown ? ' (incomplet)' : ''}</p>
      <h1>${esc(r.name)}</h1>
      <div class="row wrap" style="gap:7px;margin-top:16px">${r.balance.map((b) => `<span class="tag ${BALANCE[b].color}">${BALANCE[b].label}</span>`).join('')}${r.tags.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      <button class="btn block" style="margin-top:22px;max-width:420px" data-a="planThis" data-id="${r.id}">${icon('calendar')} Mettre au menu</button>
      <button class="txt-btn" data-a="fav" data-id="${r.id}" aria-pressed="${isFav(r.id)}">${icon('star')} ${isFav(r.id) ? 'Dans tes favorites' : 'Ajouter à mes favorites'}</button></div>
      <div class="split">${sec('Ingrédients', `<div class="row between" style="margin-bottom:8px"><b>Portions</b><div class="stepper"><button data-a="portions" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${portions}</span><button data-a="portions" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div><ul class="ingredients">${r.ingredients.map(([q, u, n]) => `<li><span class="qty">${esc(fmtQty(q * k, u))}</span><span>${esc(n)}</span></li>`).join('')}</ul>`)}
      <div>${numbersOn() ? sec('Dans une portion', nutLine(r.id)) : ''}${sec('Préparation', `${f.ok ? '' : `<p class="note" style="margin:0 0 14px"><span>Il te manque : ${lacking(r, state.profile.kitchen)}. D’après ton matériel, cette recette n’est pas faisable chez toi, elle ne sera donc pas proposée. <a href="#/nutrition/materiel">Voir mon matériel</a></span></p>`}
        ${ways.length > 1 ? `<div class="chips wrap" role="group" aria-label="Mode de cuisson" style="margin-bottom:16px">${ways.map((x, i) => `<button class="chip" data-a="way" data-v="${i}" aria-pressed="${x === v}">${esc(x.label.split(',')[0])}</button>`).join('')}</div>` : ''}
        <ol class="steps">${stepsOf(r, v).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${v.need.length ? `<p class="hint">Matériel : ${needText(v)}.</p>` : ''}${aids.map((x) => `<p class="note" style="margin:0 0 10px"><span>${esc(x)}</span></p>`).join('')}${r.tip ? `<p class="note sage"><span>${esc(r.tip)}</span></p>` : ''}`)}
      ${r.tags.includes('plaisir') ? `<details class="more"><summary>Compléter le repas, si tu en as envie</summary><p class="muted">${r.kind.includes('meal') ? (r.balance.includes('legumes') ? 'Il y a déjà des légumes. Un fruit après, si tu as encore faim.' : 'Une salade, une tomate ou des légumes surgelés à côté apportent du frais et des fibres.') : 'Un fruit ou un laitage à côté peut compléter.'} C’est une idée, pas une condition : ce plat a toute sa place tel quel.</p></details>` : ''}
      ${r.swaps?.length ? sec('Il manque quelque chose ?', `<ul class="dots">${r.swaps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}</div></div></div>`;
}

function nutLine(id) {
  const n = recipeNut(id); if (!n) return '';
  return `<div class="facts" style="margin:0"><div><b class="num">${Math.round(n.kcal / 10) * 10}</b><span>kcal, environ</span></div><div><b class="num">${Math.round(n.prot)}<small> g</small></b><span>protéines</span></div><div><b class="num">${Math.round(n.fib)}<small> g</small></b><span>fibres</span></div></div>
    <p class="hint" style="margin:12px 0 0">Aussi ${Math.round(n.carb)} g de glucides et ${Math.round(n.fat)} g de lipides.${n.missing.length ? ` Non compté : ${esc(n.missing.join(', '))}.` : ''}</p>${sourceHint()}`;
}

function libraryView() {
  const filters = [
    ['tout', 'Tout'], ['fav', 'Favorites'], ['eco', 'Économique'], ['rapide', '≤ 15 min'], ['batch', 'Batch'], ['plaisir', 'Plaisir'],
    ['breakfast', 'Petit-déj'], ['snack', 'Collations & desserts'], ['élaboré', 'Plus élaboré'],
  ];
  const ok = (r) => isFor(r, state.profile);
  const list = RECIPES.filter(ok).filter((r) => {
    if (filter === 'tout') return true;
    if (filter === 'fav') return isFav(r.id);
    if (filter === 'eco') return r.tags.includes('économique');
    if (filter === 'rapide') return timeOf(r, state.profile.kitchen) <= 15;
    if (filter === 'batch') return r.batch;
    if (filter === 'plaisir') return r.tags.includes('plaisir');
    if (filter === 'breakfast') return r.kind.includes('breakfast');
    if (filter === 'snack') return r.kind.includes('snack') || r.kind.includes('dessert');
    if (filter === 'élaboré') return r.level === 'élaboré';
    return true;
  });
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Recettes' }), `
    <div class="chips" style="margin-top:18px">${filters.map(([k, l]) => `<button class="chip ${filter === k ? 'on' : ''}" aria-pressed="${filter === k}" data-a="filter" data-v="${k}">${l}</button>`).join('')}</div>
    <section class="sec"><div class="shelf">${list.map(recCard).join('')}</div>${list.length ? '' : '<p class="empty">Aucune recette pour ce filtre.</p>'}
      <a class="txt-btn" href="#/nutrition/materiel">${hasInventory(state.profile.kitchen) ? 'Recettes faisables avec ton matériel. Le modifier' : 'Indiquer mon matériel de cuisine'}${icon('right')}</a></section>`);
}

function planBView() {
  const quick = RECIPES.filter((r) => isFor(r, state.profile) && (r.tags.includes('plan B') || (r.kind.includes('meal') && r.time <= 12)));
  const ideas = [
    ['tartines-oeufs', 'Œufs brouillés, pain et tomate', '5 min, une poêle', 'plaques'],
    ['pates-dinde-courgette', 'Pâtes, petits pois surgelés, parmesan et un œuf', '10 min, une casserole', 'plaques'],
    ['wrap-dinde', 'Wrap jambon ou dinde, fromage blanc, salade', '3 min, sans cuisson'],
    ['riz-saute-oeufs', 'Riz micro-ondes, thon, maïs et vinaigrette', '3 min', 'microondes'],
    ['bol-fb-banane', 'Fromage blanc, banane et flocons d’avoine', '2 min, et c’est un vrai repas'],
    ['gratin-pates', 'Une portion de batch congelée', 'Pense à en garder une d’avance'],
  ].filter((x) => !x[3] || has(state.profile.kitchen, x[3]));
  return page(banner({ tone: 'butter', back: 'nutrition', title: 'Pas le courage ce soir ?', sub: 'De quoi manger correctement en moins de 10 minutes.' }), `<div class="split">
    ${sec('Sans recette', `<div class="list">${ideas.map(([id, a, b]) => `<div class="list-item">${plate(id)}<span class="grow"><span class="nm">${a}</span><br><span class="subtle">${b}</span></span></div>`).join('')}</div>`)}
    <div>${sec('Recettes rapides', `<div class="list">${quick.map((r) => `<a class="list-item" href="#/nutrition/recette/${r.id}">${recRow(r)}${icon('right', 'chev')}</a>`).join('')}</div>`)}
    ${sec('Dans le placard', '<p class="muted">Avec des œufs, des pâtes, une boîte de thon, du riz micro-ondes et des légumes surgelés, ce plan est toujours prêt.</p>')}${sec('', phrase('rythme', 'Un repas simple reste un vrai repas.', { who: true }))}</div></div>`);
}

// ---------------- Feuilles ----------------
async function swapSheet(date, slot) {
  const cx = await context([], ctx.plan); const cost = Object.fromEntries(RECIPES.map((r) => [r.id, portionCost(r, cx)]));
  const put = (meal) => setMeal(ctx.plan, date, slot, meal, { filler: fillerFor(ctx.plan) }); // les restes prévus suivent
  const current = ctx.plan.days[date]?.[slot];
  let f = 'tout';
  const body = () => {
    let list = suggestionsFor(slot, state.profile, current?.r);
    if (f === 'rapide') list = list.filter((r) => timeOf(r, state.profile.kitchen) <= 15);
    if (f === 'plaisir') list = list.filter((r) => r.tags.includes('plaisir'));
    if (f === 'batch') list = list.filter((r) => r.batch);
    if (f === 'fav') list = list.filter((r) => isFav(r.id));
    if (f === 'prot') list = list.filter((r) => { const n = recipeNut(r.id); return n.prot * 4 >= n.kcal * 0.2 && n.prot >= ({ snack: 8, breakfast: 12 }[slot] || 18); });
    if (f === 'eco') list = [...list].sort((a, b) => (cost[a.id].unknown ? 1 : 0) - (cost[b.id].unknown ? 1 : 0) || cost[a.id].cost - cost[b.id].cost);
    return `
      <div class="chips" style="margin-bottom:10px">${[['tout', 'Tout'], ['eco', 'Moins cher'], ['prot', 'Riche en protéines'], ['fav', 'Favorites'], ['rapide', 'Rapide'], ['plaisir', 'Plaisir'], ['batch', 'Batch']].map(([k, l]) =>
        `<button class="chip ${f === k ? 'on' : ''}" data-a="f" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="list">${list.map((r) => `<button class="list-item" data-a="pick" data-id="${r.id}">${recRow(r, `, env. ${money(cost[r.id].cost)}${cost[r.id].unknown ? ' (incomplet)' : ''}${numbersOn() ? `, env. ${kc(recipeNut(r.id).kcal)}` : ''}`)}</button>`).join('') || '<p class="empty">Aucune recette pour ce filtre.</p>'}</div>
      <div class="divider"></div>
      <button class="btn secondary block" data-a="away">Je mange à l’extérieur</button>`;
  };
  const sheet = openSheet({
    title: `Changer : ${SLOTS[slot].long.toLowerCase()}`,
    body,
    actions: {
      f: (el) => { f = el.dataset.v; sheet.update(body); },
      pick: async (el) => {
        const r = R[el.dataset.id]; const n = put({ r: r.id, pin: true, ...(r.solo === false ? { p: r.servings } : {}) });
        await savePlan(ctx.plan); sheet.close(); toast(n ? 'Repas remplacé, restes ajustés' : 'Repas remplacé'); app.refresh();
      },
      away: () => { sheet.close(); outsideSheet(date, slot); },
    },
  });
}

function planThisSheet(recipeId) {
  const r = R[recipeId];
  const days = weekDays(today()).filter((d) => d >= today());
  const slots = r.kind.includes('meal') ? ['lunch', 'dinner'] : r.kind.includes('breakfast') ? ['breakfast', 'snack'] : ['snack'];
  let pickDay = days[0]; let pickSlot = slots[slots.length - 1];
  const body = () => `
    <div class="label" style="margin-bottom:8px">Quel jour ?</div>
    <div class="chips wrap" style="margin-bottom:14px">${days.map((d) => `<button class="chip ${d === pickDay ? 'on' : ''}" data-a="d" data-v="${d}">${dayShort(d)} ${parse(d).getDate()}</button>`).join('')}</div>
    <div class="label" style="margin-bottom:8px">Quel repas ?</div>
    <div class="segmented" style="margin-bottom:16px">${slots.map((s) => `<button data-a="s" data-v="${s}" aria-pressed="${s === pickSlot}">${SLOTS[s].label}</button>`).join('')}</div>
    <button class="btn block" data-a="ok">Ajouter au menu</button>`;
  const sheet = openSheet({
    title: esc(r.name), body,
    actions: {
      d: (el) => { pickDay = el.dataset.v; sheet.update(body); },
      s: (el) => { pickSlot = el.dataset.v; sheet.update(body); },
      ok: async () => {
        const plan = await getWeekPlan(pickDay);
        setMeal(plan, pickDay, pickSlot, { r: r.id, pin: true, ...(r.solo === false || (portionsOf === r.id && portions !== r.servings) ? { p: portions } : {}) }, { filler: fillerFor(plan) });
        await savePlan(plan); sheet.close(); toast('Ajouté au menu');
      },
    },
  });
}

export default {
  title: 'Nutrition',
  async render(params, query) {
    const [view, id] = params;
    ctx.plan = await getWeekPlan(ahead && !view ? addDays(today(), 7) : today());
    if (view === 'recette') return recipeView(id, query);
    if (view === 'recettes') return libraryView();
    if (view === 'courses') return shoppingView();
    if (view === 'planning') return planningView();
    if (view === 'depenses') return spendingView();
    if (view === 'budget') return composeView(query);
    if (view === 'placards') return pantryView();
    if (view === 'envies') return cravingsView(query);
    if (view === 'materiel') return gearView();
    if (view === 'planb') return planBView();
    if (view === 'journal') return journalView(id);
    if (view === 'besoins') return needsView();
    if (view === 'portions') return portionsView();
    return weekView();
  },
  actions: {
    day(el) { sel = el.dataset.d; app.refresh(); },
    async eat(el) {
      const { d, s } = el.dataset;
      const m = ctx.plan.days[d]?.[s]; const r = m?.r; const text = m?.custom ? [m.text, m.note].filter(Boolean).join(' : ') : undefined;
      await updateDay(d, (x) => {
        x.meals = { ...(x.meals || {}) };
        if (x.meals[s]?.status === 'eaten') delete x.meals[s]; else x.meals[s] = { status: 'eaten', r, ...(text ? { text } : {}), at: Date.now() };
      });
      app.refresh();
    },
    async undoOther(el) { const { d, s } = el.dataset; await updateDay(d, (x) => { delete x.meals[s]; }); app.refresh(); },
    outside: (el) => outsideSheet(el.dataset.d, el.dataset.s, { swap: swapSheet }),
    swap(el) { swapSheet(el.dataset.d, el.dataset.s); },
    regen: () => askRegen(ahead ? addDays(today(), 7) : today()),
    filter(el) { filter = el.dataset.v; app.refresh(); },
    planThis(el) { planThisSheet(el.dataset.id); },
    week() { ahead = !ahead; sel = null; app.refresh(); },
    async fav(el) { const f = state.profile.favRecipes || []; const id = el.dataset.id; await saveProfile({ favRecipes: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); app.refresh(); },
    way(el) { way = Number(el.dataset.v); app.refresh(); },
    portions(el) { portions = Math.max(1, Math.min(12, portions + Number(el.dataset.d))); app.refresh(); },
    ...shoppingActions, ...planningActions, ...energyActions, ...foodActions, ...kitchenActions,
  },
  changes: { ...shoppingChanges, ...planningChanges, ...energyChanges, ...foodChanges, ...kitchenChanges },
  mount: shoppingMount,
};
