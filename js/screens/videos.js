// Vidéos d'entraînement : bibliothèque, lecture, favoris, avis, ajout d'un lien.
// Aucune vidéo n'est copiée : miniatures et lecture viennent de YouTube, avec son lecteur officiel (youtube-nocookie.com).
// Aucun script extérieur n'est chargé dans l'app : le lecteur reste dans son cadre, sans accès aux données locales.
import { empty } from '../art/blank.js';
import { state, saveVideos, saveCare, addWorkout } from '../core/state.js';
import { today, shortDate, key } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, plural, wait } from '../core/ui.js';
import { VIDEOS } from '../data/videos.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import { coachNow } from '../core/coachday.js';
import * as V from '../core/videos.js';
import { slot } from '../core/programday.js';
import { ROUTINES } from '../data/care.js';
import { native, ask } from '../core/native.js';
import { app } from '../app.js';

const BASE = Object.fromEntries(VIDEOS.map((v) => [v.id, v]));
const f = { cat: '', time: '', lvl: '', own: false, fr: false, soft: false, q: '' }; let tab = 'explore'; let shift = 0; let recTime = '';
const D = () => { const d = { ...V.fresh(), ...state.videos }; return { ...d, blocked: Object.fromEntries(Object.entries(d.blocked).filter(([, at]) => Date.now() - at < 14 * 864e5)) }; }; // lecture refusée : nouvel essai après deux semaines
const save = (d) => saveVideos(d);
const list = () => { const mine = D().mine; const m = new Set(mine.map((v) => v.id)); return [...mine, ...VIDEOS.filter((v) => !m.has(v.id))]; };
const find = (id) => D().mine.find((v) => v.id === id) || BASE[id] || null;
const gear = () => state.profile.equipment || []; const stars = (n) => `<span class="v-stars" aria-label="Notée ${n} sur 5">${icon('star')}${n}</span>`;
const chip = (a, v, l, on) => `<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${l}</button>`;
const meta = (v) => [V.minOf(v) ? `${V.minOf(v)} min` : null, V.levelText(v)].filter(Boolean).join(', ');

// ---------------- Cartes ----------------
const thumb = (v) => `<span class="v-img"><img src="${V.thumbUrl(v.id)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">${V.minOf(v) ? `<b class="num">${V.minOf(v)} min</b>` : ''}</span>`;
function card(v, why = '') {
  const d = D(); const r = d.rate[v.id];
  return `<div class="vid"><a href="#/sport/videos/v/${v.id}">${thumb(v)}<span class="nm">${esc(V.cleanTitle(v.title))}</span><span class="subtle">${esc(V.cleanTitle(v.by))}</span><span class="hint">${esc(V.levelText(v))}${r?.stars ? stars(r.stars) : ''}</span>${why ? `<span class="v-why">${esc(why)}</span>` : ''}</a>
    <button class="v-fav" data-a="vFav" data-id="${v.id}" aria-pressed="${d.fav.includes(v.id)}" aria-label="Favori : ${esc(V.cleanTitle(v.title))}">${icon('love')}</button></div>`;
}
const grid = (l, why) => `<div class="v-grid">${l.map((v) => card(v, why?.(v))).join('')}</div>`;
const rail = (l) => `<div class="v-rail">${l.map((v) => card(v)).join('')}</div>`;

// ---------------- Recommandations, reprises par Sport, les séances et le coach ----------------
const perRow = () => (matchMedia('(min-width: 700px)').matches ? 3 : 4); // lignes toujours pleines
export function picks(dec, { n = perRow(), want = V.wanted(dec, state.sessions), time = recTime } = {}) {
  return { want, l: V.recommend({ list: list(), want, level: state.profile.sportLevel || 1, equipment: gear(), injuries: state.profile.injuries, data: D(), time, today: today(), shift, n }) };
}
const careNote = (l) => (l.some((x) => x.care) ? `<p class="hint v-care">${icon('bandage')} Une vidéo ne s’adapte pas à tes blessures (${esc(activeInjuries(state.profile.injuries).map(injuryName).join(', ').toLowerCase())}). Saute ce qui gêne, ou choisis ta séance dans l’app, qui en tient compte.</p>` : '');
export function videoSec(dec, { title = null, want, more = true } = {}) {
  const r = picks(dec, want ? { want } : {}); if (!r.want || !r.l.length) return '';
  return `<section class="sec bare v-sec"><div class="sec-h"><div><h2>${esc(title || r.want.title)}</h2><p class="hint" style="margin:var(--sp-1) 0 0">${esc(r.want.text)}</p></div>${more ? '<a class="link" href="#/sport/videos">Vidéos</a>' : ''}</div>${grid(r.l.map((x) => x.v), (v) => r.l.find((x) => x.v === v).why[0])}${careNote(r.l)}</section>`;
}
// Sous une séance prévue : des vidéos du même type, en option
export function sessionVideos(dec, item, session = null) {
  const c = V.catsOf(item, session); const now = (dec.planned || []).find((p) => p.kind === 'lift' && String(p.id) === String(item.id) && !p.done);
  const want = now ? V.wanted(dec, state.sessions) : dec.train.medical || dec.state.sick ? null : { mode: 'support', cats: c.cats, soft: c.soft, max: null, down: 0, target: item.minutes, title: '', text: 'Au choix : cette séance dans l’app, ou une de ces vidéos.' };
  return want ? videoSec(dec, { want, title: 'Suivre plutôt une vidéo' }) : '';
}

// ---------------- Bibliothèque ----------------
function results() {
  const l = list().filter((v) => V.matches(v, f, gear()));
  return `<p class="subtle" role="status" style="margin:var(--sp-4) 0 var(--sp-3)">${plural(l.length, 'vidéo', 'vidéos')}</p>${l.length ? grid(l) : empty('Aucune vidéo ne correspond. Enlève un filtre, ou ajoute la tienne.', { art: 'loupe' })}`;
}
const filtered = () => f.cat || f.time || f.lvl || f.own || f.fr || f.soft || f.q;
const shelves = () => Object.entries(V.CATS).map(([k, [l]]) => { const x = list().filter((v) => v.cats[0] === k); const all = list().filter((v) => v.cats.includes(k)); const seed = [...x, ...all.filter((v) => !x.includes(v))]; return `<section class="v-shelf"><div class="sec-h"><h2>${l}</h2><button class="link" data-a="vCat" data-v="${k}">Voir les ${all.length}</button></div>${rail(seed.slice(0, 8))}</section>`; }).join('');
function explore(dec) {
  const n = [f.time, f.lvl, f.own, f.fr, f.soft].filter(Boolean).length; const r = picks(dec);
  const forYou = filtered() ? '' : r.want ? `<section class="sec bare v-sec"><div class="sec-h"><div><h2>${esc(r.want.title)}</h2><p class="hint" style="margin:var(--sp-1) 0 0">${esc(r.want.text)}</p></div></div>
      <div class="chips" style="margin-bottom:var(--sp-3)">${chip('vRecTime', '', 'Toute durée', !recTime)}${Object.entries(V.TIMES).map(([k, [l]]) => chip('vRecTime', k, l, recTime === k)).join('')}</div>
      ${r.l.length ? grid(r.l.map((x) => x.v), (v) => r.l.find((x) => x.v === v).why[0]) : '<p class="muted">Rien ne convient à cette durée avec ton niveau, ton matériel et ton état du jour. Essaie une autre durée.</p>'}${careNote(r.l)}
      <div class="row wrap" style="gap:0 var(--sp-4);margin-top:var(--sp-2)">${r.l.length ? `<button class="txt-btn" data-a="vMore">${icon('refresh')} D’autres idées</button>` : ''}<button class="txt-btn" data-a="vAims">${icon('target')} Mes objectifs</button></div></section>`
    : `<p class="note coral">${icon('moon')}<span><b>Pas de vidéo conseillée aujourd’hui.</b> Avec ce que tu as noté, le repos passe avant. La bibliothèque reste ouverte pour plus tard.</span></p>`;
  return `<div class="row v-search"><input class="input grow" type="search" data-c="vQ" data-live value="${esc(f.q)}" placeholder="Titre, chaîne…" aria-label="Rechercher une vidéo"><button class="icon-btn" data-a="vFilters" aria-label="Filtres">${icon('filter')}${n ? `<b class="dot">${n}</b>` : ''}</button></div>
    <div class="chips" style="margin-top:var(--sp-3)">${chip('vCat', '', 'Tout', !f.cat)}${Object.entries(V.CATS).map(([k, [l]]) => chip('vCat', k, l, f.cat === k)).join('')}</div>
    <div id="v-list">${filtered() ? results() : `${forYou}${shelves()}`}</div>`;
}
function favs() {
  const d = D(); const fav = d.fav.map(find).filter(Boolean); const liked = Object.entries(d.rate).filter(([id, r]) => r.stars >= 4 && !d.fav.includes(id)).sort((a, b) => b[1].stars - a[1].stars).map(([id]) => find(id)).filter(Boolean); const mine = d.mine.filter((v) => !d.fav.includes(v.id));
  return `<section class="v-shelf"><h2>Mes favoris</h2>${fav.length ? grid(fav) : empty('Touche le cœur d’une vidéo pour la retrouver ici.', { art: 'carnet' })}</section>
    ${liked.length ? `<section class="v-shelf"><h2>Celles que tu as aimées</h2>${grid(liked)}</section>` : ''}${mine.length ? `<section class="v-shelf"><h2>Ajoutées par toi</h2>${grid(mine)}</section>` : ''}`;
}
function seen() {
  const l = Object.entries(D().seen).map(([id, s]) => ({ v: find(id), s })).filter((x) => x.v).sort((a, b) => b.s.last - a.s.last);
  return l.length ? `<section class="v-shelf"><h2>Déjà ouvertes</h2><p class="hint" style="margin:calc(-1 * var(--sp-2)) 0 var(--sp-3)">Ouvrir une vidéo ne veut pas dire l’avoir faite : elle ne compte dans ton historique de sport que si tu le dis.</p><div class="list v-hist">${l.map(({ v, s }) => `<a class="list-item" href="#/sport/videos/v/${v.id}">${thumb(v)}<span class="grow"><span class="nm">${esc(V.cleanTitle(v.title))}</span><span class="subtle">${esc(shortDate(key(new Date(s.last))))}${s.n > 1 ? `, ouverte ${s.n} fois` : ''}</span></span>${D().rate[v.id]?.stars ? stars(D().rate[v.id].stars) : ''}</a>`).join('')}</div><button class="txt-btn" data-a="vClear">${icon('trash')} Effacer cette liste</button></section>`
    : `<section class="v-shelf">${empty('Les vidéos que tu ouvres apparaîtront ici.', { art: 'sentier' })}</section>`;
}
export async function videosView([sub, id], dec = null) {
  if (sub === 'v') return videoPage(id);
  if (sub === 'favoris') tab = 'favs'; if (V.CATS[sub]) { tab = 'explore'; f.cat = sub; } if (sub) history.replaceState(null, '', '#/sport/videos');
  const body = tab === 'favs' ? favs() : tab === 'seen' ? seen() : explore(dec || await coachNow());
  return page(banner({ tone: 'peach', back: 'sport', title: 'Vidéos', sub: 'Des séances à suivre, quand tu en as envie.' }), `<div class="tabs" role="tablist">${[['explore', 'Découvrir'], ['favs', 'Favoris'], ['seen', 'Déjà ouvertes']].map(([k, l]) => `<button role="tab" data-a="vTab" data-v="${k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>
    <div class="v-body">${navigator.onLine === false ? `<p class="note">${icon('info')}<span>Tu es hors ligne : la liste reste consultable, mais les images et la lecture demandent une connexion.</span></p>` : ''}${body}
    <section class="sec quiet"><h3>Une vidéo que tu aimes ?</h3><p class="muted" style="margin:var(--sp-2) 0 var(--sp-3)">Colle son lien YouTube : elle rejoint ta bibliothèque.</p><button class="btn secondary" data-a="vAdd">${icon('plus')} Ajouter un lien</button></section>
    <p class="hint">Vidéos créées et hébergées par leurs chaînes sur YouTube, sans lien avec TATAKAE. Les miniatures et la lecture passent par YouTube, qui voit alors ta connexion. Elles ne remplacent pas un avis médical.</p></div>`, 'v-wrap');
}

// ---------------- Une vidéo ----------------
const facade = (v) => `<button class="v-play" data-a="vPlay" data-id="${v.id}" aria-label="Lire la vidéo"><img src="${V.thumbUrl(v.id)}" alt="" referrerpolicy="no-referrer"><i>${icon('play')}</i></button>`;
export const playerBox = (v) => `<div class="v-frame" id="v-frame" data-id="${v.id}">${D().blocked[v.id] ? blockedBox(v) : facade(v)}</div>`;
const blockedBox = (v) => `<div class="v-off"><p><b>Lecture dans l’app impossible</b><br>La chaîne ne l’autorise pas, ou la vidéo n’est plus disponible.</p><a class="btn small" href="${V.watchUrl(v.id)}" target="_blank" rel="noopener" data-a="vOpen" data-id="${v.id}">Essayer sur YouTube</a></div>`;
function notes(v) {
  const r = D().rate[v.id] || {};
  return `<h2>Ton avis</h2><p class="hint" style="margin:var(--sp-2) 0 var(--sp-3)">Après l’avoir suivie. Il sert à te proposer des vidéos qui te conviennent.</p>
    <div class="v-rate" role="group" aria-label="Note sur 5">${[1, 2, 3, 4, 5].map((n) => `<button data-a="vStar" data-id="${v.id}" data-v="${n}" aria-pressed="${(r.stars || 0) >= n}" aria-label="${n} sur 5">${icon('star')}</button>`).join('')}</div>
    <h3 class="mini-h">Pour ton niveau, elle était</h3><div class="segmented">${[['easy', 'Trop facile'], ['ok', 'Adaptée'], ['hard', 'Trop difficile']].map(([k, l]) => `<button data-a="vFit" data-id="${v.id}" data-v="${k}" aria-pressed="${r.fit === k}">${l}</button>`).join('')}</div>
    ${r.fit === 'hard' ? '<p class="hint" style="margin:var(--sp-3) 0 0">Noté : elle ne sera plus conseillée. Tu peux la garder pour plus tard.</p>' : ''}`;
}
const favBtn = (v) => { const on = D().fav.includes(v.id); return `<button class="btn secondary" data-a="vFav" data-id="${v.id}" data-big="1" aria-pressed="${on}">${icon('love')} ${on ? 'Dans tes favoris' : 'Ajouter aux favoris'}</button>`; };
const careBox = (v) => { const [aim, no] = V.CARE[v.cats[0]]; const l = ROUTINES.filter((r) => r.vid === v.cats[0]); return `${sec('Pour quoi faire', `<p style="margin:0">${aim}</p>`)}<p class="note coral" style="margin-top:var(--gap)">${icon('alert')}<span><b>Précautions.</b> ${no}</span></p>${l.length ? sec('Dans une routine', `<div class="chips wrap">${l.map((r) => `<button class="chip" data-a="vRoutine" data-id="${v.id}" data-v="${r.id}" aria-pressed="${state.care.vid?.[r.id] === v.id}">${esc(r.t)}</button>`).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Associe-la : elle apparaîtra en premier dans la routine. Présentation rédigée d’après le titre et la catégorie.</p>`) : ''}`; };
function videoPage(id) {
  const v = find(id); if (!v) return page(banner({ tone: 'peach', back: 'sport/videos', title: 'Vidéo introuvable' }), `<div class="narrow"><section class="sec">${empty('Cette vidéo n’est plus dans la bibliothèque.', { art: 'loupe', link: ['sport/videos', 'Voir les vidéos'] })}</section></div>`);
  const safe = V.safety(v, state.profile.injuries); const inj = activeInjuries(state.profile.injuries).map(injuryName).join(', ').toLowerCase(); const miss = (v.gear || []).filter((g) => !['tapis', 'chaise'].includes(g) && !gear().includes(g));
  const rows = [['Durée', V.minOf(v) ? `${V.minOf(v)} min` : 'Affichée à la lecture'], ['Niveau', `${V.levelText(v)}${v.est ? ' (estimé)' : ''}`], ['Type', v.cats.map((c) => V.CATS[c][0]).join(', ')], ['Intensité', v.hard ? V.HARD[v.hard] : 'Non précisée'], ['Matériel', V.gearList(v)], ['Langue', { fr: 'Français', en: 'Anglais' }[v.lang] || 'Non précisée']];
  const near = list().filter((x) => x.id !== v.id && x.cats[0] === v.cats[0] && x.hard === v.hard && V.owns(x, gear())).slice(0, 6);
  return page(banner({ tone: 'peach', backBtn: 'sport/videos', title: '', cls: 'v-ban' }), `<div class="split v-page"><div>
      ${playerBox(v)}
      <h1 class="v-title">${esc(V.cleanTitle(v.title))}</h1><p class="muted" style="margin:0 0 var(--sp-3)">${esc(V.cleanTitle(v.by))}, sur YouTube</p>
      <div class="v-acts"><a class="btn secondary" href="${V.watchUrl(v.id)}" target="_blank" rel="noopener" data-a="vOpen" data-id="${v.id}">Ouvrir sur YouTube</a><span id="v-favbtn">${favBtn(v)}</span></div>
      ${safe !== 'ok' ? `<p class="note coral">${icon('bandage')}<span><b>${safe === 'no' ? 'Peu adaptée en ce moment.' : 'Avec prudence.'}</b> Tu as noté : ${esc(inj)}. Cette vidéo ne s’adapte pas : saute ce qui gêne, et arrête si la douleur apparaît. <a class="link" href="#/sport">Voir mes séances adaptées</a></span></p>` : ''}
      ${miss.length ? `<p class="note"><span>Il te manque peut-être : ${esc(miss.join(', '))}. Si tu en as, ajoute-le dans <a class="link" href="#/reglages">Réglages</a>.</span></p>` : ''}</div>
    <div>${V.isCare(v) ? careBox(v) : ''}${sec('En bref', `<div class="kv">${rows.map(([l, x]) => `<div><span>${l}</span><b>${esc(x)}</b></div>`).join('')}</div>${v.est ? '<p class="hint" style="margin:var(--sp-3) 0 0">La vidéo n’indique pas clairement son niveau : c’est une estimation de TATAKAE.</p>' : ''}${v.mine ? `<div class="row wrap" style="gap:0 var(--sp-4)"><button class="txt-btn" data-a="vEdit" data-id="${v.id}">${icon('edit')} Modifier</button><button class="txt-btn" data-a="vDel" data-id="${v.id}">${icon('trash')} Retirer</button></div>` : ''}`)}
      <section class="sec" id="v-notes">${notes(v)}</section>
      ${V.isCare(v) ? '' : sec('Tu l’as faite ?', `<p class="muted" style="margin:0 0 var(--sp-3)">Rien n’est compté sans toi. Ajoute-la à ton historique si tu l’as suivie.</p><button class="btn secondary block" data-a="vDone" data-id="${v.id}">${icon('check')} J’ai fait cette séance</button>`)}</div></div>
    ${near.length ? `<section class="v-shelf"><h2>Dans le même esprit</h2>${rail(near)}</section>` : ''}<p class="hint">Lecture par YouTube, selon ses propres règles de confidentialité.</p>`, 'v-wrap');
}
// Le cadre YouTube nous dit seulement si la lecture est refusée, et la durée. S'il se tait, tout continue de marcher.
const HOST = 'https://www.youtube-nocookie.com';
addEventListener('message', async (e) => {
  if (e.origin !== HOST || typeof e.data !== 'string') return; const box = document.getElementById('v-frame'); const fr = box?.querySelector('iframe'); if (!fr || e.source !== fr.contentWindow) return;
  let m; try { m = JSON.parse(e.data); } catch { return; } const id = box.dataset.id; const v = find(id); if (!v) return;
  if (m.event === 'onError' && [100, 101, 150].includes(Number(m.info?.errorCode ?? m.info))) { box.innerHTML = blockedBox(v); const d = D(); await save({ ...d, blocked: { ...d.blocked, [id]: Date.now() } }); }
  const sec = Math.round(m.info?.duration || 0); if (v.mine && !v.sec && sec > 0) { const d = D(); await save({ ...d, mine: d.mine.map((x) => (x.id === id ? { ...x, sec } : x)) }); }
});
function play(id) {
  const box = document.getElementById('v-frame'); if (!box) return; if (navigator.onLine === false) { toast('La lecture demande une connexion.', 'info'); return; }
  if (native) { ask('ouvre', { url: V.watchUrl(id) }); save(V.markSeen(D(), id)); return; } // YouTube refuse son lecteur dans une app comme la nôtre : sa page s'ouvre par-dessus
  const fr = document.createElement('iframe'); fr.title = V.cleanTitle(find(id).title); fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; fr.allowFullscreen = true; fr.referrerPolicy = 'strict-origin-when-cross-origin'; // exigé par YouTube
  fr.src = `${HOST}/embed/${id}?${new URLSearchParams({ autoplay: 1, playsinline: 1, rel: 0, hl: 'fr', enablejsapi: 1, origin: location.origin })}`;
  fr.onload = () => { const say = (o) => fr.contentWindow?.postMessage(JSON.stringify({ id: 'v', channel: 'widget', ...o }), HOST); say({ event: 'listening' }); say({ event: 'command', func: 'addEventListener', args: ['onError'] }); };
  box.replaceChildren(fr); save(V.markSeen(D(), id));
}

// ---------------- Ajouter un lien ----------------
function editSheet(v, isNew) {
  const x = { ...v, cats: v.cats || [], lvl: v.lvl || null, gear: v.gear || null, hard: v.hard || null }; const min = () => document.getElementById('va-min');
  const keep = () => { const n = parseInt(min()?.value, 10); if (n > 0 && n <= 300) { if (V.minOf(x) !== n) x.sec = n * 60; } else if (min() && !min().value.trim()) delete x.sec; };
  const seg = (a, o, cur) => `<div class="segmented">${o.map(([k, l]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${String(cur ?? '') === String(k)}">${l}</button>`).join('')}</div>`; const L = x.lvl && (x.lvl[0] === 1 && x.lvl[1] === 3 ? 0 : x.lvl[0]);
  const lv = () => (x.lvl ? (x.lvl[0] === 1 && x.lvl[1] === 3 ? 0 : x.lvl[0]) : L ?? '');
  const body = () => `<div class="v-new"><img src="${V.thumbUrl(x.id)}" alt="" referrerpolicy="no-referrer"><div><b>${esc(V.cleanTitle(x.title))}</b><p class="subtle" style="margin:var(--sp-1) 0 0">${esc(V.cleanTitle(x.by))}</p></div></div>
    <h3 class="mini-h">Type de séance</h3><div class="chips wrap">${Object.entries(V.CATS).map(([k, [l]]) => chip('cat', k, l, x.cats.includes(k))).join('')}</div>
    <h3 class="mini-h">Niveau</h3>${seg('lvl', [[0, 'Tous'], [1, 'Débutant'], [2, 'Moyen'], [3, 'Avancé']], lv())}<h3 class="mini-h">Intensité</h3>${seg('hard', [1, 2, 3].map((n) => [n, V.HARD[n]]), x.hard)}
    <h3 class="mini-h">Matériel</h3><div class="chips wrap">${chip('gear', '', 'Aucun', x.gear && !x.gear.length)}${['tapis', 'haltères', 'élastiques', 'chaise'].map((g) => chip('gear', g, g.charAt(0).toUpperCase() + g.slice(1), x.gear?.includes(g))).join('')}</div>
    <div class="field" style="margin-top:var(--sp-4)"><label for="va-min">Durée en minutes (facultatif)</label><input id="va-min" class="input num" inputmode="numeric" value="${V.minOf(x) || ''}" placeholder="Sinon, lue à la première lecture"></div>
    <p class="hint">Avec le niveau, l’intensité, le matériel et la durée, ton coach pourra aussi te la proposer.</p><button class="btn block" style="margin-top:var(--sp-3)" data-a="ok">${isNew ? 'Ajouter à ma bibliothèque' : 'Enregistrer'}</button>`;
  const tog = (fn) => (el) => { keep(); fn(el.dataset.v); s.update(body); };
  const s = openSheet({ title: isNew ? 'Ta vidéo' : 'Modifier', body, actions: {
    cat: tog((k) => { x.cats = x.cats.includes(k) ? x.cats.filter((c) => c !== k) : [...x.cats, k]; }), lvl: tog((k) => { x.lvl = k === '0' ? [1, 3] : [Number(k), Number(k)]; }), hard: tog((k) => { x.hard = Number(k); }),
    gear: tog((k) => { x.gear = !k ? [] : (x.gear || []).includes(k) ? x.gear.filter((g) => g !== k) : [...(x.gear || []), k]; }),
    ok: async () => { keep(); if (!x.cats.length) { toast('Choisis au moins un type de séance', 'info'); return; } const d = D(); await save({ ...d, mine: d.mine.some((y) => y.id === x.id) ? d.mine.map((y) => (y.id === x.id ? x : y)) : [x, ...d.mine] }); s.close(); toast(isNew ? 'Vidéo ajoutée' : 'Enregistré'); if (isNew) app.go(`sport/videos/v/${x.id}`); else app.refresh(); },
  } });
}
function addSheet() {
  let busy = false;
  const s = openSheet({ title: 'Ajouter une vidéo', body: `<p class="muted">Dans YouTube, touche Partager puis Copier le lien.</p><div class="field"><label for="va-url">Lien YouTube</label><input id="va-url" class="input" type="url" inputmode="url" autocomplete="off" autocapitalize="off" placeholder="https://youtu.be/…"></div><div id="va-msg" aria-live="polite"></div><button class="btn block" style="margin-top:var(--sp-3)" data-a="look">Continuer</button><p class="hint" style="margin-top:var(--sp-3)">Seul ce lien est envoyé à YouTube, pour lire le titre et la chaîne.</p>`, actions: {
    look: async () => {
      if (busy) return; const msg = document.getElementById('va-msg'); const say = (t) => { msg.innerHTML = `<p class="note coral"><span>${t}</span></p>`; }; const id = V.videoId(document.getElementById('va-url').value);
      if (!id) { say('Ce lien ne mène pas à une vidéo YouTube. Il ressemble à youtu.be/… ou youtube.com/watch?v=…'); return; }
      if (find(id)) { s.close(); toast('Elle est déjà dans ta bibliothèque', 'info'); app.go(`sport/videos/v/${id}`); return; }
      busy = true; msg.innerHTML = wait('Recherche de la vidéo…');
      try {
        const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(V.watchUrl(id))}`, { credentials: 'omit' });
        if (r.status === 401 || r.status === 403) { say('La chaîne n’autorise pas la lecture hors de YouTube, ou la vidéo est privée. Je ne peux pas lire ses informations.'); return; }
        if (!r.ok) { say('YouTube ne trouve pas cette vidéo. Vérifie le lien.'); return; }
        const j = await r.json(); s.close(); setTimeout(() => editSheet({ id, mine: true, title: String(j.title || 'Vidéo'), by: String(j.author_name || ''), at: Date.now() }, true), 260);
      } catch { say('YouTube ne répond pas. Vérifie ta connexion, puis réessaie.'); } finally { busy = false; }
    },
  } });
}

// ---------------- « J'ai fait cette séance » ----------------
async function doneSheet(v) {
  const dec = await coachNow(); const lift = dec.planned.find((p) => p.kind === 'lift' && !p.done); let hard = v.hard || 2; let swap = false;
  const own = slot(today())?.video === v.id; const type = V.has(v, 'marche') ? 'walk' : v.cats[0] === 'pilates' ? 'pilates' : ['yoga', 'mobilite', 'recup'].includes(v.cats[0]) ? 'yoga' : 'other';
  const body = () => `<p class="muted">${esc(V.cleanTitle(v.title))}</p><div class="field" style="margin-top:var(--sp-4)"><label for="vd-min">Minutes vraiment faites</label><input id="vd-min" class="input num" inputmode="numeric" value="${V.minOf(v) || ''}"></div>
    <h3 class="mini-h">Intensité ressentie</h3><div class="segmented">${[1, 2, 3].map((n) => `<button data-a="int" data-v="${n}" aria-pressed="${hard === n}">${V.HARD[n]}</button>`).join('')}</div>
    ${lift && !own ? `<h3 class="mini-h">Ta séance prévue, « ${esc(lift.name)} »</h3><div class="segmented"><button data-a="sw" data-v="0" aria-pressed="${!swap}">Je la garde</button><button data-a="sw" data-v="1" aria-pressed="${swap}">La vidéo la remplace</button></div>` : ''}
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">Ajouter à mon historique</button>`;
  const re = (fn) => (el) => { const m = document.getElementById('vd-min').value; fn(el.dataset.v); s.update(body); document.getElementById('vd-min').value = m; };
  const s = openSheet({ title: 'J’ai fait cette séance', body, actions: { int: re((n) => { hard = Number(n); }), sw: re((n) => { swap = n === '1'; }), ok: async () => {
    const min = parseInt(document.getElementById('vd-min').value, 10); if (!(min >= 1 && min <= 300)) { toast('Indique la durée en minutes', 'info'); return; }
    await addWorkout({ kind: 'activity', activity: type, title: V.cleanTitle(v.title).slice(0, 80), date: today(), minutes: min, intensity: hard, note: '', video: v.id, ...(swap && lift ? { instead: String(lift.id) } : {}) }); s.close(); toast('Ajoutée à ton historique');
  } } });
}

function filterSheet() {
  const body = () => `<h3 class="mini-h">Durée</h3><div class="chips wrap">${chip('time', '', 'Toutes', !f.time)}${Object.entries(V.TIMES).map(([k, [l]]) => chip('time', k, l, f.time === k)).join('')}</div>
    <h3 class="mini-h">Niveau</h3><div class="chips wrap">${chip('lvl', '', 'Tous', !f.lvl)}${[1, 2, 3].map((n) => chip('lvl', n, V.LVL[n], f.lvl === n)).join('')}</div>
    <h3 class="mini-h">Et aussi</h3><div class="chips wrap">${chip('own', '', 'Avec mon matériel', f.own)}${chip('soft', '', 'En douceur', f.soft)}${chip('fr', '', 'En français', f.fr)}</div>
    <div class="grid-2" style="margin-top:var(--sp-4)"><button class="btn secondary" data-a="reset">Effacer</button><button class="btn" data-a="ok">Voir</button></div>`;
  const flip = (k) => () => { f[k] = !f[k]; s.update(body); };
  const s = openSheet({ title: 'Filtres', body, onClose: () => app.refresh(), actions: { time: (el) => { f.time = el.dataset.v; s.update(body); }, lvl: (el) => { f.lvl = Number(el.dataset.v) || ''; s.update(body); }, own: flip('own'), soft: flip('soft'), fr: flip('fr'), reset: () => { Object.assign(f, { time: '', lvl: '', own: false, soft: false, fr: false }); s.update(body); }, ok: () => s.close() } });
}
function aimSheet() {
  const body = () => `<p class="muted">Pour orienter les idées. Ton programme et ton état du jour passent toujours avant.</p><div class="chips wrap" style="margin-top:var(--sp-3)">${Object.entries(V.AIMS).map(([k, [l]]) => chip('aim', k, l, D().aims.includes(k))).join('')}</div><button class="btn block" style="margin-top:var(--sp-4)" data-a="ok">Terminé</button>`;
  const s = openSheet({ title: 'Ce que je cherche', body, onClose: () => app.refresh(), actions: { aim: async (el) => { const d = D(); const k = el.dataset.v; await save({ ...d, aims: d.aims.includes(k) ? d.aims.filter((x) => x !== k) : [...d.aims, k] }); s.update(body); }, ok: () => s.close() } });
}

// Sur la page d'une vidéo, rien ne redessine l'écran : la lecture ne doit jamais s'interrompre
const redraw = (id) => { const n = document.getElementById('v-notes'); if (n) n.innerHTML = notes(find(id)); };
export const videoActions = {
  async vRoutine(el) { const { id, v } = el.dataset; const c = { fav: [], vid: {}, ...state.care }; const vid = { ...c.vid }; if (vid[v] === id) delete vid[v]; else vid[v] = id; await saveCare({ ...c, vid }); el.setAttribute('aria-pressed', vid[v] === id); toast(vid[v] === id ? 'Vidéo associée à la routine' : 'Association retirée'); },
  vTab(el) { tab = el.dataset.v; app.refresh(); }, vCat(el) { f.cat = el.dataset.v; app.refresh(); if (el.classList.contains('link')) scrollTo(0, 0); }, vRecTime(el) { recTime = el.dataset.v; app.refresh(); }, vMore() { shift++; app.refresh(); }, vFilters: filterSheet, vAims: aimSheet, vAdd: addSheet,
  async vFav(el) {
    const { id } = el.dataset; await save(V.toggleFav(D(), id)); const on = D().fav.includes(id); const big = document.getElementById('v-favbtn');
    document.querySelectorAll(`.v-fav[data-id="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', on)); if (el.dataset.big && big) { big.innerHTML = favBtn(find(id)); big.firstElementChild.focus({ preventScroll: true }); }
    toast(on ? 'Ajoutée aux favoris' : 'Retirée des favoris', 'love');
  },
  vPlay(el) { play(el.dataset.id); }, async vOpen(el) { window.open(el.href, '_blank', 'noopener'); await save(V.markSeen(D(), el.dataset.id)); },
  async vStar(el) { const { id, v } = el.dataset; await save(V.setRate(D(), id, { stars: Number(v) })); redraw(id); }, async vFit(el) { const { id, v } = el.dataset; await save(V.setRate(D(), id, { fit: v })); redraw(id); },
  vDone: (el) => doneSheet(find(el.dataset.id)), vEdit: (el) => editSheet(find(el.dataset.id), false),
  async vDel(el) { const { id } = el.dataset; if (!(await confirmSheet({ title: 'Retirer cette vidéo ?', message: 'Elle quitte ta bibliothèque. Elle reste sur YouTube.', confirm: 'Retirer', danger: true }))) return; const d = D(); await save({ ...d, mine: d.mine.filter((v) => v.id !== id), fav: d.fav.filter((x) => x !== id) }); app.go('sport/videos'); },
  async vClear() { if (!(await confirmSheet({ title: 'Effacer les vidéos ouvertes ?', message: 'Tes favoris, tes avis et ton historique de sport restent en place.', confirm: 'Effacer', danger: true }))) return; await save({ ...D(), seen: {} }); app.refresh(); },
};
let qTimer; export const videoChanges = { vQ(el) { const was = !!filtered(); f.q = el.value.trim(); clearTimeout(qTimer); qTimer = setTimeout(() => { const box = document.getElementById('v-list'); if (!box) return; if (filtered()) box.innerHTML = results(); else if (was) app.refresh(); }, 180); } };
