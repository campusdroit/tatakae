// « Comprendre mon corps » : accueil, catégories, fiches, mythes, situations, glossaire, parcours, lectures.
import { empty } from '../art/blank.js';
import { schema, balance } from '../art/schemas.js';
import { state, saveBody, numbersOn, allDays, allWorkouts } from '../core/state.js';
import { today, addDays, shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, hub, dash, cell } from '../core/layout.js';
import { esc, plural, fmtNum } from '../core/ui.js';
import { tracks } from '../core/cycle.js';
import { recipeNut } from '../core/intake.js';
import { sleepOf } from '../integrations/health.js';
import { RECIPES, isFor } from '../data/recipes.js';
import { VIDEOS } from '../data/videos.js';
import { CATS as VCATS, cleanTitle, minOf } from '../core/videos.js';
import { levelOf } from '../core/care.js';
import * as B from '../core/body.js';
import { app } from '../app.js';

const HOME = 'bien-etre/comprendre'; const D = () => ({ ...B.fresh(), ...state.body }); let q = ''; let myth = null; const ans = {}; let lvl = '';
const T = (s) => esc(B.plain(s, { cyc: tracks(state.profile), num: numbersOn() })); const P = () => state.profile; const go = (p) => `#/${HOME}${p ? `/${p}` : ''}`;
const paras = (l) => (l || []).map((x) => `<p>${T(x)}</p>`).join(''); const dots = (l) => `<ul class="dots">${l.map(T).filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;
const meta = (l) => `${B.LEVELS[l.lvl]}, ${plural(B.minutes(l), 'minute', 'minutes')}`;
const row = (l, d, why = '') => `<a class="list-item bd-it" href="${go(`f/${l.id}`)}"><span class="grow"><span class="nm">${T(l.t)}</span><span class="subtle">${why ? esc(why) : T(l.s)}</span></span>${d.read[l.id] ? `<span class="bd-ok" aria-label="Lu">${icon('check')}</span>` : icon('right', 'chev')}</a>`;
const list = (l, d, why) => `<div class="list">${l.map((x) => row(x, d, why?.(x))).join('')}</div>`;
const prog = (ids, d) => { const { n, of } = B.progress(ids, d); return n ? `${n} sur ${of}` : plural(of, 'fiche', 'fiches'); };
const notFound = () => page(banner({ tone: 'dusk', back: HOME, title: 'Fiche introuvable' }), `<section class="sec">${empty('Cette page n’existe pas, ou ne correspond pas à ton profil.', { art: 'loupe', link: [HOME, 'Toutes les fiches'] })}</section>`);

// ---------------- Accueil ----------------
async function ctx() {
  const t = today(); const from = addDays(t, -14); const days = (await allDays()).filter((d) => d.id > from && d.checkin); const w = (await allWorkouts()).filter((x) => x.date > addDays(t, -21)); const n = (f) => days.filter(f).length;
  return { profile: P(), goal: state.nutri.flags?.includes('ed') ? null : state.nutri.goal, trackWeight: !!state.settings.trackWeight, runs: w.filter((x) => x.activity === 'run' || x.run).length, lifts: w.filter((x) => x.exercises?.length || x.sessionId).length, pilates: (state.videos.aims || []).includes('posture') || (state.videos.fav || []).some((id) => VIDEOS.find((v) => v.id === id)?.cats[0] === 'pilates'),
    notes: { ventre: n((d) => levelOf(d.checkin, 'ventre')), visage: n((d) => levelOf(d.checkin, 'visage')), jambes: n((d) => levelOf(d.checkin, 'jambes')), lent: n((d) => d.checkin.body?.transit === 'lent'), short: n((d) => { const s = sleepOf(d); return s != null && s < 6.5; }), sore: n((d) => d.checkin.soreness >= 4), fatigue: n((d) => d.checkin.fatigue >= 4), stress: n((d) => d.checkin.stress >= 4) } };
}
function found(K) {
  const r = B.search(K, q, P()); const d = D(); const none = !r.lessons.length && !r.myths.length && !r.situations.length && !r.terms.length;
  if (none) return empty('Rien ne correspond à ces mots. Essaie un seul mot, comme « fibres » ou « sommeil ».', { art: 'loupe' });
  return `${r.terms.length ? sec('Définition', `<dl class="gl">${r.terms.map(term).join('')}</dl>`) : ''}${r.lessons.length ? sec(plural(r.lessons.length, 'fiche', 'fiches'), list(r.lessons, d)) : ''}
    ${r.situations.length ? sec('Situations', `<div class="list">${r.situations.map(sitRow).join('')}</div>`) : ''}${r.myths.length ? sec('Mythes et réalités', r.myths.map((m) => mythBox(m, K)).join('')) : ''}`;
}
async function homeView(K) {
  const d = D(); const all = B.visible(K, P()); const last = d.last.map((id) => K.by[id]).filter((l) => B.shown(l, P())); const you = B.forYou(K, await ctx(), d); const paths = B.only(K.PATHS, P());
  const cats = B.CATS.filter(([k]) => all.some((l) => l.cat === k));
  const body = `<div id="bd-home">${dash(
    cell(7, 12, sec('Pour toi en ce moment', `<div class="list">${you.map((x) => row(x.l, d, x.why)).join('')}</div>`, { cls: 'lift' })),
    cell(5, 12, last.length ? sec('Reprendre', list(last.slice(0, 3), d), { link: `<a class="link" href="${go('mes-lectures')}">Mes lectures</a>` }) : sec('Comment lire une fiche', '<p class="muted" style="margin:0">Une définition, un exemple, ce qu’il faut retenir. Le détail et les sources sont plus bas, si tu veux creuser. Rien n’est à finir.</p>')))}
    <section class="sec bare"><div class="sec-h"><h2>Les thèmes</h2></div><div class="bd-cats">${cats.map(([k, name, ic, tone, sub]) => { const ids = all.filter((l) => l.cat === k).map((l) => l.id); return `<a class="bd-cat" href="${go(`c/${k}`)}"><span class="thumb ${tone}">${icon(ic)}</span><b>${name}</b><span class="subtle">${sub}</span><span class="hint">${prog(ids, d)}${d.read && B.progress(ids, d).n ? ' lues' : ''}</span></a>`; }).join('')}</div></section>
    ${sec('', hub([[`${HOME}/situations`, 'route', 'coral', 'Que faire dans cette situation ?', 'Ballonnements, fatigue, plateau…'], [`${HOME}/mythes`, 'search', 'plum', 'Mythes et réalités', plural(B.only(K.MYTHS, P()).length, 'idée passée au tri', 'idées passées au tri')], [`${HOME}/glossaire`, 'book', 'sage', 'Glossaire', 'Les mots compliqués, simplement'], ['bien-etre/alertes', 'alert', 'sky', 'Quand consulter', 'Les signes à ne pas ignorer']]))}
    <section class="sec bare"><div class="sec-h"><h2>Parcours</h2></div><div class="bd-paths">${paths.map((p) => { const { n, of } = B.progress(p.f, d); return `<a class="sec quiet bd-path" href="${go(`parcours/${p.id}`)}"><span class="thumb">${icon(p.icon)}</span><span class="grow"><b>${p.t}</b><span class="subtle">${p.s}</span>${n ? `<span class="bar" role="img" aria-label="${n} lues sur ${of}"><i style="width:${Math.round((n / of) * 100)}%"></i></span>` : `<span class="hint">${plural(of, 'fiche', 'fiches')}</span>`}</span></a>`; }).join('')}</div></section>
    <p class="hint" style="margin:var(--sp-4) var(--sp-1) 0">Contenus éducatifs, vérifiés le ${shortDate(K.checked)} dans les sources citées sous chaque fiche. Ils n’ont pas été relus par un professionnel de santé et ne remplacent pas son avis.</p></div>`;
  return page(banner({ tone: 'dusk', back: 'bien-etre', title: 'Comprendre mon corps', sub: 'Des explications claires, à ton rythme.' }), `<div class="v-search"><input class="input" type="search" data-c="bdQ" data-live value="${esc(q)}" placeholder="Chercher : fibres, cortisol, plateau…" aria-label="Chercher dans les fiches" enterkeyhint="search"></div>
    <div id="bd-found" aria-live="polite">${q.trim() ? found(K) : ''}</div><div id="bd-rest" ${q.trim() ? 'hidden' : ''}>${body}</div>`);
}

// ---------------- Listes ----------------
function catView(K, k) {
  const c = B.CAT[k]; const all = B.visible(K, P()).filter((l) => l.cat === k); if (!c || !all.length) return notFound(); const d = D(); const l = all.filter((x) => !lvl || x.lvl === Number(lvl)); const has = [1, 2, 3].filter((n) => all.some((x) => x.lvl === n));
  return page(banner({ tone: 'dusk', back: HOME, title: c[1], sub: c[4] }), `<div class="narrow">${has.length > 1 ? `<div class="chips">${[['', 'Toutes'], ...has.map((n) => [n, B.LEVELS[n]])].map(([v, t]) => `<button class="chip" data-a="bdLvl" data-v="${v}" aria-pressed="${String(lvl) === String(v)}">${t}</button>`).join('')}</div>` : ''}
    ${l.length ? sec('', list(l, d)) : sec('', empty('Pas de fiche à ce niveau ici.', { art: 'carnet' }))}${k === 'complements' ? `<p class="note">${icon('info')}<span>Aucun complément n’est indispensable pour perdre du poids. Pour lire une étiquette ou comparer un prix : <a class="link" href="#/nutrition/complements">Protéines et compléments</a>.</span></p>` : ''}
    ${k === 'peau' || k === 'digestion' ? sec('En pratique', hub([['bien-etre/soins', 'heart', 'coral', 'Routines guidées', 'Pas à pas, avec ou sans vidéo'], ['bien-etre/alertes', 'alert', 'sky', 'Quand consulter', 'Les signes à ne pas ignorer']])) : ''}</div>`);
}
function pathView(K, id) {
  const p = B.only(K.PATHS, P()).find((x) => x.id === id); if (!p) return notFound(); const d = D(); const l = p.f.map((x) => K.by[x]).filter((x) => B.shown(x, P())); const next = l.find((x) => !d.read[x.id]); const { n, of } = B.progress(l.map((x) => x.id), d);
  return page(banner({ tone: 'dusk', back: HOME, over: 'Parcours', title: p.t, sub: p.s }), `<div class="narrow">${sec('', `<ol class="bd-steps">${l.map((x) => `<li class="${d.read[x.id] ? 'done' : ''}"><a href="${go(`f/${x.id}`)}"><i>${d.read[x.id] ? icon('check') : ''}</i><span class="grow"><b>${T(x.t)}</b><span class="subtle">${meta(x)}</span></span>${icon('right', 'chev')}</a></li>`).join('')}</ol>`)}
    ${next ? `<a class="btn block" style="margin-top:var(--sp-4)" href="${go(`f/${next.id}`)}">${n ? 'Continuer' : 'Commencer'}</a>` : `<p class="note sage">${icon('check')}<span>Tu as lu les ${of} fiches. Elles restent là si tu veux y revenir.</span></p>`}<p class="hint" style="margin:var(--sp-3) var(--sp-1) 0">Un ordre conseillé, sans échéance. Tu peux commencer où tu veux.</p></div>`);
}
const VERDICT = { faux: ['Faux', 'coral'], nuance: ['À nuancer', 'sun'], vrai: ['Vrai', 'sage'] };
const mythBox = (m, K) => `<details class="myth" ${myth === m.id ? 'open' : ''}><summary><span class="grow">${T(m.q)}</span>${icon('down', 'chev')}</summary><p><b class="tagv ${VERDICT[m.v][1]}">${VERDICT[m.v][0]}</b> ${T(m.a)}</p>${B.shown(K.by[m.f], P()) ? `<a class="txt-btn" href="${go(`f/${m.f}`)}">${T(K.by[m.f].t)} ${icon('right')}</a>` : ''}</details>`;
const mythsView = (K) => page(banner({ tone: 'dusk', back: HOME, title: 'Mythes et réalités', sub: 'Touche une phrase, et devine avant de lire.' }), `<div class="narrow">${sec('', B.only(K.MYTHS, P()).map((m) => mythBox(m, K)).join(''))}</div>`);
const sitRow = (s) => `<a class="list-item bd-it" href="${go(`s/${s.id}`)}"><span class="thumb">${icon(s.icon)}</span><span class="grow nm">${T(s.q)}</span>${icon('right', 'chev')}</a>`;
const sitsView = (K) => page(banner({ tone: 'dusk', back: HOME, title: 'Que faire dans cette situation ?', sub: 'Des causes possibles, des gestes simples, et quand consulter.' }), `<div class="narrow">${sec('', `<div class="list">${B.only(K.SITUATIONS, P()).map(sitRow).join('')}</div>`)}</div>`);
function sitView(K, id) {
  const s = B.only(K.SITUATIONS, P()).find((x) => x.id === id); if (!s) return notFound(); const d = D();
  return page(banner({ tone: 'dusk', back: `${HOME}/situations`, title: T(s.q) }), `<div class="split"><div>${sec('Ce que tu peux faire', dots(s.do), { cls: 'lift' })}${sec('Causes possibles', `${dots(s.why)}<p class="hint" style="margin-top:var(--sp-3)">Des pistes fréquentes, pas un diagnostic.</p>`)}${sec('Ce qui se passe', `<p>${T(s.how)}</p>`)}</div>
    <div><p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span><b>Quand demander un avis.</b> ${T(s.see)}</span></p>${s.go?.length ? sec('Dans l’app', goLinks(s.go)) : ''}${sec('Pour comprendre', list(s.f.map((x) => K.by[x]).filter((x) => B.shown(x, P())), d))}</div></div>`);
}
const goLinks = (l) => l.filter(([h]) => tracks(P()) || !/^coach\/(cycle|tendances)/.test(h)).map(([h, t]) => `<a class="list-item bd-it" href="#/${h}"><span class="grow nm">${esc(t)}</span>${icon('right', 'chev')}</a>`).join('');
const term = ([t, x, f]) => `<div><dt>${esc(t)}</dt><dd>${T(x)}${f ? ` <a href="${go(`f/${f}`)}">Lire la fiche</a>` : ''}</dd></div>`;
const glossView = (K) => page(banner({ tone: 'dusk', back: HOME, title: 'Glossaire', sub: 'Les mots compliqués, en une phrase.' }), `<div class="narrow">${sec('', `<dl class="gl">${B.terms(K, P()).slice().sort((a, b) => a[0].localeCompare(b[0], 'fr')).map(term).join('')}</dl>`)}</div>`);
function readsView(K) {
  const d = D(); const get = (ids) => ids.map((id) => K.by[id]).filter((l) => B.shown(l, P())); const fav = get(d.fav); const last = get(d.last);
  return page(banner({ tone: 'dusk', back: HOME, title: 'Mes lectures' }), `<div class="split"><div>${sec('Favoris', fav.length ? list(fav, d) : empty('Touche le cœur d’une fiche pour la garder ici.', { art: 'carnet' }))}</div><div>${sec('Ouvertes récemment', last.length ? `${list(last, d)}<button class="txt-btn" data-a="bdClear">${icon('trash')} Effacer cette liste</button>` : empty('Les fiches que tu ouvres apparaîtront ici.', { art: 'sentier' }))}</div></div>`);
}

// ---------------- Une fiche ----------------
const table = (t) => `<div class="tb-x"><table class="tbl"><thead><tr>${t.h.map((x) => `<th scope="col">${T(x)}</th>`).join('')}</tr></thead><tbody>${t.r.map((r) => `<tr>${r.map((x, i) => (i ? `<td data-l="${T(t.h[i])}">${T(x)}</td>` : `<th scope="row">${T(x)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const versus = (v) => `<div class="vs">${v.map(([t, x]) => `<div><b>${T(t)}</b><p>${T(x)}</p></div>`).join('')}</div>`;
const time = (l) => `<ol class="tl">${l.map(([w, x]) => `<li><b>${T(w)}</b><span>${T(x)}</span></li>`).join('')}</ol>`;
function quiz(l) {
  const [ask, opts, ok, why] = l.quiz; const a = ans[l.id];
  return `<section class="sec quiet" id="bd-quiz"><h2>Une question, si tu veux</h2><p style="margin:var(--sp-3) 0 var(--sp-3)">${T(ask)}</p><div class="stack-sm">${opts.map((o, i) => `<button class="opt ${a != null && i === ok ? 'ok' : ''}" data-a="bdQuiz" data-id="${l.id}" data-v="${i}" aria-pressed="${a === i}">${T(o)}${a != null && i === ok ? icon('check') : ''}</button>`).join('')}</div>${a != null ? `<p role="status" style="margin:var(--sp-3) 0 0"><b>${a === ok ? 'C’est ça.' : 'Pas tout à fait.'}</b> ${T(why)}</p>` : ''}</section>`;
}
function recipes(kind) { // les recettes de l'app, faisables avec le matériel et les goûts notés
  const k = kind === 'protein' ? 'prot' : 'fib'; const l = RECIPES.filter((r) => r.kind.includes('meal') && isFor(r, P())).map((r) => ({ r, n: recipeNut(r.id)?.[k] || 0 })).sort((a, b) => b.n - a.n).slice(0, 5);
  return l.length ? sec(kind === 'protein' ? 'Des recettes riches en protéines' : 'Des recettes riches en fibres', `<div class="list">${l.map(({ r, n }) => `<a class="list-item bd-it" href="#/nutrition/recette/${r.id}"><span class="grow"><span class="nm">${esc(r.name)}</span><span class="subtle">${numbersOn() ? `${fmtNum(n, 0)} g par portion, ` : ''}${r.time} min</span></span>${icon('right', 'chev')}</a>`).join('')}</div>`) : '';
}
export function videoLinks(cat, n = 3) { // sans miniature : elles contacteraient YouTube
  const l = VIDEOS.filter((v) => v.cats[0] === cat).sort((a, b) => (b.lang === 'fr') - (a.lang === 'fr') || a.sec - b.sec).slice(0, n); if (!l.length) return '';
  return `<div class="list">${l.map((v) => `<a class="list-item bd-it" href="#/sport/videos/v/${v.id}"><span class="thumb">${icon('play')}</span><span class="grow"><span class="nm">${esc(cleanTitle(v.title))}</span><span class="subtle">${esc(cleanTitle(v.by))}, ${minOf(v)} min${v.lang === 'en' ? ', en anglais' : ''}</span></span></a>`).join('')}</div><a class="txt-btn" href="#/sport/videos/${cat}">${VCATS[cat][0]} ${icon('right')}</a>`;
}
function lessonView(K, id) {
  const l = K.by[id]; if (!B.shown(l, P())) return notFound(); const d = D(); if (d.last[0] !== id) saveBody(B.opened(d, id));
  const [ev, evText, tone] = B.EVID[l.ev]; const read = d.read[id]; const fav = d.fav.includes(id); const rel = (l.rel || []).map((x) => K.by[x]).filter((x) => B.shown(x, P())); const src = l.src.map((k) => K.src[k]); const inPath = B.only(K.PATHS, P()).find((p) => p.f.includes(id)); const next = inPath && inPath.f.slice(inPath.f.indexOf(id) + 1).map((x) => K.by[x]).find((x) => B.shown(x, P()));
  const care = l.care ? `<p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span><b>Précautions.</b> ${T(l.care)}</span></p>` : '';
  const main = `${l.def ? sec('En clair', `<p class="lead">${T(l.def)}</p>`) : ''}${l.viz ? `<section class="sec" id="bd-viz">${schema(l.viz)}</section>` : ''}
    ${l.q ? sec('Dix questions', l.q.map((x, i) => `<div class="qa"><h3>${esc(K.questions[i])}</h3><p>${T(x)}</p></div>`).join('')) : ''}
    ${l.how ? sec('Comment ça marche', `${paras(l.how)}${l.time ? time(l.time) : ''}${l.vs ? versus(l.vs) : ''}${l.table ? table(l.table) : ''}`) : ''}
    ${l.why || l.ex ? sec('Pourquoi ça compte', `${l.why ? `<p>${T(l.why)}</p>` : ''}${l.ex ? `<div class="ex"><b>Exemple</b><p>${T(l.ex)}</p></div>` : ''}`) : ''}
    <section class="sec lift"><h2>À retenir</h2>${dots(l.keep)}</section>${l.tips ? sec('Conseils pratiques', dots(l.tips)) : ''}
    ${l.myth?.length ? sec(l.myth.length > 1 ? 'Idées reçues' : 'Idée reçue', l.myth.map(([a, b]) => `<div class="mr"><p class="mr-q">« ${T(a).replace(/\.$/, '')} »</p><p>${T(b)}</p></div>`).join('')) : ''}${care}${l.quiz ? quiz(l) : ''}`;
  const side = `${l.go?.length ? sec('Avec tes données', goLinks(l.go)) : ''}${l.link && !(state.nutri.flags || []).includes('ed') ? recipes(l.link) : ''}${l.vid ? sec('À suivre en vidéo', videoLinks(l.vid)) : ''}${rel.length ? sec('Pour approfondir', list(rel, D())) : ''}
    ${sec('Sources', `<p class="ev"><b class="tagv ${tone}">${ev}</b> <span class="subtle">${evText}</span></p><ul class="srcs">${src.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a><span class="subtle">${esc(s.org)}${s.part ? ', extrait officiel consulté' : s.url.includes('pubmed') ? ', résumé de l’étude consulté' : ''}</span></li>`).join('')}</ul><p class="hint" style="margin:var(--sp-3) 0 0">Vérifiées le ${shortDate(K.checked)}. Résumé rédigé pour l’app, sans relecture médicale.</p>`)}`;
  return page(banner({ tone: 'dusk', backBtn: `${HOME}/c/${l.cat}`, over: B.CAT[l.cat][1], title: T(l.t), sub: T(l.s), extra: `<p class="bd-meta">${meta(l)}</p>` }), `<div class="split bd-page"><div>${main}
    <div class="bd-acts"><button class="btn ${read ? 'secondary' : ''}" data-a="bdRead" data-id="${id}" aria-pressed="${!!read}">${icon('check')} ${read ? 'Lue' : 'Marquer comme lue'}</button><button class="btn secondary" data-a="bdFav" data-id="${id}" aria-pressed="${fav}">${icon('love')} ${fav ? 'En favori' : 'Garder'}</button></div>${next ? `<a class="txt-btn" href="${go(`f/${next.id}`)}">Suite du parcours : ${T(next.t)} ${icon('right')}</a>` : ''}</div><div>${side}</div></div>`);
}

export async function bodyView([a, b]) {
  const K = await B.load();
  if (a !== 'c') lvl = ''; if (a === 'f') return lessonView(K, b); if (a === 'c') return catView(K, b); if (a === 'parcours') return pathView(K, b); if (a === 'mythes') return mythsView(K); if (a === 'situations') return sitsView(K); if (a === 's') return sitView(K, b); if (a === 'glossaire') return glossView(K); if (a === 'mes-lectures') return readsView(K);
  return homeView(K);
}
export const bodyActions = {
  viz(el) { document.getElementById('viz-bal').outerHTML = balance(el.dataset.v); },
  bdLvl(el) { lvl = el.dataset.v; app.refresh(); },
  async bdRead(el) { await saveBody(B.toggleRead(D(), el.dataset.id, today())); app.refresh(); },
  async bdFav(el) { await saveBody(B.toggleFav(D(), el.dataset.id)); app.refresh(); },
  async bdClear() { await saveBody({ ...D(), last: [] }); app.refresh(); },
  async bdQuiz(el) { ans[el.dataset.id] = Number(el.dataset.v); const K = await B.load(); document.getElementById('bd-quiz').outerHTML = quiz(K.by[el.dataset.id]); },
};
export const bodyChanges = {
  async bdQ(el) { q = el.value; const K = await B.load(); const on = !!q.trim(); document.getElementById('bd-found').innerHTML = on ? found(K) : ''; document.getElementById('bd-rest').hidden = on; },
};
