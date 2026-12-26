// Apprentissage individuel : des comparaisons simples et relisibles, faites cycle par cycle ou semaine par semaine.
//  · une seule observation ne donne jamais une tendance (il en faut au moins deux, qui vont dans le même sens) ;
//  · chaque tendance garde de quoi l'expliquer : sur combien de cycles, avec quels écarts ;
//  · ce sont des coïncidences observées dans les notes, pas des causes ni des diagnostics.
import { addDays, diffDays } from './dates.js';
import { placeIn, median } from './cycle.js';
import { isHard } from './load.js';

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
// Faim du jour : la note du jour, sinon la moyenne des faims notées avant les repas
export function hungerOf(d) {
  if (d?.checkin?.hunger) return d.checkin.hunger; const l = Object.values(d?.felt || {}).map((f) => f.hunger).filter(Boolean); return l.length ? mean(l) : null;
}
const SYM = { crampes: 'des douleurs de règles', ventre: 'le ventre gonflé', tete: 'des maux de tête', digestion: 'une digestion difficile', irritable: 'de l’irritabilité', seins: 'les seins sensibles', abondant: 'des règles abondantes', nausee: 'des nausées', visage: 'le visage gonflé', jambes: 'les jambes lourdes ou gonflées', transit: 'un transit lent' };
// Les trois derniers viennent de Body Wellness (checkin.body), le reste des symptômes du jour
const symOf = (c, s) => (s === 'transit' ? c?.body?.transit === 'lent' : s === 'visage' || s === 'jambes' ? c?.body?.[s] > 0 : c?.sym?.[s]);
export const symScore = (d) => Object.values(d?.checkin?.sym || {}).reduce((s, v) => s + Number(v || 0), 0);
export const METRICS = {
  hunger: { get: hungerOf, up: 'plus de faim', down: 'moins de faim' },
  energy: { get: (d) => d.checkin?.energy, up: 'plus d’énergie', down: 'moins d’énergie' },
  fatigue: { get: (d) => d.checkin?.fatigue, up: 'plus de fatigue', down: 'moins de fatigue' },
  mood: { get: (d) => d.checkin?.mood, up: 'une humeur meilleure', down: 'une humeur plus basse' },
  soreness: { get: (d) => d.checkin?.soreness, up: 'plus de courbatures', down: 'moins de courbatures' },
  sleep: { get: (d) => d.checkin?.sleepQuality, up: 'un sommeil meilleur', down: 'un sommeil moins bon' },
};
export const ZONES = { avant: 'dans les jours avant tes règles', menstruelle: 'pendant tes règles', folliculaire: 'après tes règles', ovulatoire: 'en milieu de cycle', luteale: 'après le milieu du cycle' };

// Pour chaque cycle terminé, écart entre une période et le reste du même cycle.
export function cycleTrends(days, st, { kcal = null } = {}) {
  const list = (st.list || []).filter((c) => c.ok).slice(-8); if (!list.length) return [];
  const per = list.map((c) => ({ c, days: days.filter((d) => d.id >= c.from && d.id <= c.end).map((d) => ({ d, zone: placeIn(c, d.id)?.zone })) }));
  const out = []; const M = { ...METRICS, ...(kcal ? { kcal: { get: kcal, up: 'des apports notés plus élevés', down: 'des apports notés plus bas', min: 120 } } : {}) };
  for (const [k, m] of Object.entries(M)) for (const zone of ['avant', 'menstruelle', 'folliculaire', 'ovulatoire']) {
    const gaps = []; for (const p of per) {
      const inn = []; const rest = []; for (const x of p.days) { const v = m.get(x.d); if (v != null) (x.zone === zone ? inn : rest).push(v); }
      if (inn.length >= 2 && rest.length >= 3) gaps.push(mean(inn) - mean(rest));
    }
    if (!gaps.length) continue; const g = mean(gaps); const min = m.min || 0.5; const dir = Math.sign(g); const same = gaps.filter((x) => Math.sign(x) === dir && Math.abs(x) >= min / 2).length;
    if (Math.abs(g) < min) continue; const level = gaps.length < 2 ? 'first' : same / gaps.length >= 0.66 && same >= 2 ? (same >= 4 ? 'strong' : 'trend') : null; if (!level) continue;
    out.push({ id: `${k}-${zone}`, metric: k, zone, dir, gap: g, cycles: gaps.length, same, level, text: `${m[dir > 0 ? 'up' : 'down']} ${ZONES[zone]}` });
  }
  // Symptômes qui reviennent
  for (const s of Object.keys(SYM)) for (const zone of ['avant', 'menstruelle']) {
    const seen = per.filter((p) => p.days.some((x) => x.zone === zone && x.d.checkin)).length; const n = per.filter((p) => p.days.some((x) => x.zone === zone && symOf(x.d.checkin, s))).length;
    if (n >= 2 && n / seen >= 0.5) out.push({ id: `sym-${s}-${zone}`, metric: 'sym', sym: s, zone, dir: 1, cycles: seen, same: n, level: n >= 4 ? 'strong' : 'trend', text: `${SYM[s]} ${ZONES[zone]}` });
  }
  return out.sort((a, b) => (b.level !== 'first') - (a.level !== 'first') || b.same - a.same);
}
export const sure = (t) => t.level !== 'first';
export const has = (trends, metric, zone, dir) => trends.find((t) => t.metric === metric && t.zone === zone && t.dir === dir && sure(t)) || null;
export const proof = (t) => (t.level === 'first' ? 'Vu sur un seul cycle : à confirmer.' : `Observé sur ${t.same} cycles sur ${t.cycles}.`);

// Tendances qui ne dépendent pas du cycle : récupération après l'effort, sommeil, plats qui rassasient.
export function dailyTrends(days, workouts) {
  const out = []; const hard = new Set(workouts.filter(isHard).map((w) => w.date));
  const split = (test, get, min = 4) => { const a = []; const b = []; for (const d of days) { const v = get(d); if (v == null) continue; const t = test(d); if (t != null) (t ? a : b).push(v); } return a.length >= min && b.length >= min ? { a: mean(a), b: mean(b), n: a.length } : null; };
  const after = split((d) => hard.has(addDays(d.id, -1)), (d) => d.checkin?.fatigue); if (after && after.a - after.b >= 0.5) out.push({ id: 'hard-fatigue', level: 'trend', text: 'plus de fatigue le lendemain d’une séance intense', why: `${after.n} lendemains comparés aux autres jours.` });
  const nap = split((d) => { const s = d.checkin?.sleepHours ?? d.health?.sleepHours; return s == null ? null : s < 6.5; }, (d) => hungerOf(d)); if (nap && nap.a - nap.b >= 0.5) out.push({ id: 'sleep-hunger', level: 'trend', text: 'plus de faim après une nuit de moins de 6 h 30', why: `${nap.n} nuits courtes comparées aux autres.` });
  const move = split((d) => workouts.some((w) => w.date === d.id && (w.minutes || 0) >= 30), (d) => hungerOf(d)); if (move && move.a - move.b >= 0.5) out.push({ id: 'sport-hunger', level: 'trend', text: 'plus de faim les jours où tu bouges au moins 30 minutes', why: `${move.n} jours actifs comparés aux autres.` });
  return out;
}
// Rassasiement noté après les repas : { r: { n, full, short } }. Deux notes au moins avant d'en tirer quelque chose.
export function satiety(days) {
  const m = {}; for (const d of days) for (const [slot, f] of Object.entries(d.felt || {})) { const r = d.meals?.[slot]?.r || f.r; if (!r || !f.full) continue; (m[r] ||= []).push(f.full); }
  const out = {}; for (const [r, l] of Object.entries(m)) out[r] = { n: l.length, mean: mean(l), good: l.length >= 2 && mean(l) >= 4, poor: l.length >= 2 && mean(l) <= 2.4 }; return out;
}
// Période d'observation : tant qu'il y a peu de notes, les conseils restent généraux
export function maturity(days, st, today) {
  const n = days.filter((d) => d.id > addDays(today, -60) && (d.checkin?.energy || d.checkin?.fatigue || hungerOf(d))).length; const cyc = (st.list || []).filter((c) => c.ok).length;
  return { notes: n, cycles: cyc, early: n < 10, text: n < 10 ? `Période d’observation : ${n} jour${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''} sur 10. D’ici là, mes conseils se basent sur ta journée, pas sur tes habitudes.` : st.natural && cyc < 2 ? 'Pour les tendances liées au cycle, il me faut au moins deux cycles complets notés.' : null };
}

// Poids lu au même moment de chaque cycle : pesées des jours 5 à 5 + 9 jours après le début des règles,
// là où l'eau varie le moins. Sinon une hausse d'avant-règles passerait pour une évolution.
export function weightByCycle(measurements, st) {
  const list = (st.list || []).slice(-7); const pts = measurements.filter((m) => m.weight != null && m.weight !== '');
  return list.map((c) => { const l = pts.filter((m) => { const d = diffDays(c.from, m.date) + 1; return d >= Math.max(5, c.bleed) && d <= 14 && (!c.end || m.date <= c.end); }); return l.length ? { from: c.from, kg: median(l.map((m) => Number(m.weight))), n: l.length } : null; }).filter(Boolean);
}
