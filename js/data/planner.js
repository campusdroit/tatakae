// Générateur de menus hebdomadaires. La liste de courses est dans js/core/shopping.js.
// Principes : variété, rapidité en semaine, batch cooking qui crée des restes
// pour les midis suivants, un repas plaisir le week-end. Avec un repère énergétique, on choisit
// parmi plusieurs semaines complètes celle qui s'en approche le plus : jamais de portion réduite.
import { RECIPES, R, isFor, inSeason, autoBreakfasts, DESSERT_OF, MEAL_OF } from './recipes.js';
import { weekDays, jsDay, seeded, today } from '../core/dates.js';
import { planGap } from '../core/intake.js';
import { sourceOf } from '../core/shopping.js';
import { limits, budgetLevel, balanced } from '../core/mix.js';

const SLOT_ORDER = ['breakfast', 'lunch', 'lunchDessert', 'dinner', 'dinnerDessert', 'snack'];

function pick(rng, list, used, avoid = new Set()) {
  const fresh = list.filter((r) => !used.has(r.id) && !avoid.has(r.id));
  const pool = fresh.length ? fresh : list.filter((r) => !avoid.has(r.id));
  const final = pool.length ? pool : list;
  return final[Math.floor(rng() * final.length)];
}

// Ce qu'un nouveau tirage ne touche jamais : les jours passés, les repas déjà notés, ceux
// choisis à la main (`pin`), et les restes des plats gardés (ils seront vraiment cuisinés).
export function keptMeals(old, today, logged = () => false) {
  const keep = { before: today, has: new Set() };
  const each = (fn) => Object.keys(old.days).sort().forEach((d) => SLOT_ORDER.forEach((s) => old.days[d][s] && fn(d, s, old.days[d][s])));
  each((d, s, m) => {
    if (d >= today && !m.pin && !logged(d, s)) return;
    keep.has.add(`${d}|${s}`);
    // Un reste gardé a besoin de son plat, et un plat gardé de ses restes
    const src = m.leftover ? sourceOf(old, d, s) : null; if (src) keep.has.add(`${src.date}|${src.slot}`);
  });
  each((d, s, m) => { const src = m.leftover && sourceOf(old, d, s); if (src && keep.has.has(`${src.date}|${src.slot}`)) keep.has.add(`${d}|${s}`); });
  return keep;
}

// `old` : menus remplacés ; les repas au CROUS ou à l'extérieur y sont gardés, comme ceux de `keep`
export function generateWeekPlan(weekStartKey, profile, settings, salt = '', old = null, keep = null) {
  const rng = seeded('elan-' + weekStartKey + '-' + (profile.dislikes || []).join(',') + salt);
  const ok = (r) => r.solo !== false && isFor(r, profile); // un gros gâteau ne se place pas tout seul
  const meals = RECIPES.filter((r) => r.kind.includes('meal') && ok(r) && inSeason(r, weekStartKey));
  const batch = meals.filter((r) => r.servings > 1 && r.batch);
  const solo = meals.filter((r) => r.servings === 1); const quick = solo.length ? solo : meals;
  const pleasure = meals.filter((r) => r.tags.includes('plaisir'));
  const breakfasts = autoBreakfasts(profile, RECIPES.filter((r) => r.kind.includes('breakfast') && ok(r)));
  const snacks = RECIPES.filter((r) => r.kind.includes('snack') && ok(r) && inSeason(r, weekStartKey));
  const desserts = RECIPES.filter((r) => r.kind.includes('dessert') && r.servings === 1 && ok(r) && inSeason(r, weekStartKey)); const plain = desserts.filter((r) => r.time <= 5);
  const batchDays = settings.menuBatchDays || [1, 4];

  const days = weekDays(weekStartKey);
  const plan = { id: weekStartKey, days: {}, generatedAt: Date.now() };
  days.forEach((d) => { plan.days[d] = {}; });
  const used = new Set(); const lim = limits(budgetLevel(profile), weekStartKey);
  const cooked = () => days.flatMap((d) => ['lunch', 'dinner'].map((s) => plan.days[d][s])).filter((m) => m?.r && !m.leftover && R[m.r] && !R[m.r].dish).map((m) => R[m.r]);
  const some = (pool, avoid) => pick(rng, balanced(pool, cooked(), lim), used, avoid);
  // Repas pris ailleurs (restaurant universitaire…) : rien à cuisiner ni à acheter
  days.forEach((d) => { for (const s of SLOT_ORDER) {
    const m = old?.days?.[d]?.[s];
    if (m && keep?.has.has(`${d}|${s}`)) { plan.days[d][s] = { ...m }; if (R[m.r]) used.add(m.r); } else if (m?.custom) { plan.days[d][s] = { ...m }; delete plan.days[d][s].prev; delete plan.days[d][s].prevDessert; } else if (!old && profile.eatOut?.[s]?.includes(jsDay(d))) plan.days[d][s] = { custom: true, place: 'crous', text: 'Au CROUS' };
  } });

  const addLeftovers = (fromIdx, recipe, count) => {
    let left = count;
    for (let j = fromIdx + 1; j < days.length && left > 0 && j <= fromIdx + 2; j++) {
      const slot = plan.days[days[j]];
      if (!slot.lunch) { slot.lunch = { r: recipe.id, leftover: true }; left--; }
    }
  };

  days.forEach((d, i) => {
    if (keep && d < keep.before) return; // un jour passé ne se réécrit pas
    const slot = plan.days[d];
    const wd = jsDay(d);
    const weekend = wd === 6 || wd === 0;

    // Dîner
    let dinner = null;
    if (slot.dinner) dinner = null;
    else if (batchDays.includes(wd) && batch.length) dinner = some(batch);
    else if (wd === 6 && pleasure.length) dinner = some(pleasure);
    else dinner = some(weekend ? meals : quick);
    if (dinner) {
      used.add(dinner.id);
      slot.dinner = { r: dinner.id };
      if (dinner.servings > 1) addLeftovers(i, dinner, dinner.servings - 1);
    }

    // Déjeuner (si pas déjà des restes)
    if (!slot.lunch) {
      const fast = meals.filter((r) => r.time <= 25); const pool = weekend || !fast.length ? meals : fast;
      if (!pool.length) return; // aucune recette faisable avec ce matériel : rien n'est inventé
      const lunch = some(pool, new Set(dinner ? [dinner.id] : []));
      used.add(lunch.id);
      slot.lunch = { r: lunch.id };
      if (lunch.servings > 1) addLeftovers(i, lunch, lunch.servings - 1);
    }
  });

  // Petits-déjeuners, collations et desserts (facultatifs)
  let prevB = null; let prevS = null; let prevD = [];
  days.forEach((d) => {
    if (keep && d < keep.before) return;
    const slot = plan.days[d];
    if (profile.breakfast && breakfasts.length) {
      const b = pick(rng, breakfasts, new Set(), new Set(prevB ? [prevB] : []));
      slot.breakfast ||= { r: b.id }; prevB = b.id;
    }
    if (profile.snacks && snacks.length) {
      const s = pick(rng, snacks, new Set(), new Set(prevS ? [prevS] : []));
      slot.snack ||= { r: s.id }; prevS = s.id;
    }
    // Le plus souvent très simple ; un peu de cuisine de temps en temps. Jamais seul, sans repas cuisiné à la maison.
    if (profile.desserts && desserts.length) for (const [meal, z] of Object.entries(DESSERT_OF)) if (R[slot[meal]?.r]) {
      const s = pick(rng, plain.length && rng() < 0.8 ? plain : desserts, new Set(prevD), new Set(slot.snack ? [slot.snack.r] : []));
      slot[z] ||= { r: s.id }; prevD = [...prevD, s.id].slice(-4);
    }
  });
  return plan;
}

export function adaptedWeekPlan(ws, profile, settings, salt = '', old = null, target = null, keep = null) {
  let best = generateWeekPlan(ws, profile, settings, salt, old, keep); if (!target) return best;
  const gap = (p) => Object.values(p.days).reduce((s, d) => s + planGap(d, target), 0); let g = gap(best);
  for (let i = 1; i < 30; i++) { const p = generateWeekPlan(ws, profile, settings, `${salt}#${i}`, old, keep); const x = gap(p); if (x < g) { best = p; g = x; } }
  return best;
}

export function suggestionsFor(slot, profile, currentId) {
  const ok = (r) => isFor(r, profile) && r.id !== currentId;
  if (slot === 'breakfast') return RECIPES.filter((r) => r.kind.includes('breakfast') && ok(r));
  if (slot === 'snack' || MEAL_OF[slot]) return RECIPES.filter((r) => r.kind.includes(MEAL_OF[slot] ? 'dessert' : 'snack') && ok(r) && inSeason(r, today()));
  return RECIPES.filter((r) => r.kind.includes('meal') && ok(r));
}

export { SLOT_ORDER };
