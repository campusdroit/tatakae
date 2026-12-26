// Cuisine : « J'ai envie de… » et « Mon matériel ». Calculs dans js/core/cravings.js et js/data/gear.js.
import { empty } from '../art/blank.js';
import { state, getWeekPlan, savePlan, getDay, saveProfile, allPlans } from '../core/state.js';
import { today, addDays, weekDays, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { plate } from '../art/plates.js';
import { esc, toast, openSheet } from '../core/ui.js';
import { RECIPES, R, SLOTS } from '../data/recipes.js';
import { suggestionsFor } from '../data/planner.js';
import { GEAR, canCook, hasInventory, lacking } from '../data/gear.js';
import { understand, search } from '../core/cravings.js';
import { setMeal } from '../core/shopping.js';
import { context, money, num, fillerFor } from './shopping.js';
import { uid } from '../core/db.js';
import { app } from '../app.js';

const st = { q: '', time: 0, budget: '', people: null, have: false, more: false, asked: null };
let data = {}; // contexte du dernier affichage : prix, placards, recettes déjà prévues

// ---------------- J'ai envie de… ----------------
const IDEAS = ['Gâteau au chocolat', 'Cookies', 'Burger', 'Pâtes', 'Un dessert', 'Réconfortant', 'Découvrir'];
const list3 = (l) => (l.length > 3 ? `${l.slice(0, 3).join(', ')}…` : l.join(', '));

function resRow(x) {
  const miss = x.missing.length; const names = list3(x.missing.map((m) => m.name.toLowerCase()));
  const buy = miss ? `env. ${money(x.cost)}${x.unknown ? ' (incomplet)' : ''}` : '';
  const stock = !data.stocked ? `Ingrédients : ${buy}` : miss ? `${miss > 1 ? `Il manque ${miss} ingrédients` : 'Il manque 1 ingrédient'} : ${esc(names)}, ${buy}` : 'Tout est là';
  return `<a class="list-item" href="#/nutrition/recette/${x.r.id}?p=${x.p}">${plate(x.r.id)}<span class="grow"><span class="nm">${esc(x.r.name)}</span><br><span class="subtle num">${x.time} min, ${esc(x.v.label.split(',')[0].toLowerCase())}, ${x.p} portion${x.p > 1 ? 's' : ''}</span><br><span class="subtle num ${data.stocked && !miss ? 'here' : ''}">${stock}</span></span>${icon('right', 'chev')}</a>`;
}

function results() {
  const u = understand(st.q); const got = u.dishes.length || u.foods.length || u.moods.length || u.light || u.fresh || u.cheap || u.time || u.budget != null || u.people || u.no.length;
  const res = search(u, { profile: state.profile, cx: data.cx, people: st.people || state.profile.people || 1, time: st.time || null, budget: num(st.budget), have: st.have, known: data.known });
  data.stocked = res.stocked;
  const said = u.unknown.length ? esc(u.unknown.join(' ')) : '';
  const msg = [];
  if (said) msg.push(got ? `Je n’ai pas reconnu « ${said} ». Voici ce qui correspond au reste.` : `Je n’ai pas reconnu « ${said} », ou je n’ai pas encore cette recette. Voici d’autres idées gourmandes.`);
  if (res.near) msg.push('Aucune recette ne réunit tout : celles-ci s’en approchent.');
  if (res.blocked.length) { const b = res.blocked[0]; msg.push(`« ${esc(b.name)} »${res.blocked.length > 1 ? ` et ${res.blocked.length - 1} autre${res.blocked.length > 2 ? 's' : ''}` : ''} : pas de version adaptée à ton matériel, donc pas proposée. <a href="#/nutrition/materiel">Voir mon matériel</a>`); }
  const n = st.more ? 40 : 6; const shown = res.list.slice(0, n);
  return `${msg.map((m) => `<p class="note" style="margin:0 0 var(--sp-3)"><span>${m}</span></p>`).join('')}
    ${shown.length ? `<div class="list">${shown.map(resRow).join('')}</div>${res.list.length > n ? `<button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="kxMore">Voir ${res.list.length - n} autre${res.list.length - n > 1 ? 's' : ''} idée${res.list.length - n > 1 ? 's' : ''}</button>` : ''}
      <p class="hint" style="margin-top:var(--sp-3)">Prix estimés pour les quantités utilisées${data.stocked ? ', sans ce que tu as déjà' : ''} : en magasin, tu achètes parfois un paquet entier.</p>`
    : empty(`Rien avec ces réglages. Essaie avec plus de temps${num(st.budget) != null || u.budget != null ? ', un budget plus large' : ''} ou un autre mot.`, { art: 'loupe' })}`;
}
const refreshResults = () => { const el = document.getElementById('kx-res'); if (el) el.innerHTML = results(); };

export async function cravingsView(query = {}) {
  if (query.q != null && st.asked !== query.q) { st.asked = query.q; st.q = String(query.q).slice(0, 120); st.more = false; }
  const plan = await getWeekPlan(today()); const known = new Set();
  for (const p of await allPlans()) for (const [d, day] of Object.entries(p.days)) if (d < today()) Object.values(day).forEach((m) => m.r && known.add(m.r));
  data = { cx: await context([], plan), known };
  const saved = state.profile.cravings || []; const stocked = Object.values(state.pantry).filter((x) => x.qty !== 0).length;
  const open = document.getElementById('kx-set')?.open; const people = st.people || state.profile.people || 1;
  const chosen = [st.time ? `${st.time} min au plus` : 'Temps', num(st.budget) != null ? `${st.budget} € au plus` : 'budget', people > 1 || st.people ? `${people} portion${people > 1 ? 's' : ''}` : 'portions', ...(st.have ? ['avec mes placards'] : [])].join(', ');
  return page(banner({ tone: 'butter', back: 'nutrition', title: 'J’ai envie de…', sub: 'La vraie recette, faisable avec ce que tu as.' }), `<div class="split"><div>
    <section class="sec"><div class="field"><label for="kx-q">Ton envie, avec tes mots</label><input id="kx-q" class="input" data-live data-c="kxQ" value="${esc(st.q)}" placeholder="Ex. un gâteau au chocolat pour 4" maxlength="120" autocomplete="off" enterkeyhint="search"></div>
      <div class="chips wrap">${IDEAS.map((x) => `<button class="chip" data-a="kxIdea" data-v="${x}">${x}</button>`).join('')}</div>
      <button class="txt-btn" data-a="kxSave">${icon('star')} Garder cette envie pour plus tard</button>
      <details class="more" id="kx-set" ${open ? 'open' : ''}><summary>${esc(chosen)}</summary><div class="label" style="margin-bottom:var(--sp-2)">Temps disponible</div>
      <div class="chips wrap" style="margin-bottom:var(--sp-4)">${[[0, 'Peu importe'], [15, '15 min'], [30, '30 min'], [60, '1 h']].map(([k, l]) => `<button class="chip" data-a="kxTime" data-v="${k}" aria-pressed="${st.time === k}">${l}</button>`).join('')}</div>
      <div class="field"><label for="kx-b">Budget pour ce qui manque (€)</label><input id="kx-b" class="input" inputmode="decimal" placeholder="Facultatif" data-live data-c="kxBudget" value="${esc(st.budget)}"></div>
      <div class="row between"><b>Portions</b><div class="stepper"><button data-a="kxPeople" data-d="-1" aria-label="Moins">${icon('minus')}</button><span class="val num">${st.people || state.profile.people || 1}</span><button data-a="kxPeople" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
      ${stocked ? `<button class="chip" style="margin-top:var(--sp-4)" data-a="kxHave" aria-pressed="${st.have}">Avec ce que j’ai, ou presque</button>` : ''}</details></section></div>
    <div>${sec('Pour toi', `<div id="kx-res" aria-live="polite">${results()}</div>`)}
    ${saved.length ? sec('Mes envies notées', `<div class="list">${saved.map((c) => `<div class="list-item"><button class="grow nm" style="text-align:left;min-height:44px" data-a="kxIdea" data-v="${esc(c.text)}">${esc(c.text)}</button><button class="icon-btn" data-a="kxEdit" data-id="${c.id}" aria-label="Modifier ${esc(c.text)}">${icon('edit')}</button><button class="icon-btn" data-a="kxDel" data-id="${c.id}" aria-label="Retirer ${esc(c.text)}">${icon('trash')}</button></div>`).join('')}</div>`) : ''}
    ${sec('Ma cuisine', `<div class="list"><a class="list-item" href="#/nutrition/materiel"><span class="thumb sky">${icon('plate')}</span><span class="grow"><span class="nm">Mon matériel</span><br><span class="subtle">${gearSummary()}</span></span>${icon('right', 'chev')}</a>
        <a class="list-item" href="#/nutrition/placards"><span class="thumb sun">${icon('bowl')}</span><span class="grow"><span class="nm">Ce que j’ai déjà</span><br><span class="subtle">${stocked ? `${stocked} aliment${stocked > 1 ? 's' : ''}` : 'Indique ce que tu as pour cuisiner avec'}</span></span>${icon('right', 'chev')}</a></div>`)}</div></div>`);
}

// ---------------- Mon matériel ----------------
const K = () => { const k = state.profile.kitchen || {}; return { own: { ...(k.own || {}) }, custom: [...(k.custom || [])] }; };
const saveK = async (k) => { await saveProfile({ kitchen: k }); app.refresh(); };
const doable = () => RECIPES.filter((r) => canCook(r, state.profile.kitchen)).length;
export function gearSummary() {
  const k = K(); if (!hasInventory(k)) return 'À indiquer, pour ne voir que des recettes faisables';
  const have = [...Object.keys(GEAR).filter((id) => k.own[id] === true).map((id) => GEAR[id].n), ...k.custom.map((c) => c.name)];
  return have.length ? esc(have.join(', ')) : 'Aucun appareil déclaré';
}
// Repas à venir, pas encore notés, que le matériel déclaré ne permet pas de cuisiner
async function stuck() {
  const out = []; const t = today();
  for (const ref of [t, addDays(t, 7)]) {
    if (ref !== t && !(await allPlans()).some((p) => p.id === weekDays(ref)[0])) continue; // on ne crée pas la semaine suivante pour vérifier
    const plan = await getWeekPlan(ref);
    for (const d of weekDays(ref)) { if (d < t) continue; const log = (await getDay(d)).meals || {};
      for (const [s, m] of Object.entries(plan.days[d] || {})) if (m.r && R[m.r] && !m.leftover && !log[s] && !canCook(R[m.r], state.profile.kitchen)) out.push({ plan, d, s, r: R[m.r] }); }
  }
  return out;
}
export async function gearView() {
  const k = K(); const any = hasInventory(k); const bad = any ? await stuck() : []; const n = doable();
  return page(banner({ tone: 'sage', back: 'nutrition/envies', title: 'Mon matériel', sub: 'Les recettes proposées en tiennent toujours compte.' }), `<div class="split"><div>
    <section class="sec"><p class="muted">${any ? `<b class="num">${n}</b> recettes sur ${RECIPES.length} sont faisables chez toi.` : 'Rien d’indiqué pour l’instant : toutes les recettes sont proposées.'}</p>
      <div class="list">${Object.entries(GEAR).map(([id, g]) => `<div class="list-item gear"><span class="grow"><span class="nm">${g.n}</span>${g.hint ? `<br><span class="subtle">${g.hint}</span>` : ''}</span>
        <div class="segmented seg-auto" role="group" aria-label="${g.n}"><button data-a="kgSet" data-id="${id}" data-v="1" aria-pressed="${k.own[id] === true}">J’ai</button><button data-a="kgSet" data-id="${id}" data-v="0" aria-pressed="${k.own[id] === false}">Non</button></div></div>`).join('')}</div>
      <p class="hint" style="margin-top:var(--sp-3)">Dès que tu déclares un appareil, ceux que tu n’as pas cochés sont considérés comme absents. Seules les plaques sont supposées présentes tant que tu ne dis pas « Non ». Touche à nouveau un choix pour l’effacer.</p></section></div><div>
    ${bad.length ? sec('Déjà prévus', `<p class="muted">${bad.length > 1 ? 'Ces repas demandent' : 'Ce repas demande'} un appareil que tu n’as pas.</p><div class="list">${bad.map((x) => `<div class="list-item">${plate(x.r.id)}<span class="grow"><span class="nm">${esc(x.r.name)}</span><br><span class="subtle">${esc(longDate(x.d))}, ${SLOTS[x.s].label.toLowerCase()}. Il faut : ${lacking(x.r, k)}</span></span></div>`).join('')}</div>
      <button class="btn block" style="margin-top:var(--sp-3)" data-a="kgSwap">Remplacer ${bad.length > 1 ? 'ces repas' : 'ce repas'}</button>`) : ''}
    ${sec('Autre appareil', `${k.custom.length ? `<div class="list">${k.custom.map((c) => `<button class="list-item" data-a="kgCustom" data-id="${c.id}"><span class="grow"><span class="nm">${esc(c.name)}</span><br><span class="subtle">${c.as?.length ? `Sert aussi de : ${c.as.map((x) => GEAR[x].short).join(', ')}` : 'Noté, aucune recette ne l’utilise'}</span></span>${icon('edit', 'chev')}</button>`).join('')}</div>` : ''}
      <button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="kgCustom">${icon('plus')} Ajouter un appareil</button>`)}</div></div>`);
}
function customSheet(id) {
  const c = K().custom.find((x) => x.id === id); let name = c?.name || ''; const as = new Set(c?.as || []);
  const body = () => `<div class="field"><label for="kg-n">Nom</label><input id="kg-n" class="input" data-live data-c="name" maxlength="40" value="${esc(name)}" placeholder="Ex. Appareil à raclette"></div>
    <div class="label" style="margin-bottom:var(--sp-2)">Il peut remplacer (facultatif)</div>
    <div class="chips wrap">${['plaques', 'four', 'airfryer', 'microondes', 'mixeur', 'grillepain'].map((x) => `<button class="chip" data-a="as" data-v="${x}" aria-pressed="${as.has(x)}">${GEAR[x].n}</button>`).join('')}</div>
    <p class="hint" style="margin:var(--sp-3) 0 var(--sp-4)">Ne coche que ce qu’il fait vraiment : les recettes s’appuieront dessus, avec les temps prévus pour l’appareil remplacé. À surveiller les premières fois.</p>
    <button class="btn block" data-a="ok">Enregistrer</button>${c ? `<button class="txt-btn" style="margin-top:var(--sp-3)" data-a="del">${icon('trash')} Retirer cet appareil</button>` : ''}`;
  const sheet = openSheet({ title: c ? 'Modifier l’appareil' : 'Ajouter un appareil', body,
    changes: { name: (el) => { name = el.value; } },
    actions: {
      as: (el) => { const x = el.dataset.v; as.has(x) ? as.delete(x) : as.add(x); sheet.update(body); },
      ok: async () => {
        const n = name.trim(); if (!n) { toast('Donne-lui un nom', 'alert'); return; }
        const k = K(); const item = { id: c?.id || uid(), name: n, as: [...as] };
        k.custom = c ? k.custom.map((x) => (x.id === c.id ? item : x)) : [...k.custom, item]; sheet.close(); await saveK(k); toast('Enregistré');
      },
      del: async () => { const k = K(); k.custom = k.custom.filter((x) => x.id !== c.id); sheet.close(); await saveK(k); toast('Appareil retiré', 'check', { label: 'Annuler', run: async () => { const b = K(); b.custom.push(c); await saveK(b); } }); },
    } });
}

const setQ = (v) => { st.q = v; st.more = false; const el = document.getElementById('kx-q'); if (el) el.value = v; refreshResults(); };
export const kitchenActions = {
  kxIdea: (el) => { setQ(el.dataset.v); document.getElementById('kx-res')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); },
  kxTime: (el) => { st.time = Number(el.dataset.v); st.more = false; app.refresh(); },
  kxPeople: (el) => { st.people = Math.max(1, Math.min(12, (st.people || state.profile.people || 1) + Number(el.dataset.d))); app.refresh(); },
  kxHave: () => { st.have = !st.have; app.refresh(); },
  kxMore: () => { st.more = true; refreshResults(); },
  async kxSave() {
    const text = st.q.trim(); if (!text) { toast('Écris d’abord ton envie', 'alert'); return; }
    const l = state.profile.cravings || []; if (l.some((c) => c.text.toLowerCase() === text.toLowerCase())) { toast('Déjà notée'); return; }
    await saveProfile({ cravings: [{ id: uid(), text }, ...l] }); toast('Envie notée'); app.refresh();
  },
  kxEdit(el) {
    const c = (state.profile.cravings || []).find((x) => x.id === el.dataset.id); if (!c) return;
    const sheet = openSheet({ title: 'Modifier cette envie', body: `<div class="field"><label for="kx-e">Mon envie</label><input id="kx-e" class="input" maxlength="120" value="${esc(c.text)}"></div><button class="btn block" data-a="ok">Enregistrer</button>`, actions: { ok: async () => {
      const text = document.getElementById('kx-e').value.trim(); if (!text) { toast('Écris ton envie', 'alert'); return; }
      await saveProfile({ cravings: state.profile.cravings.map((x) => (x.id === c.id ? { ...x, text } : x)) }); sheet.close(); app.refresh();
    } } });
  },
  async kxDel(el) {
    const old = state.profile.cravings || []; await saveProfile({ cravings: old.filter((x) => x.id !== el.dataset.id) }); app.refresh();
    toast('Envie retirée', 'check', { label: 'Annuler', run: async () => { await saveProfile({ cravings: old }); app.refresh(); } });
  },
  async kgSet(el) { const k = K(); const v = el.dataset.v === '1'; if (k.own[el.dataset.id] === v) delete k.own[el.dataset.id]; else k.own[el.dataset.id] = v; await saveK(k); },
  kgCustom: (el) => customSheet(el.dataset.id),
  async kgSwap() {
    const bad = await stuck(); const plans = [...new Set(bad.map((x) => x.plan))]; const old = plans.map((p) => JSON.parse(JSON.stringify(p))); let done = 0;
    for (const x of bad) {
      if (x.plan.days[x.d]?.[x.s]?.r !== x.r.id) continue; // déjà changé avec le repas précédent
      const used = new Set(Object.values(x.plan.days).flatMap((d) => Object.values(d).map((m) => m.r)));
      const l = suggestionsFor(x.s, state.profile, x.r.id).filter((r) => r.solo !== false); const near = l.filter((r) => !used.has(r.id) && r.servings === x.r.servings); const r = near[0] || l.find((y) => !used.has(y.id)) || l[0];
      if (r) { setMeal(x.plan, x.d, x.s, { r: r.id }, { filler: fillerFor(x.plan) }); done++; }
    }
    if (!done) { toast('Aucune recette faisable pour ces repas', 'alert'); return; }
    for (const p of plans) await savePlan(p); app.refresh();
    toast(done > 1 ? 'Repas remplacés' : 'Repas remplacé', 'check', { label: 'Annuler', run: async () => { for (const p of old) await savePlan(p); app.refresh(); } });
  },
};
export const kitchenChanges = {
  kxQ: (el) => { st.q = el.value; st.more = false; refreshResults(); },
  kxBudget: (el) => { st.budget = el.value; refreshResults(); },
};
