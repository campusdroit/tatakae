// « Mon programme » : du but au plan. Fonctions pures, testées par scripts/tests-programme.sh.
//
// Méthode : besoins par energy.js (Mifflin-St Jeor + activité hors sport + sport, sans double compte), puis projection
// semaine par semaine. Le poids simulé fait baisser la dépense, le sport prévu la fait monter : le repère suit.
// Un déficit fixe de 7 700 kcal par kilo, sans ce recalcul, promettrait trop (Hall et Chow, Int J Obes, 2013).
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · les plafonds de energy.js s'appliquent partout (15 %, 500 kcal, jamais sous le métabolisme ni le plancher) ;
//  · une durée est toujours une fourchette, jamais une promesse ; si le but demande trop, c'est la durée qui s'allonge ;
//  · une seule variable augmente à la fois (une séance, ou des minutes), et seulement avec l'accord de la personne ;
//  · au moins un jour sans séance par semaine ; une séance manquée ne s'ajoute jamais aux suivantes ;
//  · une seule pesée ne change rien ; un poids stable ne fait jamais baisser les calories ;
//  · une phase du cycle ne modifie jamais le programme : elle sert seulement à lire une pesée.
import { assess, expenditure, activityKcal, floorOf } from './energy.js';
import { addDays, diffDays, weekStart } from './dates.js';

export const TYPES = {
  renfo: { name: 'Renforcement', icon: 'dumbbell', tone: 'coral', cats: ['full', 'renfo'], met: ['workout', 2], aim: 'Garder et construire du muscle, ce qui compte encore plus quand le poids baisse.', feel: 'Les dernières répétitions demandent un effort, mais tu pourrais encore en faire deux ou trois propres.' },
  cardio: { name: 'Endurance', icon: 'walk', tone: 'sky', cats: ['doux', 'cardio'], met: ['walk', 2], aim: 'Améliorer ton souffle à une allure où tu peux encore parler.', feel: 'Tu respires plus vite, mais tu peux parler par phrases.' },
  pilates: { name: 'Pilates', icon: 'stretch', tone: 'coral', cats: ['pilates'], met: ['pilates', 2], aim: 'Renforcer le centre du corps et la posture, sans impact.', feel: 'Mouvements lents et précis. La qualité passe avant le nombre.' },
  yoga: { name: 'Yoga', icon: 'leaf', tone: 'sage', cats: ['yoga'], met: ['yoga', 1], aim: 'Gagner en souplesse, en équilibre et en calme.', feel: 'Tu respires facilement du début à la fin. Un étirement ne doit jamais faire mal.' },
  mobilite: { name: 'Mobilité', icon: 'refresh', tone: 'sun', cats: ['mobilite', 'recup'], met: ['yoga', 1], aim: 'Bouger mieux et récupérer des autres séances.', feel: 'Très facile. Tu termines avec le corps plus détendu qu’au départ.' },
};
export const FORMATS = { mix: ['Un mélange des deux', 'Vidéos, exercices de l’app, ou les deux dans la même séance'], app: ['Exercices de l’app', 'Démonstrations animées, séries et repos guidés'], video: ['Vidéos', 'Dès qu’une vidéo de ta bibliothèque convient vraiment'] };
export const LIKES = [['walk', 'Marche', 'walk'], ['bike', 'Vélo', 'bike'], ['swim', 'Natation', 'swim'], ['dance', 'Danse', 'dance'], ['pilates', 'Pilates', 'stretch'], ['yoga', 'Yoga', 'leaf'], ['renfo', 'Renforcement', 'dumbbell'], ['mobilite', 'Étirements', 'refresh']];
const CARDIO = ['walk', 'bike', 'swim', 'dance'];
export const ACT = { walk: 'Marche active', bike: 'Vélo', swim: 'Natation', dance: 'Danse' };

// ---------- Point de départ ----------
// Réponses concrètes plutôt qu'une « intensité » vague : séances par semaine, marche de 30 minutes, expérience
export function startLevel({ now = 0, walk = 'oui', exp = 0 } = {}) {
  if (walk === 'non') return 0; const s = (now >= 3 ? 2 : now >= 1 ? 1 : 0) + (exp >= 2 ? 2 : exp >= 1 ? 1 : 0) - (walk === 'peu' ? 1 : 0);
  return s >= 3 ? 2 : s >= 1 ? 1 : 0;
}
const STAGE = [
  ['Installer le rythme', 'Trouver tes jours et apprendre les gestes. Finir chaque séance avec de la réserve.'],
  ['Construire les bases', 'Les mêmes gestes, mieux maîtrisés, avec un peu plus de volume.'],
  ['Progresser', 'Des séries plus exigeantes quand tout est propre et sans douleur.'],
  ['Consolider', 'Tenir ton rythme dans la vraie vie, avec ses semaines chargées.'],
];
// Étape k (4 semaines au moins) : nombre de séances et minutes, une seule des deux augmente à chaque étape
export function stageAt(k, a) {
  const lvl = a.level ?? startLevel(a); const want = { n: a.n, min: a.min };
  let n = Math.min(want.n, Math.max(a.now || 0, [2, 3, 4][lvl])); let min = Math.min(want.min, [20, 30, 45][lvl]);
  for (let i = 1; i <= k; i++) { if (n < want.n && (i % 2 || min >= want.min)) n++; else if (min < want.min) min = Math.min(want.min, min + (want.min - min > 15 ? 10 : 5)); }
  const beginner = (a.exp || 0) === 0; const goal = k === 0 && lvl < 2 ? 'geste' : !beginner && k >= 2 && k % 2 === 0 ? 'force' : 'tonifier';
  const s = STAGE[Math.min(k, k >= 3 && k % 2 === 0 ? 2 : 3)]; return { k, n, min, goal, name: s[0], text: s[1], full: n >= want.n && min >= want.min };
}
export function stagesOf(a, upto = 6) { const l = []; for (let k = 0; k < upto; k++) { l.push(stageAt(k, a)); if (l[k].full && k >= 3) break; } return l; }

// Types des séances de la semaine, dans l'ordre d'importance. Les courses du programme Courir comptent comme endurance.
export function mix(n, { goal = 'loss', likes = [], runs = 0 } = {}) {
  const left = Math.max(1, Math.min(n - runs, 6 - runs)); const S = goal === 'gain' ? (n >= 3 ? 3 : n) : n >= 6 ? 3 : n === 5 ? (goal === 'loss' ? 2 : 3) : Math.min(2, n);
  const soft = likes.includes('pilates') && likes.includes('yoga') ? ['pilates', 'yoga'] : likes.includes('pilates') ? ['pilates', 'mobilite'] : likes.includes('yoga') ? ['yoga', 'mobilite'] : ['mobilite', 'mobilite'];
  const want = { 1: [], 2: [], 3: ['cardio'], 4: ['cardio', soft[0]], 5: S === 3 ? ['cardio', soft[0]] : ['cardio', soft[0], 'cardio'], 6: ['cardio', soft[0], 'cardio'] }[Math.max(1, Math.min(6, n))];
  const out = [...Array(S).fill('renfo'), ...want]; for (let i = 0; i < runs; i++) { const c = out.indexOf('cardio'); if (c >= 0) out.splice(c, 1); }
  if (goal !== 'gain' && n === 3 && !runs && likes.length && !likes.some((l) => CARDIO.includes(l)) && likes.some((l) => l === 'pilates' || l === 'yoga')) out[out.indexOf('cardio')] = soft[0];
  return out.slice(0, left);
}

// ---------- Jours ----------
const combos = (l, n) => (n === 0 ? [[]] : l.flatMap((x, i) => combos(l.slice(i + 1), n - 1).map((r) => [x, ...r])));
function perms(l) { if (l.length < 2) return [l]; const seen = new Set(); return l.flatMap((x, i) => (seen.has(x) ? [] : (seen.add(x), perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])))); }
const pos = (d) => (d + 6) % 7; // lundi en premier
// days : jours possibles (0 dimanche … 6 samedi) ; busy : jours de course. Renvoie { jour: type }.
export function layout(types, days, busy = []) {
  const free = days.filter((d) => !busy.includes(d)).sort((a, b) => pos(a) - pos(b)); const n = Math.min(types.length, free.length, 6 - busy.length); if (n <= 0) return {};
  const kept = types.slice(0, n); let best = null; let low = Infinity; const orders = perms(kept);
  for (const c of combos(free, n)) for (const o of orders) {
    const w = Array(7).fill(null); busy.forEach((d) => { w[pos(d)] = 'run'; }); c.forEach((d, i) => { w[pos(d)] = o[i]; }); let s = 0;
    for (let i = 0; i < 7; i++) { const a = w[i]; const b = w[(i + 1) % 7]; const d = w[(i + 2) % 7]; if (!a || !b) continue; s += a === 'renfo' && b === 'renfo' ? 12 : (a === 'renfo' && b === 'run') || (a === 'run' && b === 'renfo') ? 4 : a === b ? 4 : 1; if (d) s += 2; }
    if (s < low - 1e-9) { low = s; best = Object.fromEntries(c.map((d, i) => [d, o[i]])); }
  }
  return best || {};
}

// ---------- Projection ----------
export const KCAL_KG = 7700; const BREAK = [12, 2]; // après 12 semaines de déficit, 2 semaines à l'équilibre
export function sportPerDay(types, min, kg) { return types.reduce((s, t) => { const [activity, intensity] = t === 'run' ? ['run', 1] : TYPES[t].met; return s + (activityKcal(activity === 'workout' ? { kind: 'workout', minutes: min } : { kind: 'activity', activity, intensity, minutes: min }, kg)?.mid || 0); }, 0) / 7; }
// adherence : part du déficit réellement tenue. 1 = tout se passe comme prévu ; 0,65 = la vraie vie.
export function simulate({ sex, age, heightCm, kg, goalKg, activity = 1.4, pace = 10, sportAt = () => 0, adherence = 1, max = 312 }) {
  const points = [{ w: 0, kg }]; let cur = kg; let first = null;
  for (let w = 0; w < max; w++) {
    const rest = w % (BREAK[0] + BREAK[1]) >= BREAK[0]; const e = expenditure({ sex, age: age + w / 52, heightCm, kg: cur, activity, sport: sportAt(w, cur) });
    const aim = Math.max(e.total * (1 - pace / 100), e.total - 500, floorOf(sex, e.bmr)); const gap = e.total - aim;
    if (gap < e.total * 0.02) return { reached: false, weeks: null, stall: cur, points, first };
    if (!first) first = { kcal: aim, total: e.total, bmr: e.bmr, gap, week: (gap * 7) / KCAL_KG };
    if (!rest) cur -= (gap * adherence * 7) / KCAL_KG;
    if (cur <= goalKg) { points.push({ w: w + 1, kg: goalKg }); return { reached: true, weeks: w + 1, points, first }; }
    points.push({ w: w + 1, kg: cur });
  }
  return { reached: false, long: true, weeks: null, stall: cur, points, first };
}
export const weekAt = (sim, kg) => sim.points.find((p) => p.kg <= kg + 1e-9)?.w ?? null;
export const kgAt = (sim, w) => { const p = sim.points; return (p[Math.min(p.length - 1, Math.max(0, Math.round(w)))] || p[0]).kg; };

// ---------- But réaliste ? ----------
const r1 = (n) => Math.round(n * 10) / 10; const half = (n) => Math.ceil(n * 2) / 2;
export const lowestKg = (cm) => half(20 * (cm / 100) ** 2); // IMC 20 : en dessous, l'app ne propose pas de déficit
export function checkGoal({ profile: p, goal, kg, goalKg, flags = [] }) {
  if (flags.includes('pregnant')) return { ok: false, stop: true, title: 'Pas de programme pendant une grossesse ou un allaitement', text: 'Tes besoins et les exercices adaptés se décident avec ta sage-femme ou ton médecin. L’app ne propose pas de programme à leur place.' };
  const minor = p.age && Number(p.age) < 18; const ed = flags.includes('ed');
  if (goal === 'loss' && (ed || minor)) return { ok: false, alt: 'move', title: minor ? 'Avant 18 ans, pas d’objectif de poids' : 'On laisse la balance de côté', text: minor ? 'Le corps est encore en croissance. Je te propose un programme pour bouger et te sentir bien. Pour le poids, parles-en à un médecin.' : 'Avec une relation difficile à l’alimentation, viser un poids peut faire plus de mal que de bien. Je te propose un programme de mouvement, sans chiffres. Un professionnel de santé peut t’accompagner pour le reste.' };
  if (goal === 'loss' && flags.includes('condition')) return { ok: false, alt: 'keep', title: 'Un avis médical d’abord', text: 'Avec une maladie ou un traitement suivi, l’app ne calcule pas de déficit. Je te propose un programme de mouvement et une alimentation à l’équilibre, à montrer à ton médecin.' };
  if (goal === 'loss' && Number(p.age) >= 70) return { ok: false, alt: 'keep', title: 'Garder du muscle d’abord', text: 'Après 70 ans, perdre du poids sans suivi peut coûter du muscle. Je te propose de bouger et de bien manger, et d’en parler à ton médecin.' };
  if (goal !== 'loss') return { ok: true };
  const low = lowestKg(p.heightCm); if (kg / (p.heightCm / 100) ** 2 < 20) return { ok: false, alt: 'recomp', title: 'Ton poids est déjà bas pour ta taille', text: 'Je ne propose pas de perdre davantage. Gagner du muscle peut changer ta silhouette et ta forme sans descendre plus bas.' };
  if (!(goalKg > 0) || goalKg >= kg) return { ok: false, need: true, title: 'Indique un poids visé', text: `Il doit être en dessous de ton poids actuel, ${r1(kg).toLocaleString('fr-FR')} kg.` };
  if (goalKg < low) return { ok: false, alt: 'low', kg: low, title: 'Un but un peu trop bas pour ta taille', text: `Je m’arrête à ${low.toLocaleString('fr-FR')} kg, une marge de prudence au-dessus de la zone de maigreur. On pourra refaire le point une fois là-bas.` };
  return { ok: true };
}

// ---------- Scénarios ----------
// a : { goal, goalKg, n, min, now, walk, exp, likes, sleep (heures), stress 1-5, activity, runs }
const NAMES = { loss: { 5: ['Tout en douceur', 'Presque rien à changer d’un coup. Le plus facile à tenir, le plus long.'], 10: ['Équilibré', 'Un déficit doux, assez d’énergie pour bien t’entraîner.'], 15: ['Soutenu', 'Le maximum que l’app propose. Plus rapide, mais plus de faim possible et moins de marge les semaines difficiles.'] }, gain: { 5: ['Régulier', 'Un léger surplus, pour limiter la prise de gras.'], 10: ['Plus soutenu', 'Plus d’énergie pour progresser, avec un peu plus de gras pris au passage.'] } };
export function recommendPace({ bmi, sleep, stress, signs = false, goal }) {
  if (goal !== 'loss') return { pace: goal === 'gain' ? 5 : 10, why: [] };
  if (signs || (sleep && sleep < 6) || stress >= 5) return { pace: 5, why: [signs ? 'tu as noté de la fatigue ou une faim qui dure' : sleep < 6 ? 'tes nuits sont courtes' : 'ton stress est élevé en ce moment'] };
  if (bmi >= 27 && (!sleep || sleep >= 7) && !(stress >= 4)) return { pace: 15, why: ['tu as de la marge', 'ton sommeil et ton stress le permettent'] };
  return { pace: 10, why: [bmi < 27 ? 'à ton poids, un déficit doux protège mieux le muscle' : 'il laisse de la place aux semaines chargées'] };
}
export const typesAt = (a, k) => { const s = stageAt(k, a); return [...mix(s.n, a), ...Array(a.runs || 0).fill('run')]; };
export function scenarios({ profile: p, kg, a, flags = [], today, signs = false }) {
  const base = { sex: p.sex, age: Number(p.age), heightCm: Number(p.heightCm), kg, activity: a.activity || 1.4 }; const bmi = kg / (p.heightCm / 100) ** 2; const rec = recommendPace({ bmi, sleep: a.sleep, stress: a.stress, signs, goal: a.goal });
  const est = (pace, x) => assess({ profile: p, nutri: { goal: a.goal === 'move' ? 'keep' : a.goal, pace, activity: base.activity, flags, sport: { mode: 'manual', ...sportOf(x, 0) } }, kg, workouts: [], today });
  if (a.goal === 'loss') return [5, 10, 15].map((pace) => {
    const x = pace === 5 && a.n > 2 ? { ...a, n: a.n - 1 } : a; const sportAt = (w, k) => { const s = stageAt(Math.floor(w / 4), x); return sportPerDay(typesAt(x, s.k), s.min, k); };
    const fast = simulate({ ...base, goalKg: a.goalKg, pace, sportAt }); const slow = simulate({ ...base, goalKg: a.goalKg, pace, sportAt, adherence: 0.65 }); const need = est(pace, x);
    return { id: `p${pace}`, pace, n: x.n, min: x.min, name: NAMES.loss[pace][0], text: NAMES.loss[pace][1], fast, slow, need, reco: rec.pace === pace, why: rec.pace === pace ? rec.why : [] };
  });
  const two = a.goal === 'gain' ? [5, 10] : [0, 1];
  return two.map((v) => { const less = a.goal !== 'gain' && v === 0 && a.n > 2; const x = less ? { ...a, n: a.n - 1 } : a; const pace = a.goal === 'gain' ? v : null; const reco = a.goal === 'gain' ? v === 5 : v === 1;
    return { id: `s${v}`, pace, n: x.n, min: x.min, name: a.goal === 'gain' ? NAMES.gain[v][0] : v ? 'Régulier' : 'Tranquille', text: a.goal === 'gain' ? NAMES.gain[v][1] : v ? 'Le rythme que tu as choisi, atteint pas à pas.' : 'Une séance de moins, pour les périodes chargées.', need: est(pace || 10, x), reco, why: [] }; })
    .filter((s, i, l) => i === 0 || s.n !== l[0].n || s.pace !== l[0].pace);
}
export const sportOf = (a, k) => { const s = stageAt(k, a); return { n: s.n, min: s.min, intensity: 2 }; };

// ---------- Étapes de poids ----------
const DO = ['Avoir tes jours de sport bien installés.', 'Marcher 30 minutes d’un bon pas sans t’arrêter.', 'Faire tous tes exercices avec une technique sûre.', 'Tenir une semaine chargée sans tout lâcher.', 'Progresser en force ou en endurance sur trois exercices.', 'Garder ton rythme sans avoir à y penser.'];
export function marks(from, to) {
  const d = from - to; if (d <= 0) return []; const step = d >= 10 ? 5 : d >= 4 ? 2 : 1; const out = [];
  for (let v = Math.ceil(from / step) * step - step; v > to; v -= step) if (from - v >= step * 0.4 && v - to >= step * 0.4) out.push(v);
  return [...out, to];
}
// Périodes estimées : la plus rapide et la plus lente des deux projections, à partir d'une date
export function milestones({ from, to, fast, slow, start }) {
  const l = marks(from, to); return l.map((kg, i) => { const a = weekAt(fast, kg); const b = slow ? weekAt(slow, kg) : null; return { kg, last: i === l.length - 1, from: a == null ? null : addDays(start, a * 7), to: b == null ? null : addDays(start, b * 7), weeks: [a, b], aim: i === l.length - 1 ? 'Stabiliser : manger à l’équilibre et garder le sport.' : DO[Math.min(i, DO.length - 1)] }; });
}
// Poids lissé : moyenne des pesées des 14 derniers jours, sinon la dernière
export function smoothKg(ms, today) {
  const l = ms.filter((m) => m.weight != null && m.weight !== '' && m.date <= today); if (!l.length) return null; const r = l.filter((m) => m.date > addDays(today, -14)); const x = r.length ? r : l.slice(-1);
  return { kg: x.reduce((s, m) => s + Number(m.weight), 0) / x.length, n: x.length, date: l.at(-1).date, old: diffDays(l.at(-1).date, today) > 21 };
}
export const span = (a, b) => { // « 4 à 6 semaines », « 14 à 22 mois »
  if (a == null) return 'plus de 6 ans'; const mo = (w) => Math.max(1, Math.round(w / 4.345)); const top = b == null;
  if (top) return `au moins ${a < 14 ? `${a} semaines` : `${mo(a)} mois`}`; if (b < 14) return a === b ? `${a} semaines` : `${a} à ${b} semaines`; return mo(a) === mo(b) ? `environ ${mo(a)} mois` : `${mo(a)} à ${mo(b)} mois`;
};

// ---------- Séance du jour ----------
export const on = (p) => p?.status === 'on';
export const slotOn = (p, date) => (on(p) && date >= p.start ? p.weeks?.[weekStart(date)]?.days?.[date] || null : null);
export const stageOf = (p) => stageAt(p.stage?.n || 0, p.a);
export const weekNo = (p, date) => Math.floor(diffDays(weekStart(p.start), weekStart(date)) / 7);
export const isLightWeek = (p, date) => { const w = Math.floor(diffDays(weekStart(p.stage?.since || p.start), weekStart(date)) / 7); return w > 0 && w % 4 === 3; };
const FAMILY = { cardio: ['walk', 'run', 'hike', 'bike', 'swim', 'dance', 'team', 'racket'], pilates: ['pilates', 'yoga'], yoga: ['yoga', 'pilates'], mobilite: ['yoga', 'pilates'] };
// Ce qui a été fait : 'done', 'part' (une moitié d'une séance mixte) ou null. on : séances et activités de ce jour.
export function slotState(s, list) {
  if (!s) return null; const lift = list.some((w) => w.sessionId === s.id || (w.instead && w.instead === s.id) || (w.kind !== 'activity' && (s.type === 'renfo' || w.sessionId === s.id)));
  if (lift) return 'done'; const seen = s.video && list.some((w) => w.video === s.video); if (seen) return s.fmt === 'mixed' ? 'part' : 'done';
  return (FAMILY[s.type] || []).some((f) => list.some((w) => w.activity === f)) ? 'done' : null;
}
// Une vidéo n'est retenue que si sa durée et son niveau conviennent : sinon l'app garde ses exercices
export const nearTime = (sec, min) => Math.abs(sec / 60 - min) <= Math.max(6, min * 0.25);
// Format du jour : l'alternance évite la monotonie, la préférence passe d'abord
export function formatOf(type, i, w, pref = 'mix') {
  if (pref === 'app') return type === 'pilates' || type === 'yoga' ? 'video' : 'app'; if (pref === 'video') return 'video';
  if (type === 'renfo') return i === 0 ? 'app' : i === 1 ? (w % 2 ? 'video' : 'mixed') : 'video'; if (type === 'cardio') return (i + w) % 2 ? 'video' : 'act'; return type === 'mobilite' ? (w % 2 ? 'video' : 'app') : 'video';
}

// ---------- Point sur le programme ----------
// Semaines complètes passées : { start, planned, done, off (jours en pause) }
export const held = (l) => { const x = l.filter((w) => w.planned > 0); const p = x.reduce((s, w) => s + w.planned, 0); return p ? x.reduce((s, w) => s + Math.min(w.done, w.planned), 0) / p : null; };
// Propositions, de la plus prudente à la plus ambitieuse. Rien ne s'applique sans accord ; une seule est mise en avant.
export function reviewProgram({ prog: p, today, weeks = [], trend = null, smooth = null, feel = 'none', pain = 0, strain = 0, water = false, nutri = {}, waist = null, noted = true, numbers = true }) {
  const out = []; const add = (k, title, text, why, act = null) => { const d = p.dismissed?.[k]; if (!(d && diffDays(d, today) < 14)) out.push({ k, title, text, why, act }); };
  const st = stageOf(p); const age = diffDays(p.stage?.since || p.start, today); const last2 = weeks.slice(-2); const rate2 = last2.length === 2 ? held(last2) : null; const loss = p.a.goal === 'loss' && !nutri.paused; const T = 'Tu gardes la main : rien ne change sans ton accord.';
  if (feel === 'stop') { add('stop', 'On met le poids de côté', 'Ton rapport à l’alimentation semble tendu en ce moment. Je te propose d’arrêter le déficit et de garder seulement le mouvement qui te fait du bien. En parler à un professionnel de santé peut vraiment aider.', 'D’après ton dernier ressenti.', loss ? { do: 'hold', label: 'Manger à l’équilibre' } : null); return out; }
  if (pain >= 2) add('pain', 'Une douleur revient', 'Je te propose deux semaines plus légères, le temps de comprendre. Note la zone dans Blessures : les exercices qui la chargent seront écartés. Si elle dure, demande un avis médical.', `Douleur notée ${pain} fois ces deux dernières semaines.`, { do: 'ease', label: 'Alléger deux semaines' });
  if (loss && trend?.fast) add('fast', 'Ton poids baisse vite', 'Mieux vaut ralentir un peu : perdre trop vite coûte du muscle et de l’énergie.', `Environ ${Math.abs(trend.pct).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % par semaine en moyenne sur les pesées des six dernières semaines.`, { do: 'soft', label: 'Manger un peu plus' });
  if (feel === 'soften' && loss) add('feel', 'Ton corps demande plus de marge', 'Faim, fatigue ou récupération difficile : un déficit plus doux se tient mieux, et le but reste le même.', 'D’après ton dernier ressenti noté.', { do: 'soft', label: 'Adoucir le déficit' });
  if (strain >= 3 && !out.length) add('tired', 'Fatigue présente depuis plusieurs jours', 'Je te propose deux semaines plus courtes. La forme revient souvent en levant un peu le pied.', `Fatigue ou courbatures élevées notées ${strain} jours sur les dix derniers.`, { do: 'ease', label: 'Alléger deux semaines' });
  if (rate2 != null && rate2 < 0.5 && !out.length && age >= 14 && last2.every((w) => w.planned)) {
    const n = Math.max(2, st.n - 1); const lower = n < st.n; const m = Math.max(15, st.min - 10); if (lower || m < st.min) add('less', 'Le programme est peut-être trop chargé', `La vie a pris le dessus, et c’est normal. Je te propose ${lower ? `${n} séances par semaine au lieu de ${st.n}` : `des séances de ${m} minutes`} : un programme qui te va vaut mieux qu’un programme idéal.`, 'Moins de la moitié des séances prévues ont été notées ces deux dernières semaines. Rien n’est à rattraper.', { do: 'fit', n, min: lower ? st.min : m, label: 'Réorganiser' });
  }
  if (loss && smooth && !smooth.old && smooth.n >= 2 && smooth.kg <= p.goalKg + 0.2) add('goal', 'Tu y es', 'Ton poids moyen a rejoint ton but. La suite compte tout autant : manger à l’équilibre pour le garder, sans arrêter le sport.', `Moyenne de ${smooth.n} pesées sur deux semaines.`, { do: 'hold', label: 'Passer au maintien' });
  else if (loss && nutri.phaseAt && diffDays(nutri.phaseAt, today) >= 84) add('break', 'Une vraie pause fait du bien', 'Après trois mois de déficit, deux semaines à l’équilibre aident à souffler. Elles sont déjà comptées dans la durée estimée.', 'Trois mois de déficit sans interruption.', { do: 'hold', label: 'Deux semaines à l’équilibre' });
  if (p.a.goal === 'loss' && nutri.paused && p.holdAt && !p.reached && diffDays(p.holdAt, today) >= 14 && smooth && smooth.kg > p.goalKg + 1 && !['soften', 'stop'].includes(feel)) add('resume', 'On reprend ?', 'Tes deux semaines à l’équilibre sont passées. Si tu te sens bien, on peut reprendre en douceur. Tu peux aussi rester là aussi longtemps que tu veux.', T, { do: 'resume', label: 'Reprendre en douceur' });
  const flat = loss && age >= 28 && trend && diffDays(p.start, today) >= 35 && trend.n >= 4 && Math.abs(trend.pct) < 0.1;
  if (flat && !out.length) {
    const r = []; if (water) r.push('Ta dernière pesée tombe autour de tes règles : l’eau peut masquer la baisse.'); if (waist != null && waist <= -1) r.push('Ton tour de taille a diminué : ton corps change même si la balance ne bouge pas.'); if (rate2 != null && rate2 < 0.7) r.push('Moins de séances que prévu : ta dépense réelle est plus basse que l’estimation.'); if (!noted) r.push('Peu de repas notés : impossible de savoir si le repère correspond à ce que tu manges.');
    add('flat', 'Ton poids est stable depuis quelques semaines', `${r.length ? r.join(' ') : 'C’est fréquent, et cela ne veut pas dire que rien ne change.'} Je ne propose pas de manger moins. ${numbers ? 'Note tes repas quelques jours, ou ajoute' : 'Tu peux ajouter'} un peu de marche, puis on regardera la tendance.`, `Tendance calculée sur ${trend.n} pesées, pas sur une seule.`);
  }
  const last3 = weeks.slice(-3); if (!out.length && !st.full && age >= 28 && last3.length === 3 && (held(last3) ?? 0) >= 0.8 && !['soften', 'stop', 'care'].includes(feel) && !pain) {
    const nx = stageAt(st.k + 1, p.a); add('up', `Passer à l’étape « ${nx.name} » ?`, `${nx.n > st.n ? `Une séance de plus, soit ${nx.n} par semaine` : nx.min > st.min ? `Des séances de ${nx.min} minutes` : 'Le même volume, avec un nouvel accent'}. Une seule chose change à la fois.`, 'Quatre semaines à cette étape, au moins huit séances sur dix faites, et aucune douleur notée.', { do: 'up', label: 'Passer à l’étape suivante' });
  }
  return out;
}
