// Courses : liste sans doublons, budget, menus selon le budget, placards et enseignes.
// Tous les calculs sont dans js/core/shopping.js ; ici, seulement l'affichage et les gestes.
import { empty } from '../art/blank.js';
import { state, getWeekPlan, savePlan, getDay, saveProfile, saveSettings, savePantry, savePrices, allPlans, allDays, targetNow } from '../core/state.js';
import { today, addDays, dayName, shortDate, monthName, parse, diffDays, DAY_LABELS } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { plate, emptyPlate } from '../art/plates.js';
import { esc, toast, openSheet, confirmSheet, switchInput, bar } from '../core/ui.js';
import { R, SLOTS } from '../data/recipes.js';
import { ING, PANTRY, norm, resolve, parseEntry, toBase, showQty, packLabel } from '../data/ingredients.js';
import * as S from '../core/shopping.js';
import * as M from '../core/month.js';
import { budgetBlock, monthListView, rangeLabel, shopHint, whenBar, monthComposeView, monthDraft } from './month.js';
import { ASIA, onlyAsia } from '../data/asia.js';
import { asiaUses, starter } from '../core/library.js';
import { isFor } from '../data/recipes.js';
import { uid } from '../core/db.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import { pauseNote } from './pause.js';
import { app } from '../app.js';

let scope = 'rest';       // rest = cette semaine, dès aujourd'hui | next | c:AAAA-MM-JJ (une semaine du mois) | m:AAAA-MM (tout un mois)
let showHave = false;     // produits déjà chez toi
let draft = null;         // réglages du générateur
let offer = null;         // proposition en cours
const locked = new Set(); // repas à garder d'une proposition à l'autre
let cur = {};             // dernier calcul affiché

export const money = (n) => (n == null ? '' : `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`);
export const about = (n) => (n == null ? '' : `env. ${money(n)}`);
export const num = (v) => { const n = Number(String(v ?? '').trim().replace(/\s|€/g, '').replace(',', '.')); return String(v ?? '').trim() && Number.isFinite(n) && n >= 0 ? n : null; };
export const many = (n, one, plur = `${one}s`) => `${n} ${n > 1 ? plur : one}`;
const store = (id) => esc(S.storeName(id, state.profile));

// Contexte de calcul : profil, placards, prix, repas déjà pris ou pris ailleurs
export async function context(dates, plan) {
  const away = new Set(); const eaten = new Set();
  await Promise.all(dates.map(async (d) => { const m = (await getDay(d)).meals || {}; for (const [s, x] of Object.entries(m)) (x.status === 'other' ? away : eaten).add(`${d}|${s}`); }));
  // Dernier achat de chaque produit d'Asie, toutes semaines sauf celle-ci : ces paquets durent, on ne les rachète pas d'office
  const recent = {}; for (const p of await allPlans()) if (p.id !== plan?.id) for (const [k, b] of Object.entries(p.shopping?.bought || {})) if (ASIA[k] && b.date && !(recent[k] > b.date)) recent[k] = b.date;
  return { today: today(), recent, people: state.profile.people || 1, eco: !!state.settings.shopEco, tier: state.settings.priceTier, prices: state.prices, pantry: state.pantry,
    store: plan?.shopping?.store || state.profile.stores?.[0] || null, away, eaten, memo: new Map() };
}
// Tous les écrans partent d'ici : la suite des semaines, ce qu'il reste chez soi, et le budget
export async function load(sc = scope) {
  const t = today(); const month = S.budgetMode(state.profile.budget) === 'month'; const now = t.slice(0, 7); const isMonth = sc.startsWith('m:');
  let chunks = M.chunksOf(t, M.monthEnd(M.nextMonth(now)), month || isMonth); const open = (d) => !paused('courses', d);
  const at = isMonth ? -1 : Math.max(0, sc === 'next' ? 1 : sc.startsWith('c:') ? chunks.findIndex((c) => c.dates.includes(sc.slice(2))) : 0); if (!isMonth) { await getWeekPlan(t); await getWeekPlan(chunks[at].week); }
  const plans = await allPlans(); const known = new Set(plans.map((p) => p.id)); const raw = {};
  for (const c of chunks) if (known.has(c.week)) { raw[c.week] ||= await getWeekPlan(c.week); c.raw = raw[c.week]; c.plan = awake(c.raw); c.dates = c.dates.filter((d) => open(d) && !(paused('menus', d) && !Object.keys(c.plan.days[d] || {}).length)); }
  const logs = await allDays(); const away = new Set(); const eaten = new Set(); for (const x of logs) for (const [s, m] of Object.entries(x.meals || {})) (m.status === 'other' ? away : eaten).add(`${x.id}|${s}`);
  const target = isMonth ? null : chunks[at]; const cx0 = { ...await context([], target?.raw), away, eaten };
  const stock = M.stockNow(plans.map((p) => awake(raw[p.id] || p)), state.pantry, cx0); const full = chunks.filter((c) => c.dates.length); const proj = M.project(full, stock, cx0);
  const mine = isMonth ? proj.filter((c) => c.month === sc.slice(2)) : []; const hit = target && proj.find((c) => c.week === target.week && c.month === target.month && c.dates[0] === target.dates[0]);
  const list = isMonth ? M.mergeLists(mine) : hit?.list || { lines: [], gone: [], families: [] }; const cx = hit ? { ...cx0, stock: hit.stock, second: hit.second } : cx0;
  const weekDates = target?.weekDates || []; const ref = isMonth ? sc.slice(2) : target.month; const tot = S.totals(list);
  const budget = month || isMonth ? M.monthBudget({ amount: month ? state.profile.budget?.month : null, month: ref, plans, chunks: proj }) : S.budgetFor(state.profile.budget, target.raw, plans, weekDates, t);
  if (budget.mode !== 'month') Object.assign(budget, { forecast: tot.all, after: budget.amount ? budget.left - tot.all : null, unknown: tot.unknown + tot.checkUnknown, missing: [], pct: budget.amount ? budget.spent / budget.amount : 0 });
  cur = { scope: sc, plan: target?.raw || raw[M.chunksOf(t, t)[0].week], dates: isMonth ? mine.flatMap((c) => c.dates) : target.dates, weekDates, cx, list, tot, budget, chunks: proj, stock, month: isMonth ? sc.slice(2) : null, first: chunks.slice(0, 3) }; return cur;
}
const shopOf = (plan) => { plan.shopping ||= S.emptyShop(); plan.shopping.checked ||= {}; plan.shopping.extras ||= []; return plan.shopping; };
async function edit(fn) { const shop = shopOf(cur.plan); fn(shop); await savePlan(cur.plan); app.refresh(); }

const scopeBar = (c) => { const m = today().slice(0, 7); const all = [['rest', 'Cette semaine'], ['next', 'Semaine suivante'], [`m:${m}`, monthName(m).split(' ')[0]], [`m:${M.nextMonth(m)}`, monthName(M.nextMonth(m)).split(' ')[0]]]; if (scope.startsWith('c:')) all.splice(2, 0, [scope, rangeLabel(c.dates)]);
  return `<div class="chips" role="group" aria-label="Période">${all.map(([k, l]) => `<button class="chip" data-a="shScope" data-v="${k}" aria-pressed="${scope === k}">${l}</button>`).join('')}</div>`; };

export const sourceNote = () => `<p class="hint">Prix estimés, pas les prix du jour : ${S.PRICE_META.count.toLocaleString('fr-FR')} relevés réels en France, <a href="${S.PRICE_META.url}" target="_blank" rel="noopener">Open Prices</a> (Open Food Facts), mis à jour le ${shortDate(S.PRICE_META.updated)} ${S.PRICE_META.updated.slice(0, 4)}, hors promotions. Produits japonais : tarifs publics de deux épiceries (${S.ASIA_META.shops}), relevés le ${shortDate(S.ASIA_META.updated)}.${diffDays(S.PRICE_META.updated, today()) > 120 ? ' Ils commencent à dater : les tiens, notés en magasin, seront plus justes.' : ''}</p>`;
export function priceLabel(p) {
  if (!p) return 'Prix inconnu';
  const when = shortDate(p.date);
  if (p.src === 'perso' || p.src === 'perso-autre') return `Ton prix${p.store ? `, ${store(p.store)}` : ''}, le ${when}${p.promo ? ', en promotion' : ''}`;
  if (p.src === 'asie') return `Tarif courant de deux épiceries asiatiques, ${many(p.n, 'produit comparé', 'produits comparés')}, le ${when}`;
  return `${p.src === 'store' ? `Relevé en magasin (${store(cur.cx?.store)})` : 'Prix habituel, toutes enseignes'}, ${many(p.n, 'relevé')}, le dernier le ${when}`;
}

// ---------------- Liste ----------------
const favs = () => state.profile.stores || [];
const MAIN = ['leclerc', 'lidl', 'carrefour', 'aldi', 'intermarche', 'auchan'];
function advice() {
  const { list, cx, plan } = cur; const f = [...new Set([...(plan.shopping?.store ? [plan.shopping.store] : []), ...favs()])]; const base = f.length ? f : MAIN;
  return { ...S.storeAdvice(list.lines, base, S.allStores(state.profile).map((s) => s.id).filter((id) => !base.includes(id) && !['biocoop', 'naturalia'].includes(id)), cx), chosen: !!f.length };
}
function storeLine(a) {
  if (!cur.tot.buy) return '';
  const { best } = a;
  const txt = !best ? 'Pas encore assez de prix connus dans tes enseignes pour les départager. Note quelques prix en magasin et la comparaison s’affinera.'
    : a.close ? `${store(best.id)} et ${store(a.fav.filter((r) => r.enough)[1].id)} reviennent à peu près au même pour cette liste.`
      : a.fav.filter((r) => r.enough).length > 1 ? `Pour cette liste, ${store(best.id)} semble être l’option la plus économique, ${about(best.total)}.`
        : `${store(best.id)} : ${about(best.total)}. C’est la seule de ces enseignes dont assez de prix sont connus.`;
  return sec('Où faire ces courses', `<p style="max-width:60ch">${txt}</p><p class="hint">Ta liste est estimée ${cur.cx.store ? `aux prix de ${store(cur.cx.store)}, ou au prix habituel quand ils manquent` : 'au prix habituel, toutes enseignes confondues'}.</p>
    ${a.split ? `<p class="note sage">${icon('spark')}<span>En prenant ${many(a.split.moved.length, 'produit')} chez ${store(a.split.b)} et le reste chez ${store(a.split.a)}, tu pourrais économiser environ ${money(a.split.save)}. À voir selon le trajet.</span></p>` : ''}
    ${a.other && a.chosen ? `<p class="hint">Hors de tes habitudes, ${store(a.other.id)} ferait gagner environ ${money(a.other.save)}, si c’est sur ton chemin.</p>` : ''}
    <div class="row wrap"><button class="txt-btn" data-a="shStores">Comparer et choisir${icon('right')}</button></div>`);
}

// Autres recettes faisables qui utilisent le produit : ce qui justifie d'en acheter un paquet
const reuse = (l) => { const x = asiaUses((r) => isFor(r, state.profile)).find((a) => a.id === l.id); return x ? [...x.need, ...x.maybe].filter((r) => !l.recipes.includes(r.id)).length : 0; };
export const lineSub = (l) => {
  const b = [];
  if (l.recipes.length) b.push(l.recipes.length > 1 ? many(l.recipes.length, 'recette') : R[l.recipes[0]].name);
  else if (l.status === 'done' && !l.extras) b.push('Plus au menu');
  const d = l.id && ING[l.id]; if (l.status === 'buy' && d?.pack > 1 && d.u !== '' && l.buy > l.rest * 1.1) b.push(`il t’en faut ${showQty(l.rest, d.u)}`);
  if (l.price?.src === 'store' && l.status === 'buy') b.push(`prix relevé chez ${S.storeName(cur.cx.store, state.profile)}`); else if (l.price?.src === 'perso' && l.status === 'buy') b.push('ton prix');
  if (l.optional) b.push('facultatif'); if (l.recent && l.status === 'check') b.push(`acheté le ${shortDate(l.recent)}`);
  const more = ASIA[l.id] && l.status === 'buy' ? reuse(l) : 0; if (more) b.push(`sert dans ${many(more, 'autre recette', 'autres recettes')}`);
  if (l.replaces) b.push(`remplace : ${l.replaces.join(', ').toLowerCase()}`);
  return b.join(', ');
};
function row(l) {
  const done = l.status === 'done'; const q = done ? (l.bought?.qty ?? (l.need || null)) : l.buy;
  return `<div class="shop-item ${done ? 'done' : ''}">
    <button class="shop-tick" data-a="shTick" data-k="${esc(l.key)}" role="checkbox" aria-checked="${done}" aria-label="${esc(l.name)}, acheté"><span class="check ${done ? 'on' : ''}">${icon('check')}</span></button>
    <button class="shop-main" data-a="shItem" data-k="${esc(l.key)}"><span class="grow"><span class="shop-name">${esc(l.name)}</span><span class="hint">${esc(lineSub(l))}</span></span>
      <span class="shop-q num"><b>${esc(l.label && !l.recipes.length ? l.label : packLabel(l.id, q, l.u))}</b><span class="hint">${done ? (l.bought?.rc ? 'sur le ticket' : l.bought?.price != null ? (l.bought.est ? `${about(l.bought.price)}, à confirmer` : `${money(l.bought.price)} payé`) : 'prix à noter') : l.cost != null ? about(l.cost) : 'prix inconnu'}</span></span></button></div>`;
}

// Deux magasins, deux totaux : le détour se décide en connaissance de cause
function tripNote(items, vis) {
  const sum = (l) => l.filter((x) => x.status === 'buy').reduce((s, x) => s + (x.cost || 0), 0); const no = items.filter((x) => x.status === 'buy' && x.cost == null).length; const here = sum(items);
  return `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-2)">${here || no ? `Ici\u00a0: ${here ? about(here) : 'prix inconnu'}${here && no ? `, ${many(no, 'prix inconnu', 'prix inconnus')}` : ''}. Au supermarché\u00a0: ${about(sum(vis.filter((x) => !items.includes(x))))}. ` : ''}Ces paquets durent plusieurs semaines. <a href="#/nutrition/epicerie">Alternatives et conservation</a></p>`;
}

// ---------------- Petit placard asiatique ----------------
function asiaSheet(id) {
  const x = asiaUses((r) => isFor(r, state.profile)).find((a) => a.id === id); if (!x) return;
  const rows = (l) => `<div class="list">${l.map((r) => `<a class="list-item" href="#/nutrition/recette/${r.id}">${plate(r.id)}<span class="grow nm">${esc(r.name)}</span>${icon('right', 'chev')}</a>`).join('')}</div>`;
  openSheet({ title: esc(ING[id].n), body: `<b>Conservation</b><p class="muted">${esc(x.how)}.</p><b>À la place</b><p class="muted">${esc(x.alt)}.</p>${x.need.length ? `<b>Dans ces recettes</b>${rows(x.need)}` : ''}${x.maybe.length ? `<b>Facultatif dans celles-ci</b>${rows(x.maybe)}` : ''}` });
}
export async function asiaView() {
  await load('rest'); const cx = await context([], await getWeekPlan(today())); const ok = (r) => isFor(r, state.profile); const list = asiaUses(ok).filter((x) => x.need.length + x.maybe.length); const st = starter(ok);
  const pack = (id) => { const d = ING[id]; const p = S.priceOf(id, cx.store, cx); return p ? `env. ${money(p.per * (d.pack || 1))}` : 'prix inconnu'; };
  const total = st.ids.reduce((s, id) => { const p = S.priceOf(id, cx.store, cx); return s + (p ? p.per * (ING[id].pack || 1) : 0); }, 0);
  const links = (l) => l.map((r) => `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>`).join(', ');
  const one = (x) => `<div class="shop-item"><button class="shop-main" data-a="asInfo" data-k="${esc(x.id)}"><span class="grow"><span class="shop-name">${esc(ING[x.id].n)}</span><span class="hint num">${ING[x.id].pack > 1 ? `${esc(showQty(ING[x.id].pack, ING[x.id].u))}, ` : ''}${pack(x.id)}, ${many(x.need.length + x.maybe.length, 'recette')}${x.need.length ? '' : ', facultatif'}</span></span></button>
    <button class="chip" data-a="paTap" data-k="${esc(x.id)}" aria-pressed="${!!state.pantry[x.id] && state.pantry[x.id].qty !== 0}">J’en ai</button></div>`;
  return page(banner({ tone: 'butter', back: 'nutrition/courses', title: 'Épicerie asiatique', sub: 'Peu de produits, qui servent souvent. Rien n’est obligatoire.' }), `
    ${st.recipes.length ? sec('Pour commencer', `<p style="max-width:60ch">${esc(st.ids.map((id, i) => (i ? ING[id].n.toLowerCase() : ING[id].n)).join(', '))} : environ <b class="num">${money(total)}</b> en tout, pour ${many(st.recipes.length, 'recette')} complètes et des paquets qui durent plusieurs mois.</p><p class="hint">${links(st.recipes)}</p>
      <button class="btn small" data-a="asAdd">Ajouter à mes courses</button>`) : ''}
    <div class="shop-cols">${sec('En épicerie asiatique', list.filter((x) => onlyAsia(x.id)).map(one).join(''))}${sec('Souvent aussi au supermarché', list.filter((x) => !onlyAsia(x.id)).map(one).join(''))}</div>
    <section class="sec">${sourceNote()}</section>`);
}

export async function shoppingView() {
  const c = await load(); if (c.month) return monthListView(c, scopeBar(c)); const { list, tot } = c; const vis = list.lines.filter((l) => l.status === 'buy' || l.status === 'done');
  const check = list.lines.filter((l) => l.status === 'check'); const have = list.lines.filter((l) => l.status === 'have');
  const total = tot.buy + tot.done; const near = list.families;
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Courses', sub: total ? `${tot.done} article${tot.done > 1 ? 's' : ''} sur ${total} acheté${tot.done > 1 ? 's' : ''}` : '' }), `
    ${pauseNote(['courses', 'menus'], 'Les jours en pause ne demandent aucun achat. Tu peux toujours ajouter des articles.')}
    <section class="sec">${budgetBlock(c)}</section>
    <section class="sec">${scopeBar(c)}<p class="hint" style="margin:var(--sp-3) 0 0">Pour les repas ${c.dates.length ? `du ${rangeLabel(c.dates, true)}` : 'de cette période'}. ${shopHint(c.dates)}</p></section>
    <section class="sec"><div class="sec-h"><h2>Ma liste</h2><a class="link" href="#/nutrition/placards">Ce que j’ai déjà</a></div>
      ${tot.buy + check.length ? `<p class="num" style="margin:calc(-1 * var(--sp-1)) 0 var(--sp-3)"><b>${about(tot.all)}</b> à prévoir pour cette liste${check.length ? `, dont ${about(tot.check)} à vérifier chez toi` : ''}${tot.unknown + tot.checkUnknown ? `. ${many(tot.unknown + tot.checkUnknown, 'produit')} sans prix connu, à ajouter` : ''}.</p>` : ''}
      <div class="row" style="max-width:480px"><input id="extra" class="input grow" placeholder="Ex. 6 œufs, 500 g de riz" aria-label="Ajouter un article" autocomplete="off">
        <button class="icon-btn solid" data-a="shAdd" aria-label="Ajouter">${icon('plus')}</button></div>
      ${near.length || c.cx.eco ? `<div class="row between" style="max-width:480px;margin-top:var(--sp-4)"><div class="grow"><b>Regrouper les produits proches</b><div class="hint">${near.length ? esc(near.map((g) => g.join(' et ')).join(' ; ')) : 'Un seul paquet au lieu de plusieurs'}</div></div>${switchInput('shEco', c.cx.eco, 'Regrouper les produits proches')}</div>` : ''}
      ${total && !tot.buy ? `<div class="who-line"><span aria-hidden="true">${figure('@bravo', { live: true, box: '52 -12 96 158', bare: true })}</span><p>Tout est dans le panier.</p></div>` : ''}</section>
    <div class="shop-cols">${S.groupByAisle(vis).map((g) => sec(esc(g.label), `${g.aisle === 'asie' ? tripNote(g.items, vis) : ''}${g.items.map(row).join('')}`)).join('') || empty('Rien à acheter pour ces jours.', { art: 'panier' })}
    ${check.length ? sec('À vérifier dans tes placards', `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-2)">Comptés dans la prévision tant que tu n’as pas répondu${tot.check ? ` (${about(tot.check)})` : ''}.</p>${check.map((l) => `<div class="shop-item"><button class="shop-main" data-a="shItem" data-k="${esc(l.key)}"><span class="grow"><span class="shop-name">${esc(l.name)}</span><span class="hint">${esc([packLabel(l.id, l.buy, l.u), l.cost != null ? about(l.cost) : l.buy ? 'prix inconnu' : ''].filter(Boolean).join(', '))}</span></span></button>
      <button class="chip" data-a="shHave" data-k="${esc(l.key)}">J’en ai</button><button class="chip" data-a="shWant" data-k="${esc(l.key)}">À acheter</button></div>`).join('')}`) : ''}</div>
    ${storeLine(advice())}
    <section class="sec">${sourceNote()}
      <div class="row wrap" style="margin-top:var(--sp-2);gap:var(--sp-1) var(--sp-4)"><a class="txt-btn" href="#/nutrition/epicerie">Épicerie asiatique</a>${have.length ? `<button class="txt-btn" data-a="shShowHave" aria-expanded="${showHave}">${many(have.length, 'produit')} déjà chez toi</button>` : ''}
      ${list.gone.length ? `<button class="txt-btn" data-a="shRestore">Remettre ${many(list.gone.length, 'article retiré', 'articles retirés')}</button>` : ''}
      ${tot.done ? '<button class="txt-btn" data-a="shClear">Tout décocher</button>' : ''}</div>
      ${showHave && have.length ? `<p class="muted">${esc(have.map((l) => l.name).join(', '))}</p>` : ''}</section>`);
}

const lineOf = (key) => cur.list.lines.find((l) => l.key === key);

// ---------------- Fiche d'un article ----------------
function itemSheet(key) {
  const first = lineOf(key); if (!first) return;
  let q = first.need; const d = first.id && ING[first.id]; const step = first.u === 'g' ? 50 : first.u === 'ml' ? 100 : 1;
  const opts = S.allStores(state.profile); const sel = cur.cx.store || '';
  const paidQty = () => (first.status === 'done' ? first.bought?.qty || first.need : first.buy || first.need) || d?.pack || 1;
  const body = () => {
    const l = first; const uses = l.uses.filter((u) => cur.dates.includes(u.date)); const per = l.price && (l.u === 'g' || l.u === 'ml' ? `${money(l.price.per * 1000)} le ${l.u === 'g' ? 'kilo' : 'litre'}` : `${money(l.price.per)} l’unité`);
    return `${l.status !== 'done' && l.buy ? `<p><b>À acheter : ${esc(packLabel(l.id, l.buy, l.u))}</b>${l.cost != null ? `, ${about(l.cost)}` : ''}</p>` : ''}${l.status === 'done' || cur.month ? '' : `<div class="row between"><div><b>Quantité nécessaire</b><div class="hint">${l.have > 0 && Number.isFinite(l.have) ? `Une fois retiré ce qu’il te reste (${esc(showQty(l.have, l.u))}).` : ''}</div></div>
      <div class="stepper"><button data-a="q" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${esc(showQty(q, l.u) || '0')}</span><button data-a="q" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
      ${Math.abs(q - l.need) > 1e-6 ? '<button class="btn small block" style="margin-top:var(--sp-3)" data-a="okQ">Enregistrer cette quantité</button>' : ''}<div class="divider"></div>`}
      ${uses.length ? `<b>Pour ces recettes</b><div class="list" style="margin:var(--sp-2) 0 0">${uses.map((u) => `<a class="list-item" href="#/nutrition/recette/${u.r}">${plate(u.r)}<span class="grow"><span class="nm">${esc(R[u.r].name)}</span><br><span class="subtle">${dayName(u.date)}, ${SLOTS[u.slot].label.toLowerCase()}</span></span><span class="subtle num">${esc(l.u === 'g' || l.u === 'ml' ? showQty(u.q, l.u) : `${u.q.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${l.u}`)}</span></a>`).join('')}</div><div class="divider"></div>` : ''}
      ${ASIA[l.id] ? `<b>${onlyAsia(l.id) ? 'En épicerie asiatique' : 'Au supermarché ou en épicerie asiatique'}</b><p class="hint" style="margin:var(--sp-1) 0 0">${esc(ASIA[l.id].how)}. À la place : ${esc(ASIA[l.id].alt)}.</p><div class="divider"></div>` : ''}
      <b>Prix</b><p class="hint" style="margin:var(--sp-1) 0 var(--sp-3)">${per ? `${per}. ` : ''}${esc(priceLabel(l.price)).replace(/\.$/, '')}.</p>
      <div class="input-row"><div class="field"><label for="it-p">Prix payé ou vu (€)</label><input id="it-p" class="input" inputmode="decimal" placeholder="Ex. 2,19" value="${l.bought?.price != null && !l.bought.est ? esc(String(l.bought.price).replace('.', ',')) : ''}"></div>
        <div class="field"><label for="it-q">Pour ${l.u === 'g' ? '(g)' : l.u === 'ml' ? '(ml)' : l.u ? `(${esc(l.u)}s)` : '(nombre)'}</label><input id="it-q" class="input" inputmode="decimal" value="${esc(String(Math.round(paidQty())))}"></div></div>
      <div class="field"><label for="it-s">Magasin</label><select id="it-s" class="input"><option value="">Non précisé</option>${opts.map((s) => `<option value="${esc(s.id)}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <label class="row" style="margin-bottom:var(--sp-4)"><input id="it-promo" type="checkbox"> <span>C’est une promotion <span class="hint">(utilisée 7 jours seulement)</span></span></label>
      <button class="btn block" data-a="price">Enregistrer ce prix</button>
      <div class="row wrap" style="margin-top:var(--sp-3);gap:var(--sp-1) var(--sp-4)"><button class="txt-btn" data-a="have">J’en ai déjà</button>${cur.month ? '' : '<button class="txt-btn" data-a="del">Retirer de la liste</button>'}</div>`;
  };
  const sheet = openSheet({ title: esc(first.name), body, actions: {
    q: (el) => { q = Math.max(0, (Math.round(q / step) + Number(el.dataset.d)) * step); sheet.update(body); },
    // On garde l'écart avec les recettes : si le menu change, la quantité suit
    okQ: async () => { sheet.close(); await edit((s) => { s.delta = { ...(s.delta || {}), [key]: (s.delta?.[key] || 0) + q - first.need }; }); toast('Quantité modifiée'); },
    price: async () => {
      const p = num(document.getElementById('it-p').value); const n = num(document.getElementById('it-q').value);
      if (p == null || !n) { toast('Indique un prix et une quantité', 'alert'); return; }
      const st = document.getElementById('it-s').value || null; const promo = document.getElementById('it-promo').checked;
      await savePrices([...state.prices.filter((x) => !(x.key === key && x.store === st && x.date === today())), { key, name: first.name, store: st, price: p, qty: n, date: today(), promo, at: Date.now() }]);
      sheet.close(); await edit((s) => { if (s.bought?.[key]) s.bought[key] = { ...s.bought[key], price: p, qty: n, est: false, store: st }; }); toast('Prix enregistré');
    },
    have: async () => { sheet.close(); await haveIt(key); },
    del: async () => { sheet.close(); await edit((s) => { s.extras = s.extras.filter((e) => !(first.extras || []).some((x) => x.id === e.id)); if (first.uses.length) s.removed = { ...(s.removed || {}), [key]: true }; if (s.bought) delete s.bought[key]; }); toast('Retiré de la liste'); },
  } });
}
async function haveIt(key) { const l = lineOf(key); await savePantry({ ...state.pantry, [key]: { name: l.name, qty: null, at: Date.now() } }); toast('Noté dans Ce que j’ai déjà'); app.refresh(); }

// ---------------- Budget ----------------
function budgetSheet() {
  const b = { ...(state.profile.budget || {}) }; let mode = S.budgetMode(b); const v = (x) => (x == null ? '' : String(x).replace('.', ',')); let days = [...(state.profile.shopDays || [])];
  const has = { month: 'Budget mensuel', week: 'Budget hebdomadaire', custom: 'Budget d’une période' }; let typed = null;
  const body = () => `<div class="segmented" style="margin-bottom:var(--sp-4)">${[['month', 'Mensuel'], ['week', 'Hebdomadaire'], ['custom', 'Dates précises']].map(([k, l]) => `<button data-a="m" data-v="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>
    <div class="field"><label for="bu-a">${has[mode]} (€)</label><input id="bu-a" class="input" inputmode="decimal" placeholder="Ex. ${mode === 'week' ? 25 : 100}" value="${esc(typed ?? v(mode === 'custom' ? b.custom?.amount : b[mode]))}"></div>
    <p class="hint">${mode === 'month' ? 'Le total de toutes tes courses du 1er au dernier jour du mois.' : mode === 'week' ? 'Ce montant se renouvelle chaque semaine.' : 'Le total des courses entre ces deux dates.'}</p>
    ${mode === 'custom' ? `<div class="input-row"><div class="field"><label for="bu-f">Du</label><input id="bu-f" type="date" class="input" value="${esc(b.custom?.from || today())}"></div><div class="field"><label for="bu-t">Au</label><input id="bu-t" type="date" class="input" value="${esc(b.custom?.to || addDays(today(), 13))}"></div></div>` : ''}
    <div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Mes jours de courses (facultatif)</div><div class="chips wrap" style="margin-bottom:var(--sp-4)">${DAY_LABELS.map((d) => `<button class="chip" data-a="day" data-v="${d.js}" aria-pressed="${days.includes(d.js)}">${d.label}</button>`).join('')}</div>
    <button class="btn block" data-a="ok">Enregistrer</button>${(mode === 'custom' ? b.custom : b[mode]) ? '<button class="txt-btn" style="margin-top:var(--sp-3)" data-a="none">Ne plus suivre de budget</button>' : ''}`;
  // Changer de budget ne touche ni aux achats notés, ni aux anciens montants des autres périodes
  const save = async (val) => { await saveProfile({ budget: { ...b, mode, [mode]: val }, shopDays: days }); sheet.close(); app.refresh(); };
  const hold = () => { typed = document.getElementById('bu-a')?.value ?? null; };
  const sheet = openSheet({ title: 'Mon budget courses', body, actions: {
    m: (el) => { mode = el.dataset.v; typed = null; sheet.update(body); },
    day: (el) => { hold(); const n = Number(el.dataset.v); days = days.includes(n) ? days.filter((x) => x !== n) : [...days, n]; sheet.update(body); },
    ok: async () => {
      const a = num(document.getElementById('bu-a').value); if (!a) { toast('Indique un montant', 'alert'); return; }
      if (mode !== 'custom') { await save(a); toast(mode === 'month' ? 'Budget mensuel enregistré' : 'Budget hebdomadaire enregistré'); return; }
      const from = document.getElementById('bu-f').value; const to = document.getElementById('bu-t').value;
      if (!from || !to || to < from) { toast('Vérifie les dates', 'alert'); return; }
      await save({ amount: a, from, to }); toast('Budget enregistré');
    },
    none: () => save(null),
  } });
}

// ---------------- Enseignes ----------------
function storesSheet() {
  const a = advice(); const now = cur.plan.shopping?.store; const isFav = (id) => favs().includes(id);
  const line = (r) => `<button class="list-item" data-a="pick" data-id="${esc(r.id)}"><span class="grow"><span class="nm">${store(r.id)}</span><br><span class="subtle">${r.known ? `${r.known} prix connu${r.known > 1 ? 's' : ''} sur ${r.of}${r.enough ? '' : ', trop peu pour comparer'}` : 'Aucun prix connu pour cette liste'}</span></span>
    <span class="num">${r.enough ? about(r.total) : ''}</span>${(cur.cx.store === r.id) ? `<span class="check on">${icon('check')}</span>` : ''}</button>`;
  const sheet = openSheet({ title: 'Comparer les enseignes', body: `<p class="muted">Touche une enseigne pour faire ces courses là-bas : les prix de la liste s’y adaptent. Tes habitudes ne changent pas.</p>
    <b>${a.chosen ? 'Mes enseignes' : 'Grandes enseignes'}</b><div class="list">${a.fav.map(line).join('')}</div>
    ${now ? `<div class="row wrap" style="gap:var(--sp-1) var(--sp-4)">${isFav(now) ? '' : `<button class="txt-btn" data-a="keep">Ajouter ${store(now)} à mes enseignes</button>`}<button class="txt-btn" data-a="reset">Revenir à mes habitudes</button></div>` : ''}
    <div class="divider"></div><b>Autres enseignes</b><div class="list">${a.out.map(line).join('')}</div>
    <p class="hint" style="margin-top:var(--sp-3)">Un produit sans prix connu dans une enseigne est compté au prix habituel. Les marques et les formats varient d’un magasin à l’autre : c’est une tendance, pas un ticket de caisse. TATAKAE ne connaît pas les distances.</p>
    <a class="txt-btn" href="#/reglages/enseignes">Mes enseignes préférées${icon('right')}</a>`, actions: {
    pick: async (el) => { sheet.close(); await edit((s) => { s.store = el.dataset.id; }); toast(`Prix de ${S.storeName(el.dataset.id, state.profile)}`); },
    reset: async () => { sheet.close(); await edit((s) => { delete s.store; }); },
    keep: async () => { await saveProfile({ stores: [...favs(), now] }); sheet.close(); toast('Ajouté à tes enseignes'); app.refresh(); },
  } });
}

export function storesView() {
  const f = favs(); const rest = S.allStores(state.profile).filter((s) => !f.includes(s.id)); const custom = new Set((state.profile.customStores || []).map((s) => s.id));
  return page(banner({ tone: 'plain', back: 'reglages', title: 'Mes enseignes préférées', sub: 'Utilisées en priorité pour estimer et comparer tes courses.' }), `<div class="settings">
    <section class="sec"><h2 style="margin-bottom:var(--sp-2)">Dans l’ordre</h2>${f.length ? `<div class="list">${f.map((id, i) => `<div class="list-item"><span class="num subtle">${i + 1}</span><span class="grow nm">${store(id)}</span>
      <button class="icon-btn ghost" data-a="stUp" data-id="${esc(id)}" ${i ? '' : 'disabled style="opacity:.3"'} aria-label="Monter ${store(id)}">${icon('up')}</button><button class="icon-btn ghost" data-a="stToggle" data-id="${esc(id)}" aria-label="Retirer ${store(id)}">${icon('x')}</button></div>`).join('')}</div><p class="hint">La première sert à estimer ta liste.</p>` : empty('Choisis les magasins où tu vas d’habitude.', { art: 'panier', row: true })}</section>
    <section class="sec"><h2 style="margin-bottom:var(--sp-3)">Ajouter</h2><div class="chips wrap">${rest.map((s) => `<button class="chip" data-a="stToggle" data-id="${esc(s.id)}">${icon('plus')}${esc(s.name)}</button>`).join('')}</div>
      <div class="row" style="margin-top:var(--sp-4)"><input id="st-new" class="input grow" placeholder="Autre enseigne" aria-label="Autre enseigne" autocomplete="off"><button class="btn small" data-a="stAdd">Ajouter</button></div>
      <p class="hint" style="margin-top:var(--sp-3)">Les prix connus varient selon l’enseigne : beaucoup pour E.Leclerc, moins pour Lidl, très peu pour Aldi.${custom.size ? ' Pour un magasin ajouté à la main, seuls tes propres prix comptent.' : ''}</p></section></div>`);
}
export const storesActions = {
  async stToggle(el) { const { id } = el.dataset; await saveProfile({ stores: favs().includes(id) ? favs().filter((x) => x !== id) : [...favs(), id] }); app.refresh(); },
  async stUp(el) { const l = [...favs()]; const i = l.indexOf(el.dataset.id); if (i > 0) [l[i - 1], l[i]] = [l[i], l[i - 1]]; await saveProfile({ stores: l }); app.refresh(); },
  async stAdd() {
    const name = document.getElementById('st-new').value.trim(); if (!name) return;
    const same = S.allStores(state.profile).find((s) => norm(s.name) === norm(name)); const id = same?.id || `m-${uid()}`;
    await saveProfile({ ...(same ? {} : { customStores: [...(state.profile.customStores || []), { id, name }] }), stores: favs().includes(id) ? favs() : [...favs(), id] }); app.refresh();
  },
};

// ---------------- Placards ----------------
export async function pantryView() {
  await load('rest'); const p = state.pantry; const left = cur.stock.at(today()); const known = new Set(PANTRY.flatMap((g) => g[2])); const mine = (k) => p[k] && p[k].qty !== 0; const u = (k) => ING[k]?.u || '';
  const bought = [...left.keys()].filter((k) => !mine(k)); const other = Object.keys(p).filter((k) => !known.has(k) && mine(k));
  const chip = (id) => { const x = p[id]; return `<button class="chip" data-a="paTap" data-k="${esc(id)}" aria-pressed="${!!mine(id)}">${esc(ING[id]?.n || x?.name || id)}${mine(id) && x.qty != null ? ` <span class="num">${left.has(id) ? esc(showQty(left.get(id), u(id))) : 'fini\u00a0?'}</span>` : ''}</button>`; };
  const nameOf = (k) => ING[k]?.n || p[k]?.name || cur.plan?.shopping?.bought?.[k]?.name || k.replace(/^x:|\|.*$/g, '');
  return page(banner({ tone: 'sage', back: 'nutrition/courses', title: 'Ce que j’ai déjà', sub: 'Déduit de tes courses, pour ne rien acheter en double.' }), `
    <section class="sec"><div class="row" style="max-width:480px"><input id="pa-new" class="input grow" placeholder="Ex. 300 g de riz" aria-label="Ajouter un aliment" autocomplete="off"><button class="icon-btn solid" data-a="paAdd" aria-label="Ajouter">${icon('plus')}</button></div>
      <p class="hint" style="margin-top:var(--sp-3)">Touche un aliment pour l’ajouter ou corriger la quantité. Sans quantité, TATAKAE considère que tu en as assez. Avec une quantité, il retire ce que tes repas prévus utilisent : c’est une estimation, à corriger quand tu veux.</p></section>
    ${bought.length ? sec('Reste estimé de tes achats', `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-3)">D’après ce que tu as coché et les repas prévus depuis.</p><div class="chips wrap">${bought.map((k) => `<button class="chip" data-a="paFix" data-k="${esc(k)}">${esc(nameOf(k))}${Number.isFinite(left.get(k)) ? ` <span class="num">${esc(showQty(left.get(k), u(k)))}</span>` : ''}</button>`).join('')}</div>`) : ''}
    <div class="shop-cols">${PANTRY.map(([, label, ids]) => sec(esc(label), `<div class="chips wrap">${ids.map(chip).join('')}</div>`)).join('')}${other.length ? sec('Autres', `<div class="chips wrap">${other.map(chip).join('')}</div>`) : ''}</div>`);
}
function pantrySheet(key) {
  const left = cur.stock?.at(today()).get(key); const x = { name: ING[key]?.n || cur.plan?.shopping?.bought?.[key]?.name || key.replace(/^x:|\|.*$/g, ''), ...state.pantry[key], ...(state.pantry[key]?.qty !== null && Number.isFinite(left) ? { qty: Math.round(left * 10) / 10 } : {}) }; const u = ING[key]?.u ?? '';
  const sheet = openSheet({ title: esc(ING[key]?.n || x.name), body: `<div class="field"><label for="pa-q">Quantité restante ${u === 'g' ? '(g)' : u === 'ml' ? '(ml)' : u ? `(${esc(u)}s)` : '(nombre)'}</label><input id="pa-q" class="input" inputmode="decimal" placeholder="Facultatif" value="${x.qty == null ? '' : esc(String(x.qty).replace('.', ','))}"></div>
    <button class="btn block" data-a="ok">Enregistrer</button><button class="txt-btn" style="margin-top:var(--sp-3)" data-a="none">Je n’en ai plus</button>`, actions: {
    ok: async () => { const q = num(document.getElementById('pa-q').value); await savePantry({ ...state.pantry, [key]: { name: x.name, qty: q, at: Date.now() } }); sheet.close(); app.refresh(); },
    none: async () => { await savePantry({ ...state.pantry, [key]: { name: x.name, qty: 0, at: Date.now() } }); sheet.close(); app.refresh(); },
  } });
}

// ---------------- Composer selon le budget ----------------
const composeScope = () => (scope === 'next' || scope.startsWith('c:') ? scope : 'rest');
export async function composeView(query = {}) {
  if (query.montant && draft?.asked !== query.montant) monthDraft.when = 'rest'; else if (query.mois && monthDraft.asked !== query.mois) monthDraft.when = `m:${today().slice(0, 7)}`;
  if (monthDraft.when.startsWith('m:')) return monthComposeView(query);
  scope = monthDraft.when; const c = await load(composeScope()); const b = c.budget;
  if (!draft) draft = { amount: null, eco: state.settings.shopEco ?? true, tier: state.settings.priceTier ?? 'eco' };
  if (query.montant && draft.asked !== query.montant) { draft.asked = query.montant; draft.amount = num(query.montant); offer = null; }
  if (draft.amount == null && b.left > 0) { const last = b.mode === 'month' ? diffDays(c.dates[0] || b.from, b.to) + 1 : diffDays(b.from, b.to) + 1; draft.amount = b.mode === 'week' ? Math.round(b.left * 100) / 100 : Math.floor((b.left * c.dates.length) / Math.max(c.dates.length, last)); } // part de ce qui reste
  if (offer && (offer.scope !== c.scope || offer.stamp !== c.plan.updatedAt)) offer = null; // planning changé entre-temps
  const p = state.profile; const outs = c.dates.reduce((n, d) => n + Object.values(c.plan.days[d] || {}).filter((m) => m.custom).length, 0);
  return page(banner({ tone: 'butter', backBtn: 'nutrition/courses', title: 'Préparer mes courses', sub: 'Des menus variés et la liste qui va avec, sans réduire les portions.' }), `<div class="split"><div>
    <section class="sec">${whenBar()}<p class="hint" style="margin:var(--sp-3) 0 var(--sp-4)">Repas du ${rangeLabel(c.dates, true)}.${b.mode === 'month' && b.amount ? ` Il te reste ${money(Math.max(0, b.left))} sur ton budget mensuel de ${money(b.amount)}.` : ''}</p>
      <div class="field"><label for="co-a">${b.mode === 'month' && b.amount ? 'Part du budget mensuel pour ces jours (€)' : 'J’ai pour ces courses (€)'}</label><input id="co-a" class="input" inputmode="decimal" placeholder="Ex. 20" data-c="coAmount" value="${draft.amount == null ? '' : esc(String(draft.amount).replace('.', ','))}"></div>
      <div class="row between"><b>Nombre de personnes</b><div class="stepper"><button data-a="coPeople" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${p.people || 1}</span><button data-a="coPeople" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div></section>
    ${sec('Repas hors de chez toi', `<p class="muted">${outs ? `${many(outs, 'repas', 'repas')} au CROUS, à l’extérieur ou libre${outs > 1 ? 's' : ''} : rien à acheter pour ${outs > 1 ? 'eux' : 'lui'}.` : 'CROUS, restaurant, famille… Indique-les pour ne rien acheter en trop.'}</p><a class="txt-btn" href="#/nutrition/planning">Modifier dans le planning${icon('right')}</a>`)}
    ${sec('Options', `${[['coBreakfast', 'Petits-déjeuners', '', p.breakfast], ['coSnacks', 'Collations', '', p.snacks], ['coDesserts', 'Un dessert au déjeuner et au dîner', '', p.desserts], ['coTier', 'Compter en premiers prix', 'Sinon, au prix médian, marques comprises.', draft.tier === 'eco'], ['coEco', 'Regrouper les produits proches', 'Un seul type de pâtes ou de riz, par exemple.', draft.eco]].map(([k, l, s, on]) => `<div class="row between" style="padding:var(--sp-2) 0"><div class="grow"><b>${l}</b>${s ? `<div class="hint">${s}</div>` : ''}</div>${switchInput(k, on, l)}</div>`).join('')}
      <a class="txt-btn" href="#/nutrition/placards">Ce que j’ai déjà : ${many(Object.values(state.pantry).filter((x) => x.qty !== 0).length, 'aliment')}${icon('right')}</a>`)}
    <button class="btn block" style="margin-top:var(--sp-3)" data-a="coGo" data-m="adapt">Partir de mes menus prévus</button><button class="btn block secondary" style="margin-top:var(--sp-3)" data-a="coGo" data-m="fresh">Partir de zéro</button></div>
    <div id="offer">${offer ? offerView(c) : ''}</div></div>`);
}
const draftCx = (c) => ({ ...c.cx, strict: true, eco: draft.eco, tier: draft.tier, memo: new Map() });
function offerView(c) {
  const o = offer; const cx = draftCx(c); const list = S.buildList(awake(o.plan), c.dates, c.weekDates, cx); const t = S.totals(list); const left = o.budget - t.all; const sh = S.shared(list).slice(0, 4);
  const fits = left >= -0.005; const hints = [];
  if (!fits) { if (state.profile.snacks) hints.push('retirer les collations'); if (state.profile.desserts) hints.push('retirer les desserts'); hints.push('noter ce que tu as déjà', 'ajouter un repas pris ailleurs'); if (draft.tier !== 'eco') hints.push('compter en premiers prix'); }
  return `${sec(fits ? 'Ça tient dans ton budget' : 'Au plus près de ton budget', `
    <div class="facts" style="margin:0 0 var(--sp-3)"><div><b class="num">${money(o.budget)}</b><span class="subtle">pour ces jours</span></div><div><b class="num">${money(t.all)}</b><span class="subtle">estimé</span></div><div><b class="num">${fits ? money(left) : `+${money(-left)}`}</b><span class="subtle">${fits ? 'restant' : 'en plus'}</span></div></div>
    ${fits ? '' : `<p class="note" style="margin-bottom:var(--sp-3)"><span>Je n’ai pas trouvé mieux sans réduire les portions, et je préfère te le dire. Tu peux ${hints.slice(0, -1).join(', ')} ou ${hints[hints.length - 1]}.</span></p>`}
    ${t.unknown ? `<p class="hint">${many(t.unknown, 'produit')} au prix inconnu, à ajouter : ${esc(list.lines.filter((l) => l.status === 'buy' && l.cost == null).map((l) => l.name.toLowerCase()).join(', '))}.</p>` : ''}
    ${t.check ? `<p class="hint">Fonds de placard compris (${about(t.check)}) : note ce que tu as déjà et le total baisse.</p>` : ''}
    ${sh.length ? `<p class="muted">Servent plusieurs fois : ${esc(sh.map((l) => l.name.toLowerCase()).join(', '))}.</p>` : ''}
    ${o.mode === 'adapt' ? `<p class="muted">${o.changed.length ? `${many(o.changed.length, 'repas', 'repas')} modifié${o.changed.length > 1 ? 's' : ''} par rapport à tes menus.` : 'Tes menus prévus conviennent déjà.'}</p>` : ''}
    <button class="btn block" data-a="coAdopt">Adopter ces menus et la liste</button><button class="btn block secondary" style="margin-top:var(--sp-3)" data-a="coGo" data-m="fresh">Autre proposition</button>`)}
    ${c.dates.map((d) => { const day = o.plan.days[d] || {}; const ss = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'].filter((s) => day[s]); return !ss.length ? '' : sec(`${dayName(d)} ${parse(d).getDate()}`, ss.map((s) => { const m = day[s]; const r = R[m.r]; const at = `${d}|${s}`; const pc = r && S.portionCost(r, cx); const on = locked.has(at);
      return `<div class="line">${r ? plate(r.id) : emptyPlate()}<div class="grow"><div class="subtle num">${SLOTS[s].label}${m.leftover ? ', restes' : pc ? `, env. ${money(pc.cost)} la portion${pc.unknown ? ' (incomplet)' : ''}` : ''}</div><div class="nm">${r ? `<a href="#/nutrition/recette/${r.id}">${esc(r.name)}</a>` : esc(m.text || 'Libre')}</div></div>
        ${r?.dish ? '<span class="tag">Ton plat</span>' : r ? `<button class="chip" data-a="coLock" data-k="${at}" aria-pressed="${on}" aria-label="Garder ${esc(r.name)}">${on ? 'Gardé' : 'Garder'}</button>${m.leftover ? '' : `<button class="icon-btn ghost" data-a="coSwap" data-k="${at}" aria-label="Remplacer ${esc(r.name)}">${icon('refresh')}</button>`}` : ''}</div>`; }).join('')); }).join('')}
    ${sourceNote()}`;
}

// Choix d'une recette, de la moins chère à la plus chère
function pickSheet(title, slot, exclude, cx, onPick) {
  const list = S.candidates(slot, state.profile).filter((r) => r.id !== exclude).map((r) => ({ r, c: S.portionCost(r, cx) })).sort((a, b) => (a.c.unknown ? 1 : 0) - (b.c.unknown ? 1 : 0) || a.c.cost - b.c.cost);
  const sheet = openSheet({ title, body: `<div class="list">${list.map(({ r, c }) => `<button class="list-item" data-a="pick" data-id="${r.id}">${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${r.time} min, env. ${money(c.cost)} la portion${c.unknown ? ' (incomplet)' : ''}</span></span></button>`).join('')}</div>`,
    actions: { pick: async (el) => { sheet.close(); await onPick(el.dataset.id); } } });
}
// Un repas simple pour une case libérée par un plat qui donnait des restes
export function fillerFor(plan) {
  const used = new Set(Object.values(plan.days).flatMap((d) => Object.values(d).map((m) => m.r)).filter(Boolean));
  return () => { const l = S.candidates('lunch', state.profile).filter((r) => r.servings === 1 && r.time <= 25); const r = l.find((x) => !used.has(x.id)) || l[0]; if (r) used.add(r.id); return r; };
}

function cheaperSheet() {
  const { plan, dates, weekDates, cx } = cur; const ideas = S.cheaper(awake(plan), dates.filter((d) => d >= today()), weekDates, cx, state.profile).filter((x, i, a) => a.findIndex((y) => y.r === x.r) === i).slice(0, 6); // une idée par recette
  const sheet = openSheet({ title: 'Idées moins chères', body: ideas.length ? `<p class="muted">Le gain porte sur toute la liste, ingrédients partagés compris.</p>${ideas.map((x) => `<div style="margin-top:var(--sp-4)"><b>${dayName(x.date)}, ${SLOTS[x.slot].label.toLowerCase()}</b><div class="subtle">Au lieu de : ${esc(R[x.r].name)}</div><div class="list">${x.alts.map((a) => `<button class="list-item" data-a="pick" data-d="${x.date}" data-s="${x.slot}" data-id="${a.r}">${plate(a.r)}<span class="grow nm">${esc(R[a.r].name)}</span><span class="num">−${money(a.save)}</span></button>`).join('')}</div></div>`).join('')}` : '<p class="muted">Tes menus sont déjà économiques : je n’ai pas trouvé de remplacement qui change vraiment le total.</p>', actions: {
    pick: async (el) => { const { d, s, id } = el.dataset; S.setMeal(plan, d, s, { r: id, pin: true }, { filler: fillerFor(plan) }); await savePlan(plan); sheet.close(); toast('Repas remplacé, liste mise à jour'); app.refresh(); },
  } });
}

// Nouveaux menus : un produit retiré à la main de l'ancienne liste peut redevenir nécessaire
export function fresh(plan) { M.mend(plan); const s = plan.shopping; if (s) { s.removed = {}; s.delta = Object.fromEntries(Object.entries(s.delta || {}).filter(([k]) => s.bought?.[k])); } return plan; }

// ---------------- Gestes ----------------
export const shoppingActions = {
  shScope(el) { scope = el.dataset.v; if (!scope.startsWith('m:')) monthDraft.when = scope; if (offer) { offer = null; } if (draft) draft.amount = draft.asked ? draft.amount : null; locked.clear(); app.refresh(); },
  shBudget: budgetSheet, shStores: storesSheet, shCheaper: cheaperSheet,
  shItem: (el) => itemSheet(el.dataset.k),
  async shTick(el) {
    const l = lineOf(el.dataset.k); if (!l) return; const { key } = l; const t = today();
    await edit((s) => {
      s.bought = { ...(s.bought || {}) };
      if (l.status === 'done') {
        delete s.bought[key];
        for (const k of Object.keys(s.checked)) if ((resolve(k.split('|')[0]) || `x:${norm(k.split('|')[0])}|${k.split('|')[1] || ''}`) === key) s.checked[k] = false;
        s.extras = s.extras.map((e) => ((l.extras || []).some((x) => x.id === e.id) ? { ...e, checked: false } : e));
      } else {
        let b = s.bought[key];
        // Complément acheté un autre mois : la première dépense reste comptée à sa date
        if (b?.price != null && !b.rc && b.date?.slice(0, 7) !== t.slice(0, 7)) { s.spend = [...(s.spend || []), { id: uid(), date: b.date, name: l.name, price: b.price, est: !!b.est }]; b = { ...b, price: null }; }
        const old = b?.rc ? null : b?.price; const price = old == null && l.cost == null ? null : (old || 0) + (l.cost || 0);
        s.bought[key] = { name: l.name, qty: (b?.qty || 0) + l.buy, price, est: l.cost != null || !!b?.est, date: t, from: b?.from || b?.date || t, at: Date.now(), delta: s.delta?.[key] || 0, store: cur.cx.store };
        s.extras = s.extras.map((e) => ((l.extras || []).some((x) => x.id === e.id) ? { ...e, checked: true } : e));
      }
    });
  },
  async shAdd() {
    const input = document.getElementById('extra'); const name = input.value.trim(); if (!name) return;
    const id = resolve(parseEntry(name).name); const there = id && lineOf(id);
    await edit((s) => { s.extras.push({ id: uid(), name, checked: false, at: Date.now() }); if (id && s.removed) delete s.removed[id]; });
    if (there) toast(parseEntry(name).q ? `Ajouté à « ${there.name} »` : `« ${there.name} » est déjà dans la liste`);
  },
  shHave: (el) => haveIt(el.dataset.k), asInfo: (el) => asiaSheet(el.dataset.k),
  async asAdd() {
    const { ids } = starter((r) => isFor(r, state.profile)); const plan = await getWeekPlan(today()); const s = shopOf(plan); const there = new Set(s.extras.map((e) => resolve(parseEntry(e.name).name)));
    const add = ids.filter((id) => !(state.pantry[id] && state.pantry[id].qty !== 0) && !there.has(id)); add.forEach((id) => { s.extras.push({ id: uid(), name: ING[id].n, checked: false, at: Date.now() }); if (s.removed) delete s.removed[id]; });
    await savePlan(plan); toast(add.length ? `${many(add.length, 'produit ajouté', 'produits ajoutés')} à tes courses` : 'Tu as déjà tout, ou c’est dans ta liste');
  },
  shWant: (el) => edit((s) => { s.want = { ...(s.want || {}), [el.dataset.k]: true }; }),
  shShowHave() { showHave = !showHave; app.refresh(); },
  shRestore: () => edit((s) => { s.removed = {}; }),
  async shClear() {
    if (!await confirmSheet({ title: 'Tout décocher ?', message: 'Les achats notés cette semaine sortiront aussi du suivi du budget. Les prix que tu as enregistrés sont gardés.', confirm: 'Tout décocher' })) return;
    await edit((s) => { s.checked = {}; s.bought = {}; s.extras = s.extras.map((e) => ({ ...e, checked: false })); });
  },
  async paTap(el) { const k = el.dataset.k; if (state.pantry[k] && state.pantry[k].qty !== 0) { pantrySheet(k); return; } await savePantry({ ...state.pantry, [k]: { name: ING[k].n, qty: null, at: Date.now() } }); app.refresh(); },
  paFix: (el) => pantrySheet(el.dataset.k),
  async paAdd() {
    const text = document.getElementById('pa-new').value.trim(); if (!text) return; const p = parseEntry(text); const id = resolve(p.name) || resolve(text);
    const key = id || `x:${norm(p.name)}|`; await savePantry({ ...state.pantry, [key]: { name: id ? ING[id].n : p.name, qty: p.q ? (id ? toBase(id, p.q, p.unit) : p.unit ? null : p.q) : null, at: Date.now() } }); app.refresh();
  },
  coWhen(el) { monthDraft.when = el.dataset.v; monthDraft.offer = null; offer = null; if (draft) draft.amount = null; locked.clear(); app.refresh(); },
  async coPeople(el) { await saveProfile({ people: Math.max(1, Math.min(8, (state.profile.people || 1) + Number(el.dataset.d))) }); offer = null; monthDraft.offer = null; app.refresh(); },
  async coGo(el) {
    const a = num(document.getElementById('co-a').value); if (!a) { toast('Indique ton budget', 'alert'); document.getElementById('co-a').focus(); return; }
    draft.amount = a; const { m } = el.dataset; const c = cur; el.textContent = 'Je cherche…'; el.disabled = true;
    await new Promise((r) => { setTimeout(r, 40); }); // laisse le temps d'afficher « Je cherche… »
    // Les repas gardés viennent de la proposition affichée, pas des anciens menus
    const start = S.clone(c.plan); if (offer) for (const k of locked) { const [d, s] = k.split('|'); if (offer.plan.days[d]?.[s]) { const src = S.sourceOf(offer.plan, d, s); if (src) start.days[src.date][src.slot] = { ...offer.plan.days[src.date][src.slot] }; start.days[d][s] = { ...offer.plan.days[d][s] }; } }
    const res = S.propose({ plan: start, dates: c.dates, weekDates: c.weekDates, budget: a, cx: draftCx(c), profile: state.profile, settings: state.settings, mode: m, locked, target: await targetNow() });
    if (!res) { toast('Aucune recette possible avec les aliments exclus', 'alert'); app.refresh(); return; }
    offer = { ...res, budget: a, mode: m, scope: c.scope, stamp: c.plan.updatedAt }; await app.refresh();
    document.getElementById('offer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  coLock(el) { const k = el.dataset.k; locked.has(k) ? locked.delete(k) : locked.add(k); app.refresh(); },
  coSwap(el) { const [d, s] = el.dataset.k.split('|'); pickSheet(`Remplacer : ${SLOTS[s].label.toLowerCase()}`, s, offer.plan.days[d][s].r, draftCx(cur), (id) => { S.setMeal(offer.plan, d, s, { r: id }, { filler: fillerFor(offer.plan) }); locked.delete(el.dataset.k); app.refresh(); }); },
  async coAdopt() {
    const plan = await getWeekPlan(cur.weekDates[0]); for (const d of cur.dates) plan.days[d] = offer.plan.days[d];
    fresh(plan); await savePlan(plan); await saveSettings({ shopEco: draft.eco, priceTier: draft.tier });
    offer = null; locked.clear(); draft = null; toast('Menus et liste mis à jour'); app.go('nutrition/courses');
  },
};
export const shoppingChanges = {
  async shEco(el) { await saveSettings({ shopEco: el.checked }); app.refresh(); },
  coAmount(el) { draft.amount = num(el.value); },
  async coBreakfast(el) { await saveProfile({ breakfast: el.checked }); offer = null; monthDraft.offer = null; app.refresh(); },
  async coDesserts(el) { await saveProfile({ desserts: el.checked }); offer = null; monthDraft.offer = null; app.refresh(); },
  async coSnacks(el) { await saveProfile({ snacks: el.checked }); offer = null; monthDraft.offer = null; app.refresh(); },
  coTier(el) { draft.tier = el.checked ? 'eco' : 'std'; app.refresh(); },
  coEco(el) { draft.eco = el.checked; app.refresh(); },
};
export function shoppingMount(root) {
  for (const [id, a] of [['#extra', 'shAdd'], ['#pa-new', 'paAdd'], ['#co-a', root.querySelector('[data-a="moGo"]') ? 'moGo' : 'coGo']]) root.querySelector(id)?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector(`[data-a="${a}"]`).click(); } });
}
