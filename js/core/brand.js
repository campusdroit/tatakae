// Marque TATAKAE (戦え) : nom affiché, symbole, logotype. Tout le dessin de la marque est ici.
// Les identifiants internes « elan » (base de données, format de sauvegarde) ne doivent
// JAMAIS changer : les données déjà saisies y sont rattachées.
export const APP_NAME = 'TATAKAE';
export const APP_JA = '戦え';

// Symbole : le soleil se couche derrière une vague ; ses reflets sont des traits de pinceau
// 一 (« un »), comme dans 一歩, « un pas ». Pas de rayons, jamais (drapeau militaire).
const SUN = 'M20.1 62A36 36 0 1 1 83.2 56C73 62 61 64.500 50 60.500S30 56.500 20.1 62Z';
export const REFLECT = ['M20.0 72.6C38.6 69.4 63.4 71.4 76.4 68.2Q86.8 72.6 81.2 76.0C63.4 76.6 38.6 77.0 22.4 79.0Q16.0 75.8 20.0 72.6Z', 'M37.0 86.9C46.9 84.1 60.1 85.8 65.1 83.0Q74.2 86.9 69.3 89.8C60.1 90.4 46.9 90.8 39.1 92.5Q33.5 89.7 37.0 86.9Z'];
export const mark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${SUN}"/><path d="${REFLECT[0]}"/><path d="${REFLECT[1]}"/></svg>`;

// Logotype dessiné pour l'app : le A central abrite le soleil entre deux versants.
export const wordmark = (cls = '') => `<svg class="wm ${cls}" viewBox="0 0 564 100" role="img" aria-label="${APP_NAME}"><path d="M0.0 -2.0V13.0Q37.0 7.0 74.0 13.0V-2.0Q37.0 4.0 0.0 -2.0ZM30.0 3.0Q32.2 51.5 27.5 100.0H46.5Q41.8 51.5 44.0 3.0ZM105.5 0.0Q91.2 50.0 70.0 100.0H84.0Q95.8 50.0 114.5 0.0ZM106.5 0.0Q124.5 50.0 138.5 100.0H159.5Q138.5 50.0 121.5 0.0ZM86.0 64.5V71.5Q112.0 71.5 138.0 71.5V64.5Q112.0 64.5 86.0 64.5ZM148.0 -2.0V13.0Q185.0 7.0 222.0 13.0V-2.0Q185.0 4.0 148.0 -2.0ZM178.0 3.0Q180.2 51.5 175.5 100.0H194.5Q189.8 51.5 192.0 3.0ZM253.5 0.0Q239.2 50.0 218.0 100.0H232.0Q243.8 50.0 262.5 0.0ZM254.5 0.0Q272.5 50.0 286.5 100.0H307.5Q286.5 50.0 269.5 0.0ZM234.0 67.5V74.5Q260.0 74.5 286.0 74.5V67.5Q260.0 67.5 234.0 67.5ZM319.5 0.0Q324.5 50.0 319.5 100.0H338.5Q333.5 50.0 338.5 0.0ZM376.0 0.0Q358.8 28.0 334.5 56.0H343.5Q364.2 28.0 392.0 0.0ZM344.5 42.0Q363.8 71.0 380.0 100.0H402.0Q378.2 71.0 357.5 42.0ZM438.5 0.0Q424.2 50.0 403.0 100.0H417.0Q428.8 50.0 447.5 0.0ZM439.5 0.0Q457.5 50.0 471.5 100.0H492.5Q471.5 50.0 454.5 0.0ZM419.0 64.5V71.5Q445.0 71.5 471.0 71.5V64.5Q445.0 64.5 419.0 64.5ZM505.5 0.0Q510.5 50.0 505.5 100.0H524.5Q519.5 50.0 524.5 0.0ZM513.0 0.0V11.0Q536.0 8.0 559.0 13.0V-2.0Q536.0 3.0 513.0 0.0ZM513.0 44.5V53.5Q532.0 51.5 551.0 55.5V42.5Q532.0 46.5 513.0 44.5ZM513.0 89.0V100.0Q538.0 96.8 563.0 102.5V86.5Q538.0 92.2 513.0 89.0Z"/><path class="wm-sun" d="M250.0 66a11.500 11.500 0 0 1 23 0Z"/></svg>`;
