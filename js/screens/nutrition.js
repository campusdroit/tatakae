// Espace Nutrition : menus de la semaine, recettes, remplacement, liste de courses,
// plan B des soirs sans motivation, journal et besoins énergétiques (facultatifs).
import { empty } from '../art/blank.js';
import { phrase } from '../core/motivation.js';
import { state, getWeekPlan, savePlan, getDay, updateDay, saveProfile, targetNow, numbersOn } from '../core/state.js';
import { today, addDays, weekDays, dayShort, longDate, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar, edge, dash, cell, hub } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { suitsFood } from '../data/diets.js';
import { RECIPES, R, SLOTS, BALANCE, fmtQty, isFor, inSeason, usual, DESSERT_OF, MEAL_OF, isAllowed } from '../data/recipes.js';
import { CUISINES } from '../data/cuisines.js';
import { suggestionsFor } from '../data/planner.js';
import { portionCost, setMeal } from '../core/shopping.js';
import { purchasesView, monthActions, monthChanges } from './month.js';
import { shoppingView, composeView, pantryView, asiaView, shoppingActions, shoppingChanges, shoppingMount, context, fillerFor, money } from './shopping.js';
import { planningView, spendingView, planningActions, planningChanges, outsideSheet, askRegen, mealName, tag } from './planning.js';
import { recipeNut, eatenMeal, recipeItems, portionWeight, roundG, nutOf, scaleNut, planNut, topUps, r50, extrasOf } from '../core/intake.js';
import { needsView, energyActions, energyChanges } from './energy.js';
import { journalView, portionsView, foodActions, foodChanges, sourceHint, kc, eatRecipe } from './food.js';
import { calcView, calcActions, calcChanges, nutTable, kcal1 } from './foods.js';
import { dishesView, dishView, dishActions, dishChanges } from './dishes.js';
import { historyView, historyActions } from './intakes.js';
import { ING, resolve, showQty } from '../data/ingredients.js';
import { cookedItems } from '../core/dishes.js';
import { cravingsView, gearView, kitchenActions, kitchenChanges } from './kitchen.js';
import { fit, stepsOf, scaleStep, timeOf, aidsOf, needText, hasInventory, canCook, has, lacking } from '../data/gear.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { FILTER, REFINE, SORTS, COST_NAME, browse, costOf, costLines } from '../core/library.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { supplementsView, supChanges } from './supplements.js';
import { app } from '../app.js';

let sel = null;                 // jour sélectionné
let ahead = false;              // menus de la semaine prochaine
let portions = 1; let portionsOf = ''; let asked = ''; let way = 0; // portions et mode de cuisson choisies dans la recette ouverte
const isFav = (id) => (state.profile.favRecipes || []).includes(id);
let ctx = {};

const many = (n) => `${n} portion${n > 1 ? 's' : ''}`;
const about = (r, n = r.servings) => (r.dish ? `Ton plat, ${many(n)}` : `${timeOf(r, state.profile.kitchen)} min, ${esc(r.level)}`);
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

async function recipeView(id, query = {}) {
  const r = R[id]; const want = `${id}|${query.p || ''}`;
  if (r && (portionsOf !== id || asked !== want)) { portionsOf = id; asked = want; way = 0; portions = Math.max(1, Math.min(12, Number(query.p) || r.servings)); }
  if (!r) return page(banner({ back: 'nutrition', title: 'Recette introuvable' }), '');
  const cx = await context([], ctx.plan); const pc = costOf(r, cx); const k = portions / r.servings;
  const f = fit(r, state.profile.kitchen); const ways = f.ok ? f.can : f.all.slice(0, 1); const v = ways[way] || ways[0]; const aids = aidsOf(r, state.profile.kitchen);
  return `<header class="rec-top">${topbar({ backBtn: 'nutrition' })}<div class="rec-hero">${plate(id, '', { big: true })}</div></header>
    <div class="wrap"><div class="rec-head"><p class="over num">${times(r, v)}, ${esc(r.level)}, ${many(r.servings)}, env. ${money(pc.cost)} la portion${pc.unknown ? ' (incomplet)' : ''}</p>
      <h1>${esc(r.name)}</h1>
      <div class="row wrap" style="gap:var(--sp-2);margin-top:var(--sp-4)">${r.cuisine ? `<span class="tag plum">Cuisine ${CUISINES[r.cuisine].toLowerCase()}</span>` : ''}${r.balance.map((b) => `<span class="tag ${BALANCE[b].color}">${BALANCE[b].label}</span>`).join('')}${r.tags.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      <button class="btn block" style="margin-top:var(--sp-4);max-width:420px" data-a="planThis" data-id="${r.id}">${icon('calendar')} Mettre au menu</button>
      <button class="txt-btn" data-a="fav" data-id="${r.id}" aria-pressed="${isFav(r.id)}">${icon('star')} ${isFav(r.id) ? 'Dans tes favorites' : 'Ajouter à mes favorites'}</button> <button class="txt-btn" data-a="recEat" data-id="${r.id}">${icon('bowl')} Je l’ai mangée</button></div>
      <div class="split">${sec('Ingrédients', `<div class="row between" style="margin-bottom:var(--sp-2)"><b>Portions</b><div class="stepper"><button data-a="portions" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${portions}</span><button data-a="portions" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>${portions > 1 ? `<p class="hint" style="margin:0 0 var(--sp-2)">Au total pour ${many(portions)}, et pour une seule en dessous.</p>` : ''}<ul class="ingredients">${r.ingredients.map(([q, u, n]) => `<li><span class="qty">${esc(fmtQty(q * k, u))}</span><span>${esc(n)}${ingNote(r, n)}${portions > 1 && q ? `<br><span class="hint num">${esc(fmtQty(Math.round((q / r.servings) * 100) / 100, u))} par portion</span>` : ''}</span></li>`).join('')}</ul>${weightBlock(r, portions, v)}${extrasBlock(r)}${asiaNote(r)}<a class="btn secondary block" style="margin-top:var(--sp-4)" href="#/nutrition/plat/nouveau?de=${r.id}&p=${portions}">${icon('edit')} Adapter à ma façon</a>`)}
      <div>${sec('Coût', costBlock(r, cx, pc, portions))}${numbersOn() ? sec('Valeurs nutritionnelles', nutBlock(r, portions)) : ''}${sec('Préparation', `${f.ok ? '' : `<p class="note" style="margin:0 0 var(--sp-3)"><span>Il te manque : ${lacking(r, state.profile.kitchen)}. D’après ton matériel, cette recette n’est pas faisable chez toi, elle ne sera donc pas proposée. <a href="#/nutrition/materiel">Voir mon matériel</a></span></p>`}
        ${ways.length > 1 ? `<div class="chips wrap" role="group" aria-label="Mode de cuisson" style="margin-bottom:var(--sp-4)">${ways.map((x, i) => `<button class="chip" data-a="way" data-v="${i}" aria-pressed="${x === v}">${esc(x.label.split(',')[0])}</button>`).join('')}</div>` : ''}
        <ol class="steps">${stepsOf(r, v).map((x) => `<li>${esc(scaleStep(x, k))}</li>`).join('')}</ol>${k !== 1 && r.time > 5 ? `<p class="hint">Temps prévus pour ${many(r.servings)}. ${k > 1 ? 'Avec plus de portions, prends un plat ou une poêle plus large et compte quelques minutes de plus.' : 'Avec moins, prends un plat plus petit et surveille la fin de cuisson.'}</p>` : ''}${r.months && !inSeason(r, today()) ? '<p class="hint">Pas de saison en ce moment : l’app ne le propose pas dans tes menus, mais tu peux l’y mettre.</p>' : ''}${v.need.length ? `<p class="hint">Matériel : ${needText(v)}.</p>` : ''}${aids.map((x) => `<p class="note" style="margin:0 0 var(--sp-3)"><span>${esc(x)}</span></p>`).join('')}${r.tip ? `<p class="note sage"><span>${esc(r.tip)}</span></p>` : ''}${r.about ? `<p class="hint" style="margin-top:var(--sp-3)"><b>Par rapport à l’originale.</b> ${esc(r.about)}</p>` : ''}`)}
      ${r.tags.includes('plaisir') ? `<details class="more"><summary>Compléter le repas, si tu en as envie</summary><p class="muted">${r.kind.includes('meal') ? (r.balance.includes('legumes') ? 'Il y a déjà des légumes. Un fruit après, si tu as encore faim.' : 'Une salade, une tomate ou des légumes surgelés à côté apportent du frais et des fibres.') : 'Un fruit ou un laitage à côté peut compléter.'} C’est une idée, pas une condition : ce plat a toute sa place tel quel.</p></details>` : ''}
      ${r.swaps?.length ? sec('Il manque quelque chose ?', `<ul class="dots">${r.swaps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}</div></div></div>`;
}

// Garnitures facultatives : une portion de chacune, avec ce qu'elle ajoute. Hors des valeurs de la recette et des courses.
function extrasBlock(r) {
  const list = extrasOf(r).filter((x) => suitsFood(x.id, state.profile) && isAllowed({ name: '', ingredients: [[0, '', x.name]] }, state.profile.dislikes)); if (!list.length) return '';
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
    ${c.level ? `<span class="tag">${COST_NAME[c.level]}</span>` : ''}${c.unknown ? `<p class="hint">Total incomplet : ${esc(rows.filter((x) => !x.price).map((x) => x.name.toLowerCase()).join(', '))}, prix inconnu.</p>` : ''}
    <details class="more"><summary>Prix par ingrédient</summary><table class="nut"><thead><tr><th>Ingrédient</th><th>Part utilisée</th><th>À l’achat</th></tr></thead><tbody>${rows.map((x) => `<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.used == null ? 'inconnu' : x.used < 0.005 ? 'moins de 0,01 €' : money(x.used)}</td><td class="num">${x.pack == null ? 'inconnu' : `${money(x.pack)}<br><span class="hint">${esc(showQty(x.buy, x.u))}</span>`}</td></tr>`).join('')}</tbody></table>
      <p class="hint" style="margin-top:var(--sp-3)">En partant de placards vides, il faudrait environ ${money(pack)} en magasin : le reste des paquets sert à d’autres repas. Prix estimés à partir de relevés réels, pas les prix du jour.</p></details>`;
}

// Recette entière pour le nombre de portions choisi, une portion, puis le détail par ingrédient
function nutBlock(r, count) {
  const n = recipeNut(r.id); const k = count / r.servings; const rows = recipeItems(r);
  return `${nutTable([[`${count} portion${count > 1 ? 's' : ''}`, scaleNut(n, count)], ...(count > 1 ? [['1 portion', n]] : [])])}
    ${n.missing.length ? `<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>Total incomplet, non compté : ${esc(n.missing.join(', '))}.</span></p>` : ''}
    <details class="more"><summary>Détail par ingrédient</summary><table class="nut"><thead><tr><th>Ingrédient</th><th>Poids compté</th><th>Énergie</th></tr></thead><tbody>${rows.map((x) => `<tr><th scope="row">${esc(x.name)}</th><td class="num">${x.g ? `${(x.g * k).toLocaleString('fr-FR', { maximumFractionDigits: x.g * k < 10 ? 1 : 0 })} g` : 'inconnu'}</td><td class="num">${x.v ? kcal1(nutOf(x.v, x.g * k).kcal) : 'non compté'}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:var(--sp-3)">Poids mangeable, sans coquille ni peau. Sauf mention « cuit », les aliments sont comptés crus.</p></details>${sourceHint()}`;
}

// Bibliothèque : un moment, puis des filtres qui se cumulent
const lib = { moment: 'dinner', on: [], refine: {}, sort: 'mix' };
const FIRST = { lunch: ['japan', 'korea', 'sweetpot', 'protein', 'quick', 'cheap', 'oven', 'bowl', 'veg', 'ahead', 'fish', 'asia'], dessert: ['simple', 'fruit', 'dairy', 'choco', 'home', 'cheap'], other: ['morning', 'sweet', 'quick', 'cheap', 'treat'] }; FIRST.dinner = FIRST.lunch;
const kitchenTime = (r) => timeOf(r, state.profile.kitchen);
const found = (cx) => browse(lib, { ok: (r) => isFor(r, state.profile) && (!lib.fav || isFav(r.id)), cost: (r) => costOf(r, cx), time: kitchenTime });
const recs = (n) => `${n} recette${n > 1 ? 's' : ''}`;
const libCount = () => lib.on.length + Object.values(lib.refine).filter(Boolean).length + (lib.sort !== 'mix' ? 1 : 0);
const flip = (k) => { lib.on = lib.on.includes(k) ? lib.on.filter((x) => x !== k) : [...lib.on, k]; };
async function libraryView() {
  const cx = await context([], ctx.plan); ctx.cx = cx; const list = lib.moment === 'dessert' && lib.sort === 'mix' ? [...found(cx)].sort((a, b) => a.time - b.time) : found(cx); const n = libCount(); const keys = [...FIRST[lib.moment], ...lib.on.filter((k) => !FIRST[lib.moment].includes(k))];
  const card = (r) => { const c = costOf(r, cx); return recCard(r, c.cost ? `${c.unknown ? 'au moins' : 'env.'} ${money(c.cost)}` : ''); };
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Recettes' }), `
    <section class="sec"><a class="list-item" href="#/nutrition/plats"><span class="thumb coral">${icon('plate')}</span><span class="grow"><span class="nm">Mes plats</span><br><span class="subtle">${state.dishes.length ? `${state.dishes.length} enregistré${state.dishes.length > 1 ? 's' : ''}` : 'Créer mes propres recettes'}</span></span>${icon('right', 'chev')}</a></section>
    <div class="segmented seg-auto" style="max-width:560px;margin-top:var(--sp-4)">${[['lunch', 'Déjeuner'], ['dinner', 'Dîner'], ['dessert', 'Desserts'], ['other', 'Matin, goûter']].map(([k, l]) => `<button data-a="libMoment" data-v="${k}" aria-pressed="${lib.moment === k}">${l}</button>`).join('')}</div>
    <div class="chips" style="margin-top:var(--sp-3)" role="group" aria-label="Filtres"><button class="chip" data-a="libMore" aria-haspopup="dialog">${icon('filter')}Filtrer${n ? ` (${n})` : ''}</button><button class="chip" data-a="libFav" aria-pressed="${!!lib.fav}">Favorites</button>${keys.map((k) => `<button class="chip" data-a="libOn" data-v="${k}" aria-pressed="${lib.on.includes(k)}">${FILTER[k][1]}</button>`).join('')}</div>
    <section class="sec"><p class="hint num" style="margin:0 0 var(--sp-3)">${recs(list.length)}, prix par portion estimés${lib.sort !== 'mix' ? `, ${SORTS[lib.sort].toLowerCase()} d’abord` : ''}</p><div class="shelf">${list.map(card).join('')}</div>${list.length ? '' : `${empty(`Aucune recette ne réunit tous ces filtres.`, { art: 'loupe' })}<button class="btn secondary block" data-a="libReset">Enlever les filtres</button>`}
      <a class="txt-btn" href="#/nutrition/materiel">${hasInventory(state.profile.kitchen) ? 'Recettes faisables avec ton matériel. Le modifier' : 'Indiquer mon matériel de cuisine'}${icon('right')}</a>${lib.on.some((k) => ['asia', 'japan', 'korea', 'noodle', 'soup'].includes(k)) ? `<br><a class="txt-btn" href="#/nutrition/epicerie">Les produits à prévoir${icon('right')}</a>` : ''}</section>`);
}
function filterSheet() {
  const chips = (l) => `<div class="chips wrap" style="margin:var(--sp-2) 0 var(--sp-4)">${l.join('')}</div>`; const groups = [['Cuisine', ['japan', 'korea', 'asia', 'medit', 'america']], ['Base du plat', ['sweetpot', 'potato', 'rice', 'pasta', 'noodle', 'soup']], ['Envie et organisation', ['quick', 'cheap', 'protein', 'bowl', 'oven', 'ahead', 'treat', 'slow']], ['Régime', ['veg', 'fish', 'meat', 'egg', 'pulse']]];
  const body = () => `${(FIRST[lib.moment] && ['other', 'dessert'].includes(lib.moment) ? [['Type', FIRST[lib.moment]]] : groups).map(([l, ks]) => `<b>${l}</b>${chips(ks.map((k) => `<button class="chip" data-a="on" data-v="${k}" aria-pressed="${lib.on.includes(k)}">${FILTER[k][1]}</button>`))}`).join('')}
    ${Object.entries(REFINE).map(([k, [l, opts]]) => `<b>${l}</b>${chips(opts.map(([v, x]) => `<button class="chip" data-a="ref" data-k="${k}" data-v="${v}" aria-pressed="${lib.refine[k] === v}">${x}</button>`))}`).join('')}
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
  if (main && !r.dish && portionsOf === r.id) n = portions;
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
    if (view === 'recette') return recipeView(id, query);
    if (view === 'recettes') return libraryView();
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
    libMoment(el) { const v = el.dataset.v; const g = (x) => (x === 'dinner' ? 'lunch' : x); if (g(v) !== g(lib.moment)) { lib.on = []; lib.refine = {}; } lib.moment = v; app.refresh(); },
    libOn(el) { flip(el.dataset.v); app.refresh(); }, libFav() { lib.fav = !lib.fav; app.refresh(); }, libReset() { libClear(); app.refresh(); }, libMore: filterSheet,
    planThis(el) { planThisSheet(el.dataset.id); },
    week() { ahead = !ahead; sel = null; app.refresh(); },
    async fav(el) { const f = state.profile.favRecipes || []; const id = el.dataset.id; await saveProfile({ favRecipes: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); app.refresh(); },
    recEat: (el) => eatRecipe(R[el.dataset.id]),
    way(el) { way = Number(el.dataset.v); app.refresh(); },
    portions(el) { portions = Math.max(1, Math.min(12, portions + Number(el.dataset.d))); app.refresh(); },
    ...shoppingActions, ...monthActions, ...planningActions, ...energyActions, ...foodActions, ...calcActions, ...dishActions, ...historyActions, ...kitchenActions,
  },
  changes: { ...shoppingChanges, ...monthChanges, ...planningChanges, ...energyChanges, ...foodChanges, ...calcChanges, ...dishChanges, ...kitchenChanges, ...supChanges },
  mount: shoppingMount,
};
