// Composants d'interface : échappement HTML, feuilles (bottom sheets), toasts,
// anneaux de progression, confettis discrets.
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
export const fmtNum = (n, d = 1) => (n == null || Number.isNaN(n) ? '—' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d }));

// ---------- Feuilles ----------
const sheets = [];
export const topSheet = () => sheets[sheets.length - 1];

export function openSheet({ title = '', body = '', actions = {}, changes = {}, onClose, wide = false } = {}) {
  const root = document.getElementById('overlay-root');
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const el = document.createElement('section');
  el.className = 'sheet' + (wide ? ' wide' : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (title) el.setAttribute('aria-label', title.replace(/<[^>]+>/g, ''));
  const sheet = { el, scrim, actions, changes, onClose, closed: false };

  const render = (html) => {
    el.innerHTML = `<div class="sheet-grip"></div>
      ${title ? `<div class="sheet-head"><h2 class="h2">${title}</h2>
        <button class="icon-btn" data-a="__close" aria-label="Fermer">${icon('x')}</button></div>` : ''}
      <div class="sheet-body">${typeof html === 'function' ? html() : html}</div>`;
  };
  sheet.update = (html) => { const y = el.scrollTop; render(html); el.scrollTop = y; };
  sheet.close = () => {
    if (sheet.closed) return;
    sheet.closed = true;
    el.classList.add('closing'); scrim.classList.add('closing');
    setTimeout(() => { el.remove(); scrim.remove(); }, 240);
    const i = sheets.indexOf(sheet); if (i >= 0) sheets.splice(i, 1);
    if (!sheets.length) document.body.style.overflow = '';
    onClose && onClose();
  };
  sheet.actions.__close = () => sheet.close();
  scrim.addEventListener('click', () => sheet.close());

  render(body);
  root.append(scrim, el);
  sheets.push(sheet);
  document.body.style.overflow = 'hidden';
  setTimeout(() => { const f = el.querySelector('[autofocus]'); f && f.focus(); }, 380);
  return sheet;
}

export function closeAllSheets() { [...sheets].forEach((s) => s.close()); }

export function confirmSheet({ title, message, confirm = 'Confirmer', cancel = 'Annuler', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    const s = openSheet({
      title,
      body: `<p class="muted">${message}</p>
        <div class="stack-sm" style="margin-top:var(--sp-4)">
          <button class="btn block ${danger ? 'solid-danger' : ''}" data-a="yes">${esc(confirm)}</button>
          <button class="btn block secondary" data-a="no">${esc(cancel)}</button>
        </div>`,
      actions: {
        yes: () => { answered = true; resolve(true); s.close(); },
        no: () => { answered = true; resolve(false); s.close(); },
      },
      onClose: () => { if (!answered) resolve(false); },
    });
  });
}

// ---------- Toast ----------
let toastTimer;
export function toast(message, ico = 'check', action = null) { // action : { label, run }, par exemple « Annuler »
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `${ico ? icon(ico) : ''}<span>${esc(message)}</span>${action ? `<button type="button" class="toast-act">${esc(action.label)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { t.remove(); action.run(); };
  document.body.appendChild(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, action ? 9000 : 2600);
}

// ---------- Visuels ----------
export function ring({ value = 0, max = 1, size = 76, stroke = 8, color = 'var(--coral)', label = '', sub = '' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
      <circle class="ring-bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/>
    </svg>
    <div class="ring-label"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</div>
  </div>`;
}

// Anneaux concentriques du jour : un par sujet, toujours doublés d'un texte à côté
let gid = 0;
export const rings = (list) => `<svg class="rings" viewBox="0 0 120 120" aria-hidden="true">${list.map((r, i) => { const R = 53 - i * 14; const v = Math.max(0, Math.min(1, r.v || 0)) * 100; const g = `rg${++gid}`; return `<g style="--c:${r.c};--v:${v.toFixed(1)}"><circle class="tr" cx="60" cy="60" r="${R}"/>${v > 0 ? `<defs><linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="60" x2="60" y1="${60 - R}" y2="${60 + R}"><stop class="gb" offset="0"/><stop class="ga" offset="1"/></linearGradient></defs><circle class="v" stroke="url(#${g})" cx="60" cy="60" r="${R}" pathLength="100"/>` : ''}</g>`; }).join('')}</svg>`;

export function bar(pct) {
  return `<div class="bar"><i style="width:${Math.max(0, Math.min(100, pct * 100))}%"></i></div>`;
}

// Attente : à n'afficher que si une réponse tarde vraiment (recherche en ligne, table à charger)
export const wait = (text) => `<span class="wait" role="status"><i aria-hidden="true"></i>${esc(text)}</span>`;

export function confetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#D8472A', '#E78A4B', '#F3BE8C', '#E9BC7E', '#F0CFC4', '#B93A1C'];
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.5 + 's';
    p.style.animationDuration = 1.3 + Math.random() * 1 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2800);
}

export const MOODS = [['😣', 'Difficile'], ['😕', 'Bof'], ['😐', 'Neutre'], ['🙂', 'Bien'], ['😄', 'Super']]
  .map(([e, l], i) => ({ v: i + 1, face: e, e: `<span class="emo" aria-hidden="true">${e}</span>`, l }));

export function scale({ name, value, items, cls = '' }) {
  return `<div class="scale ${cls}" role="radiogroup">${items.map((it) =>
    `<button type="button" data-a="${name}" data-v="${it.v}" aria-pressed="${value === it.v}" aria-label="${esc(it.l || it.v)}">
      ${it.e === ' ' ? esc(it.l) : `${it.e ?? it.v}${it.l && it.e ? `<small>${esc(it.l)}</small>` : ''}`}</button>`).join('')}</div>`;
}

export function switchInput(name, checked, label = '') {
  return `<label class="switch"><input type="checkbox" data-c="${name}" ${checked ? 'checked' : ''} aria-label="${esc(label)}"><span></span></label>`;
}
