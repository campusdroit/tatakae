// Espace Nutrition : menus de la semaine, recettes, remplacement, liste de courses,
// plan B des soirs sans motivation, journal et besoins énergétiques (facultatifs).
import { empty } from '../art/blank.js';
import { phrase } from '../core/motivation.js';
import { state, getWeekPlan, savePlan, getDay, updateDay, saveProfile, targetNow, numbersOn } from '../core/state.js';
import { today, addDays, weekDays, dayShort, longDate, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, dash, cell, hub } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { suitsFood } from '../data/diets.js';
import { RECIPES, R, SLOTS, isFor, usual, DESSERT_OF, MEAL_OF } from '../data/recipes.js';
import { CUISINES } from '../data/cuisines.js';
import { suggestionsFor } from '../data/planner.js';
import { CATEGORIES, CAT } from '../data/categories.js';
import { recipeView, saucesView, recipeActions, keepMine, shown } from './recipe.js';
import { budgetLevel } from '../core/mix.js';
import { portionCost, setMeal } from '../core/shopping.js';
import { purchasesView, monthActions, monthChanges } from './month.js';
import { shoppingView, composeView, pantryView, asiaView, shoppingActions, shoppingChanges, shoppingMount, context, fillerFor, money } from './shopping.js';
import { planningView, spendingView, planningActions, planningChanges, outsideSheet, askRegen, mealName, tag } from './planning.js';
import { recipeNut, eatenMeal, planNut, topUps, r50 } from '../core/intake.js';
import { needsView, energyActions, energyChanges } from './energy.js';
import { journalView, portionsView, foodActions, foodChanges, kc, eatRecipe } from './food.js';
import { calcView, calcActions, calcChanges } from './foods.js';
import { dishesView, dishView, dishActions, dishChanges, eatDish } from './dishes.js';
import { historyView, historyActions } from './intakes.js';
import { cookedItems } from '../core/dishes.js';
import { cravingsView, gearView, kitchenActions, kitchenChanges } from './kitchen.js';
import { timeOf, hasInventory, canCook, has, lacking } from '../data/gear.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { CALM_NOTE, FILTER, REFINE, SORTS, LEVEL, browse, costOf, find, forYou, inCat } from '../core/library.js';
import { discoverView, discoverHint, discoverActions } from './discover.js';
import { supplementsView, supChanges } from './supplements.js';
import { app } from '../app.js';

let sel = null;                 // jour sélectionné
let ahead = false;              // menus de la semaine prochaine
const isFav = (id) => (state.profile.favRecipes || []).includes(id);
let ctx = {};

const many = (n) => `${n} portion${n > 1 ? 's' : ''}`;
const about = (r, n = r.servings) => (r.dish ? `Ton plat, ${many(n)}` : `${timeOf(r, state.profile.kitchen)} min, ${LEVEL[r.level] || esc(r.level)}`);
const recRow = (r, extra = '') => `${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${about(r)}${extra}</span></span>`;
const recCard = (r, price = '') => `<a class="rec" href="#/nutrition/recette/${r.id}">${plate(r.id)}${esc(r.name)}<small class="num">${r.cuisine ? `${CUISINES[r.cuisine]}, ` : ''}${timeOf(r, state.profile.kitchen)} min${price ? `, ${price}` : ''}${r.batch ? ', se garde' : ''}</small></a>`;

function mealLine(date, slot, m, dayRec, dp = {}) {
  const z = DESSERT_OF[slot]; const more = z && !dp[z] && !dayRec.meals?.[z]?.status ? `<button class="txt-btn" data-a="dessert" data-d="${date}" data-s="${z}">Ajouter un dessert</button>` : '';
  const r = m && R[m.r]; const log = dayRec.meals?.[slot]; const status = log?.status;
  const attrs = `data-d="${date}" data-s="${slot}"`;
  if (slot === 'breakfast' && !m && !log) { // facultatif : rien n'est attendu, tout est à portée
    const u = usual(state.profile); const noted = (dayRec.food || []).some((e) => e.slot === slot);
    return `<article class="meal">${u ? plate(u.id) : emptyPlate()}<div><span class="eyebrow">${SLOTS[slot].long}</span><h3>${noted ? 'Noté dans ton suivi' : 'Si tu en prends un'}</h3>
      <div class="subtle">${u ? `D’habitude : ${esc(u.name)}` : 'Choisis dans la liste, ou crée le tien.'}</div></div>
      <div class="meal-acts">${u && !noted ? `<button class="txt-btn" data-a="usualBf" data-d="${date}">${date <= today() ? 'Pris comme d’habitude' : 'Prévoir comme d’habitude'}</button>` : ''}<button class="txt-btn" data-a="swap" ${attrs}>${u ? 'Autre chose' : 'Ajouter'}</button></div></article>`;
  }
  return `<article class="meal">
    ${r ? `<a href="#/nutrition/recette/${r.id}" tabindex="-1" aria-hidden="true">${plate(r.id)}</a>` : emptyPlate()}
    <div><span class="eyebrow">${SLOTS[slot].long}</span>
      <h3>${r ? `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>` : esc(mealName(m))}</h3>
      ${tag(m, log)}
      ${r ? `<div class="subtle num">${m.leftover ? '2 min à réchauffer' : r.dish ? about(r, m.p || m.n || r.servings) : `${about(r)}${m.p || m.n ? `, ${many(m.p || m.n)}` : ''}`}</div>${!m.leftover && status !== 'eaten' && !canCook(r, state.profile.kitchen) ? `<div class="subtle">Demande : ${lacking(r, state.profile.kitchen)}. Tu peux changer ce repas.</div>` : ''}` : m?.note ? `<div class="subtle">${esc(m.text)}</div>` : ''}
      </div><button class="check ${status === 'eaten' ? 'on' : ''}" data-a="eat" ${attrs} aria-pressed="${status === 'eaten'}" aria-label="${esc(SLOTS[slot].long)} mangé" title="Mangé">${icon('check')}</button>
      <div class="meal-acts">
        ${MEAL_OF[slot] ? '' : status === 'other' ? `<button class="txt-btn on" data-a="undoOther" ${attrs} aria-pressed="true">${icon('check')} ${esc(log.text || 'Autre chose')}</button>` : `<button class="txt-btn" data-a="outside" ${attrs}>${m?.custom ? 'Préciser ou annuler' : 'À l’extérieur'}</button>`}
        <button class="txt-btn" data-a="${MEAL_OF[slot] ? 'dessert' : 'swap'}" ${attrs}>Changer</button>${more}</div></article>`;
}

// Menus du jour face au repère : s'ils sont en dessous, on propose d'ajouter, jamais de retirer
function dayFood(dp, target) {
  if (!target) return '';
  const p = planNut(dp); if (p.share < 0.85) return ''; // un repas pris ailleurs : on ne chiffre pas la journée
  const need = target.lo * p.share - p.kcal; const no = (state.profile.dislikes || []).map((x) => x.toLowerCase());
  const add = need > 100 ? topUps(need, (f) => !suitsFood(f.id, state.profile) || no.some((x) => x && f.name.toLowerCase().includes(x))) : [];
  return `<p class="note sage" style="margin:var(--sp-4) 0 0"><span>Ces menus apportent environ <b class="num">${r50(p.kcal).toLocaleString('fr-FR')} kcal</b> et ${Math.round(p.prot / 5) * 5} g de protéines. ${add.length ? `C’est un peu léger pour ton repère : tu peux ajouter ${add.map((x) => `${esc(x.food.name.toLowerCase().split(',')[0])} (${x.g} g)`).join(', ')}, ou te resservir.` : 'C’est cohérent avec ton repère.'}</span></p>`;
}

async function weekView() {
  const target = await targetNow();
  const t = today(); const plan = ctx.plan; const days = weekDays(ahead ? addDays(t, 7) : t);
  if (!sel || !days.includes(sel)) sel = ahead ? days[0] : t;
  const dayRec = await getDay(sel); const off = paused('menus', sel);
  const dp = { ...awake(plan).days[sel], ...Object.fromEntries(Object.entries(plan.days[sel] || {}).filter(([s]) => dayRec.meals?.[s]?.status)) };
  const slots = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'].filter((s) => dp[s] || s === 'breakfast' || s === 'lunch' || s === 'dinner');
  const batch = ['lunch', 'dinner'].map((s) => dp[s]).filter((m) => m && !m.leftover && R[m.r]?.batch && !m.n && R[m.r].servings > 1)[0];
  const cover = R[(dp.dinner || dp.lunch || {}).r];
  return page(banner({ tone: 'sage', title: 'Manger', sub: 'Des menus simples pour la semaine, selon tes goûts et ton planning.', art: cover ? plate(cover.id, 'big-dish') : '', cls: 'ban-food' }), `
    <div class="daybar"><div class="days" role="tablist">${days.map((d) => `<button data-a="day" data-d="${d}" role="tab" class="${d === t ? 'now' : ''}" aria-selected="${d === sel}">${dayShort(d)}<b>${parse(d).getDate()}</b></button>`).join('')}</div><button class="txt-btn" data-a="week">${ahead ? 'Revenir à cette semaine' : 'Voir la semaine prochaine'}</button></div>
    ${dash(cell(8, 12, [`<section class="sec"><div class="who-h" style="margin-top:0"><h2>${sel === t ? 'Aujourd’hui' : esc(longDate(sel))}</h2><span aria-hidden="true">${figure('@bol', { live: true, box: '66 50 74 96', bare: true })}</span></div>
      ${off ? `<p class="note sage" style="margin-bottom:var(--sp-3)">${icon('pause')}<span><b>Menus en pause ce jour-là.</b> Rien à préparer. Tu peux noter un repas si tu en as envie. <a href="#/reglages/pause">Gérer</a></span></p>` : ''}
      <div class="meals">${slots.map((s) => mealLine(sel, s, dp[s], dayRec, dp)).join('')}</div>
      ${batch ? `<p class="note sage" style="margin:var(--sp-2) 0 0"><span>« ${esc(R[batch.r].name)} » donne ${R[batch.r].servings} portions. Les restes sont déjà prévus pour les midis suivants.</span></p>` : ''}</section>`, dayFood(dp, target)]),
    cell(4, 12, [sec('Préparer', `${hub([
      ['nutrition/envies', 'love', 'coral', 'J’ai envie de…', 'Selon ton envie et ta cuisine'],
      ['nutrition/planning', 'calendar', 'plum', 'Planning', 'CROUS, repas dehors, changements'],
      ['nutrition/recettes', 'book', 'coral', 'Recettes', `${RECIPES.filter((r) => isFor(r, state.profile)).length} idées`],
      ['nutrition/courses', 'cart', 'sage', 'Courses', 'Ma liste et mon budget mensuel'],
      ['nutrition/planb', 'bolt', 'sun', 'Plan B', 'En moins de 10 minutes'],
    ])}<button class="txt-btn" data-a="regen">${icon('refresh')} Proposer d’autres menus</button>`), sec('Comprendre et suivre', hub([
      ['nutrition/journal', 'list', 'sky', 'Mon suivi', 'Repas notés, jour par jour'],
      ...(numbersOn() ? [['nutrition/aliments', 'calc', 'water', 'Calculer', 'Un aliment, selon son poids']] : []),
      ['nutrition/plats', 'plate', 'sun', 'Mes plats', 'Créer mes recettes'],
      ['nutrition/besoins', 'flame', 'coral', 'Mes besoins', target ? `${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal par jour` : 'Ta dépense et ton objectif'],
      ['nutrition/portions', 'bowl', 'sage', 'Portions', 'Avec ou sans balance'],
      ['nutrition/complements', 'dumbbell', 'plum', 'Protéines et compléments', 'Utile ou pas, en clair'],
      ['nutrition/depenses', 'wallet', 'water', 'Dépenses', 'Courses, CROUS, restaurants'],
    ]))]))}`);
}

// ---------- Bibliothèque ----------
// Une recherche, quelques idées pour la personne, puis les catégories ; dans une catégorie, des filtres qui se cumulent
const lib = { cat: null, on: [], refine: {}, sort: 'mix', q: '' };
const FOOD_MEAL = ['quick', 'cheap', 'pantry', 'protein', 'veg', 'fish', 'meat', 'ahead', 'oven']; const SWEET = ['simple', 'fruit', 'dairy', 'choco', 'cheap', 'quick'];
const FIRST = { matin: ['quick', 'protein', 'egg', 'fruit', 'cheap'], snacks: SWEET, desserts: ['simple', 'choco', 'fruit', 'dairy', 'cheap', 'oven'] };
const first = () => FIRST[lib.cat] || FOOD_MEAL;
const kitchenTime = (r) => timeOf(r, state.profile.kitchen);
const opts = (cx) => ({ ok: (r) => isFor(r, state.profile) && (!lib.fav || isFav(r.id)), cost: (r) => costOf(r, cx), time: kitchenTime, pantry: Object.keys(cx.pantry).length ? cx.pantry : null });
const found = (cx) => browse(lib, opts(cx));
const recs = (n) => `${n} recette${n > 1 ? 's' : ''}`;
const libCount = () => lib.on.length + Object.values(lib.refine).filter(Boolean).length + (lib.sort !== 'mix' ? 1 : 0);
const flip = (k) => { lib.on = lib.on.includes(k) ? lib.on.filter((x) => x !== k) : [...lib.on, k]; };
const card = (cx) => (r) => { const c = costOf(r, cx); return recCard(r, c.cost ? `${c.unknown ? 'au moins' : 'env.'} ${money(c.cost)}` : ''); };
const searchHtml = () => { const l = find(lib.q, (r) => isFor(r, state.profile)); return `<p class="hint num" style="margin:0 0 var(--sp-3)">${recs(l.length)} pour « ${esc(lib.q.trim())} »</p>${l.length ? `<div class="shelf">${l.slice(0, 40).map(card(ctx.cx)).join('')}</div>` : empty('Aucune recette avec ces mots. Essaie un ingrédient ou un plat plus court.', { art: 'loupe' })}`; };

async function libraryView(cat) {
  if (cat && (CAT[cat] || cat === 'toutes')) return categoryView(cat);
  const cx = await context([], ctx.plan); ctx.cx = cx; const ok = (r) => isFor(r, state.profile); const target = numbersOn() ? await targetNow() : null; const h = new Date().getHours(); const moment = h >= 14 || h < 4 ? 'dinner' : 'lunch';
  const ideas = forYou({ moment, ok, cost: (r) => costOf(r, cx), time: kitchenTime, fav: (r) => isFav(r.id), pantry: cx.pantry, budget: budgetLevel(state.profile), target, today: today() }, 4);
  const count = (k) => RECIPES.filter((r) => ok(r) && inCat(r).includes(k)).length;
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Recettes' }), `
    <section class="sec bare"><input class="input" type="search" enterkeyhint="search" data-c="libQ" data-live placeholder="Un plat, un ingrédient, une envie…" aria-label="Chercher une recette" autocomplete="off" value="${esc(lib.q)}"></section>
    <div id="lib-res" aria-live="polite">${lib.q.trim() ? `<section class="sec">${searchHtml()}</section>` : ''}</div>
    <div id="lib-home" ${lib.q.trim() ? 'hidden' : ''}>
    ${ideas.length ? sec(moment === 'lunch' ? 'Pour toi, ce midi' : 'Pour toi, ce soir', `<div class="shelf">${ideas.map(({ r, why }) => `<a class="rec" href="#/nutrition/recette/${r.id}">${plate(r.id)}${esc(r.name)}<small>${esc(why)}</small></a>`).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">Selon tes goûts, ton matériel, ton budget${Object.keys(cx.pantry).length ? ', tes placards' : ''}${target ? ' et ton repère' : ''}. Ça change chaque jour.</p>`) : ''}
    ${sec('Catégories', `<div class="shelf">${CATEGORIES.map(([k, n, d, art]) => `<a class="rec" href="#/nutrition/recettes/${k}">${plate(art)}${n}<small>${d}<br><span class="num">${recs(count(k))}</span></small></a>`).join('')}</div>`)}
    ${sec('', hub([['nutrition/decouvrir', 'spark', 'coral', 'À découvrir', discoverHint()], ['nutrition/recettes/toutes', 'book', 'coral', 'Toutes les recettes', recs(RECIPES.filter(ok).length)], ['nutrition/sauces', 'bowl', 'sun', 'Sauces maison', 'À choisir et à doser'], ['nutrition/plats', 'plate', 'sage', 'Mes plats', state.dishes.length ? `${state.dishes.length} enregistré${state.dishes.length > 1 ? 's' : ''}` : 'Mes propres recettes'], ['nutrition/envies', 'love', 'plum', 'J’ai envie de…', 'Avec mes mots'], ['nutrition/materiel', 'flame', 'sky', 'Mon matériel', hasInventory(state.profile.kitchen) ? 'Pris en compte' : 'À indiquer'], ['nutrition/placards', 'cart', 'water', 'Mes placards', 'Ce que j’ai déjà']]))}</div>`);
}
async function categoryView(cat) {
  if (lib.cat !== cat) { const keep = lib.cat && !!FIRST[lib.cat] === !!FIRST[cat]; lib.cat = cat; if (!keep) libClear(); lib.refine = { ...lib.refine, origin: null }; }
  const cx = await context([], ctx.plan); ctx.cx = cx; const list = found(cx); const n = libCount(); const has = Object.keys(cx.pantry).length; const keys = [...first().filter((k) => k !== 'pantry' || has), ...lib.on.filter((k) => !first().includes(k))]; const [, name, sub] = CAT[cat] || ['', 'Toutes les recettes', ''];
  return page(banner({ tone: 'sage', back: 'nutrition/recettes', title: name, sub }), `
    <div class="chips" style="margin-top:var(--sp-3)" role="group" aria-label="Filtres"><button class="chip" data-a="libMore" aria-haspopup="dialog">${icon('filter')}Filtrer${n ? ` (${n})` : ''}</button><button class="chip" data-a="libFav" aria-pressed="${!!lib.fav}">Favorites</button>${keys.map((k) => `<button class="chip" data-a="libOn" data-v="${k}" aria-pressed="${lib.on.includes(k)}">${FILTER[k][1]}</button>`).join('')}</div>
    ${lib.on.includes('calm') ? `<p class="note sage" style="margin:var(--sp-3) 0 0">${icon('info')}<span>${CALM_NOTE[0]} <a href="${CALM_NOTE[2]}" target="_blank" rel="noopener">Source : ${CALM_NOTE[1]}</a></span></p>` : ''}
    <section class="sec"><p class="hint num" style="margin:0 0 var(--sp-3)">${recs(list.length)}, prix par portion estimés${lib.sort !== 'mix' ? `, ${SORTS[lib.sort].toLowerCase()} d’abord` : ''}</p><div class="shelf">${list.map(card(cx)).join('')}</div>${list.length ? '' : `${empty('Aucune recette ne réunit tous ces filtres.', { art: 'loupe' })}<button class="btn secondary block" data-a="libReset">Enlever les filtres</button>`}
      <a class="txt-btn" href="#/nutrition/materiel">${hasInventory(state.profile.kitchen) ? 'Recettes faisables avec ton matériel. Le modifier' : 'Indiquer mon matériel de cuisine'}${icon('right')}</a>${cat === 'asie' ? `<br><a class="txt-btn" href="#/nutrition/epicerie">Les produits à prévoir${icon('right')}</a>` : ''}</section>`);
}
function filterSheet() {
  const chips = (l) => `<div class="chips wrap" style="margin:var(--sp-2) 0 var(--sp-4)">${l.join('')}</div>`; const sweet = ['snacks', 'desserts', 'matin'].includes(lib.cat); const has = Object.keys(ctx.cx.pantry).length > 0;
  const groups = sweet ? [['Type', [...new Set([...first(), 'treat', 'ahead', 'calm'])]]] : [['Repas', ['lunch', 'dinner']], ['Organisation', ['quick', 'cheap', ...(has ? ['pantry'] : []), 'ahead', 'oven', 'slow']], ['Envie', ['treat', 'soup', 'protein', 'calm']], ['Base', ['pasta', 'rice', 'noodle']], ['Régime', ['veg', 'fish', 'meat', 'egg', 'pulse']]];
  const body = () => `${groups.map(([l, ks]) => `<b>${l}</b>${chips(ks.map((k) => `<button class="chip" data-a="on" data-v="${k}" aria-pressed="${lib.on.includes(k)}">${FILTER[k][1]}</button>`))}`).join('')}
    ${Object.entries(REFINE).filter(([k]) => k !== 'origin' || lib.cat === 'asie').map(([k, [l, o]]) => `<b>${l}</b>${chips(o.map(([v, x]) => `<button class="chip" data-a="ref" data-k="${k}" data-v="${v}" aria-pressed="${lib.refine[k] === v}">${x}</button>`))}`).join('')}
    <b>Trier</b>${chips(Object.entries(SORTS).map(([k, l]) => `<button class="chip" data-a="sort" data-v="${k}" aria-pressed="${lib.sort === k}">${l}</button>`))}
    <button class="btn block" data-a="ok">Voir ${recs(found(ctx.cx).length)}</button><button class="txt-btn" style="margin-top:var(--sp-3)" data-a="reset">Enlever les filtres</button>`;
  const redo = () => { sheet.update(body); app.refresh(); };
  const sheet = openSheet({ title: 'Filtrer les recettes', body, actions: {
    on: (el) => { flip(el.dataset.v); redo(); }, ref: (el) => { const { k, v } = el.dataset; lib.refine = { ...lib.refine, [k]: lib.refine[k] === v ? null : v }; redo(); }, sort: (el) => { lib.sort = el.dataset.v; redo(); },
    reset: () => { libClear(); redo(); }, ok: () => sheet.close(),
  } });
}
const libClear = () => { Object.assign(lib, { on: [], refine: {}, sort: 'mix', fav: false }); };

function planBView() {
  const quick = RECIPES.filter((r) => isFor(r, state.profile) && (r.tags.includes('plan B') || (r.kind.includes('meal') && r.time <= 12)));
  const ideas = [
    ['tartines-oeufs', 'Œufs brouillés, pain et tomate', '5 min, une poêle', 'plaques'],
    ['pates-dinde-courgette', 'Pâtes, épinards surgelés, parmesan et un œuf', '10 min, une casserole', 'plaques'],
    ['wrap-dinde', 'Wrap jambon ou dinde, fromage blanc, salade', '3 min, sans cuisson'],
    ['riz-saute-oeufs', 'Riz micro-ondes, œuf brouillé et sauce soja', '6 min', 'plaques'],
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
// Dessert d'un repas : une idée de la bibliothèque, ou un de ses plats. Un aliment seul se note dans le suivi.
async function dessertSheet(date, slot) {
  const plan = await getWeekPlan(date); const cx = await context([], plan); const cur = plan.days[date]?.[slot]; const mine = myDishes();
  const all = [...suggestionsFor(slot, state.profile, cur?.r), ...mine.filter((r) => r.id !== cur?.r)]; const cost = Object.fromEntries(all.map((r) => [r.id, portionCost(r, cx)])); let f = 'tout';
  const body = () => {
    let list = f === 'mine' ? all.filter((r) => r.dish) : all.filter((r) => !r.dish);
    if (f === 'simple') list = list.filter((r) => r.time <= 5); if (f === 'home') list = list.filter((r) => r.time > 5); if (f === 'fav') list = list.filter((r) => isFav(r.id));
    list = [...list].sort((a, b) => (f === 'eco' ? cost[a.id].cost - cost[b.id].cost : a.time - b.time));
    return `<div class="chips" style="margin-bottom:var(--sp-3)">${[['tout', 'Tout'], ['simple', 'Tout simples'], ['home', 'Faits maison'], ['eco', 'Moins cher'], ['fav', 'Favorites'], ...(mine.length ? [['mine', 'Mes plats']] : [])].map(([k, l]) => `<button class="chip" data-a="f" data-v="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
      <div class="list">${list.map((r) => `<button class="list-item" data-a="pick" data-id="${esc(r.id)}">${recRow(r, `${r.servings > 1 && !r.dish ? `, ${many(r.servings)}` : ''}, ${!cost[r.id].cost && cost[r.id].unknown ? 'prix inconnu' : `env. ${money(cost[r.id].cost)}`}${numbersOn() ? `, env. ${kc(recipeNut(r.id).kcal)}` : ''}`)}</button>`).join('') || empty('Rien pour ce filtre.', { art: 'loupe' })}</div>
      <div class="divider"></div>${cur ? '<button class="btn secondary block" data-a="none">Sans dessert</button>' : ''}${date <= today() ? `<a class="txt-btn" style="margin-top:var(--sp-3)" href="#/nutrition/journal/${date}">Noter un autre aliment dans mon suivi${icon('right')}</a>` : ''}`;
  };
  const done = async (msg) => { await savePlan(plan); sheet.close(); toast(msg); app.refresh(); };
  const sheet = openSheet({ title: SLOTS[slot].long, body, actions: {
    f: (el) => { f = el.dataset.v; sheet.update(body); },
    pick: async (el) => { const r = R[el.dataset.id]; plan.days[date] ||= {}; plan.days[date][slot] = { r: r.id, pin: true, ...(r.solo === false ? { p: r.servings } : {}) }; await updateDay(date, (x) => { if (x.meals?.[slot]) { x.meals = { ...x.meals }; delete x.meals[slot]; } }); await done(r.servings > 1 ? `Dessert ajouté, ${many(r.servings)} en tout` : 'Dessert ajouté'); },
    none: async () => { delete plan.days[date][slot]; await done('Dessert retiré'); },
  } });
}

async function swapSheet(date, slot) {
  const mine = myDishes();
  const cx = await context([], ctx.plan); const cost = Object.fromEntries([...mine, ...RECIPES].map((r) => [r.id, portionCost(r, cx)]));
  const put = (meal) => setMeal(ctx.plan, date, slot, meal, { filler: fillerFor(ctx.plan) }); // les restes prévus suivent
  const current = ctx.plan.days[date]?.[slot];
  let f = 'tout'; const bf = slot === 'breakfast'; let habit = bf && !state.profile.usualBreakfast;
  const body = () => {
    let list = [...mine.filter((r) => r.id !== current?.r), ...suggestionsFor(slot, state.profile, current?.r)];
    if (f === 'mine') list = list.filter((r) => r.dish);
    if (f === 'rapide') list = list.filter((r) => !r.dish && timeOf(r, state.profile.kitchen) <= 15);
    if (f === 'plaisir') list = list.filter((r) => r.tags.includes('plaisir'));
    if (f === 'batch') list = list.filter((r) => r.batch);
    if (f === 'fav') list = list.filter((r) => isFav(r.id) || (r.dish && (state.foodPrefs.fav || []).includes(r.id)));
    if (f === 'prot') list = list.filter((r) => { const n = recipeNut(r.id); return n.prot * 4 >= n.kcal * 0.2 && n.prot >= ({ snack: 8, breakfast: 12 }[slot] || 18); });
    if (f === 'eco') list = [...list].sort((a, b) => (cost[a.id].unknown ? 1 : 0) - (cost[b.id].unknown ? 1 : 0) || cost[a.id].cost - cost[b.id].cost);
    return `${bf ? `<button class="btn secondary block" style="margin-bottom:var(--sp-3)" data-a="own">${icon('plus')} Créer mon petit-déjeuner</button><div class="chips" style="margin-bottom:var(--sp-3)"><button class="chip" data-a="habit" aria-pressed="${habit}">Retenir comme petit-déjeuner habituel</button></div>` : ''}
      <div class="chips" style="margin-bottom:var(--sp-3)">${[['tout', 'Tout'], ...(mine.length ? [['mine', 'Mes plats']] : []), ['eco', 'Moins cher'], ['prot', 'Riche en protéines'], ['fav', 'Favorites'], ['rapide', 'Rapide'], ['plaisir', 'Plaisir'], ['batch', 'Batch']].map(([k, l]) =>
        `<button class="chip ${f === k ? 'on' : ''}" data-a="f" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="list">${list.map((r) => `<button class="list-item" data-a="pick" data-id="${r.id}">${recRow(r, `, ${!cost[r.id].cost && cost[r.id].unknown ? 'prix inconnu' : `env. ${money(cost[r.id].cost)}`}${cost[r.id].cost && cost[r.id].unknown ? ' (incomplet)' : ''}${numbersOn() ? `, env. ${kc(recipeNut(r.id).kcal)}` : ''}`)}</button>`).join('') || empty('Aucune recette pour ce filtre.', { art: 'loupe' })}</div>
      <div class="divider"></div>
      ${bf && current ? '<button class="btn secondary block" style="margin-bottom:var(--sp-3)" data-a="skip">Pas de petit-déjeuner ce jour-là</button>' : ''}<button class="btn secondary block" data-a="away">Je mange à l’extérieur</button>`;
  };
  const sheet = openSheet({
    title: bf && !current ? 'Petit-déjeuner' : `Changer : ${SLOTS[slot].long.toLowerCase()}`,
    body,
    actions: {
      f: (el) => { f = el.dataset.v; sheet.update(body); },
      pick: async (el) => {
        const r = R[el.dataset.id]; const n = put({ r: r.id, pin: true, ...(r.solo === false ? { p: r.servings } : {}) });
        await savePlan(ctx.plan); if (habit) await saveProfile({ usualBreakfast: r.id }); sheet.close(); toast(n ? 'Repas remplacé, restes ajustés' : bf && !current ? 'Petit-déjeuner ajouté' : 'Repas remplacé'); app.refresh();
      },
      habit: () => { habit = !habit; sheet.update(body); },
      own: () => { sheet.close(); app.go('nutrition/plat/nouveau'); },
      skip: async () => { delete ctx.plan.days[date][slot]; await updateDay(date, (x) => { if (x.meals?.[slot]) { x.meals = { ...x.meals }; delete x.meals[slot]; } }); await savePlan(ctx.plan); sheet.close(); toast('Petit-déjeuner retiré'); app.refresh(); },
      away: () => { sheet.close(); outsideSheet(date, slot); },
    },
  });
}

function planThisSheet(recipeId) {
  const r = R[recipeId];
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i)); // déborde sur la semaine suivante : le week-end, il ne resterait qu'un ou deux jours
  if (!r) return; let n = r.servings; const cooked = r.dish ? cookedItems(state.dishes.find((d) => d.id === r.id)) : [];
  const slots = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'].filter((s) => r.kind.includes(s === 'breakfast' || s === 'snack' ? s : MEAL_OF[s] ? 'dessert' : 'meal')); const main = r.kind.includes('meal');
  const open = shown(); const { portions } = open; const portionsOf = open.id; if (main && !r.dish && portionsOf === r.id) n = portions;
  let pickDay = days[0]; let pickSlot = r.dish ? 'dinner' : slots[slots.length - 1];
  const body = () => `
    <div class="label" style="margin-bottom:var(--sp-2)">Quel jour ?</div>
    <div class="chips wrap" style="margin-bottom:var(--sp-3)">${days.map((d) => `<button class="chip ${d === pickDay ? 'on' : ''}" data-a="d" data-v="${d}">${dayShort(d)} ${parse(d).getDate()}</button>`).join('')}</div>
    <div class="label" style="margin-bottom:var(--sp-2)">Quel repas ?</div>
    <div class="${slots.length > 3 ? 'chips wrap' : 'segmented'}" style="margin-bottom:var(--sp-4)">${slots.map((s) => `<button ${slots.length > 3 ? 'class="chip" ' : ''}data-a="s" data-v="${s}" aria-pressed="${s === pickSlot}">${SLOTS[s].label}</button>`).join('')}</div>
    ${main ? `<div class="row between" style="margin-bottom:var(--sp-4)"><div><b>Portions à cuisiner</b><div class="hint">La liste de courses suit. Une portion est un vrai repas.</div></div><div class="stepper"><button data-a="n" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${n}</span><button data-a="n" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
    ${cooked.length ? `<p class="note" style="margin:0 0 var(--sp-4)">${icon('info')}<span>Compté cuit dans ton plat : ${esc(cooked.map((x) => x.name).join(', '))}. La liste donnera donc un poids cuit, sans le convertir en poids cru.</span></p>` : ''}` : ''}
    <button class="btn block" data-a="ok">Ajouter au menu</button>`;
  const sheet = openSheet({
    title: esc(r.name), body,
    actions: {
      d: (el) => { pickDay = el.dataset.v; sheet.update(body); },
      s: (el) => { pickSlot = el.dataset.v; sheet.update(body); },
      n: (el) => { n = Math.max(1, Math.min(30, n + Number(el.dataset.d))); sheet.update(body); },
      ok: async () => {
        const plan = await getWeekPlan(pickDay);
        setMeal(plan, pickDay, pickSlot, { r: r.id, pin: true, ...(main ? (n !== r.servings ? { p: n } : {}) : r.solo === false || (portionsOf === r.id && portions !== r.servings) ? { p: portionsOf === r.id ? portions : r.servings } : {}) }, { filler: fillerFor(plan) });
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
    if (view === 'recette') return recipeView(id, query, ctx.plan);
    if (view === 'recettes') return libraryView(id);
    if (view === 'decouvrir') return discoverView();
    if (view === 'sauces') return saucesView();
    if (view === 'courses') return shoppingView();
    if (view === 'planning') return planningView();
    if (view === 'depenses') return spendingView();
    if (view === 'budget') return composeView(query);
    if (view === 'achats') return purchasesView();
    if (view === 'placards') return pantryView();
    if (view === 'epicerie') return asiaView();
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
    if (view === 'complements') return supplementsView(id);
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
    // Un geste : au menu, et coché si le jour est passé ou en cours
    async usualBf(el) { const { d } = el.dataset; const u = usual(state.profile); if (!u) return; ctx.plan.days[d] ||= {}; ctx.plan.days[d].breakfast = { r: u.id, pin: true }; await savePlan(ctx.plan); if (d <= today()) await updateDay(d, (x) => { x.meals = { ...(x.meals || {}), breakfast: eatenMeal(u.id) }; }); toast(d <= today() ? 'Petit-déjeuner noté' : 'Petit-déjeuner prévu'); app.refresh(); },
    dessert: (el) => dessertSheet(el.dataset.d, el.dataset.s),
    swap(el) { swapSheet(el.dataset.d, el.dataset.s); },
    regen: () => askRegen(ahead ? addDays(today(), 7) : today()),
    libOn(el) { flip(el.dataset.v); app.refresh(); }, libFav() { lib.fav = !lib.fav; app.refresh(); }, libReset() { libClear(); app.refresh(); }, libMore: filterSheet,
    async planThis(el) { const id = await keepMine(el.dataset.id); if (id !== el.dataset.id) { toast('Ta version est gardée dans « Mes plats »'); app.refresh(); } planThisSheet(id); },
    week() { ahead = !ahead; sel = null; app.refresh(); },
    async fav(el) { const f = state.profile.favRecipes || []; const id = el.dataset.id; await saveProfile({ favRecipes: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); app.refresh(); },
    async recEat(el) { const id = await keepMine(el.dataset.id); if (id === el.dataset.id) return eatRecipe(R[id]); app.refresh(); return eatDish(state.dishes.find((d) => d.id === id)); },
    ...recipeActions, ...shoppingActions, ...monthActions, ...planningActions, ...energyActions, ...foodActions, ...calcActions, ...dishActions, ...historyActions, ...kitchenActions, ...discoverActions,
  },
  changes: { libQ(el) { lib.q = el.value; const on = !!lib.q.trim(); document.getElementById('lib-res').innerHTML = on ? `<section class="sec">${searchHtml()}</section>` : ''; document.getElementById('lib-home').hidden = on; }, ...shoppingChanges, ...monthChanges, ...planningChanges, ...energyChanges, ...foodChanges, ...calcChanges, ...dishChanges, ...kitchenChanges, ...supChanges },
  mount: shoppingMount,
};
