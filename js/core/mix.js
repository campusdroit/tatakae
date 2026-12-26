// Équilibre d'une semaine de menus : ce qui revient trop souvent est écarté, jamais imposé.
// Repères souples pour les menus proposés d'office ; à la main, tout reste possible.
import { traits } from './library.js';
import { diffDays } from './dates.js';
import { isAsian } from '../data/cuisines.js';

// Budget courses ramené à une semaine et à une personne : 'petit' | 'moyen' | 'large'
export function budgetLevel(profile) {
  const b = profile.budget; const mode = b?.mode || 'month'; let w = null;
  if (mode === 'week') w = b?.week; else if (mode === 'month') w = b?.month ? b.month / 4.35 : null; else if (b?.custom?.amount && b.custom.from && b.custom.to) w = (b.custom.amount * 7) / Math.max(1, diffDays(b.custom.from, b.custom.to) + 1);
  if (!w) return 'moyen'; const per = w / Math.max(1, profile.people || 1);
  return per < 28 ? 'petit' : per <= 50 ? 'moyen' : 'large';
}
// Plats cuisinés dans la semaine, au plus. Viande en vraie portion : une semaine sur deux, sauf budget large.
export function limits(level, weekStart) {
  const odd = Math.round(diffDays('2026-01-05', weekStart) / 7) % 2 !== 0;
  return { meat: level === 'large' ? 2 : odd ? 1 : 0, deli: level === 'large' ? 3 : 2, trip: level === 'large' ? 2 : 1, cuisine: 2 };
}
const count = (list, k) => list.filter((r) => (k === 'cuisine' ? isAsian(r) : k === 'deli' ? traits(r).deli && !traits(r).meat : traits(r)[k])).length;
export const over = (list, lim) => Object.keys(lim).reduce((s, k) => s + Math.max(0, count(list, k) - lim[k]), 0);
// Les plats qui restent dans les repères ; s'il n'en reste aucun, tous conviennent
export function balanced(pool, cooked, lim) { const base = over(cooked, lim); const ok = pool.filter((r) => over([...cooked, r], lim) <= base); return ok.length ? ok : pool; }
