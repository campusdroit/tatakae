// Body Wellness : ce que la personne observe (ventre, visage, jambes, transit) et les routines proposées.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · tout est facultatif : ni objectif, ni série, ni rappel, ni photo demandée ;
//  · les notes restent dans day.checkin (une seule écriture) : checkin.body, et checkin.sym.ventre déjà utilisé par le coach ;
//  · un gonflement n'est jamais expliqué tout seul par le cycle, le sel ou le stress : on montre ce qui a été noté ensemble ;
//  · un signal inquiétant passe avant toute routine, et aucune routine ne traite quoi que ce soit.
import { ROUTINES } from '../data/care.js';
import { verdict } from '../data/injuries.js';
import { addDays } from './dates.js';

export const AREAS = { ventre: ['Ventre gonflé', 'bowl', 'sage'], visage: ['Visage gonflé', 'sun', 'sun'], jambes: ['Jambes lourdes ou gonflées', 'walk', 'sky'] };
export const FEEL = ['Non', 'Un peu', 'Moyen', 'Beaucoup'];
export const TRANSIT = { lent: 'Lent', normal: 'Habituel', rapide: 'Rapide' };
export const WHEN = { matin: 'Le matin', repas: 'Après un repas', soir: 'Le soir', tout: 'Toute la journée' };
export const FACTORS = { rapide: 'Repas rapide', copieux: 'Repas copieux', sale: 'Repas salé', gazeux: 'Boisson gazeuse', alcool: 'Alcool', assis: 'Longtemps assis', debout: 'Longtemps debout', chaleur: 'Chaleur', nuit: 'Nuit courte', stress: 'Stress', aliment: 'Un aliment précis' };

export const levelOf = (c, area) => (area === 'ventre' ? (c?.sym?.ventre ? c.body?.ventre || 1 : 0) : c?.body?.[area] || 0);
// Modifie un check-in (copie fournie par setCheck). Reprendre la même réponse l'efface.
export function note(c, k, v) {
  const b = { ...(c.body || {}) };
  if (k === 'ventre') { const n = Number(v); c.sym = { ...(c.sym || {}) }; if (n && levelOf(c, 'ventre') !== n) { c.sym.ventre = 1; b.ventre = n; } else { delete c.sym.ventre; if (n) delete b.ventre; else b.ventre = b.ventre === 0 ? undefined : 0; } }
  else if (k === 'visage' || k === 'jambes') { const n = Number(v); if (b[k] === n) delete b[k]; else b[k] = n; }
  else if (k === 'factor') { const l = b.with || []; b.with = l.includes(v) ? l.filter((x) => x !== v) : [...l, v]; if (!b.with.length) delete b.with; }
  else if (b[k] === v) delete b[k]; else b[k] = v;
  for (const x of Object.keys(b)) if (b[x] === undefined) delete b[x];
  if (Object.keys(b).length) c.body = b; else delete c.body;
  return c;
}
// Résumé simple des derniers jours, sans interprétation
export function recap(days, today, span = 21) {
  const from = addDays(today, -span + 1); const l = days.filter((d) => d.id >= from && d.id <= today && d.checkin); const out = { days: 0, span };
  for (const a of Object.keys(AREAS)) { const x = l.filter((d) => levelOf(d.checkin, a) > 0); out[a] = { n: x.length, week: x.filter((d) => d.id > addDays(today, -7)).length, with: count(x.flatMap((d) => d.checkin.body?.with || [])), when: count(x.map((d) => d.checkin.body?.when).filter(Boolean)) }; }
  out.lent = l.filter((d) => d.checkin.body?.transit === 'lent').length; out.days = l.filter((d) => d.checkin.body || d.checkin.sym?.ventre).length; return out;
}
const count = (l) => Object.entries(l.reduce((m, x) => ({ ...m, [x]: (m[x] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
// Quand la répétition mérite un avis. Seuils choisis pour l'app, volontairement bas : ce ne sont pas des critères médicaux.
export function notices(r) {
  const out = [];
  if (r.ventre.n >= 10) out.push(['ventre', `Tu as noté un ventre gonflé ${r.ventre.n} jours sur les ${r.span} derniers. Quand cela revient aussi souvent, un médecin peut chercher pourquoi.`]);
  if (r.visage.week >= 4) out.push(['visage', `Visage gonflé noté ${r.visage.week} jours cette semaine. Un gonflement qui dure ou qui n’a pas d’explication mérite un avis médical.`]);
  if (r.jambes.week >= 4) out.push(['jambes', `Jambes lourdes ou gonflées ${r.jambes.week} jours cette semaine. Si cela ne passe pas en quelques jours, demande un avis. Un seul côté gonflé : sans attendre.`]);
  if (r.lent >= 10) out.push(['ventre', `Transit lent noté ${r.lent} jours sur les ${r.span} derniers : parles-en à un pharmacien ou à un médecin.`]);
  return out;
}

// ---------- Routines ----------
export const minutesOf = (r) => Math.max(1, Math.round(r.steps.reduce((s, x) => s + x[0], 0) / 60));
// Étapes possibles avec les blessures notées ; belly : massages et pressions du ventre écartés pendant une grossesse
export function fitted(r, { injuries = [], pregnant = false } = {}) {
  const steps = r.steps.filter(([, g]) => !g.startsWith('ex:') || verdict(g.slice(3), injuries) !== 'no');
  return { ...r, steps, cut: r.steps.length - steps.length, blocked: pregnant && !!r.belly };
}
export function moment(hour, meals = false) { return hour < 11 ? 'matin' : hour >= 18 ? 'soir' : meals ? 'repas' : 'jour'; }
// Une seule idée, selon ce qui est noté aujourd'hui, puis l'heure. null si une douleur forte est notée : pas de routine dans ce cas.
export function suggest(c, { hour = 12, trained = false, fav = [], injuries = [], pregnant = false } = {}) {
  if ((c?.pain?.level || 0) >= 3 || c?.sick) return null; const at = moment(hour); const L = (a) => levelOf(c, a);
  const want = []; const add = (ok, id, why) => { if (ok) want.push({ id, why }); };
  add(L('jambes') >= 1, 'jambes', 'Tu as noté des jambes lourdes'); add(L('visage') >= 1 && at === 'matin', 'visage-matin', 'Tu as noté un visage gonflé');
  add(L('ventre') >= 1 && at === 'soir', 'digestif', 'Tu as noté un ventre gonflé'); add(L('ventre') >= 1, 'repas', 'Tu as noté un ventre gonflé'); add(c?.body?.transit === 'lent', 'massage-ventre', 'Tu as noté un transit lent');
  add((c?.stress || 0) >= 4, 'souffle', 'Tu as noté une journée tendue'); add(trained, 'recup', 'Après ta séance du jour');
  const f = fav.map((id) => ROUTINES.find((r) => r.id === id)).filter((r) => r && [at, 'jour'].includes(r.when)); if (f[0]) want.push({ id: f[0].id, why: 'Dans tes favoris' });
  add(at === 'matin', 'matin', 'Pour commencer en douceur'); add(at === 'soir', 'soir', 'Pour finir la journée'); add(true, 'souffle', 'Trois minutes, où tu veux');
  for (const x of want) { const r = fitted(ROUTINES.find((y) => y.id === x.id), { injuries, pregnant }); if (!r.blocked && r.steps.length >= 2) return { r, why: x.why }; }
  return null;
}
export const fresh = () => ({ fav: [], vid: {} });
