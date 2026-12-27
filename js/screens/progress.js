// Progression : régularité, objectifs, badges, performances, mensurations,
// photos privées avec comparaison mensuelle, habitudes. Poids : voir weight.js.
import { empty } from '../art/blank.js';
import {
  state, allDays, allWorkouts, allMeasurements, addMeasurement, deleteMeasurement,
  allPhotos, addPhoto, deletePhoto, saveHabits, updateDay,
} from '../core/state.js';
import { today, addDays, weekDays, weekStart, dayShort, shortDate, monthKey, monthName, parse, longDate } from '../core/dates.js';
import { icon, habitIcon, HABIT_ICONS } from '../core/icons.js';
import { banner, page, sec, dash, cell, kpis } from '../core/layout.js';
import { forWeek, phrase } from '../core/motivation.js';
import { rise, medal } from '../art/scenes.js';
import { exo } from '../art/figure.js';
import { esc, toast, openSheet, confirmSheet, bar, plural, fmtNum, confetti } from '../core/ui.js';
import { lineChart, curves } from '../core/charts.js';
import { weekSummary, computePoints, levelFor, badges, activeWeeks, series } from '../core/stats.js';
import { EX } from '../data/exercises.js';
import { isCardio } from '../core/training.js';
import { uid } from '../core/db.js';
import { weightView, weightActions, hasTape } from './weight.js';
import { trendsView } from './trends.js';
import { energyActions } from './energy.js';
import { monthView, reportActions } from './report.js';
import { distanceSec, distanceActions } from './distance.js';
import { anyPaused } from '../core/pause.js';
import { coachNow, coachProgress } from '../core/coachday.js';
import { weekView, weekActions } from './week.js';
import { app } from '../app.js';

// Poids, mesures, performances et cycle lus ensemble : la même lecture que « Mon coach »
const coachRead = async () => `<div class="narrow">${sec('Lecture de ton coach', `<ul class="dots">${coachProgress(await coachNow()).map((r) => `<li>${esc(r.t)}</li>`).join('')}</ul><a class="txt-btn" href="#/coach">Mon coach ${icon('right')}</a>`)}</div>`;

let tab = 'vue';
let measureKey = 'waist';
let compare = { pose: 'face', a: null, b: null };
let ctx = {};
const urls = [];

const MEASURES = [
  { k: 'waist', l: 'Tour de taille', u: 'cm' },
  { k: 'belly', l: 'Tour de ventre (nombril)', u: 'cm' },
  { k: 'hips', l: 'Tour de hanches', u: 'cm' },
  { k: 'arm', l: 'Tour de bras', u: 'cm' },
  { k: 'thigh', l: 'Tour de cuisse', u: 'cm' },
  { k: 'chest', l: 'Tour de poitrine', u: 'cm' },
];
const POSES = [{ k: 'face', l: 'Face' }, { k: 'profil', l: 'Profil' }, { k: 'dos', l: 'Dos' }];

function revokeUrls() { while (urls.length) URL.revokeObjectURL(urls.pop()); }
const blobUrl = (b) => { const u = URL.createObjectURL(b); urls.push(u); return u; };

// ---------------- Vue d'ensemble ----------------
function heatmap(days, workouts) {
  const t = today();
  const start = addDays(weekStart(t), -7 * 11); // 12 semaines
  const dayMap = Object.fromEntries(days.map((d) => [d.id, d]));
  const wByDate = {};
  workouts.forEach((w) => { (wByDate[w.date] ||= []).push(w); });
  const cells = []; let rest = false;
  for (let i = 0; i < 84; i++) {
    const k = addDays(start, i);
    const d = dayMap[k]; const ws = wByDate[k] || [];
    let lvl = 0;
    if (d && (d.checkin || (d.water || 0) > 0 || Object.values(d.habits || {}).some(Boolean))) lvl = 1;
    if (ws.length) lvl = ws.some((w) => w.kind !== 'activity' && w.format !== 'mini') ? 3 : 2;
    const off = !lvl && k <= t && anyPaused(['seances', 'activite'], k); if (off) rest = true;
    cells.push(`<i class="l${lvl} ${off ? 'off' : ''} ${k === t ? 'today' : ''} ${k > t ? 'future' : ''}" title="${esc(shortDate(k))}"></i>`);
  }
  return `<div class="reg" role="img" aria-label="Régularité des 12 dernières semaines">${cells.join('')}</div>
    <div class="reg-key"><span style="--k:color-mix(in srgb, var(--coral) 32%, var(--surface))">Suivi rempli</span><span style="--k:color-mix(in srgb, var(--coral) 62%, var(--surface))">Activité ou séance minimale</span><span style="--k:var(--coral)">Séance</span>${rest ? '<span class="k-off">Pause</span>' : ''}</div>`;
}

const ASSISTED = 'assisted-pullup'; // ici la charge est une aide : le record est la plus petite
function performances(workouts) {
  const map = {};
  for (const w of workouts) {
    const rows = w.ex ? w.ex.flatMap((i) => i.sets.map((s) => ({ exId: i.ex, done: i.mode === 'reps' ? s.reps : s.sec, kg: s.kg || 0 }))) : w.results || [];
    for (const r of rows) {
      if (r.skipped || !EX[r.exId]) continue;
      const m = (map[r.exId] ||= { best: 0, kg: 0, count: 0, first: null, last: null });
      m.best = Math.max(m.best, r.done); m.count++; if (r.kg) m.kg = r.exId === ASSISTED ? Math.min(m.kg || Infinity, r.kg) : Math.max(m.kg, r.kg);
      if (!m.first || w.date < m.first.date) m.first = { date: w.date, v: r.done };
      if (!m.last || w.date >= m.last.date) m.last = { date: w.date, v: r.done };
    }
  }
  const top = Object.entries(map).sort((a, b) => b[1].count - a[1].count).slice(0, 6);
  if (!top.length) return empty(`Tes records s’afficheront ici après tes premières séances.`, { art: 'pierres', link: ['sport', 'Choisir une séance'] });
  return `<div class="list">${top.map(([id, m]) => {
    const ex = EX[id]; const cardio = isCardio(ex); const val = (v) => (cardio ? `${fmtNum(v / 60, 1)} min` : `${v}${ex.type === 'time' ? ' s' : ''}`);
    return `<a class="list-item" href="#/sport/exercice/${id}"><span class="thumb fg">${exo(id)}</span>
      <span class="grow"><span class="nm">${esc(ex.name)}</span><br><span class="subtle num">${plural(m.count, 'série', 'séries')}, première à ${val(m.first.v)}</span></span>
      <span style="text-align:right"><span class="h2 num">${m.kg ? `${String(m.kg).replace('.', ',')} kg` : val(m.best)}</span><br><span class="hint">${id === ASSISTED && m.kg ? 'aide la plus légère' : 'record'}</span></span></a>`;
  }).join('')}</div>`;
}

function overview() {
  const { days, workouts, measurements, photos } = ctx;
  const p = state.profile; const sum = weekSummary(today(), { days, workouts, profile: p, goals: state.weeklyGoals }); const g = sum.goals; // ramenés aux jours sans pause
  const minutes = workouts.reduce((s, w) => s + (w.minutes || 0), 0);
  const bs = badges({ days, workouts, measurements, photos, profile: p, goals: state.weeklyGoals });
  const from = addDays(today(), -30);
  const sleep = series(days, 'sleepHours', from); const energy = series(days, 'energy', from);
  const aw = activeWeeks(workouts);
  const won = bs.filter((b) => b.won).length;
  return `${kpis([[workouts.length, '', workouts.length > 1 ? 'séances et activités' : 'séance ou activité'], [aw, '', aw > 1 ? 'semaines actives' : 'semaine active'],
    [minutes >= 120 ? fmtNum(minutes / 60, 1) : minutes, minutes >= 120 ? 'h' : 'min', 'en mouvement'], [won, `sur ${bs.length}`, won > 1 ? 'badges obtenus' : 'badge obtenu']])}
    ${dash(
    cell(6, 6, sec('Objectifs de la semaine', [['sessions', 'Séances ou activités', sum.sessions, 'var(--coral)'], ['checkins', 'Check-ins', sum.checkins, 'var(--sage)'], ['waterDays', 'Jours bien hydratés', sum.waterDays, 'var(--water)']].map(([k, l, v, c]) => `
        <div class="goal" style="--c:${c}"><div class="row between"><span>${l}</span><span class="num">${g[k] == null ? `${v}, en pause` : `${v} sur ${g[k]}`}</span></div>${g[k] == null ? '' : bar(v / g[k])}</div>`).join(''), { link: '<a class="link" href="#/reglages">Ajuster</a>' })),
    cell(6, 6, sec('', phrase(...forWeek(sum.sessions, g.sessions, workouts.length), { who: true }), { cls: 'say' })),
    cell(5, 6, sec('12 dernières semaines', heatmap(days, workouts))),
    cell(7, 6, sec('Records', performances(workouts))),
    cell(12, 12, distanceSec(workouts)),
    cell(12, 12, sec('Sommeil et énergie, 30 jours', curves([['Sommeil', sleep, { color: 'var(--dusk)', unit: ' h', yMin: 3, yMax: 11, label: 'Heures de sommeil' }], ['Énergie', energy, { color: 'var(--apricot)', unit: '/5', yMin: 1, yMax: 5, decimals: 0, label: 'Énergie déclarée' }]]), { link: '<a class="link" href="#/bien-etre">Saisir</a>' })),
    cell(12, 12, sec('Badges', `<div class="badges">${bs.map((b, i) => `<div class="badge ${b.won ? '' : 'off'}">${medal(icon(b.icon), i)}${esc(b.label)}${b.won ? '' : '<span class="sr-only"> (à venir)</span>'}</div>`).join('')}</div>`, { link: `<span class="subtle num">${won} sur ${bs.length}</span>` })),
  )}`;
}

// ---------------- Mensurations ----------------
function measuresView() {
  const ms = ctx.measurements.filter(hasTape);
  const keys = MEASURES;
  const meta = keys.find((m) => m.k === measureKey) || keys[0];
  const pts = ms.filter((m) => m[meta.k] != null && m[meta.k] !== '').map((m) => ({ x: m.date, y: Number(m[meta.k]) }));
  // comparaison mensuelle : dernière mesure de chaque mois
  const byMonth = {};
  ms.forEach((m) => { byMonth[monthKey(m.date)] = m; });
  const months = Object.keys(byMonth).sort();
  const last = months[months.length - 1]; const prev = months[months.length - 2];
  const diff = (k) => {
    if (!last || !prev) return null;
    const a = byMonth[prev][k]; const b = byMonth[last][k];
    if (a == null || b == null || a === '' || b === '') return null;
    return Number(b) - Number(a);
  };
  const short = (m) => { const x = m.l.replace('Tour de ', '').replace(' (nombril)', ''); return x.charAt(0).toUpperCase() + x.slice(1); };
  return `<div class="split"><div><section class="sec">
      <div class="chips wrap" style="margin-bottom:var(--sp-4)">${keys.map((m) => `<button class="chip ${m.k === meta.k ? 'on' : ''}" aria-pressed="${m.k === meta.k}" data-a="mkey" data-v="${m.k}">${short(m)}</button>`).join('')}</div>
      ${lineChart(pts, { color: 'var(--coral)', unit: ' ' + meta.u, label: meta.l })}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="addMeasure">${icon('plus')} Nouvelles mesures</button>
      <p class="note" style="margin-top:var(--sp-4)"><span>Une fois par mois suffit, le matin, toujours au même endroit. Quelques millimètres d’écart sont normaux.</span></p></section></div>
    <div>${prev ? sec(`${esc(monthName(last))} et ${esc(monthName(prev).split(' ')[0].toLowerCase())}`, `<div class="list">${keys.map((m) => { const d = diff(m.k); if (d == null) return ''; return `<div class="list-item"><span class="grow">${m.l}</span><b class="num">${d === 0 ? 'stable' : (d > 0 ? '+' : '−') + fmtNum(Math.abs(d), 1) + ' ' + m.u}</b></div>`; }).join('')}</div>
      <p class="hint" style="margin:var(--sp-2) 0 0">Une évolution se lit sur plusieurs mois. Le muscle qui se développe peut aussi faire bouger certains chiffres.</p>`) : ''}
    ${sec('Relevés', ms.length ? `<div class="list">${[...ms].reverse().map((m) => `<div class="list-item"><div class="grow"><div class="nm">${esc(longDate(m.date))}</div>
      <div class="subtle">${keys.filter((k) => m[k.k] != null && m[k.k] !== '').map((k) => `${short(k)} ${fmtNum(m[k.k])} ${k.u}`).join(', ') || '—'}</div></div>
      <button class="icon-btn ghost" data-a="delMeasure" data-id="${m.id}" aria-label="Supprimer">${icon('trash')}</button></div>`).join('')}</div>` : empty('Aucune mesure pour l’instant.', { art: 'pierres' }))}</div></div>`;
}

function measureSheet() {
  const keys = MEASURES;
  const s = openSheet({
    title: 'Nouvelles mesures',
    body: `<div class="field"><label for="m-date">Date</label><input id="m-date" class="input" type="date" value="${today()}"></div>
      ${keys.map((m) => `<div class="field"><label for="m-${m.k}">${m.l} (${m.u})</label>
        <input id="m-${m.k}" class="input" type="text" inputmode="decimal" autocomplete="off" placeholder="Facultatif"></div>`).join('')}
      <button class="btn block" data-a="save">${icon('check')} Enregistrer</button>`,
    actions: {
      save: async () => {
        const rec = { date: document.getElementById('m-date').value || today() };
        let any = false;
        keys.forEach((m) => {
          const v = document.getElementById('m-' + m.k).value;
          const n = Number(String(v).trim().replace(',', '.'));
          if (v.trim() !== '' && Number.isFinite(n) && n > 0) { rec[m.k] = n; any = true; }
        });
        if (!any) { toast('Renseigne au moins une mesure', 'info'); return; }
        await addMeasurement(rec); s.close(); toast('Mesures enregistrées'); app.refresh();
      },
    },
  });
}

// ---------------- Photos ----------------
async function resizeImage(file, max = 1400) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.86));
}

function photosView() {
  revokeUrls();
  const ps = ctx.photos;
  const months = [...new Set(ps.map((p) => monthKey(p.date)))].sort();
  if (!compare.a || !months.includes(compare.a)) compare.a = months[0] || null;
  if (!compare.b || !months.includes(compare.b)) compare.b = months[months.length - 1] || null;
  const pickPhoto = (m) => ps.filter((p) => monthKey(p.date) === m && p.pose === compare.pose).slice(-1)[0];
  const fig = (m) => {
    const p = m && pickPhoto(m);
    return `<figure><div class="ph">${p ? `<img src="${blobUrl(p.blob)}" alt="Photo ${esc(compare.pose)} ${esc(monthName(m))}">` : 'Pas de photo pour cette pose ce mois-ci'}</div>
      <figcaption>${m ? esc(monthName(m)) : '—'}</figcaption></figure>`;
  };
  return `<div class="split"><section class="sec">
      <h3 style="margin-bottom:var(--sp-3)">Pose</h3>
      <div class="segmented" style="margin-bottom:var(--sp-3)">${POSES.map((p) => `<button data-a="pose" data-v="${p.k}" aria-pressed="${compare.pose === p.k}">${p.l}</button>`).join('')}</div>
      <label class="btn block" style="cursor:pointer">${icon('camera')} Ajouter une photo<input type="file" accept="image/*" data-c="photo" class="sr-only"></label>
      <p class="note sage" style="margin-top:var(--sp-4)">${icon('lock')}<span><b>Photos privées.</b> Elles restent sur cet appareil, ne sont jamais envoyées et n’apparaissent pas dans ta pellicule.</span></p>
      <p class="hint" style="margin:var(--sp-3) 0 0">Même lumière, même tenue, même endroit : la comparaison sera plus juste.</p></section>
    <div>${months.length ? sec('Comparer', `<div class="input-row" style="margin-bottom:var(--sp-3)">
        <select class="input" data-c="cmpA" aria-label="Premier mois">${months.map((m) => `<option value="${m}" ${m === compare.a ? 'selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select>
        <select class="input" data-c="cmpB" aria-label="Second mois">${months.map((m) => `<option value="${m}" ${m === compare.b ? 'selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select></div>
      <div class="compare">${fig(compare.a)}${fig(compare.b)}</div>`, { link: `<span class="subtle">${esc(POSES.find((p) => p.k === compare.pose).l)}</span>` }) : ''}
    ${sec('Toutes mes photos', ps.length ? `<div class="photo-grid">${[...ps].reverse().map((p) => `<button class="ph" data-a="viewPhoto" data-id="${p.id}" aria-label="Voir la photo du ${esc(shortDate(p.date))}"><img src="${blobUrl(p.blob)}" alt=""><span>${esc(shortDate(p.date))}</span></button>`).join('')}</div>` : empty('Une photo par mois suffit pour comparer.', { art: 'cadre' }))}</div></div>`;
}

// ---------------- Habitudes ----------------
function habitsView() {
  const days = weekDays(today());
  const dayMap = Object.fromEntries(ctx.days.map((d) => [d.id, d]));
  const active = state.habits.filter((h) => h.active);
  return `<div class="split">${sec('Cette semaine', `<table class="hab-table"><thead><tr><th></th>${days.map((d) => `<th scope="col">${dayShort(d).slice(0, 2)}</th>`).join('')}</tr></thead>
      <tbody>${active.map((h) => `<tr><td title="${esc(h.label)}">${habitIcon(h)}<span class="sr-only">${esc(h.label)}</span></td>
        ${days.map((d) => { const on = dayMap[d]?.habits?.[h.id]; const future = d > today(); return `<td><button class="check ${on ? 'on' : ''}" ${future ? 'disabled' : ''} data-a="tickHabit" data-h="${esc(h.id)}" data-d="${d}" aria-pressed="${!!on}" aria-label="${esc(h.label)} ${esc(shortDate(d))}">${icon('check')}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table>
      <p class="hint" style="margin:var(--sp-3) 0 0">Tu peux cocher un jour passé.</p>`)}
    ${sec('Mes habitudes', `<div class="list">${state.habits.map((h) => `<div class="list-item"><span class="thumb sage">${habitIcon(h)}</span><span class="grow nm">${esc(h.label)}</span>
      <label class="switch"><input type="checkbox" data-c="habitActive" data-id="${esc(h.id)}" ${h.active ? 'checked' : ''} aria-label="Activer ${esc(h.label)}"><span></span></label>
      <button class="icon-btn ghost" data-a="delHabit" data-id="${esc(h.id)}" aria-label="Supprimer">${icon('trash')}</button></div>`).join('')}</div>
      <h3 style="margin:var(--sp-4) 0 var(--sp-3)">Nouvelle habitude</h3>
      <div class="picks" role="radiogroup" aria-label="Icône">${HABIT_ICONS.map((n, i) => `<label><input type="radio" name="h-icon" value="${n}" ${i ? '' : 'checked'} aria-label="${n}"><span>${icon(n)}</span></label>`).join('')}</div>
      <div class="row"><input id="h-label" class="input grow" placeholder="Ex. lire dix pages" aria-label="Nom de l’habitude"><button class="icon-btn solid" data-a="addHabit" aria-label="Ajouter">${icon('plus')}</button></div>`)}</div>`;
}

export default {
  title: 'Progrès',
  async render(params, query) {
    if (params[0]) tab = params[0];
    const [days, workouts, measurements, photos] = await Promise.all([allDays(), allWorkouts(), allMeasurements(), allPhotos()]);
    ctx = { days, workouts, measurements, photos };
    const track = state.settings.trackWeight;
    if (tab === 'poids' && !track) tab = 'vue';
    const tabs = [['vue', 'Aperçu'], ['semaine', 'Bilan de la semaine'], ['bilan', 'Bilan du mois'], ['tendances', 'Tendances'], ...(track ? [['poids', 'Poids']] : []), ['mesures', 'Mesures'], ['photos', 'Photos'], ['habitudes', 'Habitudes']];
    const body = tab === 'semaine' ? weekView(ctx, query) : tab === 'bilan' ? monthView(ctx, query) : tab === 'tendances' ? trendsView(ctx) : tab === 'poids' ? weightView(measurements) + await coachRead() : tab === 'mesures' ? measuresView() : tab === 'photos' ? photosView() : tab === 'habitudes' ? habitsView() : overview();
    const level = levelFor(computePoints({ days, workouts, measurements, photos, profile: state.profile }));
    // L'étape se lit sur l'aperçu ; les autres vues portent leur nom et vont droit au contenu
    return page(tab !== 'vue' ? banner({ tone: 'butter', over: 'Progrès', title: tabs.find(([k]) => k === tab)?.[1] || 'Progrès' }) : banner({ tone: 'butter', title: 'Progrès', art: rise(level.index),
      sub: `Étape ${level.index + 1} sur 7 : ${level.name.toLowerCase()}.`,
      extra: `<div style="max-width:240px;margin-top:var(--sp-4);--c:var(--coral)">${bar(level.progress)}<p class="small" style="margin:var(--sp-2) 0 0">${level.next ? `${level.toNext} points avant ${level.next.name.toLowerCase()}. Ils restent acquis, même après une pause.` : 'La dernière étape est atteinte.'}</p></div>` }), `
      <div class="tabs" role="tablist" style="margin-top:var(--sp-2)">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" data-a="tab" data-v="${k}">${l}</button>`).join('')}</div>
      ${body}`);
  },
  unmount() { revokeUrls(); },
  actions: {
    ...weightActions, ...weekActions, ...reportActions, distPick: distanceActions.distPick, nReview: energyActions.nReview,
    tab(el) { tab = el.dataset.v; history.replaceState(null, '', `#/progres/${tab}`); app.refresh(); }, // l'adresse suit, sinon l'onglet ouvert par un lien revenait toujours
    mkey(el) { measureKey = el.dataset.v; app.refresh(); },
    addMeasure() { measureSheet(); },
    async delMeasure(el) {
      if (!(await confirmSheet({ title: 'Supprimer ces mesures ?', message: 'Elles seront retirées de ton historique.', confirm: 'Supprimer', danger: true }))) return;
      const m = ctx.measurements.find((x) => x.id === el.dataset.id);
      if (m?.weight != null) await addMeasurement({ id: m.id, date: m.date, weight: m.weight }); // garde la pesée du même jour
      else await deleteMeasurement(el.dataset.id);
      app.refresh();
    },
    pose(el) { compare.pose = el.dataset.v; app.refresh(); },
    viewPhoto(el) {
      const p = ctx.photos.find((x) => x.id === el.dataset.id); if (!p) return;
      const url = URL.createObjectURL(p.blob);
      const s = openSheet({
        title: `${esc(longDate(p.date))}`,
        body: `<img src="${url}" alt="" style="border-radius:var(--r-l);width:100%;display:block;margin-bottom:var(--sp-3)"><p class="subtle">Pose : ${esc(POSES.find((x) => x.k === p.pose)?.l || p.pose)}</p>
          <button class="btn danger block" data-a="del">${icon('trash')} Supprimer cette photo</button>`,
        onClose: () => URL.revokeObjectURL(url),
        actions: {
          del: async () => {
            if (!(await confirmSheet({ title: 'Supprimer la photo ?', message: 'Elle sera définitivement supprimée de cet appareil.', confirm: 'Supprimer', danger: true }))) return;
            await deletePhoto(p.id); s.close(); app.refresh();
          },
        },
      });
    },
    async tickHabit(el) {
      const { h, d } = el.dataset;
      await updateDay(d, (x) => { x.habits = { ...(x.habits || {}), [h]: !x.habits?.[h] }; });
      app.refresh();
    },
    async addHabit() {
      const label = document.getElementById('h-label').value.trim(); if (!label) return;
      const ico = document.querySelector('[name="h-icon"]:checked')?.value || 'star';
      await saveHabits([...state.habits, { id: uid(), label, icon: ico, emoji: '⭐', active: true }]);
      toast('Habitude ajoutée'); app.refresh();
    },
    async delHabit(el) {
      if (!(await confirmSheet({ title: 'Retirer cette habitude ?', message: 'Les jours déjà cochés restent dans ton historique.', confirm: 'Retirer' }))) return;
      await saveHabits(state.habits.filter((h) => h.id !== el.dataset.id)); app.refresh();
    },
  },
  changes: {
    async photo(el) {
      const file = el.files?.[0]; if (!file) return;
      toast('Enregistrement…', 'camera');
      const blob = await resizeImage(file);
      const first = !ctx.photos.length;
      await addPhoto({ date: today(), pose: compare.pose, blob });
      if (first) confetti();
      toast('Photo enregistrée en privé');
      app.refresh();
    },
    cmpA(el) { compare.a = el.value; app.refresh(); },
    cmpB(el) { compare.b = el.value; app.refresh(); },
    async habitActive(el) {
      await saveHabits(state.habits.map((h) => (h.id === el.dataset.id ? { ...h, active: el.checked } : h)));
    },
  },
};
