// Sortie GPS en cours : une seule à la fois, écrite sur l'appareil au fil de l'eau (js/core/trackdb.js).
// La position n'est écoutée qu'entre Démarrer et Terminer, et jamais pendant une pause.
// Limite d'une app web : écran verrouillé ou autre app devant, iOS coupe le GPS. Le trou est signalé, jamais comblé en silence.
import { state, addWorkout } from './state.js';
import { uid } from './db.js';
import { today } from './dates.js';
import * as D from './trackdb.js';
import { OUT, newMeter, splitAt, feed, meters, holes, ascent, elapsed } from './track.js';
import { newFollow, follow, cumul } from './route.js';

export const out = { l: null, pts: [], m: 0, fix: null, status: 'attente', route: null, cum: null, f: null, full: false, error: null }; // l : { id, act, startedAt, date, pausedAt, pausedMs, route, cut }
let g = null; let wid = null; let wait = []; let saving = Promise.resolve(); let lastSave = 0; let listener = () => {}; let hiddenAt = null;
export const onOuting = (f) => { listener = f; };
const tell = (what) => listener(what);

// À l'ouverture de l'app : une sortie interrompue est retrouvée telle quelle, en pause à son dernier point
export async function loadOuting() {
  const l = await D.liveMeta(); if (!l) return; out.pts = await D.livePoints(); out.m = meters(out.pts); out.l = l; out.full = false;
  if (!l.pausedAt) { l.pausedAt = Math.max(l.startedAt, Math.min(Date.now(), Math.max(l.savedAt || 0, (out.pts.at(-1)?.[0] || 0) * 1000))); l.cut = true; await D.liveSave(l, []); }
  await setRoute(l.route);
}
async function setRoute(id) { out.route = id ? (await D.getRoute(id)) || null : null; out.cum = out.route ? cumul(out.route.pts) : null; out.f = out.route ? { ...newFollow(), ...(out.l?.at ? { m: out.l.at, near: true } : {}) } : null; }

// Écrit les points en attente. Un échec garde les points en mémoire et prévient : rien n'est perdu en silence.
function save(force = false) {
  if (!out.l || (!force && Date.now() - lastSave < 4000)) return saving; lastSave = Date.now(); const l = out.l; const pts = wait; wait = []; l.savedAt = Date.now(); if (out.f) l.at = Math.round(out.f.m);
  saving = saving.then(() => (out.l === l ? D.liveSave(l, pts) : null)).then(() => { if (out.full) { out.full = false; tell('state'); } }).catch(() => { wait = [...pts, ...wait]; out.full = true; tell('state'); }); return saving;
}
function onFix(p) {
  const l = out.l; if (!l || l.pausedAt) return; const c = p.coords; const fix = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: c.altitude, altAcc: c.altitudeAccuracy, t: p.timestamp > 1e12 ? p.timestamp / 1000 : Date.now() / 1000 };
  if (fix.t * 1000 < l.startedAt - 1000) return; // ancienne position gardée par l'appareil
  const { point, why } = feed(g, fix); out.fix = { ...fix, at: Date.now() }; out.status = why === 'faible' ? 'faible' : why === 'attente' ? 'attente' : 'ok';
  if (point) { const a = out.pts.at(-1); out.pts.push(point); wait.push(point); if (a && (a[4] === point[4] || point[5])) out.m += meters([a, point]); }
  if (out.route && why !== 'faible' && why !== 'saut') { const was = out.f; out.f = follow(was, out.route.pts, out.cum, fix); if (out.f.off !== was.off) tell(out.f.off ? 'off' : 'back'); if (out.f.end && !was.end) tell('end'); }
  save(); tell('fix');
}
function onError(e) { // 1 : refusée ; 2 : indisponible ; 3 : trop long
  if (e.code === 1) { out.status = 'refus'; stopWatch(); pause(); } else if (out.status !== 'faible') out.status = 'perdu'; tell('state');
}
function stopWatch() { if (wid != null) navigator.geolocation.clearWatch(wid); wid = null; }
export function watch() {
  stopWatch(); if (!out.l || out.l.pausedAt) return; if (!navigator.geolocation || !window.isSecureContext) { out.status = 'absent'; pause(); tell('state'); return; }
  out.status = 'attente'; wid = navigator.geolocation.watchPosition(onFix, onError, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
// Signal du moment : une position trop ancienne n'est plus un bon signal
export const signal = () => (out.l?.pausedAt ? 'pause' : out.status === 'ok' && Date.now() - (out.fix?.at || 0) > 12000 ? 'perdu' : out.status);

export async function start(act, routeId = null) {
  if (out.l) return; const l = { id: uid(), act, startedAt: Date.now(), date: today(), pausedAt: null, pausedMs: 0, route: routeId, savedAt: Date.now() };
  await D.liveStart(l); Object.assign(out, { l, pts: [], m: 0, fix: null, status: 'attente', full: false }); wait = []; g = newMeter(act); await setRoute(routeId); watch();
}
export function pause() { const l = out.l; if (!l || l.pausedAt) return; l.pausedAt = Date.now(); stopWatch(); save(true); tell('state'); }
export function resume() {
  const l = out.l; if (!l?.pausedAt) return; l.pausedMs += Date.now() - l.pausedAt; l.pausedAt = null; l.cut = false; g = splitAt(g || newMeter(l.act, out.pts.at(-1)?.[4] ?? -1)); out.fix = null; watch(); save(true); tell('state');
}
export async function drop() { stopWatch(); await saving; out.l = null; out.pts = []; wait = []; out.m = 0; out.route = null; out.f = null; await D.liveClear(); }
// Terminer enregistre tout de suite : le tracé, puis l'activité dans l'historique commun, avec le même identifiant.
// Un second essai après un échec remplace, sans doublon ; la sortie en cours n'est effacée qu'à la fin.
export async function finish() {
  const l = out.l; if (!l) return null; pause(); await saving; const sec = Math.max(1, Math.round(elapsed(l))); const m = Math.round(out.m); const up = ascent(out.pts); const h = holes(out.pts); const r = out.route;
  await D.putTrack({ id: l.id, act: l.act, startedAt: l.startedAt, pts: out.pts });
  const w = await addWorkout({ id: l.id, kind: 'activity', activity: l.act, title: r ? r.name : OUT[l.act].name, date: l.date, minutes: Math.max(1, Math.round(sec / 60)), sec, ...(m >= 10 ? { meters: m } : {}), intensity: { run: 2, walk: 1, hike: 2, other: 2 }[l.act], note: '', track: { gps: true, ...(up ? { up: up.up } : {}), ...(h.n ? { holes: h.n, holeM: Math.round(h.m) } : {}), ...(r ? { route: r.id } : {}) } });
  out.l = null; await D.liveClear(); out.pts = []; out.m = 0; wait = []; out.route = null; out.f = null; return w;
}
D.beforeWipe.add(() => (out.l ? drop() : null));
export const busyElsewhere = () => (state.runLive && !state.runLive.done ? ['course', 'Une course guidée est en cours'] : state.walk?.startedAt ? ['marche', 'Une marche guidée est en cours'] : null);

// Départ de l'écran : on écrit tout de suite ce qui attend. Retour : on dit franchement combien de temps a manqué.
document.addEventListener('visibilitychange', () => {
  if (!out.l || out.l.pausedAt) { hiddenAt = null; return; }
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); save(true); return; }
  const gone = hiddenAt ? (Date.now() - hiddenAt) / 1000 : 0; hiddenAt = null; if (gone > 20) { watch(); out.gone = gone; tell('gone'); }
});
addEventListener('pagehide', () => { if (out.l) save(true); });
