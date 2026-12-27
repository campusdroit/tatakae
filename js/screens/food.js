// Mon suivi alimentaire : la journée, l'ajout d'un repas, le calendrier, le guide des portions.
// Il complète les repas cochés « Mangé » (day.meals) ; les aliments ajoutés sont dans day.food.
// Ton : informer, jamais juger. Aucun repas à sauter, rien à compenser, pas de points.
import { state, getDay, updateDay, allDays, getWeekPlan, saveNutri, needsNow, numbersOn, numbersBlocked } from '../core/state.js';
import { today, addDays, longDate, weekday, monthName, monthKey } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { plate } from '../art/plates.js';
import { esc, toast, openSheet, switchInput } from '../core/ui.js';
import { rangeBar, bandChart, gauge } from '../core/charts.js';
import { R, RECIPES, SLOTS, DESSERT_OF, MEAL_OF, isFor, inSeason, usual } from '../data/recipes.js';
import { GUIDE } from '../data/foods.js';
import { CIQUAL_META } from '../data/ciqual.js';
import * as I from '../core/intake.js';
import { loadTable } from '../core/foodbase.js';
import { GOALS } from '../core/energy.js';
import { finder, amountSheet, labelSheet, describeSheet, wordsEntry, nutTable, kcal1, findFood, addEntry, LONG } from './foods.js';
import { dishSheet } from './dishes.js';
import { uid } from '../core/db.js';
import { awake } from '../core/meals.js';
import { paused } from '../core/pause.js';
import * as Again from '../core/again.js';
import { pauseNote } from './pause.js';
import { coachNow } from '../core/coachday.js';
import { feltSheet } from './coachday.js';
import { app } from '../app.js';

let date = null; let shown = {}; let seen = null;
const kc = (n) => `${(n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10).toLocaleString('fr-FR')} kcal`;
const g0 = (n) => `${Math.round(n)} g`;
export const sourceHint = () => `<p class="hint">Valeurs moyennes de la <a href="${CIQUAL_META.url}" target="_blank" rel="noopener">table Ciqual</a> (Anses), complétées pour quelques produits par la médiane des étiquettes <a href="https://fr.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>. Ce sont des estimations : la marque, la cuisson et la portion réelle changent le résultat.</p>`;

function message(t, target, isToday, bmr) {
  if (!t.count) return '';
  if (t.unknown) return 'Un repas noté n’est pas estimé, le total est donc incomplet. Ce n’est pas grave.';
  if (!target) return '';
  if (t.lo > target.hi) return 'Une journée plus copieuse que ton repère, comme il en arrive à tout le monde. Rien à rattraper : au prochain repas, mange normalement, à ta faim.';
  if (t.mains === 3 && t.hi < target.lo) return `Tu as noté moins que ton repère${bmr && t.hi < bmr ? ', et même moins que ce que ton corps dépense au repos' : ''}. ${isToday ? 'Si tu as encore faim, ajoute quelque chose : ce repère n’est pas un maximum.' : 'Il manque peut-être simplement une note.'}`;
  return t.mains === 3 ? 'Dans les environs de ton repère.' : '';
}

function itemRow(slot, x) {
  const n = shown.on ? `<span class="num subtle">${x.how === 'g' ? kcal1(x.n.kcal) : `env. ${kc(x.n.kcal)}`}</span>` : '';
  const sub = x.meal ? (x.size ? `Repas ${I.SIZES[x.size].label.toLowerCase()}, ordre de grandeur` : `${String(x.k).replace('.', ',')} portion${x.k >= 2 ? 's' : ''}`) : x.label;
  return `<button class="list-item" data-a="${x.meal ? 'fdMeal' : 'fdEdit'}" data-s="${x.dessert ? DESSERT_OF[slot] : slot}" data-id="${x.id || ''}">${x.r ? plate(x.r) : ''}<span class="grow"><span class="nm">${esc(x.name)}</span><br><span class="subtle">${esc(sub)}</span></span>${n}</button>`;
}
const plannedRow = (slot, r) => `<div class="list-item">${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle">Prévu au menu</span></span><button class="btn small secondary" data-a="fdAte" data-s="${slot}">Mangé</button></div>`;
// Le dessert du repas : dans le même bloc et le même total, sous son propre intitulé
function dessertPart(slot, day, dp, items) {
  const z = DESSERT_OF[slot]; if (!z) return ''; const p = !day.meals?.[z] && R[dp?.[z]?.r]; const any = items.length || p;
  return `${any ? `<div class="label" style="margin-top:var(--sp-3)">Dessert</div><div class="list">${items.map((x) => itemRow(slot, x)).join('')}${p ? plannedRow(z, p) : ''}</div>` : ''}<button class="txt-btn" data-a="fdAdd" data-s="${z}">${icon('plus')} Ajouter un dessert</button>`;
}
const feltRow = (slot, f) => `<button class="txt-btn" data-a="fdFelt" data-s="${slot}">${icon('love')} ${f ? esc([f.hunger && `Faim ${f.hunger}/5`, f.full && `rassasié ${f.full}/5`, f.energy && `énergie ${f.energy}/5`, f.pang && 'fringale', f.crave && 'envie'].filter(Boolean).join(', ')) : 'Noter faim et satiété'}</button>`;
// « Comme hier » : le dernier repas noté au même moment, repris d'un geste
const dayWord = (d) => (d === addDays(date, -1) ? (date === today() ? 'hier' : 'la veille') : `le ${longDate(d).toLowerCase()}`);
function againRow(slot, day) {
  if (!Again.free(day, slot)) return ''; const l = Again.lastTime(shown.days, date, slot); if (!l) return '';
  return `<button class="txt-btn fd-again" data-a="fdAgain" data-s="${slot}" data-d="${l.date}">${icon('refresh')}<span>Comme ${dayWord(l.date)}<br><span class="subtle">${esc(l.names.slice(0, 3).join(', '))}${l.names.length > 3 ? '…' : ''}</span></span></button>`;
}
async function again(from, slots) {
  const src = await getDay(from); const plan = awake(await getWeekPlan(date)).days[date] || {}; let undo; const at = date;
  await updateDay(at, (x) => { undo = Again.repeat(x, src, slots, { uid, planned: (s) => !!plan[s] }); });
  toast(slots.length > 1 ? 'Journée reprise' : 'Repas repris', 'check', { label: 'Annuler', run: async () => { await updateDay(at, (x) => Again.cancel(x, undo)); app.refresh(); } }); app.refresh();
}
function slotBlock(slot, day, dp) {
  const s = I.slotIntake(day, slot); const m = day.meals?.[slot]; const p = dp?.[slot]; const planned = !m && p?.r && R[p.r];
  return sec(LONG[slot], `<div class="list">${s.items.filter((x) => !x.dessert).map((x) => itemRow(slot, x)).join('')}
    ${s.unknown || (m?.status && !m.again && !m.nut && !R[m.r] && !m.size) ? `<div class="fd-ask"><div class="nm">${esc(m.text || 'Mangé, sans détail')}</div><p class="hint" style="margin:3px 0 var(--sp-3)">Pas de détail à donner si tu n’en as pas envie. Une idée de la taille suffit :</p><div class="chips wrap">${sizeChips(slot)}</div></div>` : ''}
    ${planned ? plannedRow(slot, planned) : ''}</div>
    ${!s.items.length && !planned && !m ? '<p class="empty" style="padding:0 0 var(--sp-1)">Rien de noté.</p>' : ''}
    ${againRow(slot, day)}
    ${dessertPart(slot, day, dp, s.items.filter((x) => x.dessert))}
    ${shown.on && s.items.length ? `<div class="fd-sum"><b>Total du repas</b><span class="num"><b>${s.items.every((x) => x.how === 'g') ? kcal1(s.kcal) : `env. ${kc(s.kcal)}`}</b>${s.items.some((x) => x.rough) ? '' : `<br><span class="subtle">${g0(s.prot)} de protéines, ${g0(s.carb)} de glucides, ${g0(s.fat)} de lipides</span>`}</span></div>` : ''}
    ${day.foodNotes?.[slot] ? `<button class="fd-note" data-a="fdNote" data-s="${slot}">${icon('edit')}<span>${esc(day.foodNotes[slot])}</span></button>` : s.items.length || m ? `<button class="txt-btn" data-a="fdNote" data-s="${slot}">${icon('edit')} Ajouter une note</button>` : ''}${slot !== 'drink' && (s.items.length || m) ? feltRow(slot, day.felt?.[slot]) : ''}`, { cls: 'fd-slot', link: `<button class="link" data-a="fdAdd" data-s="${slot}">${icon('plus')} Ajouter</button>` });
}
const sizeChips = (slot) => Object.entries(I.SIZES).map(([k, v]) => `<button class="chip" data-a="fdSize" data-s="${slot}" data-v="${k}">${v.label}</button>`).join('');

export async function journalView(id) {
  const t = today(); if (seen !== t) { date = t; seen = t; } if (/^\d{4}-\d\d-\d\d$/.test(id || '') && id <= t && shown.asked !== id) { date = id; } shown.asked = id; if (!date || date > t) date = t;
  const [day, days, plan, need] = await Promise.all([getDay(date), allDays(), getWeekPlan(date), needsNow()]);
  const on = numbersOn() && need.status !== 'none'; shown = { ...shown, on, day, days }; const quiet = need.held || paused('suivi', date); const target = on && !quiet ? need.target : null; const tot = I.dayIntake(day);
  const msg = on && !quiet ? message(tot, target, date === t, need.e?.bmr) : ''; const water = day.water || 0; const goal = state.profile.waterGoalGlasses || 6;
  const coach = date === t && !quiet ? (await coachNow({ days })).food : null; const fv = Math.floor(tot.fv / 80 + 0.25); const back = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13)); const map = Object.fromEntries(days.map((d) => [d.id, d]));
  const rows = back.map((d) => { const x = map[d] && I.dayIntake(map[d]); return { x: d, y: x && x.mains >= 2 && !x.unknown ? x.kcal : null, full: x?.mains === 3 && !x.unknown, hi: x?.hi }; });
  const low = on && need.e && rows.slice(-8, -1).filter((r) => r.full && r.hi < need.e.bmr).length >= 3;
  const past = days.filter((d) => d.id !== date && (d.food?.length || Object.values(d.meals || {}).some((m) => m?.status))).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5);
  const G = [['prot', 'Protéines', target?.prot, 'var(--coral)'], ['carb', 'Glucides', target?.carb, 'var(--butter)'], ['fat', 'Lipides', target?.fat, 'var(--plum)'], ['fib', 'Fibres', [25, 30], 'var(--sage)']];
  const n10 = (n) => (Math.round(n / 10) * 10).toLocaleString('fr-FR'); const n0 = (n) => n.toLocaleString('fr-FR'); const line = (l, v, x = '') => `<div class="line fd-m"><span class="grow">${l}${x ? `<br><span class="subtle">${x}</span>` : ''}</span><b class="num">${v}</b></div>`;
  const gap = !target || !tot.count ? [] : tot.kcal < target.lo ? [`env. ${n10(target.lo - tot.kcal)} kcal`, 'Sous ta fourchette'] : tot.kcal > target.hi ? [`env. ${n10(tot.kcal - target.hi)} kcal`, 'Au-dessus de ta fourchette'] : ['aucune', 'Dans ta fourchette'];
  const menu = awake(plan).days[date];
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Mon suivi alimentaire', sub: 'Facultatif. Note ce que tu veux, au gramme ou à peu près.' }), `${pauseNote(['suivi', 'besoins'], 'Aucun repère à suivre. Noter reste possible, sans obligation.')}<div class="split"><div>
    <section class="sec"><div class="daynav"><button class="icon-btn" data-a="fdShift" data-d="-1" aria-label="Jour précédent">${icon('left')}</button><button class="fd-day" data-a="fdCal" aria-label="Choisir un jour dans le calendrier"><h2>${date === t ? 'Aujourd’hui' : esc(longDate(date))}</h2>${icon('calendar')}</button><button class="icon-btn" data-a="fdShift" data-d="1" aria-label="Jour suivant" ${date >= t ? 'disabled' : ''}>${icon('right')}</button></div>
    ${on ? (tot.count ? `<div class="fd-tot"><span class="subtle">Apports notés</span><b class="num">${n10(tot.kcal)}<small> kcal</small></b></div>
      ${target ? `${rangeBar(Math.round(tot.kcal / 10) * 10, target.lo, target.hi, `Environ ${n10(tot.kcal)} kilocalories notées, repère ${target.lo} à ${target.hi}`)}
        ${line('Objectif choisi', `${n0(target.lo)} à ${n0(target.hi)} kcal`, GOALS[need.goal].label)}${line('Besoins estimés', `${n0(need.e.lo)} à ${n0(need.e.hi)} kcal`, 'Ce que ton corps dépense par jour')}${line('Différence', ...gap)}<p class="hint" style="margin:var(--sp-2) 0 0">La différence est une indication : rien à finir, rien à économiser.</p>` : ''}
      <p class="hint" style="margin:var(--sp-3) 0 0">${I.LEVELS[tot.level] || ''} : entre ${tot.lo.toLocaleString('fr-FR')} et ${tot.hi.toLocaleString('fr-FR')} kcal.</p>` : `<p class="muted">Rien de noté pour ce jour. ${target ? `Ton repère : ${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal.` : ''}</p>`) : ''}
    ${!tot.count && map[addDays(date, -1)] && Again.daySlots(day, map[addDays(date, -1)]).length > 1 ? `<button class="btn secondary small" style="margin-top:var(--sp-3)" data-a="fdAgainDay">${icon('refresh')} Toute la journée comme ${dayWord(addDays(date, -1))}</button>` : ''}
    ${msg ? `<p class="note sage" style="margin-top:var(--sp-4)"><span>${msg}</span></p>` : ''}
    ${coach && coach.level === 'more' ? `<div class="note sage" style="margin-top:var(--sp-3)">${icon(coach.tips[0].icon)}<div><b>${esc(coach.tips[0].title)}.</b> ${esc(coach.tips[0].text)}${on && coach.margin ? ` Environ ${coach.margin} kcal de plus que ton repère restent tout à fait raisonnables aujourd’hui.` : ''}<br><a class="txt-btn" href="#/coach">Mes idées de repas</a></div></div>` : ''}
    ${low ? `<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>Plusieurs jours récents sont notés sous ce que ton corps dépense au repos. S’il manque des notes, tout va bien. Sinon, mange davantage, et parles-en à un médecin ou à un diététicien si c’est difficile.</span></p>` : ''}
    ${on && !quiet && !need.target && need.status !== 'ok' ? `<a class="txt-btn" href="#/nutrition/besoins">Situer ces chiffres : mes besoins ${icon('right')}</a>` : ''}</section>
    ${I.SLOTS_ALL.map((s) => slotBlock(s, day, menu)).join('')}</div>
  <div>${sec('Eau', `<div class="row between"><p style="margin:0">${water} sur ${goal} verres<br><span class="subtle">Le thé, la soupe et le café comptent aussi, en plus.</span></p><div class="stepper"><button data-a="fdWater" data-d="-1" aria-label="Retirer un verre">${icon('minus')}</button><button data-a="fdWater" data-d="1" aria-label="Ajouter un verre">${icon('plus')}</button></div></div>`)}
    ${tot.count ? sec('Dans l’assiette', `<div class="line fd-m"><span class="grow">Fruits et légumes</span><span class="num"><b>env. ${fv}</b> <span class="subtle">portion${fv > 1 ? 's' : ''}, repère 5</span></span></div>
      ${on ? `<div class="gauges">${G.map(([k, l, r, c]) => gauge(l, tot[k], r, { color: c, least: tot.part.includes(k) })).join('')}</div>
        <details class="more"><summary>Sucres, saturés, sel : le détail</summary>${nutTable([['Noté', tot]])}</details>` : ''}
      ${tot.rough ? '<p class="hint" style="margin-top:var(--sp-3)">Les repas notés « léger, moyen ou copieux » n’ont pas de détail : les protéines et les fibres sont donc sous-estimées.</p>' : ''}
      ${on ? sourceHint() : ''}`) : ''}
    ${on && rows.filter((r) => r.y).length >= 3 ? sec('Les 14 derniers jours', `${bandChart(rows, { lo: target?.lo, hi: target?.hi, unit: ' kcal', label: 'Énergie estimée par jour, sur 14 jours' })}<p class="hint" style="margin-top:var(--sp-2)">${target ? 'La bande claire est ton repère. ' : ''}Seuls les jours avec au moins deux repas estimés apparaissent. Regarde l’ensemble, pas un jour seul.</p>`) : ''}
    ${sec('Pour t’aider', `<div class="list">${on ? `<a class="list-item" href="#/nutrition/aliments"><span class="thumb coral">${icon('scale')}</span><span class="grow"><span class="nm">Calculer un aliment</span><br><span class="subtle">Ses valeurs selon le poids</span></span>${icon('right', 'chev')}</a>` : ''}<a class="list-item" href="#/nutrition/plats"><span class="thumb coral">${icon('plate')}</span><span class="grow"><span class="nm">Mes plats</span><br><span class="subtle">Créer et retrouver mes recettes</span></span>${icon('right', 'chev')}</a><a class="list-item" href="#/nutrition/portions"><span class="thumb sun">${icon('bowl')}</span><span class="grow"><span class="nm">Reconnaître les portions</span><br><span class="subtle">Avec ou sans balance</span></span>${icon('right', 'chev')}</a>
      <a class="list-item" href="#/nutrition/besoins"><span class="thumb coral">${icon('flame')}</span><span class="grow"><span class="nm">Mes besoins énergétiques</span></span>${icon('right', 'chev')}</a></div>
      ${numbersBlocked() ? '' : `<div class="row between" style="padding:var(--sp-3) 0 0"><div class="grow"><b>Afficher les calories</b><div class="hint">Le journal marche aussi sans chiffres.</div></div>${switchInput('fdShow', numbersOn(), 'Afficher les calories')}</div>`}`)}
    ${past.length ? sec('Jours précédents', `<a class="list-item" href="#/nutrition/historique"><span class="thumb sky">${icon('progress')}</span><span class="grow"><span class="nm">Historique et moyennes</span></span>${icon('right', 'chev')}</a><div class="list">${past.map((d) => { const names = [...Object.values(d.meals || {}).filter((m) => m?.status).map((m) => (R[m.r] && m.status !== 'other' ? R[m.r].name : m.text || 'Mangé')), ...(d.food || []).map((f) => f.name)]; return `<button class="list-item" data-a="fdGo" data-d="${d.id}"><span class="grow"><span class="nm">${esc(longDate(d.id))}</span><br><span class="subtle">${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? '…' : ''}</span></span>${icon('right', 'chev')}</button>`; }).join('')}</div>`) : ''}</div></div>`);
}

// ---------------- Ajouter ----------------
const saveDay = async (fn, msg) => { await updateDay(date, fn); if (msg) toast(msg); app.refresh(); };
const nLine = (e) => (shown.on ? `<p class="fd-live"><b class="num">env. ${kc(e.n.kcal)}</b><span class="subtle num">${g0(e.n.prot)} de protéines, ${g0(e.n.carb)} de glucides, ${g0(e.n.fat)} de lipides</span></p>` : '');
// Ajoute une ligne, ou remplace celle qu'on modifie
const put = (slot, e, entry) => { const x = { ...e, ...I.where(slot), id: entry?.id || uid(), at: entry?.at || Date.now() }; return saveDay((d) => { const l = d.food || []; d.food = entry ? l.map((y) => (y.id === x.id ? x : y)) : [...l, x]; }, entry ? 'Quantité mise à jour' : 'Ajouté'); };
const drop = (entry) => saveDay((x) => { x.food = (x.food || []).filter((y) => y.id !== entry.id); }, 'Retiré');

function addSheet(slot) {
  const sweet = !!MEAL_OF[slot]; const empty = !shown.day.meals?.[slot]?.status && slot !== 'drink' && !sweet;
  // Des idées toutes prêtes, puis n'importe quel aliment par la recherche : pas besoin de créer une recette
  const ideas = sweet ? RECIPES.filter((r) => r.kind.includes('dessert') && r.time <= 5 && isFor(r, state.profile) && inSeason(r, date))
    : slot === 'breakfast' ? [...new Set([usual(state.profile), ...RECIPES.filter((r) => r.kind.includes('breakfast') && r.time <= 5 && isFor(r, state.profile))].filter(Boolean))] : [];
  const amount = (food) => amountSheet(food, { okLabel: 'Ajouter', onOk: (e) => put(slot, e) });
  const f = finder({ id: 'fd', drink: slot === 'drink', focus: false,
    onFood: (food) => { sheet.close(); amount(food); }, onRecipe: (r) => { sheet.close(); recipeSheet(slot, r); }, onDish: (d) => { sheet.close(); dishSheet(d, { onOk: (e) => put(slot, e) }); }, onLabel: (n) => { sheet.close(); labelSheet(n, { onDone: amount }); },
    tail: () => `${ideas.length ? `<div class="label" style="margin-top:var(--sp-4)">${sweet ? 'Desserts tout simples' : 'Petits-déjeuners'}</div><div class="list">${ideas.map((r) => `<button class="list-item" data-a="idea" data-id="${r.id}">${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span></span>${shown.on ? `<span class="num subtle">env. ${kc(I.recipeNut(r.id).kcal)}</span>` : ''}</button>`).join('')}</div>` : ''}${empty ? `<div class="divider"></div><div class="label">Restaurant, CROUS, repas de famille ?</div><p class="hint" style="margin:var(--sp-1) 0 var(--sp-3)">Sans détail, juste une taille. C’est un ordre de grandeur.</p><div class="chips wrap">${sizeChips(slot).replaceAll('data-a="fdSize"', 'data-a="size"')}</div>` : ''}
      <button class="txt-btn" style="margin-top:var(--sp-3)" data-a="words">${icon('chat')} Décrire avec des mots</button>` });
  const sheet = openSheet({ title: `Ajouter : ${LONG[slot].toLowerCase()}`, body: f.html, changes: f.changes, actions: { ...f.actions,
    idea: (el) => { sheet.close(); recipeSheet(slot, R[el.dataset.id]); },
    words: () => { sheet.close(); describeSheet({ text: f.text(), okLabel: 'Ajouter au repas', onDone: (rows) => saveDay((x) => { x.food = [...(x.food || []), ...rows.map((r) => ({ ...wordsEntry(r), ...I.where(slot), id: uid(), at: Date.now() }))]; }, 'Ajouté') }); },
    size: async (el) => { const text = f.text(); sheet.close(); await saveDay((x) => { x.meals = { ...(x.meals || {}), [slot]: { status: 'other', text: text || 'Repas sans détail', size: el.dataset.v, at: Date.now() } }; }, 'Repas noté'); },
  } });
}
// Plat déjà noté : on repart des valeurs copiées dans la ligne, le passé ne suit pas les changements du plat
const snapshot = (e) => ({ id: e.d, name: e.name, servings: 1, cooked: e.g ? e.g / e.k : null, items: [{ name: e.name, q: 100, u: 'g', v: I.KEYS.map((k) => (e.n[k] == null || (e.n.part?.includes(k) && !e.n[k]) ? null : e.n[k] / e.k)) }] });

function calendarSheet(days) {
  const t = today(); let mk = monthKey(date); const noted = new Set(days.filter((d) => d.food?.length || Object.values(d.meals || {}).some((m) => m?.status)).map((d) => d.id));
  const body = () => { const first = `${mk}-01`; const n = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5)), 0).getDate();
    return `<div class="daynav"><button class="icon-btn" data-a="mo" data-d="-1" aria-label="Mois précédent">${icon('left')}</button><h2>${esc(monthName(mk))}</h2><button class="icon-btn" data-a="mo" data-d="1" aria-label="Mois suivant" ${mk >= monthKey(t) ? 'disabled' : ''}>${icon('right')}</button></div>
      <div class="month cal"><span aria-hidden="true">L</span><span aria-hidden="true">M</span><span aria-hidden="true">M</span><span aria-hidden="true">J</span><span aria-hidden="true">V</span><span aria-hidden="true">S</span><span aria-hidden="true">D</span>${'<span></span>'.repeat(weekday(first))}${Array.from({ length: n }, (_, i) => { const d = addDays(first, i); return `<button data-a="pick" data-d="${d}" class="${noted.has(d) ? 'has' : ''}" aria-pressed="${d === date}" ${d > t ? 'disabled' : ''} aria-label="${esc(longDate(d))}${noted.has(d) ? ', repas notés' : ''}">${i + 1}</button>`; }).join('')}</div>
      <p class="hint" style="margin-top:var(--sp-3)">Un point indique un jour avec des repas notés.</p>`; };
  const sheet = openSheet({ title: 'Choisir un jour', body, actions: { mo: (el) => { mk = monthKey(addDays(`${mk}-15`, Number(el.dataset.d) * 30)); sheet.update(body); }, pick: (el) => { date = el.dataset.d; sheet.close(); app.refresh(); } } });
}

// Depuis la fiche d'une recette : la noter au repas de son choix, aujourd'hui
export function eatRecipe(rec) {
  let k = 1; let slot = null;
  const body = () => `<div class="chips wrap">${[[0.5, 'La moitié'], [1, 'Une portion'], [1.5, 'Une et demie'], [2, 'Deux portions']].map(([v, l]) => `<button class="chip" data-a="k" data-v="${v}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>
    <div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Quel repas d’aujourd’hui ?</div><div class="chips wrap">${I.COURSES.filter((s) => s !== 'drink' && (!MEAL_OF[s] || !rec.kind || rec.kind.includes('dessert'))).map((s) => `<button class="chip" data-a="slot" data-v="${s}" aria-pressed="${s === slot}">${LONG[s]}</button>`).join('')}</div><button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">Ajouter à mon suivi</button>`;
  const sheet = openSheet({ title: esc(rec.name), body, actions: { k: (el) => { k = Number(el.dataset.v); sheet.update(body); }, slot: (el) => { slot = el.dataset.v; sheet.update(body); },
    ok: async () => { if (!slot) { toast('Choisis d’abord un repas', 'info'); return; } sheet.close(); await addEntry(today(), slot, I.recipeEntry(rec, k)); toast(`Ajouté : ${LONG[slot].toLowerCase()}`); } } });
}

// Portion d'une recette : repas du menu coché « Mangé » (meal) ou recette ajoutée en plus
function recipeSheet(slot, rec, entry, meal) {
  let k = meal ? meal.k || 1 : entry?.k || 1; const free = !meal && !entry && !shown.day.meals?.[slot]?.status && slot !== 'drink';
  const w = I.portionWeight(rec); const body = () => { const e = I.recipeEntry(rec, k); return `<div class="row" style="margin-bottom:var(--sp-3)">${plate(rec.id)}<div class="grow"><b>Ce que tu as mangé</b><div class="hint">${rec.servings ? `Une portion = la recette divisée par ${rec.servings}${w ? `, soit env. ${I.roundG(w.g)} g d’ingrédients avant cuisson` : ''}.` : 'Les valeurs du jour où tu l’as mangé.'}</div></div></div>
    <div class="chips wrap">${[[0.5, 'La moitié'], [1, 'Une portion'], [1.5, 'Une et demie'], [2, 'Deux portions']].map(([v, l]) => `<button class="chip" data-a="k" data-v="${v}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>${nLine(e)}
    <button class="btn block" style="margin-top:var(--sp-3)" data-a="ok">${meal || entry ? 'Enregistrer' : 'Ajouter'}</button>${meal || entry ? '<button class="btn danger block" style="margin-top:var(--sp-3)" data-a="del">Retirer du journal</button>' : ''}`; };
  const sheet = openSheet({ title: esc(rec.name), body, actions: {
    k: (el) => { k = Number(el.dataset.v); sheet.update(body); },
    ok: async () => { sheet.close(); await saveDay((x) => {
      if (meal || free) x.meals = { ...(x.meals || {}), [slot]: { ...(meal || I.eatenMeal(rec.id)), k } };
      else { const e = { ...I.recipeEntry(rec, k), ...I.where(slot), id: entry?.id || uid(), at: entry?.at || Date.now() }; const l = x.food || []; x.food = entry ? l.map((y) => (y.id === e.id ? e : y)) : [...l, e]; } }, 'Noté'); },
    del: async () => { sheet.close(); await saveDay((x) => { if (meal) { x.meals = { ...x.meals }; delete x.meals[slot]; } else x.food = (x.food || []).filter((y) => y.id !== entry.id); }, 'Retiré'); },
  } });
}

export function portionsView() {
  return page(banner({ tone: 'sage', backBtn: 'nutrition', title: 'Reconnaître les portions', sub: 'Avec les yeux et les mains. La balance, seulement si elle t’aide.' }), `
    <section class="sec"><p class="muted" style="max-width:62ch">Une balance de cuisine peut servir à apprendre : pèse un aliment quelques fois, regarde la place qu’il prend dans ton bol, puis range-la. Ces repères sont des habitudes courantes, pas des limites. Ta faim et ton activité comptent plus qu’eux.</p></section>
    <div class="shop-cols">${GUIDE.map((s) => sec(s.title, `<p class="muted">${s.intro}</p><table class="por"><thead class="sr-only"><tr><th>Aliment</th><th>Poids</th><th>Repère</th></tr></thead><tbody>${s.rows.map((r) => `<tr><th scope="row">${r[0]}</th><td class="num">${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table><p class="note sage" style="margin-top:var(--sp-3)"><span>${s.tip}</span></p>`)).join('')}</div>
    ${sec('L’assiette, sans rien peser', `<ul class="dots"><li>La moitié en légumes, crus ou cuits</li><li>Un quart en féculents, davantage les jours de sport</li><li>Un quart en protéines</li><li>Un peu de matière grasse, un fruit ou un laitage si tu en as envie</li></ul>`)}`);
}

export const foodActions = {
  fdShift(el) { date = addDays(date, Number(el.dataset.d)); if (date > today()) date = today(); app.refresh(); },
  fdGo(el) { date = el.dataset.d; app.refresh(); window.scrollTo(0, 0); },
  fdAdd: (el) => addSheet(el.dataset.s),
  fdAgain: (el) => again(el.dataset.d, [el.dataset.s]),
  async fdAgainDay() { const y = addDays(date, -1); await again(y, Again.daySlots(shown.day, await getDay(y))); },
  fdFelt: (el) => feltSheet(date, el.dataset.s, LONG[el.dataset.s], shown.day, () => app.refresh()),
  fdCal: async () => calendarSheet(await allDays()),
  fdNote(el) { const s = el.dataset.s; const sheet = openSheet({ title: `Note : ${LONG[s].toLowerCase()}`, body: `<textarea class="input" id="fd-t" rows="4" maxlength="500" aria-label="Note" placeholder="Avec qui, où, ta faim, ce que tu veux retenir…">${esc(shown.day.foodNotes?.[s] || '')}</textarea><button class="btn block" style="margin-top:var(--sp-3)" data-a="ok">Enregistrer</button>`, actions: {
    ok: async () => { const v = document.getElementById('fd-t').value.trim(); sheet.close(); await saveDay((x) => { x.foodNotes = { ...(x.foodNotes || {}) }; if (v) x.foodNotes[s] = v; else delete x.foodNotes[s]; }, v ? 'Note enregistrée' : 'Note effacée'); } } }); },
  async fdEdit(el) {
    const e = (shown.day.food || []).find((x) => x.id === el.dataset.id); if (!e) return; if (e.r && R[e.r]) { recipeSheet(I.courseOf(e), R[e.r], e); return; }
    if (e.d) { dishSheet(snapshot(e), { entry: e, okLabel: 'Enregistrer', onOk: (x) => put(I.courseOf(e), { ...x, fv: Math.round((e.fv || 0) * (x.k / e.k)) }, e), onDel: () => drop(e) }); return; }
    if (e.f?.startsWith('c:')) await loadTable().catch(() => {});
    const food = findFood(e.f) || { id: e.f || 'x', name: e.name, cat: 'perso', custom: true, portions: [], v: I.KEYS.map((k) => (e.n[k] == null || (e.n.part?.includes(k) && !e.n[k]) ? null : (e.n[k] / (e.g || 100)) * 100)) };
    amountSheet(food, { entry: e, okLabel: 'Enregistrer', onOk: (x) => put(I.courseOf(e), x, e), onDel: () => drop(e) });
  },
  fdMeal(el) { const s = el.dataset.s; const m = shown.day.meals[s]; if (m.nut) { recipeSheet(s, { id: m.r, name: m.text, nut: m.nut }, null, m); return; } if (R[m.r]) { recipeSheet(s, { id: m.r, name: R[m.r].name, nut: I.mealNut(m) }, null, m); return; }
    const sheet = openSheet({ title: esc(m.text || 'Repas'), body: `<p class="muted">Quelle taille, à peu près ?</p><div class="chips wrap">${Object.entries(I.SIZES).map(([k, v]) => `<button class="chip" data-a="v" data-v="${k}" aria-pressed="${m.size === k}">${v.label}</button>`).join('')}</div><button class="btn danger block" style="margin-top:var(--sp-4)" data-a="del">Retirer du journal</button>`, actions: {
      v: async (b) => { sheet.close(); await saveDay((x) => { x.meals = { ...x.meals, [s]: { ...x.meals[s], size: b.dataset.v } }; }, 'Noté'); },
      del: async () => { sheet.close(); await saveDay((x) => { x.meals = { ...x.meals }; delete x.meals[s]; }, 'Retiré'); } } }); },
  fdSize: (el) => saveDay((x) => { x.meals = { ...x.meals, [el.dataset.s]: { ...x.meals[el.dataset.s], size: el.dataset.v } }; }, 'Noté'),
  async fdAte(el) { const s = el.dataset.s; const r = (await getWeekPlan(date)).days[date]?.[s]?.r; await saveDay((x) => { x.meals = { ...(x.meals || {}), [s]: I.eatenMeal(r) }; }); },
  fdWater: (el) => saveDay((x) => { x.water = Math.max(0, (x.water || 0) + Number(el.dataset.d)); }),
};
export const foodChanges = { async fdShow(el) { await saveNutri({ show: el.checked }); app.refresh(); } };
export { kc };
