// Vidéos d'entraînement : lecture des liens, tri et recommandations. Fonctions pures, sans réseau.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · une vidéo reste un support facultatif : elle ne remplace jamais d'office une séance ou une course ;
//  · c'est le coach central (brain.js) qui décide du ton du jour ; ici on ne fait que le suivre ;
//  · la phase du cycle seule ne change rien : les vidéos « règles » demandent un saignement ou une douleur notés ;
//  · une vidéo ne peut pas s'adapter à une blessure : ce qui sollicite fort la zone n'est pas recommandé, et on le dit ;
//  · ouvrir une vidéo ne prouve pas qu'elle a été faite : rien n'entre dans l'historique sans la personne.
import { seeded } from './dates.js';

export const CATS = {
  pilates: ['Pilates', 'stretch', 'coral'], yoga: ['Yoga', 'leaf', 'sage'], mobilite: ['Mobilité et étirements', 'refresh', 'sun'], renfo: ['Renforcement musculaire', 'dumbbell', 'coral'],
  cardio: ['Cardio', 'bolt', 'sky'], doux: ['Cardio doux', 'walk', 'sage'], core: ['Abdominaux et gainage', 'target', 'sun'], haut: ['Haut du corps', 'arm', 'plum'],
  bas: ['Bas du corps', 'peak', 'coral'], full: ['Full body', 'sport', 'sky'], recup: ['Récupération active', 'moon', 'plum'],
  digest: ['Yoga digestif', 'bowl', 'sage'], ventre: ['Massage abdominal', 'refresh', 'sage'], souffle: ['Respiration diaphragmatique', 'leaf', 'water'], visage: ['Massage et yoga du visage', 'sun', 'sun'], guasha: ['Gua sha', 'leaf', 'sun'], drainage: ['Jambes et drainage doux', 'walk', 'sky'], relax: ['Relaxation', 'moon', 'plum'],
};
// Vidéos de bien-être : confort seulement. Jamais proposées comme séance ni comptées comme du sport. [objectif, précautions]
const FACE = 'Pas de massage si le gonflement est soudain ou inexpliqué, ou en cas d’infection, de douleur, de plaie ou de forte inflammation. Toujours léger et indolore.'; const BELLY = 'À éviter pendant une grossesse, après une opération récente, avec une hernie, une douleur, de la fièvre ou du sang dans les selles.';
export const CARE = {
  digest: ['Mouvements doux et respiration pour relâcher le ventre. Un confort, pas un traitement.', `${BELLY} Attends une à deux heures après un repas.`], ventre: ['Apprendre à masser le ventre en douceur, surtout quand le transit est lent. Aucun effet sur la graisse.', BELLY],
  souffle: ['Apprendre à respirer par le ventre pour se calmer et relâcher la paroi abdominale.', 'Vertiges ou picotements : reviens à ton souffle normal.'], visage: ['Détendre le visage et la mâchoire. Aucun amincissement, aucun effet durable démontré sur les rides.', FACE],
  guasha: ['Apprendre le geste avec un outil lisse. Un effet sur le gonflement, s’il existe, est temporaire.', `${FACE} À éviter aussi avec un anticoagulant, un diabète ou une peau irritée sans avis médical.`], drainage: ['Mouvements et effleurages légers pour des jambes lourdes. Ce n’est pas un drainage médical.', 'Une seule jambe gonflée, chaude ou douloureuse : c’est une urgence, pas une vidéo. Lymphœdème, cancer ou maladie du cœur : suis ton équipe soignante.'],
  relax: ['Se poser, relâcher les tensions, préparer le calme.', 'Si l’immobilité t’angoisse, garde les yeux ouverts ou arrête.'],
};
export const isCare = (v) => !!CARE[v.cats[0]];
export const LVL = ['', 'Débutant', 'Intermédiaire', 'Avancé'];
export const HARD = ['', 'Douce', 'Modérée', 'Soutenue'];
export const AIMS = { souplesse: ['Souplesse', ['yoga', 'mobilite']], force: ['Force', ['renfo', 'haut', 'bas', 'full']], souffle: ['Souffle', ['doux', 'cardio']], posture: ['Posture et gainage', ['pilates', 'core']], detente: ['Détente', ['yoga', 'recup']] };
export const TIMES = { 10: ['15 min ou moins', 0, 15], 20: ['15 à 25 min', 15, 25], 30: ['Plus de 25 min', 25, 999] };

export const minOf = (v) => (v.sec ? Math.max(1, Math.round(v.sec / 60)) : null);
export const levelText = (v) => (!v.lvl ? 'Niveau non précisé' : v.lvl[0] === 1 && v.lvl[1] === 3 ? 'Tous niveaux' : v.lvl[0] === v.lvl[1] ? LVL[v.lvl[0]] : `${LVL[v.lvl[0]]} à ${LVL[v.lvl[1]].toLowerCase()}`);
export const gearList = (v) => { const need = (v.gear || []).join(', '); const opt = (v.opt || []).map((g) => `${g} (facultatif)`).join(', '); const t = [need, opt].filter(Boolean).join(', '); return t ? t.charAt(0).toUpperCase() + t.slice(1) : v.mine && !v.gear ? 'Matériel non précisé' : 'Sans matériel'; };
// Titre tel que la chaîne l'a écrit, sans les emojis
export const cleanTitle = (t) => String(t || '').replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu, '').replace(/\s+/g, ' ').replace(/^[\s|•-]+|[\s|•-]+$/g, '').trim();
export const has = (v, k) => (v.is || []).includes(k);
export const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
export const thumbUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// Identifiant d'une vidéo dans un lien YouTube, sinon null. Aucun autre site n'est accepté.
export function videoId(text) {
  const s = String(text || '').trim(); const ok = (x) => (/^[\w-]{11}$/.test(x || '') ? x : null);
  const m = s.match(/(?:https?:\/\/)?((?:www\.|m\.|music\.)?youtube\.com|youtu\.be|(?:www\.)?youtube-nocookie\.com)\/(\S*)/i); if (!m) return null;
  if (m.index && /[\w.@-]/.test(s[m.index - 1])) return null; // faux-youtube.com
  const [path, query = ''] = m[2].split('#')[0].split('?'); if (/youtu\.be$/i.test(m[1])) return ok(path.split('/')[0]);
  const q = query.split('&').map((x) => x.split('=')).find(([k]) => k === 'v'); if (/^watch\/?$/.test(path)) return ok(q?.[1]);
  const p = path.match(/^(?:shorts|embed|live|v)\/([^/]+)/); return ok(p?.[1]);
}

// ---------- Filtres ----------
export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const owns = (v, equipment = []) => (v.gear || []).every((g) => g === 'tapis' || g === 'chaise' || equipment.includes(g));
export function matches(v, f, equipment = []) {
  const m = minOf(v); const t = TIMES[f.time];
  return (!f.cat || v.cats.includes(f.cat)) && (!t || (m != null && m > t[1] - (t[1] ? 0.5 : 1) && m <= t[2])) && (!f.lvl || (v.lvl && v.lvl[0] <= f.lvl && v.lvl[1] >= f.lvl))
    && (!f.own || owns(v, equipment)) && (!f.fr || v.lang === 'fr') && (!f.soft || v.hard === 1) && (!f.q || norm(f.q).split(/\s+/).every((w) => norm(`${v.title} ${v.by} ${v.cats.map((c) => CATS[c][0]).join(' ')}`).includes(w)));
}

// ---------- Blessures ----------
// Ce qu'une catégorie sollicite en général : 1 un peu, 2 beaucoup. Prudent : le détail d'une vidéo n'est pas connu.
const LOAD = {
  pilates: { dos: 1, nuque: 1, poignet: 1, hanche: 1, epaule: 1 }, yoga: { poignet: 1, epaule: 1, genou: 1, dos: 1, hanche: 1, nuque: 1 }, mobilite: { epaule: 1, hanche: 1, dos: 1 }, recup: { hanche: 1, dos: 1 },
  renfo: { genou: 1, dos: 1, epaule: 1, poignet: 1, coude: 1 }, full: { genou: 2, dos: 1, epaule: 1, poignet: 1, coude: 1, hanche: 1, cheville: 1 }, haut: { epaule: 2, coude: 2, poignet: 2, nuque: 1 }, bas: { genou: 2, hanche: 2, cheville: 1, dos: 1 },
  core: { dos: 2, nuque: 2, epaule: 1, poignet: 1 }, cardio: { genou: 2, cheville: 2, hanche: 1, dos: 1 }, doux: { genou: 1, cheville: 1, hanche: 1 },
  digest: { poignet: 1, genou: 1, dos: 1, hanche: 1, epaule: 1, nuque: 1 }, ventre: {}, souffle: {}, visage: {}, guasha: {}, drainage: { hanche: 1, genou: 1, cheville: 1 }, relax: {},
};
// 'ok' | 'care' (à suivre avec prudence) | 'no' (pas recommandée)
export function safety(v, injuries = []) {
  let out = 'ok';
  for (const i of injuries.filter((x) => x.active !== false)) {
    let n = Math.max(0, ...v.cats.map((c) => (v.cats[0] === 'pilates' && c !== 'pilates' ? Math.min(1, LOAD[c][i.zone] || 0) : LOAD[c][i.zone] || 0)));
    if (i.zone === 'genou' && has(v, 'genoux')) n = Math.min(n, 1); if (v.hard === 3 && n) n = 2;
    if (n && (i.level === 'eviter' || n === 2)) return 'no'; if (n) out = 'care';
  }
  return out;
}

// ---------- Ce que le jour demande ----------
const SES = { pecs: 'haut', dos: 'haut', epaules: 'haut', biceps: 'haut', triceps: 'haut', bras: 'haut', haut: 'haut', jambes: 'bas', fessiers: 'bas', jambesFessiers: 'bas', bas: 'bas', abdos: 'core', full: 'full', stabilite: 'core', cardio: 'doux', mobilite: 'mobilite' };
const WKC = { A: ['haut'], B: ['core', 'pilates'], C: ['doux', 'cardio'] };
// Catégories d'une séance prévue : son nom d'abord (« Pilates doux »), puis son type
export function catsOf(item, session = null) {
  const n = norm(item.name); const soft = /\bdou(x|ce)\b|recup|detente/.test(n);
  const by = /pilates/.test(n) ? ['pilates'] : /yoga/.test(n) ? ['yoga'] : /etirement|stretch|mobilite|souplesse/.test(n) ? ['mobilite'] : /recup/.test(n) ? ['recup', 'mobilite'] : /gainage|abdo/.test(n) ? ['core'] : null;
  const c = by || (!item.custom ? WKC[item.id] : SES[session?.cat] ? [SES[session.cat]] : null) || ['full', 'renfo']; return { cats: c, soft };
}
// dec : décision du coach central ; sessions : séances personnelles. Renvoie { mode, cats, soft, max, lvl, title, text } ou null.
export function wanted(dec, sessions = []) {
  if (!dec) return null; const x = dec.choice === 'plan' ? { action: 'keep', kept: true } : dec.train; const left = (dec.planned || []).filter((p) => !p.done); const lift = left.find((p) => p.kind === 'lift'); const run = left.find((p) => p.kind === 'run');
  const sore = (dec.state?.sym?.crampes || 0) > 0; const period = !!dec.st?.bleeding || sore; const base = { regles: period && sore, period, soft: false, max: null, down: 0 };
  if (dec.train.medical || dec.state?.sick) return null; // douleur forte ou maladie : aucune vidéo
  if (x.action === 'paused') return { ...base, mode: 'free', cats: ['yoga', 'mobilite', 'recup'], soft: true, title: 'Ton programme est en pause', text: 'Rien n’est attendu. Si l’envie vient, voici du doux.' };
  if (x.action === 'rest') return { ...base, mode: 'soft', cats: ['recup', 'mobilite', 'yoga'], soft: true, max: 20, title: 'Aujourd’hui, repos', text: 'Le repos suffit. Quelques étirements tranquilles restent possibles.' };
  if (x.action === 'swap' || x.action === 'postpone') return { ...base, mode: 'soft', cats: ['mobilite', 'recup', 'yoga', 'pilates'], soft: true, max: 30, title: 'À la place, tout en douceur', text: 'Ton coach conseille d’alléger aujourd’hui.' };
  if (lift) {
    const c = catsOf(lift, sessions.find((s) => s.id === lift.id)); const light = x.action === 'lighter'; const k = light ? x.k || 0.7 : 1;
    return { ...base, mode: 'support', cats: c.cats, soft: c.soft, target: Math.max(10, Math.round(lift.minutes * k)), max: light ? Math.max(15, Math.round(lift.minutes * k) + 5) : null, down: light ? 1 : 0, title: `En support de « ${lift.name} »`, text: light ? 'Plus court et plus facile que prévu, comme ton coach le conseille.' : 'Au choix : ta séance dans l’app, ou une de ces vidéos.' };
  }
  if (run) return { ...base, mode: 'run', cats: ['mobilite', 'recup'], soft: true, max: 25, course: true, title: 'Autour de ta course', text: 'Pour t’échauffer avant ou t’étirer après. Ta course reste la séance du jour.' };
  if (x.action === 'done') return { ...base, mode: 'after', cats: ['recup', 'mobilite'], soft: true, max: 25, course: (dec.load?.today || []).some((w) => w.activity === 'run'), title: 'Pour récupérer', text: 'La séance est faite. Des étirements, seulement si tu en as envie.' };
  if (x.swap === 'soft') return { ...base, mode: 'soft', cats: ['recup', 'mobilite', 'yoga'], soft: true, max: 25, title: 'Tout en douceur', text: 'Un jour calme tombe bien.' };
  return { ...base, mode: 'free', cats: ['pilates', 'yoga', 'mobilite', 'doux'], title: 'Si tu as envie de bouger', text: 'Rien n’est prévu aujourd’hui : c’est libre.' };
}

// ---------- Recommandation ----------
// Difficulté indiquée par la personne : deux « trop difficile » récents abaissent le niveau proposé, dans cette catégorie.
export function levelFor(cat, base, rates, byId) {
  const l = Object.entries(rates || {}).map(([id, r]) => ({ r, v: byId[id] })).filter((x) => x.v?.cats.includes(cat) && x.r.fit).sort((a, b) => b.r.at - a.r.at).slice(0, 4);
  return Math.max(1, base - (l.filter((x) => x.r.fit === 'hard').length >= 2 ? 1 : 0)); // jamais relevé tout seul
}
export function recommend({ list, want, level = 1, equipment = ['tapis'], injuries = [], data = {}, time = null, today, shift = 0, n = 3 }) {
  if (!want) return []; const byId = Object.fromEntries(list.map((v) => [v.id, v])); const fav = new Set(data.fav || []); const rate = data.rate || {}; const seen = data.seen || {}; const now = Date.now();
  const aims = (data.aims || []).flatMap((a) => AIMS[a]?.[1] || []); const T = TIMES[time] || null;
  const out = [];
  for (const v of list) {
    const m = minOf(v); const at = want.cats.findIndex((c) => v.cats.includes(c)); if (at < 0 || !m || !v.lvl) continue;
    if (!owns(v, equipment) || safety(v, injuries) === 'no' || (want.soft && v.hard > 1) || data.blocked?.[v.id]) continue;
    if (has(v, 'regles') && !want.period) continue; if (has(v, 'course') && !want.course && want.mode !== 'after') continue; if (has(v, 'echauf') && want.mode !== 'run') continue;
    if (T ? !(m >= T[1] && m <= T[2]) : want.max && m > want.max) continue;
    const lv = Math.max(1, levelFor(v.cats[0], level, rate, byId) - want.down); if (v.lvl[0] > lv) continue; // jamais au-dessus du niveau indiqué
    const r = rate[v.id]; if (r && (r.stars <= 2 || r.fit === 'hard')) continue;
    let s = 3 - at * 0.35 + (v.cats[0] === want.cats[at] ? 1.5 : 0); const why = [];
    if (want.regles && has(v, 'regles')) { s += 6; why.push('Pensée pour les règles douloureuses'); }
    if (want.course && has(v, 'course')) { s += 2.5; why.push('Pensée pour la course à pied'); }
    if (want.mode === 'run' && has(v, 'echauf')) { s += 3; why.push('Pour t’échauffer avant'); }
    if (v.lvl[1] >= lv) s += 0.8; else s -= (lv - v.lvl[1]) * 0.8;
    if (want.target) { const d = Math.abs(m - want.target); s -= Math.min(2, d / 12); if (d <= 5) why.push(`Proche des ${want.target} min prévues`); }
    if (aims.some((c) => v.cats.includes(c))) { s += 1.2; why.push('Dans tes objectifs'); }
    if (v.lang === 'fr') s += 0.6; if (fav.has(v.id)) { s += 1; why.push('Dans tes favoris'); } if (r?.stars >= 4) { s += 1; why.push('Tu l’as appréciée'); }
    const days = seen[v.id] ? (now - seen[v.id].last) / 864e5 : 99; if (days < 10) s -= 3 * (1 - days / 10); // pas toujours les mêmes
    s += seeded(`${today}|${shift}|${v.id}`)() * 2.2; if (!why.length) why.push(v.lvl[0] <= lv && v.lvl[1] >= lv ? `${levelText(v)}, ${HARD[v.hard].toLowerCase()}` : HARD[v.hard]);
    out.push({ v, s, why, care: safety(v, injuries) === 'care' });
  }
  out.sort((a, b) => b.s - a.s || a.v.id.localeCompare(b.v.id));
  const pick = []; for (const strict of [true, false]) for (const x of out) if (pick.length < n && !pick.includes(x) && (!strict || !pick.some((p) => p.v.by === x.v.by))) pick.push(x); // des chaînes différentes si possible
  return pick;
}

// ---------- Ce que la personne note ----------
export const fresh = () => ({ fav: [], seen: {}, rate: {}, mine: [], aims: [], blocked: {} });
export const markSeen = (d, id, at = Date.now()) => ({ ...d, seen: { ...d.seen, [id]: { first: d.seen?.[id]?.first || at, last: at, n: (d.seen?.[id]?.n || 0) + (at - (d.seen?.[id]?.last || 0) > 36e5 ? 1 : 0) } } });
export const toggleFav = (d, id) => ({ ...d, fav: (d.fav || []).includes(id) ? d.fav.filter((x) => x !== id) : [id, ...(d.fav || [])] });
export const setRate = (d, id, patch, at = Date.now()) => ({ ...d, rate: { ...d.rate, [id]: { ...(d.rate?.[id] || {}), ...patch, at } } });
