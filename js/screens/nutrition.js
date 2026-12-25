// Espace Nutrition : menus de la semaine, recettes, remplacement, liste de courses,
// plan B des soirs sans motivation, journal facultatif. Jamais de calories.
import { phrase } from '../core/motivation.js';
import { state, getWeekPlan, savePlan, regenerateWeekPlan, getDay, updateDay, allDays } from '../core/state.js';
import { today, weekDays, dayShort, longDate, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, topbar, edge } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { RECIPES, R, SLOTS, BALANCE, fmtQty, isAllowed } from '../data/recipes.js';
import { shoppingList, suggestionsFor, SLOT_ORDER } from '../data/planner.js';
import { uid } from '../core/db.js';
import { app } from '../app.js';

let sel = null;                 // jour sélectionné
let filter = 'tout';            // filtre bibliothèque
let shopScope = 'rest';         // 'rest' = à partir d'aujourd'hui | 'week'
let ctx = {};

const recRow = (r, extra = '') => `${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${r.time} min, ${esc(r.level)}${extra}</span></span>`;
const recCard = (r) => `<a class="rec" href="#/nutrition/recette/${r.id}">${plate(r.id)}${esc(r.name)}<small class="num">${r.time} min${r.batch ? ', se garde' : ''}</small></a>`;

function mealLine(date, slot, m, dayRec) {
  const r = m && R[m.r]; const log = dayRec.meals?.[slot]; const status = log?.status;
  const attrs = `data-d="${date}" data-s="${slot}"`;
  return `<article class="meal">
    ${r ? `<a href="#/nutrition/recette/${r.id}" tabindex="-1" aria-hidden="true">${plate(r.id)}</a>` : emptyPlate()}
    <div><span class="eyebrow">${SLOTS[slot].long}</span>
      <h3>${r ? `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>` : esc(m?.text || 'Libre')}</h3>
      ${r ? `<div class="subtle num">${m.leftover ? 'Restes, 2 min à réchauffer' : `${r.time} min, ${esc(r.level)}`}</div>` : ''}
      <div class="meal-acts">
        <button class="txt-btn ${status === 'eaten' ? 'on' : ''}" data-a="eat" ${attrs} aria-pressed="${status === 'eaten'}">${status === 'eaten' ? `${icon('check')} Mangé` : 'Mangé'}</button>
        <button class="txt-btn ${status === 'other' ? 'on' : ''}" data-a="other" ${attrs} aria-pressed="${status === 'other'}">${status === 'other' ? `${icon('check')} ${esc(log.text || 'Autre chose')}` : 'Autre chose'}</button>
        <button class="txt-btn" data-a="swap" ${attrs}>Changer</button></div></div></article>`;
}

async function weekView() {
  const t = today(); const plan = ctx.plan; const days = weekDays(t);
  if (!sel || !days.includes(sel)) sel = t;
  const dayRec = await getDay(sel); const dp = plan.days[sel] || {};
  const slots = ['breakfast', 'lunch', 'snack', 'dinner'].filter((s) => dp[s] || s === 'lunch' || s === 'dinner');
  const batch = ['lunch', 'dinner'].map((s) => dp[s]).filter((m) => m && !m.leftover && R[m.r]?.batch && R[m.r].servings > 1)[0];
  const cover = R[(dp.dinner || dp.lunch || {}).r];
  return page(banner({ tone: 'sage', title: 'Manger', sub: 'Des menus simples pour la semaine, sans compter les calories.', art: cover ? plate(cover.id, 'big-dish') : '', cls: 'ban-food' }), `
    <section class="sec"><div class="days" role="tablist">${days.map((d) => `<button data-a="day" data-d="${d}" role="tab" class="${d === t ? 'now' : ''}" aria-selected="${d === sel}">${dayShort(d)}<b>${parse(d).getDate()}</b></button>`).join('')}</div></section>
    <div class="cols" style="margin-top:8px"><div>
      <div class="who-h"><h2>${sel === t ? 'Aujourd’hui' : esc(longDate(sel))}</h2><span aria-hidden="true">${figure('@bol', { live: true, box: '66 50 74 96', bare: true })}</span></div>
      ${slots.map((s) => mealLine(sel, s, dp[s], dayRec)).join('')}
      ${batch ? `<p class="note sage" style="margin:6px 0 0"><span>« ${esc(R[batch.r].name)} » donne ${R[batch.r].servings} portions. Les restes sont déjà prévus pour les midis suivants.</span></p>` : ''}</div>
    <div>${sec('Pour t’aider', `<div class="list">
      <a class="list-item" href="#/nutrition/courses"><span class="thumb sage">${icon('cart')}</span><span class="grow"><span class="nm">Liste de courses</span><br><span class="subtle">Calculée à partir des menus</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/planb"><span class="thumb sun">${icon('clock')}</span><span class="grow"><span class="nm">Plan B</span><br><span class="subtle">Manger en moins de 10 minutes</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/recettes"><span class="thumb coral">${icon('book')}</span><span class="grow"><span class="nm">Recettes</span><br><span class="subtle">${RECIPES.length} idées</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/journal"><span class="thumb sky">${icon('list')}</span><span class="grow"><span class="nm">Journal</span><br><span class="subtle">Facultatif</span></span>${icon('right', 'chev')}</a></div>
      <button class="btn secondary block" style="margin-top:18px" data-a="regen">${icon('refresh')} Proposer d’autres menus</button>`)}</div></div>`);
}

function recipeView(id) {
  const r = R[id];
  if (!r) return page(banner({ back: 'nutrition', title: 'Recette introuvable' }), '');
  return `<header class="stage sage">${topbar({ backBtn: 'nutrition' })}<div class="rec-hero" style="padding:4px 0 54px">${plate(id)}</div>${edge}</header>
    <div class="wrap"><p class="over num" style="margin-top:14px">${r.time} min, ${esc(r.level)}, ${r.servings} portion${r.servings > 1 ? 's' : ''}</p>
      <h1>${esc(r.name)}</h1>
      <div class="row wrap" style="gap:7px;margin-top:16px">${r.balance.map((b) => `<span class="tag ${BALANCE[b].color}">${BALANCE[b].label}</span>`).join('')}${r.tags.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>
      <button class="btn block" style="margin-top:22px;max-width:420px" data-a="planThis" data-id="${r.id}">${icon('calendar')} Mettre au menu</button>
      <div class="split">${sec('Ingrédients', `<ul class="ingredients">${r.ingredients.map(([q, u, n]) => `<li><span class="qty">${esc(fmtQty(q, u))}</span><span>${esc(n)}</span></li>`).join('')}</ul>`)}
      <div>${sec('Préparation', `<ol class="steps">${r.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${r.tip ? `<p class="note sage"><span>${esc(r.tip)}</span></p>` : ''}`)}
      ${r.swaps?.length ? sec('Il manque quelque chose ?', `<ul class="dots">${r.swaps.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`) : ''}</div></div></div>`;
}

function libraryView() {
  const filters = [
    ['tout', 'Tout'], ['rapide', '≤ 15 min'], ['batch', 'Batch'], ['plaisir', 'Plaisir'],
    ['breakfast', 'Petit-déj'], ['snack', 'Collations & desserts'], ['élaboré', 'Plus élaboré'],
  ];
  const ok = (r) => isAllowed(r, state.profile.dislikes);
  const list = RECIPES.filter(ok).filter((r) => {
    if (filter === 'tout') return true;
    if (filter === 'rapide') return r.time <= 15;
    if (filter === 'batch') return r.batch;
    if (filter === 'plaisir') return r.tags.includes('plaisir');
    if (filter === 'breakfast') return r.kind.includes('breakfast');
    if (filter === 'snack') return r.kind.includes('snack') || r.kind.includes('dessert');
    if (filter === 'élaboré') return r.level === 'élaboré';
    return true;
  });
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Recettes' }), `
    <div class="chips" style="margin-top:18px">${filters.map(([k, l]) => `<button class="chip ${filter === k ? 'on' : ''}" aria-pressed="${filter === k}" data-a="filter" data-v="${k}">${l}</button>`).join('')}</div>
    <section class="sec"><div class="shelf">${list.map(recCard).join('')}</div>${list.length ? '' : '<p class="empty">Aucune recette pour ce filtre.</p>'}</section>`);
}

function planBView() {
  const quick = RECIPES.filter((r) => isAllowed(r, state.profile.dislikes) && (r.tags.includes('plan B') || (r.kind.includes('meal') && r.time <= 12)));
  const ideas = [
    ['tartines-oeufs', 'Œufs brouillés, pain et tomate', '5 min, une poêle'],
    ['pates-dinde-courgette', 'Pâtes, petits pois surgelés, parmesan et un œuf', '10 min, une casserole'],
    ['wrap-dinde', 'Wrap jambon ou dinde, fromage blanc, salade', '3 min, sans cuisson'],
    ['riz-saute-oeufs', 'Riz micro-ondes, thon, maïs et vinaigrette', '3 min'],
    ['bol-fb-banane', 'Fromage blanc, banane et flocons d’avoine', '2 min, et c’est un vrai repas'],
    ['gratin-pates', 'Une portion de batch congelée', 'Pense à en garder une d’avance'],
  ];
  return page(banner({ tone: 'butter', back: 'nutrition', title: 'Pas le courage ce soir ?', sub: 'De quoi manger correctement en moins de 10 minutes.' }), `<div class="split">
    ${sec('Sans recette', `<div class="list">${ideas.map(([id, a, b]) => `<div class="list-item">${plate(id)}<span class="grow"><span class="nm">${a}</span><br><span class="subtle">${b}</span></span></div>`).join('')}</div>`)}
    <div>${sec('Recettes rapides', `<div class="list">${quick.map((r) => `<a class="list-item" href="#/nutrition/recette/${r.id}">${recRow(r)}${icon('right', 'chev')}</a>`).join('')}</div>`)}
    ${sec('Dans le placard', '<p class="muted">Avec des œufs, des pâtes, une boîte de thon, du riz micro-ondes et des légumes surgelés, ce plan est toujours prêt.</p>')}${sec('', phrase('rythme', 'Un repas simple reste un vrai repas.', { who: true }))}</div></div>`);
}

function shoppingView() {
  const plan = ctx.plan;
  const t = today();
  const days = weekDays(t).filter((d) => shopScope === 'week' || d >= t);
  const groups = shoppingList(plan, days);
  const shop = plan.shopping || { checked: {}, extras: [] };
  const total = groups.reduce((s, g) => s + g.items.length, 0) + shop.extras.length;
  const checked = groups.reduce((s, g) => s + g.items.filter((i) => shop.checked[i.key]).length, 0) + shop.extras.filter((e) => e.checked).length;
  const item = (key, name, qty, sub, done, kind = 'tick') => `<div class="shop-item ${done ? 'done' : ''}" role="checkbox" tabindex="0" aria-checked="${!!done}" data-a="${kind}" data-k="${esc(key)}">
    <span class="check ${done ? 'on' : ''}">${icon('check')}</span>
    <div class="grow"><div class="shop-name" style="font-weight:550">${esc(name)}</div>${sub ? `<div class="hint">${esc(sub)}</div>` : ''}</div>
    ${qty ? `<span class="subtle num">${esc(qty)}</span>` : ''}</div>`;
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Courses', sub: total ? `${checked} article${checked > 1 ? 's' : ''} sur ${total} dans le panier` : '' }), `
    <section class="sec"><div class="segmented" style="max-width:480px">
      <button data-a="scope" data-v="rest" aria-pressed="${shopScope === 'rest'}">Dès aujourd’hui</button>
      <button data-a="scope" data-v="week" aria-pressed="${shopScope === 'week'}">Toute la semaine</button></div>
      <div class="row" style="margin-top:18px;max-width:480px"><input id="extra" class="input grow" placeholder="Ajouter un article" aria-label="Ajouter un article" autocomplete="off">
        <button class="icon-btn solid" data-a="addExtra" aria-label="Ajouter">${icon('plus')}</button></div>
      ${total && checked === total ? `<div class="who-line"><span aria-hidden="true">${figure('@bravo', { live: true, box: '52 -12 96 158', bare: true })}</span><p>Tout est dans le panier.</p></div>` : ''}
      ${shop.extras.map((e) => item(e.id, e.name, '', '', e.checked, 'tickExtra')).join('')}</section>
    <div class="shop-cols">${groups.map((g) => sec(esc(g.label), g.items.map((i) => item(i.key, i.name, fmtQty(Math.round(i.qty * 10) / 10, i.unit), i.recipes.length > 1 ? `${i.recipes.length} recettes` : i.recipes[0], shop.checked[i.key])).join(''))).join('')
      || '<p class="empty">Rien à acheter pour les jours restants.</p>'}</div>
    ${checked ? '<button class="btn secondary" style="margin-top:22px" data-a="clearChecked">Tout décocher</button>' : ''}`);
}

async function journalView() {
  const days = (await allDays()).filter((d) => d.meals && Object.keys(d.meals).length).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30);
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Journal', sub: 'Facultatif. Il aide à voir ce qui te convient.' }), `<div class="narrow">
    ${days.length ? days.map((d) => sec(esc(longDate(d.id)), SLOT_ORDER.filter((s) => d.meals[s]).map((s) => { const m = d.meals[s]; const r = R[m.r]; return `<div class="line">${r && m.status !== 'other' ? plate(r.id) : emptyPlate()}
      <div class="grow"><div class="subtle">${SLOTS[s].long}</div><div class="nm">${m.status === 'other' ? esc(m.text || 'Autre chose') : r ? esc(r.name) : 'Mangé'}</div></div></div>`; }).join(''))).join('')
      : '<section class="sec"><p class="empty">Ton journal est vide. Touche « Mangé » sur un repas pour commencer, si tu en as envie.</p></section>'}</div>`);
}

// ---------------- Feuilles ----------------
function swapSheet(date, slot) {
  const current = ctx.plan.days[date]?.[slot];
  let f = 'tout';
  const body = () => {
    let list = suggestionsFor(slot, state.profile, current?.r);
    if (f === 'rapide') list = list.filter((r) => r.time <= 15);
    if (f === 'plaisir') list = list.filter((r) => r.tags.includes('plaisir'));
    if (f === 'batch') list = list.filter((r) => r.batch);
    return `
      <div class="chips" style="margin-bottom:10px">${[['tout', 'Tout'], ['rapide', 'Rapide'], ['plaisir', 'Plaisir'], ['batch', 'Batch']].map(([k, l]) =>
        `<button class="chip ${f === k ? 'on' : ''}" data-a="f" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="list">${list.map((r) => `<button class="list-item" data-a="pick" data-id="${r.id}">${recRow(r)}</button>`).join('')}</div>
      <div class="divider"></div>
      <div class="field"><label for="free">Ou autre chose (restaurant, repas chez des amis…)</label>
        <div class="row"><input id="free" class="input grow" placeholder="Ex. resto avec les copines"><button class="btn small" data-a="free">OK</button></div></div>`;
  };
  const sheet = openSheet({
    title: `Changer : ${SLOTS[slot].long.toLowerCase()}`,
    body,
    actions: {
      f: (el) => { f = el.dataset.v; sheet.update(body); },
      pick: async (el) => {
        ctx.plan.days[date] ||= {};
        ctx.plan.days[date][slot] = { r: el.dataset.id };
        await savePlan(ctx.plan); sheet.close(); toast('Repas remplacé'); app.refresh();
      },
      free: async () => {
        const text = document.getElementById('free').value.trim(); if (!text) return;
        ctx.plan.days[date] ||= {};
        ctx.plan.days[date][slot] = { custom: true, text };
        await savePlan(ctx.plan); sheet.close(); toast('Noté'); app.refresh();
      },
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
        plan.days[pickDay] ||= {}; plan.days[pickDay][pickSlot] = { r: r.id };
        await savePlan(plan); sheet.close(); toast('Ajouté au menu');
      },
    },
  });
}

export default {
  title: 'Nutrition',
  async render(params) {
    ctx.plan = await getWeekPlan(today());
    const [view, id] = params;
    if (view === 'recette') return recipeView(id);
    if (view === 'recettes') return libraryView();
    if (view === 'courses') return shoppingView();
    if (view === 'planb') return planBView();
    if (view === 'journal') return journalView();
    return weekView();
  },
  actions: {
    day(el) { sel = el.dataset.d; app.refresh(); },
    async eat(el) {
      const { d, s } = el.dataset;
      const r = ctx.plan.days[d]?.[s]?.r;
      await updateDay(d, (x) => {
        x.meals = { ...(x.meals || {}) };
        if (x.meals[s]?.status === 'eaten') delete x.meals[s]; else x.meals[s] = { status: 'eaten', r, at: Date.now() };
      });
      app.refresh();
    },
    async other(el) {
      const { d, s } = el.dataset;
      const day = await getDay(d);
      if (day.meals?.[s]?.status === 'other') {
        await updateDay(d, (x) => { delete x.meals[s]; }); app.refresh(); return;
      }
      const sheet = openSheet({
        title: 'Autre chose',
        body: `<p class="muted">Aucun souci, c’est juste pour mémoire.</p>
          <input id="oth" class="input" placeholder="Ex. sandwich, sushi, repas de famille…" autofocus>
          <button class="btn block" style="margin-top:14px" data-a="ok">Noter</button>`,
        actions: {
          ok: async () => {
            const text = document.getElementById('oth').value.trim();
            await updateDay(d, (x) => { x.meals = { ...(x.meals || {}), [s]: { status: 'other', text, at: Date.now() } }; });
            sheet.close(); app.refresh();
          },
        },
      });
    },
    swap(el) { swapSheet(el.dataset.d, el.dataset.s); },
    async regen() { ctx.plan = await regenerateWeekPlan(today()); toast('Nouveaux menus prêts'); app.refresh(); },
    filter(el) { filter = el.dataset.v; app.refresh(); },
    planThis(el) { planThisSheet(el.dataset.id); },
    scope(el) { shopScope = el.dataset.v; app.refresh(); },
    async tick(el) {
      const k = el.dataset.k;
      ctx.plan.shopping ||= { checked: {}, extras: [] };
      ctx.plan.shopping.checked[k] = !ctx.plan.shopping.checked[k];
      await savePlan(ctx.plan); app.refresh();
    },
    async tickExtra(el) {
      const e = ctx.plan.shopping.extras.find((x) => x.id === el.dataset.k);
      if (e) e.checked = !e.checked;
      await savePlan(ctx.plan); app.refresh();
    },
    async addExtra() {
      const input = document.getElementById('extra');
      const name = input.value.trim(); if (!name) return;
      ctx.plan.shopping ||= { checked: {}, extras: [] };
      ctx.plan.shopping.extras.push({ id: uid(), name, checked: false });
      await savePlan(ctx.plan); app.refresh();
    },
    async clearChecked() {
      ctx.plan.shopping = { checked: {}, extras: (ctx.plan.shopping?.extras || []).map((e) => ({ ...e, checked: false })) };
      await savePlan(ctx.plan); app.refresh();
    },
  },
  mount(root) {
    root.querySelectorAll('.shop-item').forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); x.click(); } }));
    const input = root.querySelector('#extra');
    input && input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-a="addExtra"]').click(); } });
  },
};
