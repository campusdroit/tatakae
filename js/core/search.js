// Recherche dans toute l'app (27/12/2026) : rubriques, mode d'emploi, recettes, exercices, fiches, routines, séances.
// Locale et sans réseau : rien de ce qui est tapé ne sort de l'appareil ni n'est gardé.
import { state } from './state.js';
import { subNav } from './nav.js';
import { tracks } from './cycle.js';
import { GUIDE } from '../data/guide.js';
import { isFor } from '../data/recipes.js';
import { find as findRecipes } from './library.js';
import { EXERCISES, EX, ZONES } from '../data/exercises.js';
import { PATHS } from '../data/paths.js';
import { FIGURES } from '../data/calis-figures.js';
import { ROUTINES } from '../data/care.js';
import { muscles } from './training.js';

export const norm = (s) => String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const root = (w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w);
const EMPTY = new Set('a au aux ce ces d de des du en est et j je l la le les ma me mes mon ou pour qu que sa ses son sur ta tes ton un une comment faire veux'.split(' '));
export const words = (q) => { const all = norm(q).split(' ').filter(Boolean); const w = all.filter((x) => !EMPTY.has(x)); return (w.length ? w : all).map(root); };

// [adresse, icône, teinte, nom, précision, autres mots qui y mènent]
const PLACES = [
  ['accueil', 'home', 'coral', 'Accueil', 'Ta journée', 'aujourd hui maison'], ['coach', 'chat', 'coral', 'Le conseil du jour', 'Ton coach', 'coach conseil recommandation'],
  ['coach/semaine', 'calendar', 'coral', 'Ma semaine de sport', 'Tous tes sports réunis', 'planning semaine sport'], ['coach/tendances', 'progress', 'sage', 'Ce que ton coach a appris', 'Tes tendances', 'tendance personnel'],
  ['programme', 'target', 'coral', 'Mon programme', 'Ton but, semaine après semaine', 'objectif but plan'], ['sport/activite', 'plus', 'coral', 'Noter une activité', 'Vélo, natation, danse, yoga…', 'ajouter sport velo natation danse yoga randonnee'],
  ['sport', 'sport', 'coral', 'Sport', '', 'bouger entrainement'], ['nutrition', 'food', 'sage', 'Nutrition', 'Les menus de la semaine', 'manger repas menu'], ['progres', 'progress', 'sun', 'Progrès', '', 'resultats badges records'], ['bien-etre', 'heart', 'plum', 'Bien-être', 'Humeur, énergie, sommeil', 'humeur energie sommeil stress eau ressenti'],
  ['bien-etre/respirer', 'leaf', 'plum', 'Respirer', 'Quelques minutes de calme', 'respiration souffle calme detente stress'],
  ['nutrition/planb', 'bolt', 'sun', 'Le plan B', 'Pas envie de cuisiner', 'rapide flemme'], ['nutrition/materiel', 'plate', 'sky', 'Mon matériel de cuisine', '', 'four micro ondes air fryer appareil'], ['nutrition/placards', 'bowl', 'sun', 'Ce que j’ai déjà', 'Mes placards', 'placard stock frigo'],
  ['reglages', 'settings', 'sky', 'Réglages', '', 'parametres options'], ['reglages/profil', 'user', 'coral', 'Mon profil', 'Prénom, âge, taille', 'age taille prenom'], ['reglages/preferences', 'list', 'sun', 'Mes préférences', 'Régime, allergies, rappels', 'regime allergie vegetarien rappel notification'], ['reglages/objectifs', 'target', 'sun', 'Mes objectifs', 'Séances, eau, sommeil', 'objectif verres'], ['reglages/sport', 'dumbbell', 'coral', 'Jours et matériel de sport', '', 'halteres jours equipement'], ['reglages/repas', 'bowl', 'sage', 'Goûts et courses', '', 'aime pas gouts desserts collation batch'], ['reglages/donnees', 'lock', 'sky', 'Mes données', 'Sauvegarder, restaurer', 'sauvegarde restaurer exporter effacer copie'], ['reglages/avatar', 'user', 'coral', 'Mon avatar', '', 'personnage coiffure compagnon'], ['reglages/compte', 'user', 'coral', 'Mon compte', '', 'mot de passe connexion'], ['reglages/pause', 'pause', 'plum', 'Mode pause', 'Vacances, besoin de souffler', 'vacances arret'], ['reglages/enseignes', 'cart', 'sage', 'Mes enseignes', '', 'lidl leclerc aldi magasin supermarche'], ['reglages/sante', 'love', 'coral', 'Pas et sommeil', 'Depuis Santé', 'apple sante pas marche raccourci'], ['aide', 'book', 'coral', 'Mode d’emploi', '', 'aide tutoriel comment'],
];
const TONE = { programme: ['target', 'coral'], sport: ['sport', 'coral'], nutrition: ['food', 'sage'], 'bien-etre': ['heart', 'plum'], progres: ['progress', 'sun'] };
const AREA = { programme: 'Mon programme', sport: 'Sport', nutrition: 'Nutrition', 'bien-etre': 'Bien-être', progres: 'Progrès' };
const mine = (it) => (it.when === 'weight' ? !!state.settings.trackWeight : it.when === 'cycle' ? tracks(state.profile) : true);

function places() {
  const l = [...PLACES]; const seen = new Set(l.map((x) => x[0]));
  if (tracks(state.profile)) l.push(['coach/cycle', 'cycle', 'plum', 'Mon cycle', '', 'regles cycle menstruation']);
  for (const [id, [ic, tone]] of Object.entries(TONE)) for (const [to, name] of subNav(id)) if (!seen.has(to) && (id !== 'programme' || state.prog.status === 'on')) l.push([to, ic, tone, name, AREA[id], '']);
  const more = {}; for (const c of GUIDE) for (const i of c.items) if (i.to) for (const to of [i.to]) more[to] = `${more[to] || ''} ${i.q}`;
  return l.map((x) => ({ to: x[0], icon: x[1], tone: x[2], name: x[3], sub: x[4], alt: `${x[4]} ${x[5]} ${more[x[0]] || ''}` }));
}

// Tous les mots doivent être trouvés ; le nom compte plus que le reste, un début de nom plus encore
export function score(w, name, alt = '') {
  const n = ` ${norm(name)} `; const a = ` ${norm(alt)} `; let s = 0;
  for (const x of w) { if (n.startsWith(` ${x}`)) s += 9; else if (n.includes(` ${x}`)) s += 6; else if (a.includes(` ${x}`)) s += 2; else return 0; }
  return s / w.length + Math.max(0, 1 - n.length / 80);
}
const pick = (list, w, n, f) => list.map((x) => [score(w, ...f(x)), x]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, x]) => x);

// [{ id, title, items: [{ to, name, sub, icon, tone, plate, fig }], more }] ; body : fiches déjà chargées (js/core/body.js), ou rien
export function searchAll(q, body = null) {
  const w = words(q); if (!w.length || norm(q).length < 2) return [];
  const recipes = findRecipes(w.join(' '), (r) => isFor(r, state.profile)); const dishes = pick(state.dishes || [], w, 3, (d) => [d.name]);
  const paths = pick([...PATHS.map((p) => ({ to: `sport/parcours/${p.id}`, name: p.name, sub: p.aim })), ...FIGURES.map((p) => ({ to: `sport/calisthenie/figures/${p.id}`, name: p.name, sub: p.aim }))], w, 3, (p) => [p.name, p.sub]);
  const ex = pick(EXERCISES.concat((state.customEx || []).map((c) => EX[c.id]).filter(Boolean)), w, 60, (e) => [e.name, `${muscles(e.prim)} ${ZONES[e.zone]?.label || ''} ${(e.gear || []).join(' ')}`]);
  const groups = [
    { id: 'places', title: 'Dans l’app', items: pick(places(), w, 5, (p) => [p.name, p.alt]) },
    { id: 'sessions', title: 'Mes séances', items: pick(state.sessions || [], w, 3, (s) => [s.name]).map((s) => ({ to: `sport/modele/${s.id}`, icon: 'dumbbell', tone: 'coral', name: s.name, sub: 'Séance personnelle' })) },
    { id: 'recipes', title: 'Recettes et plats', items: [...dishes.map((d) => ({ to: `nutrition/plat/${d.id}`, icon: 'plate', tone: 'coral', name: d.name, sub: 'Un de tes plats' })), ...recipes.slice(0, 5).map((r) => ({ to: `nutrition/recette/${r.id}`, plate: r.id, name: r.name, sub: `${r.time} min` }))], total: recipes.length + dishes.length },
    { id: 'ex', title: 'Exercices et parcours', items: [...paths.map((p) => ({ ...p, icon: 'stretch', tone: 'sage' })), ...ex.slice(0, 5).map((e) => ({ to: `sport/exercice/${e.id}`, fig: e.id, name: e.name, sub: muscles(e.prim) }))], total: ex.length + paths.length },
    { id: 'body', title: 'Comprendre et prendre soin', items: [...pick(ROUTINES, w, 2, (r) => [r.t, r.s]).map((r) => ({ to: `bien-etre/soins/r/${r.id}`, icon: r.icon, tone: 'coral', name: r.t, sub: r.s })), ...(body || []).slice(0, 4)] },
    { id: 'help', title: 'Comment faire', items: pick(GUIDE.flatMap((c) => c.items.filter(mine).map((i) => ({ ...i, c }))), w, 3, (i) => [i.q, i.steps.join(' ')]).map((i) => ({ to: i.to || 'aide', icon: i.c.icon, tone: i.c.tone, name: i.q, sub: i.steps[0] })) },
  ];
  return groups.filter((g) => g.items.length);
}
