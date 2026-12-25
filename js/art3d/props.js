// Matériel : quelques formes simples (boîte, cylindre, boule, anneau) assemblées. Pas de fichier à télécharger.
import { sub, add, norm, cross, len, dot, rot } from './rig.js';

const COL = { metal: [0.7, 0.7, 0.72], dark: [0.17, 0.15, 0.16], pad: [0.24, 0.2, 0.21], wood: [0.82, 0.68, 0.52], frame: [0.88, 0.86, 0.83], band: [0.87, 0.31, 0.2], mat: [0.80, 0.66, 0.57], wall: [0.93, 0.89, 0.84], cup: [0.97, 0.94, 0.89], cable: [0.35, 0.33, 0.34] };
const ROUGH = { metal: 0.3, dark: 0.55, pad: 0.7, wood: 0.65, frame: 0.45, band: 0.6, mat: 0.95, wall: 0.95, cup: 0.35, cable: 0.4 };

function mesh(P, N, I, X) { const n = P.length / 3; return { pos: new Float32Array(P), nor: new Float32Array(N), uv: new Float32Array(n * 2), ex: X ? new Float32Array(X) : new Float32Array(n * 4), idx: new Uint16Array(I) }; }
// Profil tourné autour de l'axe y : [rayon, hauteur, normale r, normale y]
function lathe(prof, seg = 28) {
  const P = [], N = [], I = []; prof.forEach(([r, y, nr, ny]) => { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a) * nr, ny, Math.sin(a) * nr); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; const b = a + seg + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return mesh(P, N, I);
}
const bev = (r, h, b) => { const p = [[0, -h, 0, -1], [r - b, -h, 0, -1]]; for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + (i / 4) * (Math.PI / 2); p.push([r - b + Math.cos(a) * b, -h + b + Math.sin(a) * b, Math.cos(a), Math.sin(a)]); } for (let i = 0; i <= 4; i++) { const a = (i / 4) * (Math.PI / 2); p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b, Math.cos(a), Math.sin(a)]); } p.push([r - b, h, 0, 1], [0, h, 0, 1]); return p; };
function box(e = 0.44) { // boîte unité aux arêtes adoucies : normales mélangées près des bords
  const P = [], N = [], I = []; const g = [-0.5, -e, e, 0.5];
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const o = P.length / 3; for (const u of g) for (const v of g) { const p = [0, 0, 0]; const n = [0, 0, 0]; p[ax] = s * 0.5; p[(ax + 1) % 3] = u; p[(ax + 2) % 3] = v; n[ax] = s; if (Math.abs(u) === 0.5) n[(ax + 1) % 3] = Math.sign(u) * 0.55; if (Math.abs(v) === 0.5) n[(ax + 2) % 3] = Math.sign(v) * 0.55; P.push(...p); N.push(...norm(n)); } for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = o + i * 4 + j; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }
  return mesh(P, N, I);
}
export function propMeshes() {
  const ball = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; ball.push([Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const F = []; const FN = []; const FI = []; const FX = []; const g = 20; for (let i = 0; i <= g; i++) for (let j = 0; j <= g; j++) { const x = (i / g) * 2 - 1; const z = (j / g) * 2 - 1; F.push(x, 0, z); FN.push(0, 1, 0); FX.push(x * 1.7, z * 1.7, 0, 0); if (i < g && j < g) { const a = i * (g + 1) + j; FI.push(a, a + 1, a + g + 1, a + 1, a + g + 2, a + g + 1); } }
  return { cyl: lathe(bev(1, 0.5, 0.0001), 20), disc: lathe(bev(1, 0.5, 0.12)), rod: lathe([[1, -0.5, 1, 0], [1, 0.5, 1, 0]], 14), ball: lathe(ball), box: box(), slab: box(0.488), floor: mesh(F, FN, FI, FX), bowl: lathe([[0.35, -0.5, 0, -1], [0.75, -0.25, 0.7, -0.7], [1, 0.5, 1, 0], [0.93, 0.5, 0, 1], [0.7, -0.15, -0.7, 0.7], [0, -0.38, 0, 1]]) };
}
const M4 = (X, Y, Z, T) => [...X, 0, ...Y, 0, ...Z, 0, ...T, 1];
const sc = (v, s) => [v[0] * s, v[1] * s, v[2] * s];
const between = (a, b, r) => { const d = sub(b, a); const y = norm(d); const x = norm(cross(Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], y)); const z = cross(x, y); return M4(sc(x, r), d, sc(z, r), add(a, d, 0.5)); };
const along = (c, axis, h, r) => between(add(c, axis, -h / 2), add(c, axis, h / 2), r);

// props : ['db'] haltères en main · ['bar', charge] · ['box', x,y,z, l,h,p, matière, inclinaison x] · ['rod', a, b, rayon, matière]
//         ['line', matière, point, point…] élastique ou câble ; un point = [x,y,z] ou un nom : 'hl','hr','fl','fr','kl','kr'…
export function propDraws(list, sol, rig) {
  const out = []; const k = rig.k; const S = (v) => v.map((c) => c * k); const put = (mesh_, M, c, clear) => out.push({ mesh: mesh_, M, col: COL[c] || c, rough: ROUGH[c] || 0.5, clear });
  const pt = (p) => (Array.isArray(p) ? S(p) : p === 'hl' || p === 'hr' ? sol.hands[p[1]].grip : p[0] === 'f' ? add(sol.feet[p[1]].ball, [0, -0.02 * k, 0]) : p[0] === 'a' ? sol.feet[p[1]].pos : p[0] === 'k' ? sol.feet[p[1]].knee : p === 'mid' ? sc(add(sol.hands.l.grip, sol.hands.r.grip), 0.5) : p === 'hips' ? add(sol.P[rig.id.pelvis], rot(sol.hipR, [0, 0.0, 0.135 * k])) : p === 'back' ? add(sol.P[rig.id.neck_01], rot(sol.chest, [0, -0.035 * k, -0.085 * k])) : [0, 0, 0]);
  const plates = (c, ax, r, w) => { put('disc', along(c, ax, w * k, r * k), 'dark'); put('cyl', along(c, ax, w * 1.06 * k, r * 0.42 * k), 'metal'); };
  const dumb = (c, ax, big = 1) => { put('rod', along(c, ax, 0.15 * k, 0.0135 * k), 'metal'); for (const s of [-1, 1]) { put('disc', along(add(c, ax, s * 0.088 * k), ax, 0.045 * k * big, 0.05 * k * big), 'dark'); put('disc', along(add(c, ax, s * 0.117 * k), ax, 0.022 * k * big, 0.038 * k * big), 'dark'); } };
  for (const p of list) {
    const [t] = p;
    if (t === 'db') for (const s of p[1] ? [p[1]] : ['l', 'r']) dumb(sol.hands[s].grip, norm(sol.hands[s].axis));
    else if (t === 'db1') { const c = pt('mid'); const ax = p[1] === 'v' ? [0, 1, 0] : p[1] ? norm(p[1]) : norm(sub(sol.hands.l.grip, sol.hands.r.grip)); dumb(c, ax, 1.25); }
    else if (t === 'bar' || t === 'backbar' || t === 'hipbar') { const c = t === 'bar' ? pt('mid') : pt(t === 'backbar' ? 'back' : 'hips'); const ax = t === 'bar' ? norm(sub(sol.hands.l.grip, sol.hands.r.grip)) : norm(rot(sol.chest, [1, 0, 0])); const cc = add(c, [0, 0, 0]); put('rod', along(cc, ax, 1.5 * k, 0.0135 * k), 'metal'); if (t === 'hipbar') put('cyl', along(cc, ax, 0.34 * k, 0.04 * k), 'pad'); const r = p[1] || 0.15; for (const s of [-1, 1]) plates(add(cc, ax, s * 0.62 * k), ax, r, 0.045); }
    else if (t === 'hipdb') dumb(pt('hips'), norm(rot(sol.hipR, [1, 0, 0])), 1.4);
    else if (t === 'box') { const [, x, y, z, w, h, d, c = 'frame', rx = 0] = p; const a = (rx * Math.PI) / 180; const cs = Math.cos(a), sn = Math.sin(a); put(Math.max(w, h, d) > 0.75 ? 'slab' : 'box', M4([w * k, 0, 0], [0, h * k * cs, h * k * sn], [0, -d * k * sn, d * k * cs], S([x, y, z])), c, p[9]); }
    else if (t === 'rod') put('rod', between(pt(p[1]), pt(p[2]), p[3] * k), p[4] || 'frame');
    else if (t === 'cyl') put('cyl', between(pt(p[1]), pt(p[2]), p[3] * k), p[4] || 'pad');
    else if (t === 'ball') put('ball', M4([p[2] * k, 0, 0], [0, p[2] * k, 0], [0, 0, p[2] * k], pt(p[1])), p[3] || 'pad');
    else if (t === 'line') for (let i = 2; i < p.length - 1; i++) put('rod', between(pt(p[i]), pt(p[i + 1]), (p[1] === 'cable' ? 0.0045 : 0.008) * k), p[1]);
    else if (t === 'cup' || t === 'bowl') { const c = add(pt(p[1] || 'mid'), [0, 0.02 * k, 0]); const s = t === 'cup' ? [0.036, 0.075] : [0.075, 0.07]; put('bowl', M4([s[0] * k, 0, 0], [0, s[1] * k, 0], [0, 0, s[0] * k], c), 'cup'); }
    else if (t === 'sled') { const f = [sol.feet.l, sol.feet.r]; const c = sc(add(f[0].ball, f[1].ball), 0.5); const u = norm([0, 0.8, -0.6]); const nn = [0, 0.6, 0.8]; const o = add(add(c, nn, 0.05 * k), u, -0.03 * k); put('box', M4([0.5 * k, 0, 0], sc(u, 0.42 * k), sc(nn, 0.045 * k), o), 'frame'); for (const x of [-1, 1]) plates(add(add(o, nn, 0.06 * k), [1, 0, 0], x * 0.3 * k), [1, 0, 0], 0.16, 0.05); }
    else if (t === 'shoulders') for (const h of ['l', 'r']) { const c = add(sol.hands[h].shoulder, [h === 'l' ? -0.035 * k : 0.035 * k, 0.085 * k, 0]); put('cyl', between(add(c, [0, 0, -0.09 * k]), add(c, [0, 0, 0.11 * k]), 0.038 * k), 'pad'); put('rod', between(add(c, [0, 0, 0.1 * k]), S([h === 'l' ? 0.1 : -0.1, 1.5, 0.7]), 0.018 * k), 'frame'); }
    else if (t === 'hippad') { const c = pt('hips'); put('cyl', along(c, [1, 0, 0], 0.5 * k, 0.05 * k), 'pad'); for (const x of [-1, 1]) put('rod', between(add(c, [x * 0.25 * k, 0, 0]), S([x * 0.42, 0.06, 0.6]), 0.018 * k), 'frame'); }
    else if (t === 'knees') for (const h of ['l', 'r']) { const f = sol.feet[h]; const m = h === 'l' ? 1 : -1; const d = norm(sub(f.knee, f.hip)); const c = add(add(f.knee, d, -0.07 * k), norm(cross([0, 1, 0], d)), m * 0.085 * k); put('box', M4(sc(norm(cross([0, 1, 0], d)), 0.05 * k), [0, 0.17 * k, 0], sc(d, 0.2 * k), c), 'pad'); put('rod', between(c, S([m * 0.1, 0.3, 0.1]), 0.016 * k), 'frame'); }
    else if (t === 'pedals') { const c = S(p[1]); for (const h of ['l', 'r']) { const f = add(sol.feet[h].ball, [0, -0.035 * k, 0]); put('box', M4([0.1 * k, 0, 0], [0, 0.02 * k, 0], [0, 0, 0.07 * k], f), 'dark'); put('rod', between(add(c, [f[0] * 0.55, 0, 0]), add(f, [-f[0] * 0.45, 0, 0]), 0.012 * k), 'metal'); } }
    else if (t === 'ellip') for (const h of ['l', 'r']) { const f = sol.feet[h]; const x = f.pos[0]; const c = [x, f.pos[1] - 0.1 * k, f.pos[2] + 0.05 * k]; put('box', M4([0.12 * k, 0, 0], [0, 0.025 * k, 0], [0, 0, 0.34 * k], c), 'dark'); const g = sol.hands[h].grip; const piv = [g[0] * 0.9, 0.62 * k, 0.62 * k]; const low = add(piv, sub(piv, g), 0.62); put('rod', between(low, add(g, norm(sub(g, piv)), 0.09 * k), 0.016 * k), 'dark'); put('rod', between(low, c, 0.018 * k), 'frame'); put('rod', between(c, [x * 0.6, 0.3 * k, -0.58 * k], 0.018 * k), 'frame'); }
    else if (t === 'spoon') { const h = sol.hands.r; const d = norm(add([-(-0.9), 0.05, 0.1], h.fin, 0.2)); const e = add(h.grip, d, 0.11 * k); put('rod', between(add(h.grip, d, -0.03 * k), e, 0.004 * k), 'metal'); put('ball', M4([0.017 * k, 0, 0], [0, 0.007 * k, 0], [0, 0, 0.013 * k], e), 'metal'); }
    else if (t === 'mat') put('slab', M4([(p[1] || 0.62) * k, 0, 0], [0, 0.012 * k, 0], [0, 0, (p[2] || 1.85) * k], S([p[3] || 0, 0.004, p[4] || 0])), 'mat');
  }
  return out;
}
