// Suivi GPS d'une sortie : fonctions pures, sans écran ni stockage (js/core/trackdb.js).
// La distance vient seulement des positions reçues : jamais du temps ni des pas. Une position douteuse est ignorée,
// un trou est signalé, un dénivelé peu fiable n'est pas affiché.
// Point gardé : [t (s), lat, lon, altitude (m) ou null, tronçon, 1 si relié en ligne droite après un trou]
import { between } from './gps.js';

export const OUT = { // m/s au-delà desquels un déplacement est une erreur de mesure
  run: { name: 'Course', label: 'Course à pied', max: 9, icon: 'sport', pace: true },
  walk: { name: 'Marche', label: 'Marche', max: 4.5, icon: 'walk', pace: true },
  hike: { name: 'Randonnée', label: 'Randonnée', max: 5, icon: 'peak', pace: false },
  other: { name: 'Sortie', label: 'Autre', max: 22, icon: 'spark', pace: false },
};
export const WEAK = 35;  // m : au-delà, la position est trop vague pour compter
const HOLE = 20;         // s sans position : trou
const at = (p) => ({ lat: p[1], lon: p[2] });
export const dist = (a, b) => between(at(a), at(b));

export const newMeter = (act, seg = 0) => ({ act, seg, last: null, seen: null, t0: null, pend: null });
// Lit une position { lat, lon, acc, alt, altAcc, t }. Renvoie le point à garder, ou null avec la raison.
export function feed(g, fix) {
  if (![fix.lat, fix.lon, fix.acc, fix.t].every(Number.isFinite)) return { point: null, why: 'faible' };
  g.t0 ??= fix.t;
  if (g.seen != null && fix.t <= g.seen) return { point: null, why: 'ancien' };
  if (fix.acc > WEAK) return { point: null, why: 'faible' };
  const alt = Number.isFinite(fix.alt) && fix.altAcc > 0 && fix.altAcc <= 12 ? Math.round(fix.alt * 10) / 10 : null;
  const keep = (hole) => { g.last = fix; g.seen = fix.t; g.pend = null; return { point: [Math.round(fix.t * 10) / 10, +fix.lat.toFixed(6), +fix.lon.toFixed(6), alt, g.seg, ...(hole ? [1] : [])], why: null }; };
  if (!g.last) return fix.acc <= 20 || fix.t - g.t0 >= 12 ? keep(false) : { point: null, why: 'attente' }; // départ : on attend un signal net
  const hole = fix.t - g.seen > HOLE; const dt = fix.t - g.last.t; let d = between(g.last, fix); const max = OUT[g.act].max;
  if ((d - Math.min(fix.acc, 15)) / dt > max) { // saut impossible ; si la suite confirme ce nouvel endroit, on repart de là sans compter le saut
    const p = g.pend; const same = p && fix.t > p.t && (between(p, fix) - 10) / (fix.t - p.t) <= max;
    g.pend = { ...fix, n: same ? p.n + 1 : 1 }; if (g.pend.n < 4) return { point: null, why: 'saut' };
    g.seg += 1; g.near = []; return keep(false);
  }
  g.pend = null; g.near = [...(g.near || []).filter((f) => fix.t - f.t <= 4), fix].slice(-3); // moyenne des trois dernières : le tremblement du GPS s'efface
  const mean = (k) => g.near.reduce((s, f) => s + f[k], 0) / g.near.length; const raw = fix; fix = { ...raw, lat: mean('lat'), lon: mean('lon') }; d = between(g.last, fix);
  if (d < Math.max(5, Math.min(fix.acc, 20) * 0.6)) { if (!hole) g.seen = fix.t; return { point: null, why: 'immobile' }; } // tremblement à l'arrêt
  if (hole) g.seg += 1; return keep(hole);
}
export const splitAt = (g) => newMeter(g.act, g.seg + 1); // après une pause : rien n'est compté entre les deux

const linked = (a, b) => a[4] === b[4] || b[5] === 1; // les deux points se suivent vraiment
export function meters(pts) { let m = 0; for (let i = 1; i < pts.length; i++) if (linked(pts[i - 1], pts[i])) m += dist(pts[i - 1], pts[i]); return m; }
export function holes(pts) { let n = 0; let m = 0; for (let i = 1; i < pts.length; i++) if (pts[i][5]) { n += 1; m += dist(pts[i - 1], pts[i]); } return { n, m }; }
export const elapsed = (l, now = Date.now()) => Math.max(0, ((l.pausedAt || now) - l.startedAt - (l.pausedMs || 0)) / 1000);

// Vitesse du moment (m/s) : les vingt dernières secondes ; à l'arrêt, zéro
export function speedNow(pts, now) {
  const l = pts.filter((p) => p[0] >= now - 20 && p[4] === pts.at(-1)[4]); if (!l.length || now - l.at(-1)[0] > 12) return 0; if (l.length < 2) return null;
  return meters(l) / (l.at(-1)[0] - l[0][0]);
}
// Montée cumulée à partir d'altitudes : lissée, puis seules comptent les vraies montées (4 m et plus)
export function climb(alts, step = 4) {
  if (alts.length < 2) return null; const s = alts.map((_, i) => { const w = alts.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b); return w[Math.floor(w.length / 2)]; });
  let ref = s[0]; let up = 0; let down = 0;
  for (const a of s) { if (a - ref >= step) { up += a - ref; ref = a; } else if (ref - a >= step) { down += ref - a; ref = a; } }
  return { up: Math.round(up), down: Math.round(down), lo: Math.round(Math.min(...s)), hi: Math.round(Math.max(...s)) };
}
export function ascent(pts) { const a = pts.filter((p) => p[3] != null); return pts.length >= 20 && a.length >= pts.length * 0.7 ? climb(a.map((p) => p[3])) : null; }

// Enregistrement de l'iPhone (ios/TATAKAE/Trace.swift). Temps passé écran verrouillé ou dans une autre app, et plus long
// silence du GPS pendant ce temps : la preuve, sortie après sortie, que le suivi a tenu. Rien n'est compté pendant une pause.
export function awayStats(rows) {
  let sec = 0; let gap = 0; let off = null; let last = null; let on = false;
  for (const r of [...rows].sort((a, b) => a.t - b.t)) {
    const stop = r.k === 'fin' || r.e === 'pause'; const back = r.k === 'debut' || r.e === 'reprise';
    if (on && off != null && (r.k === 'p' || stop || r.e === 'devant' || back)) gap = Math.max(gap, r.t - Math.max(last ?? off, off));
    if (r.k === 'p') last = r.t;
    if (on && off != null && (stop || back || r.e === 'devant')) { sec += r.t - off; off = null; }
    if (on && r.e === 'arriere') off ??= r.t;
    if (stop) on = false; if (back) { on = true; last = null; }
  }
  return { sec: Math.round(sec), gap: Math.round(gap) };
}

// Temps de chaque kilomètre : [{ km, sec }], le dernier peut être entamé. Les pauses ne comptent pas.
export function splits(pts, step = 1000) {
  const out = []; let m = 0; let s = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]; const b = pts[i]; if (!linked(a, b)) continue; let d = dist(a, b); let t = b[0] - a[0];
    while (d > 0 && m + d >= step) { const r = (step - m) / d; out.push({ km: 1, sec: s + t * r }); d -= step - m; t -= t * r; m = 0; s = 0; }
    m += d; s += t;
  }
  if (m >= 100) out.push({ km: m / step, sec: s }); return out;
}
export function profile(pts) { let m = 0; const out = []; pts.forEach((p, i) => { if (i && linked(pts[i - 1], p)) m += dist(pts[i - 1], p); if (p[3] != null) out.push({ m, alt: p[3] }); }); return out; }
// Tronçons à dessiner : lignes suivies, et lignes droites des trous
export function lines(pts) {
  const solid = []; const dashed = []; let cur = null;
  pts.forEach((p, i) => { const prev = pts[i - 1]; if (!prev || prev[4] !== p[4]) { cur = []; solid.push(cur); if (p[5]) dashed.push([[prev[2], prev[1]], [p[2], p[1]]]); } cur.push([p[2], p[1]]); });
  return { solid: solid.filter((l) => l.length > 1), dashed };
}
// Dessin réduit d'un tracé, sans carte : chemin SVG dans un carré de 100
export function thumb(coords) {
  if (coords.length < 2) return ''; const k = Math.max(1, Math.floor(coords.length / 90)); const l = coords.filter((_, i) => i % k === 0 || i === coords.length - 1); const c = Math.cos((l[0][1] * Math.PI) / 180);
  const x = l.map((p) => p[0] * c); const y = l.map((p) => -p[1]); const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; const f = 80 / Math.max(x1 - x0, y1 - y0, 1e-6);
  return l.map((_, i) => `${i ? 'L' : 'M'}${(50 + (x[i] - (x0 + x1) / 2) * f).toFixed(1)} ${(50 + (y[i] - (y0 + y1) / 2) * f).toFixed(1)}`).join('');
}

// ---------- GPX ----------
const xml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const head = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="TATAKAE" xmlns="http://www.topografix.com/GPX/1/1">\n';
export function toGpx({ name, act }, pts) {
  const segs = []; pts.forEach((p, i) => { if (!i || pts[i - 1][4] !== p[4]) segs.push([]); segs.at(-1).push(p); });
  return `${head}<trk><name>${xml(name)}</name><type>${{ run: 'running', walk: 'walking', hike: 'hiking' }[act] || 'other'}</type>\n${segs.map((s) => `<trkseg>\n${s.map((p) => `<trkpt lat="${p[1]}" lon="${p[2]}">${p[3] != null ? `<ele>${p[3]}</ele>` : ''}<time>${new Date(p[0] * 1000).toISOString()}</time></trkpt>`).join('\n')}\n</trkseg>`).join('\n')}\n</trk>\n</gpx>\n`;
}
export const routeGpx = (r) => `${head}<trk><name>${xml(r.name)}</name><trkseg>\n${r.pts.map((p) => `<trkpt lat="${p[1]}" lon="${p[0]}"></trkpt>`).join('\n')}\n</trkseg></trk>\n</gpx>\n`;
// Lit le tracé d'un fichier GPX : { name, pts: [[lon, lat]], alts } ou une erreur claire
export function readGpx(text) {
  const pts = []; const alts = []; const list = /<trkpt/i.test(text) ? 'trkpt' : 'rtept';
  for (const m of text.matchAll(new RegExp(`<${list}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${list}>)`, 'gi'))) {
    const v = (k) => Number(m[1].match(new RegExp(`\\b${k}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1] ?? NaN); const lat = v('lat'); const lon = v('lon'); if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) continue;
    pts.push([+lon.toFixed(6), +lat.toFixed(6)]); const e = m[2]?.match(/<ele>\s*([-\d.]+)/i); alts.push(e ? Number(e[1]) : null);
  }
  if (pts.length < 2) throw new Error('Ce fichier ne contient pas de tracé lisible.');
  const name = text.match(/<trk>[\s\S]*?<name>(?:<!\[CDATA\[)?([^<\]]+)/i)?.[1] || text.match(/<name>(?:<!\[CDATA\[)?([^<\]]+)/i)?.[1] || '';
  return { name: name.replace(/&amp;/g, '&').replace(/&apos;|&#39;/g, '’').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim(), pts, alts: alts.every((a) => a != null) ? alts : null };
}
