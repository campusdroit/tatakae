// Scènes de TATAKAE : horizon qui suit l'heure, soleil des étapes, sceaux.
// Chaque surface s'éclaircit vers sa crête, comme un émail ; les couleurs viennent des variables CSS (clair / sombre).

import { REFLECT } from '../core/brand.js';

export function moment(d = new Date()) {
  const h = d.getHours();
  return h >= 5 && h < 11 ? 'matin' : h >= 11 && h < 17 ? 'jour' : h >= 17 && h < 21 ? 'soir' : 'nuit';
}

// L'horizon : un grand soleil toujours présent (lever à gauche, coucher à droite, lune pleine la
// nuit), une crête, la mer, ses reflets au pinceau. La dernière vague a la couleur de la page.
export function landscape(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  const night = moment(d) === 'nuit';
  const t = Math.max(0, Math.min(1, night ? ((h + 24 - 21) % 24) / 8 : (h - 5) / 16));
  const y = 50 + Math.sin(t * Math.PI) * 32;
  return `<div class="land" style="--t:${t.toFixed(3)}" aria-hidden="true">
    <i class="l-astre" style="bottom:${y.toFixed(0)}px"></i>
    <svg class="l-sea" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="lh1" x1="0" x2="0" y1="0" y2="1"><stop class="lg1" offset="0"/><stop class="lg2" offset="1"/></linearGradient><linearGradient id="lh2" x1="0" x2="0" y1="0" y2="1"><stop class="lg3" offset="0"/><stop class="lg4" offset="1"/></linearGradient></defs>
      <path class="h1" fill="url(#lh1)" d="M0 220V112C110 104 190 88 300 92S470 116 600 114 800 82 930 84 1110 108 1200 100V220Z"/>
      <path class="l-line a" d="M0 112C110 104 190 88 300 92S470 116 600 114 800 82 930 84 1110 108 1200 100"/>
      <path class="h2" fill="url(#lh2)" d="M0 220V128C180 118 330 122 520 130S900 134 1200 122V220Z"/>
      <path class="l-line" d="M0 128C180 118 330 122 520 130S900 134 1200 122"/>
    </svg>
    <svg class="l-refl" viewBox="0 66 100 34"><path d="${REFLECT[0]}"/><path d="${REFLECT[1]}"/></svg>
    <svg class="l-shore" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice">
      <defs><linearGradient id="lh3" x1="0" x2="0" y1="0" y2="1"><stop class="lg5" offset="0"/><stop class="lg6" offset="1"/></linearGradient></defs><path class="h3" fill="url(#lh3)" d="M0 220V182C150 158 330 162 520 176S840 190 1000 172 1140 160 1200 166V220Z"/>
      <path class="l-line b" d="M0 182C150 158 330 162 520 176S840 190 1000 172 1140 160 1200 166"/>
      <path class="h4" d="M0 220V200C190 184 360 184 600 194S1010 206 1200 188V220Z"/>
    </svg></div>`;
}

// Page d'arrivée : le même soleil au couchant. Le ciel et la mer sont deux morceaux, pour que l'horizon
// se pose toujours juste au-dessus des boutons, quelle que soit la hauteur de l'écran.
export const duskSky = () => '<i class="dk-sun" aria-hidden="true"></i>';
export const duskSea = () => `<div class="dk-sea" aria-hidden="true"><svg class="dk-w" viewBox="0 0 1200 140" preserveAspectRatio="none">
  <path class="w1" d="M0 140V52C150 26 330 24 540 44S930 74 1200 34V140Z"/><path class="wl" d="M0 52C150 26 330 24 540 44S930 74 1200 34"/>
  <path class="w2" d="M0 140V72C210 88 380 60 610 64S980 96 1200 70V140Z"/>
  <path class="w3" d="M0 140V112C240 92 420 118 660 108S1010 88 1200 106V140Z"/></svg>
  <svg class="dk-r" viewBox="0 66 100 34"><path d="${REFLECT[0]}"/><path d="${REFLECT[1]}"/></svg></div>`;

// ---------- Les 7 étapes : un soleil qui se lève. Il ne redescend jamais. ----------
let gid = 0;
export function rise(level = 0, cls = '') {
  const g = `rs${++gid}`;
  const y = [132, 118, 104, 92, 80, 70, 60][level]; const r = 30 + level * 3;
  const w = [62, 46, 30];
  return `<svg class="rise ${cls}" viewBox="0 0 160 200" aria-hidden="true">
    <defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop class="rs-a" offset="0"/><stop class="rs-b" offset="1"/></linearGradient></defs><clipPath id="${g}c"><path d="M0 0H160V118C130 128 108 122 80 116S30 110 0 120Z"/></clipPath>
    <g clip-path="url(#${g}c)"><circle class="r-halo" cx="80" cy="${y}" r="${r + 18}"/>${level > 5 ? `<circle class="r-ring" cx="80" cy="${y}" r="${r + 9}"/>` : ''}<circle class="r-sun" fill="url(#${g})" cx="80" cy="${y}" r="${r}"/></g>
    <path class="r-line" d="M6 119C32 110 52 110 80 116S130 128 154 119"/>
    ${w.map((k, i) => `<path class="r-ref ${level >= i * 2 + 1 ? '' : 'off'}" transform="translate(${80 - k} ${136 + i * 17}) scale(${(k * 2 / 62).toFixed(3)} 1) translate(-20 -75)" d="${REFLECT[0]}"/>`).join('')}</svg>`;
}

// ---------- Sceau (hanko) : une empreinte à l'encre, légèrement irrégulière ----------
export function medal(inner, i = 0) {
  return `<span class="medal m${i % 4}"><svg viewBox="0 0 64 64" aria-hidden="true" style="transform:rotate(${(i * 67) % 360}deg)"><path d="M32 3C41 2.500 50 7 55.500 14.500S62 31 60.500 39 51 55.500 43 59 25 62 17 57.500 4.500 45 3.500 36 6 18 13 11 23.500 3.500 32 3Z"/><circle class="in" cx="32" cy="32" r="24"/></svg>${inner}</span>`;
}

export const glass = (full) => `<svg class="gl ${full ? 'full' : ''}" viewBox="0 0 26 34" aria-hidden="true"><defs><linearGradient id="glw${++gid}" x1="0" x2="0" y1="0" y2="1"><stop class="gw-a" offset="0"/><stop class="gw-b" offset="1"/></linearGradient></defs><path class="gl-w" fill="url(#glw${gid})" d="M4.6 13h16.8l-1.7 15.4a2.5 2.5 0 0 1-2.5 2.1H8.8a2.5 2.5 0 0 1-2.5-2.1Z"/><path class="gl-o" d="M3 3.5h20l-2.6 25a3 3 0 0 1-3 2.6H8.600a3 3 0 0 1-3-2.600Z"/></svg>`;
