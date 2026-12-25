// Générateur de menus hebdomadaires + liste de courses.
// Principes : variété, rapidité en semaine, batch cooking qui crée des restes
// pour les midis suivants, un repas plaisir le week-end. Aucun comptage de calories.
import { RECIPES, R, isAllowed, AISLES } from './recipes.js';
import { weekDays, jsDay, seeded } from '../core/dates.js';

const SLOT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];

function pick(rng, list, used, avoid = new Set()) {
  const fresh = list.filter((r) => !used.has(r.id) && !avoid.has(r.id));
  const pool = fresh.length ? fresh : list.filter((r) => !avoid.has(r.id));
  const final = pool.length ? pool : list;
  return final[Math.floor(rng() * final.length)];
}

export function generateWeekPlan(weekStartKey, profile, settings, salt = '') {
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
    let dinner;
    if (batchDays.includes(wd) && batch.length) dinner = pick(rng, batch, used);
    else if (wd === 6 && pleasure.length) dinner = pick(rng, pleasure, used);
    else dinner = pick(rng, weekend ? meals : quick, used);
    used.add(dinner.id);
    slot.dinner = { r: dinner.id };
    if (dinner.servings > 1) addLeftovers(i, dinner, dinner.servings - 1);

    // Déjeuner (si pas déjà des restes)
    if (!slot.lunch) {
      const pool = weekend ? meals : meals.filter((r) => r.time <= 25);
      const lunch = pick(rng, pool, used, new Set([dinner.id]));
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
      slot.breakfast = { r: b.id }; prevB = b.id;
    }
    if (profile.snacks && snacks.length) {
      const s = pick(rng, snacks, new Set(), new Set(prevS ? [prevS] : []));
      slot.snack = { r: s.id }; prevS = s.id;
    }
  });
  return plan;
}

// Liste de courses : agrège les ingrédients des jours choisis (les restes ne comptent pas)
export function shoppingList(plan, dates) {
  const map = new Map();
  for (const d of dates) {
    const slots = plan.days[d] || {};
    for (const s of SLOT_ORDER) {
      const m = slots[s];
      if (!m || m.leftover || m.custom) continue;
      const rec = R[m.r];
      if (!rec) continue;
      for (const [q, unit, name, aisle] of rec.ingredients) {
        const base = name.replace(/\s*\(.*\)\s*$/, ''); // « banane (bien mûre) » → « banane »
        const k = base.toLowerCase() + '|' + unit;
        const cur = map.get(k) || { key: k, name: base, unit, qty: 0, aisle, recipes: new Set() };
        cur.qty += q || 0;
        cur.recipes.add(rec.name);
        map.set(k, cur);
      }
    }
  }
  const groups = {};
  for (const it of map.values()) {
    (groups[it.aisle] ||= []).push({ ...it, recipes: [...it.recipes] });
  }
  return Object.keys(AISLES)
    .filter((a) => groups[a])
    .map((a) => ({ aisle: a, label: AISLES[a], items: groups[a].sort((x, y) => x.name.localeCompare(y.name, 'fr')) }));
}

export function suggestionsFor(slot, profile, currentId) {
  const ok = (r) => isAllowed(r, profile.dislikes) && r.id !== currentId;
  if (slot === 'breakfast') return RECIPES.filter((r) => r.kind.includes('breakfast') && ok(r));
  if (slot === 'snack') return RECIPES.filter((r) => (r.kind.includes('snack') || r.kind.includes('dessert')) && ok(r));
  return RECIPES.filter((r) => r.kind.includes('meal') && ok(r));
}

export { SLOT_ORDER };
