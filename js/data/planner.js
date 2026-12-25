// Générateur de menus hebdomadaires. La liste de courses est dans js/core/shopping.js.
// Principes : variété, rapidité en semaine, batch cooking qui crée des restes
// pour les midis suivants, un repas plaisir le week-end. Avec un repère énergétique, on choisit
// parmi plusieurs semaines complètes celle qui s'en approche le plus : jamais de portion réduite.
import { RECIPES, isAllowed } from './recipes.js';
import { weekDays, jsDay, seeded } from '../core/dates.js';
import { planGap } from '../core/intake.js';

const SLOT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];

function pick(rng, list, used, avoid = new Set()) {
  const fresh = list.filter((r) => !used.has(r.id) && !avoid.has(r.id));
  const pool = fresh.length ? fresh : list.filter((r) => !avoid.has(r.id));
  const final = pool.length ? pool : list;
  return final[Math.floor(rng() * final.length)];
}

// `old` : menus remplacés ; les repas au CROUS ou à l'extérieur y sont gardés
export function generateWeekPlan(weekStartKey, profile, settings, salt = '', old = null) {
  const rng = seeded('elan-' + weekStartKey + '-' + (profile.dislikes || []).join(',') + salt);
  const ok = (r) => isAllowed(r, profile.dislikes);
  const meals = RECIPES.filter((r) => r.kind.includes('meal') && ok(r));
  const batch = meals.filter((r) => r.servings > 1 && r.batch);
  const quick = meals.filter((r) => r.servings === 1);
  const pleasure = meals.filter((r) => r.tags.includes('plaisir'));
  const breakfasts = RECIPES.filter((r) => r.kind.includes('breakfast') && ok(r));
  const snacks = RECIPES.filter((r) => (r.kind.includes('snack') || r.kind.includes('dessert')) && ok(r));
  const batchDays = settings.menuBatchDays || [1, 4];

  const days = weekDays(weekStartKey);
  const plan = { id: weekStartKey, days: {}, generatedAt: Date.now() };
  days.forEach((d) => { plan.days[d] = {}; });
  const used = new Set();
  // Repas pris ailleurs (restaurant universitaire…) : rien à cuisiner ni à acheter
  days.forEach((d) => { for (const s of SLOT_ORDER) {
    const m = old?.days?.[d]?.[s];
    if (m?.custom) { plan.days[d][s] = { ...m }; delete plan.days[d][s].prev; } else if (!old && profile.eatOut?.[s]?.includes(jsDay(d))) plan.days[d][s] = { custom: true, place: 'crous', text: 'Au CROUS' };
  } });

  const addLeftovers = (fromIdx, recipe, count) => {
    let left = count;
    for (let j = fromIdx + 1; j < days.length && left > 0 && j <= fromIdx + 2; j++) {
      const slot = plan.days[days[j]];
      if (!slot.lunch) { slot.lunch = { r: recipe.id, leftover: true }; left--; }
    }
  };

  days.forEach((d, i) => {
    const slot = plan.days[d];
    const wd = jsDay(d);
    const weekend = wd === 6 || wd === 0;

    // Dîner
    let dinner = null;
    if (slot.dinner) dinner = null;
    else if (batchDays.includes(wd) && batch.length) dinner = pick(rng, batch, used);
    else if (wd === 6 && pleasure.length) dinner = pick(rng, pleasure, used);
    else dinner = pick(rng, weekend ? meals : quick, used);
    if (dinner) {
      used.add(dinner.id);
      slot.dinner = { r: dinner.id };
      if (dinner.servings > 1) addLeftovers(i, dinner, dinner.servings - 1);
    }

    // Déjeuner (si pas déjà des restes)
    if (!slot.lunch) {
      const pool = weekend ? meals : meals.filter((r) => r.time <= 25);
      const lunch = pick(rng, pool, used, new Set(dinner ? [dinner.id] : []));
      used.add(lunch.id);
      slot.lunch = { r: lunch.id };
      if (lunch.servings > 1) addLeftovers(i, lunch, lunch.servings - 1);
    }
  });

  // Petits-déjeuners et collations (facultatifs)
  let prevB = null; let prevS = null;
  days.forEach((d) => {
    const slot = plan.days[d];
    if (profile.breakfast && breakfasts.length) {
      const b = pick(rng, breakfasts, new Set(), new Set(prevB ? [prevB] : []));
      slot.breakfast ||= { r: b.id }; prevB = b.id;
    }
    if (profile.snacks && snacks.length) {
      const s = pick(rng, snacks, new Set(), new Set(prevS ? [prevS] : []));
      slot.snack ||= { r: s.id }; prevS = s.id;
    }
  });
  return plan;
}

export function adaptedWeekPlan(ws, profile, settings, salt = '', old = null, target = null) {
  let best = generateWeekPlan(ws, profile, settings, salt, old); if (!target) return best;
  const gap = (p) => Object.values(p.days).reduce((s, d) => s + planGap(d, target), 0); let g = gap(best);
  for (let i = 1; i < 30; i++) { const p = generateWeekPlan(ws, profile, settings, `${salt}#${i}`, old); const x = gap(p); if (x < g) { best = p; g = x; } }
  return best;
}

export function suggestionsFor(slot, profile, currentId) {
  const ok = (r) => isAllowed(r, profile.dislikes) && r.id !== currentId;
  if (slot === 'breakfast') return RECIPES.filter((r) => r.kind.includes('breakfast') && ok(r));
  if (slot === 'snack') return RECIPES.filter((r) => (r.kind.includes('snack') || r.kind.includes('dessert')) && ok(r));
  return RECIPES.filter((r) => r.kind.includes('meal') && ok(r));
}

export { SLOT_ORDER };
