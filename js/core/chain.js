// Supersets et séries d'échauffement des séances personnelles (27/12/2026). Fonctions pures, testées par scripts/tests-nouveautes.sh.
// Superset : des exercices voisins qui portent le même `ss`, 3 au plus. Un `ss` isolé ne compte pas.
// Échauffement : `ramp` (0 à 3) séries légères avant la première. Elles partent de la charge déjà prévue par la personne,
// toujours en dessous, et ne comptent jamais dans l'historique, les volumes ou les records.
export const MAX = 3;
export const canChain = (i) => !!i && !i.w && !i.quick && i.mode !== 'cardio';
// Places des voisins du même superset, i compris
export function groupOf(items, i) {
  const id = items[i]?.ss; if (!id) return [i]; let a = i; let b = i;
  while (a > 0 && items[a - 1].ss === id) a--; while (b < items.length - 1 && items[b + 1].ss === id) b++;
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
}
export const linked = (items, i) => !!items[i]?.ss && items[i + 1]?.ss === items[i].ss;
export const canLink = (items, i) => canChain(items[i]) && canChain(items[i + 1]) && !linked(items, i) && groupOf(items, i).length + groupOf(items, i + 1).length <= MAX;
export function link(items, i, id) {
  if (!canLink(items, i)) return items; const g = new Set([...groupOf(items, i), ...groupOf(items, i + 1)]);
  return items.map((x, k) => (g.has(k) ? { ...x, ss: id } : x));
}
export function unlink(items, i, id) { const g = new Set(groupOf(items, i).filter((k) => k > i)); return clean(items.map((x, k) => (g.has(k) ? { ...x, ss: id } : x)), id); }
// Après un déplacement, un retrait ou un remplacement : plus de `ss` isolé, et un superset coupé en deux devient deux
export function clean(items, id) {
  const seen = new Set(); let n = 0; const out = items.map((x) => ({ ...x }));
  for (let i = 0; i < out.length;) {
    const g = groupOf(out, i); const old = out[i].ss;
    if (old) { if (g.length < 2) delete out[i].ss; else if (seen.has(old)) { const fresh = `${id}-${++n}`; g.forEach((k) => { out[k].ss = fresh; }); } else seen.add(old); }
    i += g.length;
  }
  return out;
}
export const letter = (items, i) => { const g = groupOf(items, i); return g.length > 1 ? 'ABC'[g.indexOf(i)] : ''; };

// ---------- Pendant la séance ----------
const open = (x) => !x.fb && !x.skipped;
// Après une série de l'exercice i : { i, rest } pour la suivante (repos seulement quand le tour est fini), ou null si le superset est terminé
export function nextSet(items, i) {
  const g = groupOf(items, i).filter((k) => open(items[k])); if (g.length < 2) return null;
  const at = g.indexOf(i); const order = [...g.slice(at + 1), ...g.slice(0, at + 1)]; const j = order.find((k) => items[k].log.length < items[k].sets);
  return j == null ? { done: true } : { i: j, rest: j <= i ? Math.max(...g.map((k) => items[k].rest || 0)) : 0 };
}
// Retour à demander : un exercice du superset dont les séries sont finies et qui n'a pas encore son « Comment c'était ? »
export const toRate = (items, i) => groupOf(items, i).find((k) => open(items[k]) && items[k].log.length >= items[k].sets) ?? -1;
export const pendingIn = (items, i) => groupOf(items, i).find((k) => k !== i && open(items[k])) ?? -1;

// ---------- Séries d'échauffement ----------
const PLAN = { 1: [[0.5, 8]], 2: [[0.4, 8], [0.7, 4]], 3: [[0.4, 8], [0.6, 5], [0.8, 3]] };
export const rampLeft = (it) => (it.mode === 'reps' && !it.w && !it.log?.length ? Math.max(0, (it.ramp || 0) - (it.rampDone || 0)) : 0);
// kg : charge prévue pour la première série. own : haltères possédés, à la maison. bar : barre de 20 kg.
export function rampSet(it, kg, { own = null, bar = false } = {}) {
  const of = Math.min(3, it.ramp || 0); const n = it.rampDone || 0; const p = PLAN[of]?.[n]; if (!p) return null;
  const reps = Math.min(p[1], Math.max(3, it.reps || p[1])); let w = null;
  if (kg > 0) { const t = kg * p[0]; w = own ? [...own].reverse().find((k) => k <= t) ?? own.find((k) => k < kg) ?? null : Math.floor(t / (kg <= 20 ? 1 : 2.5)) * (kg <= 20 ? 1 : 2.5) || null; if (bar && kg > 20) w = Math.max(20, w || 0); if (w >= kg) w = null; }
  return { n: n + 1, of, reps, kg: w };
}
