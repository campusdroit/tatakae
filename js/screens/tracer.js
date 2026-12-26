// Préparer un parcours : on touche la carte pour poser des points, l'IGN trouve le chemin à pied entre eux.
// Sans réseau, ou là où l'IGN ne connaît pas de chemin, les points sont reliés en ligne droite et c'est dit.
import { allWorkouts } from '../core/state.js';
import { uid } from '../core/db.js';
import { today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page } from '../core/layout.js';
import { esc, toast, confirmSheet, wait } from '../core/ui.js';
import { OUT, climb } from '../core/track.js';
import { lengthOf, estimate } from '../core/route.js';
import { clock, distText } from '../core/distance.js';
import { leg, straight, altitudes, search, online } from '../core/geo.js';
import { openMap, boundsOf } from '../core/map.js';
import { getRoute, putRoute } from '../core/trackdb.js';
import { native, here } from '../core/native.js';
import { app } from '../app.js';

const blank = () => ({ id: null, name: '', act: 'walk', way: [], loop: false, snap: true, legs: [], up: null, createdAt: null, pts: [], fixed: null });
let c = blank(); let view = null; let pins = []; let job = 0; let ws = []; let busy = false; let note = ''; let token = 0; let hits = [];
const $ = (id) => document.getElementById(id); const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
export async function tracerView(id) {
  ws = await allWorkouts(); if (id ? c.id !== id : c.id) { c = blank(); }
  if (id && !c.id) { const r = await getRoute(id); if (r) { c = { ...blank(), ...r, legs: r.legs || [] }; if (!r.legs) c.fixed = r.pts; } }
  hits = []; return page(banner({ tone: 'plain', back: id ? `parcours/voir/${id}` : 'parcours/mes-parcours', title: id ? 'Modifier le parcours' : 'Créer un parcours', sub: 'Touche la carte pour poser le départ, puis les étapes.' }), `<div class="tr">
    <div class="tr-side"><div class="tr-find"><input class="input" id="tr-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Ville, lieu, adresse" aria-label="Chercher un lieu"><button class="icon-btn" data-a="trFind" aria-label="Chercher">${icon('right')}</button><button class="icon-btn" data-a="trMe" aria-label="Aller à ma position">${icon('target')}</button></div><div id="tr-hits" aria-live="polite"></div></div>
    <div class="tr-map" id="tr-map" aria-label="Carte : touche pour ajouter un point"></div>
    <div class="tr-side"><div class="tr-tools"><button class="chip" data-a="trUndo">${icon('left')} Annuler le dernier</button><button class="chip" data-a="trLoop" id="tr-loop">${icon('refresh')} Boucle</button><button class="chip" data-a="trSnap" id="tr-snap">${icon('route')} Suivre les chemins</button><button class="chip" data-a="trClear">${icon('trash')} Effacer</button></div>
      <div id="tr-out" aria-live="polite"></div>
      <div class="field" style="margin-top:var(--sp-4)"><label for="tr-n">Nom</label><input class="input" id="tr-n" data-c="trName" data-live value="${esc(c.name)}" placeholder="Ex. Tour du lac" maxlength="60"></div>
      <div class="segmented" role="group" aria-label="Activité">${Object.entries(OUT).map(([k, a]) => `<button data-a="trAct" data-v="${k}" aria-pressed="${c.act === k}">${a.name === 'Sortie' ? 'Autre' : a.name}</button>`).join('')}</div>
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="trSave">Enregistrer le parcours</button>
      <p class="hint" style="margin-top:var(--sp-3)">Les points posés et le lieu cherché sont envoyés à l’IGN pour trouver le chemin et l’altitude (France). Rien d’autre ne part.</p></div></div>`, 'wide-map');
}
const legsPts = () => c.legs.flatMap((l, i) => (i ? l.pts.slice(1) : l.pts)); const now = () => (c.fixed ? c.fixed : legsPts());
function show() {
  const o = $('tr-out'); if (!o) return; const pts = now(); const m = pts.length > 1 ? lengthOf(pts) : 0; const e = m ? estimate({ act: c.act, meters: m, up: c.up }, ws, today()) : null; const st = c.legs.filter((l) => l.straight).length;
  o.innerHTML = `<div class="facts" style="margin-top:var(--sp-4)"><div><b>${(m / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}<small> km</small></b><span>distance</span></div><div><b>${c.up ?? '—'}<small> m</small></b><span>montée estimée</span></div><div><b>${e ? clock(Math.round(e.sec / 60) * 60).replace(/:00$/, '').replace(':', ' h ') : '—'}<small>${e && e.sec < 3600 ? ' min' : ''}</small></b><span>durée estimée</span></div></div>${busy ? `<p style="margin:var(--sp-3) 0 0">${wait('Recherche du chemin')}</p>` : ''}${c.fixed ? '<p class="note" style="margin-top:var(--sp-3)"><span>Tracé importé. Poser un point en commence un nouveau.</span></p>' : ''}${note && !busy ? `<p class="note coral" style="margin-top:var(--sp-3)"><span>${note}</span></p>` : st && c.snap && !busy ? '<p class="note" style="margin-top:var(--sp-3)"><span>Une partie est tracée en ligne droite : vérifie sur place que le passage existe.</span></p>' : ''}`;
  $('tr-loop').setAttribute('aria-pressed', c.loop); $('tr-snap').setAttribute('aria-pressed', c.snap);
}
function paint() {
  show(); if (!view) return; view.set('plan', now().length > 1 ? [now()] : []); pins.forEach((p) => p.remove()); pins = [];
  if (c.fixed) { pins = [view.pin(c.fixed[0], 'dep', { label: 'Départ' }), view.pin(c.fixed.at(-1), 'arr', { label: 'Arrivée' })]; return; }
  pins = c.way.map((p, i) => view.pin(p, i === 0 ? 'dep' : i === c.way.length - 1 && !c.loop ? 'arr' : 'step', { text: i && !(i === c.way.length - 1 && !c.loop) ? String(i) : '', label: i ? `Étape ${i}` : 'Départ', drag: (at) => { c.way[i] = at; change(); } }));
}
// Recalcule seulement les tronçons qui ont changé, l'un après l'autre
async function change() {
  c.fixed = null; note = ''; const my = ++job; const w = c.loop && c.way.length > 1 ? [...c.way, c.way[0]] : c.way; const old = c.legs; c.up = null;
  const plan = w.slice(1).map((b, i) => { const a = w[i]; const k = old.find((l) => same(l.a, a) && same(l.b, b) && l.snap === c.snap && !l.retry); return k || { ...straight(a, b), snap: c.snap, retry: c.snap }; }); c.legs = plan; busy = plan.some((l) => l.retry); paint();
  for (let i = 0; i < plan.length; i++) {
    if (!plan[i].retry) continue;
    if (!online()) { note = 'Pas de connexion : les points sont reliés en ligne droite. Le chemin réel sera cherché quand tu modifieras le parcours avec internet.'; break; }
    try { const l = await leg(plan[i].a, plan[i].b); if (my !== job) return; plan[i] = { ...l, snap: true }; if (l.none) note = 'L’IGN ne connaît pas de chemin ici : ce passage est en ligne droite. Il couvre seulement la France.'; paint(); } catch (e) { if (my !== job) return; note = `${esc(e.name === 'AbortError' || /fetch|load/i.test(e.message) ? 'Le service de l’IGN ne répond pas.' : e.message)} Les points restants sont reliés en ligne droite.`; break; }
  }
  if (my !== job) return; busy = false; paint(); const pts = now(); if (pts.length < 2 || !online()) return;
  await new Promise((f) => setTimeout(f, 700)); if (my !== job) return; try { const a = await altitudes(pts); if (my === job) { c.up = climb(a)?.up ?? null; show(); } } catch (_) { /* altitude inconnue : on affiche un tiret */ }
}
export async function mountTracer() {
  const my = ++token; const box = c.way.length > 1 || c.fixed ? boundsOf(now()) : null;
  $('tr-q')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tracerActions.trFind(); } });
  try { const v = await openMap($('tr-map'), { box, remember: true, onMissing: () => {} }); if (my !== token || !v) { v?.close(); return; } view = v; v.map.getCanvas().style.cursor = 'crosshair'; v.map.on('click', (e) => { if (c.way.length >= 40) { toast('Quarante points au plus par parcours', 'info'); return; } if (c.fixed) { c.legs = []; c.way = []; } c.way.push([+e.lngLat.lng.toFixed(6), +e.lngLat.lat.toFixed(6)]); change(); }); } catch (e) { console.error(e); if ($('tr-map')) $('tr-map').innerHTML = '<p class="out-nomap">La carte ne peut pas s’afficher sans une première connexion.</p>'; }
  paint();
}
export function closeTracer() { token += 1; job += 1; busy = false; view?.close(); view = null; pins = []; }
export const tracerActions = {
  trUndo() { if (!c.way.length) return; c.way.pop(); change(); }, trLoop() { c.loop = !c.loop; if (c.way.length > 1) change(); else show(); }, trSnap() { c.snap = !c.snap; if (c.way.length > 1) change(); else show(); },
  async trClear() { if (!c.way.length && !c.fixed) return; if (c.way.length > 2 && !(await confirmSheet({ title: 'Effacer les points ?', message: 'Tu repars d’une carte vide. Le parcours enregistré ne change pas tant que tu n’enregistres pas.', confirm: 'Effacer' }))) return; c.way = []; c.legs = []; change(); },
  trAct(el) { c.act = el.dataset.v; el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el)); show(); },
  async trFind() {
    const q = $('tr-q').value.trim(); const o = $('tr-hits'); if (q.length < 2) return; $('tr-q').blur(); if (!online()) { o.innerHTML = '<p class="hint">La recherche demande une connexion.</p>'; return; } o.innerHTML = wait('Recherche');
    try { hits = await search(q); o.innerHTML = hits.length ? `<div class="list">${hits.map((h, i) => `<button class="list-item" data-a="trGo" data-i="${i}"><span class="grow"><span class="nm">${esc(h.name)}</span>${h.sub ? `<br><span class="subtle">${esc(h.sub)}</span>` : ''}</span>${icon('right', 'chev')}</button>`).join('')}</div>` : '<p class="hint">Aucun lieu trouvé. La recherche couvre la France.</p>'; } catch (e) { o.innerHTML = '<p class="hint">La recherche ne répond pas. Réessaie dans un instant.</p>'; }
  },
  trGo(el) { const h = hits[Number(el.dataset.i)]; $('tr-hits').innerHTML = ''; view?.map.jumpTo({ center: h.at, zoom: h.big ? 13 : 15.5 }); },
  async trMe() { if (native) { try { view?.map.jumpTo({ center: await here(), zoom: 15.5 }); } catch (e) { toast('Position refusée ou indisponible. Cherche un lieu à la place.', 'info'); } return; } if (!navigator.geolocation) { toast('Position indisponible ici', 'info'); return; } navigator.geolocation.getCurrentPosition((p) => view?.map.jumpTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 15.5 }), () => toast('Position refusée ou indisponible. Cherche un lieu à la place.', 'info'), { enableHighAccuracy: true, timeout: 12000 }); },
  async trSave() {
    const pts = now(); if (pts.length < 2) { toast('Pose au moins deux points sur la carte', 'info'); return; } if (busy) { toast('Le chemin se calcule encore, un instant', 'info'); return; }
    if (!c.name.trim()) { toast('Donne-lui un nom pour le retrouver', 'info'); $('tr-n').focus(); return; }
    let base = 0; const steps = c.fixed ? c.steps || [] : c.legs.flatMap((l) => { const s = l.steps.map((x) => ({ m: x.m + base, text: x.text })); base += l.meters; return s; });
    const id = c.id || uid(); await putRoute({ id, name: c.name.trim(), act: c.act, way: c.way, loop: c.loop, snap: c.snap, ...(c.fixed ? {} : { legs: c.legs }), pts, steps, meters: Math.round(lengthOf(pts)), up: c.up, straight: c.fixed ? 0 : c.legs.filter((l) => l.straight).length, createdAt: c.createdAt || Date.now() });
    c = blank(); toast('Parcours enregistré'); app.go(`parcours/voir/${id}`);
  },
};
export const tracerChanges = { trName(el) { c.name = el.value; } };

