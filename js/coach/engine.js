// Coach local : répond à partir de TES données, sans IA et sans réseau.
// La phrase est comprise dans understand.js ; ici, une fonction par intention.
// Toujours vrai : blessures, matériel, exercices et aliments écartés sont respectés,
// aucune charge ni aucun prix n'est inventé, et ce qui manque est dit.
import { esc, plural, fmtNum } from '../core/ui.js';
import { state, numbersOn } from '../core/state.js';
import { today, addDays, diffDays, jsDay, dayName, shortDate, monthKey, monthName, weekStart } from '../core/dates.js';
import { plannedWorkout, workoutsOn } from '../core/stats.js';
import { exHistory, setsText, fits, allowed, whyNot, alternatives, gearText, minutesOf, shortTimes } from '../core/training.js';
import { record, smallWins } from '../core/wins.js';
import { candidates } from '../core/shopping.js';
import { understand as readCraving, search } from '../core/cravings.js';
import { musclesOf, monthReport } from '../core/report.js';
import { limits, nextStep, walksOf } from '../core/walk.js';
import * as run from '../core/run.js';
import { weightTrend } from '../core/energy.js';
import { paused, current } from '../core/pause.js';
import { EX } from '../data/exercises.js';
import { ING, parts } from '../data/ingredients.js';
import { R, agrees } from '../data/recipes.js';
import { WK } from '../data/workouts.js';
import { GROUPS, MUSCLES } from '../data/library.js';
import { activeInjuries, injuryName, verdict, loadOf, BODY_BY } from '../data/injuries.js';
import { understand, pathIn, figureIn } from './understand.js';
import { figureInfo, reqText } from '../core/calis.js';
import { PATH } from '../data/paths.js';
import { mine } from '../core/coaching.js';
import { CATS as VCATS } from '../core/videos.js';
import { tracks } from '../core/cycle.js';
import { match, plain } from '../core/body.js';

const fmt1 = (n) => (n == null ? '—' : fmtNum(n, 1));
const p = (t) => `<p>${t}</p>`; const note = (t) => `<p class="subtle">${t}</p>`;
const list = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const link = (href, t) => `<a href="#/${href}">${t}</a>`;
const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const exLink = (id) => link(`sport/exercice/${id}`, esc(EX[id].name));
const when = (d) => { const n = diffDays(d, today()); return n === 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 7 ? `${low(dayName(d))} dernier` : `le ${shortDate(d)}`; };
const ahead = (n, d) => (n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : low(dayName(d)));

export const QUICK_QUESTIONS = [
  'Quelle est ma prochaine séance ?',
  'Que cuisiner ce soir ?',
  'Mon bilan de la semaine',
  'Mes records',
  'Je n’ai pas la motivation',
  'J’ai seulement 10 minutes',
  'J’ai mal quelque part',
  'Faire mes courses avec 20 €',
  'Reprendre après une pause',
];

// ---------- Séances ----------
const injuryNames = () => activeInjuries(state.profile.injuries).map((i) => low(injuryName(i)));
function wantedDay(u) { // date visée par la phrase, ou null
  if (!u.day) return null; const t = today();
  return u.day.js == null ? addDays(t, u.day.add) : addDays(t, (u.day.js - jsDay(t) + 7) % 7);
}
function sessionLine(w, d, n) {
  const go = w.prog ? link(`programme/seance/${w.date}`, 'Voir la séance') : w.custom ? link(`sport/modele/${w.id}`, 'Voir la séance') : link(`seance/${w.id}/full`, 'Voir la séance');
  const inj = injuryNames();
  return `${p(`${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : `${dayName(d)}`} : <b>${esc(w.name)}</b>${w.prog ? `, ${w.minutes} min, dans « Mon programme »` : w.custom ? ` (programme « ${esc(w.tagline)} »)` : ''}.`)}${inj.length && (!w.custom || (w.prog && w.session.items.length)) ? p(`Elle tient compte de ce que tu as noté : ${esc(inj.join(', '))}.`) : ''}${p(go)}`;
}
const pday = (d) => shortDate(d).replace(/\.$/, '');
function pauseTalk() {
  const x = current(); const go = p(link('reglages/pause', x ? 'Gérer ma pause' : 'Ouvrir le mode pause'));
  if (x) return `${p(x.on ? `Tu es déjà en pause${x.end ? `, jusqu’à la reprise le ${pday(x.end)}` : ', sans date de reprise'}. Rien n’est attendu, et tout reste utilisable.` : `Une pause est prévue à partir du ${pday(x.from)}.`)}${go}`;
  return `${p('Bonne idée, une pause fait partie du chemin. Tu choisis ce qui s’arrête (menus, courses, séances, objectifs) et pour combien de temps.')}${p('Ces jours ne compteront pas dans tes bilans, et ton historique reste entier.')}${go}`;
}
function nextSession(u, c) {
  const t = today(); const d = wantedDay(u); const past = d && d < t;
  if (past) return lastSession(u, c);
  if (paused('seances', d || t)) { const x = current(); return `${p(`Ton programme est en pause${x?.end ? `. Il reprend le ${pday(x.end)}` : ''}. Rien à rattraper.`)}${p(`${link('sport', 'Bouger quand même')} · ${link('reglages/pause', 'Gérer ma pause')}`)}`; }
  if (d) {
    const n = diffDays(t, d); const w = plannedWorkout(d, state.profile);
    const done = n === 0 ? workoutsOn(t, c.workouts) : [];
    if (done.length) return `${p(`Aujourd’hui, c’est déjà fait : <b>${esc(done[0].title || 'une activité')}</b>. Le reste de la journée peut être du repos.`)}${upcoming(1)}`;
    const r = runOnDay(d, c); const jog = r ? p(`${w ? 'Et une' : `${n === 0 ? 'Aujourd’hui' : n === 1 ? 'Demain' : dayName(d)} : une`} course à pied, <b>${esc(low(r.s.name))}</b>. ${link('sport/course', 'Voir la course')}`) : runLater(d) ? p(`${w ? 'C’est aussi' : `${n === 1 ? 'Demain' : dayName(d)} : c’est`} un jour de course à pied. La séance se précise lundi, selon ta semaine. ${link('sport/course', 'Voir le programme')}`) : '';
    if (w) return sessionLine(w, d, n) + jog; if (jog) return jog;
    return `${p(`Rien de prévu ${ahead(n, d)}, c’est un jour de repos. Une marche ou des étirements restent possibles si tu en as envie.`)}${upcoming(n + 1)}`;
  }
  return upcoming(workoutsOn(t, c.workouts).length ? 1 : 0) || `${p('Aucun jour de sport n’est choisi pour le moment.')}${p(`${link('reglages/sport', 'Choisir mes jours')} · ${link('sport', 'Lancer une séance maintenant')}`)}`;
}
function upcoming(from) {
  for (let n = from; n < from + 7; n++) { const d = addDays(today(), n); const w = plannedWorkout(d, state.profile); if (w) return sessionLine(w, d, n); }
  return '';
}
function lastSession(u, c) {
  const d = wantedDay(u); const w = d ? workoutsOn(d, c.workouts)[0] : c.workouts[0];
  if (!w) return p(d ? `Rien n’est noté ${when(d)}. Si tu as bougé, tu peux l’ajouter dans ${link('sport/activite', 'Activité')}.` : `Aucune séance notée pour l’instant. ${link('sport', 'Choisir la première')}`);
  const ids = [...new Set((w.ex || []).filter((i) => i.sets?.length).map((i) => i.ex))].filter((id) => EX[id]);
  const min = w.durationMin || w.minutes;
  return `${p(`${d ? 'Tu as noté' : 'Ta dernière séance'} : <b>${esc(w.title || 'Activité')}</b>, ${when(w.date)}${min ? `, ${Math.round(min)} min` : ''}.`)}
    ${ids.length ? list(ids.slice(0, 5).map((id) => `${esc(EX[id].name)} : ${setsText(exHistory(id, [w])[0])}`)) : ''}${p(link('sport/historique', 'Voir l’historique'))}`;
}

// ---------- Records ----------
function records(u, c) {
  const line = (r) => `<b>${esc(EX[r.id].name)}</b> : ${r.text} <span class="subtle">(${when(r.date)})</span>`;
  if (u.ex.length) {
    const l = u.ex.map((id) => record(id, c.workouts)).filter(Boolean);
    if (!l.length) return `${p(`Je n’ai aucune performance notée pour ${u.ex.length === 1 ? `<b>${esc(EX[u.ex[0]].name)}</b>` : 'cet exercice'}.`)}${p(`${exLink(u.ex[0])}`)}`;
    const one = l.length === 1 && l[0]; const last = one && one.last;
    return `${p('Ta meilleure performance notée :')}${list(l.slice(0, 5).map(line))}${one && one.n > 1 && last.date !== one.date ? p(`La dernière fois, ${when(last.date)} : ${setsText(last)}.`) : ''}${p(exLink(l[0].id))}`;
  }
  const count = {}; for (const w of c.workouts) for (const id of new Set([...(w.ex || []).map((i) => i.ex), ...(w.results || []).map((r) => r.exId)])) if (EX[id] && EX[id].kind !== 'mob') count[id] = (count[id] || 0) + 1;
  const l = Object.keys(count).map((id) => record(id, c.workouts)).filter((r) => r && r.n > 1).sort((a, b) => (/kg/.test(b.text) - /kg/.test(a.text)) || b.n - a.n).slice(0, 5);
  if (!l.length) return p('Il me faut au moins deux séances avec le même exercice pour parler de record. Note tes répétitions ou tes charges, et je pourrai te répondre.');
  return `${p('Tes meilleures performances, sur les exercices que tu fais le plus :')}${list(l.map(line))}${note('Demande-moi un exercice précis, par exemple « mon record à la planche ».')}`;
}

// ---------- Exercices ----------
const place = (u) => u.place || 'maison';
const PLACE = { maison: 'à la maison, avec ton matériel', salle: 'en salle', dehors: 'dehors' };
const soft = (id) => (verdict(id, state.profile.injuries) === 'light' ? ', en douceur' : '');
function muscle(u) {
  const at = place(u); const pool = Object.values(EX).filter((e) => u.muscles.groups.includes(e.group) && !e.custom && !e.tech);
  const here = pool.filter((e) => fits(e, at)); const ok = here.filter(allowed); const lvl = state.profile.sportLevel || 1;
  const score = (e) => (state.exPrefs[e.id]?.fav ? -5 : 0) + (soft(e.id) ? 4 : 0) + Math.max(0, e.lvl - lvl) * 3 + (e.kind === 'poly' ? -1 : 0);
  ok.sort((a, b) => score(a) - score(b)); const out = here.length - ok.length; const inj = injuryNames();
  if (!ok.length) return `${p(`Je n’ai rien à te proposer pour ${u.muscles.label} ${PLACE[at]}${out ? ' sans solliciter une zone à protéger ou un exercice que tu as écarté' : ''}.`)}${p(link('sport/exercices', 'Voir tous les exercices'))}`;
  return `${p(`Pour ${u.muscles.label}, ${PLACE[at]} :`)}${list(ok.slice(0, 4).map((e) => `${exLink(e.id)} <span class="subtle">(${esc(gearText(e).toLowerCase())}${soft(e.id)})</span>`))}
    ${out && inj.length ? note(`${plural(out, 'exercice écarté', 'exercices écartés')} selon tes préférences et ce que tu as noté (${esc(inj.join(', '))}).`) : ''}${p(link('sport/mes-seances', 'En faire une séance'))}`;
}
function alternative(u, c) {
  if (!u.ex.length) return `${p('Dis-moi quel exercice tu veux remplacer, par exemple « remplacer la planche ».')}${p(link('sport/exercices', 'Voir les exercices'))}`;
  const id = u.ex[0]; const r = alternatives(id, { place: u.place || (fits(EX[id], 'maison') ? 'maison' : 'salle') });
  if (!r.list.length) return `${p(`Je ne trouve pas de remplaçant pour <b>${esc(EX[id].name)}</b> qui respecte tes blessures, tes préférences et ton matériel.`)}${p(exLink(id))}`;
  return `${p(`À la place de <b>${esc(EX[id].name)}</b> :`)}${list(r.list.slice(0, 3).map((x) => `${exLink(x.e.id)} <span class="subtle">(${x.tier === 'equiv' ? 'mêmes muscles' : 'mouvement proche'}${soft(x.e.id)})</span>`))}
    ${note('Les charges ne se reprennent pas d’un exercice à l’autre : commence léger.')}${/\bmal\b|\bdouleur/.test(u.q) ? p('Si l’exercice te fait mal, arrête-le et note la zone dans ' + link('sport/blessures', 'Blessures') + '.') : ''}`;
}
function howto(u) {
  if (u.ex.length > 1) return `${p('J’en connais plusieurs :')}${list(u.ex.slice(0, 5).map(exLink))}`;
  const e = EX[u.ex[0]]; const no = whyNot(e);
  return `${p(`<b>${esc(e.name)}</b>`)}${e.steps?.length ? list(e.steps.slice(0, 4).map(esc)) : ''}${e.err?.length ? p(`À éviter : ${esc(low([].concat(e.err)[0]))}`) : ''}${no ? p(`Attention : ${esc(low(no))}.`) : ''}${p(link(`sport/exercice/${e.id}`, 'Voir le mouvement'))}`;
}

function zone(u) { // exercices qui ne sollicitent pas du tout la zone citée
  const z = BODY_BY[u.zone]; const at = place(u); const noted = activeInjuries(state.profile.injuries).some((i) => i.zone === u.zone);
  const ok = Object.values(EX).filter((e) => !e.custom && !e.tech && e.kind !== 'mob' && fits(e, at) && allowed(e) && !loadOf(e.id)[u.zone]).sort((a, b) => a.lvl - b.lvl);
  const seen = new Set(); const l = ok.filter((e) => !seen.has(e.group) && seen.add(e.group)).slice(0, 4);
  return `${l.length ? `${p(`Sans solliciter la zone « ${esc(low(z.label))} », ${PLACE[at]} :`)}${list(l.map((e) => `${exLink(e.id)} <span class="subtle">(${esc(low(GROUPS[e.group]))})</span>`))}` : ''}${p(noted ? 'Cette zone est déjà notée : tes séances en tiennent compte.' : `Si cette zone te gêne, note-la dans ${link('sport/blessures', 'Blessures')} et tes séances s’adapteront.`)}${note('En cas de douleur, demande l’avis d’un médecin ou d’un kiné.')}`;
}

// ---------- Cuisine ----------
const SLOT = { breakfast: 'au petit-déjeuner', lunch: 'à midi', dinner: 'ce soir', snack: 'en collation', lunchDessert: 'en dessert à midi', dinnerDessert: 'en dessert ce soir' };
function cook(u, c) {
  const t = today(); const d = wantedDay(u) && wantedDay(u) >= t ? wantedDay(u) : t; const n = diffDays(t, d);
  const h = new Date().getHours(); const slot = u.slot === 'dessert' ? (n || h >= 15 ? 'dinnerDessert' : 'lunchDessert') : u.slot || (/\bfaim\b|\bfringale\b|\bgrignot/.test(u.q) ? 'snack' : n || h < 15 ? (n ? 'dinner' : h < 10 ? 'breakfast' : 'lunch') : 'dinner');
  if (u.missed && !(u.missed.said === 'mes' || /placard|frigo|restes?/.test(u.missed.said))) return `${p(u.missed.no ? `Je ne sais pas trier mes recettes « sans ${esc(u.missed.said)} », et je préfère te le dire plutôt que de me tromper.` : `Je ne trouve pas « ${esc(u.missed.said)} » dans les ingrédients de mes recettes.`)}${p(link('nutrition/recettes', 'Voir toutes les recettes'))}`;
  const label = n ? `${ahead(n, d)} ${slot === 'dinner' ? 'soir' : SLOT[slot]}` : SLOT[slot];
  const free = u.with.length || u.without.length || u.quick || u.protein; const out = [];
  const plan = c.plans.flatMap((x) => Object.entries(x.days || {})).find(([k]) => k === d)?.[1] || {};
  const log = n ? null : c.day.meals?.[slot]; const m = plan[slot]; const cur = m && R[m.r];
  if (!free && log?.status === 'other') out.push(p(`Tu as noté un repas pris autrement ${label}, rien à préparer.`));
  else if (!free && log?.status) out.push(p(`Ton repas ${label} est déjà noté. Pour une autre fois :`));
  else if (!free && cur) out.push(p(`Au menu ${label} : <b>${link(`nutrition/recette/${cur.id}`, esc(cur.name))}</b>${m.leftover ? ', il te reste une portion déjà prête' : cur.dish ? ', un de tes plats' : `, ${cur.time} min`}.${agrees(cur, state.profile) ? '' : ' Il contient un aliment que tu as écarté : tu peux le changer dans le ' + link('nutrition/planning', 'planning') + '.'}`));
  const has = (r, g) => parts(r).some((x) => g.ids.includes(x.id)); const pantry = state.pantry || {};
  const used = new Set(Object.values(plan).map((x) => x?.r)); // pas deux fois le même jour
  let pool = candidates(slot, state.profile).filter((r) => !u.without.some((g) => has(r, g)) && !(u.min && r.time > u.min) && !(u.quick && r.time > 15) && !(u.protein && !r.balance.includes('proteines')));
  const hits = (r) => u.with.filter((g) => has(r, g)).length;
  if (u.with.length) pool = pool.filter(hits);
  const info = (r) => { const need = parts(r).filter((x) => x.aisle !== 'placard'); const got = need.filter((x) => (pantry[x.key] && pantry[x.key].qty !== 0) || u.with.some((g) => g.ids.includes(x.id))); return { r, got, miss: need.filter((x) => !got.includes(x)), v: hits(r) * 10 + got.length * 2 - need.length * 0.6 - r.time / 30 - (used.has(r.id) && !u.with.length ? 20 : 0) }; };
  const best = pool.map(info).filter((x) => x.r.id !== cur?.id || free).sort((a, b) => b.v - a.v).slice(0, 3);
  const names = (l) => l.map((x) => esc(low(x.name))).join(', ');
  const ask = [u.with.length && `avec ${esc(u.with.map((g) => g.said).join(', '))}`, u.without.length && `sans ${esc(u.without.map((g) => g.said).join(', '))}`, u.min && `en ${u.min} min ou moins`, !u.min && u.quick && 'en 15 min ou moins', u.protein && 'avec des protéines'].filter(Boolean).join(', ');
  if (!best.length) out.push(p(`Aucune de mes recettes ne correspond${ask ? ` (${ask})` : ''}. ${link('nutrition/recettes', 'Voir toutes les recettes')} · ${link('nutrition/planb', 'Voir le plan B')}`));
  else {
    out.push(p(free ? `Voici ce que je te propose ${label} ${ask ? `(${ask})` : ''} :` : cur ? 'Autres idées :' : `Des idées ${label} :`));
    out.push(list(best.map((x) => `${link(`nutrition/recette/${x.r.id}`, esc(x.r.name))}, ${x.r.time} min${x.got.length ? `<br><span class="subtle">Tu as : ${names(x.got)}${x.miss.length ? `. Il faut : ${names(x.miss)}` : '. Tout y est'}</span>` : ''}`)));
  }
  if (u.with.length > 1 && best.length && hits(best[0].r) < u.with.length) out.push(note('Aucune recette ne réunit tout ce que tu as cité : voici les plus proches.'));
  if (u.without.length) out.push(note('Je lis les ingrédients des recettes, pas les allergènes ni les traces. En cas d’allergie, vérifie toujours les étiquettes.'));
  else if (!Object.keys(pantry).length && !u.with.length) out.push(note(`Remplis ${link('nutrition/placards', 'Ce que j’ai déjà')} et je partirai de ce que tu as déjà.`));
  return out.join('');
}
function craving(u) { // même moteur que la page « J'ai envie de… » : goûts et matériel respectés
  const cx = { today: today(), pantry: state.pantry || {}, prices: state.prices, tier: state.settings.priceTier, store: state.profile.stores?.[0] || null, memo: new Map() };
  const { list: found, near, blocked } = search(readCraving(u.said), { profile: state.profile, cx });
  const more = p(link(`nutrition/envies?q=${encodeURIComponent(u.said)}`, 'Voir plus et affiner'));
  if (!found.length) return `${p(blocked.length ? 'J’ai une recette pour ça, mais pas avec le matériel que tu as noté.' : 'Je n’ai pas de recette qui corresponde à cette envie.')}${more}`;
  return `${p(near ? 'Rien ne réunit tout ce que tu as cité. Les plus proches :' : 'Bonne idée. Voici de quoi te faire plaisir :')}${list(found.slice(0, 3).map((x) => `${link(`nutrition/recette/${x.r.id}`, esc(x.r.name))}, ${x.time} min`))}${more}`;
}
function dislike(u) {
  const known = (state.profile.dislikes || []).length;
  return `${p(`Ajoute <b>${esc(u.with.map((g) => g.said).join(', '))}</b> dans « Je n’aime pas » et les recettes qui en contiennent seront écartées.`)}${known ? note(`Déjà écarté : ${esc(state.profile.dislikes.join(', '))}.`) : ''}${p(link('reglages', 'Ouvrir les réglages'))}`;
}

// ---------- Bilans ----------
function weekly(c) {
  const w = c.week; const of = (n) => (n == null ? ' (objectif en pause)' : ` sur ${n}`);
  const parts = [];
  parts.push(`<p>Voici ta semaine jusqu’ici :</p><ul>
    <li><b>${w.sessions}</b> ${w.sessions > 1 ? 'séances ou activités' : 'séance ou activité'}${of(w.goals.sessions)}</li>
    <li><b>${w.checkins}</b> ${w.checkins > 1 ? 'check-ins' : 'check-in'}${of(w.goals.checkins)}</li>
    <li><b>${w.waterDays}</b> ${w.waterDays > 1 ? 'jours' : 'jour'} avec l’objectif d’eau atteint${of(w.goals.waterDays)}</li></ul>`);
  if (c.avg14.energy != null) parts.push(`<p>Sur 14 jours, ton énergie moyenne est de <b>${fmt1(c.avg14.energy)}/5</b>${c.avg14.sleep != null ? ` et tu dors en moyenne <b>${fmt1(c.avg14.sleep)} h</b>` : ''}.</p>`);
  const done = Object.values(w.done).filter(Boolean).length;
  parts.push(`<p>${done === 3 ? 'Tes trois objectifs de la semaine sont atteints.' : done ? 'Tu as déjà coché une partie de tes objectifs. Le reste n’est pas une obligation, c’est une possibilité.' : w.goals.sessions == null ? 'Tu es en pause : rien n’est attendu cette semaine.' : 'La semaine n’est pas finie, et une seule séance courte suffit à la rendre positive.'}</p>`);
  return parts.join('');
}

function progress(c) {
  const l = smallWins({ days: c.days, workouts: c.workouts, profile: state.profile, goals: state.weeklyGoals, habits: state.habits });
  const mk = monthKey(today()); const month = c.workouts.filter((w) => monthKey(w.date) === mk).length;
  return `${l.length ? `${p('Voici ce que je lis dans tes notes :')}${list(l.map((x) => `<b>${esc(x.text)}</b> <span class="subtle">(${esc(low(x.sub))})</span>`))}` : p('Je n’ai pas encore de comparaison récente à te montrer. Les changements se voient sur plusieurs semaines, pas d’un jour à l’autre.')}
    ${c.workouts.length ? p(`${plural(month, 'séance ou activité', 'séances et activités')} ce mois-ci, ${c.workouts.length} en tout.`) : ''}${p(link('progres', 'Voir mes progrès'))}`;
}
function worked(c) {
  const m = musclesOf(c.workouts.filter((w) => w.date >= weekStart(today())));
  return `${m.main.length ? `${p('Cette semaine, tu as travaillé :')}${list(m.main.slice(0, 6).map(([k, n]) => `<b>${MUSCLES[k]}</b>, ${plural(n, 'série', 'séries')}`))}` : p(m.heart ? 'Cette semaine, tu as surtout travaillé ton souffle.' : 'Rien n’est encore noté cette semaine.')}${p(link('sport', 'Voir la silhouette'))}`;
}
function monthly(c) {
  const r = monthReport(monthKey(today()), { days: c.days, workouts: c.workouts, habits: state.habits, profile: state.profile }); const x = r.cur;
  if (r.empty) return `${p('Le mois commence, il n’y a pas encore grand-chose à raconter.')}${p(link('progres/bilan', 'Ouvrir le bilan du mois'))}`;
  return `${p(`${monthName(r.mk)}, jusqu’ici :`)}${list([`<b>${x.sessions}</b> ${x.sessions > 1 ? 'séances et activités' : 'séance ou activité'}, ${x.minutes} min en mouvement`, r.prev && `aux mêmes dates le mois d’avant : ${r.prev.sessions}`, r.wins.length && `en progrès : ${esc(r.wins.slice(0, 2).map((g) => EX[g.id].name).join(', '))}`].filter(Boolean))}${p(link('progres/bilan', 'Ouvrir le bilan du mois'))}`;
}
function weight(c) {
  if (!numbersOn()) return p(`Tu as choisi de ne pas afficher ces chiffres, je n’en parle donc pas. Ton énergie, ton sommeil et tes séances disent aussi beaucoup. ${link('progres', 'Voir mes progrès')}`);
  const t = weightTrend(c.measurements, today());
  const say = !t ? 'Il me faut au moins trois pesées réparties sur deux semaines pour parler de tendance. Une pesée isolée varie avec l’eau, le sel, le cycle ou l’heure.'
    : Math.abs(t.week) < 0.1 ? `Sur tes ${t.n} dernières pesées, ton poids est <b>stable</b>.` : `Sur tes ${t.n} dernières pesées, la tendance est d’environ <b>${t.week > 0 ? '+' : '−'}${fmt1(Math.abs(t.week))} kg par semaine</b>. C’est une estimation, pas une valeur exacte.`;
  return `${p(say)}${t?.fast ? p('C’est une baisse rapide. Mange à ta faim, et parles-en à un médecin si elle n’est pas voulue ou si tu ressens de la fatigue.') : ''}${p(link('progres/poids', 'Voir la courbe'))}`;
}
function walking(c) {
  const lim = limits({ injuries: state.profile.injuries, prefs: state.walkPrefs || {}, workouts: c.workouts }); const l = walksOf(c.workouts); const step = nextStep(c.workouts, lim);
  return `${p(l.length ? `Ta dernière marche guidée date d’${when(l[0].date) === 'hier' ? 'hier' : when(l[0].date) === 'aujourd’hui' ? 'aujourd’hui' : `il y a ${diffDays(l[0].date, today())} jours`}.` : 'La marche compte autant qu’une séance, et tu peux la faire à ton rythme.')}
    ${lim.gentle ? p('D’après ce que tu as noté, je reste sur des allures douces.') : step ? p(`Tes derniers parcours se sont bien passés : tu peux essayer « ${esc(step.to.name)} » si tu en as envie.`) : ''}${p(link('sport/marche', 'Choisir une marche'))}`;
}

const freeze = (d) => paused('seances', d); const legs = () => run.runLimits({ injuries: state.profile.injuries, flags: state.nutri?.flags, restricted: state.walkPrefs?.restricted, cleared: state.run.cleared });
const runOnDay = (d, c) => { if (legs().stop) return null; const x = run.plannedOn(run.sync(state.run, c.workouts, today(), freeze) || state.run, d, c.workouts, today(), freeze); return x && !x.done ? x : null; };
// La semaine prochaine n'est décidée que lundi, selon celle-ci : on annonce le jour, pas le contenu
const runLater = (d) => !legs().stop && run.on(state.run) && !state.run.finished && weekStart(d) > weekStart(today()) && state.run.days.includes(jsDay(d)) && !freeze(d);
function running(u, c) {
  const lim = legs(); const r = state.run; const v = run.vmaNow(r, c.workouts);
  if (lim.stop) return `${p('D’après ce que tu as noté, demande d’abord l’avis d’un médecin ou d’un kiné avant de courir : la course ajoute des chocs.')}${p(`${link('sport/marche', 'Marcher en attendant')} · ${link('sport/course', 'Ouvrir la course à pied')}`)}`;
  if (/\bvma\b|\ballures?\b/.test(u.q)) return `${p(v ? `Ta VMA ${v.known ? 'indiquée' : 'estimée'} est de <b>${fmt1(v.v)} km/h</b>, le ${pday(v.date)}. C’est un repère de terrain, pas une mesure de laboratoire.` : 'La VMA est la vitesse à laquelle ton corps utilise le plus d’oxygène. Elle s’estime avec un test de six minutes, et elle n’est pas nécessaire pour commencer.')}${p(`${link('sport/course/allures', 'Mes allures')} · ${link('sport/course/test', 'M’évaluer')}`)}`;
  if (!run.on(r) || r.finished) return `${p('Je peux te proposer un programme progressif, même si tu n’as jamais couru : on alterne marche et course, deux ou trois fois par semaine.')}${p(link('sport/course', 'Ouvrir la course à pied'))}`;
  let next = null; let at = null; for (let n = 0; n < 7 && !next; n++) { at = addDays(today(), n); next = runOnDay(at, c); }
  return `${p(`Ton objectif : <b>${esc(low(run.GOALS[r.goal]))}</b>.`)}${p(next ? `Prochaine course : <b>${esc(low(next.s.name))}</b>, ${at === today() ? 'aujourd’hui' : dayName(at).toLowerCase()}, environ ${Math.round(run.totalSec(next.s.blocks) / 60)} min.` : freeze(today()) ? 'Ton programme est en pause, rien n’est attendu.' : 'Plus rien de prévu cette semaine, le repos fait partie de l’entraînement. La suite se précise lundi.')}${p(link('sport/course', 'Voir mon programme'))}`;
}

// ---------- Conseils ----------
function motivation(c) {
  const wk = WK[c.plannedToday] || WK.A;
  return `<p>C’est normal de ne pas avoir envie. La motivation arrive souvent <b>après</b> avoir commencé, pas avant.</p>
    <ul><li>Mets juste ta tenue et déroule ton tapis.</li>
    <li>Lance la <b>séance minimale</b> « ${esc(wk.name)} » (5 à 10 min).</li>
    <li>Si au bout de 3 minutes tu veux arrêter, tu arrêtes. Ça comptera quand même.</li></ul>
    ${c.workouts.length > 1 ? `<p>Tu l’as déjà fait ${c.workouts.length} fois. Et ne rien faire aujourd’hui reste un choix valable.</p>` : ''}
    <p><a href="#/seance/${wk.id}/mini">Lancer la séance minimale</a></p>`;
}
function comeback(c) {
  if (current()?.on) return `${p('Quand tu veux. Reprends tout, ou seulement une partie : ton programme repart au jour prévu, sans rien à rattraper.')}${p(link('reglages/pause', 'Reprendre'))}`;
  return `<p>Bon retour. ${c.daysAway > 0 ? `Ça fait ${plural(c.daysAway, 'jour', 'jours')} : rien` : 'Rien'} n’est perdu, tes points et tes progrès sont toujours là.</p>
    <p>Pour reprendre sur une semaine :</p>
    <ul><li><b>Jour 1</b> : séance minimale (5 à 10 min), au choix.</li>
    <li><b>Jour 3</b> : séance courte, ou 20 min de marche dehors.</li>
    <li><b>Jour 5 ou 6</b> : une séance courte ou complète, selon ton énergie.</li></ul>
    ${c.workouts.some((w) => (w.ex || []).some((i) => i.sets?.some((s) => s.kg))) ? '<p>Si tu utilises des charges, reprends plus léger que la dernière fois.</p>' : ''}
    <p>${link('seance/A/mini', 'Commencer par une séance minimale')} · ${link('reglages/objectifs', 'Baisser mon objectif cette semaine')}</p>`;
}
function shortTime(u, c) {
  const pw = plannedWorkout(today(), state.profile); const need = pw?.prog ? 0 : pw?.custom && !workoutsOn(today(), c.workouts).length ? minutesOf(pw.session.items) : 0;
  if (need) {
    const n = u.min || 10; const least = shortTimes(pw.session.items)[0]; const cut = least && n < need - 3; const tight = cut && n < least;
    return `${p(`${n} minutes, ça compte. Aujourd’hui, tu as prévu <b>${esc(pw.name)}</b>, environ ${need} min.`)}${p(tight ? `En ${n} minutes, une petite marche convient mieux. Si tu trouves ${least} min, je peux garder ses exercices principaux, sans changer tes charges. ${link(`sport/modele/${pw.id}?min=${least}`, 'Voir la version courte')}` : cut ? `Je peux garder ses exercices principaux dans ton temps, sans changer tes charges. ${link(`sport/modele/${pw.id}?min=${n}`, 'Voir la version courte')}` : link(`sport/modele/${pw.id}`, 'Voir la séance'))}${tight ? p(link('sport/marche', 'Choisir une marche')) : note(`Autre option : une marche. ${link('sport/marche', 'Choisir une marche')}`)}`;
  }
  const m = u.min || 10; const size = m < 15 ? 'mini' : m < 30 ? 'short' : 'full'; const wk = WK[c.plannedToday] || WK.C;
  const name = { mini: 'séance minimale', short: 'séance courte', full: 'séance complète' }[size];
  return `${p(`${m} minutes, ${m < 15 ? 'c’est suffisant pour que ça compte' : 'c’est un bon créneau'}.`)}${p(`Je te propose la <b>${name} « ${esc(wk.name)} »</b>.`)}${p(link(`seance/${wk.id}/${size}`, 'Voir la séance'))}${note(`Autre option : ${m < 60 ? `${m} min de` : 'une'} marche. ${link('sport/marche', 'Choisir une marche')}`)}`;
}
function pain(u) {
  const z = u.zone && BODY_BY[u.zone]; const known = z && activeInjuries(state.profile.injuries).find((i) => i.zone === u.zone);
  return `${p('<b>Arrête l’exercice qui fait mal</b>, sans insister.')}${list([
    known ? `<b>${esc(injuryName(known))}</b> est déjà noté : tes séances en tiennent compte. Si ça a changé, mets-le à jour dans ${link('sport/blessures', 'Blessures')}.` : `Note ${z ? `la zone « ${esc(low(z.label))} »` : 'la zone'} dans ${link('sport/blessures', 'Blessures')} : les prochaines séances s’adapteront.`,
    'Pendant une séance, le bouton <b>Inconfort</b> remplace ou retire l’exercice.',
    'Si la douleur persiste, revient, ou s’accompagne d’un gonflement ou d’une instabilité : <b>parles-en à un médecin ou à un kiné</b> avant de reprendre.'])}${note('Je ne peux pas évaluer une blessure.')}`;
}
const sore = () => `${p('Des courbatures un à trois jours après l’effort sont courantes, surtout après une reprise ou un exercice nouveau.')}${list(['Laisse un ou deux jours aux muscles concernés, ou travaille une autre zone.', 'Une marche ou une mobilité douce peut soulager.', 'Elles ne mesurent pas la qualité d’une séance : ne pas en avoir est très bien aussi.'])}${p('Une douleur vive, d’un seul côté, dans une articulation, ou qui dure plus d’une semaine n’est pas une courbature : demande un avis médical.')}`;
function tired(c) {
  return `<p>${c.avg14.sleep != null ? `Tu dors en moyenne ${fmt1(c.avg14.sleep)} h ces deux dernières semaines${c.avg14.energy != null ? `, avec une énergie de ${fmt1(c.avg14.energy)}/5` : ''}.` : 'Merci de le dire.'}</p>
    <ul><li>Aujourd’hui, une séance <b>minimale</b> ou des étirements suffisent. Le repos est aussi un choix valable.</li>
    <li>Un grand verre d’eau et un vrai repas peuvent aider.</li>
    <li>Ce soir, essaie de couper les écrans 30 min avant de dormir.</li></ul>
    <p>${link('sport/marche', 'Une marche douce')} · ${link('progres/tendances', 'Mes tendances')}</p>
    <p class="subtle">Si la fatigue dure plusieurs semaines, un avis médical peut être utile.</p>`;
}
function stress(c) {
  return `${p('Ça arrive, et tu n’as pas à être en forme tout le temps.')}${list([`Une minute de ${link('sport/exercice/breathing', 'respiration ventrale')}, sans objectif.`, `Quelques minutes de marche, dehors si possible. ${link('sport/marche', 'Choisir une marche')}`, `Noter ton humeur dans ${link('bien-etre', 'Bien-être')} peut aider à prendre du recul.`])}${c.avg14.stress != null ? note(`Stress moyen sur 14 jours : ${fmt1(c.avg14.stress)}/5.`) : ''}${note('Si ça dure ou si ça pèse trop, parles-en à une personne de confiance ou à un médecin.')}`;
}
function belly() {
  return `<p>On ne peut pas « cibler » la perte de gras sur une zone précise. Ce qui fonctionne, c’est la combinaison de :</p>
    <ul><li><b>Renforcement régulier</b> (tes séances B « Centre & posture » renforcent la sangle abdominale)</li>
    <li><b>Activité globale</b> : séances C, marche, tout ce qui te fait bouger</li>
    <li><b>Alimentation variée</b> avec assez de protéines et de légumes, sans te priver</li>
    <li><b>Sommeil</b> et gestion du stress, qui jouent plus qu’on ne le croit</li></ul>
    <p>Les résultats se voient en semaines et en mois, souvent d’abord sur les mensurations et les photos, avant la balance.</p>`;
}

function water(c) {
  const left = c.waterGoal - c.waterToday;
  return p(`Aujourd’hui : <b>${plural(c.waterToday, 'verre', 'verres')}</b> sur ${c.waterGoal}. ${left <= 0 ? 'Ton objectif est atteint.' : 'Un verre à chaque repas et une bouteille à portée de main aident. Les tisanes comptent aussi.'}`);
}
const medical = (u) => (/allerg|intoleran|coeliaque/.test(u.q)
  ? `${p('Je peux écarter des recettes selon leurs ingrédients : ajoute l’aliment dans « Je n’aime pas ». Mais je ne connais ni les allergènes ni les traces : <b>vérifie toujours les étiquettes</b>, et suis l’avis de ton médecin.')}${p(link('reglages', 'Ouvrir les réglages'))}`
  : `${p('Pour ça, il faut l’avis d’un médecin ou d’une sage-femme : le sport et l’alimentation peuvent demander des adaptations que je ne sais pas évaluer.')}${p(`En attendant, tu peux garder des mouvements doux ou une marche si on ne te l’a pas déconseillé. ${link('sport/marche', 'Choisir une marche')}`)}`);
const periodsTalk = (u, c) => {
  const d = c.coach; if (!d?.st.on || !tracks(state.profile)) return periods(c); const st = d.st;
  return `${st.why ? p(`${d.phase ? `<b>${esc(d.phase)}${st.day ? `, jour ${st.day}` : ''}.</b> ` : ''}${esc(st.why)}`) : ''}${st.next && st.next.to >= today() ? p(`Prochaines règles probables entre le ${pday(st.next.from)} et le ${pday(st.next.to)}. C’est une estimation, pas une contraception.`) : ''}${periods(c)}${d.medical.length ? p(`<b>À montrer à un professionnel de santé :</b> ${esc(d.medical[0])}`) : ''}${p(link('coach/cycle', 'Ouvrir mon cycle'))}`;
};
const periods = (c) => `${p('Tu peux bouger si tu en as envie, et te reposer sinon. Les deux sont bien.')}${list(['Une marche, des étirements ou une séance minimale soulagent parfois.', 'La balance peut varier de façon passagère ces jours-là, ce n’est pas une prise de gras.'])}${note('Des douleurs fortes ou qui t’empêchent de vivre normalement méritent un avis médical.')}`;
const sick = () => `${p('Repose-toi : le sport attendra, et tes progrès aussi. Avec de la fièvre, on évite l’effort.')}${list(['Bois régulièrement et mange ce qui passe.', 'Reprends doucement une fois en forme, avec une séance minimale.'])}${note('Si ça dure, s’aggrave ou t’inquiète, demande un avis médical.')}`;
const otherPain = () => `${p('Je ne sais pas évaluer ce type de douleur. Repose-toi, bois un peu d’eau, et laisse le sport de côté tant que ça ne va pas mieux.')}${p('Si elle est forte, inhabituelle ou qu’elle dure, demande un avis médical.')}${p(link('bien-etre/alertes', 'Les signes à ne pas ignorer'))}`;
const body = () => `${p('C’est dur de se regarder comme ça, et ça arrive à beaucoup de monde. Ton corps n’est pas un adversaire : il te porte, y compris les jours sans.')}${p('Tu n’as rien à compenser ni à mériter. Si tu veux bouger, fais-le pour te sentir mieux, à ton rythme.')}${p('Si ces pensées reviennent souvent, parles-en à une personne de confiance ou à un médecin.')}`;
const frequency = (c) => { const n = (state.profile.trainingDays || []).length; return `${p('Deux à quatre séances par semaine suffisent pour progresser, avec un ou deux jours de repos avant de retravailler les mêmes muscles. Bouger un peu tous les jours, en marchant par exemple, est très bien.')}${p(`Ton objectif actuel : <b>${plural(c.week.goals.sessions, 'séance', 'séances')} par semaine</b>${n ? `, avec ${plural(n, 'jour prévu', 'jours prévus')}` : ''}. Une séance dure de 5 à 45 min selon le format choisi.`)}${p(link('reglages/objectifs', 'Ajuster mon rythme'))}`; };
const crisis = () => `${p('Merci de l’avoir écrit. Ça compte, et tu n’as pas à rester sans aide.')}${p('En France, le <a href="tel:3114"><b>3114</b></a> répond gratuitement, jour et nuit, tous les jours. En danger immédiat, appelle le <a href="tel:15"><b>15</b></a> ou le <a href="tel:112"><b>112</b></a>.')}${p('Si tu peux, dis-le aussi à quelqu’un près de toi, maintenant.')}${note('Je suis un programme simple : je ne peux pas t’accompagner sur ce sujet, mais ces personnes le peuvent.')}`;
const emergency = () => `${p('<b>Arrête tout effort et assieds-toi.</b>')}${p('Une douleur ou une oppression dans la poitrine, un malaise ou une vraie difficulté à respirer : appelle tout de suite le <a href="tel:15"><b>15</b></a> ou le <a href="tel:112"><b>112</b></a>, même si ça passe.')}${p('Ne reprends pas le sport avant l’avis d’un médecin.')}`;

function help() {
  return `${p('Je réponds à partir de ce que tu notes dans l’app. Tu peux me demander par exemple :')}${list(['« Quelle est ma prochaine séance ? », « Mon record aux pompes »', '« Que cuisiner ce soir ? », « Une recette avec des œufs, sans fromage »', '« Des exercices pour les fessiers », « Remplacer la planche »', '« Mon bilan », « J’ai 20 minutes », « J’ai mal au genou »'])}${note('Je ne suis pas une IA : si je comprends mal, essaie avec d’autres mots.')}${p('<a href="#/aide">Ouvrir le mode d’emploi de l’app</a>')}`;
}
const unknown = () => `${p('Je n’ai pas compris ta question, et je préfère te le dire plutôt que répondre à côté.')}${help()}`;

// « J'ai 20 € pour mes courses cette semaine »
function budget(u) {
  const n = u.euros; const month = /\bmois\b|\bmensuel\w*/.test(u.q);
  return `<p>${n ? `Avec <b>${n.replace('.', ',')} €</b>${month ? ' pour le mois' : ''}, je peux te` : 'Je peux te'} composer des menus et la liste de courses qui va avec, en tenant compte de ce que tu as déjà et de tes repas pris ailleurs.</p>
    <p><a href="#/nutrition/budget${n ? `?${month ? 'mois' : 'montant'}=${n}` : ''}">${month || !n ? 'Préparer mon mois' : 'Préparer ces courses'}</a></p>
    <p class="subtle">Les prix sont des estimations à partir de relevés réels, pas les prix du jour.</p>`;
}
const shopping = () => `${p('Ta liste suit tes menus de la semaine et enlève ce que tu as déjà chez toi.')}${p(`${link('nutrition/courses', 'Voir ma liste')} · ${link('nutrition/budget', 'Préparer mon mois')}`)}`;

function outside() {
  return `<p>Aucun souci, ton planning s’adapte. Touche le repas concerné et choisis CROUS, restaurant, commande… Les ingrédients devenus inutiles quittent la liste de courses, tes autres repas ne bougent pas.</p>
    <p><a href="#/nutrition/planning">Ouvrir le planning</a></p>`;
}

// Énergie, portions, déficit : informer, et passer la main dès qu'il est question de souffrance
function foodCare() {
  return `<p>Merci d’en parler. Un repas plus copieux ou une journée compliquée n’appellent ni punition, ni repas sauté, ni sport pour compenser. Au prochain repas, mange normalement.</p>
    <p>Si ces pensées reviennent souvent, ou si tu te fais vomir ou te prives, parles-en à un médecin. En France, <b>Anorexie Boulimie Info Écoute</b> répond au <a href="tel:+33969325900">09 69 325 900</a>.</p>`;
}
function energyTalk() {
  return `<p>Ton corps dépense de l’énergie au repos, dans tes journées et pendant le sport. Un déficit <b>modéré</b>, tenu sur plusieurs semaines, fait puiser le reste dans les réserves. Trop fort, il fatigue et fait perdre du muscle.</p>
    <p><a href="#/nutrition/besoins">Estimer mes besoins</a> · <a href="#/nutrition/aliments">Calculer un aliment</a> · <a href="#/nutrition/portions">Reconnaître les portions</a></p>
    <p class="subtle">Ce sont des estimations, pas un avis médical.</p>`;
}

function learn(u) { // le parcours, l'étape où en est la personne, et rien de promis
  const id = pathIn(u.q); if (!id) return `${p('Chaque parcours commence tout en bas et avance à ton rythme.')}${p(link('sport/parcours', 'Voir les parcours'))}`;
  const x = PATH[id]; const m = mine(id); const on = m && !m.stopped && !m.finished; const s = x.steps[on ? m.step : 0];
  return `${p(on ? `Tu es à l’étape ${m.step + 1} sur ${x.steps.length} : <b>${esc(low(s.name))}</b>.` : `Il y a un parcours pour ça, en ${plural(x.steps.length, 'étape', 'étapes')}. Il commence par <b>${esc(low(EX[s.ex].name))}</b>, et quelques questions trouvent ton point de départ.`)}
    ${x.need && !(state.profile.equipment || []).includes(x.need) ? p(esc(x.needText)) : ''}${p('Répète chaque étape autant de fois que tu veux. Je ne peux pas te promettre de délai.')}${p(link(`sport/parcours/${id}`, on ? 'Continuer' : `Ouvrir « ${esc(x.name)} »`))}`;
}

function calis(u, c) { // la figure citée : où elle en est, ou les bases qui manquent
  const id = figureIn(u.q); if (!id) return `${p('L’espace Calisthénie part de ce que tu sais faire : fondamentaux, séances à ton niveau et figures par étapes.')}${p(link('sport/calisthenie', 'Ouvrir Calisthénie'))}`;
  const i = figureInfo(id, c.workouts); const go = p(link(`sport/calisthenie/figures/${id}`, `Ouvrir « ${esc(i.f.name)} »`));
  if (i.lack.length) return `${p(`Avant <b>${esc(i.f.name)}</b>, il te faut ces bases :`)}${list(i.lack.map((r) => `${exLink(r[0])}, ${reqText(r)}`))}${p('Elles protègent tes articulations. Si tu les maîtrises déjà, dis-le sur la page de la figure.')}${go}`;
  return `${p(i.done ? `Tu as terminé les étapes de <b>${esc(i.f.name)}</b>.` : i.on ? `Tu en es à l’étape ${i.m.step + 1} sur ${i.f.steps.length} : <b>${esc(low(i.f.steps[i.m.step].name))}</b>.` : `Tu as les bases pour commencer <b>${esc(i.f.name)}</b>. Ça commence par ${exLink(i.f.steps[0].ex)}.`)}${i.f.caution ? p(esc(i.f.caution)) : ''}${go}`;
}
const VIDEO_Q = [['pilates', /pilates|izzy|anouk|nicole|lidia/], ['yoga', /yoga/], ['mobilite', /etire|mobilite|souplesse|stretch/], ['recup', /recup|courbatur/], ['core', /abdo|gainage|ventre/], ['haut', /\bbras\b|\bhaut\b|epaule|\bdos\b/], ['bas', /jambe|fessier|cuisse|\bbas\b/], ['doux', /cardio doux|doux|marche/], ['cardio', /cardio|hiit/], ['full', /full body|corps entier/], ['renfo', /renfo|muscu|haltere/]];
const ANSWERS = {
  learn, calis, puffy,
  crisis, emergency, foodCare, medical, periods: periodsTalk, sore, pain, alternative, dislike, howto, budget, shopping, outside, lastSession, nextSession, muscle, cook, help, unknown, shortTime,
  record: records, weekly: (u, c) => weekly(c), progress: (u, c) => progress(c), weight: (u, c) => weight(c), walk: (u, c) => walking(c), run: running, water: (u, c) => water(c), tired: (u, c) => tired(c), stress: (u, c) => stress(c),
  motivation: (u, c) => motivation(c), comeback: (u, c) => comeback(c), energy: energyTalk,
  belly: (u) => (u.slim || /\bventre\b|\btaille\b|\btonique\b/.test(u.q) ? belly() : '') + (u.muscles ? muscle(u) : ''),
  pause: () => pauseTalk(), zone, craving, worked: (u, c) => worked(c), monthly: (u, c) => monthly(c), sick, otherPain, body, frequency: (u, c) => frequency(c),
  create: () => `${p('Tu peux composer tes propres séances, ou m’en laisser proposer une selon le lieu, le temps et ton objectif.')}${p(link('sport/mes-seances', 'Ouvrir Mes séances'))}`,
  warmup: (u, c) => `${p('Cinq minutes suffisent : mouvements amples, sans forcer. Les séances guidées commencent déjà par un échauffement.')}${muscle({ ...u, muscles: { groups: ['mobilite'], label: 't’échauffer' } })}`,
  video: (u) => { const k = VIDEO_Q.find(([, r]) => r.test(u.q))?.[0]; return `${p('J’ai une bibliothèque de vidéos YouTube à suivre. En haut, je te propose celles qui vont avec ton programme et ton état du jour.')}${p(`${k ? `${link(`sport/videos/${k}`, `Vidéos : ${VCATS[k][0]}`)}<br>` : ''}${link('sport/videos', 'Voir toutes les vidéos')}`)}`; },
  activity: (u) => /\byoga\b|\bpilates\b/.test(u.q) ? `${p('Ça compte autant qu’une séance. Tu peux suivre une vidéo, puis la noter.')}${p(`${link(`sport/videos/${/yoga/.test(u.q) ? 'yoga' : 'pilates'}`, 'Voir les vidéos')}<br>${link('sport/activite', 'Noter une activité')}`)}` : `${p('Ça compte autant qu’une séance. Note-la en quelques secondes après l’avoir faite.')}${p(link('sport/activite', 'Noter une activité'))}`,
  avatar: () => p(link('reglages/avatar', 'Modifier mon avatar')),
  noPain: () => p('Tant mieux. Si une gêne apparaît pendant une séance, le bouton <b>Inconfort</b> est là.'),
  fine: (u, c) => `${p('Ça fait plaisir à lire.')}${workoutsOn(today(), c.workouts).length ? '' : nextSession({ day: null }, c)}`,
  backup: () => `${p('Tes données restent sur cet appareil. Pense à enregistrer une sauvegarde de temps en temps, et avant de changer de téléphone.')}${p(link('reglages', 'Ouvrir les réglages'))}`,
  thanks: () => p('Avec plaisir.'), hello: () => p('Bonjour. De quoi as-tu besoin ?'),
};

// `memory` : { intent } de la question précédente, pour « et demain ? »
export function localAnswer(question, c, memory = {}) {
  const u = understand(question, memory); u.said = String(question).trim().slice(0, 120); memory.intent = u.intent; memory.muscles = u.muscles;
  const l = c.lib && LESSON_OK.has(u.intent) ? match(c.lib, u.said, state.profile) : null;
  if (l && u.intent === 'unknown') return lesson(l);
  return ANSWERS[u.intent](u, c) + today1(u, c) + (l ? note(link(`bien-etre/comprendre/f/${l.id}`, `Pour comprendre : ${esc(say(l.t))}`)) : '');
}
// Une fiche de « Comprendre mon corps » répond quand la question tombe franchement dessus ; jamais avant l'urgence, la détresse ou l'alimentation qui fait souffrir
const LESSON_OK = new Set(['unknown', 'energy', 'belly', 'weight', 'sore', 'tired', 'stress', 'periods', 'water']);
// Gonflements : la fiche, une routine de confort et, toujours, les signes qui demandent un avis
function puffy(u, c) {
  const id = /ballonn|ventre/.test(u.q) ? 'ballonnements' : /visage|joue|yeux|paupiere/.test(u.q) ? 'visage-gonfle' : /constip/.test(u.q) ? 'transit' : /retention/.test(u.q) ? 'retention' : 'jambes'; const l = c.lib?.by[id];
  return `${l ? lesson(l) : ''}${p(link('bien-etre/soins', 'Voir les routines de confort'))}${p(link('bien-etre/alertes', 'Quand demander un avis'))}`;
}
const say = (t) => plain(t, { cyc: tracks(state.profile), num: numbersOn() });
const lesson = (l) => `${p(esc(say(l.def || `${l.s} ${l.q[0]}`)))}${list(l.keep.slice(0, 2).map((x) => esc(say(x))))}${p(link(`bien-etre/comprendre/f/${l.id}`, `Lire la fiche « ${esc(say(l.t))} »`))}${l.care ? note(esc(say(l.care))) : ''}`;
// Même décision que l'accueil (js/core/brain.js), ajoutée quand la question touche à la journée en cours
function today1(u, c) {
  const d = c.coach; if (!d || (u.day && u.day.add !== 0)) return ''; const go = link('coach', 'Voir mes conseils du jour');
  if (['nextSession', 'tired', 'sick', 'comeback', 'motivation', 'shortTime', 'sore'].includes(u.intent) && !['done', 'free', 'paused', ...(['tired', 'sick', 'sore'].includes(u.intent) ? ['keep'] : [])].includes(d.train.action)) return `${p(`<b>Mon conseil aujourd’hui : ${esc(low(d.train.title))}.</b> ${esc(d.train.text)}`)}${d.train.reasons[0] ? note(esc(d.train.reasons[0].t)) : ''}${p(go)}`;
  if (u.intent === 'cook' && d.food.level === 'more') return p(`<b>${esc(d.food.tips[0].title)}.</b> ${esc(d.food.tips[0].text)} ${go}`);
  if (u.intent === 'weight' && d.st.on && numbersOn() && (d.st.pre || d.st.phase === 'menstruelle')) return note('Tu es autour de tes règles : une hausse passagère vient alors le plus souvent de l’eau.');
  return '';
}
