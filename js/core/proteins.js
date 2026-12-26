// Contrôle « protéines » : besoin, apport, écart, puis aliments ordinaires et leur prix daté. Aucun produit n'est recommandé d'office.
import { ING } from '../data/ingredients.js';
import { CIQUAL } from '../data/ciqual.js';
import { LABELS } from '../data/labels.js';
import { tableId, baseQty } from './intake.js';
import { priceOf } from './shopping.js';

// Portion courante, en grammes mangeables (poids sec pour les lentilles)
export const FOODS = [['oeuf', 100, '2 œufs'], ['lentilles', 60, '60 g de lentilles sèches'], ['fromage-blanc', 200, '200 g de fromage blanc'], ['skyr', 150, '150 g de skyr'], ['thon', 100, '1 boîte de thon'], ['sardines', 95, '1 boîte de sardines'], ['poulet', 120, '120 g de poulet cru'], ['dinde', 120, '120 g de dinde crue'], ['tofu', 100, '100 g de tofu'], ['pois-chiches', 125, 'une demi-boîte de pois chiches'], ['lait', 250, 'un grand verre de lait']];
export function foods(cx, avoid = () => false) {
  return FOODS.filter(([k]) => !avoid(k, ING[k].n)).map(([k, g, label]) => {
    const v = CIQUAL[tableId(k)] || LABELS[k]; if (!v) return null; const prot = (v[1] * g) / 100; const p = priceOf(k, cx.store, cx); const cost = p ? p.per * baseQty(k, g) : null;
    return { k, label, prot, kcal: (v[0] * g) / 100, cost, per20: cost == null ? null : (cost / prot) * 20, date: p?.date || null, src: p?.src || null };
  }).filter(Boolean);
}
// avg : moyenne notée ou prévue ; lift : séances de renforcement par semaine
export function verdict({ need, avg, lift = 0 }) {
  if (!need) return { k: 'pro' }; if (avg == null) return { k: 'unknown' };
  const gap = Math.max(0, need[0] - avg); if (gap < 5) return { k: 'ok', gap: 0 };
  return { k: gap <= 25 ? 'food' : 'big', gap: Math.round(gap), powder: gap > 15 && lift >= 1 };
}
// Coût réel d'un produit d'après ce que la personne lit sur l'étiquette. null si c'est incohérent.
export function costOf({ price, weight, portion, prot }) {
  if (![price, weight, portion, prot].every((x) => Number.isFinite(x) && x > 0) || portion > weight || prot > portion) return null;
  const n = weight / portion; const unit = price / n; return { portions: n, unit, per20: (unit / prot) * 20, share: (prot / portion) * 100 };
}
