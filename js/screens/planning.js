// Planning de la semaine, repas à l'extérieur et dépenses alimentaires.
import { state, getWeekPlan, savePlan, saveProfile, getDay, updateDay, allPlans, regenerateWeekPlan } from '../core/state.js';
import { today, addDays, weekDays, weekStart, dayName, dayShort, parse, jsDay, monthName } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet, confirmSheet, bar } from '../core/ui.js';
import { R, SLOTS, MEAL_OF } from '../data/recipes.js';
import { purchases, candidates } from '../core/shopping.js';
import { PLACES, COSTS, placeOf, statusOf, goOut, comeHome, mealSpending } from '../core/meals.js';
import { money, num, fillerFor } from './shopping.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { app } from '../app.js';

let next = false;    // semaine prochaine
let month = null;    // mois affiché dans les dépenses
const ORDER = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'];
const many = (n, one, plur = `${one}s`) => `${n} ${n > 1 ? plur : one}`;
const simple = (plan, slot) => (slot === 'lunch' || slot === 'dinner' ? fillerFor(plan) : () => candidates(slot, state.profile)[0]);
// « Proposer d'autres menus » : on prévient avant, et on peut revenir en arrière
export async function askRegen(k) {
  const ok = await confirmSheet({ title: 'Proposer d’autres menus ?', message: 'Seuls les repas à venir changent. Les jours passés, les repas déjà notés, ceux que tu as choisis et tes repas dehors restent en place.', confirm: 'Proposer d’autres menus' });
  if (!ok) return;
  const { old } = await regenerateWeekPlan(k); app.refresh();
  toast('Nouveaux menus prêts', 'check', old && { label: 'Annuler', run: async () => { await savePlan(old); toast('Anciens menus remis'); app.refresh(); } });
}
export const tag = (m, log) => { const s = statusOf(m, log); return `<span class="tag ${s.tone}">${s.label}</span>`; };
export const mealName = (m) => (R[m?.r] ? R[m.r].name : m?.note || m?.text || 'Libre');

// ---------------- Je mange à l'extérieur ----------------
// Un geste suffit : le lieu est enregistré dès qu'on le touche, le reste est facultatif.
export async function outsideSheet(date, slot, { swap } = {}) {
  const plan = await getWeekPlan(date); const get = () => plan.days[date]?.[slot];
  const save = async () => { await savePlan(plan); app.refresh(); };
  const chips = (ids) => ids.map((k) => `<button class="chip" data-a="place" data-v="${k}" aria-pressed="${placeOf(get()) === k}">${PLACES[k].label}</button>`).join('');
  const body = () => {
    const m = get(); const p = placeOf(m); const planned = R[m?.prev?.r]; const cost = p && PLACES[p].cost;
    return `<p class="muted">${dayName(date)}, ${SLOTS[slot].long.toLowerCase()}${R[m?.r] ? `. Prévu : ${esc(R[m.r].name)}` : ''}.</p>
      <div class="chips wrap">${chips(['crous', 'resto', 'fastfood', 'livraison', 'proches', 'autre'])}</div>
      <div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Ou bien</div><div class="chips wrap">${chips(['maison', 'libre'])}</div>
      ${p ? `<p class="note sage" style="margin-top:var(--sp-4)">${icon('check')}<span>C’est noté. Ta liste de courses s’est adaptée, tes autres repas sont gardés.</span></p>
        ${p === 'libre' ? '' : `<div class="field" style="margin-top:var(--sp-4)"><label for="ou-n">Ce que j’ai mangé (facultatif)</label><input id="ou-n" class="input" autocomplete="off" value="${esc(m.note || '')}"></div>`}
        ${cost ? `<div class="field"><label for="ou-p">Prix payé en € (facultatif)</label><input id="ou-p" class="input" inputmode="decimal" autocomplete="off" value="${m.price == null ? '' : esc(String(m.price).replace('.', ','))}" placeholder="${p === 'crous' && state.profile.crousPrice != null ? `Habituel : ${esc(String(state.profile.crousPrice).replace('.', ','))}` : ''}"></div>` : ''}
        <button class="btn block" data-a="ok">Terminé</button>
        <button class="txt-btn" style="margin-top:var(--sp-3)" data-a="home">${planned ? `Revenir à : ${esc(planned.name)}` : 'Finalement, je mange chez moi'}</button>` : ''}
      ${!p && swap ? '<div class="divider"></div><button class="btn secondary block" data-a="swap">Choisir une autre recette</button>' : ''}`;
  };
  const sheet = openSheet({ title: 'Changer de programme', body, actions: {
    place: async (el) => {
      goOut(plan, date, slot, el.dataset.v, { pin: true }); await updateDay(date, (x) => { if (x.meals?.[slot]) { x.meals = { ...x.meals }; delete x.meals[slot]; } });
      await save(); sheet.update(body);
    },
    ok: async () => {
      const m = get(); const note = document.getElementById('ou-n')?.value.trim() || ''; const raw = document.getElementById('ou-p')?.value.trim() || ''; const price = num(raw);
      if (raw && price == null) { toast('Prix non reconnu', 'alert'); return; }
      const x = { ...m }; delete x.note; delete x.price; if (note) x.note = note; if (price != null) x.price = price; plan.days[date][slot] = x;
      // Noté après coup : le repas entre aussi dans le journal
      if (note && date <= today()) await updateDay(date, (d) => { d.meals = { ...(d.meals || {}), [slot]: { status: 'eaten', text: `${x.text} : ${note}`, at: Date.now() } }; });
      sheet.close(); await save();
    },
    home: async () => {
      comeHome(plan, date, slot, simple(plan, slot)); await updateDay(date, (x) => { if (x.meals?.[slot]) { x.meals = { ...x.meals }; delete x.meals[slot]; } });
      sheet.close(); await save(); toast('Repas remis au menu');
    },
    swap: () => { sheet.close(); swap(date, slot); },
  } });
}

// ---------------- Planning ----------------
const crousDays = (plan, days, slot) => days.filter((d) => placeOf(plan.days[d]?.[slot]) === 'crous').map(jsDay);
const same = (a = [], b = []) => a.length === b.length && a.every((x) => b.includes(x));
export async function planningView() {
  const t = today(); const ref = next ? addDays(t, 7) : t; const days = weekDays(ref); const plan = awake(await getWeekPlan(ref)); const recs = Object.fromEntries(await Promise.all(days.map(async (d) => [d, await getDay(d)])));
  const e = state.profile.eatOut || {}; const L = crousDays(plan, days, 'lunch'); const D = crousDays(plan, days, 'dinner'); const any = L.length + D.length; const habit = (e.lunch || []).length + (e.dinner || []).length; const kept = same(L, e.lunch) && same(D, e.dinner);
  const chips = (s) => days.map((d) => `<button class="chip" data-a="plCrous" data-d="${d}" data-s="${s}" aria-pressed="${placeOf(plan.days[d]?.[s]) === 'crous'}" ${d < t ? 'disabled style="opacity:.45"' : ''} aria-label="${dayName(d)}, ${SLOTS[s].long.toLowerCase()} au CROUS">${dayShort(d)}</button>`).join('');
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Planning', sub: 'Il s’adapte à ta semaine. Touche un repas pour le changer.' }), `
    <section class="sec"><div class="segmented" style="max-width:480px"><button data-a="plWeek" data-v="0" aria-pressed="${!next}">Cette semaine</button><button data-a="plWeek" data-v="1" aria-pressed="${next}">Semaine prochaine</button></div></section>
    ${sec('Je mange au CROUS', `<div class="label" style="margin-bottom:var(--sp-2)">Le midi</div><div class="chips wrap" style="margin-bottom:var(--sp-4)">${chips('lunch')}</div><div class="label" style="margin-bottom:var(--sp-2)">Le soir</div><div class="chips wrap">${chips('dinner')}</div>
      ${kept && habit ? '<p class="hint" style="margin-top:var(--sp-3)">Repris chaque semaine. Tu peux changer un jour sans perdre cette habitude.</p><button class="txt-btn" data-a="plForget">Ne plus reprendre</button>'
        : any ? '<button class="txt-btn" style="margin-top:var(--sp-2)" data-a="plKeep">Reprendre ces jours chaque semaine</button>' : habit ? '<button class="txt-btn" style="margin-top:var(--sp-2)" data-a="plForget">Oublier mes jours habituels</button>' : ''}`)}
    <div class="shop-cols">${days.map((d) => sec(`${dayName(d)} ${parse(d).getDate()}${d === t ? ', aujourd’hui' : ''}${paused('menus', d) ? ', en pause' : ''}`, ORDER.map((s) => { const m = plan.days[d]?.[s]; const log = recs[d].meals?.[s]; if (!m && !log && (MEAL_OF[s] || s === 'breakfast' ? MEAL_OF[s] || !state.profile.breakfast : s === 'snack' && !state.profile.snacks)) return '';
      return `<button class="line pl-line" data-a="${MEAL_OF[s] ? 'dessert' : 'outside'}" data-d="${d}" data-s="${s}">${R[m?.r] ? plate(m.r) : emptyPlate()}<span class="grow"><span class="subtle">${SLOTS[s].label}</span><span class="nm">${esc(log?.status === 'other' ? log.text || 'Autre chose' : mealName(m) === statusOf(m, log).label ? 'Rien à préparer' : mealName(m))}</span></span>${tag(m, log)}</button>`; }).join(''))).join('')}</div>
    <section class="sec"><div class="row wrap" style="gap:var(--sp-1) var(--sp-4)"><a class="txt-btn" href="#/nutrition/courses">Ma liste de courses${icon('right')}</a><a class="txt-btn" href="#/reglages/pause">Je pars quelques jours${icon('right')}</a><a class="txt-btn" href="#/nutrition/depenses">Mes dépenses${icon('right')}</a></div></section>`);
}

// ---------------- Dépenses ----------------
export async function spendingView() {
  const t = today(); month ||= t.slice(0, 7); const from = `${month}-01`; const to = addDays(`${addDays(from, 31).slice(0, 7)}-01`, -1); const plans = await allPlans();
  const shop = plans.flatMap(purchases).filter((r) => r.date >= from && r.date <= to); const s = mealSpending(plans, from, to, t, state.profile.crousPrice ?? null);
  const rows = [{ label: 'Courses alimentaires', total: shop.reduce((a, r) => a + (r.price || 0), 0), sub: shop.length ? `${many(shop.length, 'produit coché', 'produits cochés')}${shop.some((r) => r.est && r.price != null) ? ', prix en partie estimés' : ''}` : 'Rien de coché', unpriced: shop.filter((r) => r.price == null).length },
    ...Object.entries(COSTS).filter(([k]) => k !== 'autre' || s.autre.total).map(([k, label]) => ({ label, total: s[k].total, sub: s[k].count ? many(s[k].count, 'repas', 'repas') : 'Aucun', unpriced: s[k].unpriced }))];
  const total = rows.reduce((a, r) => a + r.total, 0); const goal = state.profile.foodBudget;
  return page(banner({ tone: 'butter', back: 'nutrition', title: 'Mes dépenses', sub: 'Facultatif, juste pour y voir clair.' }), `<div class="narrow">
    <section class="sec"><div class="row between"><button class="icon-btn ghost" data-a="spMonth" data-d="-1" aria-label="Mois précédent">${icon('left')}</button><h2>${monthName(month)}</h2><button class="icon-btn ghost" data-a="spMonth" data-d="1" ${month >= t.slice(0, 7) ? 'disabled style="opacity:.3"' : ''} aria-label="Mois suivant">${icon('right')}</button></div>
      <div style="margin-top:var(--sp-3)">${rows.map((r) => `<div class="line"><div class="grow"><div class="nm">${r.label}</div><div class="subtle">${r.sub}${r.unpriced ? `, ${r.unpriced} sans prix` : ''}</div></div><b class="num">${money(r.total)}</b></div>`).join('')}</div></section>
    ${sec('Tout compris', `<div class="row between" style="margin-bottom:var(--sp-3)"><span class="muted">${goal ? `Repère : ${money(goal)} par mois` : 'Total du mois'}</span><b class="num" style="font-size:var(--fs-title)">${money(total)}</b></div>${goal ? `${bar(total / goal)}<p class="hint" style="margin-top:var(--sp-2)">${total <= goal ? `Il reste ${money(goal - total)}.` : `${money(total - goal)} au-dessus du repère. Les mois ne se ressemblent pas, tu peux l’ajuster.`}</p>` : ''}
      <div class="input-row" style="margin-top:var(--sp-4)"><div class="field"><label for="sp-g">Budget global par mois (€)</label><input id="sp-g" class="input" inputmode="decimal" placeholder="Facultatif" data-c="spMoney" data-k="foodBudget" value="${goal ? esc(String(goal).replace('.', ',')) : ''}"></div>
      <div class="field"><label for="sp-c">Prix habituel au CROUS (€)</label><input id="sp-c" class="input" inputmode="decimal" placeholder="Facultatif" data-c="spMoney" data-k="crousPrice" value="${state.profile.crousPrice == null ? '' : esc(String(state.profile.crousPrice).replace('.', ','))}"></div></div>
      <p class="hint">Le budget courses reste à part : les repas au CROUS, au restaurant ou commandés n’y entrent jamais. Pour noter le prix d’un repas, touche-le dans le planning.</p><a class="txt-btn" href="#/nutrition/planning">Ouvrir le planning${icon('right')}</a>`)}</div>`);
}

export const planningActions = {
  plWeek(el) { next = el.dataset.v === '1'; app.refresh(); },
  async plCrous(el) {
    const { d, s } = el.dataset; const plan = await getWeekPlan(d);
    if (placeOf(plan.days[d]?.[s]) === 'crous') comeHome(plan, d, s, simple(plan, s)); else goOut(plan, d, s, 'crous', { pin: true });
    await savePlan(plan); app.refresh();
  },
  async plKeep() {
    const days = weekDays(next ? addDays(today(), 7) : today()); const plan = await getWeekPlan(days[0]); const eatOut = { lunch: crousDays(plan, days, 'lunch'), dinner: crousDays(plan, days, 'dinner') };
    await saveProfile({ eatOut });
    // Les semaines suivantes déjà préparées en profitent aussi, sans toucher aux repas notés à la main
    for (const p of (await allPlans()).filter((x) => x.id > weekStart(days[0]))) { for (const d of weekDays(p.id)) for (const s of ['lunch', 'dinner']) if (eatOut[s].includes(jsDay(d)) && !p.days[d]?.[s]?.custom) goOut(p, d, s, 'crous'); await savePlan(p); }
    toast('Repris chaque semaine'); app.refresh();
  },
  async plForget() { await saveProfile({ eatOut: { lunch: [], dinner: [] } }); toast('Les prochaines semaines repartent sans CROUS'); app.refresh(); },
  spMonth(el) { month = addDays(`${month}-15`, Number(el.dataset.d) * 30).slice(0, 7); app.refresh(); },
};
export const planningChanges = {
  async spMoney(el) { const v = num(el.value); if (el.value.trim() && v == null) { toast('Montant non reconnu', 'alert'); return; } await saveProfile({ [el.dataset.k]: el.dataset.k === 'foodBudget' ? v || null : v }); app.refresh(); },
};
