// Onglet Poids de Progrès : départ, objectif, pesées au rythme voulu.
// Une pesée est rangée avec les mensurations ({ date, weight }).
import { empty } from '../art/blank.js';
import { state, saveProfile, addMeasurement, deleteMeasurement } from '../core/state.js';
import { today, shortDate, longDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { sec } from '../core/layout.js';
import { esc, toast, openSheet, confirmSheet, fmtNum } from '../core/ui.js';
import { lineChart } from '../core/charts.js';
import { app } from '../app.js';

const TAPE = ['waist', 'belly', 'hips', 'arm', 'thigh', 'chest'];
export const hasTape = (m) => TAPE.some((k) => m[k] != null);
const kg = (n) => `${fmtNum(n, 1)} kg`;
const parseKg = (v) => { const n = Number(String(v).trim().replace(',', '.')); return Number.isFinite(n) && n >= 25 && n <= 350 ? Math.round(n * 10) / 10 : null; };
const input = (id, label, v, hint = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" class="input" inputmode="decimal" autocomplete="off" value="${v == null ? '' : String(v).replace('.', ',')}" placeholder="Ex. 64,5">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;

let list = [];

export function weightView(measurements) {
  list = measurements.filter((m) => m.weight != null && m.weight !== '');
  const p = state.profile; const goal = p.weightGoalKg;
  const start = p.weightKg ?? (list[0] && Number(list[0].weight));
  const pts = list.map((m) => ({ x: m.date, y: Number(m.weight) }));
  if (p.weightKg != null && p.weightStartDate && (!pts.length || p.weightStartDate < pts[0].x)) pts.unshift({ x: p.weightStartDate, y: p.weightKg });
  const now = pts.length ? pts[pts.length - 1].y : null;
  if (start == null && !list.length) {
    return `<div class="narrow">${sec('Ton point de départ', `<p class="muted">Note ton poids d’aujourd’hui et, si tu veux, celui que tu vises. Tu te pèseras ensuite quand tu en as envie.</p>
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="weightSetup">${icon('scale')} Commencer</button>`)}</div>`;
  }
  const delta = now != null && start != null ? now - start : null;
  const left = goal != null && now != null ? Math.abs(goal - now) : null;
  const reached = goal != null && now != null && start != null && (goal <= start ? now <= goal : now >= goal);
  const line = delta == null ? 'Ajoute une première pesée pour démarrer la courbe.'
    : `${Math.abs(delta) < 0.05 ? 'Stable depuis le départ' : `${delta > 0 ? '+' : '−'}${kg(Math.abs(delta))} depuis le départ`}${goal == null ? '.' : reached ? ', objectif atteint.' : `, ${kg(left)} avant ton objectif.`}`;
  return `<div class="split"><div>${sec('Où j’en suis', `<div class="facts" style="margin:0 0 var(--sp-3)">
        <div><b>${start == null ? '—' : fmtNum(start, 1)}<small> kg</small></b><span>départ</span></div>
        <div><b>${now == null ? '—' : fmtNum(now, 1)}<small> kg</small></b><span>${pts.length && pts[pts.length - 1].x === today() ? 'aujourd’hui' : 'dernière pesée'}</span></div>
        <div><b>${goal == null ? '—' : fmtNum(goal, 1)}<small> kg</small></b><span>objectif</span></div></div>
      <p class="muted" style="margin-bottom:var(--sp-4)">${line}</p>
      ${pts.length ? lineChart(pts, { color: 'var(--coral)', unit: ' kg', label: 'Courbe de poids', goal }) : ''}
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="weighIn">${icon('plus')} Me peser</button>`, { link: '<button class="link" data-a="weightSetup">Modifier</button>' })}</div>
    <div>${sec('Mes pesées', list.length ? `<div class="list">${[...list].reverse().map((m) => `<div class="list-item"><span class="grow"><span class="nm num">${kg(m.weight)}</span><br><span class="subtle">${esc(longDate(m.date))}</span></span>
      <button class="icon-btn ghost" data-a="delWeight" data-id="${m.id}" aria-label="Supprimer la pesée du ${esc(shortDate(m.date))}">${icon('trash')}</button></div>`).join('')}</div>` : empty('Une fois par semaine, par mois, ou quand tu y penses.', { art: 'pierres', row: true }))}
      <p class="hint" style="margin:var(--sp-3) 0 0">Le poids varie d’un jour à l’autre (eau, sel, cycle). C’est la tendance qui compte.</p></div></div>`;
}

export const weightActions = {
  weighIn() {
    const last = list[list.length - 1];
    const s = openSheet({
      title: 'Me peser',
      body: `${input('w-kg', 'Poids (kg)', null, last ? `Dernière pesée : ${kg(last.weight)}, ${esc(shortDate(last.date).replace(/\.$/, ''))}.` : '')}
        <div class="field"><label for="w-date">Date</label><input id="w-date" class="input" type="date" value="${today()}" max="${today()}"></div>
        <button class="btn block" data-a="save">Enregistrer</button>`,
      actions: {
        save: async () => {
          const w = parseKg(document.getElementById('w-kg').value);
          if (w == null) { toast('Indique un poids en kilos', 'info'); return; }
          const date = document.getElementById('w-date').value || today();
          const same = list.find((m) => m.date === date); // une pesée par jour : la nouvelle remplace
          await addMeasurement({ ...(same || {}), date, weight: w });
          s.close(); toast('Poids noté'); app.refresh();
        },
      },
    });
  },
  weightSetup() {
    const p = state.profile;
    const s = openSheet({
      title: 'Départ et objectif',
      body: `${input('w-start', 'Poids de départ (kg)', p.weightKg ?? list[0]?.weight)}
        <div class="field"><label for="w-sdate">Date de départ</label><input id="w-sdate" class="input" type="date" value="${p.weightStartDate || list[0]?.date || today()}" max="${today()}"></div>
        ${input('w-goal', 'Poids visé (kg)', p.weightGoalKg, 'Facultatif. Laisse vide pour suivre sans objectif.')}
        <button class="btn block" data-a="save">Enregistrer</button>`,
      actions: {
        save: async () => {
          const start = parseKg(document.getElementById('w-start').value);
          const raw = document.getElementById('w-goal').value.trim(); const goal = raw ? parseKg(raw) : null;
          if (start == null || (raw && goal == null)) { toast('Vérifie les poids saisis', 'info'); return; }
          const h = Number(p.heightCm) / 100;
          const healthy = h > 1.2 ? 18.5 * h * h : 0;
          if (goal != null && goal < healthy) {
            const change = await confirmSheet({ title: 'Un objectif très bas', message: `Pour ta taille, ${kg(goal)} se situe sous la zone de poids considérée comme saine chez l’adulte (à partir de ${kg(Math.ceil(healthy * 10) / 10)}). Parles-en à un médecin avant de viser ce poids.`, confirm: 'Choisir un autre poids', cancel: 'Garder quand même' });
            if (change) return;
          }
          await saveProfile({ weightKg: start, weightGoalKg: goal, weightStartDate: document.getElementById('w-sdate').value || today() });
          s.close(); toast('Enregistré'); app.refresh();
        },
      },
    });
  },
  async delWeight(el) {
    const m = list.find((x) => x.id === el.dataset.id); if (!m) return;
    if (!(await confirmSheet({ title: 'Supprimer cette pesée ?', message: `${kg(m.weight)}, ${esc(longDate(m.date))}.`, confirm: 'Supprimer', danger: true }))) return;
    if (hasTape(m)) { const { weight, ...rest } = m; await addMeasurement(rest); } else await deleteMeasurement(m.id);
    app.refresh();
  },
};
