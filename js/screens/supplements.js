// « Protéines et compléments » : ton besoin, tes apports, les aliments d'abord, puis des fiches claires et un calcul de prix.
import { suitsFood } from '../data/diets.js';
import { state, needsNow, numbersOn, allDays, getWeekPlan } from '../core/state.js';
import { today, weekDays, shortDate } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec, hub } from '../core/layout.js';
import { esc, fmtNum } from '../core/ui.js';
import { gauge } from '../core/charts.js';
import { SHEETS, SHEET, REFS } from '../data/supplements.js';
import { foods, verdict, costOf } from '../core/proteins.js';
import { history, planNut } from '../core/intake.js';
import { anyPaused } from '../core/pause.js';
import { context } from './shopping.js';
import { empty } from '../art/blank.js';

const parseNum = (v) => parseFloat(String(v).replace(',', '.'));
const eur = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`; const f = { price: '', weight: '', portion: '', prot: '' }; const pday = (d) => shortDate(d).replace(/\.$/, '');
const refs = (l) => (l.length ? `<p class="hint" style="margin:var(--sp-3) 0 0">Sources : ${l.map((k) => `<a href="${REFS[k][0]}" target="_blank" rel="noopener">${esc(REFS[k][1])}</a>`).join(', ')}.</p>` : '');
async function average() {
  const t = today(); const h = history(await allDays(), t, 14, (d) => anyPaused(['repas'], d)); if (h.count >= 4 && h.macro.length >= 4) return { avg: h.avg.prot, how: `moyenne de ${h.macro.length} jours notés` };
  const plan = await getWeekPlan(t); const l = weekDays(t).map((d) => planNut(plan.days[d])).filter((x) => x && x.prot > 0 && x.share >= 0.85); return l.length >= 4 ? { avg: l.reduce((s, x) => s + x.prot, 0) / l.length, how: 'd’après tes menus prévus' } : { avg: null };
}
function result() {
  const r = costOf(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, parseNum(v)]))); if (!Object.values(f).every((x) => x !== '')) return '<p class="hint" style="margin:0">Les quatre chiffres sont sur l’étiquette. Rien n’est enregistré.</p>'; if (!r) return '<p class="note coral" style="margin:0"><span>Vérifie les chiffres : les protéines d’une portion ne peuvent pas dépasser son poids.</span></p>';
  return `<div class="facts" style="margin-top:0"><div><b>${fmtNum(r.unit, 2)}<small> €</small></b><span>la portion</span></div><div><b>${fmtNum(r.per20, 2)}<small> €</small></b><span>pour 20 g de protéines</span></div><div><b>${fmtNum(r.share, 0)}<small> %</small></b><span>de protéines</span></div></div><p class="hint" style="margin:var(--sp-3) 0 0">Environ ${fmtNum(Math.floor(r.portions), 0)} portions dans le paquet. Compare la colonne « 20 g de protéines » avec les aliments.</p>`;
}
async function hubView() {
  const [need, a] = [await needsNow(), await average()]; const on = numbersOn(); const g = on ? need.target?.prot || null : null; const lift = state.prog.status === 'on' ? 2 : (state.settings.trainingDays || []).length;
  const cx = await context([], await getWeekPlan(today())); const no = (state.profile.dislikes || []).map((x) => String(x).toLowerCase()).filter(Boolean); const list = foods(cx, (k, n) => !suitsFood(k, state.profile) || no.some((x) => n.toLowerCase().includes(x))).sort((x, y) => (x.per20 ?? 99) - (y.per20 ?? 99)); const v = verdict({ need: g, avg: a.avg, lift });
  const say = !on ? 'Les chiffres sont masqués. L’idée simple : une source de protéines à chaque repas.' : { pro: need.status === 'ok' ? 'Dans ta situation, le besoin en protéines se fixe avec un professionnel de santé. Pas de poudre ni de complément sans son avis.' : 'Complète tes besoins pour connaître ton repère.', unknown: 'Note tes repas quatre jours, ou prévois tes menus : je pourrai comparer.', ok: 'Tes repas couvrent ton repère. Une poudre ne t’apporterait rien de plus.', food: `Il manque environ ${v.gap} g par jour. Un aliment de plus dans la journée suffit.`, big: `Il manque environ ${v.gap} g par jour. Commence par ajouter une source de protéines aux deux repas qui en ont le moins.` }[v.k];
  return page(banner({ tone: 'sage', back: 'nutrition', title: 'Protéines et compléments', sub: 'L’assiette d’abord. Les produits, seulement s’ils servent.' }), `<div class="split"><div>${sec('Ton besoin', `${g ? `<div class="gauges" style="margin-top:0">${gauge('Protéines par jour', a.avg || 0, g, { color: 'var(--coral)' })}</div>${a.how ? `<p class="hint" style="margin:var(--sp-2) 0 var(--sp-3)">${esc(a.how.replace(/^./, (c) => c.toUpperCase()))}. C’est une estimation.</p>` : ''}` : ''}<p style="margin:0"><b>${say}</b></p>${v.powder ? '<p class="muted" style="margin:var(--sp-3) 0 0">Si, après deux ou trois semaines, tu n’y arrives toujours pas, une poudre de protéines peut dépanner. Elle reste facultative : les aliments ci-contre font la même chose et calent mieux.</p>' : ''}${on && need.status !== 'ok' ? '<a class="btn secondary block" style="margin-top:var(--sp-3)" href="#/nutrition/besoins">Mes besoins</a>' : ''}${refs(['prot'])}`, { cls: 'act' })}
    ${sec('Calculer le vrai prix', `<p class="muted" style="margin:0 0 var(--sp-3)">Pour une poudre, une barre ou une boisson, d’après l’étiquette.</p><div class="input-row">${[['price', 'Prix (€)'], ['weight', 'Poids net (g)']].map(field).join('')}</div><div class="input-row">${[['portion', 'Une portion (g)'], ['prot', 'Protéines par portion (g)']].map(field).join('')}</div><div id="sup-out" aria-live="polite">${result()}</div>`)}</div>
  <div>${sec('Les aliments qui font le travail', `<div class="kv">${list.map((x) => `<div><span>${esc(x.label.replace(/^./, (c) => c.toUpperCase()))}${on ? `<br><small class="subtle num">${fmtNum(x.prot, 0)} g de protéines</small>` : ''}</span><b class="num">${x.per20 == null ? 'prix inconnu' : `${eur(x.per20)}`}</b></div>`).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Prix estimé pour 20 g de protéines, du moins cher au plus cher. Relevés Open Prices${list.some((x) => x.src === 'perso') ? ' et tes propres prix' : ''}, le plus ancien du ${esc(pday(list.map((x) => x.date).filter(Boolean).sort()[0] || today()))}. Valeurs : table Ciqual et étiquettes.</p>`)}</div></div>
  ${sec('Comprendre les produits', hub(SHEETS.map((s) => [`nutrition/complements/${s.id}`, s.icon, s.tone, s.name, s.short])))}
  ${sec('Avant d’acheter', `<ul class="dots"><li>Un complément n’est jamais nécessaire pour perdre du poids.</li><li>Une marque connue, comme Prozis ou une autre, ne garantit rien à elle seule : ce sont l’étiquette, le prix pour 20 g de protéines et les contrôles qui comptent. L’app ne touche aucune commission et ne conseille aucune marque.</li><li>Évite les sites inconnus et les produits qui promettent des kilos ou du muscle en quelques jours.</li><li>Un traitement, une maladie, une grossesse ou moins de 18 ans : demande à un médecin ou à un pharmacien.</li></ul>${refs(['anses'])}`)}`);
}
const field = ([k, l]) => `<div class="field"><label for="sup-${k}">${l}</label><input id="sup-${k}" class="input num" inputmode="decimal" autocomplete="off" data-c="supIn" data-k="${k}" data-live value="${esc(f[k])}"></div>`;
function sheetView(id) {
  const s = SHEET[id]; if (!s) return page(banner({ back: 'nutrition/complements', title: 'Fiche introuvable' }), `<section class="sec">${empty('Cette fiche n’existe pas.', { art: 'soleil', link: ['nutrition/complements', 'Toutes les fiches'] })}</section>`);
  const row = (t, x) => `<p><b>${t}</b><br>${esc(x)}</p>`;
  return page(banner({ tone: 'sage', back: 'nutrition/complements', title: esc(s.name), sub: esc(s.short) }), `<div class="split"><div>${sec('En clair', `<div class="why">${row('C’est quoi', s.what)}${row('Comment ça agit', s.how)}${row('Quand ça peut servir', s.use)}${row('Quand c’est inutile', s.not)}</div>`, { cls: 'act' })}</div>
    <div>${sec('Dans l’assiette', `<p style="margin:0">${esc(s.food)}</p>`)}${sec('Si tu en achètes', `<p class="muted" style="margin:0 0 var(--sp-3)"><b>Quantité.</b> ${esc(s.qty)}</p><ul class="dots">${s.check.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>${['whey', 'isolat', 'vegetal', 'shaker', 'barres'].includes(id) ? `<a class="txt-btn" href="#/nutrition/complements">Calculer le prix d’une portion ${icon('right')}</a>` : ''}`)}
    <p class="note coral" style="margin-top:var(--sp-3)">${icon('alert')}<span><b>Prudence.</b> ${esc(s.care)}</span></p>${refs(s.refs)}<p class="hint">Information générale, qui ne remplace pas l’avis d’un professionnel de santé.</p></div></div>`);
}
export const supplementsView = (id) => (id ? sheetView(id) : hubView());
export const supChanges = { supIn(el) { f[el.dataset.k] = el.value; const o = document.getElementById('sup-out'); if (o) o.innerHTML = result(); } };
