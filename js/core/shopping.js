// Moteur des courses : regroupement, placards, prix, enseignes et menus selon le budget.
// Fonctions pures (aucun affichage, aucun réseau) : la liste est recalculée à partir des
// menus à chaque affichage, donc recettes, liste et budget restent toujours d'accord.
import { RECIPES, R, isFor, inSeason, usual, autoBreakfasts, MEAL_OF, AISLES } from '../data/recipes.js';
import { ING, norm, resolve, idsFor, parts, toBase, gramsOf, parseEntry } from '../data/ingredients.js';
import { PRICES, PRICE_META } from '../data/prices.js';
import { PRICES_ASIA, ASIA_META } from '../data/prices-asie.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { addDays, diffDays, jsDay, today } from './dates.js';
import { planGap } from './intake.js';
import { limits, budgetLevel, over } from './mix.js';

const SLOTS = ['breakfast', 'lunch', 'lunchDessert', 'dinner', 'dinnerDessert', 'snack']; const MAIN = ['lunch', 'dinner'];
const EPS = 1e-6;
export const clone = (x) => JSON.parse(JSON.stringify(x));

// ---------- Enseignes ----------
export const STORES = [
  ['leclerc', 'E.Leclerc'], ['lidl', 'Lidl'], ['carrefour', 'Carrefour'], ['aldi', 'Aldi'], ['intermarche', 'Intermarché'], ['auchan', 'Auchan'],
  ['systeme-u', 'Super U, Hyper U'], ['uexpress', 'U Express, Utile'], ['carrefour-city', 'Carrefour City, Express'], ['monoprix', 'Monoprix'], ['franprix', 'Franprix'], ['casino', 'Casino'],
  ['netto', 'Netto'], ['grand-frais', 'Grand Frais'], ['biocoop', 'Biocoop'], ['naturalia', 'Naturalia'],
].map(([id, name]) => ({ id, name }));
export const allStores = (profile) => [...STORES, ...(profile.customStores || [])];
export const storeName = (id, profile) => allStores(profile).find((s) => s.id === id)?.name || 'Autre magasin';

// ---------- Prix ----------
// Une source = une fonction (produit, enseigne, contexte) → { per, src, date, … } ou null,
// `per` en € par unité de base. La première qui répond gagne. Pour brancher une API de
// distributeur plus tard : remplir un cache, puis ajouter ici une source qui le lit.
// Règle : pas de donnée = null. On n'invente jamais un prix.
const toUnit = (d, p) => (d.each ? p : d.u === 'g' || d.u === 'ml' ? p / 1000 : (p * d.w) / 1000);
const PROMO_DAYS = 7; const OWN_DAYS = 180;
export const PRICE_SOURCES = [
  function perso(key, store, cx) {
    const rows = (cx.prices || []).filter((p) => p.key === key && p.qty > 0 && (store ? p.store === store : true)
      && diffDays(p.date, cx.today) <= (p.promo ? PROMO_DAYS : OWN_DAYS));
    const p = rows.sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0))[0];
    return p ? { per: p.price / p.qty, src: 'perso', date: p.date, promo: !!p.promo, store: p.store } : null;
  },
  function openPrices(key, store, cx) {
    const d = ING[key]; const row = d && PRICES[key]?.[store || 'all'];
    return row ? { per: toUnit(d, row[cx.tier === 'eco' ? 1 : 0]), src: store ? 'store' : 'all', date: row[3], n: row[2] } : null;
  },
  // Produits japonais absents des relevés en supermarché : tarifs publics de deux épiceries
  function asiaShops(key, store, cx) {
    const row = !store && PRICES_ASIA[key]; return row ? { per: toUnit(ING[key], row[cx.tier === 'eco' ? 1 : 0]), src: 'asie', date: row[3], n: row[2] } : null;
  },
];
// Prix dans l'enseigne si on le connaît, sinon prix habituel toutes enseignes confondues.
export function priceOf(key, store, cx) {
  if (!cx.memo) return findPrice(key, store, cx);
  const k = `${key}@${store || ''}`; if (!cx.memo.has(k)) cx.memo.set(k, findPrice(key, store, cx));
  return cx.memo.get(k);
}
function findPrice(key, store, cx) {
  for (const s of store ? [store, null] : [null]) for (const src of PRICE_SOURCES) { const p = src(key, s, cx); if (p) return s === null && store ? { ...p, src: p.src === 'perso' ? 'perso-autre' : 'all' } : p; }
  return null;
}
const inStore = (p) => p && (p.src === 'store' || p.src === 'perso');

// ---------- Besoins des menus ----------
// cx : { today, people, eco, tier, prices, pantry, away (Set date|repas pris ailleurs), eaten (Set date|repas déjà mangé), recent ({ produit : date du dernier achat }) }
export function demand(plan, dates, cx) {
  const map = new Map();
  for (const date of dates) for (const slot of SLOTS) {
    const m = plan.days[date]?.[slot]; const rec = m && !m.leftover && !m.custom && R[m.r];
    if (!rec || cx.away?.has(`${date}|${slot}`)) continue;
    const k = m.p ? m.p / rec.servings : ((m.n || rec.servings) / rec.servings) * (cx.people || 1); // n : portions réellement utiles
    for (const x of parts(rec)) {
      const cur = map.get(x.key) || { key: x.key, id: x.id, name: x.name, u: x.u, aisle: x.aisle, uses: [] };
      cur.uses.push({ date, slot, r: rec.id, q: x.q * k, ...(x.opt ? { opt: true } : {}), eaten: !!cx.eaten?.has(`${date}|${slot}`) });
      map.set(x.key, cur);
    }
  }
  return map;
}

export const emptyShop = () => ({ checked: {}, extras: [] });
// Anciennes coches (« œufs| ») : reprises telles quelles, sans rien effacer.
function legacyChecked(shop) {
  const out = new Set();
  for (const [k, v] of Object.entries(shop.checked || {})) if (v) { const [n, u] = k.split('|'); const ids = idsFor(n); (ids.length ? ids : [`x:${norm(n)}|${u || ''}`]).forEach((x) => out.add(x)); }
  return out;
}

// Liste dédoublonnée. `dates` : jours à couvrir ; `weekDates` : toute la semaine du menu.
export function buildList(plan, dates, weekDates, cx) {
  const shop = { ...emptyShop(), ...(plan.shopping || {}) };
  const { bought = {}, delta = {}, removed = {}, want = {} } = shop; const old = legacyChecked(shop);
  const scope = new Set(dates); const map = demand(plan, weekDates, cx); const pantry = cx.pantry || {};
  // cx.stock (js/core/month.js) : ce qu'il reste au premier jour, achats compris. Sans lui, on compte sur les placards et les achats de la semaine.
  const st = cx.stock; const has = (k) => (st ? st.get(k) || 0 : pantry[k] && pantry[k].qty !== 0 ? 1 : 0);
  // Un ajout à la main déjà acheté est réglé : il ne revient pas quand le stock baisse
  const settled = (e, k) => st && (e.checked || (bought[k] && (!e.at || !bought[k].at || e.at <= bought[k].at)));
  if (!cx.second) for (const e of shop.extras || []) {
    const p = parseEntry(e.name); const id = resolve(p.name) || resolve(e.name); const key = id || `x:${norm(p.name) || norm(e.name)}|`;
    const cur = map.get(key) || { key, id, name: id ? ING[id].n : p.name, u: id ? ING[id].u : '', aisle: id ? ING[id].a : 'extra', uses: [] };
    let q = id ? (p.q ? toBase(id, p.q, p.unit) : null) : p.q;
    if (!id && p.unit) { cur.label = [...(cur.label ? [cur.label] : []), `${String(p.q).replace('.', ',')} ${p.unit}`].join(' + '); q = null; }
    cur.extras = [...(cur.extras || []), { id: e.id, q, checked: e.checked, ...(settled(e, key) ? { settled: true } : {}) }];
    map.set(key, cur);
  }
  // Produits proches regroupés, à la demande : on garde celui qui coûte le moins au poids
  const near = {}; for (const it of map.values()) { const f = it.id && ING[it.id].fam; if (f && it.uses.some((u) => scope.has(u.date))) (near[f] ||= []).push(it); }
  const families = Object.values(near).filter((g) => g.length > 1);
  if (cx.eco) for (const g of families) {
    const unit = (it) => { const p = priceOf(it.key, cx.store, cx); const w = gramsOf(ING[it.id]); return p && w ? p.per / w : Infinity; };
    const keep = [...g].sort((a, b) => (bought[b.key] ? 1 : 0) - (bought[a.key] ? 1 : 0) || (st ? has(b.key) - has(a.key) || 0 : 0) || unit(a) - unit(b))[0]; const kw = gramsOf(ING[keep.id]);
    for (const it of g) if (it !== keep) {
      const f = gramsOf(ING[it.id]) / kw; if (!f || !Number.isFinite(f)) continue;
      keep.uses.push(...it.uses.map((u) => ({ ...u, q: u.q * f }))); keep.extras = [...(keep.extras || []), ...(it.extras || []).map((e) => ({ ...e, q: e.q && e.q * f }))];
      (keep.replaces ||= []).push(it.name); map.delete(it.key);
    }
  }

  const lines = []; const gone = [];
  for (const it of map.values()) {
    const d = it.id && ING[it.id]; const b = cx.second ? null : bought[it.key]; const open = (it.extras || []).filter((e) => !e.settled); const sum = (f) => it.uses.filter(f).reduce((s, u) => s + u.q, 0);
    const extraQ = open.reduce((s, e) => s + (e.q || 0), 0);
    const inScope = it.uses.filter((u) => scope.has(u.date) && !u.eaten);
    if (!inScope.length && !it.extras?.length && !b) continue;
    if (removed[it.key]) { gone.push({ key: it.key, name: it.name }); continue; }
    const mate = d?.fam && (cx.eco || d.a === 'placard') ? [...(st ? st.keys() : Object.keys(pantry))].find((k) => k !== it.key && ING[k]?.fam === d.fam && has(k)) : null;
    const stock = pantry[it.key] || (mate && pantry[mate]);
    const have = !st ? (!stock ? 0 : stock.qty == null ? Infinity : stock.qty)
      : !d?.fam || !mate ? has(it.key) : [...st].reduce((s, [k, q]) => s + (k === it.key ? q : ING[k]?.fam === d.fam ? (q * gramsOf(ING[k])) / gramsOf(d) : 0), 0);
    const dq = cx.second ? 0 : st && b ? (delta[it.key] || 0) - Math.max(0, b.delta || 0) : delta[it.key] || 0;
    const base = (q) => Math.max(0, q + extraQ + dq - have);
    let need = base(inScope.reduce((s, u) => s + u.q, 0));
    // Ajout à la main sans quantité, d'un produit absent des menus : un format courant
    if (open.length && !inScope.length && !extraQ && !delta[it.key] && !have) need = d?.pack || 1;
    let rest = need;
    if (b && b.qty == null) rest = 0;
    // Ce qui a été acheté couvre les repas à partir du jour de l'achat
    else if (b && !st) rest = Math.min(need, Math.max(0, Math.max(base(sum((u) => u.date >= b.date)), it.extras?.length && !inScope.length ? need : 0) - b.qty));
    const legacy = !b && (it.extras?.length && !it.uses.length ? it.extras.every((e) => e.checked) : old.has(it.key));
    if (legacy || rest < EPS) rest = 0;
    const buy = !rest ? 0 : d?.pack ? Math.ceil(rest / d.pack - EPS) * d.pack : !d || !['g', 'ml'].includes(d.u) ? Math.ceil(rest - EPS) : st ? Math.ceil(rest / 50 - EPS) * 50 : rest; // au détail : par 50 g
    const price = priceOf(it.key, cx.store, cx); const asked = want[it.key] || it.extras?.length || delta[it.key];
    // Facultatif partout, ou produit qui se garde et acheté il y a peu : on demande avant de compter un achat
    const optional = inScope.length > 0 && inScope.every((u) => u.opt); const last = cx.recent?.[it.key];
    const recent = last && ASIA[it.key] && ASIA[it.key].keep >= 30 && diffDays(last, cx.today) <= ASIA[it.key].keep ? last : null;
    const status = b || legacy ? (rest ? 'buy' : 'done') : need < EPS ? 'have' : (d?.a === 'placard' && !want[it.key] && !it.extras?.length) || ((optional || recent) && !asked) ? 'check' : 'buy';
    lines.push({ ...it, have, need, rest, buy, status, optional, recent, bought: b, legacy, price, cost: price && buy ? price.per * buy : null, stock, mate,
      recipes: [...new Set(inScope.map((u) => u.r))], auto: inScope.reduce((s, u) => s + u.q, 0) + extraQ });
  }
  // Achats dont la recette a quitté les menus : ils restent dans le suivi du budget
  const seen = new Set(lines.map((l) => l.key));
  if (!cx.second) for (const [key, b] of Object.entries(bought)) if (!seen.has(key) && !removed[key]) lines.push({ key, id: ING[key] ? key : null, name: b.name || ING[key]?.n || 'Article', u: ING[key]?.u || '', aisle: ING[key]?.a || 'extra', uses: [], recipes: [], need: 0, rest: 0, buy: 0, status: 'done', bought: b, price: null, cost: null, auto: 0 });
  return { lines, gone, families: families.map((g) => g.map((x) => x.name)) };
}

export function totals(list) {
  const t = { est: 0, unknown: 0, check: 0, checkUnknown: 0, all: 0, frozen: 0, buy: 0, done: 0, own: 0 };
  for (const l of list.lines) {
    if (l.status === 'buy') { t.buy++; if (l.cost == null) t.unknown++; else t.est += l.cost; if (inStore(l.price)) t.own++; if (l.aisle === 'surgeles') t.frozen += Math.round(l.buy / (ING[l.id]?.pack || l.buy)); }
    if (l.status === 'done') t.done++;
    if (l.status === 'check') { t.check += l.cost || 0; if (l.cost == null && l.buy) t.checkUnknown++; }
  }
  t.all = t.est + t.check; // tout ce qui peut passer en caisse, « à vérifier » compris
  return t;
}
const fr = new Intl.Collator('fr');
export function groupByAisle(all) {
  // Un produit vendu aussi en supermarché n'impose pas de détour : il ne rejoint l'épicerie asiatique que si on y va déjà
  const trip = all.some((l) => l.aisle === 'asie' && onlyAsia(l.id) && (l.status === 'buy' || l.status === 'done'));
  const lines = all.map((l) => (l.aisle === 'asie' && !trip ? { ...l, aisle: 'epicerie' } : l)).sort((a, b) => fr.compare(a.name, b.name)); // ici et non dans buildList : le tri ralentit la recherche de menus
  return [['extra', 'Mes ajouts'], ...Object.entries(AISLES)].map(([aisle, label]) => ({ aisle, label: aisle === 'placard' ? 'Fonds de placard' : label, items: lines.filter((l) => l.aisle === aisle) })).filter((g) => g.items.length);
}

// ---------- Suivi du budget ----------
// Achats cochés, plus les dépenses notées à la main et les tickets (`spend`). Un produit couvert par un ticket (`rc`) n'est pas compté deux fois.
export const purchases = (plan) => [...Object.entries(plan.shopping?.bought || {}).filter(([, b]) => !b.rc).map(([key, b]) => ({ key, ...b, plan: plan.id })), ...(plan.shopping?.spend || []).map((s) => ({ ...s, spend: true, plan: plan.id }))];
// Période du budget : le mois, sauf si un montant a été choisi pour une semaine ou des dates précises
export const budgetMode = (b) => (b?.mode === 'week' && b.week ? 'week' : b?.mode === 'custom' && b.custom?.amount ? 'custom' : 'month');
export function budgetFor(budget, plan, plans, weekDates, today) {
  const mode = budgetMode(budget); const b = budget?.[mode]; const amount = mode === 'custom' ? b?.amount : b;
  let from = weekDates[0]; let to = weekDates[6]; let rows = purchases(plan);
  if (mode !== 'week') {
    if (mode === 'month') { const ref = today >= from && today <= to ? today : from; from = `${ref.slice(0, 7)}-01`; to = addDays(`${addDays(from, 31).slice(0, 7)}-01`, -1); } else { from = b?.from || from; to = b?.to || to; }
    rows = [...plans.filter((p) => p.id !== plan.id), plan].flatMap(purchases).filter((r) => r.date >= from && r.date <= to);
  }
  const spent = rows.reduce((s, r) => s + (r.price || 0), 0);
  return { mode, amount: amount || null, from, to, spent, unpriced: rows.filter((r) => r.price == null).length, estimated: rows.some((r) => r.est && r.price != null), left: amount ? amount - spent : null };
}

// ---------- Comparaison des enseignes ----------
// Un prix manquant dans une enseigne est compté au prix habituel, et la part connue est affichée.
export function compareStores(lines, ids, cx) {
  const buy = lines.filter((l) => l.status === 'buy');
  const rows = ids.map((id) => {
    let total = 0; let known = 0; let priced = 0; const per = {};
    for (const l of buy) { const p = priceOf(l.key, id, cx); if (!p) continue; priced++; const c = p.per * l.buy; total += c; per[l.key] = { cost: c, own: inStore(p) }; if (inStore(p)) known++; }
    return { id, total, known, priced, of: buy.length, per, enough: known >= 3 && known >= buy.length * 0.5 };
  });
  return rows.sort((a, b) => b.enough - a.enough || a.total - b.total);
}
export function storeAdvice(lines, favs, others, cx) {
  const fav = compareStores(lines, favs, cx); const out = compareStores(lines, others, cx); const ok = fav.filter((r) => r.enough); const best = ok[0] || null;
  const close = ok.length > 1 && ok[1].total - best.total < Math.max(1, best.total * 0.04);
  // Deux magasins : seulement les produits dont le prix est réellement relevé des deux côtés
  let split = null;
  for (let i = 0; i < fav.length; i++) for (let j = 0; j < fav.length; j++) {
    const a = fav[i]; const b = fav[j]; if (i === j || !best || a.id !== best.id) continue;
    const moved = Object.keys(a.per).filter((k) => a.per[k].own && b.per[k]?.own && b.per[k].cost < a.per[k].cost - 0.1);
    const save = moved.reduce((s, k) => s + a.per[k].cost - b.per[k].cost, 0);
    if (save >= 2 && (!split || save > split.save)) split = { a: a.id, b: b.id, save, moved };
  }
  const o = out.find((r) => r.enough); const ref = best?.total;
  const other = o && ref && ref - o.total >= Math.max(3, ref * 0.1) ? { id: o.id, save: ref - o.total } : null;
  return { fav, out, best, close, split, other };
}

// ---------- Coût d'un repas ----------
// Part réellement utilisée (pas le paquet entier) : sert à comparer les recettes entre elles.
export function portionCost(rec, cx) {
  let sum = 0; let unknown = 0;
  for (const x of parts(rec)) {
    const p = priceOf(x.key, cx.store, cx); if (p) sum += p.per * x.q; else if (x.aisle !== 'placard') unknown++;
  }
  return { cost: sum / rec.servings, unknown };
}

// ---------- Changer un repas sans casser les restes ----------
export function sourceOf(plan, date, slot) {
  const m = plan.days[date]?.[slot]; if (!m?.leftover) return null;
  for (let i = 0; i <= 6; i++) { const d = addDays(date, -i); for (const s of ['dinner', 'lunch']) { if (i === 0 && !(slot === 'dinner' && s === 'lunch')) continue; const x = plan.days[d]?.[s]; if (x && !x.leftover && x.r === m.r) return { date: d, slot: s }; } }
  return null;
}
export function leftoversOf(plan, date, slot) {
  const out = []; const r = plan.days[date]?.[slot]?.r;
  for (const d of Object.keys(plan.days).sort()) for (const s of ['lunch', 'dinner']) { const m = plan.days[d][s]; if (m?.leftover && m.r === r) { const src = sourceOf(plan, d, s); if (src?.date === date && src.slot === slot) out.push([d, s]); } }
  return out;
}
export function setMeal(plan, date, slot, meal, { filler, spread = false, free = () => true } = {}) {
  plan.days[date] ||= {}; const old = plan.days[date][slot]; const main = slot === 'lunch' || slot === 'dinner';
  const freed = main && old?.r && !old.leftover ? leftoversOf(plan, date, slot) : [];
  freed.forEach(([d, s]) => { delete plan.days[d][s]; });
  plan.days[date][slot] = meal;
  const rec = R[meal.r]; const cooks = main && rec && !meal.leftover && !meal.p; let left = cooks ? rec.servings - 1 : 0;
  if (spread && left) for (let i = 1; i <= 2; i++) { const d = addDays(date, i); const m = plan.days[d]?.lunch; if (plan.days[d] && !freed.some((f) => f[0] === d && f[1] === 'lunch') && m?.r && !m.leftover && R[m.r]?.servings === 1 && free(d, 'lunch')) { delete plan.days[d].lunch; freed.push([d, 'lunch']); } }
  freed.sort((a, b) => a[0].localeCompare(b[0]) || (a[1] === 'lunch' ? -1 : 1));
  for (const [d, s] of freed) { if (left > 0) { plan.days[d][s] = { r: meal.r, leftover: true }; left--; } else { const r = filler && filler(d, s); if (r) plan.days[d][s] = { r: r.id }; } }
  return freed.length;
}

export function candidates(slot, profile, date = today()) {
  if (slot === 'breakfast' && usual(profile)) return autoBreakfasts(profile, []);
  const kind = MEAL_OF[slot] ? 'dessert' : slot === 'breakfast' || slot === 'snack' ? slot : 'meal';
  return RECIPES.filter((r) => r.kind.includes(kind) && r.solo !== false && isFor(r, profile) && inSeason(r, date));
}

// Coût des courses d'un menu, compte tenu des placards et de ce qui est déjà acheté
export const planCost = (plan, dates, weekDates, cx) => totals(buildList(plan, dates, weekDates, cx));

// ---------- Moins cher ----------
// Pour chaque repas à venir : le remplacement qui baisse le plus le total de la liste.
export function cheaper(plan, dates, weekDates, cx, profile, only) {
  const now = planCost(plan, dates, weekDates, cx).est; const out = [];
  for (const date of dates) for (const slot of SLOTS) {
    const m = plan.days[date]?.[slot]; const at = `${date}|${slot}`;
    if (!m?.r || m.leftover || cx.away?.has(at) || cx.eaten?.has(at) || (only && at !== only)) continue;
    const portions = R[m.r]?.servings || 1;
    const alts = candidates(slot, profile).filter((r) => r.id !== m.r && (portions === 1 || !MAIN.includes(slot) || r.servings >= portions)).map((r) => {
      const p = clone(plan); setMeal(p, date, slot, { r: r.id }); const t = planCost(p, dates, weekDates, cx); return { r: r.id, save: now - t.est, unknown: t.unknown };
    }).filter((x) => x.save > 0.3).sort((a, b) => a.unknown - b.unknown || b.save - a.save);
    if (alts.length) out.push({ date, slot, r: m.r, alts: alts.slice(0, 3) });
  }
  return out.sort((a, b) => b.alts[0].save - a.alts[0].save);
}

// ---------- Menus selon le budget ----------
// Recherche locale : on change un repas à la fois et on garde ce qui améliore la note.
// Le budget pèse lourd, mais jamais au prix des portions, qui ne sont pas réduites.
// mode 'adapt' : part des menus prévus et change le moins possible ; 'fresh' : repart de zéro.
export function propose({ plan, dates, weekDates, budget, cx: cx0, profile, settings = {}, mode = 'adapt', locked = new Set(), rnd = Math.random, target = null, ms = 2500, now = Date.now }) {
  const cx = { ...cx0, memo: new Map() }; const p0 = clone(plan); const lock = new Set(locked);
  const copy = (p) => ({ ...p, days: Object.fromEntries(Object.entries(p.days).map(([d, x]) => [d, { ...x }])) });
  for (const k of locked) { const [d, s] = k.split('|'); const src = sourceOf(p0, d, s); if (src) lock.add(`${src.date}|${src.slot}`); }
  // Un plat personnel a été placé par la personne : il ne bouge pas, ses restes non plus
  for (const d of dates) for (const s of SLOTS) if (R[p0.days[d]?.[s]?.r]?.dish) lock.add(`${d}|${s}`);
  // Un dessert ajouté à la main reste ; l'app n'en choisit que si la personne en veut dans ses menus
  for (const d of dates) for (const s of Object.keys(MEAL_OF)) if (p0.days[d]?.[s] && (!profile.desserts || p0.days[d][s].pin)) lock.add(`${d}|${s}`);
  const free = (d, s) => dates.includes(d) && !lock.has(`${d}|${s}`) && !cx.away?.has(`${d}|${s}`) && !cx.eaten?.has(`${d}|${s}`);
  const pools = Object.fromEntries(SLOTS.map((s) => [s, candidates(s, profile, cx.today).filter((r) => !MEAL_OF[s] || r.servings === 1)])); const any = (l) => l[Math.floor(rnd() * l.length)];
  const favs = new Set(profile.favRecipes || []); const likes = (profile.likes || []).map(norm).filter(Boolean);
  const liked = Object.fromEntries(RECIPES.map((r) => { const t = ` ${norm(r.name)} ${r.ingredients.map((i) => norm(i[2])).join(' ')} `; return [r.id, likes.some((l) => t.includes(` ${l} `))]; }));
  // Budget promis (cx.strict) : pas de recette dont un prix est inconnu, sauf produit déjà là
  if (cx.strict) for (const s of SLOTS) { const l = pools[s].filter((r) => parts(r).every((x) => x.opt || priceOf(x.key, cx.store, cx) || cx.stock?.get(x.key) > 0)); if (l.length) pools[s] = l; }
  const costOf = (t) => (cx.strict ? t.all : t.est);
  const singles = pools.lunch.filter((r) => r.servings === 1 && r.time <= 25); const filler = () => any(singles.length ? singles : pools.lunch);
  if (!pools.lunch.length) return null;
  // Trop cher : on pioche plus souvent dans le tiers le moins coûteux, sinon un petit budget se cherche au hasard
  const low = Object.fromEntries(SLOTS.map((s) => [s, pools[s].map((r) => { const c = portionCost(r, cx); return [c.cost + c.unknown, r]; }).sort((a, b) => a[0] - b[0]).slice(0, Math.max(6, Math.ceil(pools[s].length / 3))).map((x) => x[1])]));
  // Une fois sur deux, la recette qui finit le mieux les paquets déjà prévus : dans une grande bibliothèque, le hasard seul les trouve trop rarement
  const fresh = (r) => parts(r).filter((x) => x.id && !x.opt && ING[x.id].a !== 'placard').map((x) => x.key);
  const thrifty = (p, s) => { const have = new Set(dates.flatMap((d) => SLOTS.map((k) => p.days[d][k]?.r).filter((id) => id && R[id] && !R[id].dish)).flatMap((id) => fresh(R[id]))); let top = null; let few = 99; for (let j = 0; j < 8; j++) { const c = any(low[s]); if (!c) break; const n = fresh(c).filter((k) => !have.has(k)).length; if (n < few) { few = n; top = c; } } return top; };

  for (const d of dates) p0.days[d] ||= {}; // les repas au CROUS ou dehors sont déjà dans les menus : on n'y touche pas
  // Cases à recomposer : tout en mode « fresh », sinon seulement les restes dont le plat n'existe plus
  const clear = dates.flatMap((d) => SLOTS.filter((s) => {
    const m = p0.days[d][s]; if (!m || m.custom || !free(d, s)) return false; if (!m.leftover) return mode === 'fresh';
    const src = sourceOf(p0, d, s); return !src || (mode === 'fresh' && free(src.date, src.slot));
  }).map((s) => [d, s]));
  clear.forEach(([d, s]) => { delete p0.days[d][s]; });
  for (const d of dates) for (const s of ['dinner', 'lunch', 'breakfast', 'snack', 'lunchDessert', 'dinnerDessert']) {
    if (p0.days[d][s] || !free(d, s) || (s === 'breakfast' && (!profile.breakfast || !pools.breakfast.length)) || (s === 'snack' && !profile.snacks) || (MEAL_OF[s] && (!profile.desserts || !p0.days[d][MEAL_OF[s]]?.r))) continue;
    const r = any(pools[s]); if (!r) continue; p0.days[d][s] = { r: r.id };
    if (r.servings > 1 && (s === 'lunch' || s === 'dinner')) { let left = r.servings - 1; for (let i = 1; i <= 2 && left; i++) { const n = addDays(d, i); if (p0.days[n] && dates.includes(n) && !p0.days[n].lunch && free(n, 'lunch')) { p0.days[n].lunch = { r: r.id, leftover: true }; left--; } } }
  }
  const slots = dates.flatMap((d) => SLOTS.filter((s) => p0.days[d][s]?.r && free(d, s)).map((s) => [d, s]));
  const batchDays = settings.menuBatchDays || [1, 4]; const lim = limits(budgetLevel({ ...profile, budget: { mode: 'week', week: (budget * 7) / Math.max(1, dates.length) } }), weekDates[0]);
  let weight = 4; // souple d'abord, pour garder de la variété ; strict à la dernière passe si ça dépasse encore
  const score = (p) => {
    const fed = target ? dates.reduce((s, d) => s + planGap(p.days[d], target), 0) * 2.5 : 0; // repère énergétique : compte, mais moins que le budget
    const t = planCost(p, dates, weekDates, cx); const seen = {}; const cooked = []; let x = fed + Math.max(0, costOf(t) + t.unknown * 3 - budget * 0.99) * weight + costOf(t) * 0.06 + t.unknown * 0.6 + (cx.strict && profile.freezer !== 'grand' ? Math.max(0, t.frozen - 3) * 1.5 : 0); // un prix inconnu n'est pas gratuit
    for (const d of weekDates) for (const s of SLOTS) {
      const m = p.days[d]?.[s]; const r = m && R[m.r]; if (!r) continue; const main = s === 'lunch' || s === 'dinner';
      if (m.leftover) continue;
      seen[r.id] = (seen[r.id] || 0) + 1;
      if (main && !r.dish) cooked.push(r);
      if (!dates.includes(d)) continue;
      if (main) {
        if (!r.balance.includes('legumes') || !r.balance.includes('proteines')) x += 1.2;
        const wd = jsDay(d); if (r.time > 25 && wd && wd !== 6 && !batchDays.includes(wd)) x += 0.7;
        const wasted = (m.n || r.servings) - 1 - leftoversOf(p, d, s).length; if (wasted > 0 && !m.p) x += wasted * 0.9; // portions cuisinées sans jour prévu
      }
      if (seen[r.id] > 1) x += main ? 2.4 * (seen[r.id] - 1) : (seen[r.id] > 3 ? 0.6 : 0.12) * (seen[r.id] - 1);
      if (favs.has(r.id)) x -= seen[r.id] === 1 ? 1 : 0; if (liked[r.id]) x -= 0.15;
      if (mode === 'adapt' && plan.days[d]?.[s]?.r !== m.r) x += 0.9;
    }
    x += over(cooked, lim) * 1.6; // viande, charcuterie, détour en épicerie : repères souples
    return { x, t };
  };
  let cur = p0; let sc = score(cur); let best = cur; let bs = sc; const start = now(); let i = 0; const N = 5000; const ROUNDS = 4; let strict = false;
  for (; i < N * ROUNDS && slots.length && now() - start < ms; i++) {
    // La passe stricte part aussi au temps : un appareil lent n'atteint pas toujours le nombre d'essais
    const late = !strict && now() - start > ms * 0.65 && costOf(bs.t) > budget;
    if (late || (i && i % N === 0)) {
      if (late || (!strict && i === N * (ROUNDS - 1))) { if (costOf(bs.t) <= budget) break; strict = true; weight = 14; bs = score(best); }
      cur = best; sc = bs;
    } // nouvelle passe depuis le meilleur menu trouvé
    const [d, s] = any(slots); const tight = costOf(sc.t) > budget && rnd() < 0.55 + 0.1 * Math.floor(i / N); const r = tight && rnd() < 0.5 ? thrifty(cur, s) : any(tight ? low[s] : pools[s]); if (!r) continue;
    const p = copy(cur); const small = !MAIN.includes(s);
    // Petits-déjeuners et collations : reprendre le même plusieurs jours finit les paquets
    if (small && rnd() < 0.2) slots.forEach(([d2, s2]) => { if (s2 === s && rnd() < 0.7) p.days[d2][s] = { r: r.id }; });
    else { if (cur.days[d][s]?.r === r.id && !cur.days[d][s].leftover) continue; setMeal(p, d, s, { r: r.id }, { filler, spread: rnd() < 0.75, free }); }
    const n = score(p); const temp = 2.6 * (1 - Math.max((i % N) / N, (now() - start) / ms)) / (1 + Math.floor(i / N));
    if (n.x < sc.x || rnd() < Math.exp((sc.x - n.x) / (temp + 0.01))) { cur = p; sc = n; if (n.x < bs.x) { best = p; bs = n; } }
  }
  const changed = dates.flatMap((d) => SLOTS.filter((s) => best.days[d]?.[s]?.r !== plan.days[d]?.[s]?.r || !!best.days[d]?.[s]?.leftover !== !!plan.days[d]?.[s]?.leftover).map((s) => `${d}|${s}`));
  return { plan: best, total: costOf(bs.t), unknown: bs.t.unknown, check: bs.t.check, fits: costOf(bs.t) <= budget + 0.005, changed, tries: i };
}

// Produits qui servent à plusieurs recettes : ce qui évite le gaspillage
export const shared = (list) => list.lines.filter((l) => l.recipes.length > 1 && l.aisle !== 'placard').sort((a, b) => b.recipes.length - a.recipes.length);
export { PRICE_META, ASIA_META };
