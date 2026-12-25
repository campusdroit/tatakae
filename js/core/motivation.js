// Les trois expressions japonaises de TATAKAE et le choix de celle qui convient au moment.
// Règles : une seule par écran, jamais sans sa traduction, jamais culpabilisante, et la ligne
// qui l'accompagne parle de ce qui s'est réellement passé (pas de slogan passe-partout).
import { figure } from '../art/figure.js';
import { esc, plural } from './ui.js';

export const JA = {
  pas: { ja: '一歩ずつ、前へ。', ro: 'Ippo zutsu, mae e.', fr: 'Un pas après l’autre, vers l’avant.' },
  tenir: { ja: 'あきらめないで。', ro: 'Akiramenaide.', fr: 'N’abandonne pas.' },
  rythme: { ja: '自分のペースで。', ro: 'Jibun no pēsu de.', fr: 'À ton propre rythme.' },
};

// Posture de l'avatar qui va avec chaque phrase : il réussit, il encourage, il se repose
export const WHO = { pas: '@bravo', tenir: '@allez', rythme: '@the' };
export const companion = (key, o = {}) => figure(WHO[key], { live: true, ...o });

// who : l'avatar dit la phrase (seulement si l'écran ne le montre pas déjà en grand)
export function phrase(key, note = '', { who = false } = {}) {
  const p = JA[key];
  return `<div class="ja ${who ? 'who' : ''}">${who ? `<span class="ja-w" aria-hidden="true">${companion(key, { box: key === 'rythme' ? '62 48 84 98' : '52 -12 96 158', bare: true })}</span>` : ''}<p class="ja-t" lang="ja">${p.ja}</p><p class="ja-f">« ${p.fr} »</p><p class="ja-r" lang="ja-Latn">${p.ro}</p>${note ? `<p class="ja-n">${esc(note)}</p>` : ''}</div>`;
}

const nth = (n) => (n === 1 ? 'C’est ta première.' : `C’est ta ${n}e.`);

// Fin de séance ou de marche. gap = jours depuis la précédente, count = total avec celle-ci.
export function afterEffort({ minutes = 0, pain = false, feeling = null, gap = null, count = 1 }) {
  if (pain) return ['rythme', 'Tu as signalé une gêne : ralentir ou s’arrêter était la bonne décision.'];
  if (gap != null && gap >= 7) return ['tenir', `Tu reprends après ${gap} jours. Rien n’est à rattraper.`];
  if (minutes <= 10) return ['pas', `${plural(minutes, 'minute', 'minutes')}, et ça compte pleinement. ${nth(count)}`];
  if (feeling === 1) return ['tenir', 'C’était dur, et c’est fait. La prochaine peut être plus courte.'];
  return ['pas', `${minutes} minutes de faites. ${nth(count)}`];
}

// Accueil : selon la journée réelle
export function forToday({ away = null, done = null, planned = false, checkin = {}, paused = false }) {
  if (done) return ['pas', done.minutes && done.minutes <= 10 ? `${plural(done.minutes, 'minute', 'minutes')} aujourd’hui. C’est un vrai pas.` : 'Ce que tu voulais faire bouger aujourd’hui a bougé.'];
  if ((checkin.energy && checkin.energy <= 2) || (checkin.mood && checkin.mood <= 2)) return ['rythme', 'Journée difficile : une version minimale suffit, et ne rien faire est permis aussi.'];
  if (paused) return ['rythme', 'Profite de ta pause. Tout t’attend tranquillement.'];
  if (away != null && away >= 4) return ['tenir', 'Une pause n’efface rien. Tu repars d’où tu es.'];
  if (planned) return ['pas', 'La version minimale compte autant que la complète.'];
  return ['rythme', 'Le repos fait partie du chemin.'];
}

// Progrès : selon la semaine
export function forWeek(done, goal, total) {
  if (done && goal == null) return ['pas', `${plural(done, 'séance ou activité', 'séances et activités')} pendant ta pause, juste parce que tu en avais envie.`];
  if (done && done >= goal) return ['pas', `Objectif de la semaine atteint : ${done} sur ${goal}.`];
  if (done) return ['pas', `${done} sur ${goal} cette semaine. Chaque séance reste acquise.`];
  if (goal == null) return ['rythme', 'Ton objectif est en pause. Ce que tu as déjà fait reste acquis.'];
  if (total) return ['tenir', 'Une semaine calme ne retire rien à ce que tu as déjà fait.'];
  return ['rythme', 'Tout commence avec la première, même très courte.'];
}

export const comebackMessage = (days) => `Ta dernière activité date d’il y a ${plural(days, 'jour', 'jours')}. La version minimale suffit pour reprendre.`;
export const restDayMessage = () => 'Rien de prévu aujourd’hui. Une marche ou des étirements, si tu en as envie.';
