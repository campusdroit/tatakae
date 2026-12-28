// « À découvrir » : les recettes proposées par la veille d'Armin (une fois par semaine, dans le cloud).
// Fonctions pures, partagées par l'app et par l'outil de la veille (js/tools/veille.mjs). Règles à ne pas assouplir :
// - une recette trouvée n'entre jamais seule au catalogue : la personne l'ajoute ou l'écarte ;
// - une quantité qui ne vient pas de la vidéo est toujours signalée (`from`), un manque aussi (`src.missing`) ;
// - valeurs calculées par l'app avec les mêmes tables que le reste (Ciqual), jamais celles de la vidéo ;
// - aucune promesse de santé ou de perte de poids ; mêmes minimums que le catalogue pour un vrai repas ;
// - un lien n'est jamais dit « traité » tant qu'il manque de quoi écrire la recette.
import { RECIPES, R, AISLES, BALANCE } from '../data/recipes.js';
import { CUISINES } from '../data/cuisines.js';
import { ING, norm, idsFor, parts } from '../data/ingredients.js';
import { GEAR, NEEDS } from '../data/gear.js';
import { ARTS, registerArt } from '../art/plates.js';
import { recipeNut, recipeItems } from './intake.js';
import { lacks } from './satiety.js';

export const MAX = 5; // propositions par passage, et seuil au-delà duquel la recherche s'arrête
export const FEED = './veille/recettes.json';
export const emptyFeed = () => ({ format: 1, updated: null, runs: [], recipes: [], links: [], seen: {} });

// ---------- Liens ----------
// Un lien complet contient le numéro de la vidéo. Un lien court ne le contient pas, et TikTok interdit aux robots d'ouvrir ses pages.
export function parseLink(text) {
  const s = String(text || ''); let m = /https?:\/\/(?:www\.|m\.)?tiktok\.com\/@([\w.-]{1,40})\/(video|photo)\/(\d{8,25})/i.exec(s);
  if (m) return { id: m[3], url: `https://www.tiktok.com/@${m[1]}/${m[2].toLowerCase()}/${m[3]}`, short: false };
  m = /https?:\/\/(?:(vm|vt)\.tiktok\.com\/([\w-]{4,24})|(?:www\.)?tiktok\.com\/t\/([\w-]{4,24}))/i.exec(s);
  return m ? { id: `c${m[2] || m[3]}`, url: m[1] ? `https://${m[1].toLowerCase()}.tiktok.com/${m[2]}/` : `https://www.tiktok.com/t/${m[3]}/`, short: true } : null;
}
export const videoId = (r) => parseLink(r.src?.url)?.id || null;

// ---------- Contrôle ----------
const str = (x, max, min = 1) => typeof x === 'string' && x.trim().length >= min && x.length <= max && !/[<>]/.test(x);
const strs = (l, max, n) => Array.isArray(l) && l.length <= n && l.every((x) => str(x, max));
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const KINDS = ['meal', 'breakfast', 'snack', 'dessert']; const LEVELS = ['rapide', 'facile', 'élaboré']; const COLORS = ['sun', 'sage', 'coral', 'plum', 'sky', 'water'];
const FIELDS = ['id', 'name', 'desc', 'color', 'kind', 'time', 'prep', 'level', 'servings', 'tags', 'balance', 'ingredients', 'from', 'steps', 'swaps', 'tip', 'keep', 'about', 'side', 'cuisine', 'batch', 'gear', 'art', 'src', 'asked', 'added'];
export const pickFields = (r) => Object.fromEntries(FIELDS.filter((k) => r[k] !== undefined).map((k) => [k, r[k]]));
// La forme seulement : rapide, appliquée à tout ce qui vient du réseau ou d'une sauvegarde
export function shape(r) {
  const e = []; const need = (ok, m) => { if (!ok) e.push(m); };
  if (!r || typeof r !== 'object') return ['recette illisible'];
  need(typeof r.id === 'string' && /^tk-[a-z0-9]+(-[a-z0-9]+)*$/.test(r.id) && r.id.length <= 60, 'id : « tk- » puis minuscules, chiffres et tirets');
  need(str(r.name, 70, 4), 'name : 4 à 70 caractères'); need(str(r.desc, 180, 10), 'desc : une phrase'); need(COLORS.includes(r.color), `color : ${COLORS.join(', ')}`);
  need(Array.isArray(r.kind) && r.kind.length > 0 && r.kind.every((k) => KINDS.includes(k)), `kind : ${KINDS.join(', ')}`);
  need(int(r.time, 1, 240) && int(r.prep, 1, 120) && r.prep <= r.time, 'time (total) et prep, en minutes'); need(LEVELS.includes(r.level), `level : ${LEVELS.join(', ')}`); need(int(r.servings, 1, 3), 'servings : 1 ou 2, 3 au plus');
  need(strs(r.tags, 30, 8), 'tags : liste de mots'); need(Array.isArray(r.balance) && r.balance.every((b) => BALANCE[b]), `balance : ${Object.keys(BALANCE).join(', ')}`);
  need(Array.isArray(r.ingredients) && r.ingredients.length >= 2 && r.ingredients.length <= 22 && r.ingredients.every((i) => Array.isArray(i) && typeof i[0] === 'number' && i[0] > 0 && i[0] <= 5000 && str(i[1], 20, 0) && str(i[2], 60) && (i[3] === undefined || AISLES[i[3]])), 'ingredients : [quantité, unité, nom]');
  need(strs(r.from, 160, 22) && r.from?.length === r.ingredients?.length, 'from : une origine par ingrédient (« v », ou une explication)');
  need(strs(r.steps, 420, 10) && r.steps?.length >= 2, 'steps : 2 à 10 étapes'); need(r.swaps === undefined || strs(r.swaps, 160, 6), 'swaps : liste de phrases');
  for (const k of ['tip', 'keep', 'about', 'side']) need(r[k] === undefined || str(r[k], 320), `${k} : une ou deux phrases`);
  need(r.cuisine === undefined || (typeof r.cuisine === 'string' && Object.hasOwn(CUISINES, r.cuisine)), `cuisine : ${Object.keys(CUISINES).join(', ')}`);
  need(Array.isArray(r.gear) && r.gear.length > 0 && r.gear.length <= 4 && r.gear.every((v) => v && Array.isArray(v.need) && v.need.every((n) => typeof n === 'string' && Object.hasOwn(GEAR, n)) && str(v.label, 40) && (v.time === undefined || int(v.time, 1, 240)) && (v.set === undefined || (typeof v.set === 'object' && v.set && Object.entries(v.set).every(([k, x]) => /^\d$/.test(k) && str(x, 420))))), `gear : [{ need: [${Object.keys(GEAR).join(', ')}], label }]`);
  need(r.art === undefined || ARTS.ok(r.art), 'art : voir la liste des motifs');
  const s = r.src || {}; need(!!parseLink(s.url) && parseLink(s.url).url === s.url, 'src.url : adresse complète de la vidéo TikTok'); need(str(s.author, 40), 'src.author'); need(['caption', 'person'].includes(s.read), 'src.read : « caption » (légende) ou « person » (infos fournies par la personne)'); need(s.servings == null || int(s.servings, 1, 20), 'src.servings : portions dites par la vidéo, ou null'); need(strs(s.missing, 160, 8), 'src.missing : ce que la vidéo ne dit pas (liste, vide si rien)');
  need(r.batch === undefined || typeof r.batch === 'boolean', 'batch : true ou false'); need(r.asked === undefined || typeof r.asked === 'boolean', 'asked : true ou false');
  return e;
}
const CLAIMS = /br[uû]le.{0,12}(graisse|gras)|d[ée]tox|minceur|maigri|perte de poids|perdre du poids|anti.?inflammatoire|ventre plat|drainant|s[èe]che\b.{0,12}muscu|gu[ée]ri|coupe.?faim/i;
const REFUSED = new RegExp(`(^| )(${['maïs', 'macédoine', 'paella', 'chili con carne', 'chili sin carne', 'salade de riz'].map(norm).join('|')})( |$)`); // goûts déclarés, voir CLAUDE.md
const PROBE = 'tk-essai#'; let probe = 0;
// Valeurs et minimums d'une recette pas encore installée : elle passe un instant par R, sous un nom jamais réutilisé
function measure(r) {
  const id = `${PROBE}${++probe}`; const x = { ...r, id }; R[id] = x;
  try { const n = recipeNut(id); return { nut: n, items: recipeItems(x), ids: new Set(parts(x).filter((p) => p.id).map((p) => p.id)), lacks: r.kind.includes('meal') ? lacks(x) : [] }; } finally { delete R[id]; }
}
const bag = (ids) => new Set([...ids].filter((id) => ING[id].a !== 'placard' && !['ail', 'oignon', 'huile', 'huile-olive'].includes(id)));
const alike = (a, b) => { const n = [...a].filter((x) => b.has(x)).length; return n / (a.size + b.size - n || 1); };
const nameWords = (s) => new Set(norm(s).split(' ').filter((w) => w.length > 2 && !['aux', 'les', 'des', 'avec', 'sauce', 'facon'].includes(w)));
// Recettes proches, déjà au catalogue ou en attente : mêmes ingrédients principaux ou même nom
export function near(r, others = RECIPES, ids = measure(r).ids) {
  const mine = bag(ids); const w = nameWords(r.name);
  return others.filter((o) => o.id !== r.id).map((o) => ({ id: o.id, name: o.name, food: alike(mine, bag(new Set(parts(o).filter((p) => p.id).map((p) => p.id)))), title: alike(w, nameWords(o.name)) }))
    .filter((x) => x.food >= 0.6 || x.title >= 0.6).sort((a, b) => b.food + b.title - a.food - a.title).slice(0, 4);
}
// Tout : forme, ingrédients connus et comptés, repas suffisant, doublons, promesses. { errors, warnings, nut, near }
export function check(r, waiting = []) {
  const errors = shape(r); const warnings = []; if (errors.length) return { errors, warnings };
  if (R[r.id] && !R[r.id].src) errors.push('id déjà utilisé');
  for (const [, , n] of r.ingredients) if (!idsFor(n).length) errors.push(`ingrédient inconnu de l’app : « ${n} ». Remplace-le par un produit de la liste et dis-le dans from`);
  const text = [r.name, r.desc, r.tip, r.about, r.side, r.keep, ...r.steps, ...(r.swaps || []), ...r.tags].filter(Boolean).join(' '); const claim = CLAIMS.exec(text); if (claim) errors.push(`promesse à retirer : « ${claim[0]} »`);
  const no = REFUSED.exec(norm([r.name, ...r.ingredients.map((i) => i[2])].join(' '))); if (no) errors.push(`refusé dans les recettes : ${no[0]}`);
  if (errors.length) return { errors, warnings };
  const m = measure(r); for (const x of m.items) if (!(x.g > 0)) errors.push(`quantité non convertible en grammes : ${x.name}`);
  if (m.nut.missing.length) warnings.push(`valeurs absentes, total incomplet : ${m.nut.missing.join(', ')}`);
  if (m.lacks.length) errors.push(`repas à compléter ou à ajuster, par portion : ${m.lacks.join(', ')} (minimums : 550 à 850 kcal, 25 g de protéines, 6 g de fibres, 10 g de lipides, 120 g de légumes, 45 g de glucides de féculents, 400 g servis)`);
  const l = near(r, [...RECIPES, ...waiting], m.ids); const twin = l.find((x) => x.title === 1 || x.food >= 0.85 || (x.food >= 0.7 && x.title >= 0.5));
  if (twin) errors.push(`existe déjà : ${twin.name}`); else if (l.length) warnings.push(`proche de : ${l.map((x) => x.name).join(' ; ')}`);
  return { errors, warnings, nut: m.nut, near: l };
}

// ---------- Fichier de la veille ----------
const DAY = 864e5; const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY); const isDate = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && !Number.isNaN(Date.parse(d));
export const lastRun = (feed) => feed.runs.at(-1) || null;
// Ce qu'un passage a le droit de faire. Un passage manqué ne se rattrape pas, un passage déjà fait ne se refait pas.
export function turn(feed, date) {
  const last = lastRun(feed); if (last && days(last.date, date) < 5) return { go: false, search: false, why: `passage déjà fait le ${last.date}` };
  return { go: true, search: feed.recipes.length < MAX, why: feed.recipes.length < MAX ? '' : `${feed.recipes.length} recettes en attente : liens seulement, pas de recherche` };
}
// batch : { date, closed: [ids ajoutés ou écartés], recipes, links: [{ id, url, status: 'missing' | 'known', need }], seen: { vidéo: raison }, queries, note }
export function publish(feed, batch) {
  const errors = []; const b = { closed: [], recipes: [], links: [], seen: {}, queries: [], ...batch }; if (!isDate(b.date)) return { errors: ['date : AAAA-MM-JJ'], feed };
  const left = feed.recipes.filter((r) => !b.closed.includes(r.id)); const t = turn({ ...feed, recipes: left }, b.date); if (!t.go) return { errors: [t.why], feed };
  if (b.recipes.length > MAX) errors.push(`${b.recipes.length} recettes : ${MAX} au plus`);
  if (!t.search && b.recipes.some((r) => !r.asked)) errors.push('5 recettes ou plus en attente : seulement les vidéos demandées par la personne');
  const fresh = []; const urls = new Set(left.map(videoId));
  for (const r of b.recipes) {
    const c = check(r, [...left, ...fresh]); const v = videoId(r); if (left.some((x) => x.id === r.id) || fresh.some((x) => x.id === r.id)) c.errors.push('id déjà dans « À découvrir »');
    if (v && (urls.has(v) || feed.seen[v])) c.errors.push('vidéo déjà traitée'); urls.add(v); errors.push(...c.errors.map((x) => `${r?.id || '?'} : ${x}`)); fresh.push({ ...pickFields(r || {}), added: b.date });
  }
  const links = new Map(feed.links.map((l) => [l.id, l]));
  for (const l of b.links) {
    const p = parseLink(l.url); if (!p || p.id !== l.id) { errors.push(`lien illisible : ${l.url}`); continue; } if (!['missing', 'known'].includes(l.status) || !str(l.need, 200)) { errors.push(`lien ${l.id} : status « missing » ou « known », et need`); continue; }
    links.set(l.id, { id: l.id, url: p.url, status: l.status, need: l.need, at: b.date });
  }
  for (const r of fresh) if (r.asked) links.set(videoId(r), { id: videoId(r), url: r.src?.url, status: 'done', recipe: r.id, at: b.date });
  for (const [k, v] of Object.entries(b.seen)) if (!/^\d{8,25}$/.test(k) || !str(v, 80)) errors.push(`seen : numéro de vidéo et raison courte (${k})`);
  if (!strs(b.queries, 120, 20)) errors.push('queries : liste des recherches'); if (b.note !== undefined && !str(b.note, 200)) errors.push('note : une phrase');
  if (errors.length) return { errors, feed };
  const seen = { ...feed.seen, ...b.seen, ...Object.fromEntries(fresh.map((r) => [videoId(r), 'proposée'])) };
  return { errors, feed: { format: 1, updated: b.date, runs: [...feed.runs, { date: b.date, found: fresh.length, searched: b.queries.length > 0, queries: b.queries, ...(b.note ? { note: b.note } : {}) }].slice(-12), recipes: [...left, ...fresh], links: [...links.values()].filter((l) => l.status === 'missing' || days(l.at, b.date) <= 90), seen: Object.fromEntries(Object.entries(seen).slice(-400)) } };
}
// Un fichier reçu du réseau : on ne garde que ce qui a la bonne forme
export function readFeed(raw) {
  if (!raw || raw.format !== 1 || !Array.isArray(raw.recipes) || !Array.isArray(raw.runs)) return null;
  const f = emptyFeed(); f.updated = isDate(raw.updated) ? raw.updated : null; f.runs = raw.runs.filter((r) => isDate(r?.date) && int(r.found, 0, MAX)).map((r) => ({ date: r.date, found: r.found, searched: !!r.searched, note: str(r.note, 200) ? r.note : '' }));
  f.recipes = raw.recipes.filter((r) => !shape(r).length).map(pickFields); f.links = (Array.isArray(raw.links) ? raw.links : []).filter((l) => str(l?.id, 40) && ['missing', 'known', 'done'].includes(l.status)).map((l) => ({ id: l.id, status: l.status, need: str(l.need, 200) ? l.need : '', recipe: str(l.recipe, 60) ? l.recipe : null, at: isDate(l.at) ? l.at : null })); return f;
}

// ---------- Côté personne ----------
// found : { got: { id: { at, rec, off } }, out: { id: { at, name } }, links: [{ id, url, short, text, at, sent, redo }], told: { id: date } }
// redo : date de la réponse d'Armin à laquelle ce complément répond
export const emptyFound = () => ({ got: {}, out: {}, links: [], told: {} });
export const waiting = (feed, found) => (feed?.recipes || []).filter((r) => !found.got?.[r.id] && !found.out?.[r.id]);
function install(rec) { R[rec.id] = rec; NEEDS[rec.id] = { v: rec.gear }; if (rec.art) registerArt(rec.id, rec.art); }
// En attente : une fiche lisible (R). Ajoutée : une recette comme les autres (RECIPES), avec les mêmes filtres, menus et courses.
export function register(feed, found) {
  for (let i = RECIPES.length - 1; i >= 0; i--) if (RECIPES[i].src && (!found.got?.[RECIPES[i].id] || found.got[RECIPES[i].id].off)) RECIPES.splice(i, 1);
  for (const r of waiting(feed, found)) install({ ...r, pending: true });
  for (const [id, g] of Object.entries(found.got || {})) { if (g?.rec?.id !== id || shape(g.rec).length) continue; install({ ...pickFields(g.rec), ...(g.off ? { off: true } : {}) }); const at = RECIPES.findIndex((r) => r.id === id); if (g.off) continue; if (at < 0) RECIPES.push(R[id]); else RECIPES[at] = R[id]; }
}
// Où en est un lien : à compléter, à envoyer, envoyé, infos manquantes, traité
export function linkState(l, feed) {
  const f = (feed?.links || []).find((x) => x.id === l.id);
  if (f?.status === 'done' || f?.status === 'known') return { k: f.status, need: f.need, recipe: f.recipe };
  if (f?.status === 'missing' && l.redo !== f.at) return { k: 'missing', need: f.need };
  if (l.sent) return { k: 'sent' }; return { k: l.short && !l.text ? 'incomplete' : 'ready' };
}
export const toSend = (feed, found) => ({ links: (found.links || []).filter((l) => linkState(l, feed).k === 'ready'), added: Object.keys(found.got || {}).filter((id) => !found.told?.[id]), gone: Object.keys(found.out || {}).filter((id) => !found.told?.[id]) });
export const SUBJECT = 'TATAKAE pour Armin';
export function message({ links, added, gone }) {
  return ['Veille recettes TATAKAE. Message préparé par l’app, à envoyer tel quel.', '', ...links.flatMap((l) => [`LIEN ${l.url}`, ...(l.text ? ['INFOS', l.text.trim(), 'FIN'] : [])]), ...added.map((id) => `AJOUTEE ${id}`), ...gone.map((id) => `ECARTEE ${id}`)].join('\n');
}
