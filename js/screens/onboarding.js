// Mise en route : le compagnon accueille, pose une question à la fois et réagit. Règles dans js/core/onboarding.js.
// Chaque réponse est gardée tout de suite (state.onb) : fermer l'app ne perd rien. Le profil ne change qu'à la fin.
// La même page sert à modifier une réponse depuis « Mes préférences » (adresse …/modif).
import { state, saveOnb, saveSettings } from '../core/state.js';
import * as O from '../core/onboarding.js';
import { KINDS, toCalendar } from '../core/reminders.js';
import { TYPES } from '../core/program.js';
import { ACTIVITY, FLAGS } from '../core/energy.js';
import { DIETS, ALLERGENS } from '../data/diets.js';
import { BODY, BODY_BY } from '../data/injuries.js';
import { RECIPES, isFor, inSeason } from '../data/recipes.js';
import { STORES, storeName } from '../core/shopping.js';
import { getAvatar } from '../art/avatar.js';
import { avatarParts } from './avatar.js';
import { stageList } from './progwizard.js';
import { askRegen } from './planning.js';
import { landscape } from '../art/scenes.js';
import { figure } from '../art/figure.js';
import { plate } from '../art/plates.js';
import { mark, wordmark, APP_JA } from '../core/brand.js';
import { phrase } from '../core/motivation.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, plural, fmtNum, toast, confirmSheet, confetti, switchInput } from '../core/ui.js';
import { DAY_LABELS, today } from '../core/dates.js';
import { prog } from '../core/programday.js';
import { app } from '../app.js';

export const EQUIP = [['tapis', 'Tapis'], ['élastiques', 'Élastiques'], ['haltères', 'Haltères'], ['traction', 'Barre de traction'], ['parallèles', 'Barres parallèles'], ['banc', 'Banc'], ['barre', 'Barre et disques']];
const TOUR = { sport: ['Bouger', 'sport', '@allez', 'Des séances guidées, de la course, du Pilates, de la marche. Chez toi, en salle ou dehors.'], table: ['Bien manger', 'bowl', '@bol', 'Des recettes simples, tes menus de la semaine et ta liste de courses. Rien n’est interdit.'], suivi: ['Voir tes progrès', 'progress', '@bravo', 'Force, kilomètres, énergie, sommeil : bien plus que la balance.'], but: ['Avancer vers ton but', 'target', '@salut', 'Un programme qui part de ton niveau et monte par petites étapes.'], calme: ['Garder l’élan', 'heart', '@zen', 'Je m’adapte à tes journées. Une pause n’efface jamais ce que tu as fait.'] };
const AV = [['perso', 'Personnage'], ['coupe', 'Coiffure'], ['cheveux', 'Cheveux'], ['teint', 'Teint'], ['tenue', 'Tenue'], ['couleurs', 'Couleurs']];
let tour = 'sport'; let av = 'perso'; let more = false; let one = null; let react = null; let ret = false; let shown = null; let from = 0; // one : réponse en cours de modification ; react : posture après un choix ; ret : retour au résumé
const cur = () => app.current.params[0]; const editing = () => app.current.params[1] === 'modif';
const A = () => (one ? one.a : state.onb.a || {}); const v = (k) => O.val(A(), k);
const put = async (patch) => { if (one) one.a = { ...one.a, ...patch }; else await saveOnb({ ...state.onb, a: { ...(state.onb.a || {}), ...patch } }); };

// ---------- Éléments ----------
const tile = (k, id, label, ic, on, { sub = '', n = 0, one: single = false } = {}) => `<button class="ob-tile ${sub ? 'wide' : ''}" data-a="${single ? 'obPick' : 'obTog'}" data-k="${k}" data-v="${id}" aria-pressed="${on}">${ic ? `<span class="thumb ${on ? 'coral' : ''}">${icon(ic)}</span>` : ''}<span class="grow"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i class="ob-ok" aria-hidden="true">${n || icon('check')}</i></button>`;
const tiles = (k, rows, o = {}) => { const x = v(k); return `<div class="ob-tiles ${o.cls || ''}" role="group">${rows.map(([id, l, ic, sub]) => { const on = o.one ? String(x ?? '') === String(id) && x != null : x.includes(id); return tile(k, id, l, ic, on, { sub, one: o.one, n: o.order && on && x.length > 1 ? x.indexOf(id) + 1 : 0 }); }).join('')}</div>`; };
const chips = (k, rows) => `<div class="chips wrap">${rows.map(([id, l]) => `<button class="chip" data-a="obTog" data-k="${k}" data-v="${id}" aria-pressed="${v(k).includes(id)}">${l}</button>`).join('')}</div>`;
const days = (k) => `<div class="ob-days" role="group">${DAY_LABELS.map((d) => `<button data-a="obTog" data-k="${k}" data-v="${d.js}" aria-pressed="${v(k).includes(d.js)}">${d.label}</button>`).join('')}</div>`;
const seg = (k, rows) => `<div class="segmented">${rows.map(([id, l]) => `<button data-a="obPick" data-k="${k}" data-v="${id}" aria-pressed="${String(v(k) ?? '') === String(id)}">${l}</button>`).join('')}</div>`;
const num = (k, l, unit, hint = '') => `<div class="field"><label for="ob-${k}">${l} <span class="subtle">(${unit})</span></label><input id="ob-${k}" class="input num" data-c="obNum" data-k="${k}" inputmode="decimal" autocomplete="off" value="${v(k) == null ? '' : String(v(k)).replace('.', ',')}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const txt = (k, l, ph, hint = '') => `<div class="field"><label for="ob-${k}">${l}</label><input id="ob-${k}" class="input" data-c="obText" data-k="${k}" autocomplete="off" value="${esc(v(k))}" placeholder="${ph}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const lab = (t) => `<h2 class="ob-lab">${t}</h2>`; const why = (t) => `<p class="ob-why">${icon('info')}<span>${t}</span></p>`;
const step = (k, l, text) => `<div class="row between"><b>${l}</b><div class="stepper"><button data-a="obStep" data-k="${k}" data-d="-1" aria-label="${l} : moins">${icon('minus')}</button><span class="val num">${text}</span><button data-a="obStep" data-k="${k}" data-d="1" aria-label="${l} : plus">${icon('plus')}</button></div></div>`;

const mealsFor = () => { const p = O.profileOf(A()); return RECIPES.filter((r) => r.kind.includes('meal') && isFor(r, p)); };
const count = () => { const n = mealsFor().length; return `<p class="ob-count" role="status"><b class="num">${n}</b><span>${n > 1 ? 'plats de l’app te conviennent' : 'plat de l’app te convient'}${n < 14 ? '. C’est peu pour varier : tu pourras ajouter tes propres plats.' : ''}</span></p>`; };

// ---------- Étapes : titre, phrase du compagnon, posture, contenu ----------
const S = {
  accueil: { big: true, pose: '@salut', view: () => `<h1 class="ob-hello">Chaque combat commence par une décision.</h1><p class="ob-lead">Aujourd’hui, tu décides de prendre soin de toi. Bienvenue dans TATAKAE.</p>
    ${txt('name', 'Comment veux-tu que je t’appelle ?', 'Ton prénom, si tu veux')}<p class="ob-why">${icon('lock')}<span>Tes réponses restent sur cet appareil. Tout est facultatif, et modifiable quand tu veux.</span></p>` },
  decouvrir: { title: 'Ce qu’on va faire ensemble', pose: () => TOUR[tour][2], say: () => TOUR[tour][3], view: () => `<div class="ob-tiles" role="group">${Object.entries(TOUR).map(([k, [l, ic]]) => `<button class="ob-tile" data-a="obTour" data-v="${k}" aria-pressed="${tour === k}"><span class="thumb ${tour === k ? 'coral' : ''}">${icon(ic)}</span><span class="grow"><b>${l}</b></span></button>`).join('')}</div>` },
  compagnon: { title: 'Ton compagnon', tall: true, pose: '@salut', say: () => 'C’est moi ! Choisis mon allure : je t’accompagne dans toute l’app.', view: () => `<div class="chips" role="group" aria-label="Partie à modifier">${AV.map(([k, l]) => `<button class="chip" data-a="obAv" data-v="${k}" aria-pressed="${av === k}">${l}</button>`).join('')}</div><div class="ob-av">${avatarParts()[av]}</div>` },
  objectifs: { title: 'Qu’est-ce qui te ferait du bien ?', pose: '@allez', say: () => 'Choisis tout ce qui te parle.', view: () => `${tiles('aims', Object.entries(O.AIMS).map(([k, [l, ic]]) => [k, l, ic]))}${v('aims').includes('other') ? `<div class="ob-more">${txt('other', 'Ton objectif', 'Ex. courir avec mes enfants')}</div>` : ''}` },
  priorite: { title: 'Et en premier ?', pose: '@salut', say: () => 'On garde tout. Celui-ci guidera ton programme.', view: () => tiles('prio', v('aims').map((k) => [k, k === 'other' && v('other') ? esc(v('other')) : O.AIMS[k][0], O.AIMS[k][1]]), { one: true, cls: 'solo' }) },
  corps: { title: 'Quelques repères', pose: '@the', say: () => 'Une approximation suffit. Et tu peux tout laisser vide.', view: () => `<div class="input-row">${num('age', 'Âge', 'ans')}${num('cm', 'Taille', 'cm')}</div><div class="input-row">${num('kg', 'Poids actuel', 'kg')}${v('aims').includes('weight') ? num('goalKg', 'Poids visé', 'kg') : ''}</div>${why('L’âge et la taille servent à estimer tes besoins. Le poids sert seulement à ce calcul et à ta courbe, que tu peux masquer.')}` },
  energie: { title: 'Tes journées', pose: '@the', say: () => 'Une journée ordinaire, sans compter le sport.', view: () => `${tiles('activity', ACTIVITY.map((x) => [x.v, x.l, '', x.s]), { one: true, cls: 'solo' })}${lab('Sexe utilisé dans la formule')}${seg('sex', [['femme', 'Femme'], ['homme', 'Homme'], ['', 'Ne pas dire']])}${why('Ces deux réponses affinent ton repère d’énergie. Rien d’autre.')}` },
  niveau: { title: 'Où en es-tu ?', pose: '@salut', say: () => 'Zéro est un très bon point de départ.', view: () => `${lab('Du sport, en ce moment')}${tiles('now', [[0, 'Pas encore'], [1, '1 fois par semaine'], [2, '2 fois par semaine'], [4, '3 fois ou plus']], { one: true })}${lab('Le renforcement musculaire')}${tiles('exp', [[0, 'Je débute'], [1, 'J’en ai déjà fait'], [2, 'J’en fais souvent']], { one: true })}${why('Pour commencer au bon niveau, avec des gestes que tu maîtrises.')}` },
  envies: { title: 'Qu’est-ce qui te plaît ?', pose: '@allez', say: () => (v('likes').length ? 'Bonne idée. On tient mieux ce qu’on aime.' : 'On tient mieux ce qu’on aime.'), view: () => tiles('likes', O.LIKES) },
  lieu: { title: 'Où t’entraînes-tu ?', pose: '@salut', say: () => ({ maison: 'Un peu de place au sol suffit.', salle: 'Parfait, machines et barres seront proposées.', deux: 'Très bien, tu choisiras selon le jour.' }[v('place')]), view: () => `${seg('place', [['maison', 'À la maison'], ['salle', 'En salle'], ['deux', 'Les deux']])}${v('place') === 'salle' ? '' : `${lab('Ce que tu as chez toi')}${chips('equipment', EQUIP)}${why('Je ne propose que des exercices faisables avec ton matériel. Rien à acheter.')}`}` },
  rythme: { title: 'Ton rythme idéal', pose: '@the', say: () => 'Tu n’y seras pas dès lundi : on monte par étapes.', view: () => `${step('n', 'Séances par semaine', v('n'))}${lab('Durée d’une séance')}${seg('min', [[20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 h']])}${lab('Jours possibles')}${days('days')}<p class="hint">Je choisis parmi ces jours, en gardant du repos.</p>` },
  menager: { title: 'Quelque chose à ménager ?', pose: '@zen', say: () => (v('zones').length ? 'C’est noté. Tes séances en tiennent compte.' : 'Rien à signaler ? Passe à la suite.'), view: () => `${lab('Une zone fragile')}${chips('zones', BODY.map((b) => [b.id, b.label]))}${lab('Une situation particulière')}${tiles('flags', FLAGS.map(([k, l]) => [k, l, '']), { cls: 'solo' })}<div class="ob-tiles solo" style="margin-top:var(--sp-2)"><button class="ob-tile" data-a="obFlip" data-k="warn" aria-pressed="${v('warn')}"><span class="grow"><b>Douleur dans la poitrine ou malaise à l’effort</b></span><i class="ob-ok" aria-hidden="true">${icon('check')}</i></button></div>
    ${v('warn') || v('flags').includes('condition') ? `<div class="note coral" style="margin-top:var(--sp-3)">${icon('heart')}<div>${v('warn') ? 'Ces signes demandent un avis médical avant de faire du sport. S’ils sont là en ce moment, appelle le 15 ou le 112.' : 'Demande à la personne qui te suit si le sport te convient.'}<label class="row ob-clear"><input type="checkbox" data-c="obClear" ${v('cleared') ? 'checked' : ''}><span>J’ai l’accord d’un médecin</span></label></div></div>` : why('Facultatif. Sert à écarter ce qui ne te convient pas, jamais à poser un diagnostic.')}` },
  alimentation: { title: 'Comment manges-tu ?', pose: '@bol', say: () => 'Je trie les recettes pour toi.', view: () => `${tiles('diet', Object.entries(DIETS).map(([k, [l]]) => [k, l, '']), { one: true })}${lab('Allergies et intolérances')}${chips('allergies', Object.entries(ALLERGENS))}${count()}${v('allergies').length ? `<p class="hint">Je me base sur les ingrédients habituels, pas sur les traces. Lis toujours les étiquettes.</p>` : v('diet') === 'veggie' || v('diet') === 'pesc' ? '<p class="hint">Certains fromages, comme le parmesan, contiennent de la présure animale.</p>' : ''}` },
  gouts: { title: 'Tes goûts', pose: '@bol', say: () => 'Le plaisir compte autant que l’équilibre.', view: () => `${txt('no', 'Je n’aime pas', 'Ex. champignons, thon', 'Séparés par des virgules. Ces recettes ne seront plus proposées.')}${txt('loves', 'J’adore', 'Ex. pâtes, saumon')}${count()}` },
  repas: { title: 'Tes repas', pose: '@bol', say: () => 'Déjeuner et dîner sont prévus. Le reste, c’est toi.', view: () => `<div class="ob-tiles solo">${[['breakfast', 'Petit-déjeuner', 'sun'], ['snacks', 'Collation', 'food'], ['desserts', 'Petit dessert après le repas', 'heart']].map(([k, l, ic]) => `<button class="ob-tile" data-a="obFlip" data-k="${k}" aria-pressed="${v(k)}"><span class="thumb ${v(k) ? 'coral' : ''}">${icon(ic)}</span><span class="grow"><b>${l}</b></span><i class="ob-ok" aria-hidden="true">${icon('check')}</i></button>`).join('')}</div>${lab('Peux-tu cuisiner ?')}${tiles('cook', Object.entries(O.COOK).map(([k, [l, s]]) => [k, l, '', s]), { one: true, cls: 'solo' })}${v('cook') ? count() : ''}` },
  courses: { title: 'Tes courses', pose: '@salut', say: () => 'Pour des menus qui tiennent dans ton budget.', view: () => `${num('budget', 'Budget courses par mois', 'euros', 'Vide si tu préfères ne pas compter.')}${lab('Tes magasins')}${chips('stores', (more ? STORES : STORES.filter((s, i) => i < 6 || v('stores').includes(s.id))).map((s) => [s.id, s.name]))}${more ? '' : '<button class="txt-btn" data-a="obMore">Plus de magasins</button>'}` },
  suivi: { title: 'Un petit point, quel jour ?', pose: '@the', say: () => 'Un jour par semaine suffit largement.', view: () => `${days('trackDays')}${why('Ces jours-là, l’accueil te propose de noter comment tu te sens. Si tu oublies, rien ne se perd.')}` },
  rappels: { title: 'Des rappels ?', pose: '@salut', say: () => 'Aucun par défaut. C’est toi qui décides.', view: () => `<div class="ob-rem">${Object.entries(KINDS).map(([k, [l, s, , def]]) => { const t = v('reminders')[k]; return `<div class="row between"><div class="grow"><b>${l}</b><br><span class="subtle">${s}</span></div>${t ? `<input class="input num" type="time" data-c="obTime" data-k="${k}" value="${t}" aria-label="Heure : ${l}">` : ''}${switchInput('obRem', !!t, l).replace('data-c=', `data-k="${k}" data-def="${def}" data-c=`)}</div>`; }).join('')}</div>${why('TATAKAE ne peut pas envoyer de notification quand l’app est fermée. Tes rappels passent donc par le calendrier de ton téléphone, que tu peux couper à tout moment.')}${editing() ? calBtn() : ''}` },
  resume: { title: 'On récapitule', pose: '@bravo', say: () => (v('name') ? `C’est bien ça, ${esc(v('name').trim())} ?` : 'C’est bien ça ?'), view: () => rows('obGo') },
  programme: { title: 'Ton point de départ', pose: '@allez', say: () => (O.propose(A()).stop ? 'On prend le temps de bien faire.' : 'Voilà ce que je te propose.'), view: planView },
  depart: { big: true, pose: '@bravo', view: () => `${phrase('pas')}<h1 class="ob-hello">Ton parcours commence maintenant.</h1><p class="ob-lead">Pas besoin d’être parfait. Il suffit de commencer.</p>` },
};
const calDays = () => ({ sport: (prog() ? state.profile.trainingDays : Object.keys(O.propose(A()).week || {}).map(Number)) || [], point: v('trackDays') });
const calBtn = () => { const r = v('reminders'); const d = calDays(); const on = Object.keys(KINDS).filter((k) => r[k]); if (!on.length) return ''; const miss = on.includes('point') && !d.point.length ? ' Choisis d’abord un jour de suivi pour « Mon point ».' : on.includes('sport') && !d.sport.length ? ' « Mes séances » attend tes jours de sport.' : ''; return `<button class="btn secondary block" style="margin-top:var(--sp-4)" data-a="obCal">${icon('calendar')} Ajouter à mon calendrier</button><p class="hint">${`Un fichier s’ouvre, à accepter dans ton calendrier.${miss}`}</p>`; };

// ---------- Résumé : aussi la page « Mes préférences » ----------
const list = (l, empty = 'Non renseigné') => (l.filter(Boolean).length ? esc(l.filter(Boolean).join(', ')) : empty); const dayList = (l) => DAY_LABELS.filter((d) => l.includes(d.js)).map((d) => d.label);
function rows(act) {
  const aims = O.aimsOf(A()); const f = v('flags').length + (v('warn') ? 1 : 0); const rem = v('reminders'); const kg = v('kg');
  const out = [
    ['objectifs', 'target', 'Objectifs', list(aims.map((k) => (k === 'other' ? v('other') || 'Autre' : O.AIMS[k]?.[0])))],
    ['corps', 'user', 'Repères', list([v('age') && `${v('age')} ans`, v('cm') && `${fmtNum(v('cm'))} cm`, kg && `${fmtNum(kg)} kg`])],
    ['niveau', 'bolt', 'Niveau', list([v('exp') != null && ['Je débute', 'J’en ai déjà fait', 'J’en fais souvent'][v('exp')]])],
    ['envies', 'heart', 'Envies', list(v('likes').map((k) => O.LIKES.find(([x]) => x === k)?.[1]))],
    ['lieu', 'home', 'Lieu', { maison: 'À la maison', salle: 'En salle', deux: 'Maison et salle' }[v('place')]],
    ['rythme', 'calendar', 'Rythme', `${plural(v('n'), 'séance', 'séances')} de ${v('min')} min${v('days').length && v('days').length < 7 ? `, ${esc(dayList(v('days')).join(', ').toLowerCase())}` : ''}`],
    ['menager', 'bandage', 'À ménager', list([...v('zones').map((z) => BODY_BY[z]?.label), f ? plural(f, 'situation signalée', 'situations signalées') : ''], 'Rien')],
    ['alimentation', 'leaf', 'Alimentation', list([DIETS[v('diet')]?.[0], ...v('allergies').map((x) => `sans ${ALLERGENS[x].toLowerCase()}`)])],
    ['gouts', 'bowl', 'Goûts', list([v('no') && `pas de ${v('no')}`, v('loves') && `adore ${v('loves')}`])],
    ['repas', 'plate', 'Repas', list(['Déjeuner, dîner', v('breakfast') && 'petit-déjeuner', v('snacks') && 'collation', v('desserts') && 'dessert'])],
    ['courses', 'cart', 'Courses', list([v('budget') && `${fmtNum(v('budget'), 0)} € par mois`, ...v('stores').slice(0, 3).map((s) => storeName(s, state.profile))])],
    ['suivi', 'progress', 'Jours de suivi', list(dayList(v('trackDays')), 'Aucun')],
    ['rappels', 'clock', 'Rappels', list(Object.keys(KINDS).filter((k) => rem[k]).map((k) => `${KINDS[k][0].toLowerCase()} à ${rem[k].replace(':', ' h ')}`), 'Aucun')],
  ];
  return `<div class="list ob-list">${out.map(([id, ic, l, t]) => `<button class="list-item" data-a="${act}" data-v="${id}"><span class="thumb coral">${icon(ic)}</span><span class="grow"><span class="nm">${l}</span><br><span class="subtle">${t}</span></span>${icon('edit', 'chev')}</button>`).join('')}</div>`;
}

// ---------- Aperçu du programme ----------
function planView() {
  const pr = O.propose(A()); const aims = O.aimsOf(A()); const m = Number(today().slice(5, 7)); const all = mealsFor().filter((r) => inSeason(r, today())); const loves = v('loves').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  const top = [...all].sort((a, b) => { const s = (r) => (loves.some((w) => `${r.name} ${r.ingredients.map((i) => i[2]).join(' ')}`.toLowerCase().includes(w)) ? 100 : 0) - r.time + ((r.id.length * m) % 11); return s(b) - s(a); }).slice(0, 3);
  const goals = aims.length ? sec('Tes priorités', `<ol class="ob-prio">${aims.slice(0, 3).map((k) => `<li>${icon(O.AIMS[k][1])}<b>${k === 'other' ? esc(v('other') || 'Ton objectif') : O.AIMS[k][0]}</b></li>`).join('')}</ol>`) : '';
  const food = sec('Dans ton assiette', `${pr.target ? `<div class="need"><b class="num">${fmtNum(pr.target.lo, 0)} à ${fmtNum(pr.target.hi, 0)}</b><span>kcal par jour, une estimation qui bougera avec toi</span></div>` : '<p class="muted">Des repas complets, sans compter : une source de protéines, un féculent, des légumes.</p>'}
    ${top.length ? `<div class="ob-rec">${top.map((r) => `<div>${plate(r.id)}<span>${esc(r.name)}</span></div>`).join('')}</div>` : ''}<p class="hint">${plural(all.length, 'plat de saison te convient', 'plats de saison te conviennent')}. Tes menus de la semaine sont prêts à l’accueil.</p>`);
  const cal = Object.keys(KINDS).some((k) => v('reminders')[k]) ? sec('Tes rappels', calBtn()) : '';
  if (pr.stop) return `${sec(pr.title, `<p class="muted">${esc(pr.text)}</p>`, { cls: 'act' })}${goals}${food}${cal}`;
  if (prog()) return `${goals}${sec('Ton programme continue', '<p class="muted">Tes nouvelles réponses ajustent les séances à venir. Ce qui est fait reste en place.</p>', { cls: 'act' })}${food}${cal}`;
  const st = pr.stages[0]; const names = [...new Set(Object.values(pr.week))].map((t) => TYPES[t].name.toLowerCase());
  const week = `<div class="ob-week" role="img" aria-label="Semaine type : ${DAY_LABELS.map((d) => `${d.label}, ${pr.week[d.js] ? TYPES[pr.week[d.js]].name : pr.runs.includes(d.js) ? 'Course' : 'repos'}`).join(' ; ')}">${DAY_LABELS.map((d) => { const t = pr.week[d.js]; const r = pr.runs.includes(d.js); return `<div class="${t || r ? 'on' : ''}"><span>${d.label}</span><i>${t ? icon(TYPES[t].icon) : r ? icon('sport') : ''}</i></div>`; }).join('')}</div>`;
  const extra = [v('likes').includes('run') && !pr.runs.length ? 'Pour la course, un programme à part t’attend dans Sport, « Courir ».' : '', v('likes').includes('calis') ? 'La calisthénie a son espace dans Sport, avec ses premiers gestes.' : ''].filter(Boolean).join(' ');
  return `${pr.note ? `<p class="note ob-note">${icon('info')}<span>${esc(pr.note)}</span></p>` : ''}${goals}
    ${sec('Ta semaine type', `${week}<p class="muted" style="margin:var(--sp-3) 0 0"><b>${plural(st.n, 'séance', 'séances')} de ${st.min} min</b> pour commencer : ${names.join(', ')}. La première semaine s’adapte aux jours qui restent.</p>${extra ? `<p class="hint">${extra}</p>` : ''}`, { cls: 'act' })}
    ${food}${sec('Tes premières étapes', `${stageList(pr.stages.slice(0, 3))}<p class="hint">Quatre semaines au moins par étape. Tu passes à la suivante si tu en as envie et que tout va bien.</p>`)}${cal}
    <label class="row between ob-start"><span><b>Installer ce programme</b><br><span class="subtle">Sinon, rien n’est prévu et tu choisis tes séances.</span></span>${switchInput('obStart', v('start'), 'Installer ce programme')}</label><p class="hint">Conseils généraux, qui ne remplacent pas un avis médical.</p>`;
}

// ---------- Page ----------
let fresh = false;
const dusk = new Date(2026, 0, 1, 19, 10);
const chapterBar = (id) => { const f = O.flow(A()); const i = f.indexOf(id); const n = f.length - 1; const ch = O.stepOf(id)[1]; return `<div class="ob-prog"><span class="subtle num">Étape ${ch + 1} sur ${O.CHAPTERS.length} · ${O.CHAPTERS[ch]}</span><div class="ob-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((i / n) * 100)}" aria-label="Progression"><i style="--from:${Math.max(0, from) / n};--to:${i / n}"></i></div></div>`; };
const NEXT = { accueil: 'C’est parti', resume: 'Voir mon programme', depart: 'Commencer mon aventure', programme: 'C’est parfait' };
const poseOf = (s) => react || (typeof s.pose === 'function' ? s.pose() : s.pose);

export default {
  title: 'Bienvenue', fullscreen: true,
  async render([id = '', mode] = []) {
    if (mode !== 'modif') one = null; else if (one?.id !== id) one = { id, a: {} };
    const f = O.flow(A()); if (!S[id] || (!one && !f.includes(id))) id = f.includes(state.onb.step) ? state.onb.step : 'accueil';
    if (app.current.params[0] !== id) { app.current.params = [id]; history.replaceState(null, '', `#/bienvenue/${id}`); app.current.path = `bienvenue/${id}`; }
    from = f.indexOf(shown && shown !== id ? shown : id); fresh = shown !== id; if (fresh) react = null; shown = id; if (!one && state.onb.step !== id) await saveOnb({ ...state.onb, step: id });
    const s = S[id]; const body = s.view(); const skip = !one && !s.big && !['decouvrir', 'compagnon', 'resume', 'programme'].includes(id);
    return `<div class="ob ${s.big ? 'wide-sky' : ''} ${s.tall ? 'tall' : ''}" data-step="${id}">
      <div class="ob-sky">${landscape(dusk)}${s.big ? `<div class="ob-brand">${mark()}${wordmark()}<span class="kana" lang="ja">${APP_JA}</span></div>` : ''}<div class="ob-fig" aria-hidden="true">${figure(poseOf(s), { live: true, box: '52 -12 96 158', bare: true })}</div>${s.say ? `<p class="ob-say" role="status">${s.say()}</p>` : ''}</div>
      <div class="ob-side"><div class="ob-top">${one ? '<span class="grow"></span>' : `${chapterBar(id)}${id === 'depart' ? '' : '<button class="txt-btn" data-a="obLater">Plus tard</button>'}`}</div>
        <div class="ob-in">${s.title ? `<h1 tabindex="-1">${s.title}</h1>` : ''}${body}</div>
        <div class="ob-foot">${skip ? '<button class="txt-btn ob-skip" data-a="obSkip">Passer cette question</button>' : id === 'depart' ? '<button class="txt-btn ob-skip" data-a="obVisit">Me montrer l’app d’abord</button>' : ''}<div class="ob-btns">${one ? '<button class="btn secondary" data-a="obCancel">Annuler</button><button class="btn" data-a="obSave">Enregistrer</button>' : `${id === 'accueil' ? '' : `<button class="btn secondary ob-prev" data-a="obPrev" aria-label="Précédent">${icon('left')}<span>Précédent</span></button>`}<button class="btn" data-a="obNext">${ret ? 'Revenir au résumé' : NEXT[id] || 'Continuer'}</button>`}</div></div></div></div>`;
  },
  mount(view) { if (fresh) view.querySelector('.ob h1[tabindex]')?.focus({ preventScroll: true }); },
  actions: {
    obTour: (el) => { tour = el.dataset.v; return again(el); }, obAv: (el) => { av = el.dataset.v; return again(el); }, obMore: () => { more = true; return again(); },
    async avSet(el) { await saveSettings({ avatar: { ...getAvatar(), [el.dataset.k]: el.dataset.v } }); await again(el, '@bravo'); },
    async obTog(el) { const { k } = el.dataset; const x = /^(days|trackDays)$/.test(k) ? Number(el.dataset.v) : el.dataset.v; const l = v(k); const n = l.includes(x) ? l.filter((y) => y !== x) : [...l, x]; await put({ ...typed(), [k]: n, ...(k === 'aims' ? { prio: n.includes(v('prio')) ? v('prio') : n[0] || null } : {}) }); await again(el, k === 'aims' || k === 'likes' ? (n.length > l.length ? '@bravo' : null) : null); },
    async obPick(el) { const { k } = el.dataset; await put({ ...typed(), [k]: /^(now|exp|min|activity)$/.test(k) ? Number(el.dataset.v) : el.dataset.v }); await again(el, k === 'prio' ? '@bravo' : null); },
    async obFlip(el) { await put({ [el.dataset.k]: !v(el.dataset.k) }); await again(el); },
    async obStep(el) { await put({ n: Math.max(1, Math.min(6, v('n') + Number(el.dataset.d))) }); await again(el); },
    async obNext() {
      const id = cur(); const bad = wrong(); if (bad) { toast(bad, 'info'); return; } await put(typed());
      if (id === 'depart') return start();
      const f = O.flow(A()); if (ret && !(id === 'objectifs' && f.includes('priorite'))) { ret = false; move('resume'); return; } move(f[f.indexOf(id) + 1]);
    },
    obVisit: () => start('visite/accueil'),
    async obSkip() { const id = cur(); const a = { ...(state.onb.a || {}) }; const f0 = O.flow(A()); const next = f0[f0.indexOf(id) + 1]; for (const k of O.stepOf(id)[2]) delete a[k]; if (id === 'objectifs') delete a.prio; await saveOnb({ ...state.onb, a }); const f = O.flow(a); if (ret) { ret = false; move('resume'); } else move(f.includes(next) ? next : f[f.indexOf(id) + 1]); },
    async obPrev() { if (!wrong()) await put(typed()); ret = false; const f = O.flow(A()); move(f[Math.max(0, f.indexOf(cur()) - 1)]); },
    obGo: (el) => { ret = true; move(el.dataset.v); },
    async obLater() {
      if (!(await confirmSheet({ title: 'On continue plus tard ?', message: 'Tes réponses sont gardées. Tu retrouveras la suite dans Réglages, « Mes préférences ».', confirm: 'Découvrir l’app', cancel: 'Continuer ici' }))) return;
      const id = cur(); await O.leave({ ...A(), ...(wrong() ? {} : typed()) }, id); ret = false; home();
    },
    async obCal() { try { if (await toCalendar(v('reminders'), calDays())) toast('Fichier d’agenda prêt', 'calendar'); else if (!calDays().sport.length && !calDays().point.length && !v('reminders').repas) toast('Choisis d’abord tes jours', 'info'); } catch (e) { console.error(e); toast('Le calendrier n’a pas pu s’ouvrir. Réessaie plus tard.', 'alert'); } },
    obCancel: () => { one = null; app.go('reglages/preferences'); },
    async obSave(el) {
      const bad = wrong(); if (bad) { toast(bad, 'info'); return; } if (el.disabled) return; el.disabled = true; await put(typed()); const { id, a } = one; await O.edit(a); one = null; app.go('reglages/preferences');
      const food = ['alimentation', 'gouts', 'repas'].includes(id) && Object.keys(a).length; toast('Enregistré', 'check', food ? { label: 'Refaire les menus', run: () => askRegen(today()) } : null);
    },
  },
  changes: {
    async obNum() { const x = typed(); if (!wrong()) await put(x); }, async obText() { await put(typed()); },
    async obRem(el) { const r = { ...v('reminders') }; if (el.checked) r[el.dataset.k] = el.dataset.def; else delete r[el.dataset.k]; await put({ reminders: r }); await again(); },
    async obTime(el) { if (el.value) await put({ reminders: { ...v('reminders'), [el.dataset.k]: el.value } }); },
    async obStart(el) { await put({ start: el.checked }); }, async obClear(el) { await put({ cleared: el.checked }); },
  },
};
const LIM = { age: [10, 110, 'Vérifie ton âge'], cm: [120, 230, 'Vérifie ta taille, en centimètres'], kg: [30, 300, 'Vérifie ton poids, en kilos'], goalKg: [30, 300, 'Vérifie le poids visé, en kilos'], budget: [1, 5000, 'Vérifie ton budget, en euros'] };
const read = (e) => { const t = e.value.trim().replace(',', '.'); return t === '' ? null : Number(t); };
const fields = (c) => [...document.querySelectorAll(`.ob [data-c="${c}"]`)];
// Ce qui est tapé, seulement si c'est différent de ce qui est connu : un champ laissé tel quel n'écrit rien
function typed() { const x = {}; for (const e of fields('obNum')) { const n = read(e); if (n !== (v(e.dataset.k) ?? null)) x[e.dataset.k] = n; } for (const e of fields('obText')) if (e.value !== v(e.dataset.k)) x[e.dataset.k] = e.value; return x; }
const wrong = () => { for (const e of fields('obNum')) { const n = read(e); const [lo, hi, t] = LIM[e.dataset.k]; if (n != null && !(n >= lo && n <= hi)) return t; } return ''; };
const move = (id) => { app.go(`bienvenue/${id}`); };
// Réafficher sans rejouer l'entrée, en gardant la touche active sous le doigt ou le clavier
async function again(el, pose = null) {
  react = pose; document.getElementById('view').classList.remove('enter'); const d = el?.dataset; const strip = document.querySelector('.ob-in > .chips'); const x = strip?.scrollLeft || 0; await app.refresh();
  const s2 = document.querySelector('.ob-in > .chips'); if (s2) s2.scrollLeft = x;
  if (d) document.querySelector(`.ob [data-a="${d.a}"]${d.k ? `[data-k="${d.k}"]` : ''}${d.v !== undefined ? `[data-v="${CSS.escape(d.v)}"]` : ''}${d.d ? `[data-d="${d.d}"]` : ''}`)?.focus({ preventScroll: true });
}
function home(to = 'accueil') { history.replaceState(null, '', `#/${to}`); shown = null; app.refresh(); }
let going = false;
async function start(to) { if (going) return; going = true; try { await O.finish(A()); if (!to) confetti(); home(to); } finally { going = false; } }

// Réglages → Mes préférences : les mêmes réponses, modifiables une par une
export function preferencesView() {
  one = null; const half = !state.onb.doneAt && state.onb.later;
  return page(banner({ tone: 'sage', back: 'reglages', title: 'Mes préférences', sub: 'Touche une ligne pour la changer. Le reste ne bouge pas.' }), `<div class="settings">${half ? sec('Ta mise en route attend', `<p class="muted">Il te reste quelques questions, et ta première proposition.</p><button class="btn block" data-a="obResume">Reprendre</button>`, { cls: 'act' }) : ''}${sec('', rows('obEdit'))}${half ? '' : '<button class="txt-btn" data-a="obResume">Refaire toute la mise en route</button>'}</div>`);
}
export const preferencesActions = { obEdit: (el) => app.go(`bienvenue/${el.dataset.v}/modif`), async obResume() { await saveOnb({ ...state.onb, a: {}, step: state.onb.doneAt ? 'accueil' : state.onb.step }); app.go(`bienvenue/${state.onb.step}`); } };
