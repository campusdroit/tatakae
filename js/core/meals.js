// Repas hors du planning cuisiné : CROUS, restaurant, commande… et statuts du planning.
// Un tel repas reste dans les menus : { custom, place, text, note?, price?, prev? }.
// `prev` garde la recette prévue, pour pouvoir revenir en arrière d'un geste.
import { R, DESSERT_OF } from '../data/recipes.js';
import { sourceOf, leftoversOf, setMeal } from './shopping.js';
import { paused } from './pause.js';

// status : mot affiché dans le planning · cost : catégorie de dépense
export const PLACES = {
  crous: { label: 'Au CROUS', status: 'Au CROUS', cost: 'crous', tone: 'sky' },
  resto: { label: 'Restaurant', status: 'À l’extérieur', cost: 'resto', tone: 'sun' },
  fastfood: { label: 'Fast-food', status: 'À l’extérieur', cost: 'resto', tone: 'sun' },
  livraison: { label: 'Commande à domicile', status: 'Commandé', cost: 'livraison', tone: 'coral' },
  proches: { label: 'Chez des proches', status: 'À l’extérieur', cost: 'autre', tone: 'sun' },
  autre: { label: 'Autre repas à l’extérieur', status: 'À l’extérieur', cost: 'autre', tone: 'sun' },
  maison: { label: 'Autre chose à la maison', status: 'Autre chose', cost: null, tone: '' },
  libre: { label: 'Repas libre', status: 'Libre', cost: null, tone: '' },
};
export const COSTS = { crous: 'Repas au CROUS', resto: 'Restaurants et fast-foods', livraison: 'Commandes à domicile', autre: 'Autres repas à l’extérieur' };

// Repas notés avant l'arrivée des lieux : on devine à partir du texte
export function placeOf(m) {
  if (!m?.custom) return null;
  if (PLACES[m.place]) return m.place;
  const t = String(m.text || '').toLowerCase();
  return /crous|universitaire|resto u/.test(t) ? 'crous' : /proches|famille|amis/.test(t) ? 'proches' : /^resto|restaurant/.test(t) ? 'resto' : 'autre';
}
export function statusOf(m, log) {
  if (log?.status === 'eaten') return { key: 'eaten', label: 'Déjà mangé', tone: 'sage' };
  if (log?.status === 'other') return { key: 'other', label: 'Autre chose', tone: '' };
  const p = placeOf(m); if (p) return { key: p, label: PLACES[p].status, tone: PLACES[p].tone };
  if (!m?.r || !R[m.r]) return { key: 'none', label: 'Non planifié', tone: '' };
  return m.leftover ? { key: 'leftover', label: 'Restes', tone: 'sage' } : { key: 'cook', label: 'À cuisiner', tone: 'sage' };
}

// Menus en pause : un repas prérempli est mis en veille. Ce que la personne choisit elle-même (pin) reste.
const asleep = (d, m) => !!m && paused('menus', d) && !m.pin && !(m.custom && placeOf(m) !== 'crous');
// Les menus tels qu'ils s'appliquent vraiment, sans toucher au plan enregistré : jours en pause vidés,
// et un plat dont la cuisson tombait pendant la pause est cuisiné au premier repas qui en dépend.
export function awake(plan) {
  if (!Object.keys(plan.days).some((d) => paused('menus', d))) return plan;
  const out = { ...plan, days: JSON.parse(JSON.stringify(plan.days)) };
  for (const [d, day] of Object.entries(plan.days)) for (const [s, m] of Object.entries(day)) {
    const off = asleep(d, m); if (off) delete out.days[d][s];
    if (!m?.r || m.leftover || m.custom || (s !== 'lunch' && s !== 'dinner')) continue;
    const all = leftoversOf(plan, d, s); const left = all.filter(([x, y]) => !asleep(x, plan.days[x][y]));
    if (off && left.length) out.days[left[0][0]][left[0][1]] = { r: m.r, n: left.length, from: `${d}|${s}` };
    else if (!off && !m.p && left.length < all.length) out.days[d][s] = { ...m, n: Math.max(1, portions(m) - (all.length - left.length)) };
  }
  return out;
}

const portions = (m) => m.n || R[m.r]?.servings || 1; // un plat personnel a pu être supprimé

// Menu enregistré quand une recette donnait plus de portions : si des restes sont prévus, on cuisine de quoi les tenir
export function keepPortions(plan) {
  for (const [d, day] of Object.entries(plan.days)) for (const s of ['lunch', 'dinner']) {
    const m = day[s]; if (!R[m?.r] || m.leftover || m.p || m.n) continue;
    const need = 1 + leftoversOf(plan, d, s).length; if (need > R[m.r].servings) m.n = need;
  }
  return plan;
}

// « Je mange à l'extérieur » : les autres repas ne bougent pas.
export function goOut(plan, date, slot, place, extra = {}) {
  plan.days[date] ||= {}; const old = plan.days[date][slot];
  if (old?.custom) { const { out, ...rest } = old; plan.days[date][slot] = { ...rest, place, text: PLACES[place].label, ...extra }; return; }
  const meal = { custom: true, place, text: PLACES[place].label, ...(old?.r ? { prev: old } : {}), ...extra };
  if (old?.leftover) { // une portion de moins à cuisiner
    const s = sourceOf(plan, date, slot); const m = s && plan.days[s.date][s.slot]; if (m && !m.p) m.n = Math.max(1, portions(m) - 1);
  } else if (old?.r && !old.p) { // plat à restes : la cuisson passe au premier repas qui en dépend
    const left = leftoversOf(plan, date, slot); const first = left[0];
    if (first) plan.days[first[0]][first[1]] = { r: old.r, n: left.length, from: `${date}|${slot}` };
  }
  // Le dessert prévu à la maison attend avec le repas : il revient si la personne rentre manger
  const z = DESSERT_OF[slot]; if (place !== 'maison' && plan.days[date][z]) { meal.prevDessert = plan.days[date][z]; delete plan.days[date][z]; }
  plan.days[date][slot] = meal;
}

// « Finalement, je mange chez moi » : remet la recette prévue, sinon un repas simple
export function comeHome(plan, date, slot, filler) {
  const m = plan.days[date]?.[slot]; if (!m?.custom) return;
  const { prev, prevDessert } = m; delete plan.days[date][slot]; const z = DESSERT_OF[slot]; if (prevDessert && !plan.days[date][z]) plan.days[date][z] = prevDessert;
  if (!prev?.r || !R[prev.r]) { const r = filler?.(); if (r) setMeal(plan, date, slot, { r: r.id }); return; }
  plan.days[date][slot] = { ...prev };
  if (prev.leftover) {
    const s = sourceOf(plan, date, slot); const src = s && plan.days[s.date][s.slot];
    if (!src) plan.days[date][slot] = { r: prev.r, n: 1 }; // le plat d'origine n'est plus au menu
    else if (src.n) { src.n += 1; if (src.n >= R[src.r].servings) delete src.n; }
    return;
  }
  for (const day of Object.values(plan.days)) for (const s of ['lunch', 'dinner']) if (day[s]?.from === `${date}|${slot}` && day[s].r === prev.r) day[s] = { r: prev.r, leftover: true };
}

// Dépenses d'une période : les courses (achats cochés) et les repas dehors, jamais mélangés.
// Seuls les repas passés ou du jour comptent ; `crousPrice` sert si le prix n'est pas noté.
export function mealSpending(plans, from, to, today, crousPrice) {
  const out = Object.fromEntries(Object.keys(COSTS).map((k) => [k, { total: 0, count: 0, unpriced: 0 }]));
  for (const p of plans) for (const [d, day] of Object.entries(p.days || {})) if (d >= from && d <= to && d <= today) for (const m of Object.values(day)) {
    const place = placeOf(m); const c = place && out[PLACES[place].cost]; if (!c) continue;
    if (place === 'crous' && m.price == null && asleep(d, m)) continue; // CROUS habituel, prérempli : pas pendant une pause
    const price = m.price ?? (place === 'crous' ? crousPrice : null);
    c.count++; if (price == null) c.unpriced++; else c.total += price;
  }
  return out;
}
