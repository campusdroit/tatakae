// Créer « Mon programme » : des questions courtes, une étape à la fois, puis une proposition expliquée.
// Le brouillon reste dans state.prog.draft : on peut quitter et reprendre. Rien ne change avant « Commencer ».
import { state, saveProg, saveProfile, saveNutri, addMeasurement, allWorkouts, allMeasurements, currentKg } from '../core/state.js';
import { today, addDays, weekStart, shortDate, longDate, DAY_LABELS, parse } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, fmtNum, plural, scale, bar } from '../core/ui.js';
import { planChart } from '../core/charts.js';
import { ACTIVITY, FLAGS, readFeel } from '../core/energy.js';
import { MODES, modeOf } from '../core/cycle.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import * as P from '../core/program.js';
import { createProgram, runDays, prog } from '../core/programday.js';
import { figure } from '../art/figure.js';
import { app } from '../app.js';

export const HABITS = { veg: ['Plus de légumes', 'Ajoute une portion de légumes au déjeuner ou au dîner. Surgelés et en boîte comptent autant.'], full: ['Des repas qui calent', 'À chaque repas : une source de protéines, un féculent et des légumes.'], reg: ['Des repas plus réguliers', 'Garde deux ou trois vrais repas à heures proches d’un jour à l’autre.'], home: ['Cuisiner plus souvent', 'Prépare un plat en double une fois par semaine : le repas suivant est déjà prêt.'], drink: ['Boire plus d’eau', 'Garde une gourde ou un verre près de toi, surtout les jours de sport.'], sweet: ['Moins de boissons sucrées', 'Remplace-en une par jour par de l’eau, plate ou pétillante. Pas besoin de tout arrêter.'], snack: ['Moins grignoter sans faim', 'Une vraie collation prévue, avec un fruit et un laitage par exemple, cale mieux que picorer.'] };
export const GOALS = { loss: ['Perdre du poids', 'À un rythme que tu peux tenir, en gardant ton muscle', 'scale'], recomp: ['Changer ma silhouette', 'Plus de muscle, un peu moins de gras, poids proche', 'arm'], gain: ['Prendre du muscle', 'Renforcement et un peu plus dans l’assiette', 'dumbbell'], keep: ['Garder mon poids', 'Rester actif et manger à l’équilibre', 'heart'], move: ['Bouger et me sentir bien', 'Sans objectif de poids ni de calories', 'sun'] };
const STEPS = [['but', 'Ton but'], ['toi', 'Toi'], ['jour', 'Tes journées'], ['forme', 'Ton point de départ'], ['rythme', 'Ton rythme'], ['envies', 'Ce que tu aimes'], ['corps', 'Ton corps'], ['table', 'À table'], ['plan', 'Ta proposition']];
let step = 0; let pick = null; let start = 'now'; let ms = []; let workouts = [];
const num = (id) => { const e = document.getElementById(id); if (!e || !e.value.trim()) return null; const n = Number(e.value.trim().replace(',', '.')); return Number.isFinite(n) ? n : null; };
const show = (n) => (n == null ? '' : String(n).replace('.', ','));
const kgT = (n) => `${fmtNum(n, 1)} kg`; const month = (d) => parse(d).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const D = () => state.prog.draft || {}; const put = (patch) => saveProg({ draft: { ...D(), ...patch } });

// Ce que l'app sait déjà est repris : on ne redemande pas pour rien
async function fresh(old) {
  const p = state.profile; const n = state.nutri; const last = currentKg(ms); const four = workouts.filter((w) => w.date > addDays(today(), -28)); const a = old || {};
  return { goal: a.goal || n.goal || 'loss', goalKg: state.prog.goalKg || p.weightGoalKg || null, sex: p.sex || '', age: p.age || null, cm: p.heightCm || null, kg: last.kg || null, activity: a.activity || n.activity || null, now: Math.min(6, Math.round(four.length / 4)), walk: a.walk || null, exp: a.exp ?? (p.sportLevel ? p.sportLevel - 1 : null), chair: null,
    n: a.n || 3, min: a.min || 30, days: a.days || [1, 2, 3, 4, 5, 6, 0], place: a.place || 'maison', likes: a.likes || [], fmt: a.fmt || 'mix', sleep: a.sleep || null, stress: a.stress || null, flags: n.flags || [], warn: false, cleared: false, habits: a.habits || [], step: 0 };
}
const opts = (k, rows, cur, multi = false) => `<div class="opts" role="${multi ? 'group' : 'radiogroup'}">${rows.map(([v, l, s]) => `<label class="opt"><input type="${multi ? 'checkbox' : 'radio'}" name="pw-${k}" data-c="${multi ? 'pwTog' : 'pwSet'}" data-k="${k}" value="${esc(v)}" ${(multi ? (cur || []).includes(v) : String(cur ?? '') === String(v) && cur != null) ? 'checked' : ''}><span><b>${l}</b>${s ? `<small>${s}</small>` : ''}</span></label>`).join('')}</div>`;
const chips = (k, rows, cur) => `<div class="chips wrap">${rows.map(([v, l]) => `<button class="chip" data-a="pwChip" data-k="${k}" data-v="${v}" aria-pressed="${cur.includes(v)}">${l}</button>`).join('')}</div>`;
const seg = (k, rows, cur) => `<div class="segmented">${rows.map(([v, l]) => `<button data-a="pwSeg" data-k="${k}" data-v="${v}" aria-pressed="${String(cur ?? '') === String(v)}">${l}</button>`).join('')}</div>`;
const stepper = (k, val, l, sub, text = val) => `<div class="row between prow"><span><b>${l}</b>${sub ? `<br><span class="subtle">${sub}</span>` : ''}</span><div class="stepper"><button data-a="pwStep" data-k="${k}" data-d="-1" aria-label="${l} : moins">${icon('minus')}</button><span class="val num">${text}</span><button data-a="pwStep" data-k="${k}" data-d="1" aria-label="${l} : plus">${icon('plus')}</button></div></div>`;
const field = (id, l, v, unit, hint = '', ph = '') => `<div class="field"><label for="${id}">${l}${unit ? ` (${unit})` : ''}</label><input id="${id}" class="input num" inputmode="decimal" autocomplete="off" value="${show(v)}" placeholder="${ph}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const lab = (t) => `<h3 class="mini-h">${t}</h3>`;

const VIEW = {
  but: (d) => sec('', `${opts('goal', Object.entries(GOALS).map(([k, [l, s]]) => [k, l, s]), d.goal)}${d.goal === 'loss' ? `<div style="margin-top:var(--sp-4)">${field('pw-goalkg', 'Le poids que tu vises', d.goalKg, 'kg', 'Une idée suffit. Je te dirai s’il est réaliste, et on avancera par petites étapes.')}</div>` : ''}`),
  toi: (d) => sec('', `<div class="input-row">${field('pw-age', 'Âge', d.age, 'ans')}${field('pw-cm', 'Taille', d.cm, 'cm')}</div>${field('pw-kg', 'Poids aujourd’hui', d.kg, 'kg', 'Une approximation convient très bien.')}
    <div class="label" style="margin-bottom:var(--sp-2)">Sexe utilisé dans les formules</div>${seg('sex', [['femme', 'Femme'], ['homme', 'Homme'], ['', 'Ne pas dire']], d.sex)}<p class="hint" style="margin:var(--sp-3) 0 0">Il sert à estimer ton énergie au repos et à proposer, ou non, le suivi du cycle.</p>`),
  jour: (d) => sec('', `<p class="muted" style="margin-top:0">Sans compter le sport : le travail, les études, les trajets, la maison.</p>${opts('activity', ACTIVITY.map((a) => [a.v, a.l, a.s]), d.activity)}`),
  forme: (d) => sec('', `${stepper('now', d.now, 'Séances par semaine en ce moment', workouts.length ? 'Pré-rempli d’après ton historique' : 'Zéro est un très bon point de départ')}
    ${lab('Marcher 30 minutes d’un bon pas, aujourd’hui')}${opts('walk', [['oui', 'Oui, sans problème'], ['peu', 'Oui, mais j’aurais besoin de ralentir'], ['non', 'Non, pas encore']], d.walk)}
    ${lab('Le renforcement musculaire')}${opts('exp', [[0, 'Je débute', 'Je ne connais pas bien les gestes'], [1, 'J’en ai déjà fait', 'Je connais les gestes de base'], [2, 'J’en fais régulièrement', 'Depuis plusieurs mois, avec une bonne technique']], d.exp)}
    <details class="fold" style="margin-top:var(--sp-3)"><summary>Un petit repère, si tu veux${icon('right', 'chev')}</summary><div><p>Assieds-toi sur une chaise, bras croisés. Compte combien de fois tu te lèves complètement en 30 secondes. Arrête si quelque chose fait mal. On refera le compte plus tard, pour voir tes progrès autrement que sur la balance.</p>${field('pw-chair', 'Levers en 30 secondes', d.chair, '')}</div></details>`),
  rythme: (d) => sec('', `<p class="muted" style="margin-top:0">Ce que tu voudrais atteindre. Tu n’y seras pas dès la première semaine : on monte par étapes.</p>${stepper('n', d.n, 'Séances par semaine')}${lab('Durée d’une séance')}${seg('min', [[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h']], d.min)}
    ${lab('Jours possibles')}${chips('days', DAY_LABELS.map((x) => [x.js, x.label]), d.days)}<p class="hint" style="margin:var(--sp-3) 0 0">Je choisirai parmi ces jours, en gardant de la place pour récupérer.</p>
    ${lab('Où')}${seg('place', [['maison', 'À la maison'], ['salle', 'En salle']], d.place)}${runDays().length ? `<p class="note" style="margin-top:var(--sp-4)">${icon('sport')}<span>Ton programme de course reste en place. Ses jours comptent dans ta semaine.</span></p>` : ''}`),
  envies: (d) => sec('', `<p class="muted" style="margin-top:0">Choisis tout ce qui te plaît. Le renforcement sera présent de toute façon : il protège ton muscle.</p>${chips('likes', P.LIKES, d.likes)}${lab('Tu préfères suivre')}${opts('fmt', Object.entries(P.FORMATS).map(([k, [l, s]]) => [k, l, s]), d.fmt)}`),
  corps: (d) => { const inj = activeInjuries(state.profile.injuries); return sec('', `${lab('Tes nuits, en moyenne').replace('mini-h"', 'mini-h" style="margin-top:0"')}${seg('sleep', [[5, 'Moins de 6 h'], [6.5, '6 à 7 h'], [7.5, '7 à 8 h'], [8.5, 'Plus']], d.sleep)}
    ${lab('Ton stress ces temps-ci, de 1 (calme) à 5 (très élevé)')}${scale({ name: 'pwStress', value: d.stress, items: [1, 2, 3, 4, 5].map((v) => ({ v, l: String(v) })), cls: 'num' }).replace('aria-label="1"', 'aria-label="1, très bas"').replace('aria-label="5"', 'aria-label="5, très élevé"')}
    ${lab('Blessures et zones fragiles')}<p class="muted" style="margin:0">${inj.length ? `Prises en compte : ${esc(inj.map(injuryName).join(', ').toLowerCase())}.` : 'Rien de noté.'} <a class="link" href="#/sport/blessures">${inj.length ? 'Modifier' : 'Ajouter'}</a></p>
    ${d.sex === 'homme' ? '' : `${lab('Ton cycle')}<div class="field" style="margin:0"><label class="sr-only" for="pw-cyc">Situation</label><select id="pw-cyc" class="input" data-c="pwCycle"><option value="">Je préfère choisir plus tard</option>${Object.entries(MODES).map(([k, [l]]) => `<option value="${k}" ${modeOf(state.profile) === k ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="hint">Il aide à lire une pesée ou une fatigue. Il ne change jamais ton programme à lui seul.</span></div>`}
    ${lab('Est-ce que quelque chose te concerne ?')}${opts('flags', FLAGS.map(([k, l]) => [k, l]), d.flags, true)}<div class="opts" style="margin-top:var(--sp-2)"><label class="opt"><input type="checkbox" data-c="pwWarn" ${d.warn ? 'checked' : ''}><span><b>Douleur dans la poitrine, malaise ou essoufflement inhabituel à l’effort</b></span></label></div>
    ${d.warn || d.flags.includes('condition') ? `<div class="note coral" style="margin-top:var(--sp-3)">${icon('heart')}<div>${d.warn ? 'Ces signes demandent un avis médical avant de reprendre le sport. S’ils sont là en ce moment, appelle le 15 ou le 112.' : 'Demande à la personne qui te suit si ce programme te convient.'}<label class="row" style="gap:var(--sp-2);margin-top:var(--sp-3)"><input type="checkbox" data-c="pwClear" ${d.cleared ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--btn)"><span>J’ai l’accord d’un médecin pour faire du sport</span></label></div></div>` : ''}`); },
  table: (d) => sec('', `<p class="muted" style="margin-top:0">Choisis une ou deux choses à travailler en premier. Les menus et les recettes restent ceux de l’app.</p>${chips('habits', Object.entries(HABITS).map(([k, [l]]) => [k, l]), d.habits)}<p class="hint" style="margin-top:var(--sp-3)">Rien ne sera interdit. Deux petits changements qui durent valent mieux que dix qui s’arrêtent.</p>
    <details class="fold" style="margin-top:var(--sp-3)"><summary>Goûts, budget et matériel${icon('right', 'chev')}</summary><div><p>Ils sont déjà dans l’app et servent à tes menus. <a class="link" href="#/reglages/repas">Mes goûts</a>, <a class="link" href="#/nutrition/courses">mon budget</a>, <a class="link" href="#/nutrition/materiel">ma cuisine</a>.</p></div></details>`),
};

// ---------- Proposition ----------
const answers = (d, x = {}) => ({ goal: d.goal, n: d.n, min: d.min, days: d.days, place: d.place, likes: d.likes, fmt: d.fmt, now: d.now, walk: d.walk || 'peu', exp: d.exp ?? 0, sleep: d.sleep, stress: d.stress, activity: d.activity || 1.4, habits: d.habits, runs: runDays().length, goalKg: d.goalKg, ...x });
const body = (d) => ({ ...state.profile, sex: d.sex, age: d.age, heightCm: d.cm });
export const when = (m) => (!m.from ? 'plus tard' : !m.to ? `à partir de ${month(m.from)}` : month(m.from) === month(m.to) ? month(m.from) : `${month(m.from)} à ${month(m.to)}`);
export const milestoneList = (l, now = null) => `<ol class="stones">${l.map((m) => `<li class="${m.done ? 'done' : m === now ? 'now' : ''}"><i>${m.done ? icon('check') : ''}</i><div><b class="num">${fmtNum(m.kg, 1)} kg</b><span class="subtle">${m.done ? 'Étape atteinte' : esc(when(m))}</span><p>${esc(m.aim)}</p></div></li>`).join('')}</ol>`;
export const stageList = (l, cur = 0) => `<ol class="stones">${l.map((s) => `<li class="${s.k < cur ? 'done' : s.k === cur ? 'now' : ''}"><i>${s.k < cur ? icon('check') : ''}</i><div><b>${esc(s.name)}</b><span class="subtle num">${plural(s.n, 'séance', 'séances')} de ${s.min} min par semaine</span><p>${esc(s.text)}</p></div></li>`).join('')}</ol>`;
function planView(d) {
  const flags = d.flags || []; const prof = body(d); const chk = P.checkGoal({ profile: prof, goal: d.goal, kg: d.kg, goalKg: d.goalKg, flags });
  if ((d.warn || flags.includes('condition')) && !d.cleared) return sec('Un avis médical d’abord', `<p class="muted">Avec ce que tu as indiqué, un médecin doit te donner son accord avant de commencer. Tes réponses sont gardées : reviens quand tu l’as.</p><button class="btn secondary block" data-a="pwGo" data-v="6">Revoir mes réponses</button>`, { cls: 'act' });
  if (chk.stop) return sec(chk.title, `<p class="muted">${chk.text}</p><a class="btn secondary block" href="#/coach">Revenir au coach</a>`, { cls: 'act' });
  if (!chk.ok) return sec(chk.title, `<p class="muted">${esc(chk.text)}</p>${chk.need ? '<button class="btn block" data-a="pwGo" data-v="0">Indiquer mon but</button>' : `<button class="btn block" data-a="pwAlt" data-v="${chk.alt}" data-kg="${chk.kg || ''}">${chk.alt === 'low' ? `Viser ${kgT(chk.kg)}` : `Choisir « ${GOALS[chk.alt][0]} »`}</button><button class="txt-btn" data-a="pwGo" data-v="0">Changer mon but</button>`}`, { cls: 'act' });
  const quiet = flags.includes('ed') || (d.age && d.age < 18); const signs = ['soften', 'stop'].includes(readFeel(state.nutri.feel || [], d.goal).level); const a = answers(d);
  const l = P.scenarios({ profile: prof, kg: d.kg, a, flags, today: today(), signs }); const cur = l.find((s) => s.id === pick) || l.find((s) => s.reco) || l[0]; pick = cur.id; const t0 = startDate(); const mine = { ...a, n: cur.n }; const st = P.stagesOf(mine, 6); const loss = d.goal === 'loss'; const nd = cur.need;
  const head = (s) => (loss ? (s.fast.reached ? P.span(s.fast.weeks, s.slow.weeks) : s.fast.long ? 'plus de 6 ans' : `jusqu’à ${kgT(s.fast.stall)} environ`) : `${plural(s.n, 'séance', 'séances')} par semaine à terme`);
  const why = cur.reco && cur.why.length ? `Je te le recommande parce que ${cur.why.join(' et que ')}.` : cur.reco ? 'C’est celui que je te recommande.' : 'Ce n’est pas celui que je te recommande, mais il reste prudent.';
  const target = !quiet && state.nutri.show !== false && nd.status === 'ok' ? nd.target : null; const marks = loss && cur.fast.points.length > 2 ? P.milestones({ from: d.kg, to: d.goalKg, fast: cur.fast, slow: cur.slow, start: t0 }) : [];
  const more = loss && cur.fast.reached ? (() => { const w = P.simulate({ sex: d.sex, age: d.age, heightCm: d.cm, kg: d.kg, goalKg: d.goalKg, activity: a.activity, pace: cur.pace, sportAt: (x, k) => { const s = P.stageAt(Math.floor(x / 4), mine); return P.sportPerDay(P.typesAt(mine, s.k), s.min, k) + P.sportPerDay(['cardio'], 20, k) * 7; } }); const g = cur.fast.weeks - w.weeks; return w.reached && g >= 4 ? `Marcher 20 minutes de plus chaque jour pourrait raccourcir cette durée d’environ ${P.span(g, g)}, sans manger moins.` : ''; })() : '';
  return `<div class="split"><div>${sec(loss ? `De ${kgT(d.kg)} à ${kgT(d.goalKg)}` : GOALS[d.goal][0], `<div class="opts" role="radiogroup" aria-label="Scénarios">${l.map((s) => `<label class="opt"><input type="radio" name="pw-scen" data-c="pwScen" value="${s.id}" ${s.id === cur.id ? 'checked' : ''}><span class="grow"><b>${s.name}</b>${s.reco ? ' <span class="tag sage" style="padding:2px var(--sp-2)">Conseillé</span>' : ''}<small class="num" style="font-weight:600;color:var(--ink)">${head(s)}</small><small>${s.text}</small></span></label>`).join('')}</div>
      <p class="muted" style="margin:var(--sp-4) 0 0">${esc(why)}${loss && !cur.fast.reached && !cur.fast.long ? ' À ce rythme, la marge devient trop petite avant ton but : plutôt que manger encore moins, on augmentera l’activité ou on ajustera le but en chemin.' : ''}</p>${more ? `<p class="hint" style="margin:var(--sp-3) 0 0">${more}</p>` : ''}`, { cls: 'act' })}
      ${sec('Tes premières semaines', `${stageList(st.slice(0, 4))}<p class="hint" style="margin:var(--sp-3) 0 0">Chaque étape dure au moins quatre semaines. Tu passes à la suivante seulement si tu en as envie et que tout va bien.</p>`)}</div>
    <div>${marks.length ? sec('Tes étapes', `${planChart({ fast: cur.fast.points, slow: cur.slow.points, start: t0, marks })}<p class="hint" style="margin:var(--sp-2) 0 var(--sp-4)">En haut de la zone, un rythme plus lent, avec des semaines normales. En bas, tout se passe comme prévu.</p>${milestoneList(marks)}<p class="hint" style="margin:var(--sp-3) 0 0">Ce sont des estimations, pas des promesses. Elles se recalculent avec tes pesées.</p>`) : ''}
      ${target ? sec('Dans ton assiette', `<div class="need"><b class="num">${fmtNum(target.lo, 0)} à ${fmtNum(target.hi, 0)}</b><span>kcal par jour au départ</span></div><div class="kv"><div><span>Protéines</span><b class="num">${target.prot ? `${target.prot[0]} à ${target.prot[1]} g` : 'À voir avec ton médecin'}</b></div><div><span>Dépense estimée</span><b class="num">${fmtNum(nd.e.lo, 0)} à ${fmtNum(nd.e.hi, 0)} kcal</b></div></div><p class="hint" style="margin:var(--sp-3) 0 0">${nd.notes.includes('floor') ? 'Le repère est relevé pour ne pas descendre trop bas. ' : ''}Ce repère bouge avec ton poids et ton activité. Tes menus s’y adaptent.</p>`) : ''}
      ${sec('On commence quand ?', `<div class="segmented"><button data-a="pwStart" data-v="now" aria-pressed="${start === 'now'}">Aujourd’hui</button><button data-a="pwStart" data-v="mon" aria-pressed="${start === 'mon'}">Lundi ${esc(shortDate(monday()).replace(/\.$/, ''))}</button></div>
      <button class="btn block" style="margin-top:var(--sp-4)" data-a="pwOk">Commencer ce programme</button><button class="txt-btn" style="justify-content:center;width:100%" data-a="pwGo" data-v="0">Modifier mes réponses</button>
      <p class="hint" style="margin:var(--sp-2) 0 0">${state.programs.some((x) => x.active) ? 'Ton programme de « Mes séances » se met de côté. Il reprend sa place si tu arrêtes celui-ci. ' : ''}Tes séances, ton historique et tes vidéos restent en place. Ce programme ne remplace pas un avis médical.</p>`)}</div></div>`;
}
const monday = () => addDays(weekStart(today()), 7); const startDate = () => (start === 'mon' ? monday() : today());

const SUB = { but: 'On part de ce que tu veux, pas de tes habitudes d’aujourd’hui.', toi: 'Pour estimer ce que ton corps dépense.', jour: 'Une journée ordinaire suffit.', forme: 'Pour commencer au bon niveau, sans te mettre dans le rouge.', rythme: 'La régularité compte plus que la quantité.', envies: 'On tient mieux ce qui fait plaisir.', corps: 'Pour adapter, et savoir quand passer la main.', table: 'Des repas complets, qui rassasient.', plan: 'Tu peux tout changer avant de commencer, et après aussi.' };
export async function wizardView() {
  [ms, workouts] = await Promise.all([allMeasurements(), allWorkouts()]); if (!state.prog.draft) { await saveProg({ draft: await fresh(state.prog.a) }); step = 0; pick = null; } const d = D(); step = Math.min(STEPS.length - 1, d.step || 0); const [k, title] = STEPS[step];
  const view = k === 'plan' ? planView(d) : `<div class="narrow">${VIEW[k](d)}<div class="grid-2" style="margin-top:var(--sp-4)">${step ? '<button class="btn secondary" data-a="pwBack">Retour</button>' : `<a class="btn secondary" href="#/${prog() ? 'programme' : 'accueil'}">Plus tard</a>`}<button class="btn" data-a="pwNext">${step === STEPS.length - 2 ? 'Voir ma proposition' : 'Continuer'}</button></div></div>`;
  return page(banner({ tone: 'peach', back: prog() ? 'programme' : 'accueil', over: k === 'plan' ? '' : `Étape ${step + 1} sur ${STEPS.length - 1}`, title, sub: SUB[k], art: step === 0 ? figure('@salut', { live: true }) : '', extra: k === 'plan' ? '' : `<div style="margin-top:var(--sp-4);max-width:320px">${bar((step + 1) / (STEPS.length - 1))}</div>` }), view);
}

// Ce qui est tapé est lu avant tout nouvel affichage
function read() { const x = {}; for (const [id, k] of [['pw-goalkg', 'goalKg'], ['pw-age', 'age'], ['pw-cm', 'cm'], ['pw-kg', 'kg'], ['pw-chair', 'chair']]) if (document.getElementById(id)) x[k] = num(id); return x; }
const cast = { activity: Number, exp: Number, min: Number, sleep: Number, days: Number };
const set = async (k, v) => { await put({ ...read(), [k]: cast[k] ? cast[k](v) : v }); app.refresh(); };
function missing(k, d) {
  if (k === 'but') return !d.goal ? 'Choisis un but' : d.goal === 'loss' && !(d.goalKg >= 30 && d.goalKg <= 300) ? 'Indique le poids que tu vises' : '';
  if (k === 'toi') return !(d.age >= 10 && d.age <= 110) ? 'Vérifie ton âge' : !(d.cm >= 120 && d.cm <= 230) ? 'Vérifie ta taille, en centimètres' : !(d.kg >= 30 && d.kg <= 300) ? 'Vérifie ton poids, en kilos' : '';
  if (k === 'jour') return d.activity ? '' : 'Choisis ce qui te ressemble le plus'; if (k === 'forme') return !d.walk ? 'Dis-moi pour la marche' : d.exp == null ? 'Dis-moi pour le renforcement' : '';
  if (k === 'rythme') return d.days.length < Math.min(d.n, 6) ? `Choisis au moins ${d.n} jours possibles` : ''; if (k === 'corps') return d.sleep ? '' : 'Indique tes nuits, même à peu près'; return '';
}
const go = async (n, patch = {}) => { await put({ ...patch, step: Math.max(0, Math.min(STEPS.length - 1, n)) }); app.refresh(); scrollTo(0, 0); };
export const wizardActions = {
  async pwNext() { const x = read(); const m = missing(STEPS[step][0], { ...D(), ...x }); if (m) { await put(x); toast(m, 'info'); return; } await go(step + 1, x); },
  pwBack: () => go(step - 1, read()), pwGo: (el) => go(Number(el.dataset.v)), pwSeg: (el) => set(el.dataset.k, el.dataset.v), pwStress: (el) => set('stress', Number(el.dataset.v)),
  pwChip(el) { const { k } = el.dataset; const v = cast[k] ? cast[k](el.dataset.v) : el.dataset.v; const cur = D()[k] || []; const l = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]; if (k === 'habits' && l.length > 2) l.shift(); return set1(k, l); },
  pwStep(el) { const { k } = el.dataset; const lim = { n: [1, 6], now: [0, 7] }[k]; return set1(k, Math.max(lim[0], Math.min(lim[1], (D()[k] || 0) + Number(el.dataset.d)))); },
  pwAlt: async (el) => { const { v, kg } = el.dataset; await put(v === 'low' ? { goalKg: Number(kg) } : { goal: v }); app.refresh(); scrollTo(0, 0); },
  pwStart(el) { start = el.dataset.v; app.refresh(); },
  async pwOk(el) {
    if (el.disabled) return; el.disabled = true; const d = D(); const prof = body(d); const s = P.scenarios({ profile: prof, kg: d.kg, a: answers(d), flags: d.flags, today: today() }).find((x) => x.id === pick);
    await saveProfile({ sex: d.sex, age: d.age, heightCm: d.cm, ...(d.exp != null ? { sportLevel: d.exp + 1 } : {}) }); await saveNutri({ flags: d.flags }); const last = currentKg(ms);
    if (d.kg !== last.kg || !last.date) { const same = ms.find((m) => m.date === today()); await addMeasurement({ ...(same || {}), date: today(), weight: Math.round(d.kg * 10) / 10 }); }
    const tests = d.chair > 0 ? [...(state.prog.tests || []), { date: today(), chair: Math.round(d.chair) }] : state.prog.tests || []; const t0 = startDate();
    await createProgram({ a: { ...answers(d, { n: s.n }) }, pace: s.pace, kg: d.kg, goalKg: d.goalKg, start: t0 }); await saveProg({ tests }); toast(t0 === today() ? 'Ton programme est prêt' : `Rendez-vous ${longDate(t0).toLowerCase()}`); app.go('programme');
  },
};
const set1 = async (k, v) => { await put({ ...read(), [k]: v }); app.refresh(); };
export const wizardChanges = {
  pwSet: (el) => set(el.dataset.k, el.value), pwScen(el) { pick = el.value; app.refresh(); }, pwWarn: (el) => set1('warn', el.checked), pwClear: (el) => set1('cleared', el.checked),
  pwTog(el) { const l = D()[el.dataset.k] || []; return set1(el.dataset.k, el.checked ? [...l, el.value] : l.filter((x) => x !== el.value)); },
  async pwCycle(el) { await put(read()); await saveProfile({ physio: { ...(state.profile.physio || {}), mode: el.value || null, at: Date.now() } }); },
};
