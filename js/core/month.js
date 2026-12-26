// Courses du mois : ce qui reste chez soi, la prévision semaine après semaine et les menus
// qui tiennent dans le budget. Fonctions pures (aucun affichage, aucun réseau).
// Le budget mensuel est LE plafond. Les semaines ne font que répartir les achats, jamais
// redéfinir ce montant. Un paquet entamé est réutilisé la semaine suivante, pas racheté.
import { ING, gramsOf, parts } from '../data/ingredients.js';
import { ASIA } from '../data/asia.js';
import { R } from '../data/recipes.js';
import { demand, buildList, totals, purchases, propose, sourceOf, priceOf, portionCost, candidates, setMeal, leftoversOf, clone } from './shopping.js';
import { goOut } from './meals.js';
import { addDays, diffDays, jsDay, weekStart, weekDays, key as dayKey } from './dates.js';

// ---------- Conservation (jours), volontairement prudente ----------
const AISLE_KEEP = { proteines: 3, frais: 10, legumes: 7, pain: 6, epicerie: 365, placard: 365, surgeles: 120, asie: 180, extra: 365 };
const KEEP = { oeuf: 24, beurre: 45, parmesan: 45, emmental: 21, cheddar: 21, skyr: 14, yaourt: 14, 'yaourt-fruits': 14, lait: 7, lardons: 5, feta: 14, 'yaourt-grec': 14, avocat: 4, jambon: 5, 'blanc-dinde': 5, 'jambon-cru': 14, tortilla: 14,
  oignon: 30, ail: 45, 'pomme-de-terre': 30, carotte: 21, chou: 21, pomme: 21, orange: 21, citron: 21, clementine: 14, olives: 60 };
const OPENED = { coulis: 5, 'tomates-concassees': 4, 'lait-coco': 4, creme: 5, 'pois-chiches': 3, 'haricots-rouges': 3, 'haricots-blancs': 3, thon: 2, compote: 14 }; // une fois ouvert
export const keepDays = (id) => KEEP[id] || ASIA[id]?.keep || AISLE_KEEP[ING[id]?.a || 'extra'] || 7;

// ---------- Ce qui reste ----------
export class Stock {
  constructor(lots = new Map()) { this.lots = lots; }
  clone() { return new Stock(new Map([...this.lots].map(([k, l]) => [k, l.map((x) => ({ ...x }))]))); }
  set(k, q) { this.lots.set(k, q > 0 ? [{ q, until: '9999' }] : []); }
  add(k, q, date, since = '') { // since : acheté d'avance pour une semaine précise, donc gardé pour elle
    if (!(q > 0)) return; const until = addDays(date, keepDays(k)); const pack = OPENED[k] && Number.isFinite(q) ? ING[k].pack : 0; const l = this.lots.get(k) || [];
    for (let left = q; left > 1e-6; left -= pack || q) l.push({ q: pack ? Math.min(pack, left) : q, until, ...(since ? { since } : {}) });
    this.lots.set(k, l.sort((a, b) => a.until.localeCompare(b.until)));
  }
  take(k, q, date) { // renvoie ce qui manque
    for (const x of this.lots.get(k) || []) {
      if (q <= 1e-6) break; if (x.until < date || x.since > date || x.q <= 0) continue;
      const n = Math.min(x.q, q); x.q -= n; q -= n;
      if (OPENED[k] && x.q > 1e-6) { const end = addDays(date, OPENED[k]); if (end < x.until) x.until = end; }
    }
    return q;
  }
  use(k, q, date) {
    let left = this.take(k, q, date); const d = ING[k]; if (left <= 1e-6 || !d?.fam) return;
    for (const o of this.lots.keys()) if (o !== k && ING[o]?.fam === d.fam && left > 1e-6) { const f = gramsOf(d) / gramsOf(ING[o]); if (f > 0 && Number.isFinite(f)) left = this.take(o, left * f, date) / f; }
  }
  at(date) { const m = new Map(); for (const [k, l] of this.lots) { const q = l.reduce((s, x) => s + (x.until >= date && !(x.since > date) ? x.q : 0), 0); if (q > 1e-6) m.set(k, q); } return m; }
}

// Stock estimé ce matin : ce que la personne a déclaré, plus ses achats, moins les repas prévus depuis.
// Une déclaration (« Ce que j'ai déjà ») remplace tout calcul antérieur pour ce produit.
export function stockNow(plans, pantry, cx) {
  const st = new Stock(); const t = cx.today; const buys = {}; const said = {}; let from = t;
  for (const p of plans) for (const b of Object.entries(p.shopping?.bought || {})) { const [k, x] = b; if (!x.date || x.date > t || diffDays(x.date, t) > 200) continue; const d0 = x.from || x.date; (buys[d0] ||= []).push([k, x.qty == null ? Infinity : x.qty, p.id > d0 ? p.id : d0, p.id > t ? p.id : '']); if ((x.from || x.date) < from) from = x.from || x.date; }
  for (const [k, x] of Object.entries(pantry || {})) { const d = x.at ? dayKey(new Date(x.at)) : t; (said[d > t ? t : d] ||= []).push([k, x.qty == null ? Infinity : x.qty]); if (d < from) from = d; }
  const byDay = {}; for (const p of plans) for (const d of Object.keys(p.days || {})) byDay[d] = p;
  for (let d = from; d <= t; d = addDays(d, 1)) {
    (buys[d] || []).forEach(([k, q, keep, since]) => st.add(k, q, keep, since)); // acheté d'avance : la fraîcheur se compte depuis la semaine visée
    const fresh = new Set((said[d] || []).map(([k, q]) => { st.set(k, q); return k; }));
    if (byDay[d]) for (const it of demand(byDay[d], [d], cx).values()) if (!fresh.has(it.key)) for (const u of it.uses) if (d < t || u.eaten) st.use(it.key, u.q, d);
  }
  return st;
}

// ---------- Découpage ----------
export const monthEnd = (m) => addDays(`${addDays(`${m}-01`, 31).slice(0, 7)}-01`, -1);
export const nextMonth = (m) => addDays(monthEnd(m), 1).slice(0, 7);
// Semaines du calendrier, coupées aux fins de mois si `split` : chaque repas dépend d'un seul budget
export function chunksOf(from, to, split = true) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) { const last = out[out.length - 1]; const w = weekStart(d); if (last && last.week === w && (!split || last.month === d.slice(0, 7))) last.dates.push(d); else out.push({ week: w, month: d.slice(0, 7), dates: [d], weekDates: weekDays(w) }); }
  return out;
}

// ---------- Prévision ----------
// Ce que le stock couvre vraiment : un produit qui se périme mercredi ne compte pas pour le repas de samedi
function usable(st, c, cx) {
  const last = c.dates[c.dates.length - 1]; const need = demand(c.plan, c.dates, cx); const m = new Map();
  for (const [k, lots] of st.lots) { let q = 0; let early = 0; for (const x of lots) { if (x.until < c.dates[0] || x.since > c.dates[0] || x.q <= 0) continue; if (x.until >= last) { q += x.q; continue; } const n = Math.min(x.q, Math.max(0, (need.get(k)?.uses || []).reduce((s, u) => s + (!u.eaten && u.date <= x.until ? u.q : 0), 0) - early)); early += n; } if (q + early > 1e-6) m.set(k, q + early); }
  return m;
}
// Un passage aux courses : la liste, puis ce qu'il en restera pour la suite
function step(c, st, cx, second) {
  const list = buildList(c.plan, c.dates, c.weekDates, { ...cx, stock: usable(st, c, cx), second });
  for (const l of list.lines) if (l.buy && (l.status === 'buy' || l.status === 'check')) st.add(l.key, l.buy, c.dates[0]);
  const uses = [...demand(c.plan, c.dates, cx).values()].flatMap((it) => it.uses.filter((u) => !u.eaten).map((u) => ({ k: it.key, ...u }))).sort((a, b) => a.date.localeCompare(b.date));
  uses.forEach((u) => st.use(u.k, u.q, u.date)); return list;
}
export function project(chunks, stock, cx) {
  const st = stock.clone(); const seen = new Set();
  return chunks.map((c) => { if (!c.plan) return { ...c, list: null, tot: null }; const before = usable(st, c, cx); const second = c.second || seen.has(c.week); seen.add(c.week); const list = step(c, st, cx, second); return { ...c, second, stock: before, list, tot: totals(list) }; });
}

export function stockAfter(chunks, stock, cx) { const st = stock.clone(); const seen = new Set(); for (const c of chunks) if (c.plan) { step(c, st, cx, seen.has(c.week)); seen.add(c.week); } return st; }
// Jusqu'à quel jour les repas tiennent dans ce montant ; null si même le premier jour ne tient pas
export function covers(chunks, stock, cx, budget) {
  const days = chunks.flatMap((c) => c.dates); const cost = (n) => { const end = days[n - 1]; return project(chunks.filter((c) => c.dates[0] <= end).map((c) => ({ ...c, dates: c.dates.filter((d) => d <= end) })), stock, cx).reduce((s, c) => s + (c.tot?.all || 0), 0); };
  let lo = 0; let hi = days.length; while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (cost(m) <= budget + 0.005) lo = m; else hi = m - 1; } return lo ? days[lo - 1] : null;
}

// Une seule liste pour plusieurs semaines
export function mergeLists(chunks) {
  const map = new Map();
  for (const c of chunks) for (const l of c.list?.lines || []) {
    if (l.status !== 'buy' && l.status !== 'check') continue; const cur = map.get(l.key); const uses = l.uses.filter((u) => c.dates.includes(u.date) && !u.eaten);
    if (!cur) { map.set(l.key, { ...l, uses, status: l.status }); continue; }
    cur.uses.push(...uses); for (const k of ['need', 'rest', 'buy']) cur[k] += l[k]; cur.cost = cur.cost == null || l.cost == null ? null : cur.cost + l.cost;
    cur.recipes = [...new Set([...cur.recipes, ...l.recipes])]; if (l.status === 'buy') cur.status = 'buy';
  }
  return { lines: [...map.values()], gone: [], families: [] };
}

// ---------- Budget du mois ----------
// Trois choses distinctes : le budget choisi, les dépenses réelles, et la prévision de ce qui reste à acheter.
export function monthBudget({ amount, month, plans, chunks }) {
  const rows = plans.flatMap(purchases).filter((r) => r.date?.slice(0, 7) === month); const spent = rows.reduce((s, r) => s + (r.price || 0), 0); const mine = chunks.filter((c) => c.month === month);
  const ready = mine.filter((c) => c.tot); const forecast = ready.reduce((s, c) => s + c.tot.all, 0);
  return { mode: 'month', month, from: `${month}-01`, to: monthEnd(month), amount: amount || null, spent, rows, estimated: rows.some((r) => r.est && r.price != null), unpriced: rows.filter((r) => r.price == null).length,
    left: amount ? amount - spent : null, forecast, end: spent + forecast, after: amount ? amount - spent - forecast : null, unknown: ready.reduce((s, c) => s + c.tot.unknown + c.tot.checkUnknown, 0),
    chunks: mine, missing: mine.filter((c) => !c.tot), pct: amount ? spent / amount : 0 };
}

// Un reste dont le plat a changé redevient un vrai repas à cuisiner : rien d'oublié dans la liste
export function mend(plan) { for (const d of Object.keys(plan.days).sort()) for (const s of ['lunch', 'dinner']) { const m = plan.days[d][s]; if (m?.leftover && !sourceOf(plan, d, s)) plan.days[d][s] = { r: m.r, n: 1 }; }
  // Autant de parts cuisinées que de repas servis : sinon le total oublierait de la nourriture
  for (const d of Object.keys(plan.days)) for (const s of ['lunch', 'dinner']) { const m = plan.days[d][s]; const n0 = R[m?.r]?.servings; if (!n0 || m.leftover || m.p || m.custom) continue; const need = 1 + leftoversOf(plan, d, s).length; if (need > (m.n || n0)) plan.days[d][s] = { ...m, n: need }; else if (m.n > n0 && need < m.n) { const { n, ...x } = m; plan.days[d][s] = need > n0 ? { ...x, n: need } : x; } }
  return plan; }

// Deuxième temps : le mois entier est regardé d'un coup, un repas changé à la fois, pour finir
// les paquets déjà payés. S'arrête dès que le budget est tenu.
async function refine(start, { stock, budget, cx, profile, locked, ms, rnd, now, onStep }) {
  const SL = ['breakfast', 'lunch', 'dinner', 'snack']; const pools = {}; const cost = (r) => { const c = portionCost(r, cx); return c.cost + c.unknown; };
  for (const s of SL) { const all = candidates(s, profile, cx.today); const ok = all.filter((r) => priced(r, cx)); pools[s] = (ok.length ? ok : all).sort((a, b) => cost(a) - cost(b)); }
  const spots = start.chunks.flatMap((c, i) => { const lock = new Set(locked(c)); for (const k of [...lock]) { const [d, s] = k.split('|'); const src = sourceOf(c.plan, d, s); if (src) lock.add(`${src.date}|${src.slot}`); }
    return c.dates.flatMap((d) => SL.filter((s) => { const m = c.plan.days[d]?.[s]; return m?.r && !R[m.r]?.dish && !m.custom && !lock.has(`${d}|${s}`) && !cx.away?.has(`${d}|${s}`) && !cx.eaten?.has(`${d}|${s}`); }).map((s) => [i, d, s])); });
  if (!spots.length) return start; const small = profile.freezer !== 'grand';
  const light = (c) => { // ce qui compte en plus du prix : variété, équilibre, congélateur, rien de cuisiné pour rien
    const seen = {}; let x = small ? Math.max(0, c.tot.frozen - 3) * 1.5 : 0;
    for (const d of c.dates) for (const s of SL) { const m = c.plan.days[d]?.[s]; const r = m && R[m.r]; if (!r || m.leftover) continue; const main = s === 'lunch' || s === 'dinner'; const n = (seen[r.id] = (seen[r.id] || 0) + 1); if (main) { if (n > 1) x += 0.9 * (n - 1); if (!r.balance.includes('legumes') || !r.balance.includes('proteines')) x += 0.5; if (!m.p) x += Math.max(0, (m.n || r.servings) - 1 - leftoversOf(c.plan, d, s).length) * 0.4; } }
    return x;
  };
  // Recalcule à partir de la semaine touchée ; `st` = stock au début de chaque semaine
  const run = (prev, from, plan) => { const out = prev.slice(0, from); let st = prev[from].st.clone(); const w = prev[from].week; for (let i = from; i < prev.length; i++) { const c = { ...prev[i], plan: prev[i].week === w ? plan : prev[i].plan, st: st.clone() }; c.list = step(c, st, cx, c.second); c.tot = totals(c.list); c.x = light(c); out.push(c); } return out; };
  const sum = (l) => l.reduce((s, c) => s + c.tot.all, 0); const note = (l, t) => Math.max(0, t - budget * 0.995) * 3 + t * 0.05 + l.reduce((s, c) => s + c.x, 0);
  let cur = run([{ ...start.chunks[0], st: stock }, ...start.chunks.slice(1)], 0, start.chunks[0].plan); let ct = sum(cur); let cn = note(cur, ct); let best = cur; let bt = ct; let bn = cn; const t0 = now(); let lastYield = t0;
  while (now() - t0 < ms && bt > budget) {
    if (now() - lastYield > 250) { await onStep((now() - t0) / ms); lastYield = now(); }
    const [i, d, s] = spots[Math.floor(rnd() * spots.length)]; const pool = pools[s]; const r = pool[Math.floor(rnd() ** 1.8 * pool.length)]; const c = cur[i]; const old = c.plan.days[d]?.[s]; if (!r || !old || (old.r === r.id && !old.leftover)) continue;
    const p = { ...c.plan, days: Object.fromEntries(Object.entries(c.plan.days).map(([k, x]) => [k, { ...x }])) }; const free = (a, b) => spots.some((x) => x[1] === a && x[2] === b);
    if (s === 'breakfast' || s === 'snack') { const wide = rnd() < 0.4; for (const e of c.dates) if (e === d || (wide && free(e, s) && p.days[e]?.[s])) p.days[e][s] = { r: r.id }; } else setMeal(p, d, s, { r: r.id }, { filler: () => pools.lunch.find((x) => x.servings === 1 && rnd() < 0.3) || pools.lunch[0], spread: rnd() < 0.85, free });
    mend(p); const first = cur.findIndex((x) => x.week === c.week); const next = run(cur, first, p); const nt = sum(next); const nn = note(next, nt); const temp = 1 - (now() - t0) / ms + 0.01;
    if (nn < cn || rnd() < Math.exp((cn - nn) / temp)) { cur = next; ct = nt; cn = nn; if (ct < bt - 0.005 || (ct <= bt && cn < bn)) { best = cur; bt = ct; bn = cn; } }
  }
  return { ...start, chunks: best.map(({ st, x, ...c }) => c), plans: new Map(best.map((c) => [c.week, c.plan])), total: bt, unknown: best.reduce((n, c) => n + c.tot.unknown + c.tot.checkUnknown, 0), fits: bt <= budget + 0.005 };
}

// ---------- Menus du mois ----------
// Chaque semaine reçoit sa part de ce qui reste (un peu plus au début : c'est là qu'on achète
// les paquets). Si le total dépasse, on recommence plus serré, et on garde le meilleur essai.
// Le résultat dit toujours la vérité : `fits` est faux si le plafond n'a pas pu être tenu.
export async function composeMonth({ chunks, stock, budget, cx: cx0, profile, settings = {}, target = null, locked, ms = 700, passes = 2, polish = 9000, rnd = Math.random, now = Date.now, onStep = async () => {} }) {
  const cx = { ...cx0, strict: true, memo: new Map() }; const need = (c) => c.dates.reduce((n, d) => n + ['breakfast', 'lunch', 'dinner', 'snack'].filter((s) => !c.plan.days[d]?.[s]?.custom).length, 0);
  let best = null; let tight = 1;
  for (let pass = 0; pass < passes; pass++) {
    const st = stock.clone(); const plans = new Map(); const done = []; let left = budget * tight; const seen = new Set();
    for (let i = 0; i < chunks.length; i++) {
      await onStep(pass, i, chunks.length);
      const c = { ...chunks[i], plan: plans.get(chunks[i].week) || clone(chunks[i].plan) }; const w = chunks.slice(i).map((x, j) => need(x) * (j === 0 && i === 0 ? 1.45 : 1)); const share = w[0] ? (left * w[0]) / w.reduce((a, b) => a + b, 0) : 0;
      const second = c.second || seen.has(c.week); seen.add(c.week); const snap = st.at(c.dates[0]);
      const res = w[0] ? propose({ plan: c.plan, dates: c.dates, weekDates: c.weekDates, budget: Math.max(0.5, share), cx: { ...cx, stock: snap, second }, profile, settings, mode: 'fresh', locked: locked(c), target: pass < 2 ? target : null, ms, rnd, now }) : null;
      if (res) c.plan = res.plan;
      mend(c.plan);
      plans.set(c.week, c.plan); const list = step(c, st, cx, second); const tot = totals(list); left -= tot.all; done.push({ ...c, list, tot, second });
    }
    const total = done.reduce((s, c) => s + c.tot.all, 0); const unknown = done.reduce((s, c) => s + c.tot.unknown + c.tot.checkUnknown, 0); const r = { chunks: done, plans, total, unknown, fits: total <= budget + 0.005, budget };
    if (!best || (r.fits && !best.fits) || (r.fits === best.fits && r.total < best.total)) best = r;
    if (best.fits) break; tight = Math.max(0.35, Math.min(tight * 0.85, (tight * budget) / total));
  }
  return best.fits || !polish ? best : refine(best, { stock, budget, cx, profile, locked, ms: polish, rnd, now, onStep: (p) => onStep('fin', p, 1) });
}

// Budget trop court : ce que donneraient des changements simples, chiffrés avec le vrai calcul
export function adapt(chunks, stock, cx, budget, snacks) {
  const cost = ({ snack, days = [] }) => { const plans = {}; const l = chunks.map((c) => { const plan = (plans[c.week] ||= clone(c.plan)); for (const d of c.dates) { const day = plan.days[d]; if (!day) continue; if (snack && day.snack && !day.snack.pin) delete day.snack; if (days.includes(jsDay(d)) && day.lunch && !day.lunch.custom && !cx.eaten?.has(`${d}|lunch`)) goOut(plan, d, 'lunch', 'crous'); } return { ...c, plan }; }); return project(l, stock, cx).reduce((s, c) => s + c.tot.all, 0); };
  const home = [1, 2, 3, 4, 5].filter((j) => chunks.some((c) => c.dates.some((d) => jsDay(d) === j && c.plan.days[d]?.lunch && !c.plan.days[d].lunch.custom))); const out = [];
  const least = (snack) => { for (let n = 1; n <= home.length; n++) { const days = home.slice(0, n); const total = cost({ snack, days }); if (total <= budget || n === home.length) return { snack, days, total }; } return null; };
  if (snacks) out.push({ snack: true, total: cost({ snack: true }) }); if (!out[0] || out[0].total > budget) { const a = least(false); if (a) out.push(a); if (snacks && a && (a.total > budget || a.days.length > 2)) { const b = least(true); if (b) out.push(b); } }
  return out;
}

// Un prix manque : la recette ne peut pas entrer dans un budget que l'on promet de tenir
export const priced = (rec, cx) => parts(rec).every((x) => x.opt || priceOf(x.key, cx.store, cx) || cx.stock?.get(x.key) > 0);
export const mealsIn = (chunks) => chunks.reduce((n, c) => n + c.dates.reduce((k, d) => k + ['breakfast', 'lunch', 'dinner', 'snack'].filter((s) => R[c.plan?.days[d]?.[s]?.r]).length, 0), 0);
