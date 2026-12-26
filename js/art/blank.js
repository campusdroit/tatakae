// États vides : une petite scène au trait, un message court, une action si elle est utile.
// Même langage que la marque : le soleil sur son horizon, un reflet au pinceau, et un seul objet.
import { icon } from '../core/icons.js';

const LINE = '<path class="bi bt" d="M14 74C36 68 54 68 80 72S124 78 146 70"/><path class="br" d="M52 84C68 81.600 92 82.800 108 80.200Q112 82 108 84.200C92 86 70 85.800 54 87.600Q49 86 52 84Z"/>';
const sun = (x, y, r) => `<circle class="bg" cx="${x}" cy="${y}" r="${r + 13}"/><circle class="bs" cx="${x}" cy="${y}" r="${r}"/>`;
const behind = (s) => `<g clip-path="url(#CLIP)">${s}</g>`; // le soleil passe derrière l'horizon
const ART = {
  // le soleil se lève : rien n'a encore commencé
  soleil: behind(sun(80, 62, 27)) + LINE,
  // un bol qui fume
  bol: behind(sun(106, 56, 19)) + LINE + '<path class="bf" d="M44 50H92C92 65 82 73 68 73S44 65 44 50Z"/><path class="bv" d="M46 57C60 61 76 53 90.500 58C88 67 79 73 68 73S48 67 46 57Z"/><path class="bi" d="M42 50H94M44 50C44 65 54 73 68 73S92 65 92 50M58 78H78"/><path class="bi" d="M61 41C57 36 65 33 61 27M75 41C71 36 79 33 75 27"/>',
  // des pierres empilées, posées une à une : séances, repères, mesures
  pierres: behind(sun(104, 54, 20)) + LINE + '<path class="bf" d="M38 73C36 63 48 60 62 60S90 63 88 73Z"/><path class="br2" d="M46 60C45 50 54 48 63 48S81 51 80 60Z"/><path class="bf" d="M53 48C52 40 58 38 64 38S74 41 73 48Z"/><path class="bi" d="M38 73C36 63 48 60 62 60S90 63 88 73M46 60C45 50 54 48 63 48S81 51 80 60M53 48C52 40 58 38 64 38S74 41 73 48"/>',
  // un sentier vers le soleil
  sentier: behind(sun(92, 50, 22)) + '<path class="bf" d="M14 74C36 60 54 60 80 66S124 74 146 62V92H14Z" opacity=".9"/><path class="bi" d="M14 74C36 60 54 60 80 66S124 74 146 62"/><path class="bi bt" d="M88 68C74 74 104 78 84 84S62 90 58 95" stroke-dasharray="1 6.500"/>',
  // une courbe qui part du soleil
  courbe: behind(sun(120, 38, 14)) + '<path class="br" d="M26 86C60 83 100 84.500 132 82Q137 84 132 86.500C100 88 60 88 28 90Q22 88 26 86Z"/><path class="bi" d="M28 74C46 74 48 58 64 58S86 64 94 54"/><path class="bi bt" d="M99 50 108 44" stroke-dasharray="1 6"/><circle class="bf bi" cx="28" cy="74" r="3.600"/><circle class="bf bi" cx="64" cy="58" r="3.600"/>',
  // un carnet ouvert
  carnet: behind(sun(80, 42, 22)) + '<path class="bf" d="M80 52C68 45 52 45 36 48V80C52 77 68 77 80 84C92 77 108 77 124 80V48C108 45 92 45 80 52Z"/><path class="bi" d="M80 52C68 45 52 45 36 48V80C52 77 68 77 80 84C92 77 108 77 124 80V48C108 45 92 45 80 52ZM80 52V84"/><path class="bi bt" d="M47 58C55 57 62 58 69 60M47 67C53 66 58 66.500 63 68M91 60C98 58 105 57 113 58"/>',
  // un cadre photo devant l'horizon
  cadre: '<rect class="bf" x="44" y="24" width="72" height="62" rx="9"/><g clip-path="url(#CLIP2)"><circle class="bg" cx="80" cy="60" r="29"/><circle class="bs" cx="80" cy="60" r="17"/><path class="bv" d="M44 62C58 57 68 57 82 61S106 65 116 59V86H44Z"/></g><rect class="bi" x="44" y="24" width="72" height="62" rx="9"/><path class="bi bt" d="M45 62C58 57 68 57 82 61S106 65 115 59"/>',
  // un panier
  panier: behind(sun(80, 46, 24)) + LINE + '<path class="bf" d="M46 50H114L107 74H53Z"/><path class="bi" d="M42 50H118M46 50 53 74H107L114 50M60 50 70 34M100 50 90 34"/><path class="bi bt" d="M66 57 68 67M80 57V67M94 57 92 67"/>',
  // une loupe sur l'horizon : recherche sans résultat
  loupe: '<circle class="bf" cx="74" cy="50" r="27"/><g clip-path="url(#CLIP3)"><circle class="bs" cx="74" cy="54" r="15"/><path class="bv" d="M44 56C56 51 66 52 76 56S94 58 104 53V80H44Z"/></g><path class="bi" d="M94 70 110 86"/><circle class="bi" cx="74" cy="50" r="27"/><path class="br" d="M26 88C40 86 58 87 72 84.500Q76 86.500 72 88.500C58 90 42 90 28 91.500Q23 90 26 88Z"/>',
};
let n = 0;
export function blank(name = 'soleil') {
  const k = `bl${++n}`; const body = (ART[name] || ART.soleil).replaceAll('class="bs"', `class="bs" fill="url(#${k})"`).replaceAll('CLIP3', `${k}m`).replaceAll('CLIP2', `${k}f`).replaceAll('CLIP', `${k}c`);
  return `<svg class="bl" viewBox="10 8 140 90" aria-hidden="true"><defs><linearGradient id="${k}" x1="0" x2="0" y1="0" y2="1"><stop class="mk-a" offset="0"/><stop class="mk-b" offset="1"/></linearGradient>
    <clipPath id="${k}c"><path d="M0 0H160V69C140 77 124 77 80 72S36 68 0 78Z"/></clipPath><clipPath id="${k}f"><rect x="44" y="24" width="72" height="62" rx="9"/></clipPath><clipPath id="${k}m"><circle cx="74" cy="50" r="27"/></clipPath></defs>${body}</svg>`;
}
// `link` : [adresse, texte, icône] ; `row` : version basse, image à gauche, pour une petite carte. Le texte arrive déjà échappé.
export const empty = (text, { art = 'soleil', title = '', link = null, row = false } = {}) => `<div class="blank ${row ? 'row-b' : ''}">${blank(art)}<div>${title ? `<b>${title}</b>` : ''}<p>${text}</p>${link ? `<a class="btn secondary small" href="#/${link[0]}">${link[2] ? icon(link[2]) : ''} ${link[1]}</a>` : ''}</div></div>`;
