// « Comme hier » (27/12/2026) : reprendre un repas déjà noté, avec les valeurs notées ce jour-là.
// Rien de déjà noté n'est remplacé, les menus et les courses ne bougent pas, et tout s'annule d'un geste.
import { slotIntake, where, SLOTS_ALL, KEYS } from './intake.js';
import { DESSERT_OF, R } from '../data/recipes.js';
import { addDays } from './dates.js';

const SPAN = 14;
export const free = (day, slot) => !slotIntake(day, slot).items.length && !day.meals?.[slot]?.status && !day.meals?.[DESSERT_OF[slot]]?.status;
// Le dernier jour, dans les deux semaines d'avant, où ce repas a été noté avec un contenu
export function lastTime(days, date, slot) {
  const from = addDays(date, -SPAN);
  const d = days.filter((x) => x.id < date && x.id >= from && slotIntake(x, slot).items.some((i) => !i.dessert)).sort((a, b) => b.id.localeCompare(a.id))[0];
  return d ? { date: d.id, names: slotIntake(d, slot).items.map((i) => i.name) } : null;
}
const round = (n) => ({ ...Object.fromEntries(KEYS.map((k) => [k, Math.round((n[k] || 0) * 100) / 100])), ...(n.part?.length ? { part: [...n.part] } : {}) });
const portion = (k) => (k === 1 ? '1 portion' : `${String(k).replace('.', ',')} portion${k >= 2 ? 's' : ''}`);
// Ajoute dans `day` ce qui a été noté dans `src` pour ces repas ; rend ce qui permet d'annuler
export function repeat(day, src, slots, { uid, planned = () => false, now = Date.now() }) {
  const undo = { ids: [], meals: [] };
  for (const slot of slots) {
    if (!free(day, slot)) continue; const items = slotIntake(src, slot).items; if (!items.length) continue; let sized = false;
    for (const x of items) {
      if (x.size) { day.meals = { ...(day.meals || {}), [slot]: { status: 'other', text: x.name, size: x.size, at: now } }; undo.meals.push(slot); sized = true; continue; }
      const { err, meal, id, at, slot: s, dessert, ...e } = x; const keep = meal ? { [R[x.r]?.dish ? 'd' : 'r']: x.r, name: x.name, k: x.k, how: 'std', label: portion(x.k), n: round(x.n), fv: Math.round(x.fv || 0) } : { ...e, n: { ...e.n } };
      const y = { ...keep, ...where(dessert ? DESSERT_OF[slot] : slot), id: uid(), at: now }; day.food = [...(day.food || []), y]; undo.ids.push(y.id);
    }
    // Un autre plat était prévu : le repas est noté « autre chose », le menu reste tel quel
    if (!sized && planned(slot)) { day.meals = { ...(day.meals || {}), [slot]: { status: 'other', text: items.find((x) => !x.dessert)?.name || 'Autre chose', again: true, at: now } }; undo.meals.push(slot); }
  }
  return undo;
}
export function cancel(day, undo) { const gone = new Set(undo.ids); day.food = (day.food || []).filter((x) => !gone.has(x.id)); for (const s of undo.meals) if (day.meals) delete day.meals[s]; }
export const daySlots = (day, src) => SLOTS_ALL.filter((s) => free(day, s) && slotIntake(src, s).items.length);
