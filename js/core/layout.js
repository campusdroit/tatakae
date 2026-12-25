// Structure commune : barre du haut + bandeau coloré propre à chaque espace.
import { mark, wordmark } from './brand.js';
import { bust } from '../art/figure.js';
import { icon } from './icons.js';

export const topbar = ({ back, backBtn } = {}) => `<div class="topbar">
  ${back ? `<a class="tb" href="#/${back}" aria-label="Retour">${icon('left')}</a>`
    : backBtn ? `<button class="tb" data-a="__back" data-fallback="${backBtn}" aria-label="Retour">${icon('left')}</button>`
    : `<a class="wordmark" href="#/accueil">${mark()}${wordmark()}</a>`}
  <span class="grow"></span>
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
