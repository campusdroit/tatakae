// GPS d'une séance guidée (course ou marche) : la même sortie que dans « Mes parcours », avec le même identifiant que la séance.
// Une seule position écoutée, un seul enregistrement dans l'historique, et le tracé rangé avec les autres (js/core/outing.js).
// Séance x : { id, pausedAt, gps: { m, marks, late, gap, off }, route }. `off` : GPS refusé ou absent, la séance continue sans lui.
import { addWorkout } from '../core/state.js';
import * as O from '../core/outing.js';
import { canLocate } from '../core/gps.js';
import { native } from '../core/native.js';
import { allRoutes } from '../core/trackdb.js';
import { distText, parseInc } from '../core/distance.js';
import { incField, INC_BAD, INC_HINT } from './distance.js';
import { icon } from '../core/icons.js';
import { esc, openSheet, switchInput, toast } from '../core/ui.js';
import { beep } from '../core/device.js';

const { out } = O; const BAD = ['refus', 'flou', 'absent'];
export const linked = (x) => !!x?.id && out.l?.id === x.id;
export const other = (x) => !!out.l && !linked(x); // une sortie libre est déjà en cours
export const gpsMeters = (x) => (linked(x) ? Math.max(out.m, x.gps?.off ? x.gps.m : 0) : x?.gps?.m || 0);

// ---------------- Avant de partir ----------------
export const GPS_TEXT = 'Distance, allure et tracé. Tes positions restent sur cet appareil.';
export function gpsSetup(x, on, name) {
  if (other(x)) return `<p class="note coral" style="margin-top:var(--sp-4);text-align:left"><span>Une sortie GPS est déjà en cours. Termine-la d’abord, pour ne pas compter deux fois. <a class="link" href="#/sortie">L’ouvrir</a></span></p>`;
  if (!canLocate) return ''; const r = x.route;
  return `<div class="gps-set"><div class="row between walk-set"><span>Suivre avec le GPS<br><span class="subtle">${GPS_TEXT}</span></span>${switchInput(name, on, 'Suivre la séance avec le GPS')}</div>${on ? `<button class="row between walk-set" data-a="gRoute"><span>${r ? esc(r.name) : 'Suivre un de mes parcours'}<br><span class="subtle">${r ? distText(r.meters, 'walk') : 'Facultatif'}</span></span>${icon('right', 'chev')}</button>` : ''}</div>`;
}
export const lockHint = (on) => (on && native ? 'Tu peux verrouiller l’écran : la distance et le tracé continuent, mais les signaux de changement d’étape ne sont pas émis.' : `Garde l’écran allumé : téléphone verrouillé, le temps reste juste mais les signaux ne sont pas émis${on ? ' et le GPS s’arrête' : ''}.`);
export async function pickRoute(x, target, save) {
  const list = (await allRoutes().catch(() => [])).sort((a, b) => (target ? Math.abs(a.meters - target) - Math.abs(b.meters - target) : 0));
  const set = async (r) => { x.route = r ? { id: r.id, name: r.name, meters: r.meters } : null; s.close(); await save(); };
  const s = openSheet({ title: 'Quel parcours ?', body: list.length ? `${target ? `<p class="muted">La séance fait environ ${distText(Math.round(target / 100) * 100, 'walk')}. Les plus proches d’abord.</p>` : ''}<div class="list">${list.map((r) => `<button class="list-item" data-a="r" data-v="${esc(r.id)}"><span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${distText(r.meters, 'walk')}</span></span>${x.route?.id === r.id ? icon('check') : ''}</button>`).join('')}</div>${x.route ? '<button class="txt-btn" data-a="none">Sans parcours</button>' : ''}` : '<p class="muted">Tu n’as pas encore de parcours. Dessine-le sur la carte, il s’affichera ici.</p><button class="btn block" data-a="make">Créer un parcours</button>',
    actions: { r: (el) => set(list.find((r) => r.id === el.dataset.v)), none: () => set(null), make: () => { s.close(); location.hash = '#/parcours/creer'; } } });
}

// ---------------- Pendant ----------------
export async function begin(x, act) {
  x.gps = { m: 0, marks: { 0: 0 } };
  try { await O.start(act, x.route?.id || null, x.id); } catch (e) { console.error(e); await lose(x); return; }
  if (out.l?.pausedAt && BAD.includes(out.status)) await lose(x);
}
async function lose(x) { // la séance continue ; ce qui est déjà tracé est gardé
  if (!x.gps || x.gps.off) return; x.gps.m = Math.max(x.gps.m || 0, gpsMeters(x)); x.gps.off = true; x.gps.gap = true; if (linked(x) && out.pts.length < 2) await O.drop();
  toast('GPS indisponible : la séance continue, tu noteras la distance à la fin', 'info');
}
export const settle = () => (native ? O.sync() : null); // iPhone : lit les dernières positions avant de compter
export const holdGps = (x) => { if (linked(x) && !out.l.pausedAt) O.pause(); };
export const goGps = async (x) => { if (linked(x) && out.l.pausedAt && !x.gps?.off) await O.resume(); };
export async function rejoin(x) { if (linked(x) && x.startedAt && !x.pausedAt && !x.done && !x.gps?.off && out.l.pausedAt) { x.gps.gap = true; await goGps(x); } } // app fermée puis rouverte pendant la séance
export const listen = (get, redraw) => O.onOuting(async (what) => {
  const x = get(); if (!linked(x)) return;
  if (what === 'state' && out.l.pausedAt && !x.pausedAt && !x.done && BAD.includes(out.status)) { await lose(x); redraw(); }
  if (what === 'gone') { x.gps.gap = true; toast('Écran quitté : le GPS s’est arrêté pendant ce temps', 'info'); }
  if (what === 'off') { beep(440, 260); toast('Tu t’éloignes du parcours : regarde la carte', 'route'); } if (what === 'back') toast('Tu es de nouveau sur le parcours'); if (what === 'end') toast('Tu es au bout du parcours', 'route');
});
export const deafen = () => O.onOuting(() => {});
export const signalText = (x) => { if (!x.gps) return ''; if (x.gps.off) return 'GPS indisponible, note la distance à la fin'; const s = O.signal(); return gpsMeters(x) < 10 && !x.pausedAt ? 'Recherche du signal GPS…' : `${distText(Math.round(gpsMeters(x) / 10) * 10, 'run')}${s === 'faible' || s === 'perdu' ? ', signal faible' : ''}`; };
export const mapBtn = (x) => (linked(x) ? `<a class="btn small secondary" href="#/sortie">${icon('route')} Carte</a>` : '');

// ---------------- Sur tapis ----------------
// Fin de séance sans GPS : la même séance faite sur un tapis, avec sa pente
export const millEnd = (x, sw, change) => (linked(x) || x.gps?.m >= 100 ? '' : `<div class="row between walk-set" style="text-align:left"><span>Faite sur tapis<br><span class="subtle">Note les km affichés par l’appareil</span></span>${switchInput(sw, !!x.mill, 'Séance faite sur tapis')}</div>${x.mill ? `${incField(x.inc || '', change)}<p class="hint" style="margin:var(--sp-2) 0 var(--sp-3);text-align:left">${INC_HINT}</p>` : ''}`);
export const readMill = (x) => { if (!x.mill) return {}; const inc = parseInc(x.inc); return Number.isNaN(inc) ? { error: INC_BAD } : { mill: { inc } }; };

// ---------------- Fin ----------------
// Le tracé et la séance deviennent une seule activité ; sans GPS, l'activité seule
export const store = async (x, rec, past) => { if (linked(x)) return O.finish(rec); const old = past.find((w) => w.id === rec.id); return addWorkout({ ...rec, ...(old?.track ? { track: old.track } : {}) }); };
export const discard = async (x) => { if (linked(x)) await O.drop(); };
export const kmText = (m) => String(Math.round(m / 10) / 100).replace('.', ',');
