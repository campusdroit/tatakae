// Affichage des distances : formulaire d'activité, détail d'une activité, cumuls et records.
// Les calculs sont dans js/core/distance.js ; les activités restent dans l'historique commun.
import { state, allWorkouts, allMeasurements, addWorkout, currentKg, numbersOn } from '../core/state.js';
import { today, shortDate, longDate } from '../core/dates.js';
import { icon, ACT_ICONS } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, confetti, fmtNum } from '../core/ui.js';
import { bandChart } from '../core/charts.js';
import { ACTIVITIES, ACT } from '../data/workouts.js';
import { SPORTS, parseNum, toMeters, rates, checkEntry, perfOf, distText, clock, secOf, totals, distSports, weekly, records, distGains, parseInc, millText, climbOf, withMill } from '../core/distance.js';
import { activityKcal } from '../core/energy.js';
import { RPE } from '../core/run.js';
import { app } from '../app.js';

// Une course sans distance ne donne ni allure, ni kilomètres : on la demande, sans bloquer si elle est inconnue
export const NO_KM = { title: 'Il manque la distance', message: 'Sans elle, cette course ne compte ni dans tes kilomètres, ni dans ton allure. Même approximative, elle est utile.', confirm: 'Enregistrer sans', cancel: 'Ajouter la distance' };

// ---------------- Tapis ----------------
// Mêmes champs pour une activité notée à la main et à la fin d'une séance guidée
export const incField = (value, change) => `<div class="mill-row"><label for="mill-inc">Inclinaison <span class="subtle">(0 à plat)</span></label><span class="row" style="gap:var(--sp-2)"><input id="mill-inc" class="input num" inputmode="decimal" autocomplete="off" data-c="${change}" data-k="inc" data-live value="${esc(value)}" placeholder="0"> %</span></div>`;
export const INC_BAD = 'L’inclinaison n’est pas lisible. Exemple : 6, ou 0 si le tapis est à plat. 40 % au plus.';
export const INC_HINT = 'Si elle a changé, note une moyenne. Se tenir aux barres rend l’effort plus léger que l’estimation.';

// ---------------- Noter ou corriger une activité ----------------
const fresh = () => ({ id: null, base: null, type: 'walk', min: '30', s: '', dist: '', unit: 'km', intensity: 2, note: '', date: today(), mill: false, inc: '' });
let a = fresh();
const num = (v) => String(v).replace('.', ',');
function load(w) {
  const S = SPORTS[w.activity]; const unit = S?.unit || 'km'; const t = Math.round(secOf(w));
  a = { id: w.id, base: w, type: ACT[w.activity] ? w.activity : 'other', min: String(Math.floor(t / 60)), s: t % 60 ? String(t % 60) : '', dist: w.meters ? num(unit === 'm' ? w.meters : w.meters / 1000) : '', unit, intensity: w.intensity || 2, note: w.note || '', date: w.date, mill: !!w.mill, inc: w.mill?.inc ? num(w.mill.inc) : '' };
}
// Lit la saisie : { sec, meters, error }
function read() {
  const m = parseNum(a.min); const s = a.s.trim() === '' || /^0+$/.test(a.s.trim()) ? 0 : parseNum(a.s); const zero = /^0+$/.test(a.min.trim()) || m === null;
  if (Number.isNaN(s) || s >= 60 || (!zero && !(m > 0))) return { error: 'La durée n’est pas lisible. Exemple : 27 min 30 s.' };
  const sec = Math.round((zero ? 0 : m) * 60 + s); if (sec < 60) return { error: 'Indique au moins une minute.' }; if (sec > 24 * 3600) return { error: 'Une activité dure moins de 24 heures.' };
  if (!SPORTS[a.type]) return { sec, meters: null }; const inc = onMill() ? parseInc(a.inc) : null; if (Number.isNaN(inc)) return { sec, error: INC_BAD };
  const d = parseNum(a.dist); if (Number.isNaN(d)) return { sec, error: 'La distance n’est pas lisible. Exemple : 5,2.' };
  const meters = d === null ? null : toMeters(d, a.unit); const error = meters === null ? null : checkEntry(a.type, meters, sec);
  return { sec, meters, error, inc };
}
const onMill = () => a.mill && ['run', 'walk'].includes(a.type);
function outcome() {
  if (!SPORTS[a.type] || (!a.dist.trim() && !(onMill() && a.inc.trim()))) return ''; const r = read(); if (r.error) return `<p class="note coral"><span>${esc(r.error)}</span></p>`;
  if (r.inc && !r.meters) return '<p class="note"><span>Ajoute les kilomètres affichés par le tapis : sans eux, la pente ne peut pas entrer dans l’estimation d’énergie.</span></p>';
  const l = rates(a.type, r.meters, r.sec); return l.length ? `<p class="note sage"><span>${l.map((x, i) => (i ? x : `<b class="num">${x}</b>`)).join(', soit ')} de moyenne.${r.inc ? ` Environ ${climbOf(r.meters, r.inc)} m de montée.` : ''}</span></p>` : '';
}
export function activityForm(id, workouts) {
  if (id === 'tapis') { if (!a.preset) a = { ...fresh(), mill: true, preset: true }; id = null; } else if (a.preset) a = fresh();
  const w = id && workouts.find((x) => x.id === id && x.kind === 'activity'); if (w && a.id !== id) load(w); if (!w && a.id) a = fresh();
  const S = SPORTS[a.type]; const locked = !!(a.base?.run || a.base?.walk);
  return page(banner({ tone: 'peach', back: w ? 'sport/historique' : 'sport', title: w ? 'Corriger l’activité' : a.preset ? 'Sur tapis' : 'Qu’as-tu fait ?', sub: w ? esc(a.base.title) : a.preset ? 'Recopie ce qu’affiche l’appareil.' : 'Une activité compte autant qu’une séance.' }), `<div class="narrow"><section class="sec">
    ${locked ? '' : `<div class="chips wrap">${ACTIVITIES.filter((x) => !a.preset || ['run', 'walk'].includes(x.id)).sort((p, q) => (a.preset ? (q.id === 'walk') - (p.id === 'walk') : 0)).map((x) => `<button class="chip" data-a="actType" data-v="${x.id}" aria-pressed="${a.type === x.id}">${icon(ACT_ICONS[x.id])} ${x.label}</button>`).join('')}</div>`}
    ${['run', 'walk'].includes(a.type) && !a.base?.track && !a.preset ? `<div class="segmented" style="margin-top:var(--sp-4)" role="group" aria-label="Lieu">${[['', 'Dehors'], ['1', 'Sur tapis']].map(([v, l]) => `<button data-a="actMill" data-v="${v}" aria-pressed="${a.mill === !!v}">${l}</button>`).join('')}</div>` : ''}
    <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Durée</h3>
    <div class="dur-row"><button class="icon-btn" data-a="actMin" data-d="-5" aria-label="Moins 5 minutes">${icon('minus')}</button>
      <label><input class="input num" id="act-min" inputmode="numeric" autocomplete="off" data-c="actField" data-k="min" data-live value="${esc(a.min)}" aria-label="Minutes"> min</label>
      ${S ? `<label><input class="input num" id="act-s" inputmode="numeric" autocomplete="off" data-c="actField" data-k="s" data-live value="${esc(a.s)}" placeholder="0" aria-label="Secondes"> s</label>` : ''}
      <button class="icon-btn" data-a="actMin" data-d="5" aria-label="Plus 5 minutes">${icon('plus')}</button></div>
    ${S ? `<h3 style="margin:var(--sp-4) 0 var(--sp-3)"><label for="act-dist">Distance${S.opt && a.type !== 'run' ? ' <span class="subtle">(facultatif)</span>' : ''}</label></h3>
    <div class="qty-row dist-row"><input class="input num" id="act-dist" inputmode="decimal" autocomplete="off" data-c="actField" data-k="dist" data-live value="${esc(a.dist)}" placeholder="${a.unit === 'm' ? 'Ex. 800' : 'Ex. 5,2'}">
      ${a.type === 'swim' ? `<div class="segmented">${['m', 'km'].map((u) => `<button data-a="actUnit" data-v="${u}" aria-pressed="${a.unit === u}">${u}</button>`).join('')}</div>` : '<span>km</span>'}</div>
    ${onMill() ? `${incField(a.inc, 'actField')}<p class="hint" style="margin-top:var(--sp-2)">${INC_HINT}</p>` : ''}
    <div id="act-out" style="margin-top:var(--sp-3)" aria-live="polite">${outcome()}</div>
    ${S.opt || onMill() ? '' : `<p class="hint" style="margin-top:var(--sp-2)">${a.type === 'run' ? 'Elle donne ton allure et fait avancer tes kilomètres. Une montre, une app de carte ou un tour de piste (400 m) suffisent.' : 'Tu ne la connais pas ? Laisse vide, l’activité compte quand même.'}</p>`}` : ''}
    <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Intensité ressentie</h3>
    <div class="segmented">${[[1, 'Douce'], [2, 'Modérée'], [3, 'Soutenue']].map(([v, l]) => `<button data-a="actInt" data-v="${v}" aria-pressed="${a.intensity === v}">${l}</button>`).join('')}</div>
    <div class="field" style="margin-top:var(--sp-4)"><label for="act-date">Date</label><input id="act-date" class="input" type="date" max="${today()}" data-c="actField" data-k="date" value="${a.date}"></div>
    <div class="field"><label for="act-note">Note (facultatif)</label><input id="act-note" class="input" data-c="actField" data-k="note" value="${esc(a.note)}" placeholder="Ex. match avec les copines"></div>
    <button class="btn block" data-a="saveActivity">Enregistrer</button></section></div>`);
}

// ---------------- Détail d'une activité ----------------
const INT = ['', 'Douce', 'Modérée', 'Soutenue']; const FEEL = ['', 'Dur', 'Bien', 'En forme'];
async function detail(id) {
  const [ws, ms] = await Promise.all([allWorkouts(), allMeasurements()]); const w = ws.find((x) => x.id === id); if (!w) return;
  const p = perfOf(w); const k = numbersOn() ? activityKcal(w, currentKg(ms, state.profile).kg) : null; const r = p ? rates(p.act, p.meters, p.sec) : [];
  const rows = [['Durée', clock(secOf(w))], p && [w.run?.test ? 'Distance en 6 minutes' : 'Distance', distText(p.meters, p.act)], ...r.map((x, i) => [i || SPORTS[p.act].rate === 'speed' ? 'Vitesse moyenne' : 'Allure moyenne', x]),
    w.mill && ['Tapis', w.mill.inc ? `incliné à ${num(w.mill.inc)} %` : 'à plat'], w.mill?.inc && w.meters && ['Montée équivalente', `environ ${climbOf(w.meters, w.mill.inc)} m`],
    w.run?.test?.vma && ['VMA estimée', `${fmtNum(w.run.test.vma)} km/h`], w.run?.longest >= 60 && ['Course sans arrêt', clock(w.run.longest)], w.intensity && ['Intensité', INT[w.intensity]], w.rpe && ['Difficulté', `${w.rpe} sur 10, ${RPE[w.rpe].toLowerCase()}`], w.feeling && ['Ressenti', FEEL[w.feeling]],
    w.pain?.length && ['Gêne signalée', w.pain.map((x) => `${x.zone.toLowerCase()} (${x.level})`).join(', ')], k && ['Énergie, en plus du repos', `${k.lo} à ${k.hi} kcal`]].filter(Boolean);
  const s = openSheet({ title: esc(w.title || ACT[w.activity]?.label || 'Activité'), body: `<p class="muted">${esc(longDate(w.date))}</p><div class="kv">${rows.map(([l, v]) => `<div><span>${l}</span><b class="num">${esc(v)}</b></div>`).join('')}</div>
    ${w.note ? `<p class="note" style="margin-top:var(--sp-3)"><span>${esc(w.note)}</span></p>` : ''}${k ? '<p class="hint" style="margin-top:var(--sp-3)">Énergie : une estimation d’après ton poids et l’effort, pas une mesure. Elle est déjà comprise dans tes besoins.</p>' : ''}
    <button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="edit">${icon(w.track ? 'route' : 'edit')} ${w.track ? 'Voir le tracé et corriger' : p || !SPORTS[w.activity] ? 'Corriger' : 'Corriger ou ajouter la distance'}</button>`, actions: { edit: () => { s.close(); a = fresh(); app.go(w.track ? `parcours/sortie/${id}` : `sport/activite/${id}`); } } });
}

// ---------------- Cumuls, évolution, records ----------------
let pick = null;
export function distanceBody(workouts, act) {
  const t = today(); const s = totals(workouts, act, t); const rows = weekly(workouts, act, t); const rec = records(workouts, act); const big = (m) => (act === 'swim' && m < 10000 ? `<b>${fmtNum(m, 0)}<small> m</small></b>` : `<b>${fmtNum(m / 1000, 1)}<small> km</small></b>`);
  return `<div class="facts" style="margin-top:0"><div>${big(s.week)}<span>cette semaine</span></div><div>${big(s.month)}<span>ce mois-ci</span></div><div>${big(s.year)}<span>cette année</span></div></div>
    <h3 class="mini-h">Par semaine</h3>${rows.some((r) => r.y) ? bandChart(rows, { unit: ' km', label: `${SPORTS[act].name}, kilomètres par semaine`, exact: true }) : '<p class="muted">Rien de noté ces dix dernières semaines.</p>'}
    ${rec.length ? `<h3 class="mini-h">Records</h3><div class="kv">${rec.map((r) => `<div><span>${r.label}<br><small>${esc(shortDate(r.date))}</small></span><b class="num">${esc(r.text)}</b></div>`).join('')}</div>` : ''}`;
}
export function distanceSec(workouts) {
  const l = distSports(workouts); if (!l.length) return ''; if (!l.includes(pick)) [pick] = l;
  return sec('Distances', `${l.length > 1 ? `<div class="chips wrap" style="margin-bottom:var(--sp-4)">${l.map((k) => `<button class="chip" data-a="distPick" data-v="${k}" aria-pressed="${k === pick}">${icon(ACT_ICONS[k])} ${SPORTS[k].name}</button>`).join('')}</div>` : `<p class="muted" style="margin-top:0">${SPORTS[pick].name}</p>`}${distanceBody(workouts, pick)}`, { link: pick === 'run' ? '<a class="link" href="#/sport/course/progres">Ma course</a>' : '' });
}

export const distanceActions = {
  actOpen: (el) => detail(el.dataset.id),
  distPick(el) { pick = el.dataset.v; app.refresh(); },
  actType(el) { a.type = el.dataset.v; a.unit = SPORTS[a.type]?.unit || 'km'; app.refresh(); },
  actMill(el) { a.mill = !!el.dataset.v; app.refresh(); },
  actUnit(el) { a.unit = el.dataset.v; app.refresh(); },
  actMin(el) { const n = Math.floor(parseNum(a.min) || 0); a.min = String(Math.max(5, Math.min(1435, n + Number(el.dataset.d)))); app.refresh(); },
  actInt(el) { a.intensity = Number(el.dataset.v); app.refresh(); },
  async saveActivity() {
    const r = read(); if (r.error) { toast(r.error, 'alert'); return; }
    const date = /^\d{4}-\d\d-\d\d$/.test(a.date) && a.date <= today() ? a.date : null; if (!date) { toast('Choisis une date passée ou aujourd’hui.', 'alert'); return; }
    if (a.type === 'run' && !r.meters && !(await confirmSheet(NO_KM))) { document.getElementById('act-dist')?.focus(); return; }
    const mill = onMill(); const twin = !a.id && !mill && (await allWorkouts()).find((x) => x.track && x.date === date && x.activity === a.type);
    if (twin && !(await confirmSheet({ title: 'Déjà enregistrée ?', message: `Une sortie GPS du même type existe ce jour-là : « ${esc(twin.title)} », ${clock(secOf(twin))}. Si c’est la même, inutile de la noter.`, confirm: 'C’est une autre activité', cancel: 'Ne pas l’ajouter' }))) return;
    const b = a.base || {}; const guided = b.run || b.walk; const rec = { ...b, kind: 'activity', activity: a.type, title: guided ? b.title : (mill ? `${a.type === 'run' ? 'Course' : 'Marche'} sur tapis` : ACT[a.type].label) + (a.note ? ` · ${a.note}` : ''), date, minutes: Math.max(1, Math.round(r.sec / 60)), sec: r.sec, meters: r.meters, intensity: a.intensity, note: a.note, mill: { inc: r.inc || 0 } };
    if (!mill) delete rec.mill; if (!r.meters) delete rec.meters; if (!SPORTS[a.type]) delete rec.sec; const before = (await allWorkouts()).filter((x) => x.id !== a.id && x.date <= date);
    const w = await addWorkout(rec); const win = distGains(w, before)[0]; const was = !!a.id; a = fresh();
    if (!was) confetti(); toast(win ? `Record : ${win.text.split(' : ').at(-1)}` : was ? 'Activité corrigée' : 'Activité enregistrée', win ? 'trophy' : 'check'); app.go(was ? 'sport/historique' : 'sport');
  },
};
export const distanceChanges = { actField(el) { a[el.dataset.k] = el.value; const o = document.getElementById('act-out'); if (o && el.dataset.k !== 'note') o.innerHTML = outcome(); } };
