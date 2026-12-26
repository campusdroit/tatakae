// Sortie en direct, plein écran : la carte d'abord, quelques chiffres et de gros boutons.
// La carte vit entre deux chiffres : pendant la sortie, l'écran se met à jour sans être redessiné.
import { icon } from '../core/icons.js';
import { esc, toast, openSheet, confirmSheet } from '../core/ui.js';
import { beep, buzz, keepAwake, releaseAwake } from '../core/device.js';
import { OUT, elapsed, speedNow, ascent, lines } from '../core/track.js';
import { nextStep, stepDist } from '../core/route.js';
import { clock, distText } from '../core/distance.js';
import { online } from '../core/geo.js';
import { openMap, boundsOf } from '../core/map.js';
import { getRoute } from '../core/trackdb.js';
import * as O from '../core/outing.js';
import { native } from '../core/native.js';
import { app } from '../app.js';

const { out } = O; let view = null; let tick = null; let me = null; let followMe = true; let missing = false; let drawn = 0; let pre = { act: 'walk', route: null }; let token = 0; let climbed = null;
const $ = (id) => document.getElementById(id);
const km = (m) => (m / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const quick = (act, v) => (v == null ? '—' : OUT[act].pace ? (v < 0.4 ? '—' : clock(1000 / v)) : (v * 3.6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })); // allure ou vitesse, sans unité
const unit = (act) => (OUT[act].pace ? 'min/km' : 'km/h');

// `hide` : séances guidées déjà annoncées par l'écran qui appelle
export const resumeOuting = (...hide) => { const gd = O.guide(); return out.l && !hide.includes(gd?.path) ? `<a class="resume" href="#/${gd ? gd.path : 'sortie'}"><span class="grow"><b>${gd?.done() ? 'Sortie à enregistrer' : out.l.cut ? 'Sortie interrompue' : out.l.pausedAt ? 'Sortie en pause' : 'Sortie en cours'}</b><br><span class="num">${OUT[out.l.act].name}, ${distText(out.m, out.l.act)}</span></span><span class="btn small">${icon('play')} Reprendre</span></a>` : ''; };

const SIG = { attente: ['wait', 'Recherche du signal GPS'], ok: ['ok', 'GPS actif'], faible: ['low', 'Signal GPS faible'], perdu: ['low', 'Signal GPS perdu'], pause: ['', 'En pause'], refus: ['bad', 'Position refusée'], absent: ['bad', 'GPS indisponible'], flou: ['bad', 'Position approximative'] };
const HELP = native ? {
  refus: 'Pour l’autoriser : Réglages de l’iPhone, Confidentialité et sécurité, Service de localisation, TATAKAE, puis « Lorsque l’app est active ». Reviens ensuite ici et touche Reprendre.',
  flou: 'Active « Position exacte » : Réglages de l’iPhone, Confidentialité et sécurité, Service de localisation, TATAKAE. Sans elle, le tracé serait faux. Touche ensuite Reprendre.',
  absent: 'L’iPhone n’a pas pu démarrer le GPS. Touche Reprendre pour réessayer.',
} : {
  refus: 'Pour l’autoriser sur iPhone : Réglages, Confidentialité et sécurité, Service de localisation, Sites web Safari, puis « Lorsque l’app est active ». Reviens ensuite ici et touche Reprendre.',
  absent: 'Cet appareil ou cette adresse ne donne pas la position. Ouvre TATAKAE depuis son adresse sécurisée, sur un iPhone.',
};
function goView() {
  const l = out.l; const a = OUT[l.act];
  return `<div class="out" data-act="${l.act}"><div class="out-map" id="out-map" aria-label="Carte de la sortie"></div>
    <div class="out-top"><button class="icon-btn glass" data-a="outQuit" aria-label="Quitter l’écran">${icon('x')}</button><p class="out-sig" id="out-sig" role="status"></p><button class="icon-btn glass" data-a="outMe" id="out-me" aria-label="Recentrer sur ma position" hidden>${icon('target')}</button></div>
    <div class="out-msg" id="out-msg" aria-live="polite"></div>
    <div class="out-panel">${O.guide() ? '<p class="out-step num" id="o-step"></p>' : ''}<div class="out-main"><div><b class="num" id="o-km">0,00</b><span>km</span></div><div><b class="num" id="o-t">0:00</b><span>durée</span></div></div>
      <div class="out-sub"><div><b class="num" id="o-avg">—</b><span>${a.pace ? 'allure moyenne' : 'vitesse moyenne'}<small> ${unit(l.act)}</small></span></div><div><b class="num" id="o-now">—</b><span>en ce moment<small> ${unit(l.act)}</small></span></div><div id="o-c3"></div></div>
      <div class="out-btns" id="out-btns"></div></div></div>`;
}
const third = () => { if (out.route) return `<b class="num">${km(Math.max(0, out.cum.at(-1) - out.f.m))}</b><span>km restants<small> sur ${km(out.cum.at(-1))}</small></span>`; return `<b class="num">${climbed ? climbed.up : '—'}</b><span>montée<small> m</small></span>`; };
function buttons() {
  const l = out.l; const b = $('out-btns'); if (!b) return; const key = l.pausedAt ? (l.cut ? 'cut' : 'pause') : 'on'; if (b.dataset.k === key) return; b.dataset.k = key;
  b.innerHTML = l.pausedAt ? `<button class="btn" data-a="outGo">${icon('play')} ${l.cut ? 'Continuer' : 'Reprendre'}</button><button class="btn secondary" data-a="outEnd">${icon('check')} Terminer</button>${O.guide() ? '' : '<button class="txt-btn warn" data-a="outDrop">Annuler la sortie</button>'}` : `<button class="btn big" data-a="outPause">${icon('pause')} Pause</button>`;
}
function message() {
  const s = O.signal(); const el = $('out-msg'); if (!el) return; const l = out.l; const n = out.route && !l.pausedAt ? nextStep(out.route, out.f.m) : null; let h = '';
  if (HELP[s] || (l.pausedAt && HELP[out.status])) { const k = HELP[s] ? s : out.status; h = `<div class="out-card bad"><b>${SIG[k][1]}</b><span>${HELP[k]}</span></div>`; }
  else if (out.full) h = `<div class="out-card bad"><b>Enregistrement impossible</b><span>Il n’y a plus de place sur l’appareil. ${native ? 'Libère de l’espace : en attendant, ton trajet a un trou.' : 'Libère de l’espace sans fermer cette page : tes points attendent ici.'}</span></div>`;
  else if (l.cut) h = '<div class="out-card"><b>L’app s’est fermée pendant ta sortie</b><span>Tout ce qui était mesuré est là. Tu peux continuer ou terminer ici.</span></div>';
  else if (out.route && !l.pausedAt && out.f.off) h = `<div class="out-card bad"><b>Tu t’éloignes du parcours</b><span>Il est à environ ${Math.round(out.f.d / 10) * 10} m. Suis la ligne bleue pour le rejoindre.</span></div>`;
  else if (out.route && !l.pausedAt && out.f.d != null && !out.f.near) h = `<div class="out-card"><b>Rejoins le parcours</b><span>Il est à ${distText(Math.round(out.f.d / 10) * 10, 'walk')}.</span></div>`;
  else if (out.route && !l.pausedAt && out.f.end) h = '<div class="out-card"><b>Tu es au bout du parcours</b><span>Touche Pause, puis Terminer, ou continue si tu veux.</span></div>';
  else if (n && out.f.near && n.in < 400) h = `<div class="out-card turn"><span>${stepDist(n.in)}</span><b>${esc(n.text)}</b></div>`;
  else if (missing) h = `<div class="out-card small"><span>${online() ? 'La carte met du temps à venir.' : 'Pas de connexion et pas de carte téléchargée ici.'} Ton tracé s’enregistre quand même.</span></div>`;
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}
function paint() {
  const l = out.l; if (!l || !$('o-t')) return; const gd = O.guide(); if (gd?.done()) return; const s = gd ? gd.time() : elapsed(l); if (gd && $('o-step')) $('o-step').innerHTML = gd.step(); const now = Date.now() / 1000;
  $('o-t').textContent = clock(Math.floor(s)); $('o-km').textContent = km(out.m); $('o-avg').textContent = out.m >= 50 && s > 0 ? quick(l.act, out.m / s) : '—'; $('o-now').textContent = l.pausedAt ? '—' : quick(l.act, speedNow(out.pts, now)); $('o-c3').innerHTML = third();
  const [cls, txt] = SIG[O.signal()]; const sig = $('out-sig'); const t = `${txt}${!online() ? ', hors connexion' : ''}`; if (sig.textContent !== t) sig.innerHTML = `<i class="${cls}"></i>${t}`; buttons(); message();
}
function trace(force) {
  if (!view) return; if (force || Date.now() - drawn > 900) { drawn = Date.now(); const x = lines(out.pts); view.set('trou', x.dashed); view.set('trace', x.solid); climbed = ascent(out.pts); }
  const p = out.fix && out.status !== 'faible' ? [out.fix.lon, out.fix.lat] : out.pts.length ? [out.pts.at(-1)[2], out.pts.at(-1)[1]] : null; if (!p) return;
  if (!me) { me = view.pin(p, 'me', { label: 'Ma position' }); view.map.jumpTo({ center: p, zoom: Math.max(15.5, view.map.getZoom()) }); } else { me.setLngLat(p); if (followMe) view.map.easeTo({ center: p, duration: 600 }); }
}
function onEvent(what) {
  if (!$('out-map')) return; if (what === 'fix') trace();
  if (what === 'off') { beep(440, 260); setTimeout(() => beep(330, 360), 300); buzz([200, 100, 200]); } if (what === 'back') { beep(880, 160); toast('Tu es de nouveau sur le parcours'); } if (what === 'end') { beep(880, 160); setTimeout(() => beep(1175, 260), 200); buzz([120, 80, 120]); }
  if (what === 'gone') { keepAwake(); toast(`Écran quitté ${clock(out.gone)} : le GPS s’est arrêté pendant ce temps`, 'info'); }
  paint();
}
const awake = () => { if (!native) keepAwake(); }; // dans l'app iPhone, l'écran peut s'éteindre
const free = () => { followMe = false; const b = $('out-me'); if (b) b.hidden = false; };
async function mountMap(route) {
  const my = ++token; const el = $('out-map'); if (!el) return; const pts = out.l && out.pts.length ? out.pts.map((p) => [p[2], p[1]]) : route?.pts;
  try {
    const v = await openMap(el, { ...(pts?.length > 1 ? { box: boundsOf(pts) } : pts?.length ? { center: pts[0], zoom: 16 } : {}), remember: true, padding: 60, onMissing: () => { missing = true; paint(); } }); if (my !== token || !v) { v?.close(); return; }
    view = v; if (route) { v.set('plan', [route.pts]); v.pin(route.pts[0], 'dep', { label: 'Départ' }); if (!route.loop) v.pin(route.pts.at(-1), 'arr', { label: 'Arrivée' }); } v.map.on('dragstart', free); v.map.on('sourcedata', () => { if (missing && v.map.areTilesLoaded()) missing = false; }); if (out.l) trace(true);
  } catch (e) { console.error(e); if (el.isConnected) el.innerHTML = '<p class="out-nomap">La carte ne peut pas s’afficher. Ouvre une fois « Mes parcours » avec une connexion pour l’installer. Le suivi marche sans elle.</p>'; }
}
function closeAll() { token += 1; clearInterval(tick); tick = null; view?.close(); view = null; me = null; followMe = true; missing = false; climbed = null; }

function readyView(r) {
  const busy = O.busyElsewhere();
  return `<div class="out ready"><div class="out-map" id="out-map"></div><div class="out-top"><button class="icon-btn glass" data-a="outQuit" aria-label="Fermer">${icon('x')}</button><span class="grow"></span></div>
    <div class="out-panel"><h1>${r ? esc(r.name) : 'Prêt à partir ?'}</h1>${r ? `<p class="muted num">${distText(r.meters, 'walk')}${r.up != null ? `, ${r.up} m de montée` : ''}</p>` : ''}
      <div class="segmented" role="group" aria-label="Activité">${Object.entries(OUT).map(([k, a]) => `<button data-a="outAct" data-v="${k}" aria-pressed="${pre.act === k}">${a.name === 'Sortie' ? 'Autre' : a.name}</button>`).join('')}</div>
      ${busy ? `<p class="note coral"><span>${busy[1]}. Termine-la d’abord, pour ne pas compter deux fois. <a class="link" href="#/${busy[0]}">L’ouvrir</a></span></p>` : `<p class="note">${icon('info')}<span>${native ? `<b>Tu peux verrouiller l’écran.</b> L’iPhone continue d’enregistrer, et une pastille bleue te le rappelle. Ne ferme pas TATAKAE d’un balayage.${r ? ' Verrouillé, l’alerte d’éloignement ne sonne pas.' : ''}` : '<b>Garde l’écran allumé.</b> Verrouillé, ou dans une autre app, l’iPhone coupe le GPS : le passage manquant sera signalé.'}</span></p>
      <button class="btn block big" data-a="outStart">${icon('play')} Démarrer</button><p class="hint">Ta position sert à dessiner ton trajet et à mesurer la distance. Elle n’est lue qu’entre Démarrer et Terminer, et reste sur cet appareil.</p>`}</div></div>`;
}

export default {
  title: 'Sortie', fullscreen: true,
  async render(_, q) {
    if (out.l) return O.guide()?.done() ? '' : goView(); if (q?.act && OUT[q.act]) pre.act = q.act; pre.route = q?.route ? await getRoute(q.route) : null; if (pre.route && !q?.act) pre.act = pre.route.act; return readyView(pre.route);
  },
  mount() { closeAll(); O.onOuting(onEvent); const gd = O.guide(); if (gd?.done()) { app.go(gd.path); return; } gd?.tick(); if (out.l) { if (!out.l.pausedAt) { awake(); if (!out.fix) O.watch(); } tick = setInterval(paint, 1000); paint(); mountMap(out.route); } else mountMap(pre.route); },
  unmount() { closeAll(); Object.values(O.guides).forEach((x) => x.stop()); if (!out.l || out.l.pausedAt) releaseAwake(); O.onOuting(() => {}); }, // la sortie continue tant que l'app reste ouverte
  actions: {
    outAct(el) { pre.act = el.dataset.v; el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el)); },
    async outStart() { if (O.busyElsewhere()) return; awake(); beep(660, 120); try { await O.start(pre.act, pre.route?.id); } catch (e) { toast(e.message === 'compte' ? 'Une sortie est en cours dans un autre compte de cet iPhone' : 'Impossible de démarrer : l’appareil n’a plus de place', 'alert'); return; } app.refresh(); },
    async outPause() { const gd = O.guide(); if (gd) await gd.pause(); else O.pause(); releaseAwake(); paint(); }, async outGo() { awake(); const gd = O.guide(); if (gd) await gd.resume(); else await O.resume(); paint(); },
    outMe() { followMe = true; $('out-me').hidden = true; trace(true); },
    async outEnd() {
      const l = out.l; if (!l) return; const gd = O.guide(); if (gd) { await gd.finish(); return; } const short = out.m < 50 || elapsed(l) < 60;
      if (short && !(await confirmSheet({ title: 'Garder cette sortie ?', message: 'Elle est très courte : moins d’une minute ou de 50 mètres.', confirm: 'La garder', cancel: 'Revenir' }))) return;
      try { const w = await O.finish(); app.go(`parcours/sortie/${w.id}?fini=1`); } catch (e) { console.error(e); toast('Pas encore enregistrée : vérifie la place libre, puis réessaie. Rien n’est perdu.', 'alert'); }
    },
    async outDrop() { if (await confirmSheet({ title: 'Annuler cette sortie ?', message: 'Le trajet et ses positions seront effacés de cet appareil. C’est définitif.', confirm: 'Effacer la sortie', cancel: 'La garder', danger: true })) { await O.drop(); toast('Sortie effacée'); app.go('parcours'); } },
    outQuit() {
      if (!out.l) { app.back('parcours'); return; } const gd = O.guide(); if (gd) { app.go(gd.path); return; } if (out.l.pausedAt) { app.go('parcours'); return; }
      const s = openSheet({ title: 'Quitter l’écran ?', body: `<p class="muted">Tu peux regarder autre chose dans TATAKAE : la sortie continue${native ? '' : ' tant que l’app reste ouverte et l’écran allumé'}.</p><div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="p">Mettre en pause et sortir</button><button class="btn secondary block" data-a="c">Sortir, continuer la mesure</button></div>`, actions: { p() { s.close(); O.pause(); app.go('parcours'); }, c() { s.close(); app.go('parcours'); } } });
    },
  },
};
