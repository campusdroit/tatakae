// La recette en PDF : une fiche A4 claire, à garder, imprimer ou envoyer. Tout se fait sur l'appareil, sans réseau.
// Le contenu vient de la fiche affichée (js/screens/recipe.js) : mêmes portions, même cuisson, même version personnelle.
import { sheet, wrap, width, W, H } from './pdf.js';
import { REFLECT } from './brand.js';
import { SUN, WORD } from './brand-paths.js';
import { plate } from '../art/plates.js';
import { icon } from './icons.js';
import { openSheet, toast, esc } from './ui.js';
import { download } from './backup.js';
import { native, shareFile } from './native.js';

const RED = '#B93517'; const SOFT = '#5F534D'; const M = 48; const BOTTOM = H - 58;
const canvas = (w, h, fill) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, w, h); return [c, g]; };
const jpeg = (c, q = 0.86) => ({ bin: atob(c.toDataURL('image/jpeg', q).split(',')[1]), w: c.width, h: c.height });
const loaded = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// La marque, d'après les tracés officiels
function brand() {
  const [c, g] = canvas(900, 132, '#FFFFFF'); const s = 1.32; g.scale(s, s); const sun = g.createLinearGradient(0, 0, 0, 100); sun.addColorStop(0, '#EC8445'); sun.addColorStop(1, '#DE4527');
  g.fillStyle = sun; g.fill(new Path2D(SUN)); g.fillStyle = '#DE4527'; REFLECT.forEach((d) => g.fill(new Path2D(d)));
  g.translate(118, 27); g.scale(0.5, 0.5); g.fillStyle = '#1C1412'; g.fill(new Path2D(WORD.d)); g.fillStyle = '#DE4527'; g.fill(new Path2D(WORD.sun)); return jpeg(c, 0.95);
}
// L'image du plat si elle existe, sinon son dessin
async function dish(id) {
  const box = document.createElement('div'); box.innerHTML = plate(id, '', { big: true }); const [c, g] = canvas(720, 612, '#F3ECE4');
  const src = box.querySelector('img')?.getAttribute('src');
  if (src) try { const i = await loaded(src); const k = Math.max(c.width / i.width, c.height / i.height); g.drawImage(i, (c.width - i.width * k) / 2, (c.height - i.height * k) / 2, i.width * k, i.height * k); return jpeg(c); } catch (_) { return null; }
  const svg = box.querySelector('svg'); if (!svg) return null; svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', 560); svg.setAttribute('height', 560);
  try { const i = await loaded(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`); g.drawImage(i, 80, 26, 560, 560); return jpeg(c); } catch (_) { return null; }
}

// d : { id, name, desc, facts, mine, groups: [[titre, [[quantité, nom, précision]]]], steps, notes: [[titre, texte]], nut: [[nom, valeur]], nutNote }
export function layout(d, { logo = null, photo = null } = {}) {
  const s = sheet({ title: d.name }); const right = W - M; const imgW = 150; const imgH = 128; const textW = photo ? right - M - imgW - 21 : right - M;
  if (logo) s.image(0, M - 2, 34, 177, 26, logo); else s.text(0, M, 52, 'TATAKAE', { size: 15, bold: true });
  if (photo) s.image(0, right - imgW, 84, imgW, imgH, photo, 13);
  let y = 104; const put = (t, o, gap) => { for (const l of wrap(t, o.w || textW, o.size, o.bold)) { s.text(0, M, y, l, o); y += gap; } };
  put(d.name, { size: 25, bold: true }, 29); if (d.desc) { y += 1; put(d.desc, { size: 11.5, color: SOFT }, 16); } y += 5; put(d.facts, { size: 10.5, bold: true, color: RED }, 15); if (d.mine) put('Ma version de la recette', { size: 10.5, color: SOFT }, 15);
  y = Math.max(y + 8, photo ? 84 + imgH + 21 : 0); s.line(0, M, y, right); y += 27;
  // Une colonne avance seule et passe à la page suivante quand elle est pleine
  const column = (x, w, p = 0, top = y) => { const c = { p, y: top }; const room = (h) => { if (c.y + h > BOTTOM) { c.p += 1; c.y = 66; s.to(c.p); } };
    return Object.assign(c, { room, head(t) { room(48); s.text(c.p, x, c.y, t, { size: 14, bold: true }); c.y += 21; }, sub(t) { room(36); c.y += 5; s.text(c.p, x, c.y, t, { size: 11, bold: true, color: RED }); c.y += 16; },
      para(t, { size = 11, gap = 15.5, color, indent = 0, after = 0 } = {}) { const l = wrap(t, w - indent, size); room(Math.min(l.length, 3) * gap); for (const z of l) { room(gap - 4); s.text(c.p, x + indent, c.y, z, { size, color }); c.y += gap; } c.y += after; } }); };
  const wL = 178; const xR = M + wL + 27; const a = column(M, wL); const b = column(xR, right - xR);
  a.head('Ingrédients');
  for (const [t, list] of d.groups) { if (t) a.sub(t); for (const [q, name, note] of list) { const l = wrap(name, wL, 11); a.room((q ? 14 : 0) + l.length * 14 + 4); if (q) { s.text(a.p, M, a.y, q, { size: 11, bold: true }); const qw = width(`${q}  `, 11, true); if (l.length === 1 && qw + width(name, 11) <= wL) { s.text(a.p, M + qw, a.y, name, { size: 11 }); a.y += 14; } else { a.y += 14; a.para(name, { gap: 14 }); } } else a.para(name, { gap: 14 }); if (note) a.para(note, { size: 9.5, gap: 12.5, color: SOFT }); a.y += 5; } }
  b.head('Préparation');
  d.steps.forEach((t, i) => { b.room(34); s.text(b.p, xR, b.y, String(i + 1), { size: 11, bold: true, color: RED }); b.para(t, { indent: 19, after: 7 }); });
  // Matériel, astuce, conservation : sous les étapes, là où il reste de la place
  if (d.notes.length) { b.y += 6; for (const [t, x] of d.notes) { b.room(34); s.text(b.p, xR, b.y, t, { size: 11, bold: true }); b.y += 15; b.para(x, { size: 10.5, gap: 14.5, after: 8 }); } }
  // Le reste prend toute la largeur, sous la colonne la plus longue
  const low = a.p === b.p ? (a.y > b.y ? a : b) : a.p > b.p ? a : b; const f = column(M, right - M, low.p, low.y + 8);
  if (d.nut?.length) { f.room(96); s.line(f.p, M, f.y, right); f.y += 27; f.head('Pour une portion'); const cw = (right - M) / d.nut.length; d.nut.forEach(([l, v], i) => { s.text(f.p, M + cw * i, f.y + 2, v, { size: v.length > 12 ? 9.5 : 13, bold: true }); s.text(f.p, M + cw * i, f.y + 17, l, { size: 9.5, color: SOFT }); }); f.y += 36; if (d.nutNote) f.para(d.nutNote, { size: 9.5, gap: 13, color: SOFT, after: 5 }); }
  s.pages.forEach((_, i) => { s.line(i, M, H - 42, right); s.text(i, M, H - 27, d.name, { size: 9, color: SOFT }); const n = `${i + 1} / ${s.pages.length}`; s.text(i, right - width(n, 9), H - 27, n, { size: 9, color: SOFT }); });
  return s.build();
}
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'recette';
export const make = async (d) => new File([layout(d, { logo: brand(), photo: await dish(d.id) })], `${slug(d.name)}.pdf`, { type: 'application/pdf' });

export async function recipePdf(d) {
  const file = await make(d); const save = () => { download(file); toast('Recette téléchargée'); };
  if (native) { if (await shareFile(file)) toast('Recette enregistrée'); return; }
  if (matchMedia('(pointer: fine)').matches || !navigator.canShare?.({ files: [file] })) { save(); return; }
  // Sur téléphone, le partage exige un geste une fois le fichier prêt
  const box = openSheet({ title: 'Ta recette est prête', body: `<p class="muted">« ${esc(d.name)} », en PDF. Choisis « Enregistrer dans Fichiers », « Imprimer », ou envoie-la à quelqu’un.</p><div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="share">${icon('upload')} Enregistrer ou envoyer</button><button class="btn secondary block" data-a="dl">${icon('download')} Télécharger le fichier</button></div>`,
    actions: { async share() { try { await navigator.share({ files: [file] }); box.close(); } catch (e) { if (e.name !== 'AbortError') toast('Partage impossible ici : utilise Télécharger', 'alert'); } }, dl() { box.close(); save(); } } });
}
