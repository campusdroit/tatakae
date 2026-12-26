// Sortie GPS en cours : une seule à la fois, écrite sur l'appareil au fil de l'eau (js/core/trackdb.js).
// La position n'est écoutée qu'entre Démarrer et Terminer, et jamais pendant une pause.
// App iPhone (js/core/native.js) : l'iPhone écrit chaque position lui-même, écran verrouillé compris ; la page relit son fichier
// (`sync`), même après une fermeture, et ne l'efface qu'une fois la sortie enregistrée. Limite d'une app web : écran verrouillé ou autre app devant, iOS coupe le GPS. Le trou est signalé, jamais comblé en silence.
import { state, addWorkout, allWorkouts } from './state.js';
import { uid, baseName } from './db.js';
import { native, ask, hear } from './native.js';
import { today } from './dates.js';
import * as D from './trackdb.js';
import { OUT, newMeter, splitAt, feed, meters, holes, ascent, elapsed, awayStats } from './track.js';
import { newFollow, follow, cumul } from './route.js';

export const out = { l: null, pts: [], m: 0, fix: null, status: 'attente', route: null, cum: null, f: null, full: false, error: null }; // l : { id, act, startedAt, date, pausedAt, pausedMs, route, cut }
let g = null; let wid = null; let wait = []; let saving = Promise.resolve(); let lastSave = 0; let listener = () => {}; let hiddenAt = null;
export const onOuting = (f) => { listener = f; };
const tell = (what) => listener(what);

// À l'ouverture de l'app : une sortie interrompue est retrouvée telle quelle, en pause à son dernier point
export async function loadOuting() {
  if (native) { await loadNative(); return; }
  const l = await D.liveMeta(); if (!l) return; out.pts = await D.livePoints(); out.m = meters(out.pts); out.l = l; out.full = false;
  if (!l.pausedAt) { l.pausedAt = Math.max(l.startedAt, Math.min(Date.now(), Math.max(l.savedAt || 0, (out.pts.at(-1)?.[0] || 0) * 1000))); l.cut = true; await D.liveSave(l, []); }
  await setRoute(l.route);
}
async function loadNative() {
  const e = await ask('etat'); let l = await D.liveMeta(); const mine = e.id && (e.qui || 'elan') === baseName(); busyWho = e.id && !mine;
  if (mine && l?.id !== e.id) { // enregistrement sans sortie en cours : soit déjà rangé dans l'historique, soit à rendre à la personne
    if (await D.getTrack(e.id) && (await allWorkouts()).some((w) => w.id === e.id)) { await ask('efface', { id: e.id }); e.id = null; }
    else { l = { id: e.id, act: OUT[e.act] ? e.act : 'other', startedAt: e.debut * 1000, date: new Date(e.debut * 1000).toLocaleDateString('fr-CA'), pausedAt: null, pausedMs: 0, route: null }; await D.liveStart(l); }
  }
  if (l && l.id !== e.id && (await allWorkouts()).some((w) => w.id === l.id)) { await D.liveClear(); return; } // déjà rangée, l'app s'est fermée juste après
  if (!l) return; if (l.pausedAt && e.etat === 'encours') { await ask('pause'); e.etat = 'pause'; }
  out.l = l; g = newMeter(l.act); read = 0; await setRoute(l.route, true); await sync();
  if (e.etat !== 'encours' && !l.pausedAt) { l.pausedAt = Math.max(l.startedAt, (lastRow || l.startedAt / 1000) * 1000); l.cut = e.etat === 'interrompu'; }
  await save(true);
}
// Lit la suite du fichier de l'iPhone, dans l'ordre, une lecture à la fois
let read = 0; let lastRow = 0; let busyWho = false; let reading = Promise.resolve();
export function sync() {
  reading = reading.then(async () => {
    const l = out.l; if (!l) return; const rows = JSON.parse(await ask('lis', { id: l.id, depuis: read })); if (out.l !== l || !rows.length) return; read += rows.length;
    for (const r of rows) { lastRow = Math.max(lastRow, r.t); if (r.k === 'p') take({ lat: r.lat, lon: r.lon, acc: r.acc, alt: r.alt ?? null, altAcc: r.altAcc ?? null, t: r.t }, Math.min(Date.now(), r.t * 1000)); else if (r.e === 'reprise') { g = splitAt(g); out.fix = null; } }
    tell('fix');
  }).catch((e) => console.error(e)); return reading;
}
if (native) hear((what) => { if (!out.l) return; if (what === 'points' || what === 'retour') sync(); if (what === 'refus') onError({ code: 1 }); if (what === 'disque') { out.full = true; tell('state'); } });
async function nativeStart() { // fait démarrer l'enregistreur de l'iPhone ; un refus met la sortie en pause, avec l'explication
  const l = out.l; const { erreur } = await ask('demarre', { id: l.id, act: l.act, qui: baseName() }); if (!erreur) return true;
  l.pausedAt ??= Date.now(); out.status = { refus: 'refus', flou: 'flou' }[erreur] || 'absent'; if (erreur === 'disque') out.full = true; tell('state'); return false;
}

async function setRoute(id, fresh) { out.route = id ? (await D.getRoute(id)) || null : null; out.cum = out.route ? cumul(out.route.pts) : null; out.f = out.route ? { ...newFollow(), ...(out.l?.at && !fresh ? { m: out.l.at, near: true } : {}) } : null; }

// Écrit les points en attente. Un échec garde les points en mémoire et prévient : rien n'est perdu en silence.
function save(force = false) {
  if (!out.l || (!force && Date.now() - lastSave < 4000)) return saving; lastSave = Date.now(); const l = out.l; const pts = wait; wait = []; l.savedAt = Date.now(); if (out.f) l.at = Math.round(out.f.m);
  saving = saving.then(() => (out.l === l ? D.liveSave(l, pts) : null)).then(() => { if (out.full) { out.full = false; tell('state'); } }).catch(() => { wait = [...pts, ...wait]; out.full = true; tell('state'); }); return saving;
}
function onFix(p) {
  const l = out.l; if (!l || l.pausedAt) return; const c = p.coords; const fix = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: c.altitude, altAcc: c.altitudeAccuracy, t: p.timestamp > 1e12 ? p.timestamp / 1000 : Date.now() / 1000 };
  take(fix, Date.now()); tell('fix');
}
function take(fix, at) {
  const l = out.l; if (fix.t * 1000 < l.startedAt - 1000) return; // ancienne position gardée par l'appareil
  const { point, why } = feed(g, fix); out.fix = { ...fix, at }; const now = Date.now() - fix.t * 1000 < 10000; out.status = why === 'faible' ? 'faible' : why === 'attente' ? 'attente' : 'ok';
  if (point) { const a = out.pts.at(-1); out.pts.push(point); if (!native) wait.push(point); if (a && (a[4] === point[4] || point[5])) out.m += meters([a, point]); }
  if (out.route && why !== 'faible' && why !== 'saut') { const was = out.f; out.f = follow(was, out.route.pts, out.cum, fix); if (now && out.f.off !== was.off) tell(out.f.off ? 'off' : 'back'); if (now && out.f.end && !was.end) tell('end'); }
  save();
}
function onError(e) { // 1 : refusée ; 2 : indisponible ; 3 : trop long
  if (e.code === 1) { out.status = 'refus'; stopWatch(); pause(); } else if (out.status !== 'faible') out.status = 'perdu'; tell('state');
}
function stopWatch() { if (wid != null) navigator.geolocation.clearWatch(wid); wid = null; }
export function watch() {
  if (native) { sync(); return; }
  stopWatch(); if (!out.l || out.l.pausedAt) return; if (!navigator.geolocation || !window.isSecureContext) { out.status = 'absent'; pause(); tell('state'); return; }
  out.status = 'attente'; wid = navigator.geolocation.watchPosition(onFix, onError, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
// Signal du moment : une position trop ancienne n'est plus un bon signal
export const signal = () => (out.l?.pausedAt ? 'pause' : out.status === 'ok' && Date.now() - (out.fix?.at || 0) > 12000 ? 'perdu' : out.status);

// Une séance guidée (course, marche) mesurée au GPS est la même sortie : même identifiant. Chaque écran guidé s'inscrit ici.
export const guides = {}; // chemin : { mine(), done(), time(), step(), pause(), resume(), finish(), tick(), stop() }
export const guide = () => (out.l ? Object.values(guides).find((x) => x.mine()?.id === out.l.id) || null : null);
export async function start(act, routeId = null, id = uid()) {
  if (out.l) return; if (busyWho) throw new Error('compte'); const l = { id, act, startedAt: Date.now(), date: today(), pausedAt: null, pausedMs: 0, route: routeId, savedAt: Date.now() };
  await D.liveStart(l); Object.assign(out, { l, pts: [], m: 0, fix: null, status: 'attente', full: false }); wait = []; g = newMeter(act); await setRoute(routeId); read = 0; lastRow = 0;
  if (native) { await nativeStart(); await save(true); } else watch();
}
export function pause() { const l = out.l; if (!l || l.pausedAt) return; l.pausedAt = Date.now(); stopWatch(); if (native) ask('pause').then(sync).then(() => tell('state')); save(true); tell('state'); }
export async function resume() {
  const l = out.l; if (!l?.pausedAt) return; if (native && !(await nativeStart())) return; l.pausedMs += Date.now() - l.pausedAt; l.pausedAt = null; l.cut = false; if (!native) g = splitAt(g || newMeter(l.act, out.pts.at(-1)?.[4] ?? -1)); out.fix = null; watch(); save(true); tell('state');
}
export async function drop() { stopWatch(); await saving; const { id } = out.l; if (native) { await reading; await ask('efface', { id }); } out.l = null; out.pts = []; wait = []; out.m = 0; out.route = null; out.f = null; await D.liveClear(); }
// Terminer enregistre tout de suite : le tracé, puis l'activité dans l'historique commun, avec le même identifiant.
// Un second essai après un échec remplace, sans doublon ; la sortie en cours n'est effacée qu'à la fin.
// `rec` : l'activité préparée par une séance guidée, où la distance a pu être corrigée ; sans tracé utilisable, elle est gardée telle quelle.
export async function finish(rec = null) {
  const l = out.l; if (!l) return null; pause(); let away = null;
  if (native) { await ask('pause'); await sync(); const rows = JSON.parse(await ask('lis', { id: l.id, depuis: 0 })); if (rows.length < read) throw new Error('Enregistrement illisible'); away = awayStats(rows); }
  await saving; const sec = Math.max(1, Math.round(elapsed(l))); const m = Math.round(out.m); const up = ascent(out.pts); const h = holes(out.pts); const r = out.route;
  const drawn = !rec || out.pts.length > 1; if (drawn) await D.putTrack({ id: l.id, act: rec?.activity || l.act, startedAt: l.startedAt, pts: out.pts });
  const track = { gps: true, ...(up ? { up: up.up } : {}), ...(h.n ? { holes: h.n, holeM: Math.round(h.m) } : {}), ...(r ? { route: r.id } : {}), ...(away?.sec >= 60 ? { away } : {}) };
  const w = await addWorkout(rec ? { ...rec, ...(drawn ? { track } : {}) } : { id: l.id, kind: 'activity', activity: l.act, title: r ? r.name : OUT[l.act].name, date: l.date, minutes: Math.max(1, Math.round(sec / 60)), sec, ...(m >= 10 ? { meters: m } : {}), intensity: { run: 2, walk: 1, hike: 2, other: 2 }[l.act], note: '', track });
  if (native) await ask('efface', { id: l.id }).catch((e) => console.error(e)); // seulement maintenant : tout est rangé
  out.l = null; await D.liveClear(); out.pts = []; out.m = 0; wait = []; out.route = null; out.f = null; return w;
}
D.beforeWipe.add(() => (out.l ? drop() : null));
export const busyElsewhere = () => (state.runLive && !state.runLive.done ? ['course', 'Une course guidée est en cours'] : state.walk?.startedAt ? ['marche', 'Une marche guidée est en cours'] : null);

// Départ de l'écran : on écrit tout de suite ce qui attend. Retour : on dit franchement combien de temps a manqué.
document.addEventListener('visibilitychange', () => {
  if (native) { if (out.l && document.visibilityState === 'visible') sync(); return; } // le GPS n'a pas cessé : on relit
  if (!out.l || out.l.pausedAt) { hiddenAt = null; return; }
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); save(true); return; }
  const gone = hiddenAt ? (Date.now() - hiddenAt) / 1000 : 0; hiddenAt = null; if (gone > 20) { watch(); out.gone = gone; tell('gone'); }
});
addEventListener('pagehide', () => { if (out.l) save(true); });
