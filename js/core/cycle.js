// Cycle menstruel : fonctions pures, calculées à partir des jours notés dans Bien-être (day.checkin.period).
// Aucune donnée en double : le calendrier du cycle EST la liste des jours où « règles » est coché.
//
// RÈGLES, À NE PAS ASSOUPLIR :
//  · le jour 1 est le premier jour des règles ; ni 28 jours, ni ovulation au 14e jour supposés ;
//  · une ovulation calculée est une « période probable », jamais une ovulation confirmée, et ne sert pas à la contraception ;
//  · contraception hormonale, absence de règles : aucune phase n'est simulée ;
//  · cycles irréguliers ou pas assez de notes : pas de phase affichée, les sensations du jour passent d'abord.
// Repères : phase lutéale 12,4 jours en moyenne, de 7 à 17 (Bull 2019, 612 613 cycles) ; cycle courant de 24 à 38 jours,
// saignements de 8 jours au plus (FIGO). Voir README « Coach central ».
import { addDays, diffDays } from './dates.js';

export const MODES = {
  cycle: ['Cycles naturels', 'Des règles à intervalles plutôt réguliers'],
  irregular: ['Cycles irréguliers', 'Durées très variables, ou difficiles à prévoir'],
  hormonal: ['Contraception hormonale', 'Pilule, implant, stérilet hormonal, patch, anneau, injection'],
  none: ['Pas de règles en ce moment', 'Ménopause, grossesse, allaitement ou autre raison'],
  off: ['Ne pas suivre le cycle', 'Aucune question ni conseil à ce sujet'],
};
export const PHASES = { menstruelle: 'Règles', folliculaire: 'Phase folliculaire', ovulatoire: 'Période ovulatoire probable', luteale: 'Phase lutéale' };
const LUTEAL = 12; const OLD = { ovulation: 'ovulatoire' };

// Le suivi du cycle est-il montré ? Jamais à un homme ; pour les autres, tant que ce n'est pas refusé.
export const tracks = (p) => p.sex !== 'homme' && p.physio?.mode !== 'off';
export const modeOf = (p) => (p.sex === 'homme' ? 'off' : p.physio?.mode || null);

// Épisodes de saignement : jours consécutifs, un ou deux oublis tolérés.
export function bleeds(days) {
  const l = days.filter((d) => d.checkin?.period === true).map((d) => d.id).sort(); const out = [];
  for (const d of l) { const b = out.at(-1); if (b && diffDays(b.to, d) <= 3) { b.to = d; b.n++; } else out.push({ from: d, to: d, n: 1 }); }
  return out.map((b) => ({ ...b, len: diffDays(b.from, b.to) + 1 }));
}
// Un saignement moins de 15 jours après le précédent n'ouvre pas un cycle : il est gardé à part.
export function cycles(days) {
  const list = []; const extra = [];
  for (const b of bleeds(days)) { const c = list.at(-1); if (c && diffDays(c.from, b.from) < 15) extra.push(b); else list.push({ from: b.from, bleed: b.len }); }
  // Au-delà de 60 jours, des règles ont sans doute été oubliées : la durée ne compte pas dans les moyennes.
  return { list: list.map((c, i) => { const next = list[i + 1]; const len = next ? diffDays(c.from, next.from) : null; return { ...c, len, ok: len != null && len <= 60, end: next ? addDays(next.from, -1) : null }; }), extra };
}
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
export function median(l) { const s = [...l].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

// Où en est-on aujourd'hui ? Toujours avec le degré de certitude et ce qui l'explique.
export function status(days, profile, today) {
  const mode = modeOf(profile); const past = days.filter((d) => d.id <= today); const base = { mode, phase: null, sure: 'none', day: null, lengths: [], bleeding: past.find((d) => d.id === today)?.checkin?.period === true };
  if (!tracks(profile)) return { ...base, on: false, bleeding: false };
  if (mode === 'hormonal' || mode === 'none') return { ...base, on: true, natural: false, extra: [], list: [], why: mode === 'hormonal' ? 'Avec une contraception hormonale, ton corps ne suit pas forcément les quatre phases d’un cycle. Je me base donc sur ce que tu ressens.' : 'Sans règles, aucune phase n’est estimée. Je me base sur ce que tu ressens.' };
  const { list, extra } = cycles(past); const last = list.at(-1); const lengths = list.filter((c) => c.ok).map((c) => c.len).slice(-6);
  const age = Number(profile.age) || 30; const spread = lengths.length > 1 ? Math.max(...lengths) - Math.min(...lengths) : null; const allowed = age >= 26 && age <= 41 ? 7 : 9; // FIGO
  const typical = Number(profile.physio?.typical) || null; const irregular = mode === 'irregular' || (lengths.length >= 3 && spread > allowed);
  const out = { ...base, on: true, natural: true, list, extra, lengths, spread, irregular, mean: lengths.length ? Math.round(mean(lengths)) : null, bleed: list.length ? Math.round(median(list.slice(-6).map((c) => c.bleed))) : null };
  const told = past.find((d) => d.id === today)?.checkin?.phase; const said = told && told !== 'inconnue' ? OLD[told] || told : null;
  if (last) out.day = diffDays(last.from, today) + 1;
  // Bornes de la durée du cycle en cours : tes cycles, sinon la durée que tu as indiquée, avec une marge plus large.
  // Même des cycles identiques ne garantissent pas le suivant : jamais moins de deux jours de marge autour de la moyenne.
  const mid = lengths.length ? mean(lengths) : 0; const lo = lengths.length >= 2 ? Math.min(Math.min(...lengths) - (lengths.length < 4 ? 1 : 0), Math.floor(mid - 2)) : lengths.length === 1 ? lengths[0] - 3 : typical ? typical - 3 : null;
  const hi = lengths.length >= 2 ? Math.max(Math.max(...lengths) + (lengths.length < 4 ? 1 : 0), Math.ceil(mid + 2)) : lengths.length === 1 ? lengths[0] + 3 : typical ? typical + 3 : null;
  if (last && lo && !irregular) out.next = { from: addDays(last.from, lo), to: addDays(last.from, hi) };
  const bleedLen = Math.min(8, out.bleed || 5); const seen = last ? diffDays(addDays(last.from, last.bleed - 1), today) : null;
  if (out.bleeding && last && today < addDays(last.from, 15)) return { ...out, phase: 'menstruelle', sure: 'noted', why: 'Tu as noté tes règles aujourd’hui.' };
  if (said) return { ...out, phase: said, sure: 'told', why: 'C’est la phase que tu as indiquée aujourd’hui.' };
  if (!last) return { ...out, why: 'Note le premier jour de tes prochaines règles : le suivi commence là.' };
  if (out.day <= bleedLen && seen <= 2 && last.bleed < bleedLen && past.find((d) => d.id === today)?.checkin?.period == null) return { ...out, phase: 'menstruelle', sure: 'estimated', why: `Tes règles ont commencé il y a ${out.day - 1 || 1} jour${out.day > 2 ? 's' : ''}. Confirme si elles continuent.` };
  if (irregular) return { ...out, sure: 'unsure', why: `Tes cycles varient${spread != null ? ` de ${Math.min(...lengths)} à ${Math.max(...lengths)} jours` : ''} : estimer une phase serait trompeur. Tes sensations passent d’abord.` };
  if (!lo) return { ...out, sure: 'unsure', why: 'Il me manque un cycle complet, ou ta durée habituelle, pour estimer une phase.' };
  if (out.day > hi) return { ...out, sure: 'unsure', late: out.day - hi, why: 'Ce cycle est plus long que les précédents. Je n’estime plus de phase tant que tes règles ne sont pas notées.' };
  const ov = [Math.max(bleedLen + 1, lo - LUTEAL - 3), hi - LUTEAL + 2]; out.ov = { from: addDays(last.from, ov[0] - 1), to: addDays(last.from, ov[1] - 1) };
  const phase = out.day < ov[0] ? 'folliculaire' : out.day <= ov[1] ? 'ovulatoire' : 'luteale'; const few = lengths.length < 2;
  return { ...out, phase, sure: 'estimated', few, pre: phase === 'luteale' && out.day >= lo - 6, why: lengths.length ? `Estimation à partir de ${lengths.length > 1 ? `tes ${lengths.length} derniers cycles` : 'ton dernier cycle'}${few ? ' : elle s’affinera avec les prochains' : ''}.` : `Estimation à partir de la durée que tu as indiquée (${typical} jours). Elle s’affinera avec tes notes.` };
}

// Pour relire le passé : phase d'un jour dans un cycle terminé, comptée depuis les règles suivantes (donc plus sûre).
// `left` : jours restants avant les règles suivantes. Un cycle irrégulier garde ses jours de règles et d'avant-règles.
export function placeIn(c, date) {
  if (date < c.from || (c.end && date > c.end)) return null; const day = diffDays(c.from, date) + 1;
  if (day <= c.bleed) return { day, zone: 'menstruelle', left: c.len ? c.len - day + 1 : null }; if (!c.ok) return { day, zone: null, left: null };
  const left = c.len - day + 1; return { day, left, zone: left <= 5 ? 'avant' : left <= LUTEAL ? 'luteale' : left <= LUTEAL + 4 ? 'ovulatoire' : 'folliculaire' };
}

// Ce qui mérite un avis médical : des faits notés, jamais un diagnostic.
export function alerts(days, st, today) {
  if (!st.on) return []; const out = []; const recent = days.filter((d) => d.id <= today && d.id > addDays(today, -100));
  const long = bleeds(recent).find((b) => b.len > 8); if (long) out.push(['long', 'Des saignements notés pendant plus de 8 jours de suite.']);
  if (st.natural) {
    const m = st.lengths.length >= 3 ? median(st.lengths) : null; if (m && (m < 24 || m > 38)) out.push(['length', `Des cycles d’environ ${Math.round(m)} jours, en dehors de l’intervalle courant de 24 à 38 jours.`]);
    if (st.extra?.some((b) => b.from > addDays(today, -60))) out.push(['between', 'Des saignements notés entre deux règles.']);
    if (st.day > 90) out.push(['absent', 'Aucunes règles notées depuis plus de 90 jours. Si tu ne les as pas simplement oubliées, un test de grossesse ou un avis médical est utile.']);
  }
  const bad = recent.filter((d) => d.checkin?.sym?.crampes === 3).map((d) => d.id); const groups = bad.filter((d, i) => !i || diffDays(bad[i - 1], d) > 10).length;
  if (groups >= 2) out.push(['pain', 'Des douleurs de règles fortes, plusieurs fois de suite.']);
  if (recent.some((d) => d.id > addDays(today, -10) && d.checkin?.sym?.abondant)) out.push(['heavy', 'Des règles très abondantes. Changer de protection toutes les 3 heures ou moins, ou des caillots importants, est une raison de consulter.']);
  return out.map(([id, text]) => ({ id, text }));
}
