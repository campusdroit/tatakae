// Le coach du jour : résumé sur l'accueil, page complète, semaine, cycle, tendances et réglage.
// Aucune décision ici : tout vient de js/core/brain.js par coachNow().
import { state, saveProfile, updateDay, getDay, allDays, getWeekPlan, savePlan, allPlans } from '../core/state.js';
import { today, addDays, longDate, shortDate, dayName, dayShort, weekday, monthKey, monthName, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, hub } from '../core/layout.js';
import { esc, toast, openSheet, scale, switchInput, plural, fmtNum } from '../core/ui.js';
import { figure } from '../art/figure.js';
import { plate } from '../art/plates.js';
import { empty } from '../art/blank.js';
import { R, SLOTS } from '../data/recipes.js';
import { BODY } from '../data/injuries.js';
import { DIFF } from '../data/library.js';
import { coachNow, coachWeek, coachMeals, coachProgress, keepPlan, moveSession, undoMove, savePhysio } from '../core/coachday.js';
import { MODES, tracks, modeOf, status } from '../core/cycle.js';
import { SOURCE, proof, sure } from '../core/brain.js';
import { setMeal, clone } from '../core/shopping.js';
import { fillerFor } from './shopping.js';
import { proposeSheet } from './sessions.js';
import { videoSec, videoActions } from './videos.js';
import { prog as myProg } from '../core/programday.js';
import { app } from '../app.js';

const pday = (d) => shortDate(d).replace(/\.$/, ''); const five = [1, 2, 3, 4, 5].map((v) => ({ v, l: String(v) })); const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const seg = (a, o, cur, x = '') => `<div class="segmented ${x}">${o.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(cur ?? '') === String(v)}">${l}</button>`).join('')}</div>`;
const chip = (k, v, l, on) => `<button class="chip" data-a="ckSet" data-k="${k}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
const q = (label, sub, inner) => `<div class="q"><div class="q-h"><h3>${label}</h3>${sub ? `<span class="hint">${sub}</span>` : ''}</div>${inner}</div>`;
const pick = (k, value) => scale({ name: 'ckSet', value, items: five, cls: 'num' }).replaceAll('data-a="ckSet"', `data-a="ckSet" data-k="${k}"`);
const more = (href, t) => `<a class="txt-btn" href="#/${href}">${t} ${icon('right')}</a>`;
const src = (k) => `<span class="src">${SOURCE[k]}</span>`;

// ---------------- Le point du jour ----------------
const SYM = [['ventre', 'Ventre gonflé'], ['digestion', 'Digestion difficile'], ['nausee', 'Nausées'], ['tete', 'Maux de tête'], ['seins', 'Seins sensibles'], ['irritable', 'Irritabilité'], ['abondant', 'Règles très abondantes']];
// Les mêmes questions dans Bien-être et dans la feuille de l'accueil : une seule écriture, dans day.checkin
export const bodyQuestions = (c) => `${q('Fatigue', 'de reposé à épuisé', pick('fatigue', c.fatigue))}${q('Courbatures', 'd’aucune à très fortes', pick('soreness', c.soreness))}${q('Faim', 'de faible à très forte', pick('hunger', c.hunger))}
  ${q('Douleur inhabituelle', '', `<div class="chips wrap">${[[0, 'Aucune'], [1, 'Légère'], [2, 'Gênante'], [3, 'Forte']].map(([v, l]) => chip('pain', v, l, c.pain?.level === v)).join('')}</div>${c.pain?.level ? `<div class="field" style="margin:var(--sp-3) 0 0"><label for="ck-zone">Où, si tu veux le préciser</label><select id="ck-zone" class="input" data-c="ckZone"><option value="">Non précisé</option>${BODY.map((b) => `<option value="${b.id}" ${c.pain.zone === b.id ? 'selected' : ''}>${b.label}</option>`).join('')}</select></div>` : ''}<p class="hint" style="margin:var(--sp-3) 0 0">Vive, d’un seul côté ou dans une articulation. Les courbatures se notent juste au-dessus.</p>`)}
  ${q('Une envie ?', '', `<div class="chips wrap">${[['sucre', 'Sucré'], ['sale', 'Salé'], ['gras', 'Réconfortant']].map(([v, l]) => chip('crave', v, l, c.crave === v)).join('')}${chip('sick', 1, 'Je suis malade', c.sick)}</div>`)}`;
export function cycleQuestions(c) {
  if (!tracks(state.profile)) return ''; const m = modeOf(state.profile); const natural = m !== 'hormonal' && m !== 'none';
  return q('Cycle', more('coach/cycle', natural ? 'Mon cycle' : 'Mes saignements'), `<div class="row between" style="margin-bottom:var(--sp-3)"><span>${natural ? 'Règles aujourd’hui' : 'Saignements aujourd’hui'}</span>${switchInput('ckPeriod', !!c.period, 'Règles aujourd’hui')}</div>
    <div class="label" style="margin-bottom:var(--sp-2)">${natural ? 'Douleurs de règles' : 'Douleurs dans le bas du ventre'}</div>${seg('ckCramp', [[0, 'Non'], [1, 'Légères'], [2, 'Moyennes'], [3, 'Fortes']], c.sym?.crampes ?? '', 'seg-auto')}
    <div class="chips wrap" style="margin-top:var(--sp-3)">${SYM.map(([v, l]) => chip('sym', v, l, c.sym?.[v])).join('')}</div>`);
}
export const setCheck = (date, fn) => updateDay(date, (x) => { const c = { ...(x.checkin || {}) }; fn(c); c.at = Date.now(); x.checkin = c; });
// Gestes communs ; `at()` donne le jour concerné, `done` réaffiche
export const checkActions = (at, done) => ({
  async ckSet(el) {
    const { k, v } = el.dataset; await setCheck(at(), (c) => {
      if (k === 'pain') { const n = Number(v); if (c.pain?.level === n) delete c.pain; else c.pain = { ...(n ? c.pain : {}), level: n }; }
      else if (k === 'sym') { c.sym = { ...(c.sym || {}) }; if (c.sym[v]) delete c.sym[v]; else c.sym[v] = 1; }
      else if (k === 'sick') c.sick = !c.sick; else if (k === 'crave') c.crave = c.crave === v ? null : v; else c[k] = c[k] === Number(v) ? null : Number(v);
    }); done();
  },
  async ckCramp(el) { await setCheck(at(), (c) => { c.sym = { ...(c.sym || {}), crampes: Number(el.dataset.v) }; }); done(); },
});
export const checkChanges = (at, done = () => {}) => ({
  async ckPeriod(el) { await setCheck(at(), (c) => { c.period = el.checked; }); done(); },
  async ckZone(el) { await setCheck(at(), (c) => { c.pain = { ...(c.pain || { level: 1 }), zone: el.value || null }; }); },
});
async function checkSheet() {
  const t = today(); let day = await getDay(t);
  const body = () => { const c = day.checkin || {}; const h = c.sleepHours ?? day.health?.sleepHours; return `<p class="muted" style="margin-top:0">Réponds à ce que tu veux. Chaque réponse est enregistrée tout de suite.</p>${q('Énergie', 'de à plat à en forme', pick('energy', c.energy))}
    ${q('Sommeil', h == null ? 'pas encore noté' : `${fmtNum(h)} h`, `<div class="chips wrap">${[5, 6, 7, 8, 9].map((n) => `<button class="chip" data-a="ckSleep" data-v="${n}" aria-pressed="${h != null && Math.round(h) === n}">${n === 5 ? '5 h ou moins' : n === 9 ? '9 h ou plus' : `${n} h`}</button>`).join('')}</div>`)}${bodyQuestions(c)}${cycleQuestions(c)}<button class="btn block" style="margin-top:var(--sp-4)" data-a="__close">Voir mes conseils</button>`; };
  const again = async () => { day = await getDay(t); s.update(body); };
  const s = openSheet({ title: 'Comment te sens-tu ?', body, onClose: () => app.refresh(), changes: checkChanges(() => t, again), actions: { ...checkActions(() => t, again),
    async ckSleep(el) { const v = Number(el.dataset.v); await setCheck(t, (c) => { c.sleepHours = c.sleepHours === v ? null : v; }); again(); } } });
  s.el.addEventListener('click', (e) => { if (e.target.closest('a[href]')) s.close(); });
}
// Faim avant, rassasiement après : facultatif, rangé avec le jour (day.felt), repris par le coach
export function feltSheet(date, slot, name, day, after) {
  let f = { ...(day.felt?.[slot] || {}) }; const row = (k, t, sub) => q(t, sub, scale({ name: 'fs', value: f[k], items: five, cls: 'num' }).replaceAll('data-a="fs"', `data-a="fs" data-k="${k}"`));
  const body = () => `${row('hunger', 'Ma faim avant', 'de faible à très forte')}${row('full', 'Rassasié après', 'de pas du tout à très bien')}${row('energy', 'Mon énergie ensuite', 'de à plat à en forme')}
    ${q('En plus', '', `<div class="chips wrap">${[['crave', 'J’avais une envie précise'], ['pang', 'J’ai eu une fringale avant']].map(([k, l]) => `<button class="chip" data-a="ft" data-k="${k}" aria-pressed="${!!f[k]}">${l}</button>`).join('')}</div>`)}<p class="hint">Rien n’est bon ou mauvais ici. Après quelques repas, le coach repère les plats qui te calent vraiment.</p><button class="btn block" style="margin-top:var(--sp-3)" data-a="ok">Enregistrer</button>`;
  const s = openSheet({ title: `Ressenti : ${low(name)}`, body, actions: { fs: (el) => { const { k } = el.dataset; const v = Number(el.dataset.v); f[k] = f[k] === v ? null : v; s.update(body); }, ft: (el) => { f[el.dataset.k] = !f[el.dataset.k]; s.update(body); },
    ok: async () => { f = Object.fromEntries(Object.entries(f).filter(([, v]) => v)); s.close(); await updateDay(date, (x) => { x.felt = { ...(x.felt || {}) }; if (Object.keys(f).length) x.felt[slot] = f; else delete x.felt[slot]; }); toast('Ressenti noté'); after(); } } });
}

// ---------------- Accueil ----------------
const chipsOf = (d) => { const s = d.state; const st = d.st; return [
  d.phase && `${d.phase}${st.sure === 'estimated' ? ' (estimée)' : ''}`, st.on && st.natural && st.day && !d.phase && `Jour ${st.day} du cycle`, s.energy && `Énergie ${s.energy}/5`, s.fatigue >= 4 && `Fatigue ${s.fatigue}/5`, s.sleep != null && `Sommeil ${fmtNum(s.sleep)} h`, s.pain > 0 && 'Douleur notée'].filter(Boolean).map((x) => `<span class="tag">${esc(x)}</span>`).join(''); };
const ICON = { rest: 'moon', swap: 'walk', postpone: 'calendar', lighter: 'leaf', keep: 'sport', free: 'sun', done: 'check', paused: 'pause' };
const card = (ic, tone, over, title, text) => `<div class="co-it"><span class="thumb ${tone}">${icon(ic)}</span><div><span class="subtle">${over}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></div></div>`;
export function choiceButtons(d) {
  const x = d.train; if (!['lighter', 'swap', 'postpone', 'rest'].includes(x.action)) return ''; const lift = d.planned?.some((p) => p.kind === 'lift' && !p.done);
  if (d.choice === 'plan') return '<button class="txt-btn" data-a="coPlan" data-v="0">Revenir au conseil</button>';
  return `${x.to && lift && x.action !== 'lighter' ? `<button class="txt-btn" data-a="coMove" data-from="${d.today}" data-to="${x.to}">${icon('calendar')} Déplacer à ${low(dayName(x.to))}</button>` : ''}<button class="txt-btn" data-a="coPlan" data-v="1">Garder le programme prévu</button>`;
}
const nb = (h) => h.replace(/ ([:;?!»])/g, '\u00a0$1'); // pas de ponctuation seule en début de ligne
export function coachSec(d) {
  const x = d.train; const kept = d.choice === 'plan'; const f = d.food.tips[0];
  return nb(sec('Les recommandations de ton coach aujourd’hui', `<div class="co-top"><div><h3 class="co-line">${esc(d.line)}</h3><div class="row wrap" style="gap:var(--sp-2);margin-top:var(--sp-2)">${chipsOf(d)}</div></div><button class="btn small ${d.state.known ? 'secondary' : ''}" data-a="coCheck">${d.state.known ? 'Mettre à jour' : 'Dire comment je me sens'}</button></div>
    <div class="co-grid">${card(ICON[x.action], 'coral', 'Entraînement', kept ? 'Programme gardé' : x.title, kept ? 'C’est ton choix. Écoute-toi, et raccourcis si besoin.' : x.text)}${card(f.icon, 'sage', 'Alimentation', f.title, f.text)}${card('moon', 'plum', 'Récupération', d.rest.length > 1 ? 'À soigner' : 'Ce soir', d.rest[0])}</div>
    ${d.medical.length ? `<p class="note coral" style="margin-top:var(--sp-3)">${icon('alert')}<span>${esc(d.medical[0])} ${more('coach', 'Voir')}</span></p>` : ''}
    ${state.profile.physio?.at ? '' : `<p class="note" style="margin-top:var(--sp-3)">${icon('settings')}<span><b>Règle ton coach en une minute.</b> Profil, cycle si tu veux, salle ou maison. ${more('coach/reglage', 'Régler')}</span></p>`}${more('coach', 'Pourquoi, et mes idées de repas')}`,
  { cls: 'coach-sec' }));
}

// ---------------- Page complète ----------------
let slotPick = null; let month = null; let undoPlan = null;
const mealNow = (day) => { const h = new Date().getHours() + new Date().getMinutes() / 60; return ['lunch', 'snack', 'dinner'].find((s) => h < { lunch: 14.5, snack: 18, dinner: 24 }[s] && !day.meals?.[s]?.status) || 'dinner'; };
const reasonsHtml = (l) => (l.length ? `<div class="why">${l.map((r) => `<p>${src(r.k)}${esc(r.t)}</p>`).join('')}</div>` : '');
const medicalNote = (d) => (d.medical.length ? `<div class="note coral" style="margin-top:var(--sp-3)">${icon('alert')}<div><b>À montrer à un professionnel de santé</b><ul class="dots" style="margin:var(--sp-2) 0">${d.medical.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>C’est une observation sur tes notes, pas un diagnostic. Médecin, sage-femme ou gynécologue peuvent t’aider.</div></div>` : '');

async function dayView() {
  const d = await coachNow(); const x = d.train; const plans = await allPlans(); const slot = slotPick || mealNow(d.day); const meals = coachMeals(d, slot, plans); const kept = d.choice === 'plan'; const p = d.planned.filter((i) => !i.done);
  const go = p.map((i) => `<a class="list-item" href="#/${i.kind === 'run' ? `sport/course/seance/${i.id}` : i.prog ? `programme/seance/${i.date}` : i.custom ? `sport/modele/${i.id}` : `sport/seance/${i.id}`}"><span class="thumb coral">${icon(i.kind === 'run' ? 'sport' : 'dumbbell')}</span><span class="grow"><span class="nm">${esc(i.name)}</span><br><span class="subtle">Programme prévu, ${i.minutes} min${i.meters ? `, environ ${fmtNum(i.meters / 1000, 1)} km` : ''}${i.hard ? ', intense' : ''}</span></span>${icon('right', 'chev')}</a>`).join('');
  const w = d.walk; const prog = coachProgress(d); const st = d.st;
  return page(banner({ tone: 'dusk', back: 'accueil', over: esc(longDate(d.today)), title: esc(d.line), sub: d.stage?.early ? 'J’apprends encore à te connaître.' : 'Des propositions, jamais des obligations.', art: figure(x.action === 'rest' || x.action === 'swap' ? '@the' : x.good ? '@salut' : '@allez', { live: true, box: '34 14 132 128' }) }), `<div class="split"><div>
    <section class="sec act"><h2>${esc(kept ? 'Programme gardé' : x.title)}</h2><p class="tagline">${esc(kept ? `Tu as choisi de garder ta séance. Mon conseil restait : ${low(x.title)}.` : x.text)}</p>${reasonsHtml(x.reasons)}
      ${go ? `<div class="list" style="margin-top:var(--sp-2)">${go}</div>` : ''}<div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)">${choiceButtons(d)}</div></section>
    ${videoSec(d)}
    ${w.min ? sec('Marche', `<div class="facts" style="margin-top:0"><div><b>${w.min}<small> min</small></b><span>${low(w.kind)}</span></div>${w.km ? `<div><b>${fmtNum(w.km, 1)}<small> km</small></b><span>à ton allure habituelle</span></div>` : ''}${w.steps ? `<div><b>${w.steps.toLocaleString('fr-FR')}</b><span>pas, d’après ta moyenne</span></div>` : ''}</div><p class="hint" style="margin:var(--sp-3) 0 0">${w.soft ? 'En récupération active : tu dois pouvoir parler sans effort.' : p.length ? 'En complément, seulement si tu en as envie.' : 'Une marche peut être ton activité du jour.'}</p>${more('sport/marche', 'Choisir une marche')}`) : ''}
    ${sec('À table', `<div class="tips-l">${d.food.tips.map((t) => `<div class="insight"><span class="thumb sage">${icon(t.icon)}</span><p><b>${esc(t.title)}</b><br>${esc(t.text)}<br>${src(t.k)}</p></div>`).join('')}</div>
      ${d.food.margin ? `<p class="note sage" style="margin-top:var(--sp-3)"><span>Si tu as faim, tu peux ajouter environ ${d.food.margin} kcal aujourd’hui. Ton objectif ne change pas, et demain non plus.</span></p>` : ''}
      <h3 class="mini-h">Trois idées pour ${{ lunch: 'midi', snack: 'la collation', dinner: 'ce soir' }[slot]}</h3>${seg('coSlot', [['lunch', 'Midi'], ['snack', 'Collation'], ['dinner', 'Soir']], slot)}
      ${meals.length ? `<div class="list" style="margin-top:var(--sp-2)">${meals.map(({ r, why }) => `<div class="list-item"><a class="grow row" style="text-decoration:none;gap:var(--sp-3)" href="#/nutrition/recette/${r.id}">${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle">${esc(why.length ? why.slice(0, 2).join(', ').replace(/^./, (c) => c.toUpperCase()) : 'Dans tes goûts et avec ton matériel')}</span></span></a><button class="icon-btn solid" data-a="coMeal" data-id="${r.id}" data-s="${slot}" aria-label="Mettre ${esc(r.name)} au menu">${icon('plus')}</button></div>`).join('')}</div>` : '<p class="muted">Aucune recette ne correspond à tes goûts et à ton matériel pour ce repas.</p>'}`)}</div>
  <div>${medicalNote(d)}${sec('Ton état du jour', `<div class="row wrap" style="gap:var(--sp-2)">${chipsOf(d) || '<span class="muted">Rien de noté pour l’instant.</span>'}</div><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="coCheck">${d.state.known ? 'Mettre à jour' : 'Dire comment je me sens'}</button>${d.stage?.text ? `<p class="hint" style="margin:var(--sp-3) 0 0">${esc(d.stage.text)}</p>` : ''}`)}
    ${st.on ? sec(st.natural ? 'Ton cycle' : 'Ton corps', `<p style="margin:0">${d.phase ? `<b>${esc(d.phase)}</b>${st.day ? `, jour ${st.day}` : ''}<br>` : st.natural && st.day ? `<b>Jour ${st.day}</b><br>` : ''}<span class="muted">${esc(st.why || '')}</span></p>${orient(d)}${more('coach/cycle', st.natural ? 'Mon cycle' : 'Mes saignements')}`) : ''}
    ${sec('Récupération', `<ul class="dots">${d.rest.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`)}
    ${sec('Ta progression', `<div class="why">${prog.map((r) => `<p>${src(r.k)}${esc(r.t)}</p>`).join('')}</div>${more('progres', 'Mes progrès')}`)}
    ${sec('Aller plus loin', hub([['programme', 'target', 'coral', 'Mon programme', myProg() ? 'Ton cap et tes étapes' : 'À créer en trois minutes'], ['coach/semaine', 'calendar', 'coral', 'Ma semaine', 'Tous mes sports réunis'], ['coach/tendances', 'progress', 'sage', 'Ce que j’ai appris de toi', 'Tes tendances personnelles'], ['coach/reglage', 'settings', 'sky', 'Régler mon coach', 'Profil, cycle, salle ou maison'], ['coach/methode', 'book', 'sun', 'Comment je décide', 'Ce qui est sûr, ce qui l’est moins']]))}
    <p class="hint">Conseils généraux, qui ne remplacent pas un avis médical.</p></div></div>`);
}
// Une phase est un point de départ, pas une consigne : c'est dit à chaque fois
const ORIENT = { menstruelle: 'Mouvement doux ou séance normale : c’est ton ressenti qui décide.', folliculaire: 'Souvent un bon moment pour suivre la progression prévue, si tu te sens bien.', ovulatoire: 'Une séance exigeante est possible si tu es en forme. Rien d’obligatoire.', luteale: 'Garde ton programme. Allège seulement si tu ressens de la fatigue ou des symptômes.' };
const orient = (d) => (d.st.phase ? `<p class="hint" style="margin:var(--sp-3) 0 0">${ORIENT[d.st.phase]} Les études ne montrent pas de différence nette de performance selon la phase.</p>` : '');

// ---------------- Semaine ----------------
async function weekView() {
  const d = await coachNow(); const w = coachWeek(d); const gym = !!state.profile.gym; const nx = d.st.next;
  const row = (e) => { const now = e.date === d.today; const did = e.did.map((x) => `<div class="wk-it done">${icon('check')}<span>${esc(x.title || 'Séance')}, ${x.minutes || '—'} min</span></div>`).join('');
    const plan = e.items.filter((i) => !i.done).map((i) => `<div class="wk-it">${icon(i.kind === 'run' ? 'sport' : 'dumbbell')}<span>${esc(i.name)}, ${i.minutes} min${i.meters ? `, ${fmtNum(i.meters / 1000, 1)} km` : ''}${i.hard ? ' <span class="tag">Intense</span>' : ''}${gym && !e.past && i.kind === 'lift' && !i.prog && i.place !== 'salle' ? ` <button class="txt-btn mini" data-a="coSalle" data-cat="${i.cat}" data-m="${i.minutes}">Version en salle</button>` : ''}${i.moved ? ` <button class="txt-btn mini" data-a="coUndo" data-to="${e.date}">Remettre ${low(dayName(i.moved))}</button>` : ''}</span></div>`).join('');
    const period = nx && e.date >= nx.from && e.date <= nx.to && e.date >= d.today ? '<span class="hint">Règles possibles autour de ce jour</span>' : '';
    return `<div class="wk ${now ? 'now' : ''} ${e.past ? 'past' : ''}"><div class="wk-d"><b>${dayShort(e.date)}</b><span class="num">${parse(e.date).getDate()}</span></div><div class="grow">${did}${plan}${!did && !plan ? `<span class="muted">${e.past ? 'Repos' : esc(e.idea || 'Repos')}</span>` : ''}${e.advice ? `<p class="hint">Conseil du jour : ${esc(low(e.advice))}</p>` : ''}${e.notes.map((n) => `<p class="hint">${esc(n)}</p>`).join('')}${e.move ? `<button class="txt-btn" data-a="coMove" data-from="${e.move.from}" data-to="${e.move.to}">Déplacer à ${low(dayName(e.move.to))}</button>` : ''}${period}</div></div>`; };
  const gauge = d.load.usual ? `${d.load.up ? 'Plus que d’habitude' : d.load.down ? 'Moins que d’habitude' : 'Proche de ton habitude'}` : 'L’habitude se calcule après trois semaines de notes';
  return page(banner({ tone: 'peach', back: 'coach', title: 'Ma semaine', sub: 'Renforcement, course, marche et tout le reste, au même endroit.' }), `<div class="split"><div><section class="sec">${w.rows.map(row).join('')}</section></div>
  <div>${sec('Ta charge', `<div class="facts" style="margin-top:0"><div><b>${d.load.count}</b><span>${d.load.count > 1 ? 'activités' : 'activité'} en 7 jours</span></div><div><b>${d.load.minutes}<small> min</small></b><span>de mouvement</span></div><div><b>${d.load.hardWeek}</b><span>${d.load.hardWeek > 1 ? 'intenses' : 'intense'}</span></div></div><p class="muted" style="margin:var(--sp-3) 0 0">${gauge}.</p><p class="hint">Durée × difficulté ressentie, pour tous les sports, prévus ou non : badminton, foot, randonnée… Pense à les noter. Ce repère ne prédit pas les blessures.</p>${more('sport/activite', 'Noter une activité')}`)}
    ${sec('Où tu t’entraînes', `${seg('coGym', [['0', 'À la maison'], ['1', 'En salle aussi']], gym ? '1' : '0')}<p class="hint" style="margin:var(--sp-3) 0 0">${gym ? 'Machines, poulies et barres sont proposées. La maison reste toujours possible.' : 'Tout reste faisable avec ton matériel. Passe à « En salle aussi » quand tu t’inscris.'}</p><div class="row wrap" style="gap:0 var(--sp-4)"><button class="txt-btn" data-a="sesPropose">Me proposer une séance</button>${more('sport/mes-seances', 'Mes séances')}</div>`)}
    ${sec('Changer mon programme', hub([myProg() ? ['programme/semaine', 'target', 'sky', 'Mon programme', 'Déplacer, remplacer, régler'] : ['reglages', 'calendar', 'sky', 'Mes jours de séance', 'Dans les réglages, partie Sport'], ['sport/course', 'sport', 'coral', 'Programme de course', 'Objectif et jours'], ['reglages/pause', 'pause', 'plum', 'Mode pause', 'Vacances, maladie, besoin de souffler']]))}</div></div>`);
}

// ---------------- Cycle ----------------
async function cycleView() {
  const p = state.profile; if (!tracks(p)) return setupView(); const t = today(); const days = await allDays(); const st = status(days, p, t); month ||= monthKey(t); const on = new Set(days.filter((d) => d.checkin?.period).map((d) => d.id)); const natural = st.natural; const d = await coachNow({ days });
  const first = `${month}-01`; const n = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate(); const nx = st.next; const ov = st.ov;
  const cells = Array.from({ length: n }, (_, i) => { const k = addDays(first, i); const guess = nx && k > t && k >= nx.from && k <= nx.to; const o = ov && k >= ov.from && k <= ov.to; return `<button data-a="cyDay" data-d="${k}" class="${on.has(k) ? 'per' : ''} ${guess ? 'maybe' : ''} ${o ? 'ovu' : ''} ${k === t ? 'today' : ''}" aria-pressed="${on.has(k)}" ${k > t ? 'disabled' : ''} aria-label="${esc(longDate(k))}${on.has(k) ? ', règles notées' : guess ? ', règles possibles' : ''}">${i + 1}</button>`; }).join('');
  const done = (st.list || []).filter((c) => c.ok).slice(-6);
  return page(banner({ tone: 'dusk', back: 'coach', title: natural ? 'Mon cycle' : 'Mes saignements', sub: d.phase ? `${esc(d.phase)}${st.day ? `, jour ${st.day}` : ''}` : st.day && natural ? `Jour ${st.day}` : 'Facultatif, et seulement sur cet appareil.' }), `<div class="split"><div><section class="sec"><div class="daynav"><button class="icon-btn" data-a="cyMo" data-d="-1" aria-label="Mois précédent">${icon('left')}</button><h2>${esc(monthName(month))}</h2><button class="icon-btn" data-a="cyMo" data-d="1" aria-label="Mois suivant" ${month >= monthKey(addDays(t, 40)) ? 'disabled' : ''}>${icon('right')}</button></div>
    <div class="month cal cyc">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span aria-hidden="true">${x}</span>`).join('')}${'<span></span>'.repeat(weekday(first))}${cells}</div>
    <p class="hint" style="margin-top:var(--sp-3)">Touche un jour passé pour noter ou retirer tes ${natural ? 'règles' : 'saignements'}.${nx ? ' Contour : période où les prochaines règles sont possibles.' : ''}${ov ? ' Point : période ovulatoire probable, jamais certaine.' : ''}</p></section></div>
  <div>${sec('Où tu en es', `<p style="margin:0">${esc(st.why || '')}</p>${nx && nx.to >= t ? `<p class="muted" style="margin:var(--sp-3) 0 0">Prochaines règles probables entre le ${esc(pday(nx.from))} et le ${esc(pday(nx.to))}.</p>` : ''}${orient(d)}<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>Ces dates sont des estimations. Elles ne permettent ni d’éviter ni de prévoir une grossesse.</span></p>`)}${medicalNote({ medical: d.medical })}
    ${natural ? sec('Tes derniers cycles', done.length ? `<div class="kv">${done.map((c) => `<div><span>Débuté le ${esc(shortDate(c.from))}</span><b class="num">${c.len} jours</b></div>`).join('')}</div>${st.lengths.length > 1 ? `<p class="hint">${st.spread ? `Entre ${Math.min(...st.lengths)} et ${Math.max(...st.lengths)} jours.` : 'Tous de la même durée.'} Un cycle courant dure de 24 à 38 jours, et varier est normal.</p>` : ''}` : empty('Le premier cycle complet apparaîtra quand deux débuts de règles seront notés. Tu peux remonter dans le calendrier.', { art: 'soleil', row: true })) : ''}
    ${sec('', `${more('coach/tendances', 'Mes tendances')}<br>${more('coach/reglage', 'Changer de situation')}`)}</div></div>`);
}

// ---------------- Tendances ----------------
async function learnView() {
  const d = await coachNow(); const good = Object.entries(d.filling).filter(([r, f]) => f.good && R[r]).slice(0, 5); const T = (t, why) => `<div class="insight"><span class="thumb ${t.level === 'first' ? 'sky' : 'sage'}">${icon({ hunger: 'bowl', kcal: 'bowl', energy: 'bolt', fatigue: 'moon', sleep: 'moon', mood: 'heart', soreness: 'dumbbell' }[t.metric] || 'love')}</span><p><b>Tu as ${sure(t) ? 'souvent ' : ''}${esc(t.text)}.</b><br><span class="subtle">${esc(why)}</span></p></div>`;
  const cyc = d.trends.filter(sure); const first = d.trends.filter((x) => !sure(x)).slice(0, 4); const prog = coachProgress(d);
  return page(banner({ tone: 'sage', back: 'coach', title: 'Ce que j’ai appris de toi', sub: 'Des observations sur tes notes, jamais des certitudes.' }), `<div class="split"><div>${d.stage?.text ? `<p class="note" style="margin-top:var(--sp-3)">${icon('info')}<span>${esc(d.stage.text)}</span></p>` : ''}
    ${d.st.on && d.st.natural ? sec('Au fil de tes cycles', cyc.length ? cyc.map((t) => T(t, proof(t))).join('') : empty('Aucune tendance nette pour l’instant. Il en faut au moins deux cycles qui se ressemblent.', { art: 'soleil', row: true })) : ''}${first.length ? sec('À confirmer', first.map((t) => T(t, proof(t))).join('')) : ''}
    ${sec('Au quotidien', d.daily.length ? d.daily.map((t) => T(t, t.why)).join('') : empty('Note ton énergie, ta fatigue et ta faim quelques jours : les liens apparaîtront ici.', { art: 'carnet', row: true }))}</div>
  <div>${sec('Les plats qui te calent', good.length ? `<div class="list">${good.map(([r, f]) => `<a class="list-item" href="#/nutrition/recette/${r}">${plate(r)}<span class="grow"><span class="nm">${esc(R[r].name)}</span><br><span class="subtle">Rassasiement ${fmtNum(f.mean, 1)} sur 5, ${plural(f.n, 'repas', 'repas')}</span></span>${icon('right', 'chev')}</a>`).join('')}</div>` : '<p class="muted">Dans ton suivi alimentaire, note ton ressenti après un repas. Au bout de deux fois, je sais si un plat te convient.</p>')}
    ${sec('Ta progression', `<div class="why">${prog.map((r) => `<p>${src(r.k)}${esc(r.t)}</p>`).join('')}</div>`)}<p class="hint">Une tendance montre que deux choses arrivent en même temps, pas que l’une provoque l’autre. Un symptôme important ou qui dure mérite un avis médical.</p></div></div>`);
}

// ---------------- Réglage ----------------
const opt = (name, v, l, sub, on) => `<label class="opt"><input type="radio" name="${name}" data-c="${name}" value="${v}" ${on ? 'checked' : ''}><span><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
function setupView() {
  const p = state.profile; const m = modeOf(p); const man = p.sex === 'homme'; const typical = p.physio?.typical;
  return page(banner({ tone: 'sage', back: 'coach', title: 'Régler mon coach', sub: 'Chaque choix est enregistré, et modifiable quand tu veux.' }), `<div class="split"><div>
    ${sec('Ton profil', `<div class="label" style="margin-bottom:var(--sp-2)">Sexe utilisé pour les estimations</div>${seg('coSex', [['femme', 'Femme'], ['homme', 'Homme'], ['', 'Ne pas dire']], p.sex || '')}<p class="hint" style="margin:var(--sp-3) 0 0">Il sert aux calculs d’énergie et à proposer, ou non, le suivi du cycle. Il ne change ni tes objectifs, ni la difficulté de tes séances. Ton avatar, lui, reste une simple apparence.</p>
      <div class="label" style="margin:var(--sp-4) 0 var(--sp-2)">Niveau en renforcement</div>${seg('coLvl', [1, 2, 3].map((n) => [n, man ? DIFF[n].replace(/e$/, '').replace('Intermédiair', 'Intermédiaire') : DIFF[n]]), p.sportLevel || 1, 'seg-auto')}`)}
    ${man ? '' : sec('Cycle', `<p class="muted" style="margin-top:0">Facultatif. Choisis ce qui te correspond aujourd’hui.</p><div class="opts">${Object.entries(MODES).map(([k, [l, s]]) => opt('coMode', k, l, s, m === k)).join('')}</div>
      ${m === 'cycle' ? `<div class="row between" style="margin-top:var(--sp-4)"><span><b>Durée habituelle</b><br><span class="subtle">Si tu la connais. Sinon, je la calcule.</span></span><div class="stepper"><button data-a="coTyp" data-d="-1" aria-label="Un jour de moins">${icon('minus')}</button><span class="val num">${typical || '—'}</span><button data-a="coTyp" data-d="1" aria-label="Un jour de plus">${icon('plus')}</button></div></div>${typical ? '<button class="txt-btn" data-a="coTyp" data-d="0">Je ne sais pas</button>' : ''}` : ''}
      ${m && m !== 'off' ? more('coach/cycle', m === 'hormonal' || m === 'none' ? 'Mes saignements' : 'Noter mes dernières règles') : ''}`)}</div>
  <div>${sec('Où tu t’entraînes', `${seg('coGym', [['0', 'À la maison'], ['1', 'En salle aussi']], p.gym ? '1' : '0')}<p class="hint" style="margin:var(--sp-3) 0 0">Tant que tu n’es pas en salle, tout reste faisable à la maison.</p>`)}
    ${sec('Le reste du réglage', hub([['reglages', 'calendar', 'coral', 'Jours et matériel', 'Réglages, partie Sport'], ['nutrition/besoins', 'target', 'sage', 'Objectif et énergie', 'Mes besoins'], ['sport/blessures', 'bandage', 'coral', 'Blessures', 'Les séances s’adaptent'], ['nutrition/materiel', 'plate', 'sky', 'Matériel de cuisine', 'Pour des recettes faisables']]))}
    <p class="note sage" style="margin-top:var(--sp-3)">${icon('lock')}<span><b>Tout reste sur cet appareil.</b> Tes notes sur ton cycle, ton corps et tes repas ne sont envoyées nulle part.</span></p><a class="btn block" style="margin-top:var(--sp-4)" href="#/${p.physio?.at ? 'coach' : 'accueil'}" data-a="coDone">C’est bon</a></div></div>`);
}

// ---------------- Méthode ----------------
const ref = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const methodView = () => page(banner({ tone: 'butter', back: 'coach', title: 'Comment je décide', sub: 'Des règles fixes, lues sur ton appareil. Pas d’intelligence artificielle.' }), `<div class="split"><div>
  ${sec('Dans quel ordre', '<ol class="steps"><li><b>Ta sécurité.</b> Douleur inhabituelle, maladie, blessures.</li><li><b>Ce que tu ressens aujourd’hui.</b> Énergie, fatigue, sommeil, courbatures, symptômes.</li><li><b>Ce que tu as déjà fait.</b> Tous tes sports, durée et difficulté.</li><li><b>Tes tendances.</b> Seulement si elles se répètent.</li><li><b>Le cycle, en dernier.</b> Il explique, il ne décide jamais seul.</li></ol>')}
  ${sec('Ce qui est bien établi', `<ul class="dots"><li>Il n’y a pas de différence démontrée de force ou de résultats du renforcement selon la phase du cycle (${ref('https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834', 'synthèse de 2023')}).</li><li>La durée du cycle et la date de l’ovulation varient beaucoup : la première partie dure de 10 à 30 jours (${ref('https://pubmed.ncbi.nlm.nih.gov/31482137/', '612 613 cycles')}).</li><li>Noter son ressenti est un bon moyen de suivre sa récupération.</li></ul>`)}</div><div>
  ${sec('Vrai en moyenne, pas pour tout le monde', `<ul class="dots"><li>On mange un peu plus après l’ovulation : environ 168 kcal par jour en moyenne, avec de grands écarts (${ref('https://pubmed.ncbi.nlm.nih.gov/39008822/', 'synthèse de 2025')}). Je n’ajoute donc rien d’office : je regarde ta faim.</li><li>Une légère baisse de performance au début des règles est possible, très faible et peu certaine (${ref('https://pmc.ncbi.nlm.nih.gov/articles/PMC7497427/', 'synthèse de 2020')}).</li><li>Le poids peut monter d’environ 0,5 kg pendant les règles, surtout de l’eau (${ref('https://pubmed.ncbi.nlm.nih.gov/37395124', 'étude sur 42 femmes')}).</li></ul>`)}
  ${sec('Ce que je ne sais pas faire', '<ul class="dots"><li>Confirmer une ovulation, prévoir une grossesse ou l’éviter.</li><li>Prédire une blessure.</li><li>Poser un diagnostic. Une douleur forte, des règles qui durent plus de 8 jours, très abondantes, ou absentes depuis 3 mois méritent un avis médical.</li></ul>')}</div></div>`);

export const coachActions = {
  coCheck: () => checkSheet(),
  async coPlan(el) { await keepPlan(el.dataset.v === '1'); toast(el.dataset.v === '1' ? 'Programme gardé' : 'Conseil suivi'); app.refresh(); },
  async coMove(el) { const { from, to } = el.dataset; await moveSession(from, to); toast(`Séance déplacée à ${low(dayName(to))}`, 'calendar', { label: 'Annuler', run: async () => { await undoMove(to, from); app.refresh(); } }); app.refresh(); },
  async coUndo(el) { await undoMove(el.dataset.to); toast('Séance remise à sa place'); app.refresh(); },
};
export default {
  title: 'Mon coach',
  async render([view] = []) {
    return nb(await ({ semaine: weekView, cycle: cycleView, tendances: learnView, reglage: setupView, methode: methodView }[view] || dayView)());
  },
  actions: {
    ...coachActions,
    coSlot(el) { slotPick = el.dataset.v; app.refresh(); },
    async coMeal(el) {
      const { id, s } = el.dataset; const t = today(); const plan = await getWeekPlan(t); undoPlan = clone(plan); setMeal(plan, t, s, { r: id, pin: true }, { filler: fillerFor(plan) }); await savePlan(plan);
      toast(`Au menu : ${SLOTS[s].label.toLowerCase()}`, 'check', { label: 'Annuler', run: async () => { await savePlan(undoPlan); app.refresh(); } }); app.refresh();
    },
    async coGym(el) { await saveProfile({ gym: el.dataset.v === '1' }); app.refresh(); },
    sesPropose: () => proposeSheet(),
    // La séance prévue reste au programme : la version en salle est une seconde option, enregistrée dans « Mes séances »
    coSalle: (el) => proposeSheet({ place: 'salle', cat: el.dataset.cat === 'perso' ? 'full' : el.dataset.cat, minutes: [15, 30, 45, 60].reduce((a, b) => (Math.abs(b - el.dataset.m) < Math.abs(a - el.dataset.m) ? b : a)) }),
    async coSex(el) { await saveProfile({ sex: el.dataset.v }); await savePhysio({}); app.refresh(); },
    vFav: videoActions.vFav,
    async coLvl(el) { await saveProfile({ sportLevel: Number(el.dataset.v) }); app.refresh(); },
    async coTyp(el) { const n = Number(el.dataset.d); const cur = state.profile.physio?.typical; await savePhysio({ typical: n ? Math.max(21, Math.min(45, cur ? cur + n : 28)) : null }); app.refresh(); },
    async coDone(el) { const first = !state.profile.physio?.at; await savePhysio({}); if (first) toast('Ton coach est prêt'); app.go(el.getAttribute('href').slice(2)); },
    cyMo(el) { month = monthKey(addDays(`${month}-15`, Number(el.dataset.d) * 30)); app.refresh(); },
    async cyDay(el) { const k = el.dataset.d; await setCheck(k, (c) => { c.period = !c.period; }); app.refresh(); },
  },
  changes: { async coMode(el) { await savePhysio({ mode: el.value }); toast('C’est noté'); app.refresh(); } },
};
