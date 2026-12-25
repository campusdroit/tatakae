// Courbe simple, une seule série : trait 2 px, points ≥ 8 px, grille discrète,
// infobulle au toucher/survol. Les textes restent dans les encres du thème.
import { esc } from './ui.js';
import { parse, shortDate } from './dates.js';

export function lineChart(points, { color = 'var(--coral)', unit = '', height = 150, yMin, yMax, decimals = 1, label = '', goal = null } = {}) {
  if (!points.length) return `<div class="chart-empty">Rien à afficher pour l’instant. La courbe commence dès ta première saisie.</div>`;
  const W = 320; const H = height; const padL = 30; const padR = 10; const padT = 12; const padB = 22;
  const xs = points.map((p) => parse(p.x).getTime());
  const ys = points.map((p) => p.y);
  const all = goal == null ? ys : [...ys, goal];
  let lo = yMin ?? Math.min(...all); let hi = yMax ?? Math.max(...all);
  if (lo === hi) { lo -= 1; hi += 1; }
  const span = hi - lo; if (yMin == null) lo -= span * 0.15; if (yMax == null) hi += span * 0.15;
  const x0 = Math.min(...xs); const x1 = Math.max(...xs);
  const sx = (t) => (x1 === x0 ? (padL + W - padR) / 2 : padL + ((t - x0) / (x1 - x0)) * (W - padL - padR));
  const sy = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const pts = points.map((p, i) => ({ X: sx(xs[i]), Y: sy(p.y), ...p }));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.X.toFixed(1)},${p.Y.toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${d} L${pts[pts.length - 1].X.toFixed(1)},${H - padB} L${pts[0].X.toFixed(1)},${H - padB} Z` : '';
  const ticks = [lo, (lo + hi) / 2, hi];
  const fmt = (v) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: decimals });
  // bandes de survol : chaque point occupe l'espace jusqu'à mi-chemin de ses voisins
  const bands = pts.map((p, i) => {
    const left = i === 0 ? padL : (pts[i - 1].X + p.X) / 2;
    const right = i === pts.length - 1 ? W - padR : (p.X + pts[i + 1].X) / 2;
    return `<rect class="hit" x="${left}" y="0" width="${Math.max(6, right - left)}" height="${H}"
      data-tip="${esc(shortDate(p.x))} · ${esc(fmt(p.y))}${esc(unit)}" data-x="${p.X}" data-y="${p.Y}"/>`;
  }).join('');
  const showDots = pts.length <= 40;
  const end = pts[pts.length - 1];
  return `<div class="chart-now num"><b>${fmt(end.y)}${esc(unit)}</b> le ${esc(shortDate(end.x))}</div><div class="chart" data-w="${W}" data-h="${H}" role="img" aria-label="${esc(label)}">
    <svg viewBox="0 0 ${W} ${H}">
      <g class="grid">${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${sy(t)}" y2="${sy(t)}"/>`).join('')}</g>
      <g class="axis">
        ${ticks.map((t) => `<text x="${padL - 6}" y="${sy(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
        <text x="${padL}" y="${H - 4}">${esc(shortDate(points[0].x))}</text>
        ${points.length > 1 ? `<text x="${W - padR}" y="${H - 4}" text-anchor="end">${esc(shortDate(points[points.length - 1].x))}</text>` : ''}
      </g>
      ${goal == null ? '' : `<line class="goal-line" x1="${padL}" x2="${W - padR}" y1="${sy(goal)}" y2="${sy(goal)}"/><text class="goal-txt" x="${padL + 4}" y="${sy(goal) + (goal > ys[0] ? 13 : -6)}">Objectif ${fmt(goal)}${esc(unit)}</text>`}
      ${area ? `<path class="area" d="${area}" fill="${color}"/>` : ''}
      <path class="series" d="${d}" stroke="${color}"/>
      ${showDots ? pts.map((p) => `<circle class="dot" cx="${p.X}" cy="${p.Y}" r="4.5" fill="${color}"/>`).join('') : ''}
      <line class="cross" x1="0" x2="0" y1="${padT}" y2="${H - padB}" style="display:none"/>
      ${bands}
    </svg>
    <div class="chart-tip"></div>
  </div>`;
}

// Active les infobulles (appelé après chaque rendu)
export function bindCharts(root) {
  root.querySelectorAll('.chart').forEach((chart) => {
    const svg = chart.querySelector('svg'); const tip = chart.querySelector('.chart-tip'); const cross = chart.querySelector('.cross');
    if (!svg || !tip) return;
    const W = Number(chart.dataset.w); const H = Number(chart.dataset.h);
    const show = (rect) => {
      const box = svg.getBoundingClientRect();
      const x = (Number(rect.dataset.x) / W) * box.width; const y = (Number(rect.dataset.y) / H) * box.height;
      tip.textContent = rect.dataset.tip; tip.style.left = x + 'px'; tip.style.top = y + 'px'; tip.classList.add('show');
      cross.setAttribute('x1', rect.dataset.x); cross.setAttribute('x2', rect.dataset.x); cross.style.display = '';
    };
    const hide = () => { tip.classList.remove('show'); cross.style.display = 'none'; };
    chart.querySelectorAll('.hit').forEach((r) => {
      r.addEventListener('pointerenter', () => show(r));
      r.addEventListener('pointerdown', () => show(r));
    });
    chart.addEventListener('pointerleave', hide);
  });
}
