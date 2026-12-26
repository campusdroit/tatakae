// « Body Wellness » : observations facultatives, routines guidées, vidéos et signes à ne pas ignorer.
import { gesture } from '../art/schemas.js';
import { empty } from '../art/blank.js';
import { exo } from '../art/figure.js';
import { state, saveCare, getDay, updateDay, allDays, allWorkouts } from '../core/state.js';
import { today, addDays, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, hub, dash, cell } from '../core/layout.js';
import { esc, plural, toast } from '../core/ui.js';
import { beep, buzz, keepAwake, releaseAwake } from '../core/device.js';
import { tracks } from '../core/cycle.js';
import { cleanTitle, minOf, CATS as VCATS, CARE } from '../core/videos.js';
import { VIDEOS } from '../data/videos.js';
import { ROUTINES, ROUTINE, ZONES, MOMENTS, SAFE, ALERTS } from '../data/care.js';
import * as C from '../core/care.js';
import { load, shown, plain } from '../core/body.js';
import { setCheck } from './coachday.js';
import { app } from '../app.js';

const BASE = 'bien-etre/soins'; const D = () => ({ ...C.fresh(), ...state.care }); const about = () => ({ injuries: state.profile.injuries, pregnant: (state.nutri.flags || []).includes('pregnant') });
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.ceil(s % 60)) % 60).padStart(2, '0')}`; let zone = ''; let date = null; let seen = null; let run = null; let tick = null; // run : routine en cours { id, i, left, on, end }
const art = (g, live = false) => (g.startsWith('ex:') ? exo(g.slice(3), { live }) : gesture(g));
const row = (r, why = '') => { const f = C.fitted(r, about()); return `<a class="list-item bd-it" href="#/${BASE}/r/${r.id}"><span class="thumb">${icon(r.icon)}</span><span class="grow"><span class="nm">${esc(r.t)}</span><span class="subtle">${why || esc(r.s)}</span><span class="hint">${C.minutesOf(f)} min, ${MOMENTS[r.when][0].toLowerCase()}</span></span>${D().fav.includes(r.id) ? `<span class="bd-ok" aria-label="Favori">${icon('love')}</span>` : icon('right', 'chev')}</a>`; };
const alertLink = `<a class="txt-btn" href="#/bien-etre/alertes">${icon('alert')} Quand demander un avis</a>`;

export async function careIdea(day) { // la même idée ici et sur la page Bien-être
  const w = await allWorkouts(); return C.suggest(day.checkin, { hour: new Date().getHours(), trained: w.some((x) => x.date === today()), fav: D().fav, ...about() });
}
async function homeView() {
  const t = today(); const day = await getDay(t); const [r, idea] = [C.recap(await allDays(), t), await careIdea(day)]; const n = C.notices(r); const l = ROUTINES.filter((x) => (!zone || x.zone === zone) && !C.fitted(x, about()).blocked);
  const strong = (day.checkin?.pain?.level || 0) >= 3;
  return page(banner({ tone: 'dusk', back: 'bien-etre', title: 'Body Wellness', sub: 'Ventre, visage, jambes, souffle. Pour le confort, quand tu en as envie.' }), `${n.map(([, x]) => `<p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span>${esc(x)} <a class="link" href="#/bien-etre/alertes">Voir les signes</a></span></p>`).join('')}
    ${dash(cell(7, 12, [strong ? sec('Aujourd’hui', `<p class="muted">Tu as noté une douleur forte. Pas de massage ni de routine pour l’instant : demande un avis si elle est inhabituelle, dure ou s’aggrave.</p>${alertLink}`) : idea ? sec('Une idée pour maintenant', `${row(idea.r, esc(idea.why))}`, { cls: 'lift' }) : sec('Aujourd’hui', '<p class="muted" style="margin:0">Le repos suffit.</p>'),
      `<section class="sec"><div class="sec-h"><h2>Routines guidées</h2></div><div class="chips">${[['', 'Toutes'], ...ZONES].map(([k, x]) => `<button class="chip" data-a="cZone" data-v="${k}" aria-pressed="${zone === k}">${x}</button>`).join('')}</div><div class="list" style="margin-top:var(--sp-2)">${l.map((x) => row(x)).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Aucune n’est à faire tous les jours. Elles ne comptent ni comme du sport, ni comme un soin médical.</p></section>`]),
    cell(5, 12, [sec('Ce que tu observes', `${summary(r)}<a class="btn secondary block" style="margin-top:var(--sp-3)" href="#/${BASE}/observer">${icon('edit')} Noter une observation</a>`),
      sec('Ne pas confondre', `<div class="kv">${[['Graisse', 'Change en semaines ou en mois'], ['Ballonnement', 'Gaz et digestion, varie dans la journée'], ['Rétention d’eau', 'Liquide, passager le plus souvent'], ['Œdème', 'Gonflement visible : à montrer s’il dure']].map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`).join('')}</div>`, { cls: 'nc' }),
      sec('Vidéos', `<div class="chips wrap">${Object.keys(CARE).concat('mobilite', 'pilates').map((k) => `<a class="chip" href="#/sport/videos/${k}">${VCATS[k][0]}</a>`).join('')}</div>`),
      sec('Comprendre', hub([['bien-etre/comprendre/c/digestion', 'bowl', 'sage', 'Digestion', ''], ['bien-etre/comprendre/c/peau', 'sun', 'sun', 'Visage et jambes', ''], ['bien-etre/comprendre/f/respiration', 'leaf', 'water', 'Respiration', ''], ['bien-etre/alertes', 'alert', 'coral', 'Quand consulter', '']]))]))}`);
}
function summary(r) {
  const l = Object.entries(C.AREAS).filter(([k]) => r[k].n); if (!l.length && !r.lent) return '<p class="muted" style="margin:0">Rien de noté ces trois dernières semaines, et ce n’est pas un problème. Note seulement ce qui te gêne.</p>';
  return `<div class="kv">${l.map(([k, [name]]) => { const x = r[k]; const w = x.with.filter(([, n]) => n >= 2).slice(0, 2).map(([f]) => C.FACTORS[f].toLowerCase()); return `<div><span>${name}${w.length ? `<br><small>noté plusieurs fois avec : ${w.join(', ')}</small>` : ''}</span><b>${plural(x.n, 'jour', 'jours')}</b></div>`; }).join('')}${r.lent ? `<div><span>Transit lent</span><b>${plural(r.lent, 'jour', 'jours')}</b></div>` : ''}</div>
    <p class="hint" style="margin:var(--sp-3) 0 0">Sur les ${r.span} derniers jours. Deux choses notées ensemble n’ont pas forcément de lien.${tracks(state.profile) ? ' Pour le cycle, je compare au moins deux cycles : <a href="#/coach/tendances">mes tendances</a>.' : ''}</p>`;
}

// ---------------- Observations ----------------
async function observeView() {
  const t = today(); if (!date || seen !== t || date > t) date = t; seen = t; const c = (await getDay(date)).checkin || {}; const b = c.body || {}; const any = Object.keys(C.AREAS).some((a) => C.levelOf(c, a)) || b.transit === 'lent';
  const chip = (k, v, l, on) => `<button class="chip" data-a="cNote" data-k="${k}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`; const block = (h, x) => `<div class="q"><div class="q-h"><h3>${h}</h3></div>${x}</div>`;
  return page(banner({ tone: 'dusk', back: BASE, title: 'Ce que je ressens', sub: 'Seulement si cela t’aide. Aucune photo, aucun jour obligatoire.' }), `<div class="narrow"><section class="sec"><div class="daynav"><button class="icon-btn" data-a="cShift" data-d="-1" aria-label="Jour précédent">${icon('left')}</button><h2>${date === t ? 'Aujourd’hui' : esc(longDate(date))}</h2><button class="icon-btn" data-a="cShift" data-d="1" aria-label="Jour suivant" ${date >= t ? 'disabled' : ''}>${icon('right')}</button></div>
    ${Object.entries(C.AREAS).map(([k, [name]]) => { const v = C.levelOf(c, k); const said = v || b[k] === 0; return block(name, `<div class="segmented">${C.FEEL.map((l, i) => `<button data-a="cNote" data-k="${k}" data-v="${i}" aria-pressed="${said && v === i}">${l}</button>`).join('')}</div>`); }).join('')}
    ${block('Transit', `<div class="segmented">${Object.entries(C.TRANSIT).map(([k, l]) => `<button data-a="cNote" data-k="transit" data-v="${k}" aria-pressed="${b.transit === k}">${l}</button>`).join('')}</div>`)}
    ${any ? `${block('Plutôt à quel moment ?', `<div class="chips wrap">${Object.entries(C.WHEN).map(([k, l]) => chip('when', k, l, b.when === k)).join('')}</div>`)}${block('Ce qu’il y avait autour', `<div class="chips wrap">${Object.entries(C.FACTORS).map(([k, l]) => chip('factor', k, l, b.with?.includes(k))).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Pour repérer des coïncidences, sans en faire une cause.</p>`)}` : ''}</section>
    <p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span>Un seul membre ou le visage gonflé d’un coup, une douleur forte, du sang dans les selles : <a class="link" href="#/bien-etre/alertes">que faire</a>.</span></p></div>`);
}

// ---------------- Une routine ----------------
async function routineView(id) {
  const r0 = ROUTINE[id]; if (!r0) return page(banner({ tone: 'dusk', back: BASE, title: 'Routine introuvable' }), `<section class="sec">${empty('Cette routine n’existe pas.', { art: 'sentier', link: [BASE, 'Toutes les routines'] })}</section>`);
  const r = C.fitted(r0, about()); const d = D(); const K = await load(); const fav = d.fav.includes(id); const day = await getDay(today()); const done = day.care?.includes(id); const chosen = d.vid[id]; const all = [...(state.videos.mine || []), ...VIDEOS]; const mine = all.find((v) => v.id === chosen);
  const favs = (state.videos.fav || []).map((x) => all.find((v) => v.id === x)).filter((v) => v && v.cats.includes(r.vid) && v.id !== chosen); const vids = [...(mine ? [mine] : []), ...favs, ...VIDEOS.filter((v) => v.cats[0] === r.vid && v.hard === 1 && v.id !== chosen && !favs.includes(v)).sort((a, b) => (b.lang === 'fr') - (a.lang === 'fr') || a.sec - b.sec)].slice(0, 4);
  return page(banner({ tone: 'dusk', backBtn: BASE, title: esc(r.t), sub: esc(r.s) }), `<div class="split"><div>${r.blocked ? `<p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span>Tu as indiqué une grossesse : pas de massage ni de pression du ventre sans l’avis de ta sage-femme ou de ton médecin. La <a class="link" href="#/${BASE}/r/souffle">respiration douce</a> reste possible.</span></p>` : `<section class="sec lift"><p class="lead">${esc(r.aim)}</p><p class="subtle" style="margin:0 0 var(--sp-3)">${C.minutesOf(r)} minutes, ${plural(r.steps.length, 'étape', 'étapes')}${r.need.length ? `. Il te faut : ${esc(r.need.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', '))}` : ''}.</p>
      <button class="btn block" data-a="rGo" data-id="${id}">${icon('play')} Commencer</button>${r.cut ? `<p class="hint" style="margin:var(--sp-3) 0 0">${plural(r.cut, 'étape retirée', 'étapes retirées')} à cause de tes blessures notées.</p>` : ''}</section>`}
      <p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span><b>${SAFE}</b> ${esc(r.no)}</span></p>
      ${r.blocked ? '' : sec('Les étapes', `<ol class="rt-steps">${r.steps.map(([s, g, t, x]) => `<li><span class="rt-art">${art(g)}</span><div><b>${esc(t)}</b><span class="hint">${s < 90 ? `${s} s` : `${Math.round(s / 60)} min`}</span><p>${esc(x)}</p></div></li>`).join('')}</ol>`)}</div>
    <div><div class="bd-acts" style="margin-top:var(--gap)"><button class="btn secondary" data-a="cFav" data-id="${id}" aria-pressed="${fav}">${icon('love')} ${fav ? 'En favori' : 'Garder'}</button><button class="btn secondary" data-a="cDone" data-id="${id}" aria-pressed="${!!done}">${icon('check')} ${done ? 'Faite aujourd’hui' : 'Je l’ai faite'}</button></div>
      ${r.blocked || !vids.length ? '' : sec('Plutôt en vidéo ?', `<div class="list">${vids.map((v) => `<div class="list-item bd-it"><a class="grow" href="#/sport/videos/v/${v.id}" style="text-decoration:none"><span class="nm">${esc(cleanTitle(v.title))}</span><span class="subtle">${esc(cleanTitle(v.by))}${minOf(v) ? `, ${minOf(v)} min` : ''}${v.lang === 'en' ? ', en anglais' : ''}</span></a><button class="icon-btn" data-a="cVid" data-id="${id}" data-v="${v.id}" aria-pressed="${chosen === v.id}" aria-label="${chosen === v.id ? 'Ne plus associer' : 'Associer à cette routine'} : ${esc(cleanTitle(v.title))}">${icon(chosen === v.id ? 'check' : 'plus')}</button></div>`).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Le bouton + associe une vidéo à cette routine. Tes favoris de la même catégorie apparaissent ici.</p><a class="txt-btn" href="#/sport/videos/${r.vid}">Toutes les vidéos ${icon('right')}</a>`)}
      ${sec('Pour comprendre', r.f.map((x) => K.by[x]).filter((x) => shown(x, state.profile)).map((x) => `<a class="list-item bd-it" href="#/bien-etre/comprendre/f/${x.id}"><span class="grow"><span class="nm">${esc(x.t)}</span><span class="subtle">${esc(plain(x.s, { cyc: tracks(state.profile) }))}</span></span>${icon('right', 'chev')}</a>`).join(''))}</div></div>`);
}

// ---------------- Pas à pas ----------------
const ofRun = () => C.fitted(ROUTINE[run.id], about());
function stop() { clearInterval(tick); tick = null; if (run) { releaseAwake(); run = null; } }
function playView(id) {
  const r = C.fitted(ROUTINE[id] || {}, about()); if (!run || run.id !== id) run = { id, i: 0, left: r.steps[0][0], on: true, end: Date.now() + r.steps[0][0] * 1000 };
  if (run.over) return `<div class="rt-play"><div class="rt-end">${icon('sun')}<h1>C’est fini</h1><p class="muted">Prends ton temps avant de te relever.</p><button class="btn block" data-a="rDone" data-id="${id}">J’ai terminé</button><button class="txt-btn" data-a="rQuit">Fermer sans noter</button></div></div>`;
  const [s, g, t, x] = r.steps[run.i]; const nx = r.steps[run.i + 1];
  return `<div class="rt-play"><div class="rt-top"><button class="tb" data-a="rQuit" aria-label="Arrêter la routine">${icon('x')}</button><span class="grow subtle">${esc(r.t)}</span><span class="subtle num">${run.i + 1} / ${r.steps.length}</span></div><div class="rt-bars" aria-hidden="true">${r.steps.map((_, i) => `<i class="${i < run.i ? 'done' : ''}">${i === run.i ? `<b id="rt-bar" style="width:${100 - (run.left / s) * 100}%"></b>` : ''}</i>`).join('')}</div>
    <div class="rt-stage">${g === 'belly:souffle' && r.breath ? '<div class="breath big"><i></i></div>' : art(g, true)}</div><div class="rt-txt" aria-live="polite"><h1>${esc(t)}</h1><p>${esc(x)}</p></div>
    <div class="rt-foot"><b class="num" id="rt-left" role="timer">${mmss(run.left)}</b><div class="rt-btns"><button class="icon-btn" data-a="rStep" data-d="-1" aria-label="Étape précédente" ${run.i ? '' : 'disabled'}>${icon('left')}</button><button class="rt-main" data-a="rPause" aria-label="${run.on ? 'Pause' : 'Reprendre'}">${icon(run.on ? 'pause' : 'play')}</button><button class="icon-btn" data-a="rStep" data-d="1" aria-label="Étape suivante">${icon('right')}</button></div><p class="hint">${nx ? `Ensuite : ${esc(nx[2])}` : 'Dernière étape'}. ${SAFE.split('.')[1].trim()}.</p></div></div>`;
}
function jump(d) { const r = ofRun(); const i = run.i + d; if (i < 0) return; if (i >= r.steps.length) run.over = true; else Object.assign(run, { i, left: r.steps[i][0], end: Date.now() + r.steps[i][0] * 1000 }); app.refresh(); }
export const playing = (params) => params?.[0] === 'soins' && params[1] === 'r' && params[3] === 'go' && !!ROUTINE[params[2]];
export function careMount(params) {
  if (!playing(params)) { stop(); return; } if (tick) return; keepAwake();
  tick = setInterval(() => {
    if (!run || run.over || !run.on) return; run.left = Math.max(0, (run.end - Date.now()) / 1000); const s = ofRun().steps[run.i][0];
    const a = document.getElementById('rt-left'); const b = document.getElementById('rt-bar'); if (a) a.textContent = mmss(run.left); if (b) b.style.width = `${100 - (run.left / s) * 100}%`;
    if (run.left <= 0) { if (state.walkPrefs.sound !== false) beep(660, 220); buzz(80); jump(1); }
  }, 250);
}
export const careUnmount = stop;
const quit = () => { const id = run?.id; stop(); app.back(id ? `${BASE}/r/${id}` : BASE); };

export async function careView(params) {
  const [, a, id] = params; if (playing(params) && !C.fitted(ROUTINE[id], about()).blocked) return playView(id);
  if (a === 'r') return routineView(id); if (a === 'observer') return observeView(); return homeView();
}
export async function alertsView() {
  const K = await load(); const L = { now: ['Appelle le 15 ou le 112, tout de suite', 'coral'], day: ['Avis médical le jour même', 'sun'], see: ['Prends rendez-vous', 'sage'] }; const src = [...new Set(ALERTS.map((x) => x[2]))].map((k) => K.src[k]);
  return page(banner({ tone: 'dusk', backBtn: 'bien-etre', title: 'Quand demander un avis', sub: 'Certains signes passent avant toute routine.' }), `<div class="narrow">${Object.entries(L).map(([k, [t, tone]]) => `<section class="sec al ${tone}"><h2>${t}</h2>${k === 'now' ? '<div class="row wrap" style="margin:var(--sp-3) 0 var(--sp-1)"><a class="btn small" href="tel:15">Appeler le 15</a><a class="btn small secondary" href="tel:112">Appeler le 112</a><a class="btn small secondary" href="sms:114">SMS au 114</a></div>' : ''}<ul class="dots">${ALERTS.filter((x) => x[0] === k && (tracks(state.profile) || !/règles/.test(x[1]))).map((x) => `<li>${esc(x[1])}</li>`).join('')}</ul></section>`).join('')}
    <p class="note" style="margin-top:var(--gap)">${icon('info')}<span>Cette liste n’est pas complète. Un symptôme qui t’inquiète suffit pour demander un avis. Pas de diurétique, de laxatif ni de cure « détox » pour dégonfler ou maigrir.</span></p>${sec('Sources', `<ul class="srcs">${src.map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a><span class="subtle">${esc(s.org)}</span></li>`).join('')}</ul>`)}</div>`);
}
export const careActions = {
  cZone(el) { zone = el.dataset.v; app.refresh(); },
  cShift(el) { date = addDays(date, Number(el.dataset.d)); if (date > today()) date = today(); app.refresh(); },
  async cNote(el) { await setCheck(date, (c) => C.note(c, el.dataset.k, el.dataset.v)); app.refresh(); },
  async cFav(el) { const { id } = el.dataset; const d = D(); await saveCare({ ...d, fav: d.fav.includes(id) ? d.fav.filter((x) => x !== id) : [id, ...d.fav] }); app.refresh(); },
  async cVid(el) { const { id, v } = el.dataset; const d = D(); const vid = { ...d.vid }; if (vid[id] === v) delete vid[id]; else vid[id] = v; await saveCare({ ...d, vid }); toast(vid[id] ? 'Vidéo associée à cette routine' : 'Association retirée'); app.refresh(); },
  async cDone(el) { const { id } = el.dataset; await updateDay(today(), (x) => { const l = x.care || []; x.care = l.includes(id) ? l.filter((y) => y !== id) : [...l, id]; if (!x.care.length) delete x.care; }); app.refresh(); },
  rGo(el) { run = null; app.go(`${BASE}/r/${el.dataset.id}/go`); },
  rPause() { if (run.on) run.left = Math.max(0, (run.end - Date.now()) / 1000); else run.end = Date.now() + run.left * 1000; run.on = !run.on; app.refresh(); },
  rStep(el) { jump(Number(el.dataset.d)); },
  rQuit: quit,
  async rDone(el) { const { id } = el.dataset; await updateDay(today(), (x) => { x.care = [...new Set([...(x.care || []), id])]; }); toast('Noté'); quit(); },
};
