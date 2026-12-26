// Budget mensuel : vue du mois, préparation des courses du mois et achats réels.
// Trois montants jamais confondus : le budget choisi, la prévision (listes pas encore achetées), les dépenses réelles.
import { state, getWeekPlan, draftWeekPlan, savePlan, saveProfile, saveSettings, allPlans, targetNow } from '../core/state.js';
import { today, addDays, shortDate, dayName, monthName, jsDay, parse, DAY_LABELS } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { empty } from '../art/blank.js';
import { esc, toast, openSheet, switchInput } from '../core/ui.js';
import { R, SLOTS } from '../data/recipes.js';
import { showQty, packLabel } from '../data/ingredients.js';
import * as S from '../core/shopping.js';
import * as M from '../core/month.js';
import { goOut, placeOf } from '../core/meals.js';
import { uid } from '../core/db.js';
import { load, money, about, num, many, lineSub, sourceNote, fresh } from './shopping.js';
import { app } from '../app.js';

export const monthDraft = { when: `m:${today().slice(0, 7)}`, offer: null };
let shown = null; // mois affiché dans « Mes achats »
let ledger = {};  // achats affichés
const nowM = () => today().slice(0, 7);
const mName = (m) => monthName(m).toLowerCase();
const comma = (n) => (n == null ? '' : String(n).replace('.', ','));

export function rangeLabel(dates, long) {
  if (!dates?.length) return ''; const a = dates[0]; const b = dates[dates.length - 1]; const f = (d) => (long ? `${parse(d).getDate()} ${mName(d.slice(0, 7)).split(' ')[0]}` : shortDate(d)).replace(/^1 /, '1er ');
  if (a === b) return f(a); const same = a.slice(0, 7) === b.slice(0, 7); const x = same ? f(a).split(' ')[0] : f(a); return long ? `${x} au ${f(b)}` : `${x} – ${f(b)}`;
}
// Simple indication, et seulement si la personne a choisi des jours de courses
export function shopHint(dates) {
  const days = state.profile.shopDays || []; if (!days.length || !dates?.length) return ''; const t = today(); let hit = null;
  for (let i = 0; i < 7 && !hit; i++) { const d = addDays(dates[0], -i); if (d >= t && days.includes(jsDay(d))) hit = d; }
  hit ||= dates.find((d) => d >= t && days.includes(jsDay(d))); return hit ? `D’après tes jours de courses : ${dayName(hit).toLowerCase()} ${parse(hit).getDate()}.` : '';
}

// ---------------- Budget, en tête des écrans ----------------
export function budgetBlock({ budget: b, tot, month }, { compact = false } = {}) {
  const isM = b.mode === 'month'; const title = isM ? `Budget mensuel, ${mName(b.month)}` : b.mode === 'week' ? 'Budget hebdomadaire' : `Budget du ${shortDate(b.from)} au ${shortDate(b.to)}`;
  if (!b.amount) return `<div class="bud"><h2>Budget mensuel</h2><p class="muted" style="margin:var(--sp-2) 0 var(--sp-3)">Indique le total que tu veux consacrer à tes courses ce mois-ci : TATAKAE construit les menus et la liste pour ne pas le dépasser.</p><button class="btn small" data-a="shBudget">Définir mon budget mensuel</button></div>`;
  const over = b.after < -0.005; const pct = Math.round(b.pct * 100); const end = isM ? `d’ici la fin ${/^[ao]/.test(mName(b.month)) ? 'd’' : 'de '}${mName(b.month).split(' ')[0]}` : 'pour cette liste'; const w = (x) => Math.max(0, Math.min(100, (x / b.amount) * 100));
  return `<div class="bud"><div class="row between"><h2>${title}</h2><button class="txt-btn" data-a="shBudget">Modifier</button></div>
    <div class="facts" style="margin:var(--sp-3) 0 var(--sp-3)"><div><b class="num">${money(b.amount)}</b><span class="subtle">${isM ? 'pour tout le mois' : b.mode === 'week' ? 'par semaine' : 'pour ces dates'}</span></div>
      <div><b class="num">${money(b.spent)}</b><span class="subtle">déjà dépensé${b.estimated ? ', en partie estimé' : ''}</span></div>
      <div><b class="num">${money(b.left)}</b><span class="subtle">restant</span></div></div>
    <div class="bar two" role="img" aria-label="${pct} % du budget utilisé"><i style="width:${w(b.spent)}%"></i><i class="soft" style="width:${Math.min(100 - w(b.spent), w(b.forecast))}%"></i></div>
    <p class="hint" style="margin:var(--sp-2) 0 ${compact ? 0 : 14}px"><b>${pct} % du budget utilisé.</b> ${b.forecast ? `Courses encore prévues ${end} : ${about(b.forecast)}. ` : ''}${b.forecast && !over ? `Il resterait ${about(b.after)}. ` : ''}${b.unknown + b.unpriced ? `${many(b.unknown + b.unpriced, 'produit')} sans prix, à ajouter. ` : ''}${b.missing.length ? `Prévision incomplète : ${many(b.missing.length, 'semaine pas encore préparée', 'semaines pas encore préparées')}.` : ''}</p>
    ${over ? `<p class="note">${icon('alert')}<span><b>Il manque ${about(-b.after)} pour ces menus.</b> ${isM ? 'Prépare le mois selon ton budget, ou ajuste l’un des deux.' : 'Tu peux ajuster les menus ou le montant.'}</span></p>` : ''}
    ${b.mode === 'week' ? `<p class="hint">Ces ${money(b.amount)} sont comptés <b>par semaine</b>. <button class="txt-btn" data-a="moIsMonth">C’est mon budget du mois</button></p>` : ''}
    ${compact ? '' : `<div class="row wrap"><a class="btn small" href="#/nutrition/budget">${isM ? 'Préparer mon mois' : 'Préparer mes courses'}</a><a class="btn small secondary" href="#/nutrition/achats">Mes achats</a>${month || !tot?.buy ? '' : '<button class="btn small secondary" data-a="shCheaper">Idées moins chères</button>'}</div>`}</div>`;
}

// ---------------- Vue du mois ----------------
const role = (i, l) => { const top = Math.max(...l.map((k) => k.tot?.all || 0)); return l[i].tot?.all === top && l.findIndex((k) => k.tot?.all === top) === i ? 'Achats principaux' : i === l.length - 1 && l.length > 2 ? 'Derniers achats du mois' : 'Produits frais et réassort'; };
const buyRow = (l) => `<div class="shop-item"><span class="shop-main"><span class="grow"><span class="shop-name">${esc(l.name)}</span><span class="hint">${esc([l.status === 'check' ? 'à vérifier chez toi' : '', lineSub(l)].filter(Boolean).join(', '))}</span></span><span class="shop-q num"><b>${esc(l.label && !l.recipes.length ? l.label : packLabel(l.id, l.buy, l.u))}</b><span class="hint">${l.cost != null ? about(l.cost) : 'prix inconnu'}</span></span></span></div>`;
const toBuy = (list) => list.lines.filter((l) => l.buy && (l.status === 'buy' || l.status === 'check'));
const products = (list) => S.groupByAisle(toBuy(list)).map((g) => `<div class="label" style="margin:var(--sp-3) 0 0">${esc(g.label)}</div>${g.items.map(buyRow).join('')}`).join('');
export function monthListView(c, bar) {
  const cs = c.budget.chunks;
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Courses', sub: `Vue du mois : ${mName(c.month)}` }), `
    <section class="sec">${budgetBlock(c)}</section><section class="sec">${bar}</section>
    ${sec('Répartition par semaine', `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-2)">Une aide pour s’organiser : les semaines se partagent le budget mensuel, elles n’en ajoutent pas.</p><div class="list">${cs.map((k, i) => `<button class="list-item" data-a="shScope" data-v="c:${k.dates[0]}"><span class="grow"><span class="nm">${rangeLabel(k.dates)}</span><br><span class="subtle">${k.tot ? `${role(i, cs)}, ${many(k.tot.buy, 'produit')}` : 'Pas encore préparée'}${shopHint(k.dates) ? `. ${shopHint(k.dates)}` : ''}</span></span><b class="num">${k.tot ? about(k.tot.all) : ''}</b>${icon('right', 'chev')}</button>`).join('')}</div>`)}
    ${toBuy(c.list).length ? sec('Tout le mois en une liste', `<p style="margin:calc(-1 * var(--sp-1)) 0 var(--sp-1)"><b class="num">${about(c.tot.all)}</b> à prévoir. Pour cocher tes achats, ouvre la liste d’une semaine.</p>${products(c.list)}`) : empty('Rien de prévu pour ce mois.', { art: 'panier' })}
    <section class="sec">${sourceNote()}</section>`);
}

// ---------------- Préparer le mois ----------------
export const whenBar = () => { const m = nowM(); return `<div class="chips" role="group" aria-label="Période">${[[`m:${m}`, monthName(m).split(' ')[0]], [`m:${M.nextMonth(m)}`, monthName(M.nextMonth(m)).split(' ')[0]], ['rest', 'Cette semaine'], ['next', 'Semaine suivante']].map(([k, l]) => `<button class="chip" data-a="coWhen" data-v="${k}" aria-pressed="${monthDraft.when === k}">${l}</button>`).join('')}</div>`; };
const spentIn = async (m) => (await allPlans()).flatMap(S.purchases).filter((r) => r.date?.slice(0, 7) === m).reduce((s, r) => s + (r.price || 0), 0);
export async function monthComposeView(query = {}) {
  const c = await load(monthDraft.when); const m = c.month; const p = state.profile; const D = monthDraft;
  if (D.amount == null || D.of !== (p.budget?.month ?? null)) { D.amount = p.budget?.month ?? null; D.of = p.budget?.month ?? null; } if (query.mois && D.asked !== query.mois) { D.asked = query.mois; D.amount = num(query.mois); D.offer = null; }
  D.eco ??= state.settings.shopEco ?? true; D.tier ??= state.settings.priceTier ?? 'eco'; D.out ??= [...(p.eatOut?.lunch || [])]; if (D.offer?.month !== m) D.offer = null;
  const spent = await spentIn(m); const days = c.budget.chunks.flatMap((k) => k.dates); const own = Object.values(state.pantry).filter((x) => x.qty !== 0).length;
  return page(banner({ tone: 'butter', backBtn: 'nutrition/courses', title: 'Préparer mon mois', sub: 'Des menus, une liste, un plafond : ton budget mensuel.' }), `<div class="split"><div>
    <section class="sec">${whenBar()}<p class="hint" style="margin:var(--sp-3) 0 var(--sp-4)">Repas du ${rangeLabel(days, true)}.</p>
      <div class="field"><label for="co-a">Budget mensuel de ${mName(m)} (€)</label><input id="co-a" class="input" inputmode="decimal" placeholder="Ex. 100" data-c="moAmount" value="${esc(comma(D.amount))}"></div>
      <p class="hint">${spent ? `Déjà dépensé ce mois-là : ${money(spent)}. ${D.amount ? `Il reste ${money(Math.max(0, D.amount - spent))} pour ces repas. ` : ''}` : m === nowM() && today().slice(8) > '03' ? 'Aucun achat noté ce mois-ci. ' : ''}<a href="#/nutrition/achats">${spent ? 'Voir mes achats' : 'Noter un achat déjà fait'}</a></p>
      <div class="row between"><b>Nombre de personnes</b><div class="stepper"><button data-a="coPeople" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${p.people || 1}</span><button data-a="coPeople" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div></section>
    ${sec('Midis au CROUS', `<p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-3)">Ces repas n’entrent pas dans tes courses. Pour un autre repas dehors, passe par le <a href="#/nutrition/planning">planning</a>.</p><div class="chips wrap">${DAY_LABELS.map((d) => `<button class="chip" data-a="moOut" data-v="${d.js}" aria-pressed="${D.out.includes(d.js)}">${d.label}</button>`).join('')}</div>`)}
    ${sec('Options', `${[['coBreakfast', 'Petits-déjeuners', '', p.breakfast], ['coSnacks', 'Collations', '', p.snacks], ['coDesserts', 'Un dessert au déjeuner et au dîner', '', p.desserts], ['moTier', 'Compter en premiers prix', 'Sinon, au prix médian, marques comprises.', D.tier === 'eco'], ['moEco', 'Regrouper les produits proches', 'Un seul type de pâtes ou de riz, par exemple.', D.eco], ['moFreezer', 'Petit congélateur', 'Environ trois sachets surgelés à la fois.', p.freezer !== 'grand']].map(([k, l, s, on]) => `<div class="row between" style="padding:var(--sp-2) 0"><div class="grow"><b>${l}</b>${s ? `<div class="hint">${s}</div>` : ''}</div>${switchInput(k, on, l)}</div>`).join('')}
      <a class="txt-btn" href="#/nutrition/placards">Ce que j’ai déjà : ${many(own, 'aliment')}${icon('right')}</a>`)}
    <button class="btn block" style="margin-top:var(--sp-3)" data-a="moGo">Préparer mes courses du mois</button><p class="hint" style="margin-top:var(--sp-3)">Compte une quinzaine de secondes. Tes repas choisis à la main sont gardés.</p></div>
    <div id="offer">${D.offer ? offerView(D.offer) : ''}</div></div>`);
}
const mealsText = (k) => k.dates.map((d) => { const day = k.plan.days[d] || {}; const l = ['breakfast', 'lunch', 'lunchDessert', 'snack', 'dinner', 'dinnerDessert'].filter((s) => day[s]); return l.length ? `<div style="margin-top:var(--sp-3)"><b>${dayName(d)} ${parse(d).getDate()}</b>${l.map((s) => { const x = day[s]; return `<div class="row between" style="gap:var(--sp-3)"><span class="subtle">${SLOTS[s].label}</span><span style="text-align:right">${R[x.r] ? `<a href="#/nutrition/recette/${x.r}">${esc(R[x.r].name)}</a>${x.leftover ? ' <span class="subtle">(restes)</span>' : ''}` : esc(x.text || 'Libre')}</span></div>`; }).join('')}</div>` : ''; }).join('');
function offerView(o) {
  const left = o.budget - o.total; const fold = (title, right, body) => `<details class="fold"><summary><span class="grow">${title}</span><b class="num">${right}</b>${icon('right', 'chev')}</summary><div>${body}</div></details>`;
  const merged = M.mergeLists(o.chunks); const names = (ds) => ds.map((x) => DAY_LABELS.find((d) => d.js === x).label.toLowerCase()).join(', ');
  return `${sec(o.fits ? 'Ça tient dans ton budget mensuel' : 'Ton budget ne couvre pas tous ces repas', `
    <div class="facts" style="margin:0 0 var(--sp-3)"><div><b class="num">${money(o.amount)}</b><span class="subtle">budget mensuel</span></div><div><b class="num">${money(o.spent)}</b><span class="subtle">déjà dépensé</span></div><div><b class="num">${money(o.total)}</b><span class="subtle">courses prévues</span></div></div>
    ${o.fits ? `<p class="note sage">${icon('check')}<span>Il resterait ${about(left)} sur le mois. Fonds de placard compris, prix estimés.</span></p>` : `<p class="note">${icon('alert')}<span><b>Il manque ${about(-left)}.</b> C’est le moins cher que j’ai trouvé sans réduire les portions.${o.until ? ` Avec ce qu’il reste, tes courses couvrent les repas jusqu’au ${rangeLabel([o.until], true)}.` : ''}</span></p>
      <h3 style="margin:var(--sp-4) 0 var(--sp-2)">Ce qui ferait tenir le budget</h3><div class="list">${o.ideas.map((x, i) => `<button class="list-item" data-a="moIdea" data-i="${i}"><span class="grow"><span class="nm">${[x.snack ? 'Sans collations' : '', x.days ? `Midis au CROUS : ${names(x.days)}` : ''].filter(Boolean).join(' et ')}</span><br><span class="subtle">${x.total <= o.budget ? 'Tient dans le budget' : `Il manquerait encore ${about(x.total - o.budget)}`}${x.days ? ', hors prix du CROUS' : ''}</span></span><b class="num">${about(x.total)}</b>${icon('right', 'chev')}</button>`).join('')}
        <a class="list-item" href="#/nutrition/placards"><span class="grow"><span class="nm">Noter ce que j’ai déjà</span><br><span class="subtle">Chaque produit déjà là baisse le total</span></span>${icon('right', 'chev')}</a></div>`}
    ${o.unknown ? `<p class="hint">${many(o.unknown, 'produit')} au prix inconnu, à ajouter : ${esc(merged.lines.filter((l) => l.buy && l.cost == null).map((l) => l.name.toLowerCase()).join(', '))}.</p>` : ''}
    <button class="btn block ${o.fits ? '' : 'secondary'}" style="margin-top:var(--sp-4)" data-a="moAdopt">${o.fits ? 'Adopter ces menus et la liste' : `Adopter quand même (${about(-left)} de plus)`}</button><button class="txt-btn" style="margin-top:var(--sp-2)" data-a="moGo">${icon('refresh')} Autre proposition</button>`)}
    ${sec('Ma liste du mois', `<p class="num" style="margin:calc(-1 * var(--sp-1)) 0 var(--sp-1)"><b>${about(o.total)}</b>, ${many(toBuy(merged).length, 'produit')}</p>${o.chunks.map((k, i) => fold(`<b>${rangeLabel(k.dates)}</b><br><span class="subtle" style="font-weight:400">${role(i, o.chunks)}</span>`, about(k.tot.all), `${products(k.list) || '<p class="muted">Rien à acheter.</p>'}${mealsText(k)}`)).join('')}`)}
    <section class="sec">${sourceNote()}</section>`;
}

// ---------------- Achats réels ----------------
export async function purchasesView() {
  shown ||= nowM(); const m = shown; const c = await load(m >= nowM() ? `m:${m}` : 'rest'); const b = m >= nowM() ? c.budget : { ...M.monthBudget({ amount: S.budgetMode(state.profile.budget) === 'month' ? state.profile.budget.month : null, month: m, plans: await allPlans(), chunks: [] }) };
  const rows = [...b.rows].sort((x, y) => y.date.localeCompare(x.date)); ledger = { rows }; const isM = S.budgetMode(state.profile.budget) === 'month';
  const days = [...new Set(rows.map((r) => r.date))]; const est = rows.filter((r) => r.est && r.price != null).reduce((s, r) => s + r.price, 0);
  return page(banner({ tone: 'butter', back: 'nutrition/courses', title: 'Mes achats', sub: 'Ce que tu as réellement dépensé en courses.' }), `<div class="narrow">
    <section class="sec bud"><div class="row between"><button class="icon-btn ghost" data-a="acMonth" data-d="-1" aria-label="Mois précédent">${icon('left')}</button><h2>${monthName(m)}</h2><button class="icon-btn ghost" data-a="acMonth" data-d="1" ${m >= nowM() ? 'disabled style="opacity:.3"' : ''} aria-label="Mois suivant">${icon('right')}</button></div>
      <div class="facts" style="margin:var(--sp-3) 0">${isM && b.amount ? `<div><b class="num">${money(b.amount)}</b><span class="subtle">budget mensuel</span></div>` : ''}<div><b class="num">${money(b.spent)}</b><span class="subtle">dépensé</span></div>${isM && b.amount ? `<div><b class="num">${money(b.left)}</b><span class="subtle">restant</span></div>` : ''}</div>
      ${est ? `<p class="hint">${about(est)} de prix encore estimés : touche un achat pour noter le vrai prix, ou entre le total du ticket.</p>` : ''}
      <div class="row wrap"><button class="btn small" data-a="acTicket">Total d’un ticket</button><button class="btn small secondary" data-a="acAdd">Ajouter un achat</button></div></section>
    ${days.length ? days.map((d) => sec(`${dayName(d)} ${shortDate(d)}`, rows.map((r, i) => (r.date !== d ? '' : `<button class="line" style="width:100%;text-align:left" data-a="acEdit" data-i="${i}"><span class="grow"><span class="nm">${esc(r.name || 'Achat')}</span><br><span class="subtle">${[r.qty && !r.spend ? showQty(r.qty, r.u) : '', r.covers ? many(r.covers, 'produit coché', 'produits cochés') : '', r.store ? S.storeName(r.store, state.profile) : '', r.price == null ? 'prix à noter' : r.est ? 'prix estimé' : 'prix payé'].filter(Boolean).join(', ')}</span></span><b class="num">${r.price == null ? '—' : r.est ? about(r.price) : money(r.price)}</b></button>`)).join(''))).join('') : sec('', empty('Aucun achat noté ce mois-ci.', { art: 'panier', row: true }))}</div>`);
}
const onPlan = async (id, fn) => { const p = await getWeekPlan(id); p.shopping ||= S.emptyShop(); fn(p.shopping); await savePlan(p); };
function editSheet(r) {
  const sheet = openSheet({ title: esc(r.name || 'Achat'), body: `<div class="field"><label for="ac-p">Prix payé (€)</label><input id="ac-p" class="input" inputmode="decimal" value="${esc(comma(r.price == null ? null : Math.round(r.price * 100) / 100))}"></div><div class="field"><label for="ac-d">Date</label><input id="ac-d" type="date" class="input" max="${today()}" value="${esc(r.date)}"></div>
    <button class="btn block" data-a="ok">Enregistrer</button><button class="txt-btn" style="margin-top:var(--sp-3)" data-a="del">Supprimer cet achat</button><p class="hint">${r.covers ? 'Sans ce ticket, les produits cochés seront de nouveau comptés un par un.' : 'Le montant revient alors dans ton budget.'}</p>`, actions: {
    ok: async () => { const p = num(document.getElementById('ac-p').value); const d = document.getElementById('ac-d').value; if (p == null || !d || d > today()) { toast('Vérifie le prix et la date', 'alert'); return; }
      await onPlan(r.plan, (s) => { if (r.spend) s.spend = s.spend.map((x) => (x.id === r.id ? { ...x, price: p, date: d, est: false } : x)); else s.bought[r.key] = { ...s.bought[r.key], price: p, date: d, est: false, from: d }; }); sheet.close(); toast('Achat modifié'); app.refresh(); },
    del: async () => { await onPlan(r.plan, (s) => { if (r.spend) s.spend = s.spend.filter((x) => x.id !== r.id); else delete s.bought[r.key]; });
      if (r.covers) for (const p of await allPlans()) if (Object.values(p.shopping?.bought || {}).some((b) => b.rc === r.id)) await onPlan(p.id, (s) => { for (const k of Object.keys(s.bought)) if (s.bought[k].rc === r.id) { s.bought[k] = { ...s.bought[k] }; delete s.bought[k].rc; } });
      sheet.close(); toast('Achat supprimé'); app.refresh(); },
  } });
}
// Un seul montant pour tout le panier : il remplace les prix estimés des produits cochés ce jour-là
function ticketSheet(ticket) {
  const covered = async (d) => (await allPlans()).flatMap(S.purchases).filter((r) => !r.spend && r.date === d); let n = 0; let date = shown === nowM() ? today() : M.monthEnd(shown);
  const body = () => `<div class="field"><label for="ac-n">${ticket ? 'Nom' : 'Quoi ?'}</label><input id="ac-n" class="input" autocomplete="off" placeholder="Ex. ${ticket ? 'Ticket Lidl' : 'Éponges, café…'}"></div><div class="field"><label for="ac-p">${ticket ? 'Total payé' : 'Prix payé'} (€)</label><input id="ac-p" class="input" inputmode="decimal"></div><div class="field"><label for="ac-d">Date</label><input id="ac-d" type="date" class="input" max="${today()}" value="${date}" data-c="d"></div>
    ${ticket ? `<p class="note sage"><span id="ac-n2">${ticketNote(n)}</span></p>` : ''}<button class="btn block" data-a="ok">Enregistrer</button>`;
  const ticketNote = (k) => (k ? `Ce total remplacera ${k > 1 ? `les prix des ${k} produits cochés` : 'le prix du produit coché'} ce jour-là : rien n’est compté deux fois.` : 'Aucun produit coché ce jour-là : le montant sera simplement ajouté.');
  const count = async () => { n = (await covered(date)).length; const el = document.getElementById('ac-n2'); if (el) el.textContent = ticketNote(n); };
  const sheet = openSheet({ title: ticket ? 'Total d’un ticket' : 'Ajouter un achat', body, changes: { d: async (el) => { date = el.value; await count(); } }, actions: { ok: async () => {
    const p = num(document.getElementById('ac-p').value); date = document.getElementById('ac-d').value; if (p == null || !date || date > today()) { toast('Vérifie le montant et la date', 'alert'); return; }
    const name = document.getElementById('ac-n').value.trim() || (ticket ? 'Ticket de caisse' : 'Achat'); const id = uid(); const rows = ticket ? await covered(date) : [];
    for (const w of new Set(rows.map((r) => r.plan))) await onPlan(w, (s) => { for (const r of rows) if (r.plan === w) s.bought[r.key] = { ...s.bought[r.key], rc: id }; });
    await onPlan(date, (s) => { s.spend = [...(s.spend || []), { id, date, name, price: p, ...(rows.length ? { covers: rows.length } : {}) }]; }); shown = date.slice(0, 7); sheet.close(); toast('Dépense enregistrée'); app.refresh();
  } } }); if (ticket) count();
}

// ---------------- Gestes ----------------
async function compose() {
  const D = monthDraft; const btns = [...document.querySelectorAll('[data-a="moGo"], [data-a="moIdea"], [data-a="moAdopt"]')]; const main = btns[0]; const amount = num(document.getElementById('co-a').value); if (!amount) { toast('Indique ton budget mensuel', 'alert'); document.getElementById('co-a').focus(); return; }
  D.amount = amount; btns.forEach((b) => { b.disabled = true; }); const say = (t) => { if (main) main.textContent = t; }; const pause = () => new Promise((r) => { setTimeout(r, 0); }); say('Je prépare…'); await new Promise((r) => { setTimeout(r, 40); });
  const where = app.current.path; const c = await load(D.when); const m = c.month; const spent = await spentIn(m); const cx = { ...c.cx, eco: D.eco, tier: D.tier, memo: new Map() }; const target = await targetNow();
  const drafts = {}; const draft = async (k) => (drafts[k.week] ||= S.clone(k.plan || await draftWeekPlan(k.week, target)));
  // La fin du mois en cours se passe avant : ce qu'il en restera compte aussi
  const before = []; for (const k of c.chunks.filter((x) => x.month < m)) before.push({ ...k, plan: await draft(k) }); const stock = M.stockAfter(before, c.stock, cx); const chunks = []; const outDays = D.out;
  for (const k of c.budget.chunks) { const plan = await draft(k);
    for (const d of k.dates) { const x = (plan.days[d] ||= {}).lunch; const at = `${d}|lunch`; if (cx.eaten.has(at) || cx.away.has(at)) continue; if (outDays.includes(jsDay(d))) { if (!x?.custom && !x?.pin) goOut(plan, d, 'lunch', 'crous'); } else if (placeOf(x) === 'crous' && !x.pin) delete plan.days[d].lunch; }
    chunks.push({ ...k, second: before.some((b) => b.week === k.week), plan: M.mend(plan) }); }
  const locked = (k) => new Set(k.dates.flatMap((d) => Object.entries(k.plan.days[d] || {}).filter(([, x]) => x.pin).map(([s]) => `${d}|${s}`)));
  const budget = Math.max(0, amount - spent); const res = await M.composeMonth({ chunks, stock, budget, cx, profile: state.profile, settings: state.settings, target, locked, onStep: async (pass, i, n) => { say(pass === 'fin' ? `J’affine le mois… ${Math.round(i * 100)} %` : `Semaine ${i + 1} sur ${n}${pass ? ', plus serré' : ''}…`); await pause(); } });
  if (app.current.path !== where) return; // écran quitté entre-temps
  D.offer = { ...res, drafts, month: m, amount, spent, ideas: res.fits ? [] : M.adapt(res.chunks, stock, cx, budget, !!state.profile.snacks), until: res.fits ? null : M.covers(res.chunks, stock, cx, budget) };
  await app.refresh(); document.getElementById('offer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
export const monthActions = {
  moGo: compose,
  moOut(el) { const v = Number(el.dataset.v); monthDraft.out = monthDraft.out.includes(v) ? monthDraft.out.filter((x) => x !== v) : [...monthDraft.out, v]; monthDraft.offer = null; app.refresh(); },
  async moIdea(el) { const x = monthDraft.offer.ideas[Number(el.dataset.i)]; if (x.snack) await saveProfile({ snacks: false }); if (x.days) monthDraft.out = [...new Set([...monthDraft.out, ...x.days])]; await compose(); },
  async moAdopt() {
    const o = monthDraft.offer; const p = state.profile;
    // On enregistre exactement ce qui a été chiffré, semaines d'avant comprises : leurs restes comptent dans le total
    const known = new Set((await allPlans()).map((x) => x.id));
    for (const w of new Set([...Object.keys(o.drafts), ...o.chunks.map((k) => k.week)])) { const mine = o.chunks.filter((k) => k.week === w); if (known.has(w) && !mine.length) continue; const plan = known.has(w) ? await getWeekPlan(w) : S.clone(o.drafts[w]); for (const k of mine) for (const d of k.dates) plan.days[d] = k.plan.days[d]; if (mine.length) fresh(plan); await savePlan(plan); }
    await saveProfile({ budget: { ...(p.budget || {}), mode: 'month', month: o.amount }, eatOut: { dinner: [], ...(p.eatOut || {}), lunch: monthDraft.out } }); await saveSettings({ shopEco: monthDraft.eco, priceTier: monthDraft.tier });
    monthDraft.offer = null; toast('Menus et courses du mois prêts'); app.go('nutrition/courses');
  },
  async moIsMonth() { const b = state.profile.budget; await saveProfile({ budget: { ...b, mode: 'month', month: b.week } }); toast('Budget mensuel enregistré'); app.refresh(); },
  acMonth(el) { shown = addDays(`${shown}-15`, Number(el.dataset.d) * 30).slice(0, 7); app.refresh(); },
  acEdit: (el) => editSheet(ledger.rows[Number(el.dataset.i)]), acTicket: () => ticketSheet(true), acAdd: () => ticketSheet(false),
};
export const monthChanges = {
  moAmount(el) { monthDraft.amount = num(el.value); },
  moTier(el) { monthDraft.tier = el.checked ? 'eco' : 'std'; monthDraft.offer = null; app.refresh(); }, moEco(el) { monthDraft.eco = el.checked; monthDraft.offer = null; app.refresh(); },
  async moFreezer(el) { await saveProfile({ freezer: el.checked ? 'petit' : 'grand' }); monthDraft.offer = null; app.refresh(); },
};
