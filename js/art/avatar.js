// Avatar de TATAKAE : apparence choisie dans « Mon avatar » et dessin du corps.
// Le corps est posé sur les articulations fournies par figure.js : un seul personnage,
// donc la même apparence partout. Rien ici ne vient du profil physique ni de la santé.

export const SKINS = { s1: ['Porcelaine', '#F6D3BC'], s2: ['Clair', '#EDBE9C'], s3: ['Doré', '#DDA57E'], s4: ['Ambré', '#C08560'], s5: ['Brun', '#96603F'], s6: ['Ébène', '#6B422E'] };
export const HAIRS = { noir: ['Noir', '#2B1D20'], brun: ['Brun', '#4B2E25'], chatain: ['Châtain', '#7F5134'], auburn: ['Auburn', '#A3472A'], blond: ['Blond', '#DDAF62'], gris: ['Argent', '#B4ABA3'], prune: ['Prune', '#7B3F55'] };
export const CUTS = { chignon: 'Chignon', queue: 'Queue de cheval', carre: 'Carré', long: 'Longs', tresse: 'Tresse', boucles: 'Boucles', court: 'Courts', rase: 'Très courts' };
export const OUTFITS = { tee: 'T-shirt et legging', tank: 'Débardeur et short', long: 'Manches longues et jogging', sport: 'T-shirt et short' };
// [nom, haut, bas]
export const COLORS = {
  vermillon: ['Vermillon', '#D8472A', '#4A2A2B'], sable: ['Sable', '#EBC78F', '#7A4431'], rose: ['Rose poudré', '#E3A79C', '#6E3442'], tendre: ['Vert tendre', '#A3B17E', '#49553D'],
  indigo: ['Indigo', '#52688F', '#2C3650'], prune: ['Prune', '#8A4256', '#D9B08A'], orange: ['Orange brûlé', '#E58A45', '#3E4A58'], ivoire: ['Ivoire', '#FBEBCF', '#8E4A35'],
};
export const DEFAULT_AVATAR = { body: 'f', skin: 's3', cut: 'chignon', hair: 'noir', outfit: 'tee', color: 'vermillon' };
const LISTS = { body: { f: 1, m: 1 }, skin: SKINS, cut: CUTS, hair: HAIRS, outfit: OUTFITS, color: COLORS };

let current = DEFAULT_AVATAR;
// Une valeur inconnue (ancienne sauvegarde, fichier modifié) reprend l'apparence par défaut
export const cleanAvatar = (a) => Object.fromEntries(Object.keys(DEFAULT_AVATAR).map((k) => [k, a && Object.hasOwn(LISTS[k], a[k]) ? a[k] : DEFAULT_AVATAR[k]]));
export function setAvatar(a) { current = cleanAvatar(a); }
export const getAvatar = () => current;

// ---------- Couleurs ----------
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hex(a); const y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const DEEP = '#3A1A1C';
const cache = new Map();
function tones(a) {
  const key = `${a.skin}${a.hair}${a.color}`;
  if (!cache.has(key)) {
    const sk = SKINS[a.skin][1]; const ha = HAIRS[a.hair][1]; const [, tp, bt] = COLORS[a.color];
    cache.set(key, { sk, sk2: mix(sk, DEEP, 0.2), ha, ha2: mix(ha, a.hair === 'noir' ? '#6A4A48' : DEEP, 0.28), tp, tp2: mix(tp, DEEP, 0.24), bt, bt2: mix(bt, '#1C0F14', 0.3), sh: '#F1D9B5', so: mix(tp, DEEP, 0.1), ey: '#33201F', bl: mix(sk, '#D8472A', 0.38) });
  }
  return cache.get(key);
}

// ---------- Géométrie ----------
const r1 = (v) => Math.round(v * 10) / 10;
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
const unit = (a, b) => { const x = b[0] - a[0]; const y = b[1] - a[1]; const l = Math.hypot(x, y) || 1; return [x / l, y / l, l]; };
const F = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d, c, w) => `<path class="ln" d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
// Contour fermé lissé (Catmull-Rom)
function smooth(ps) {
  const n = ps.length; let d = `M${pt(ps[0])}`;
  for (let i = 0; i < n; i++) {
    const a = ps[(i - 1 + n) % n]; const b = ps[i]; const c = ps[(i + 1) % n]; const e = ps[(i + 2) % n];
    d += `C${pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${pt(c)}`;
  }
  return `${d}Z`;
}
// Membre : prof = [[position 0..1, largeur avant, largeur arrière]…] ; hand = côté avant
function limb(a, b, prof, hand = 1, hem = 0.85) {
  const u = unit(a, b); const n = [u[1] * hand, -u[0] * hand];
  const on = (s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
  const cap = (s, w, k) => add(on(s), u, w * k);
  const first = prof[0]; const last = prof[prof.length - 1];
  return smooth([...prof.map(([s, f]) => add(on(s), n, f)), cap(last[0], (last[1] + last[2]) / 2, hem), ...[...prof].reverse().map(([s, , k]) => add(on(s), n, -k)), cap(first[0], (first[1] + first[2]) / 2, -0.85)]);
}
const at2 = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];

// Largeurs du buste [position sur la colonne, avant, arrière] de profil, puis [position, demi-largeur] de face
const SIDE = {
  f: [[-0.08, 3.2, 4], [0, 4.4, 6], [0.1, 6.4, 7.2], [0.28, 9.2, 7.6], [0.42, 7.8, 7], [0.6, 6.2, 5.6], [0.78, 7, 7], [0.93, 7.4, 9.6], [1.06, 6.4, 8.8]],
  m: [[-0.08, 4.2, 5.4], [0, 5.6, 7.4], [0.1, 7.8, 8.4], [0.28, 9.6, 8.6], [0.42, 8.6, 8], [0.6, 7.2, 6.6], [0.78, 7.2, 7], [0.93, 7.4, 8.6], [1.06, 6.6, 7.8]],
};
const FRONT = {
  f: [[-0.1, 3.8], [-0.02, 7], [0.06, 11], [0.16, 12.8], [0.32, 11.2], [0.58, 8.6], [0.78, 10.8], [0.95, 13], [1.08, 11.6]],
  m: [[-0.1, 5.4], [-0.02, 9.6], [0.06, 15], [0.16, 17.6], [0.32, 15.8], [0.58, 12.6], [0.78, 12], [0.95, 12.6], [1.08, 11.6]],
};
const interp = (table, s) => { let i = 0; while (i < table.length - 2 && table[i + 1][0] < s) i++; const a = table[i]; const b = table[i + 1]; const t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); };

// ---------- Tête et cheveux ----------
// Repère local : x = regard, y = vers le menton. « hang » dessine ce qui tombe, dans le sens de la pesanteur.
const CAP = 'M8 -4.600C8.400 -10.800 2.400 -13 -2 -12.400 -8.800 -11.500 -11.300 -6 -10.400 -.4 -9.900 2.800 -8.200 5 -5.800 5.400 -4.500 3.800 -4.700 1 -3.400 -1.200 -1 -3.400 4 -3.800 8 -4.600Z';
const CAPF = 'M-9.400 .4C-11 -8.800 -6.400 -13 0 -13S11 -8.800 9.400 .4C9 -2.600 7.800 -5 5.400 -6.800 1.600 -4.900 -3.600 -4.500 -7 -4.900 -8.400 -3.600 -9 -1.800 -9.400 .4Z';
const FACE = 'M-7 -1C-7.500 -8 -2 -10.500 2.200 -10.200 7 -9.800 8.800 -6.200 8.600 -2.600L9.900 .7Q9.900 1.700 8.700 1.900C9 3.200 8.700 4.400 8.300 5.600 7.700 8.400 5.800 9.600 3.600 9.300 -.5 8.800 -3.400 6.800 -4.600 4 -6 3.400 -6.800 1.600 -7 -1Z';
const FACEF = { f: 'M-8.500 -2.500C-8.500 -8.500 -5 -10.500 0 -10.500S8.500 -8.500 8.500 -2.500C8.500 3.600 4.600 9.800 0 9.800S-8.500 3.600 -8.500 -2.500Z', m: 'M-8.600 -2.500C-8.600 -8.500 -5 -10.500 0 -10.500S8.600 -8.500 8.600 -2.500C8.600 3.800 6.200 9.900 0 9.900S-8.600 3.800 -8.600 -2.500Z' };
const curls = (list, c) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');

function hairBack(a, c, front, frame) { // derrière la tête et le buste
  const { g, u, h } = frame; const loc = (x, y) => [h[0] + g[0] * x - u[0] * y, h[1] + g[1] * x - u[1] * y];
  const floor = (p) => [p[0], Math.min(137, p[1])];
  const tail = (from, len, w, sway) => { const b = floor([from[0] + sway * 0.6, from[1] + len * 0.5]); const e = floor([from[0] + sway, from[1] + len]); return F(smooth([[from[0] - w * 0.5, from[1] - w * 0.4], [from[0] + w * 0.5, from[1] - w * 0.4], [b[0] + w, b[1]], [e[0] + w * 0.25, e[1]], [e[0] - w * 0.25, e[1]], [b[0] - w, b[1]]]), c.ha2); };
  const back = front ? 0 : -g[0];
  if (a.cut === 'queue') return tail(front ? loc(6, -8) : loc(-9, -5), front ? 22 : 24, 4.4, front ? 7 : back * 9);
  if (a.cut === 'tresse') { const s = front ? loc(7, 4) : loc(-8, 4); return [0, 1, 2, 3, 4].map((i) => { const p = floor([s[0] + (front ? 3 : back * 3) * Math.min(1, i / 2), s[1] + i * 5.4]); return `<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="${r1(4 - i * 0.45)}" ry="3.6" fill="${i % 2 ? c.ha : c.ha2}"/>`; }).join(''); }
  if (a.cut === 'long') { const s = front ? loc(0, -2) : loc(-4, -2); return tail(s, 31, front ? 12.6 : 7.4, front ? 0 : back * 4); }
  return '';
}

function head(a, c, front, frame, mood) {
  const { g, u, h } = frame; let s = '';
  const m = a.body === 'm'; const curly = a.cut === 'boucles'; const joy = mood === 'joie'; const shut = mood === 'zen';
  if (front) {
    if (a.cut === 'chignon') s += `<circle cx="0" cy="-14.200" r="5.200" fill="${c.ha2}"/>`;
    if (a.cut === 'carre' || a.cut === 'long') s += F('M-10.600 -3C-11.200 4 -11 8 -9.600 10.400 -5 12 5 12 9.600 10.400 11 8 11.200 4 10.600 -3Z', c.ha2);
    if (curly) s += curls([[-9, -4, 5.4], [9, -4, 5.4], [-10, 2.6, 4.4], [10, 2.6, 4.4], [-6, -10.500, 5.6], [6, -10.500, 5.6], [0, -12.500, 5.8]], c.ha2);
    s += `<circle cx="-8.400" cy=".6" r="1.900" fill="${c.sk2}"/><circle cx="8.400" cy=".6" r="1.900" fill="${c.sk2}"/>${F(FACEF[a.body], c.sk)}`;
    s += `<g class="dt"><ellipse cx="-5" cy="3.600" rx="1.900" ry="1.200" fill="${c.bl}" opacity=".55"/><ellipse cx="5" cy="3.600" rx="1.900" ry="1.200" fill="${c.bl}" opacity=".55"/>`;
    s += joy ? line('M-5 .8Q-3.500 -1.200 -2 .8M2 .8Q3.500 -1.200 5 .8', c.ey, 1.1) : shut ? line('M-5 .2Q-3.500 1.500 -2 .2M2 .2Q3.500 1.500 5 .2', c.ey, 1.1) : `<ellipse cx="-3.500" cy=".4" rx="1" ry="1.400" fill="${c.ey}"/><ellipse cx="3.500" cy=".4" rx="1" ry="1.400" fill="${c.ey}"/>`;
    s += line(m ? 'M-5.400 -2.300L-2 -2.700M2 -2.700L5.400 -2.300' : 'M-5 -2.500Q-3.600 -3.300 -2.200 -2.700M2.200 -2.700Q3.600 -3.300 5 -2.500', c.ha2, m ? 1.5 : 0.9) + line(joy ? 'M-2.200 4.700Q0 7 2.200 4.700' : mood === 'doux' ? 'M-1.500 5.500Q0 5.100 1.500 5.500' : 'M-1.700 5Q0 6.200 1.700 5', mix(c.sk, '#8A2A22', 0.65), 1) + line('M0 1.800L.4 3', c.sk2, 0.8) + '</g>';
    if (a.cut === 'rase') s += F('M-8.700 -2.600C-9 -9 -5 -11.300 0 -11.300S9 -9 8.700 -2.600C8 -5.400 6.500 -7 0 -7.200S-8 -5.400 -8.700 -2.600Z', mix(c.ha, c.sk, 0.18));
    else if (a.cut === 'court') s += F('M-9.200 -1.400C-10.400 -8 -8 -13.200 -1.500 -13.500 5.500 -14 10.200 -10 9.200 -1.400 8.600 -4 7.600 -5.600 6.400 -6.600 4 -5 -.5 -4.800 -3.800 -6.800 -6.600 -6 -8.600 -4 -9.200 -1.400Z', c.ha);
    else if (curly) s += curls([[-6.500, -7.600, 3.6], [-2.200, -9, 3.8], [2.400, -9, 3.8], [6.500, -7.600, 3.6]], c.ha);
    else s += F(CAPF, c.ha);
  } else {
    if (a.cut === 'chignon') s += `<circle cx="-8" cy="-11" r="5" fill="${c.ha2}"/>`;
    if (curly) s += curls([[-9.500, -2, 5], [-8.500, -8, 5.4], [-3, -11.500, 5.4], [3, -11, 4.8], [-8, 3.600, 4.4]], c.ha2);
    s += F(FACE, c.sk) + `<g class="dt"><ellipse cx="4" cy="4" rx="1.900" ry="1.200" fill="${c.bl}" opacity=".55"/>`;
    s += joy ? line('M4 .2Q5.400 -1.700 6.800 .1', c.ey, 1.1) : shut ? line('M4.100 -.5Q5.500 .8 6.800 -.6', c.ey, 1.1) : `<ellipse cx="5.500" cy="-.5" rx=".95" ry="1.400" fill="${c.ey}"/>`;
    s += line('M4.200 -3.400Q5.600 -4.100 7.200 -3.500', c.ha2, m ? 1.4 : 0.9) + line(joy ? 'M5.200 5.200Q6.700 6.600 8.300 4.900' : 'M6.200 5.500Q7.200 5.900 8.300 5.200', mix(c.sk, '#8A2A22', 0.65), 1) + '</g>';
    if (a.cut === 'rase') s += F('M7.900 -5.200C7 -10.200 2.400 -11.400 -1.500 -11 -7.600 -10.200 -9 -5 -8 -.4 -7.300 2 -6 3 -5 3.200 -4.600 1.200 -4.200 -1 -2.800 -3 0 -5.600 4.600 -5.800 7.900 -5.200Z', mix(c.ha, c.sk, 0.18));
    else if (a.cut === 'court') s += F('M8.800 -5.800C10 -11 4.500 -14.200 -1.500 -13.300 -8.800 -12.200 -11 -6.500 -9.600 -.8 -9 1.800 -7.500 3.400 -5.600 3.600 -4.800 2 -4.800 0 -3.400 -2 -1 -4.600 5 -3.600 8.800 -5.800Z', c.ha);
    else if (curly) s += curls([[5.500, -8, 3.6], [1.500, -8.800, 4], [-3, -7.500, 4.4], [-6.500, -3, 4], [-7, 1.500, 3.4]], c.ha);
    else if (a.cut === 'carre' || a.cut === 'long') s += F('M8 -4.600C8.400 -10.800 2.400 -13 -2 -12.400 -9 -11.500 -11.600 -6 -11 1 -10.800 5 -10.600 8 -9.400 10 -6.500 11.400 -3 11 -.8 9.400 .4 5 -.2 0 1.800 -3.200 4 -3.900 6 -4.200 8 -4.600Z', c.ha);
    else s += F(CAP, c.ha);
    if (!['carre', 'long'].includes(a.cut)) s += `<ellipse cx="-2.800" cy="1.200" rx="1.700" ry="2.300" fill="${c.sk2}"/>`;
    if (a.cut === 'queue') s += `<circle cx="-9.600" cy="-5" r="2" fill="${c.tp}"/>`;
  }
  return `<g transform="matrix(${[g[0] * 1.1, g[1] * 1.1, -u[0] * 1.1, -u[1] * 1.1, h[0], h[1]].map((v) => Math.round(v * 1000) / 1000).join(' ')})">${s}</g>`;
}

// ---------- Corps ----------
// q = articulations (voir figure.js). Renvoie des couches, pour glisser le matériel entre elles.
export function body(q, { avatar = current, mood = 'calme', muscles = null } = {}) {
  const a = avatar; const c = tones(a); const m = a.body === 'm'; const flat = q.face == null; // flat : vu de face
  const ax = unit(q.n, q.p); let n = [ax[1], -ax[0]];
  const upright = flat && Math.abs(ax[1]) > Math.abs(ax[0]);
  if (flat) { if (!upright && (q.e1[0] - q.n[0]) * n[0] + (q.e1[1] - q.n[1]) * n[1] < 0) n = [-n[0], -n[1]]; } else { const f = (q.face * Math.PI) / 180; if (Math.cos(f) * n[0] + Math.sin(f) * n[1] < 0) n = [-n[0], -n[1]]; }
  const hand = n[0] * ax[1] - n[1] * ax[0] >= 0 ? 1 : -1; // même sens pour les jambes et les bras
  // colonne (courbée si b)
  const N0 = [ax[1], -ax[0]]; const mid = add(at2(q.n, q.p, 0.5), N0, -(q.b || 0) * 1.4);
  const spine = (s) => (s < 0 ? add(q.n, ax, s * ax[2]) : s <= 1 ? [(1 - s) ** 2 * q.n[0] + 2 * s * (1 - s) * mid[0] + s * s * q.p[0], (1 - s) ** 2 * q.n[1] + 2 * s * (1 - s) * mid[1] + s * s * q.p[1]] : add(q.p, ax, (s - 1) * ax[2]));
  const thin = upright ? 1 : 0.72; // corps de face mais couché sur le côté : épaules en perspective
  const W = (s) => { if (flat) { const w = interp(FRONT[a.body], s)[1] * thin; return [w, w]; } const w = interp(SIDE[a.body], s); return [w[1], w[2]]; };
  const trunk = (s0, s1, puff = 0) => { const st = [-0.02, 0.05, 0.12, 0.2, 0.3, 0.42, 0.56, 0.68, 0.8, 0.92, 1.02, 1.08].filter((x) => x > s0 + 0.03 && x < s1 - 0.03); const S = [s0, ...st, s1]; return smooth([...S.map((s) => add(spine(s), n, W(s)[0] + puff)), add(spine(s1), ax, 1.2), ...S.reverse().map((s) => add(spine(s), n, -W(s)[1] - puff)), add(spine(s0), ax, -1)]); };
  const so = flat ? (upright ? (m ? 14 : 10) : 6) : 0; const ho = flat ? (upright ? 6.2 : 4) : 0;
  const s1 = add(spine(0.15), n, so); const s2 = add(spine(0.15), n, -so); const h1 = add(spine(0.97), n, ho); const h2 = add(spine(0.97), n, -ho);

  const arm = (s, e, w, far) => {
    const sk = far ? c.sk2 : c.sk; const tp = far ? c.tp2 : c.tp; const k = m ? 1.18 : 1; const long = a.outfit === 'long';
    const u = unit(e, w); const palm = add(w, u, 1.6); const deg = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
    const up = limb(s, e, [[0, 4.9 * k, 4.9 * k], [0.4, 4.4 * k, 4.4 * k], [1, 3.5 * k, 3.5 * k]], hand);
    const fo = limb(e, w, [[0, 3.6 * k, 3.6 * k], [0.32, 3.9 * k, 3.6 * k], [1, 2.4 * k, 2.4 * k]], hand);
    let out = `<ellipse transform="translate(${pt(palm)}) rotate(${r1(deg)})" rx="${r1(3.9 * k)}" ry="${r1(2.8 * k)}" fill="${sk}"/>`;
    const edge = far ? '' : ` stroke="${mix(c.tp, DEEP, 0.16)}" stroke-width=".9"`;
    if (long) out += F(fo, tp) + F(limb(s, e, [[0, 5.6 * k, 5.6 * k], [0.5, 5 * k, 5 * k], [1, 4.1 * k, 4.1 * k]], hand), tp) + (far ? '' : line(`M${pt(add(s, n, 4))}L${pt(e)}`, c.tp2, 0.8));
    else out += F(fo, sk) + F(up, sk);
    if (a.outfit === 'tee' || a.outfit === 'sport') out += F(limb(s, at2(s, e, 0.52), [[0, 4.900 * k, 5 * k], [0.45, 5.100 * k, 5.100 * k], [1, 5.300 * k, 5.300 * k]], hand, 0.12), tp, flat ? '' : edge);
    return out;
  };
  const leg = (h, k, f, far, far2 = false) => { // far2 : seconde jambe vue de face, pied en miroir
    const sk = far ? c.sk2 : c.sk; const bt = far ? c.bt2 : c.bt; const w = m ? 1.05 : 1; const short = a.outfit === 'tank' || a.outfit === 'sport'; const jog = a.outfit === 'long';
    const j = jog ? 1 : 0; const th = [[0, 8 * w + j, 8 * w + j], [0.35, 7.8 * w + j, 7.3 * w + j], [1, 5.1 * w + j, 5 * w + j]];
    const b = flat ? 0.9 : 0; const ca = [[0, 5 * w + j, 5 * w + j], [0.32, 4.2 * w + j + b, 6.2 * w + j - b], [0.7, 3.5 * w + j, 4 * w + j], [1, 3 * w, 3 * w]];
    const u = unit(k, f); const t = unit([0, 0], far2 ? [-q.t[0], q.t[1]] : q.t); const L = Math.max(0.62, Math.min(1.05, t[2] / 10)); let v = [-t[1], t[0]]; if (flat && upright ? v[1] < 0 : v[0] * u[0] + v[1] * u[1] < 0) v = [-v[0], -v[1]];
    const shoe = flat && upright && Math.abs(t[0]) < 0.9 && u[1] > 0.5 ? `<g transform="translate(${pt(f)}) scale(${Math.sign(t[0]) || 1} 1) rotate(-6)">${F('M-3.600 -4C-4.600 -2 -4.800 1 -4.200 3.600H6.400C7 1.400 5.800 -.6 4.400 -2 3.800 -2.800 3.600 -3.400 3.300 -4Z', c.sh)}${F('M-4.400 2.500H6.600C6.700 3.900 6 4.500 5 4.500H-3C-4 4.500 -4.500 3.700 -4.400 2.500Z', c.so)}</g>` : `<g transform="matrix(${[t[0] * L, t[1] * L, v[0], v[1], f[0], f[1]].map((x) => Math.round(x * 1000) / 1000).join(' ')})">${F('M-4.600 -3.400C-5.600 -1 -5.400 1.500 -5 3H12C12.600 .8 10.800 -.6 8.600 -1.200 6.400 -1.800 5 -2.800 3.800 -4Z', far ? mix(c.sh, DEEP, 0.2) : c.sh)}${F('M-5.200 2H12.300C12.300 3.400 11.600 3.900 10.500 3.900H-3.800C-4.900 3.900 -5.300 3.200 -5.200 2Z', far ? c.tp2 : c.so)}</g>`;
    let out = F(limb(k, f, ca, hand), short ? sk : bt) + (short ? '' : F(limb(at2(k, f, 0.86), f, [[0, 3 * w, 3 * w], [1, 2.9 * w, 2.9 * w]]), sk)) + shoe;
    out += F(limb(h, k, th, hand), short ? sk : bt);
    if (jog) out += F(limb(at2(k, f, 0.8), at2(k, f, 0.86), [[0, 3.8 * w, 3.8 * w], [1, 3.6 * w, 3.6 * w]]), far ? c.bt2 : mix(c.bt, '#FFF1D8', 0.22));
    if (short) out += F(limb(h, at2(h, k, a.outfit === 'sport' ? 0.62 : 0.46), [[0, 8.8 * w, 8.8 * w], [1, 8.500 * w, 8.300 * w]], hand, 0.1), bt);
    return out;
  };

  // repère de la tête : axe cou → tête, regard du côté avant du corps
  const hu = unit(q.n, q.h); let U = [hu[0], hu[1]]; let G;
  if (upright) { G = [1, 0]; U = [U[0] * 0.6, -1]; } else {
    G = [U[1], -U[0]]; if (G[0] * n[0] + G[1] * n[1] < 0) G = [-G[0], -G[1]];
    if (!flat) { const k = 0.16; const g2 = [G[0] + U[0] * k, G[1] + U[1] * k]; U = [U[0] - G[0] * k, U[1] - G[1] * k]; G = g2; } // le cou penche vers l'avant, pas le visage
  }
  const fr = { g: G, u: U, h: q.h };
  const nk = m ? 4.6 : 3.7; const tank = a.outfit === 'tank';
  const neck = F(limb(spine(0.06), q.h, [[0, nk + 0.8, nk + 0.8], [0.4, nk, nk], [1, nk, nk]]), c.sk2);
  let top;
  if (tank) {
    top = F(trunk(-0.08, 0.5), c.sk) + F(trunk(flat ? 0.2 : 0.1, 0.86, 0.9), c.tp);
    top += flat ? `<path d="M${pt(add(spine(0.05), n, 6.4))}L${pt(add(spine(0.26), n, 7))}M${pt(add(spine(0.05), n, -6.4))}L${pt(add(spine(0.26), n, -7))}" stroke="${c.tp}" stroke-width="3.600" fill="none"/>` : '';
  } else top = F(trunk(-0.07, a.outfit === 'long' ? 0.88 : 0.86, a.outfit === 'long' ? 1.2 : 0.9), c.tp) + (flat ? F(limb(spine(-0.12), spine(0.02), [[0, 4.800, 4.800], [1, 4, 4]]), c.sk2) : '');
  const hips = F(trunk(0.79, 1.05, 0), c.bt);
  const mus = muscles ? muscleSpots(muscles, { q, n, hand, flat: flat && upright, spine, W, s1, s2, h1, h2, m }) : ['', ''];
  return {
    far: arm(s2, q.e2, q.a2, !flat), farLeg: leg(h2, q.k2, q.f2, !flat, flat && upright),
    trunk: hairBack(a, c, flat, fr) + neck + hips + leg(h1, q.k1, q.f1, false) + top + mus[0],
    head: head(a, c, flat, fr, mood), arm: arm(s1, q.e1, q.a1, false) + mus[1],
  };
}

// ---------- Muscles sollicités, posés sur le corps en mouvement ----------
// Seuls les muscles visibles sous l'angle du dessin sont marqués ; la liste écrite reste complète.
function muscleSpots(list, x) {
  const { q, n, hand, flat, spine, W, s1, s2, h1, h2, m } = x; const k = m ? 1.12 : 1; let a = ''; let b = '';
  const el = (p, d, rx, ry) => `<ellipse class="f-mus" transform="translate(${pt(p)}) rotate(${r1((Math.atan2(d[1], d[0]) * 180) / Math.PI)})" rx="${r1(rx * k)}" ry="${r1(ry * k)}"/>`;
  const on = (p0, p1, s, off, rx, ry) => { const u = unit(p0, p1); return el(add(at2(p0, p1, s), [u[1] * hand, -u[0] * hand], off), u, Math.min(rx, u[2] * 0.42), ry); };
  const ax = unit(q.n, q.p); const tr = (s, k0, rx, ry) => el(add(spine(s), n, k0 * W(s)[k0 > 0 ? 0 : 1]), ax, rx, ry);
  const both = (f) => f(s1, q.e1, q.a1) + (flat ? f(s2, q.e2, q.a2) : ''); const leg2 = (f) => f(h1, q.k1, q.f1) + (flat ? f(h2, q.k2, q.f2) : '');
  const has = new Set(list);
  if (has.has('pecs')) a += flat ? tr(0.27, 0.46, 4, 4.8) + tr(0.27, -0.46, 4, 4.8) : tr(0.27, 0.5, 5.4, 3.4);
  if (has.has('abdos')) a += flat ? tr(0.6, 0.001, 8.5, 3.8) : tr(0.6, 0.55, 8, 2.2);
  if (has.has('obliques')) a += flat ? tr(0.6, 0.72, 6.4, 1.9) + tr(0.6, -0.72, 6.4, 1.9) : tr(0.62, 0.05, 6.4, 2.6);
  if (has.has('trapezes')) a += flat ? tr(0.06, 0.6, 1.8, 3) + tr(0.06, -0.6, 1.8, 3) : tr(0.1, -0.6, 5, 2.2);
  if (!flat && has.has('dorsaux')) a += tr(0.38, -0.55, 7.5, 3);
  if (!flat && has.has('lombaires')) a += tr(0.7, -0.6, 4.6, 2.2);
  if (!flat && has.has('fessiers')) a += tr(0.95, -0.5, 5.8, 4.6);
  if (has.has('moyen')) a += flat ? tr(0.86, 0.72, 3.6, 2.4) + tr(0.86, -0.72, 3.6, 2.4) : tr(0.86, -0.1, 3.6, 3.4);
  if (has.has('quadris')) a += leg2((h, kn) => on(h, kn, 0.52, flat ? 0 : 3, 10, flat ? 4 : 2.9));
  if (!flat && has.has('ischios')) a += on(h1, q.k1, 0.55, -3, 9.5, 2.8);
  if (has.has('flechisseurs')) a += leg2((h, kn) => on(h, kn, 0.16, flat ? 0 : 3, 5, 3));
  if (has.has('adducteurs')) a += leg2((h, kn) => on(h, kn, 0.45, flat ? -2 : 0, 9, 2.4));
  if (!flat && has.has('tibial')) a += on(q.k1, q.f1, 0.45, 2.2, 8, 2.2);
  if (!flat && has.has('mollets')) a += on(q.k1, q.f1, 0.32, -2.4, 7, 2.7);
  if (has.has('deltoides')) b += both((s, e) => on(s, e, 0.1, flat ? 0 : 1, 4.4, 4));
  if (has.has('deltArr')) b += both((s, e) => on(s, e, 0.1, flat ? 0 : -1.6, 4.2, 3));
  if (has.has('biceps')) b += both((s, e) => on(s, e, 0.55, flat ? 0 : 1.5, 7, 2.5));
  if (has.has('triceps')) b += both((s, e) => on(s, e, 0.55, flat ? 0 : -1.5, 7, 2.5));
  if (has.has('avantbras')) b += both((s, e, w) => on(e, w, 0.35, 0, 6, 2.4));
  return [a, b];
}
