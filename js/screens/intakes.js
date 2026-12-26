// Historique du suivi : moyennes sur 7 et 30 jours, courbes, repas les plus fréquents.
// Seuls les jours assez notés comptent ; un jour vide n'est pas un zéro, un jour de pause est écarté.
// Ni score, ni série, ni comparaison présentée comme un progrès : c'est un miroir, pas un classement.
import { empty } from '../art/blank.js';
import { state, allDays, needsNow, numbersOn, numbersBlocked } from '../core/state.js';
import { today, addDays } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc } from '../core/ui.js';
import { bandChart, curves } from '../core/charts.js';
import { R } from '../data/recipes.js';
import { history, frequent } from '../core/intake.js';
import { paused } from '../core/pause.js';
import { nutTable } from './foods.js';
import { app } from '../app.js';

let span = 30;
export async function historyView() {
  const [days, need] = await Promise.all([allDays(), needsNow()]); const t = today(); const on = numbersOn() && need.status !== 'none'; const target = on && !need.held ? need.target : null;
  const skip = (d) => paused('suivi', d); const h = (n) => history(days, t, n, skip); const a = h(7); const b = h(30); const cur = span === 7 ? a : span === 30 ? b : h(90);
  const top = frequent(days, addDays(t, -89), t); const times = (n) => `${n} fois`; const max = Math.max(1, ...top.meals.map((x) => x.n), ...top.foods.map((x) => x.n));
  const list = (l) => `<div class="freq">${l.map((x) => { const to = x.r ? `#/nutrition/recette/${x.r}` : state.dishes.some((d) => d.id === x.d) ? `#/nutrition/plat/${encodeURIComponent(x.d)}` : null; const inner = `<span class="grow">${esc(x.r ? R[x.r].name : x.name)}<i style="width:${((x.n / max) * 100).toFixed(0)}%"></i></span><span class="num subtle">${times(x.n)}</span>`; return to ? `<a href="${to}">${inner}</a>` : `<div>${inner}</div>`; }).join('')}</div>`;
  const pts = (k) => cur.macro.map((x) => ({ x: x.x, y: Math.round(x.n[k]) }));
  const enough = cur.rows.filter((r) => r.y).length >= 3;
  return page(banner({ tone: 'sage', back: 'nutrition/journal', title: 'Historique', sub: 'Tes repas notés sur la durée. L’ensemble compte plus qu’un jour seul.' }), `<div class="split"><div>
    ${on ? `${sec('Apports moyens par jour', b.count ? `${nutTable([['7 jours', a.avg], ['30 jours', b.avg]].filter(([, x]) => x))}
        <p class="hint" style="margin-top:var(--sp-3)">${a.count} jour${a.count > 1 ? 's' : ''} compté${a.count > 1 ? 's' : ''} sur 7, ${b.count} sur 30 : ceux avec au moins deux repas principaux estimés. Protéines, glucides et lipides viennent des jours notés en détail (${b.macro.length} sur 30).</p>${target ? `<p class="hint">Ton objectif actuel : ${target.lo.toLocaleString('fr-FR')} à ${target.hi.toLocaleString('fr-FR')} kcal par jour.</p>` : ''}` : empty('Pas encore assez de notes. Une moyenne apparaît dès qu’une journée compte deux repas principaux.', { art: 'courbe', row: true }))}
      ${sec('Énergie, jour par jour', `<div class="segmented" style="margin-bottom:var(--sp-4)">${[[7, '7 jours'], [30, '30 jours'], [90, '3 mois']].map(([v, l]) => `<button data-a="hiSpan" data-v="${v}" aria-pressed="${span === v}">${l}</button>`).join('')}</div>
        ${enough ? `${bandChart(cur.rows, { lo: target?.lo, hi: target?.hi, unit: ' kcal', label: `Énergie notée par jour sur ${span} jours` })}<p class="hint" style="margin-top:var(--sp-2)">${target ? 'La bande claire est ton repère. ' : ''}Touche une barre pour lire sa valeur. Un point signale un jour pas assez noté.</p>` : empty('Il faut au moins trois jours assez notés sur cette période.', { art: 'courbe', row: true })}`)}` : sec('Chiffres masqués', `<p class="muted">Tu retrouves ici tes repas les plus fréquents, sans calories.${numbersBlocked() ? '' : ' Tu peux réafficher les chiffres dans ton suivi.'}</p>`)}
    </div><div>
    ${on ? sec('Protéines, glucides, lipides', cur.macro.length >= 3 ? curves([['Protéines', pts('prot'), { color: 'var(--coral)', unit: ' g', decimals: 0 }], ['Glucides', pts('carb'), { color: 'var(--butter)', unit: ' g', decimals: 0 }], ['Lipides', pts('fat'), { color: 'var(--plum)', unit: ' g', decimals: 0 }]]) : empty('Il faut au moins trois jours notés en détail sur cette période.', { art: 'courbe', row: true })) : ''}
    ${sec('Repas les plus fréquents', top.meals.length ? list(top.meals) : empty('Tes recettes et tes plats préférés apparaîtront ici.', { art: 'bol', row: true }))}
    ${top.foods.length ? sec('Aliments les plus fréquents', `${list(top.foods)}<p class="hint" style="margin-top:var(--sp-3)">Sur les trois derniers mois.</p>`) : ''}
    ${sec('', `<a class="btn secondary block" href="#/nutrition/journal">${icon('calendar')} Retrouver un jour précis</a>`)}</div></div>`);
}
export const historyActions = { hiSpan(el) { span = Number(el.dataset.v); app.refresh(); } };
