// Bien-être : check-in rapide et facultatif, tendances, observations prudentes.
import { sleepOf } from '../integrations/health.js';
import { figure } from '../art/figure.js';
import { phrase } from '../core/motivation.js';
import { state, getDay, updateDay, allDays, allWorkouts } from '../core/state.js';
import { today, addDays, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, toast, MOODS, scale, switchInput } from '../core/ui.js';
import { lineChart } from '../core/charts.js';
import { wellbeingInsights, series } from '../core/stats.js';
import { banner, page, sec } from '../core/layout.js';
import { app } from '../app.js';

let date = null; let seen = null; // seen : jour réel du dernier affichage
let range = 14;

const LEVEL5 = [1, 2, 3, 4, 5].map((v) => ({ v, l: String(v) }));
const PHASES = [
  ['', '—'], ['menstruelle', 'Règles'], ['folliculaire', 'Folliculaire'], ['ovulation', 'Ovulation'], ['luteale', 'Lutéale'], ['inconnue', 'Je ne sais pas'],
];

const q = (label, sub, inner) => `<div class="q"><div class="q-h"><h3>${label}</h3>${sub ? `<span class="hint">${sub}</span>` : ''}</div>${inner}</div>`;
const pick = (k, value, items, cls = '') => scale({ name: 'set', value, items, cls }).replaceAll('data-a="set"', `data-a="set" data-k="${k}"`);

export default {
  title: 'Bien-être',
  async render() {
    const t = today();
    if (!date || date > t || seen !== t) date = t; seen = t; // un nouveau jour ramène à aujourd'hui
    const [day, days, workouts] = await Promise.all([getDay(date), allDays(), allWorkouts()]);
    const c = day.checkin || {};
    const from = addDays(t, -range);
    const insights = wellbeingInsights(days, workouts, state.profile);
    const h = (n) => `${String(n).replace('.', ',')} h`;
    const sleep = sleepOf(day) ?? state.profile.sleepGoalHours ?? 7;
    const chart = (title, k, color) => sec(title, lineChart(series(days, k, from), { color, unit: '/5', yMin: 1, yMax: 5, decimals: 0, label: title }));
    return page(banner({ tone: 'dusk', title: 'Bien-être', sub: c.mood ? `${date === t ? 'Aujourd’hui' : 'Ce jour-là'}, humeur ${MOODS[c.mood - 1].l.toLowerCase()}.` : 'Note ce que tu veux, laisse le reste.', art: figure(!c.mood || c.mood === 3 ? '@zen' : c.mood > 3 ? '@salut' : '@the', { live: true, box: '34 14 132 128', mood: c.mood && c.mood < 3 ? 'doux' : undefined }) }), `
      <div class="cols"><div><section class="sec">
        <div class="daynav"><button class="icon-btn" data-a="shift" data-d="-1" aria-label="Jour précédent">${icon('left')}</button>
          <h2>${date === t ? 'Aujourd’hui' : esc(longDate(date))}</h2>
          <button class="icon-btn" data-a="shift" data-d="1" aria-label="Jour suivant" ${date >= t ? 'disabled' : ''}>${icon('right')}</button></div>
        ${q('Humeur', '', pick('mood', c.mood, MOODS))}
        ${c.mood && c.mood <= 2 ? `<div class="q">${phrase('rythme', 'Une journée difficile a le droit d’être une journée difficile.')}</div>` : ''}
        ${q('Énergie', 'de à plat à en forme', pick('energy', c.energy, LEVEL5, 'num'))}
        ${q('Motivation', 'de faible à forte', pick('motivation', c.motivation, LEVEL5, 'num'))}
        ${q('Stress', 'de calme à tendu', pick('stress', c.stress, LEVEL5, 'num'))}
        ${q('Sommeil', '', `<div class="row between"><b class="h1 num" id="sleep-val" style="font-weight:500">${h(sleep)}</b><span class="hint">Objectif ${h(state.profile.sleepGoalHours)}${c.sleepHours == null ? (day.health?.sleepHours != null ? '<br>Depuis Santé' : '<br>Pas encore noté') : ''}</span></div>
          <input type="range" min="3" max="12" step="0.5" value="${sleep}" data-c="sleep" data-live aria-label="Heures de sommeil">
          <div style="margin-top:12px">${pick('sleepQuality', c.sleepQuality, [{ v: 1, l: 'Mauvais' }, { v: 2, l: 'Bof' }, { v: 3, l: 'Correct' }, { v: 4, l: 'Bon' }].map((x) => ({ ...x, e: ' ' })), 'words')}</div>`)}
        ${q('Eau', '', `<div class="row between"><span>${day.water || 0} sur ${state.profile.waterGoalGlasses} verres<br><span class="subtle">de ${state.settings.glassMl} ml</span></span><div class="stepper">
          <button data-a="water" data-d="-1" aria-label="Retirer un verre">${icon('minus')}</button><button data-a="water" data-d="1" aria-label="Ajouter un verre">${icon('plus')}</button></div></div>`)}
        ${q('Cycle', '', `<div class="row between" style="margin-bottom:16px"><span>Règles aujourd’hui<br><span class="subtle">Ton suivi principal reste dans ${esc(state.profile.cycleApp || 'ton app de cycle')}.</span></span>${switchInput('period', !!c.period, 'Règles aujourd’hui')}</div>
          <div class="field" style="margin:0"><label for="phase">Phase, si tu la connais</label><select id="phase" class="input" data-c="phase">${PHASES.map(([v, l]) => `<option value="${v}" ${c.phase === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`)}
        ${q('Un mot sur ta journée', '', `<textarea id="note" class="input" data-c="note" aria-label="Un mot sur ta journée" placeholder="Facultatif, juste pour toi">${esc(c.note || '')}</textarea>`)}
      </section></div>
      <div><section class="sec"><div class="sec-h" style="align-items:center;margin:0"><h2>Tendances</h2><div class="segmented" style="width:168px">${[14, 30].map((r) => `<button data-a="range" data-v="${r}" aria-pressed="${range === r}">${r} jours</button>`).join('')}</div></div></section>
        <div class="trends">${chart('Humeur', 'mood', 'var(--coral)')}${chart('Énergie', 'energy', 'var(--apricot)')}${chart('Stress', 'stress', 'var(--dusk)')}</div>
        ${sec('Ce que montrent tes notes', `${insights.length ? insights.map((i) => `<div class="insight"><span class="thumb ${i.color}">${icon(i.icon)}</span><p>${esc(i.text)}</p></div>`).join('') : '<p class="empty">Après une semaine de notes environ, tu verras ici les liens entre ton sommeil, ton énergie, ton humeur et tes séances.</p>'}
          <p class="hint" style="margin:10px 0 0">Ce sont des observations sur tes saisies, pas des conclusions médicales. Si quelque chose t’inquiète, parles-en à un professionnel de santé.</p>`)}</div></div>`);
  },
  actions: {
    shift(el) { date = addDays(date, Number(el.dataset.d)); if (date > today()) date = today(); app.refresh(); },
    range(el) { range = Number(el.dataset.v); app.refresh(); },
    async set(el) {
      const k = el.dataset.k; const v = Number(el.dataset.v);
      await updateDay(date, (x) => {
        const c = { ...(x.checkin || {}) };
        c[k] = c[k] === v ? null : v; // re-toucher = effacer
        c.at = Date.now();
        x.checkin = c;
      });
      app.refresh();
    },
    async water(el) {
      await updateDay(date, (x) => { x.water = Math.max(0, (x.water || 0) + Number(el.dataset.d)); });
      app.refresh();
    },
  },
  changes: {
    async sleep(el, ev) {
      const v = Number(el.value);
      const lab = document.getElementById('sleep-val'); if (lab) lab.textContent = `${String(v).replace('.', ',')} h`;
      if (ev.type !== 'change') return;
      await updateDay(date, (x) => { x.checkin = { ...(x.checkin || {}), sleepHours: v, at: Date.now() }; });
      toast('Sommeil noté', 'moon');
    },
    async period(el) { await updateDay(date, (x) => { x.checkin = { ...(x.checkin || {}), period: el.checked, at: Date.now() }; }); },
    async phase(el) { await updateDay(date, (x) => { x.checkin = { ...(x.checkin || {}), phase: el.value, at: Date.now() }; }); toast('Noté'); },
    async note(el) { await updateDay(date, (x) => { x.checkin = { ...(x.checkin || {}), note: el.value, at: Date.now() }; }); toast('Note enregistrée'); },
  },
};
