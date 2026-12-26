// Marque TATAKAE (戦え) : nom affiché, symbole, logotype. Tout le dessin de la marque est ici.
// Les identifiants internes « elan » (base de données, format de sauvegarde) ne doivent
// JAMAIS changer : les données déjà saisies y sont rattachées.
export const APP_NAME = 'TATAKAE';
export const APP_JA = '戦え';

// Symbole : le soleil se couche derrière une vague ; ses reflets sont des traits de pinceau
// 一 (« un »), comme dans 一歩, « un pas ». Pas de rayons, jamais (drapeau militaire).
// Le tracé vient de scripts/marque.py (js/core/brand-paths.js) : il se règle là-bas.
import { SUN, REFLECT, WORD } from './brand-paths.js';
export { REFLECT };
let n = 0; // chaque dessin a son propre dégradé : un symbole masqué ne doit pas éteindre les autres
export const mark = (cls = '') => { const g = `mk${++n}`; return `<svg class="mark ${cls}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop class="mk-a" offset="0"/><stop class="mk-b" offset="1"/></linearGradient></defs><path fill="url(#${g})" d="${SUN}"/><path class="mk-r" d="${REFLECT[0]}"/><path class="mk-r" d="${REFLECT[1]}"/></svg>`; };

// Logotype dessiné pour l'app : le A central abrite le soleil entre deux versants.
export const wordmark = (cls = '') => `<svg class="wm ${cls}" viewBox="0 0 ${WORD.w} 100" role="img" aria-label="${APP_NAME}"><path d="${WORD.d}"/><path class="wm-sun" d="${WORD.sun}"/></svg>`;
