// Espace Nutrition : menus de la semaine, recettes, remplacement, liste de courses,
// plan B des soirs sans motivation, journal et besoins énergétiques (facultatifs).
import { phrase } from '../core/motivation.js';
import { state, getWeekPlan, savePlan, getDay, updateDay, saveProfile, targetNow, numbersOn } from '../core/state.js';
import { today, addDays, weekDays, dayShort, longDate, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar, edge, dash, cell, hub } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { RECIPES, R, SLOTS, BALANCE, fmtQty, isFor } from '../data/recipes.js';
import { suggestionsFor } from '../data/planner.js';
import { portionCost, setMeal } from '../core/shopping.js';
import { shoppingView, composeView, pantryView, shoppingActions, shoppingChanges, shoppingMount, context, fillerFor, money } from './shopping.js';
import { planningView, spendingView, planningActions, planningChanges, outsideSheet, askRegen, mealName, tag } from './planning.js';
import { recipeNut, eatenMeal, recipeItems, nutOf, scaleNut, planNut, topUps, r50 } from '../core/intake.js';
import { needsView, energyActions, energyChanges } from './energy.js';
import { journalView, portionsView, foodActions, foodChanges, sourceHint, kc, eatRecipe } from './food.js';
import { calcView, calcActions, calcChanges, nutTable, kcal1 } from './foods.js';
import { dishesView, dishView, dishActions, dishChanges } from './dishes.js';
import { historyView, historyActions } from './intakes.js';
import { cookedItems } from '../core/dishes.js';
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

const many = (n) => `${n} portion${n > 1 ? 's' : ''}`;
const about = (r, n = r.servings) => (r.dish ? `Ton plat, ${many(n)}` : `${timeOf(r, state.profile.kitchen)} min, ${esc(r.level)}`);
const recRow = (r, extra = '') => `${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${about(r)}${extra}</span></span>`;
const recCard = (r) => `<a class="rec" href="#/nutrition/recette/${r.id}">${plate(r.id)}${esc(r.name)}<small class="num">${timeOf(r, state.profile.kitchen)} min${r.batch ? ', se garde' : ''}</small></a>`;

function mealLine(date, slot, m, dayRec) {
  const r = m && R[m.r]; const log = dayRec.meals?.[slot]; const status = log?.status;
  const attrs = `data-d="${date}" data-s="${slot}"`;
  return `<article class="meal">
    ${r ? `<a href="#/nutrition/recette/${r.id}" tabindex="-1" aria-hidden="true">${plate(r.id)}</a>` : emptyPlate()}
    <div><span class="eyebrow">${SLOTS[slot].long}</span>
      <h3>${r ? `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>` : esc(mealName(m))}</h3>
      ${tag(m, log)}
      ${r ? `<div class="subtle num">${m.leftover ? '2 min à réchauffer' : r.dish ? about(r, m.p || m.n || r.servings) : `${about(r)}${m.n ? `, ${many(m.n)}` : ''}`}</div>${!m.leftover && status !== 'eaten' && !canCook(r, state.profile.kitchen) ? `<div class="subtle">Demande : ${lacking(r, state.profile.kitchen)}. Tu peux changer ce repas.</div>` : ''}` : m?.note ? `<div class="subtle">${esc(m.text)}</div>` : ''}
      </div><button class="check ${status === 'eaten' ? 'on' : ''}" data-a="eat" ${attrs} aria-pressed="${status === 'eaten'}" aria-label="${esc(SLOTS[slot].long)} mangé" title="Mangé">${icon('check')}</button>
      <div class="meal-acts">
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
    <div class="daybar"><div class="days" role="tablist">${days.map((d) => `<button data-a="day" data-d="${d}" role="tab" class="${d === t ? 'now' : ''}" aria-selected="${d === sel}">${dayShort(d)}<b>${parse(d).getDate()}</b></button>`).join('')}</div><button class="txt-btn" data-a="week">${ahead ? 'Revenir à cette semaine' : 'Voir la semaine prochaine'}</button></div>
    ${dash(cell(8, 12, [`<section class="sec"><div class="who-h" style="margin-top:0"><h2>${sel === t ? 'Aujourd’hui' : esc(longDate(sel))}</h2><span aria-hidden="true">${figure('@bol', { live: true, box: '66 50 74 96', bare: true })}</span></div>
      ${off ? `<p class="note sage" style="margin-bottom:10px">${icon('pause')}<span><b>Menus en pause ce jour-là.</b> Rien à préparer. Tu peux noter un repas si tu en as envie. <a href="#/reglages/pause">Gérer</a></span></p>` : ''}
      <div class="meals">${slots.map((s) => mealLine(sel, s, dp[s], dayRec)).join('')}</div>
      ${batch ? `<p class="note sage" style="margin:6px 0 0"><span>« ${esc(R[batch.r].name)} » donne ${R[batch.r].servings} portions. Les restes sont déjà prévus pour les midis suivants.</span></p>` : ''}</section>`, dayFood(dp, target)]),
    cell(4, 12, [sec('Préparer', `${hub([
      ['nutrition/envies', 'love', 'coral', 'J’ai envie de…', 'Selon ton envie et ta cuisine'],
      ['nutrition/planning', 'calendar', 'plum', 'Planning', 'CROUS, repas dehors, changements'],
      ['nutrition/recettes', 'book', 'coral', 'Recettes', `${RECIPES.filter((r) => isFor(r, state.profile)).length} idées`],
      ['nutrition/courses', 'cart', 'sage', 'Courses', 'Sans doublons, avec ton budget'],
      ['nutrition/planb', 'clock', 'sun', 'Plan B', 'En moins de 10 minutes'],
    ])}<button class="txt-btn" data-a="regen">${icon('refresh')} Proposer d’autres menus</button>`), sec('Comprendre et suivre', hub([
      ['nutrition/journal', 'list', 'sky', 'Mon suivi', 'Repas notés, jour par jour'],
      ...(numbersOn() ? [['nutrition/aliments', 'scale', 'coral', 'Calculer', 'Un aliment, selon son poids']] : []),
      ['nutrition/plats', 'plate', 'sun', 'Mes plats', 'Créer mes recettes'],
      ['nutrition/besoins', 'flame', 'coral', 'Mes besoins', target ? `${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal par jour` : 'Ta dépense et ton objectif'],
      ['nutrition/portions', 'bowl', 'sage', 'Portions', 'Avec ou sans balance'],
      ['nutrition/depenses', 'scale', 'sun', 'Dépenses', 'Courses, CROUS, restaurants'],
    ]))]))}`);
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
      <button class="txt-btn" data-a="fav" data-id="${r.id}" aria-pressed="${isFav(r.id)}">${icon('star')} ${isFav(r.id) ? 'Dans tes favorites' : 'Ajouter à mes favorites'}</button> <button class="txt-btn" data-a="recEat" data-id="${r.id}">${icon('bowl')} Je l’ai mangée</button></div>
      <div class="split">${sec('Ingrédients', `<div class="row between" style="margin-bottom:8px"><b>Portions</b><div class="stepper"><button data-a="portions" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${portions}</span><button data-a="portions" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div><ul class="ingredients">${r.ingredients.map(([q, u, n]) => `<li><span class="qty">${esc(fmtQty(q * k, u))}</span><span>${esc(n)}</span></li>`).join('')}</ul><a class="btn secondary block" style="margin-top:16px" href="#/nutrition/plat/nouveau?de=${r.id}&p=${portions}">${icon('edit')} Adapter à ma façon</a>`)}
      <div>${numbersOn() ? sec('Valeurs nutritionnelles', nutBlock(r, portions)) : ''}${sec('Préparation', `${f.ok ? '' : `<p class="note" style="margin:0 0 14px"><span>Il te manque : ${lacking(r, state.profile.kitchen)}. D’après ton matériel, cette recette n’est pas faisable chez toi, elle ne sera donc pas proposée. <a href="#/nutrition/materiel">Voir mon matériel</a></span></p>`}
        ${ways.length > 1 ? `<div class="chips wrap" role="group" aria-label="Mode de cuisson" style="margin-bottom:16px">${ways.map((x, i) => `<button class="chip" data-a="way" data-v="${i}" aria-pressed="${x === v}">${esc(x.label.split(',')[0])}</button>`).join('')}</div>` : ''}
        <ol class="steps">${stepsOf(r, v).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${v.need.length ? `<p class="hint">Matériel : ${needText(v)}.</p>` : ''}${aids.map((x) => `<p class="note" style="margin:0 0 10px"><span>${esc(x)}</span></p>`).join('')}${r.tip ? `<p class="note sage"><span>${esc(r.tip)}</span></p>` : ''}`)}
      ${r.tags.includes('plaisir') ? `<details class="more"><summary>Compléter le repas, si tu en as envie</summary><p class="muted">${r.kind.includes('meal') ? (r.balance.includes('legumes') ? 'Il y a déjà des légumes. Un fruit après, si tu as encore faim.' : 'Une salade, une tomate ou des légumes surgelés à côté apportent du frais et des fibres.') : 'Un fruit ou un laitage à côté peut compléter.'} C’est une idée, pas une condition : ce plat a toute sa place tel quel.</p></details>` : ''}
      ${r.swaps?.length ? sec('Il manque quelque chose ?', `<ul class="dots">${r.swaps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}</div></div></div>`;
}

// Recette entière pour le nombre de portions choisi, une portion, puis le détail par ingrédient
function nutBlock(r, count) {
  const n = recipeNut(r.id); const k = count / r.servings; const rows = recipeItems(r);
  return `${nutTable([[`${count} portion${count > 1 ? 's' : ''}`, scaleNut(n, count)], ...(count > 1 ? [['1 portion', n]] : [])])}
    ${n.missing.length ? `<p class="note" style="margin-top:12px">${icon('info')}<span>Total incomplet, non compté : ${esc(n.missing.join(', '))}.</span></p>` : ''}
    <details class="more"><summary>Détail par ingrédient</summary><table class="nut"><thead><tr><th>Ingrédient</th><th>Poids compté</th><th>Énergie</th></tr></thead><tbody>${rows.map((x) => `<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.g ? `${(x.g * k).toLocaleString('fr-FR', { maximumFractionDigits: x.g * k < 10 ? 1 : 0 })} g` : 'inconnu'}</td><td class="num">${x.v ? kcal1(nutOf(x.v, x.g * k).kcal) : 'non compté'}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:10px">Poids mangeable, sans coquille ni peau. Sauf mention « cuit », les aliments sont comptés crus.</p></details>${sourceHint()}`;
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
    <section class="sec"><a class="list-item" href="#/nutrition/plats"><span class="thumb coral">${icon('plate')}</span><span class="grow"><span class="nm">Mes plats</span><br><span class="subtle">${state.dishes.length ? `${state.dishes.length} enregistré${state.dishes.length > 1 ? 's' : ''}` : 'Créer mes propres recettes'}</span></span>${icon('right', 'chev')}</a></section>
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
// Les plats de la personne, en tête : ce sont les siens, ils ne passent pas par le tri des recettes proposées
const myDishes = () => state.dishes.filter((d) => d.items.length).map((d) => R[d.id]);
async function swapSheet(date, slot) {
  const mine = myDishes();
  const cx = await context([], ctx.plan); const cost = Object.fromEntries([...mine, ...RECIPES].map((r) => [r.id, portionCost(r, cx)]));
  const put = (meal) => setMeal(ctx.plan, date, slot, meal, { filler: fillerFor(ctx.plan) }); // les restes prévus suivent
  const current = ctx.plan.days[date]?.[slot];
  let f = 'tout';
  const body = () => {
    let list = [...mine.filter((r) => r.id !== current?.r), ...suggestionsFor(slot, state.profile, current?.r)];
    if (f === 'mine') list = list.filter((r) => r.dish);
    if (f === 'rapide') list = list.filter((r) => !r.dish && timeOf(r, state.profile.kitchen) <= 15);
    if (f === 'plaisir') list = list.filter((r) => r.tags.includes('plaisir'));
    if (f === 'batch') list = list.filter((r) => r.batch);
    if (f === 'fav') list = list.filter((r) => isFav(r.id) || (r.dish && (state.foodPrefs.fav || []).includes(r.id)));
    if (f === 'prot') list = list.filter((r) => { const n = recipeNut(r.id); return n.prot * 4 >= n.kcal * 0.2 && n.prot >= ({ snack: 8, breakfast: 12 }[slot] || 18); });
    if (f === 'eco') list = [...list].sort((a, b) => (cost[a.id].unknown ? 1 : 0) - (cost[b.id].unknown ? 1 : 0) || cost[a.id].cost - cost[b.id].cost);
    return `
      <div class="chips" style="margin-bottom:10px">${[['tout', 'Tout'], ...(mine.length ? [['mine', 'Mes plats']] : []), ['eco', 'Moins cher'], ['prot', 'Riche en protéines'], ['fav', 'Favorites'], ['rapide', 'Rapide'], ['plaisir', 'Plaisir'], ['batch', 'Batch']].map(([k, l]) =>
        `<button class="chip ${f === k ? 'on' : ''}" data-a="f" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="list">${list.map((r) => `<button class="list-item" data-a="pick" data-id="${r.id}">${recRow(r, `, ${!cost[r.id].cost && cost[r.id].unknown ? 'prix inconnu' : `env. ${money(cost[r.id].cost)}`}${cost[r.id].cost && cost[r.id].unknown ? ' (incomplet)' : ''}${numbersOn() ? `, env. ${kc(recipeNut(r.id).kcal)}` : ''}`)}</button>`).join('') || '<p class="empty">Aucune recette pour ce filtre.</p>'}</div>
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
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i)); // déborde sur la semaine suivante : le week-end, il ne resterait qu'un ou deux jours
  if (!r) return; let n = r.servings; const cooked = r.dish ? cookedItems(state.dishes.find((d) => d.id === r.id)) : [];
  const slots = r.dish ? ['breakfast', 'lunch', 'snack', 'dinner'] : r.kind.includes('meal') ? ['lunch', 'dinner'] : r.kind.includes('breakfast') ? ['breakfast', 'snack'] : ['snack'];
  let pickDay = days[0]; let pickSlot = slots[slots.length - 1];
  const body = () => `
    <div class="label" style="margin-bottom:8px">Quel jour ?</div>
    <div class="chips wrap" style="margin-bottom:14px">${days.map((d) => `<button class="chip ${d === pickDay ? 'on' : ''}" data-a="d" data-v="${d}">${dayShort(d)} ${parse(d).getDate()}</button>`).join('')}</div>
    <div class="label" style="margin-bottom:8px">Quel repas ?</div>
    <div class="segmented" style="margin-bottom:16px">${slots.map((s) => `<button data-a="s" data-v="${s}" aria-pressed="${s === pickSlot}">${SLOTS[s].label}</button>`).join('')}</div>
    ${r.dish ? `<div class="row between" style="margin-bottom:16px"><div><b>Portions à cuisiner</b><div class="hint">La liste de courses suit.</div></div><div class="stepper"><button data-a="n" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${n}</span><button data-a="n" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
    ${cooked.length ? `<p class="note" style="margin:0 0 16px">${icon('info')}<span>Compté cuit dans ton plat : ${esc(cooked.map((x) => x.name).join(', '))}. La liste donnera donc un poids cuit, sans le convertir en poids cru.</span></p>` : ''}` : ''}
    <button class="btn block" data-a="ok">Ajouter au menu</button>`;
  const sheet = openSheet({
    title: esc(r.name), body,
    actions: {
      d: (el) => { pickDay = el.dataset.v; sheet.update(body); },
      s: (el) => { pickSlot = el.dataset.v; sheet.update(body); },
      n: (el) => { n = Math.max(1, Math.min(30, n + Number(el.dataset.d))); sheet.update(body); },
      ok: async () => {
        const plan = await getWeekPlan(pickDay);
        setMeal(plan, pickDay, pickSlot, { r: r.id, pin: true, ...(r.dish ? (n !== r.servings ? { p: n } : {}) : r.solo === false || (portionsOf === r.id && portions !== r.servings) ? { p: portions } : {}) }, { filler: fillerFor(plan) });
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
    if (view === 'recette' && String(id).startsWith('d:')) { // les menus et la liste pointent vers « recette » : un plat a son propre écran
      const to = `nutrition/plat/${encodeURIComponent(id)}`; history.replaceState(null, '', `#/${to}`); app.current.path = decodeURIComponent(to); return dishView(id); }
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
    if (view === 'historique') return historyView();
    if (view === 'aliments') return calcView();
    if (view === 'plats') return dishesView();
    if (view === 'plat') return dishView(id, query);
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
        if (x.meals[s]?.status === 'eaten') delete x.meals[s]; else x.meals[s] = { ...eatenMeal(r), ...(text ? { text } : {}) };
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
    recEat: (el) => eatRecipe(R[el.dataset.id]),
    way(el) { way = Number(el.dataset.v); app.refresh(); },
    portions(el) { portions = Math.max(1, Math.min(12, portions + Number(el.dataset.d))); app.refresh(); },
    ...shoppingActions, ...planningActions, ...energyActions, ...foodActions, ...calcActions, ...dishActions, ...historyActions, ...kitchenActions,
  },
  changes: { ...shoppingChanges, ...planningChanges, ...energyChanges, ...foodChanges, ...calcChanges, ...dishChanges, ...kitchenChanges },
  mount: shoppingMount,
};
