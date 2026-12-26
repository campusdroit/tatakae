// Courbe simple, une seule série : le passé est plus clair, aujourd'hui en pleine couleur ; grille discrète,
// infobulle au toucher/survol. Les textes restent dans les encres du thème.
import { esc } from './ui.js';
import { empty } from '../art/blank.js';
import { parse, shortDate } from './dates.js';

// Courbe lisse qui passe par chaque point sans jamais dépasser les valeurs réelles (interpolation monotone)
function smooth(p) {
  if (p.length < 3) return p.map((q, i) => `${i ? 'L' : 'M'}${q.X.toFixed(1)},${q.Y.toFixed(1)}`).join('');
  const n = p.length; const dx = []; const m = []; for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1].X - p[i].X || 1e-6; m[i] = (p[i + 1].Y - p[i].Y) / dx[i]; }
  const t = [m[0]]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]); t[n - 1] = m[n - 2];
  let d = `M${p[0].X.toFixed(1)},${p[0].Y.toFixed(1)}`; for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${(p[i].X + h).toFixed(1)},${(p[i].Y + t[i] * h).toFixed(1)} ${(p[i + 1].X - h).toFixed(1)},${(p[i + 1].Y - t[i + 1] * h).toFixed(1)} ${p[i + 1].X.toFixed(1)},${p[i + 1].Y.toFixed(1)}`; } return d;
}
let gid = 0;
export function lineChart(points, { color = 'var(--coral)', unit = '', height = 150, yMin, yMax, decimals = 1, label = '', goal = null, fmt: say = null, flip = false } = {}) {
  if (!points.length) return empty('Rien à afficher pour l’instant. La courbe commence dès ta première saisie.', { art: 'courbe' });
  const W = 320; const H = height; const padL = 30; const padR = 10; const padT = 12; const padB = 22;
  const xs = points.map((p) => parse(p.x).getTime());
  const ys = points.map((p) => p.y);
  const all = goal == null ? ys : [...ys, goal];
  let lo = yMin ?? Math.min(...all); let hi = yMax ?? Math.max(...all);
  if (lo === hi) { lo -= 1; hi += 1; }
  const span = hi - lo; if (yMin == null) lo -= span * 0.15; if (yMax == null) hi += span * 0.15;
  const x0 = Math.min(...xs); const x1 = Math.max(...xs);
  const sx = (t) => (x1 === x0 ? (padL + W - padR) / 2 : padL + ((t - x0) / (x1 - x0)) * (W - padL - padR));
  const sy = (v) => padT + (flip ? (v - lo) / (hi - lo) : 1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const pts = points.map((p, i) => ({ X: sx(xs[i]), Y: sy(p.y), ...p }));
  const d = smooth(pts); const g = `ga${++gid}`;
  const area = pts.length > 1 ? `${d} L${pts[pts.length - 1].X.toFixed(1)},${H - padB} L${pts[0].X.toFixed(1)},${H - padB} Z` : '';
  const ticks = [lo, (lo + hi) / 2, hi];
  const fmt = say || ((v) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: decimals }));
  // bandes de survol : chaque point occupe l'espace jusqu'à mi-chemin de ses voisins
  const bands = pts.map((p, i) => {
    const left = i === 0 ? padL : (pts[i - 1].X + p.X) / 2;
    const right = i === pts.length - 1 ? W - padR : (p.X + pts[i + 1].X) / 2;
    return `<rect class="hit" x="${left}" y="0" width="${Math.max(6, right - left)}" height="${H}"
      data-tip="${esc(shortDate(p.x))} · ${esc(fmt(p.y))}${esc(unit)}" data-x="${p.X}" data-y="${p.Y}"/>`;
  }).join('');
  const showDots = pts.length > 1 && pts.length <= 14;
  const end = pts[pts.length - 1];
  return `<div class="chart-now num"><b>${fmt(end.y)}${esc(unit)}</b> le ${esc(shortDate(end.x))}</div><div class="chart" data-w="${W}" data-h="${H}" role="img" aria-label="${esc(label)}">
    <svg viewBox="0 0 ${W} ${H}">
      <g class="grid">${ticks.map((t) => `<line x1="${padL}" x2="${W - padR}" y1="${sy(t)}" y2="${sy(t)}" ${t === (flip ? hi : lo) ? 'class="base"' : ''}/>`).join('')}</g>
      <g class="axis">
        ${ticks.map((t) => `<text x="${padL - 6}" y="${sy(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('')}
        <text x="${padL}" y="${H - 4}">${esc(shortDate(points[0].x))}</text>
        ${points.length > 1 ? `<text x="${W - padR}" y="${H - 4}" text-anchor="end">${esc(shortDate(points[points.length - 1].x))}</text>` : ''}
      </g>
      ${goal == null ? '' : `<line class="goal-line" x1="${padL}" x2="${W - padR}" y1="${sy(goal)}" y2="${sy(goal)}"/><text class="goal-txt" x="${padL + 4}" y="${sy(goal) + (goal > ys[0] ? 13 : -6)}">Objectif ${fmt(goal)}${esc(unit)}</text>`}
      <defs><linearGradient id="${g}l" gradientUnits="userSpaceOnUse" x1="${padL}" x2="${W - padR}" y1="0" y2="0"><stop offset="0" style="stop-color:color-mix(in srgb, ${color} 52%, var(--surface))"/><stop offset=".7" style="stop-color:${color}"/></linearGradient></defs>
      ${area ? `<defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.3"/><stop offset=".55" style="stop-color:${color};stop-opacity:.09"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></linearGradient></defs><path class="area" d="${area}" fill="url(#${g})"/>` : ''}
      <path class="series" pathLength="1" d="${d}" stroke="url(#${g}l)"/>
      ${showDots ? pts.slice(0, -1).map((p) => `<circle class="dot" cx="${p.X}" cy="${p.Y}" r="3.6" fill="${color}"/>`).join('') : ''}<circle class="halo" cx="${end.X}" cy="${end.Y}" r="13" fill="${color}"/><circle class="now-dot" cx="${end.X}" cy="${end.Y}" r="6" fill="${color}"/>
      <line class="cross" x1="0" x2="0" y1="${padT}" y2="${H - padB}" style="display:none"/>
      ${bands}
    </svg>
    <div class="chart-tip"></div>
  </div>`;
}

// Plusieurs courbes sur une même surface : [titre, points, options]. Celles qui n'ont rien à montrer tiennent en une phrase.
export function curves(rows) {
  const has = rows.filter(([, p]) => p.length); const none = rows.filter(([, p]) => !p.length).map(([l]) => l);
  const names = none.map((l, i) => (i ? l.toLowerCase() : l)); const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0];
  return `${has.length ? `<div class="curves">${has.map(([l, p, o]) => `<div><h3>${l}</h3>${lineChart(p, { label: l, ...o })}</div>`).join('')}</div>` : ''}${none.length ? `${has.length ? `<p class="empty">${list} : rien à afficher pour l’instant. ${none.length > 1 ? 'Les courbes commencent' : 'La courbe commence'} dès ta première saisie.</p>` : empty(`${list} : rien à afficher pour l’instant. ${none.length > 1 ? 'Les courbes commencent' : 'La courbe commence'} dès ta première saisie.`, { art: 'courbe' })}` : ''}`;
}

// Journée face à son repère : la bande est la fourchette, le trait plein ce qui est noté.
export function rangeBar(value, lo, hi, label = '') {
  const max = Math.max(hi * 1.25, value * 1.05); const p = (v) => `${((v / max) * 100).toFixed(1)}%`; const n = (v) => v.toLocaleString('fr-FR');
  return `<div class="rbar" role="img" aria-label="${esc(label)}"><i class="rb-band" style="left:${p(lo)};width:${p(hi - lo)}"></i><i class="rb-val" style="width:${p(value)}"></i><span class="rb-l num" style="left:${p((lo + hi) / 2)}">repère ${n(lo)} à ${n(hi)}</span></div>`;
}
// Jauge d'un nutriment : la bande est le repère, le trait ce qui est noté. `least` : total incomplet.
export function gauge(name, value, range, { color = 'var(--coral)', unit = ' g', least = false } = {}) {
  const v = Math.round(value); const max = Math.max((range?.[1] || value || 1) * 1.25, value * 1.05); const p = (x) => `${((x / max) * 100).toFixed(1)}%`; const said = `${least ? 'au moins ' : ''}${v}${unit}`;
  return `<div class="gz"><div class="gz-h"><span>${name}</span><b class="num">${said}</b></div><div class="gz-b" role="img" aria-label="${esc(`${name} : ${said}${range ? `, repère ${range[0]} à ${range[1]}${unit}` : ''}`)}">${range ? `<i class="gz-r" style="left:${p(range[0])};width:${p(range[1] - range[0])}"></i>` : ''}<i class="gz-v" style="width:${p(value)};background:${color}"></i></div>${range ? `<div class="hint num">repère ${range[0]} à ${range[1]}${unit}</div>` : ''}</div>`;
}
// Répartition d'un total : segments séparés, chacun nommé et chiffré dessous (rien ne dépend de la couleur seule)
export function splitBar(rows, unit = '') {
  const t = rows.reduce((s, r) => s + r.v, 0);
  return `<div class="sbar" aria-hidden="true">${rows.filter((r) => r.v > 0).map((r) => `<i style="flex:${r.v / t};--c:${r.c}"></i>`).join('')}</div>
    <div class="list">${rows.map((r) => `<div class="list-item"><i class="sb-k" style="--c:${r.c}"></i><span class="grow"><span class="nm">${r.l}</span><br><span class="subtle">${r.s}</span></span><b class="num sb-v">${r.t}${unit}</b></div>`).join('')}</div>`;
}
// Jours notés, avec la fourchette en fond. Un jour sans note reste vide : ce n'est pas un zéro.
export function bandChart(rows, { lo, hi, unit = '', label = '', exact = false }) {
  const W = 320; const H = 150; const L = 34; const B = 22; const T = 8; const max = Math.max(hi || 0, ...rows.map((r) => r.y || 0)) * 1.12;
  const step = (W - L - 6) / rows.length; const w = Math.max(1.8, Math.min(14, step - (step > 10 ? 4 : 1.6))); const c = Math.min(4, w / 2); const y = (v) => T + (1 - v / max) * (H - T - B); const n = (v) => Math.round(v).toLocaleString('fr-FR'); const g = `bc${++gid}`; const last = rows.reduce((a, r, i) => (r.y ? i : a), -1);
  return `<div class="chart" data-w="${W}" data-h="${H}" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 ${W} ${H}"><defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop class="bg-a" offset="0"/><stop class="bg-b" offset="1"/></linearGradient><linearGradient id="${g}n" x1="0" x2="0" y1="0" y2="1"><stop class="bn-a" offset="0"/><stop class="bn-b" offset="1"/></linearGradient></defs>
    ${lo ? `<rect class="bc-band" x="${L}" y="${y(hi)}" width="${W - L - 6}" height="${y(lo) - y(hi)}"/><g class="axis"><text x="${L - 5}" y="${y(hi) - 1}" text-anchor="end">${n(hi)}</text><text x="${L - 5}" y="${y(lo) + 10}" text-anchor="end">${n(lo)}</text></g>` : ''}
    ${exact && last >= 0 ? (() => { const m = Math.max(...rows.map((r) => r.y || 0)); return `<g class="axis"><text x="${L - 5}" y="${y(m) + 4}" text-anchor="end">${m.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</text></g>`; })() : ''}
    <g class="grid"><line class="base" x1="${L}" x2="${W - 6}" y1="${H - B}" y2="${H - B}"/></g>
    ${rows.map((r, i) => { const x = L + step * (i + 0.5); return r.y ? `<path class="bc-bar" style="animation-delay:${Math.round((i / rows.length) * 260)}ms" fill="url(#${g}${i === last ? 'n' : ''})" d="M${x - w / 2},${H - B}V${y(r.y) + c}q0,${-c} ${c},${-c}h${w - 2 * c}q${c},0 ${c},${c}V${H - B}z"/>` : `<circle class="bc-none" cx="${x}" cy="${H - B - 5}" r="1.6"/>`; }).join('')}
    <g class="axis"><text x="${L}" y="${H - 5}">${esc(shortDate(rows[0].x))}</text><text x="${W - 6}" y="${H - 5}" text-anchor="end">${esc(shortDate(rows[rows.length - 1].x))}</text></g><line class="cross" y1="${T}" y2="${H - B}" style="display:none"/>
    ${rows.map((r, i) => `<rect class="hit" x="${L + step * i}" y="0" width="${step}" height="${H}" data-tip="${esc(shortDate(r.x))} · ${r.y ? (exact ? `${r.y.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}${esc(unit)}` : `env. ${n(r.y)}${esc(unit)}`) : exact ? 'rien de noté' : 'pas assez de notes'}" data-x="${L + step * (i + 0.5)}" data-y="${r.y ? y(r.y) : H - B - 8}"/>`).join('')}
  </svg><div class="chart-tip"></div></div>`;
}

// Projection de poids : la zone va du rythme prévu à un rythme plus lent, les étapes sont posées dessus.
// fast, slow : [{ w, kg }] ; real : pesées [{ x, y }] ; start : date de la semaine 0 ; marks : [{ kg, from, to }]
export function planChart({ fast, slow, start, marks = [], real = [], max = 156 }) {
  const W = 320; const H = 190; const L = 30; const R = 10; const T = 14; const B = 24; const n = Math.min(max, Math.max(fast.at(-1).w, slow.at(-1).w)); const t0 = Math.min(parse(start).getTime(), ...real.map((r) => parse(r.x).getTime())); const t1 = parse(start).getTime() + n * 6048e5; const at = (w) => parse(start).getTime() + w * 6048e5;
  const ys = [...fast.map((p) => p.kg), ...real.map((r) => r.y)]; let lo = Math.min(...ys); let hi = Math.max(...ys); const pad = Math.max(0.6, (hi - lo) * 0.08); lo -= pad; hi += pad;
  const X = (t) => L + ((t - t0) / (t1 - t0 || 1)) * (W - L - R); const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B); const kg = (v) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }); const line = (l) => l.filter((p) => p.w <= n && (p.w % 2 === 0 || p === l.at(-1))).map((p) => `${X(at(p.w)).toFixed(1)},${Y(p.kg).toFixed(1)}`); const a = line(fast); const b = line(slow); const end = fast.at(-1);
  const flat = end.w < n ? [`${X(at(n)).toFixed(1)},${Y(end.kg).toFixed(1)}`] : []; const my = (d) => parse(d).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }); const mid = (m) => (m.from ? X(parse(m.from).getTime()) : null);
  const say = `Projection de poids, de ${kg(fast[0].kg)} à ${kg(end.kg)} kg. ${marks.filter((m) => m.from).map((m) => `${kg(m.kg)} kg à partir de ${my(m.from)}`).join(', ')}.`;
  return `<div class="chart plan-ch" data-w="${W}" data-h="${H}" role="img" aria-label="${esc(say)}"><svg viewBox="0 0 ${W} ${H}"><g class="grid">${marks.map((m) => `<line x1="${L}" x2="${W - R}" y1="${Y(m.kg)}" y2="${Y(m.kg)}"/>`).join('')}<line class="base" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/></g>
    <g class="axis"><text x="${L - 6}" y="${Y(fast[0].kg) + 4}" text-anchor="end">${kg(fast[0].kg)}</text>${marks.filter((m) => Math.abs(Y(m.kg) - Y(fast[0].kg)) > 11).map((m) => `<text x="${L - 6}" y="${Y(m.kg) + 4}" text-anchor="end">${kg(m.kg)}</text>`).join('')}<text x="${L}" y="${H - 6}">${esc(my(real[0]?.x || start))}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(new Date(t1).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }))}</text></g>
    <path class="plan-zone" d="M${[...a, ...flat, ...b.slice().reverse()].join('L')}Z"/><polyline class="plan-fast" points="${a.join(' ')}"/><polyline class="plan-slow" points="${b.join(' ')}"/>
    ${real.length ? `<polyline class="plan-real" points="${real.map((r) => `${X(parse(r.x).getTime()).toFixed(1)},${Y(r.y).toFixed(1)}`).join(' ')}"/><circle class="now-dot" cx="${X(parse(real.at(-1).x).getTime())}" cy="${Y(real.at(-1).y)}" r="5.5" fill="var(--coral)"/>` : ''}
    ${marks.filter((m) => m.from).map((m) => `<circle class="plan-mk" cx="${mid(m)}" cy="${Y(m.kg)}" r="4"/>`).join('')}<line class="cross" y1="${T}" y2="${H - B}" style="display:none"/>
    ${marks.filter((m) => m.from).map((m) => `<rect class="hit" x="${mid(m) - 16}" y="0" width="32" height="${H}" data-tip="${kg(m.kg)} kg : ${esc(my(m.from))}${m.to ? ` à ${esc(my(m.to))}` : ' ou plus tard'}" data-x="${mid(m)}" data-y="${Y(m.kg)}"/>`).join('')}</svg><div class="chart-tip"></div></div>`;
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
