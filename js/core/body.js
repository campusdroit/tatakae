// « Comprendre mon corps » : fiches, recherche, lecture. Les fiches sont dans js/data/body/, chargées à la première visite.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · une fiche explique, elle ne diagnostique pas et ne promet rien ; chaque fiche garde ses sources et leur date ;
//  · rien sur le cycle si tracks(profile) est faux : catégorie, situations, mythes, mots entre {{ }} ;
//  · les calories s'écrivent entre [[ ]] et disparaissent quand la personne masque les chiffres ;
//  · la lecture n'a ni points, ni série, ni rappel ; ce qui est « lu » se coche à la main.
import { tracks } from './cycle.js';

export const CATS = [
  ['corps', 'Comprendre mon corps', 'heart', 'coral', 'Organes, muscles, hormones, âge'], ['nutrition', 'Comprendre la nutrition', 'plate', 'sage', 'Calories, protéines, faim, étiquettes'],
  ['poids', 'Perte de poids et composition', 'route', 'sun', 'Balance, plateaux, maintien'], ['sport', 'Sport et muscles', 'sport', 'coral', 'Progresser, récupérer, se protéger'],
  ['digestion', 'Digestion', 'bowl', 'sage', 'Trajet, ballonnements, transit'], ['feminin', 'Corps féminin et hormones', 'moon', 'sky', 'Cycle, symptômes, sport'],
  ['complements', 'Compléments', 'drop', 'water', 'Utiles ou non, sans marque'], ['peau', 'Peau, visage et circulation', 'sun', 'sun', 'Gonflements, lymphe, gua sha'],
  ['sommeil', 'Sommeil, stress, récupération', 'cycle', 'plum', 'Nuits, cortisol, respiration'], ['sante', 'Santé et prévention', 'bandage', 'sky', 'Signaux, carences, examens'],
];
export const CAT = Object.fromEntries(CATS.map((c) => [c[0], c]));
export const LEVELS = ['', 'Débutant', 'Intermédiaire', 'Approfondi'];
export const EVID = { sur: ['Connaissances solides', 'Accord large entre spécialistes ou plusieurs études qui vont dans le même sens.', 'sage'], lim: ['Encourageant, mais limité', 'Des études existent, petites, peu nombreuses ou pas toutes d’accord.', 'sun'], inc: ['Incertain', 'Trop peu d’études, ou des résultats qui se contredisent.', 'plum'], non: ['Non démontré', 'Les études disponibles ne montrent pas l’effet annoncé.', 'coral'] };

const FILES = { corps: () => import('../data/body/corps.js'), nutrition: () => import('../data/body/nutrition.js'), poids: () => import('../data/body/poids.js'), sport: () => import('../data/body/sport.js'), digestion: () => import('../data/body/digestion.js'), feminin: () => import('../data/body/feminin.js'), complements: () => import('../data/body/complements.js'), peau: () => import('../data/body/peau.js'), sommeil: () => import('../data/body/sommeil.js'), sante: () => import('../data/body/sante.js') };
let loading = null;
// { list, by, src, checked, questions, MYTHS, SITUATIONS, GLOSSARY, PATHS }
export function load() {
  loading ||= (async () => {
    const [src, extra, supp, ...mods] = await Promise.all([import('../data/body/sources.js'), import('../data/body/extra.js'), FILES.complements(), ...CATS.map(([k]) => FILES[k]())]);
    const list = CATS.flatMap(([cat], i) => mods[i].default.map((l) => ({ ...l, cat }))); return { list, by: Object.fromEntries(list.map((l) => [l.id, l])), src: src.SRC, checked: src.CHECKED, questions: supp.QUESTIONS, ...extra };
  })().catch((e) => { loading = null; throw e; });
  return loading;
}
export const shown = (l, profile) => !!l && (l.cat !== 'feminin' || tracks(profile));
export const visible = (B, profile) => B.list.filter((l) => shown(l, profile));
// Mythes, situations, parcours, glossaire : même règle
export const only = (items, profile) => items.filter((x) => !x.cyc || tracks(profile));
export const terms = (B, profile) => B.GLOSSARY.filter((g) => !g[2] || shown(B.by[g[2]], profile));

// Texte affichable : {{ cycle }} et [[ calories ]] gardés ou retirés selon la personne
export const plain = (t, { cyc = true, num = true } = {}) => String(t ?? '').replace(/\{\{(.*?)\}\}/g, (_, x) => (cyc ? x : '')).replace(/\[\[(.*?)\]\]/g, (_, x) => (num ? x : '')).replace(/ {2,}/g, ' ').trim();
export const minutes = (l) => Math.max(1, Math.round(words(l).split(/\s+/).length / 200)); // temps de lecture, à 200 mots par minute
const words = (l) => [l.def, ...(l.how || []), l.why, l.ex, ...(l.keep || []), ...(l.tips || []), ...(l.myth || []).flat(), l.care, ...(l.q || []), ...(l.table?.r || []).flat(), ...(l.vs || []).flat(), ...(l.time || []).flat()].filter(Boolean).join(' ');

// ---------- Recherche ----------
export const norm = (s) => String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const EMPTY = new Set('a ai au aux avec c ca ce ces cette comment d dans de des du elle en est et fait faire il j je l la le les leur ma me mes mon n ne nous on ou par pas pour pourquoi plus qu que quel quelle quels qui quoi quand s sa se ses si son sont sur t ta tes ton tu un une veux y peut peux combien vraiment explique expliquer savoir sais dois faut bien sert servir suis etre utile fonctionne fonctionnent marche definition veut dire signifie sens souvent trop'.split(' '));
const root = (w) => (w.length > 4 ? w.replace(/(es|s|x|e)$/, '') : w);
export const tokens = (q) => norm(q).split(' ').filter((w) => w.length > 1 && !EMPTY.has(w)).map(root);
const hit = (text, w) => text.some((x) => (w.length < 4 ? x === w : x.startsWith(w)));
const index = new WeakMap();
const idx = (l) => { let i = index.get(l); if (!i) { const f = (s) => norm(plain(s)).split(' ').map(root); index.set(l, i = { t: f(l.t || l.q), k: f(`${l.kw || ''} ${l.s || ''}`), b: f(l.t ? words(l) : `${l.a || ''} ${(l.why || []).join(' ')}`) }); } return i; };
// Tous les mots importants doivent être trouvés quelque part ; le titre compte plus que le texte
export function rank(items, q) {
  const w = tokens(q); if (!w.length) return [];
  return items.map((l) => { const i = idx(l); let s = 0; for (const x of w) { const p = hit(i.t, x) ? 6 : hit(i.k, x) ? 4 : hit(i.b, x) ? 1 : 0; if (!p) return null; s += p; } return { l, s: s / w.length }; }).filter(Boolean).sort((a, b) => b.s - a.s);
}
export function search(B, q, profile) {
  const w = tokens(q); const g = terms(B, profile).filter(([t]) => w.length && w.every((x) => hit(norm(t).split(' ').map(root), x)));
  return { lessons: rank(visible(B, profile), q).slice(0, 14).map((x) => x.l), myths: rank(only(B.MYTHS, profile), q).slice(0, 3).map((x) => x.l), situations: rank(only(B.SITUATIONS, profile), q).slice(0, 3).map((x) => x.l), terms: g.slice(0, 4) };
}
// Pour le coach : une fiche seulement si la question tombe franchement dessus
export function match(B, q, profile) { const [a] = rank(visible(B, profile), q); return a && a.s >= 4 ? a.l : null; }

// ---------- Lecture ----------
export const fresh = () => ({ read: {}, fav: [], last: [] });
export const opened = (d, id) => ({ ...d, last: [id, ...d.last.filter((x) => x !== id)].slice(0, 30) });
export const toggleRead = (d, id, today) => { const read = { ...d.read }; if (read[id]) delete read[id]; else read[id] = today; return { ...d, read }; };
export const toggleFav = (d, id) => ({ ...d, fav: d.fav.includes(id) ? d.fav.filter((x) => x !== id) : [id, ...d.fav] });
export const progress = (ids, d) => ({ n: ids.filter((id) => d.read[id]).length, of: ids.length });

// Fiches proposées : une raison tirée des données déjà notées, jamais une urgence. c : { profile, nutri, runs, lifts, videos, notes, level, trackWeight }
export function forYou(B, c, d, n = 3) {
  const w = [];
  const add = (ok, id, why) => { if (ok && shown(B.by[id], c.profile) && !d.read[id] && !w.some((x) => x.l.id === id)) w.push({ l: B.by[id], why }); };
  add(c.notes.ventre >= 2, 'ballonnements', 'Tu as noté un ventre gonflé récemment'); add(c.notes.visage >= 2, 'visage-gonfle', 'Tu as noté un visage gonflé récemment'); add(c.notes.jambes >= 2, 'jambes', 'Tu as noté des jambes lourdes récemment'); add(c.notes.lent >= 2, 'transit', 'Tu as noté un transit lent récemment');
  add(c.notes.short >= 3, 'manque-sommeil', 'Plusieurs nuits courtes cette quinzaine'); add(c.notes.sore >= 2, 'recuperation', 'Tu as noté des courbatures fortes'); add(c.notes.fatigue >= 4, 'fatigue', 'Tu as souvent noté de la fatigue'); add(c.notes.stress >= 3, 'cortisol', 'Tu as noté des journées tendues');
  add(c.goal === 'loss', 'perte-graisse', 'Pour comprendre ton objectif'); add(c.goal === 'loss' && c.trackWeight, 'poids-varie', 'Utile quand on suit son poids'); add(c.runs >= 2, 'cardio', 'Tu cours en ce moment'); add(c.lifts >= 2, 'muscle-grandit', 'Tu fais du renforcement'); add(c.pilates, 'pilates', 'Tu aimes le Pilates');
  add(tracks(c.profile) && !!c.profile.physio?.mode, 'cycle', 'Tu suis ton cycle');
  for (const id of ['proteines', 'calorie', 'poids-varie', 'equilibre', 'muscle-grandit', 'trajet', 'sommeil-cycles']) if (w.length < n) add(true, id, 'Une bonne base pour commencer');
  return w.slice(0, n);
}
