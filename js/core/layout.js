// Structure commune : barre du haut + bandeau coloré propre à chaque espace.
import { mark, wordmark } from './brand.js';
import { bust } from '../art/figure.js';
import { icon } from './icons.js';

// Grille des tableaux de bord : `d` colonnes sur 12 sur ordinateur, `t` sur tablette, `m` sur téléphone.
// Une case vide disparaît et ses voisines prennent la place : jamais de trou dans la page.
export const dash = (...cells) => `<div class="dash">${cells.join('')}</div>`;
export const cell = (d, t, html, m = 12) => { const h = Array.isArray(html) ? html.join('') : html; return h ? `<div class="c" style="--d:${d};--t:${t};--m:${m}">${h}</div>` : ''; };
// Raccourcis d'un espace : [adresse, icône, teinte, nom, précision]
export const hub = (items) => `<div class="hub">${items.map(([href, ic, tone, name, sub]) => `<a href="#/${href}"><span class="thumb ${tone}">${icon(ic)}</span><span class="grow"><span class="nm">${name}</span>${sub ? `<span class="subtle">${sub}</span>` : ''}</span></a>`).join('')}</div>`;
// Chiffres clés, posés sur le fond : [valeur, unité, libellé]
export const kpis = (rows) => `<div class="kpis">${rows.map(([v, u, l]) => `<div><b class="num">${v}${u ? `<small> ${u}</small>` : ''}</b><span>${l}</span></div>`).join('')}</div>`;

export const topbar = ({ back, backBtn } = {}) => `<div class="topbar">
  ${back ? `<a class="tb" href="#/${back}" aria-label="Retour">${icon('left')}</a>`
    : backBtn ? `<button class="tb" data-a="__back" data-fallback="${backBtn}" aria-label="Retour">${icon('left')}</button>`
    : `<a class="wordmark" href="#/accueil">${mark()}${wordmark()}</a>`}
  <span class="grow"></span>
  <a class="tb tb-find" href="#/recherche" aria-label="Rechercher dans l’app">${icon('search')}</a>
  <button class="tb tb-coach" data-a="__coach">${icon('chat')}<span>Coach</span></button>
  <a class="tb tb-me" href="#/reglages" aria-label="Profil et réglages">${bust()}</a>
</div>`;

// Ligne d'horizon : le papier monte en vague douce, un trait clair la précède.
export const edge = '<svg class="ban-edge" viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 12C200 -4 380 6 600 20S980 34 1200 8"/><path class="w2" d="M0 49V28C200 12 380 20 600 34S980 46 1200 24V49Z"/></svg>';

// tone : peach | sage | butter | dusk | plain
export function banner({ tone = 'plain', over = '', title, sub = '', art = '', extra = '', back, backBtn, cls = '' }) {
  return `<header class="ban ban-${tone} ${art ? 'has-art' : ''} ${cls}">
    ${tone === 'plain' || art ? '' : '<div class="ban-sky" aria-hidden="true"><i class="ban-sun"></i></div>'}${topbar({ back, backBtn })}
    <div class="ban-in"><div class="ban-txt">${over ? `<p class="over">${over}</p>` : ''}<h1>${title}</h1>${sub ? `<p class="ban-sub">${sub}</p>` : ''}${extra}</div>
    ${art ? `<div class="ban-art" aria-hidden="true"><span class="ba"><i class="ban-sun"></i>${art}</span></div>` : ''}</div>
    ${tone === 'plain' ? '' : edge}
  </header>`;
}
export const page = (ban, body, cls = '') => `${ban}<div class="wrap ${cls}">${body}</div>`;
export const sec = (title, body, { link = '', cls = '' } = {}) => `<section class="sec ${cls}">${title ? `<div class="sec-h"><h2>${title}</h2>${link}</div>` : ''}${body}</section>`;
