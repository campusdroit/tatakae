// Interface du coach (feuille de discussion). Rien n'est envoyé automatiquement :
// une réponse n'est produite que lorsque tu poses une question.
import { load } from '../core/body.js';
import { sleepOf } from '../integrations/health.js';
import { state, allDays, allWorkouts, allPlans, allMeasurements, getDay, getWeekPlan } from '../core/state.js';
import { today, addDays } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { esc, openSheet } from '../core/ui.js';
import { weekSummary, plannedWorkout, daysAway } from '../core/stats.js';
import { awake } from '../core/meals.js';
import { activeInjuries } from '../data/injuries.js';
import { activeProvider } from './providers.js';
import { QUICK_QUESTIONS } from './engine.js';
import { coachNow } from '../core/coachday.js';

const memory = {}; // sujet de la question précédente (« et demain ? »)
const history = []; // conversation de la session (non sauvegardée)

// Résumé des données utiles au coach. Pour une future IA, c'est CE résumé
// (sans prénom ni texte libre) qui serait envoyé — jamais la base complète.
export async function buildContext() {
  const t = today();
  const [days, workouts, day, plan] = await Promise.all([allDays(), allWorkouts(), getDay(t), getWeekPlan(t)]);
  const recent = days.filter((d) => d.id >= addDays(t, -14) && d.checkin);
  const avg = (k) => { const v = recent.map((d) => k === 'sleepHours' ? sleepOf(d) : d.checkin[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const p = state.profile;
  return {
    profile: { age: p.age, goals: p.goals, priorities: p.priorities, injuries: activeInjuries(p.injuries).map(({ zone, level }) => ({ zone, level })), equipment: p.equipment, dislikes: p.dislikes },
    week: weekSummary(t, { days, workouts, profile: p, goals: state.weeklyGoals }),
    avg14: { energy: avg('energy'), mood: avg('mood'), stress: avg('stress'), sleep: avg('sleepHours') },
    totalSessions: workouts.length,
    daysAway: daysAway(days, workouts),
    plannedToday: ((w) => (w && !w.custom ? w.id : null))(plannedWorkout(t, p)),
    todayMeals: Object.values(awake(plan).days[t] || {}).map((m) => m.r).filter(Boolean),
    waterToday: day.water || 0,
    waterGoal: p.waterGoalGlasses,
  };
}

// Données complètes, lues sur l'appareil, pour le coach local uniquement.
async function localData() {
  const t = today(); await getWeekPlan(t); // le menu de la semaine existe toujours
  const [days, workouts, day, plans, measurements] = await Promise.all([allDays(), allWorkouts(), getDay(t), allPlans(), allMeasurements()]);
  return { days, workouts, day, plans: plans.map(awake), measurements, coach: await coachNow({ days, workouts }), lib: await load().catch(() => null) };
}

export function openCoach() {
  if (!history.length) {
    history.push({ who: 'coach', html: `<p>Bonjour${state.profile.firstName ? ' ' + esc(state.profile.firstName) : ''}. Pose ta question, ou choisis-en une ci-dessous.</p>` });
  }
  const body = () => `
    <div class="chat" id="chat">${history.map((m) => `<div class="bubble ${m.who}">${m.html}</div>`).join('')}</div>
    <div class="chips ${history.length === 1 ? 'wrap' : ''}" style="margin-top:var(--sp-4);margin-bottom:var(--sp-2)">${QUICK_QUESTIONS.map((q) => `<button class="chip" data-a="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="chat-input">
      <input id="coach-q" class="input grow" placeholder="Écris ta question" aria-label="Ta question" autocomplete="off" enterkeyhint="send">
      <button class="icon-btn solid" data-a="send" aria-label="Envoyer">${icon('right')}</button>
    </div>
    <p class="hint" style="text-align:center;margin-top:var(--sp-2)">${esc(activeProvider().label)}. Conseils généraux, pas un avis médical.</p>`;

  const ask = async (q) => {
    if (!q.trim()) return;
    history.push({ who: 'me', html: esc(q) });
    sheet.update(body); scrollEnd();
    let answer;
    try { const by = activeProvider(); answer = await by.ask(q, await buildContext(), by.id === 'local' ? await localData() : null, memory); } catch (e) { console.error(e); answer = '<p>Je n’ai pas réussi à lire tes données pour répondre. Réessaie dans un instant.</p>'; }
    history.push({ who: 'coach', html: answer });
    sheet.update(body); scrollEnd();
  };
  // On s'arrête sur la question posée : la réponse se lit depuis son début
  const scrollEnd = () => { const me = [...sheet.el.querySelectorAll('.bubble.me')].pop(); if (me) sheet.el.scrollTop += me.getBoundingClientRect().top - sheet.el.getBoundingClientRect().top - 70; };

  const sheet = openSheet({
    title: 'Coach',
    body,
    actions: {
      ask: (el) => ask(el.dataset.q),
      send: () => { const i = document.getElementById('coach-q'); const v = i.value; i.value = ''; ask(v); },
    },
  });
  sheet.el.addEventListener('keydown', (e) => {
    if (e.target.id === 'coach-q' && e.key === 'Enter') { e.preventDefault(); const v = e.target.value; e.target.value = ''; ask(v); }
  });
  // un lien dans une réponse ferme la feuille
  sheet.el.addEventListener('click', (e) => { if (e.target.closest('.bubble a')) sheet.close(); });
  setTimeout(scrollEnd, 50);
}
