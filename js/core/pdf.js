// Petit générateur de PDF, sans bibliothèque (27/12/2026) : texte, filets, images JPEG, plusieurs pages A4.
// Polices Helvetica du format PDF (présentes dans tous les lecteurs), encodage WinAnsi. Le fichier reste en ASCII pur :
// l'app iPhone le partage comme du texte (js/core/native.js) sans l'abîmer.
export const W = 595; export const H = 842; // A4, en points
// Largeurs des caractères 32 à 255 (WinAnsi), pour mille : Helvetica, puis Helvetica gras
const w = (s) => s.split(' ').map(Number);
const WIDTHS = [
  w('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 0 744 1000 222 556 333 1000 556 556 333 1000 667 333 1000 1000 611 1000 1000 222 222 333 333 350 556 1000 333 1000 500 333 944 1000 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 0 737 333 400 549 333 333 333 576 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 549 611 556 556 556 556 500 556 500'),
  w('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 0 744 1000 278 556 500 1000 556 556 333 1000 667 333 1000 1000 611 1000 1000 278 278 500 500 350 556 1000 333 1000 556 333 944 1000 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 0 737 333 400 549 333 333 333 576 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 549 611 611 611 611 611 556 611 556'),
];
const HIGH = { '€': 128, '‚': 130, '„': 132, '…': 133, 'Š': 138, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '™': 153, 'š': 154, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
const code = (c) => { const n = c.codePointAt(0); return HIGH[c] || ((n >= 32 && n < 127) || (n >= 160 && n < 256) ? n : 0); };
// Un caractère absent de l'encodage perd son accent ; s'il reste inconnu (japonais, par exemple), il est retiré.
export const codes = (s) => [...String(s ?? '').replace(/[\u202F\u2009\u00A0]/g, ' ').replace(/−/g, '-').replace(/⁄/g, '/')].flatMap((c) => { const n = code(c); return n ? [n] : [...c.normalize('NFKD')].map(code).filter(Boolean); });
export const width = (s, size, bold = false) => codes(s).reduce((t, n) => t + WIDTHS[bold ? 1 : 0][n - 32], 0) * size / 1000;
export function wrap(s, max, size, bold = false) {
  const out = []; let line = '';
  for (const word of String(s ?? '').split(/[ \n]+/).filter(Boolean)) { const next = line ? `${line} ${word}` : word; if (line && width(next, size, bold) > max) { out.push(line); line = word; } else line = next; }
  if (line) out.push(line); return out;
}
const n2 = (x) => String(Math.round(x * 100) / 100);
const str = (s) => `(${codes(s).map((n) => (n > 126 ? `\\${n.toString(8)}` : n === 40 || n === 41 || n === 92 ? `\\${String.fromCharCode(n)}` : String.fromCharCode(n))).join('')})`;
const rgb = (hex) => [1, 3, 5].map((i) => n2(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ');
const hex = (bin) => { let s = ''; for (let i = 0; i < bin.length; i++) s += bin.charCodeAt(i).toString(16).padStart(2, '0'); return s; };

// Une feuille : on écrit depuis le haut (y vers le bas), page par page.
export function sheet({ title = '' } = {}) {
  const pages = []; const images = []; const to = (p) => { while (pages.length <= p) pages.push([]); return pages[p]; };
  return {
    pages, to,
    text(p, x, y, s, { size = 11, bold = false, color = '#1C1412' } = {}) { to(p).push(`BT /F${bold ? 2 : 1} ${size} Tf ${rgb(color)} rg ${n2(x)} ${n2(H - y)} Td ${str(s)} Tj ET`); },
    line(p, x1, y, x2, color = '#E4DCD4', wd = 0.6) { to(p).push(`${rgb(color)} RG ${wd} w ${n2(x1)} ${n2(H - y)} m ${n2(x2)} ${n2(H - y)} l S`); },
    // jpeg : { bin, w, h } ; r : rayon des coins
    image(p, x, y, wd, ht, jpeg, r = 0) {
      let i = images.indexOf(jpeg); if (i < 0) i = images.push(jpeg) - 1; const b = H - y - ht; const t = b + ht; const k = r * 0.448; const X = x + wd;
      const clip = r ? `${[[x + r, b, 'm'], [X - r, b, 'l'], [X - k, b, X, b + k, X, b + r, 'c'], [X, t - r, 'l'], [X, t - k, X - k, t, X - r, t, 'c'], [x + r, t, 'l'], [x + k, t, x, t - k, x, t - r, 'c'], [x, b + r, 'l'], [x, b + k, x + k, b, x + r, b, 'c']].map((a) => a.map((v) => (typeof v === 'number' ? n2(v) : v)).join(' ')).join(' ')} h W n ` : '';
      to(p).push(`q ${clip}${n2(wd)} 0 0 ${n2(ht)} ${n2(x)} ${n2(b)} cm /I${i} Do Q`);
    },
    build() {
      const objs = []; const add = (s) => objs.push(s); const first = 5; const im = first + images.length; // 1 catalogue, 2 pages, 3 et 4 polices
      add('<< /Type /Catalog /Pages 2 0 R /Lang (fr-FR) >>'); add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${im + i * 2} 0 R`).join(' ')}] >>`);
      for (const f of ['Helvetica', 'Helvetica-Bold']) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
      for (const j of images) { const d = `${hex(j.bin)}>`; add(`<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${d.length} >>\nstream\n${d}\nendstream`); }
      pages.forEach((ops, i) => {
        const s = ops.join('\n'); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${im + i * 2 + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${images.map((_, k) => `/I${k} ${first + k} 0 R`).join(' ')} >> >> >>`);
        add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
      });
      add(`<< /Title ${str(title)} /Creator (TATAKAE) >>`);
      let out = '%PDF-1.4\n'; const at = objs.map((s, i) => { const o = out.length; out += `${i + 1} 0 obj\n${s}\nendobj\n`; return o; }); const x = out.length;
      return `${out}xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info ${objs.length} 0 R >>\nstartxref\n${x}\n%%EOF\n`;
    },
  };
}
