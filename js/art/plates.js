// Assiettes illustrées, vues de dessus, composées à partir de la recette.
// Même langage pour toutes : un contenant, un fond, des ingrédients posés.
import { seeded } from '../core/dates.js';
import { PHOTOS } from '../data/photos.js';

const C = { cream: '#FBF3DF', pasta: '#F2D795', red: '#D9553D', redL: '#EB8468', green: '#6F8F56', greenD: '#48683F', greenL: '#B9CB8E', yolk: '#F0A93B', brown: '#A9683F', brownD: '#5B3527', berry: '#A33A50', orange: '#E88B42', white: '#FFFCF3', oat: '#DDBB86', plum: '#5C3B4B', rice: '#FAF1DA' };
const el = (x, y, rx, ry, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`;
const st = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

// Chaque motif est dessiné autour de (0,0) ; r = encombrement
const M = {
  penne: [6, () => `<rect x="-8" y="-3" width="16" height="6" rx="1.6" fill="${C.pasta}"/>${st('M-6 0H6', '#D9B565', 1)}`],
  gnocchi: [6, () => el(0, 0, 7, 5, '#F0CF8E') + st('M-3-2.6V2.6M0-3V3M3-2.6V2.6', '#CF9C4F', 1)],
  rice: [2.6, () => st('M-2 0H2', '#E9D9AE', 2.2)],
  egg: [13, () => `<path d="M-13 1C-14-8-6-12 1-11s13 4 12 11S5 12-2 11-12 8-13 1Z" fill="${C.white}"/>${el(0, 0, 5.2, 5.2, C.yolk)}`],
  scramble: [7, () => `<path d="M-7 1c0-5 4-7 7-5s7 0 6 5-5 5-7 3-6 1-6-3Z" fill="#F6CE6B"/>`],
  tomato: [6, () => el(0, 0, 6.5, 6.5, C.red) + el(0, 0, 4.6, 4.6, C.redL) + st('M0-3.6V3.6M-3.2-1.8 3.2 1.8M-3.2 1.8 3.2-1.8', C.red, 1.2)],
  cherry: [4.6, () => el(0, 0, 4.8, 4.8, C.red) + el(-1.4, -1.5, 1.2, 1.2, '#F3AF96')],
  leaf: [6, () => `<path d="M-8 0C-4-6 4-6 8 0 4 6-4 6-8 0Z" fill="${C.green}"/>${st('M-6 0H6', C.greenL, .9)}`],
  spinach: [6, () => `<path d="M-7 2C-7-5 0-7 6-3 7 3 1 7-7 2Z" fill="${C.greenD}"/>${st('M-5 1.6 3-1.6', C.green, 1)}`],
  zucchini: [6, () => el(0, 0, 6.6, 6.6, C.greenD) + el(0, 0, 5.2, 5.2, '#DCE5B4') + el(0, 0, 2, 2, C.greenL)],
  cucumber: [5, () => el(0, 0, 5.6, 5.6, C.green) + el(0, 0, 4.4, 4.4, '#EAF0CF')],
  banana: [5, () => el(0, 0, 5.8, 5.8, '#EBCB74') + el(0, 0, 4.8, 4.8, '#FBEFC0') + el(0, 0, .9, .9, C.brown)],
  berry: [4, () => el(0, 0, 4.4, 4.4, C.berry) + el(-1.3, -1.4, 1, 1, '#D98693')],
  blue: [3.6, () => el(0, 0, 3.8, 3.8, C.plum) + el(-1, -1, .9, .9, '#A98CA0')],
  choc: [5, () => `<rect x="-5" y="-5" width="10" height="10" rx="1.4" fill="${C.brownD}"/>${st('M-2.5-2.5H2.5', '#8A5A45', 1)}`],
  chickpea: [3.8, () => el(0, 0, 4.2, 4, '#E5B763') + st('M-1-2.4Q1-1 0 .6', '#BC8937', 1)],
  bean: [4, () => `<path d="M-5 1C-5-4 5-4 5 1 4 5 1 1 0 1S-4 5-5 1Z" fill="#8E3B34"/>`],
  white: [4, () => `<path d="M-5 1C-5-4 5-4 5 1 4 5 1 1 0 1S-4 5-5 1Z" fill="#F7EBCB"/>`],
  corn: [2.4, () => el(0, 0, 2.6, 2.4, '#F2BE45')],
  mushroom: [6, () => `<path d="M-7 0C-7-8 7-8 7 0 7 2 3 2 2.4 2V6.4h-4.8V2C-3 2-7 2-7 0Z" fill="#E6D3B8"/>${st('M-4-1H4', '#A98662', 1.2)}`],
  broccoli: [6.5, () => el(-3.6, -1, 4.2, 4.2, C.green) + el(3.4, -1.4, 4.2, 4.2, C.greenD) + el(0, -4, 4.2, 4.2, C.green) + st('M0 1V6', C.greenL, 3)],
  mozza: [6, () => `<path d="M-7 0c0-5 5-7 9-5s6 6 1 9-10 1-10-4Z" fill="${C.white}"/>`],
  meat: [7, () => `<path d="M-9 1C-8-5 2-6 8-3 11 1 6 5 0 5S-9 6-9 1Z" fill="#D49A62"/>${st('M-4-1 -2 3M1-2 3 2', C.brown, 1.4)}`],
  ham: [7, () => `<path d="M-8 1C-8-6 6-7 8-1S2 7-3 6-8 5-8 1Z" fill="#EDA796"/>${st('M-4 1Q0-3 4 0', '#F8D3C6', 1.4)}`],
  olive: [3.4, () => el(0, 0, 3.8, 3.8, '#4B4A33') + el(0, 0, 1.4, 1.4, '#C7B982')],
  oat: [3, () => el(0, 0, 3.6, 2.4, C.oat) + st('M-2 0H2', '#B88E55', .7)],
  almond: [4.4, () => `<path d="M-6 0C-3-4 3-4 6 0 3 4-3 4-6 0Z" fill="${C.brown}"/>${st('M-3 0H3', '#D7A273', .8)}`],
  carrot: [4, () => el(0, 0, 4.6, 4.6, C.orange) + el(0, 0, 2, 2, '#F6B77C')],
  pepper: [6, () => st('M-6 2Q0-6 6 2', C.red, 3.4)],
  peppery: [6, () => st('M-6 2Q0-6 6 2', C.yolk, 3.4)],
  greenbean: [7, () => st('M-9 1Q0-3 9 1', C.green, 3)],
  pear: [7, () => `<path d="M-8 1C-8-6-1-5 3-4S9-1 8 2 2 7-3 7-8 5-8 1Z" fill="#F6EDC4"/>${st('M-8 1C-8-6-1-5 3-4S9-1 8 2', C.greenL, 1.8)}`],
  citrus: [8, () => el(0, 0, 8.4, 8.4, '#E98A3A') + el(0, 0, 6.8, 6.8, '#F6B24F') + st('M0-5.4V5.4M-4.8-2.7 4.8 2.7M-4.8 2.7 4.8-2.7', '#FBE0A8', 1)],
  clem: [17, () => el(0, 0, 18, 16.5, '#E98A3A') + el(-5, -6, 4, 2.4, '#F6B77C') + el(1, -2, 1.6, 1.2, '#8A5A2C') + `<path d="M2-3C5-10 12-10 15-7 12-2 6-1 2-3Z" fill="${C.green}"/>`],
  peach: [7, () => `<path d="M-8-3C-3-8 3-8 8-3 6 5-6 5-8-3Z" fill="#F6B77C"/>${st('M-8-3C-3-8 3-8 8-3', C.red, 1.8)}`],
  straw: [6, () => `<path d="M-6-4C-2-8 2-8 6-4 6 2 2 7 0 8-2 7-6 2-6-4Z" fill="${C.red}"/>${st('M-3-1V0M0 2V3M3-1V0M0-3V-2', '#F9D9A8', 1.2)}`],
  swirl: [9, () => st('M-9 0Q-4-6 0 0T9 0', '#E9A94A', 2)],
  hambit: [8, () => `<path d="M-9 1C-9-7-2-6 1-3S9-6 9 1 3 7-1 4-9 8-9 1Z" fill="#D9776A"/>${st('M-6 1Q-1-3 5 1', '#F3C9BC', 1.6)}`],
  slab: [11, () => el(0, 0, 11.5, 11.5, C.red) + el(0, 0, 9, 9, C.redL) + st('M0-6V6M-5.4-3 5.4 3M-5.4 3 5.4-3', C.red, 1.6)],
  round: [11, () => el(0, 0, 10.6, 10.2, C.white) + st('M-6-3Q0-7 6-3', '#E9E0CB', 1.4)],
  apple: [6, () => `<path d="M-7-3C-3-7 3-7 7-3 6 5-6 5-7-3Z" fill="#FBEFC6"/>${st('M-7-3C-3-7 3-7 7-3', C.red, 2)}`],
  potato: [6, () => el(0, 0, 7, 6, '#F3D88F') + el(0, 0, 5, 4, '#F9E7B3')],
  herb: [2.2, () => el(0, 0, 2.4, 1.3, C.greenD)],
  parm: [2, () => st('M-1.6 0H1.6', '#FFF6D8', 1.6)],
  bacon: [6, () => `<rect x="-7" y="-3" width="14" height="6" rx="1.6" fill="#C9614F"/>${st('M-5-.6H5', '#F6CBB6', 1.6)}`],
  cheese: [6, () => `<path d="M-6-5 7-4 5 6-7 4Z" fill="#F1AE3C"/>`],
  chip: [3, () => `<rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx="1.3" fill="${C.brownD}"/>`],
  seed: [2.4, () => el(0, 0, 2.6, 1.5, '#FBEFC6')],
  wedge: [8, () => `<path d="M-11 3C-8-6 8-6 11 3 5 7-5 7-11 3Z" fill="#E6A94B"/>${st('M-8 2Q0-3 8 2', '#F7D88C', 2)}`],
  nugget: [9, () => `<path d="M-10 1C-10-8-1-10 6-7S12 5 6 8-10 9-10 1Z" fill="#D08C3F"/>${st('M-5-1 -3 1M1-4 3-2M3 3 5 4', '#EDBE74', 1.6)}`],
  half: [15, () => `<circle r="16" fill="${C.red}"/><circle r="13.4" fill="#F6DDA4"/><circle r="4.6" fill="#B06A38"/>${st('M-2-1 2 1', C.brownD, 1.6)}`],
  ball: [11, () => el(0, 0, 11, 11, C.brownD) + el(-3, -4, 2, 1.2, C.oat) + el(4, 1, 2, 1.2, C.oat) + el(-2, 5, 2, 1.2, C.oat)],
  noodle: [7.5, () => st('M-9-3Q-3-9 3-4T10-3M-9 1Q-3-5 3 0T10 1M-9 5Q-3-1 3 4T10 5', '#F5DFA6', 2)],
  udon: [8, () => st('M-10-2Q-3-9 3-2T11 0M-9 4Q-2-2 4 4T11 6', '#FFF6DF', 3.8)],
  halfegg: [9, () => el(0, 0, 10, 8, C.white) + el(0, 0, 5, 4.4, C.yolk) + el(-1.2, -1.2, 1.4, 1, '#F8CB73')],
  tofu: [6, () => `<rect x="-6.5" y="-5.5" width="13" height="11" rx="2" fill="#FFFAEB"/>${st('M-4.5 5.5H6.5V-3.5', '#E6D6AE', 1.4)}`],
  nori: [9, () => `<rect x="-9" y="-6" width="18" height="12" rx="1.2" fill="#2E4035"/>${st('M-6-2H6M-6 2H6', '#45594C', .9)}`],
  cabbage: [6, () => `<path d="M-8 1Q-6-6-1-4 3-8 8-2 7 5 1 4-5 7-8 1Z" fill="#D9E3A6"/>${st('M-5 1Q0-3 5 0', '#F3F6D6', 1.4)}`],
  onion: [6, () => st('M-6 3Q0-7 6 3', '#F8EDD2', 2.4) + st('M-3 4Q0-2 3 4', '#EAD9B3', 1.6)],
  lemon: [8, () => el(0, 0, 8, 8, '#F0C23E') + el(0, 0, 6.2, 6.2, '#FBEBA5') + st('M0-5V5M-4.5-2.5 4.5 2.5M-4.5 2.5 4.5-2.5', '#F0C23E', 1)],
  fish: [14, () => `<path d="M-16 0C-12-9 6-10 16-3 17 4 4 9-6 8-13 7-17 4-16 0Z" fill="${C.white}"/>${st('M-9-3 -5 5M-1-5 3 5M8-4 10 3', '#E4D5B4', 1.4)}`],
  salmon: [14, () => `<path d="M-16 0C-12-9 6-10 16-3 17 4 4 9-6 8-13 7-17 4-16 0Z" fill="#EE9A78"/>${st('M-9-3 -5 5M-1-5 3 5M8-4 10 3', '#F9CDB6', 1.6)}`],
  sardine: [9, () => `<path d="M-11 0C-6-5 5-5 9 0L13-4V4L9 0C5 5-6 5-11 0Z" fill="#8FA3A3"/>${st('M-7 0H6', '#C9D5D2', 1.4)}`],
  patty: [12, () => el(0, 0, 13, 12, '#B97C36') + el(0, 0, 11, 10, '#E2AE55') + st('M-6-3 -2-5M2 4 6 2', C.green, 2) + st('M-5 4 -1 5M2-4 6-5', C.orange, 2)],
  croquette: [11, () => `<rect x="-14" y="-7" width="28" height="14" rx="7" fill="#C9822F"/><rect x="-12" y="-5.4" width="24" height="9" rx="4.5" fill="#E0A24B"/>${st('M-7-2 -5 0M1-3 3-1M7 0 9 1', '#F4D08D', 1.4)}`],
  stuffed: [14, () => el(0, 0, 16, 12, '#A9713B') + el(0, 0, 13.4, 9.6, '#F7DF98') + el(-3, -1, 4, 2.4, '#E9A94A') + el(5, 2, 3, 2, '#A98662')],
  sheet: [11, () => `<path d="M-13-7Q-8-10-4-7T5-7 13-7V7Q8 10 4 7T-5 7-13 7Z" fill="#F4DC9C"/>${st('M-10 0H10', '#DDB865', 1)}`],
  gyoza: [12, () => `<path d="M-15 5C-13-9 13-9 15 5 8 9-8 9-15 5Z" fill="#F3DDAE"/><path d="M-13 5.4C-6 9 6 9 13 5.4 8 2-8 2-13 5.4Z" fill="#C98645"/>${st('M-9-2 -7 1M-3-5 -2-1M3-5 2-1M9-2 7 1', '#D0AE6E', 1.5)}`],
  onigiri: [17, () => `<path d="M0-18C5-18 19 9 17 14S-15 18-17 14-5-18 0-18Z" fill="${C.white}"/><path d="M-7 2H7V16.4H-7Z" fill="#2E4035"/>${st('M-6-6H-4M3-9H5M9 4H11M-12 6H-10', '#E9D9AE', 1.6)}`],
};

// v : contenant · base : couleur du fond · i : [motif, nombre]
const D = {
  'bol-fb-banane': { v: 'bowl', base: C.white, i: [['banana', 7], ['oat', 16], ['almond', 3]] },
  'overnight-oats': { v: 'bowl', base: '#C79C74', i: [['banana', 6], ['oat', 14], ['choc', 2]] },
  'pancakes-banane': { v: 'pancakes', i: [['banana', 5], ['blue', 4]], r: 22 },
  'tartines-oeufs': { v: 'toast', i: [] },
  'pates-dinde-courgette': { v: 'plate', base: C.redL, i: [['penne', 15], ['zucchini', 6], ['meat', 4], ['parm', 10]] },
  'gnocchis-poeles': { v: 'pan', base: '#E9C98F', i: [['gnocchi', 13], ['spinach', 7], ['cherry', 5], ['mozza', 4]] },
  'riz-saute-oeufs': { v: 'bowl', base: C.rice, i: [['scramble', 6], ['greenbean', 3], ['carrot', 5], ['herb', 9], ['rice', 26]] },
  'pizza-tortilla': { v: 'pizza', i: [['mozza', 6], ['mushroom', 4], ['ham', 4], ['herb', 8]] },
  'wrap-dinde': { v: 'wrap', i: [] },
  'pates-thon-tomate': { v: 'bowl', base: C.red, i: [['penne', 14], ['olive', 6], ['spinach', 4], ['white', 4]] },
  'shakshuka': { v: 'pan', base: C.red, i: [['egg', 2], ['pepper', 5], ['herb', 10]] },
  'tortilla-espagnole': { v: 'pizza', base: '#F2C75E', crust: '#D99A3E', i: [['potato', 8], ['pepper', 5], ['herb', 7]] },
  'curry-pois-chiches': { v: 'half', base: '#E4A548', i: [['chickpea', 11], ['spinach', 5]] },
  'chili-dinde': { v: 'half', base: '#B5482F', i: [['bean', 10], ['corn', 10], ['pepper', 3]] },
  'minestrone': { v: 'bowl', base: '#E07E4A', i: [['halfegg', 1], ['white', 6], ['carrot', 5], ['zucchini', 4], ['penne', 4], ['parm', 9]] },
  'bowl-dinde-paprika': { v: 'half', base: '#F7EBCB', i: [['meat', 6], ['greenbean', 6]] },
  'salade-pates': { v: 'bowl', base: '#EAE6BE', i: [['penne', 11], ['cherry', 5], ['cucumber', 6], ['mozza', 4]] },
  'dhal-lentilles': { v: 'half', base: '#E68A3C', i: [['spinach', 3], ['herb', 12], ['corn', 10], ['spinach', 2]] },
  'pizza-maison': { v: 'pizza', i: [['mozza', 6], ['ham', 5], ['pepper', 5], ['herb', 8]] },
  'gratin-pates': { v: 'dish', base: '#F1C871', i: [['penne', 12], ['broccoli', 6], ['meat', 4]] },
  'risotto-champignons': { v: 'plate', base: '#F1E2BD', i: [['spinach', 3], ['mushroom', 7], ['meat', 3], ['herb', 8], ['rice', 24]] },
  'lentilles-carottes': { v: 'bowl', base: '#A98B52', i: [['egg', 1], ['carrot', 8], ['bean', 6], ['herb', 10]] },
  'riz-haricots-rouges': { v: 'bowl', base: C.redL, i: [['bean', 9], ['corn', 10], ['rice', 20], ['herb', 6]] },
  'pates-pois-chiches': { v: 'plate', base: '#F1DDAE', i: [['penne', 12], ['chickpea', 8], ['spinach', 6]] },
  'patates-fromage-blanc': { v: 'plate', base: '#FBF3DF', i: [['egg', 1], ['potato', 8], ['carrot', 5], ['herb', 10]] },
  'fb-fruits-rouges': { v: 'bowl', base: C.white, i: [['berry', 10], ['blue', 7], ['herb', 3]] },
  'banane-choco': { v: 'plate', base: '#F6E5C4', i: [['banana', 9], ['choc', 3], ['almond', 7]] },
  'energy-balls': { v: 'plate', base: '#EFD9B4', i: [['ball', 6], ['oat', 8]] },
  'mug-cake': { v: 'mug', base: '#6B402E', i: [['choc', 3], ['banana', 3]], r: 27 },
  'crumble-poele': { v: 'pan', base: '#E0A65C', i: [['apple', 7], ['oat', 20]] },
  'skyr-miel': { v: 'bowl', base: C.white, i: [['swirl', 4], ['almond', 7]] },
  'yaourt-compote': { v: 'mug', base: C.white, i: [['apple', 4], ['swirl', 2]], r: 27 },
  'yaourt-aux-fruits': { v: 'mug', base: '#F3C9CC', i: [['berry', 4], ['blue', 3]], r: 27 },
  'compote-simple': { v: 'bowl', base: '#F0D389', i: [['apple', 4], ['oat', 6]] },
  'carres-chocolat': { v: 'plate', base: '#F8EFD8', i: [['choc', 8]] },
  'pomme-chocolat': { v: 'plate', base: '#F8EFD8', i: [['apple', 7], ['choc', 4]] },
  'poire-yaourt': { v: 'bowl', base: C.white, i: [['pear', 7], ['swirl', 3]] },
  'banane-yaourt-choco': { v: 'bowl', base: C.white, i: [['banana', 7], ['chip', 9]] },
  'clementines': { v: 'plate', base: '#F8EFD8', i: [['clem', 2], ['leaf', 1]] },
  'orange-cannelle': { v: 'plate', base: '#FAF1DA', i: [['citrus', 7], ['oat', 5]] },
  'fb-peche': { v: 'bowl', base: C.white, i: [['peach', 8], ['swirl', 2]] },
  'fb-fraises': { v: 'bowl', base: C.white, i: [['straw', 9], ['herb', 2]] },
  'pomme-poelee': { v: 'bowl', base: C.white, i: [['apple', 9], ['swirl', 3], ['oat', 4]] },
  'banane-poelee': { v: 'pan', base: '#E8C27A', i: [['banana', 9], ['chip', 8]] },
  'compote-maison': { v: 'bowl', base: '#EBCB7E', i: [['pear', 4], ['apple', 4], ['oat', 5]] },
  'semoule-lait': { v: 'bowl', base: '#FBEFCB', i: [['swirl', 3], ['oat', 9], ['seed', 12]] },
  'mousse-yaourt-choco': { v: 'mug', base: '#8A5A41', i: [['chip', 6], ['mozza', 1]], r: 27 },
  'clafoutis-ramequin': { v: 'dish', base: '#F2CB74', i: [['apple', 9], ['parm', 10]] },
  'cafe-gaufre': { v: 'waffle' },
  'grande-salade-oeufs': { v: 'bowl', base: '#C4D49A', i: [['halfegg', 3], ['hambit', 3], ['mozza', 4], ['cherry', 4], ['leaf', 9]] },
  'tomate-mozza-repas': { v: 'plate', base: '#F8EFD8', i: [['slab', 5], ['round', 4], ['white', 5], ['leaf', 3]] },
  'cookies-chocolat': { v: 'cookies' },
  'cookie-mug': { v: 'mug', base: '#D9A05C', i: [['chip', 9]], r: 27 },
  'gateau-chocolat': { v: 'cake', base: '#6B402E', edge: '#4F2D22', i: [['seed', 18]] },
  'brownie': { v: 'dish', base: '#5F3829', i: [['almond', 9], ['chip', 8]] },
  'fondants-coulants': { v: 'ramekin', base: '#6B402E' },
  'banana-bread': { v: 'loaf', i: [] },
  'crepes': { v: 'crepes', i: [] },
  'pain-perdu': { v: 'loaf', base: '#E9B660', i: [] },
  'riz-au-lait': { v: 'bowl', base: '#FBF1D8', i: [['rice', 34], ['oat', 7]] },
  'pommes-four': { v: 'plate', base: '#EBC58A', i: [['half', 2], ['almond', 4]] },
  'chocolat-chaud': { v: 'mug', base: '#7A4A35', i: [['mozza', 2]], r: 27 },
  'burger-maison': { v: 'burger', i: [] },
  'croque-monsieur': { v: 'loaf', base: '#E8AE4F', i: [], ham: true },
  'mac-cheese': { v: 'bowl', base: '#F1B447', i: [['broccoli', 5], ['penne', 20], ['cheese', 3]] },
  'pates-carbonara': { v: 'plate', base: '#F4DFA6', i: [['broccoli', 5], ['penne', 14], ['bacon', 7], ['parm', 12]] },
  'pates-bolognaise': { v: 'plate', base: '#C4482F', i: [['penne', 13], ['carrot', 5], ['parm', 14], ['herb', 6]] },
  'poulet-croustillant': { v: 'plate', base: '#F6E5C4', i: [['carrot', 5], ['nugget', 7], ['leaf', 3]] },
  'potatoes-lardons': { v: 'dish', base: '#F0C265', i: [['greenbean', 5], ['wedge', 9], ['bacon', 5], ['herb', 6]] },
  'quesadillas': { v: 'crepes', base: '#EFD08C', i: [], cheese: true },
  'veloute-carotte': { v: 'bowl', base: '#E98A3A', i: [['mozza', 2], ['herb', 9], ['seed', 5]] },
  'mousse-cacao': { v: 'bowl', base: '#8A5A41', i: [['choc', 4], ['berry', 3], ['parm', 6]] },
  'pates-champignons-ricotta': { v: 'plate', base: '#F6EBD0', i: [['penne', 13], ['mushroom', 7], ['parm', 9], ['herb', 7]] },
  'gratin-courgettes-pdt': { v: 'dish', base: '#F2D07C', i: [['zucchini', 9], ['potato', 8], ['herb', 7]] },
  'omelette-legumes-fromage': { v: 'pizza', base: '#F6CE6B', crust: '#E3A94C', i: [['spinach', 7], ['mushroom', 5], ['parm', 10]] },
  'quiche-legumes': { v: 'pizza', base: '#F5DB92', crust: '#D99A4E', i: [['zucchini', 7], ['tomato', 5], ['herb', 8]] },
  'galettes-courgettes': { v: 'plate', base: '#F8EFD8', i: [['patty', 5], ['leaf', 3], ['cherry', 2]] },
  'pdt-farcies': { v: 'dish', base: '#EBC98A', i: [['stuffed', 5], ['herb', 8]] },
  'lasagnes-epinards-ricotta': { v: 'dish', base: '#D9553D', i: [['sheet', 6], ['spinach', 7], ['mozza', 4], ['herb', 5]] },
  'pates-tomate-mozzarella': { v: 'plate', base: '#D65F42', i: [['penne', 14], ['mozza', 5], ['leaf', 3]] },
  'couscous-legumes': { v: 'bowl', base: '#F0D79A', i: [['chickpea', 8], ['carrot', 6], ['zucchini', 5], ['rice', 26]] },
  'parmentier-lentilles': { v: 'dish', base: '#F3D283', i: [['bean', 6], ['carrot', 5], ['parm', 16], ['herb', 6]] },
  'haricots-blancs-gratines': { v: 'pan', base: '#D8623F', i: [['white', 13], ['carrot', 5], ['parm', 10], ['herb', 6]] },
  'croquettes-pdt': { v: 'plate', base: '#F8EFD8', i: [['croquette', 6], ['greenbean', 6]] },
  'ramen-miso': { v: 'bowl', base: '#D9A45A', i: [['halfegg', 2], ['noodle', 9], ['mushroom', 4], ['spinach', 4], ['nori', 1], ['carrot', 3]] },
  'ramen-poulet': { v: 'bowl', base: '#C98A4B', i: [['halfegg', 1], ['noodle', 9], ['meat', 4], ['spinach', 4], ['nori', 1], ['carrot', 3]] },
  'yaki-udon': { v: 'plate', base: '#E5BD7E', i: [['udon', 10], ['scramble', 4], ['cabbage', 5], ['carrot', 4], ['seed', 8]] },
  'yakisoba': { v: 'plate', base: '#C98A55', i: [['noodle', 11], ['bacon', 4], ['cabbage', 5], ['carrot', 4]] },
  'tamagodon': { v: 'bowl', base: C.rice, i: [['scramble', 10], ['onion', 5], ['spinach', 4], ['herb', 6]] },
  'oyakodon': { v: 'bowl', base: C.rice, i: [['spinach', 3], ['meat', 5], ['scramble', 7], ['onion', 4], ['herb', 7]] },
  'curry-japonais': { v: 'half', base: '#A9683F', i: [['spinach', 3], ['potato', 5], ['carrot', 6], ['halfegg', 1]] },
  'udon-curry': { v: 'bowl', base: '#B0713F', i: [['udon', 9], ['halfegg', 2], ['carrot', 4], ['spinach', 4]] },
  'okonomiyaki': { v: 'pizza', base: '#B9683C', crust: '#E2B46C', i: [['cabbage', 8], ['nori', 2], ['parm', 12], ['herb', 6]] },
  'soupe-miso-complete': { v: 'bowl', base: '#DDB06A', i: [['tofu', 7], ['carrot', 5], ['cabbage', 5], ['nori', 2]] },
  'gyozas-maison': { v: 'plate', base: '#F3E4C4', i: [['gyoza', 8], ['herb', 5]] },
  'onigiri-thon': { v: 'plate', base: '#F6EBD0', i: [['onigiri', 3], ['carrot', 6], ['seed', 6]] },
  'curry-rouge-coco': { v: 'half', base: '#E07A4B', i: [['tofu', 5], ['pepper', 4], ['zucchini', 4], ['herb', 5]] },
  'nouilles-cacahuete': { v: 'bowl', base: '#D8A566', i: [['noodle', 11], ['halfegg', 1], ['spinach', 5], ['seed', 9]] },
  'bibimbap': { v: 'bowl', base: C.rice, i: [['egg', 1], ['spinach', 5], ['carrot', 5], ['mushroom', 4], ['zucchini', 4], ['rice', 10]] },
  'maquereaux-pdt': { v: 'plate', base: '#F8EFD8', i: [['fish', 2], ['wedge', 6], ['carrot', 5], ['herb', 6]] },
  'pates-sardines': { v: 'plate', base: '#D9674A', i: [['penne', 12], ['sardine', 4], ['parm', 10], ['herb', 5]] },
  'parmentier-poisson': { v: 'dish', base: '#F3CE86', i: [['fish', 2], ['carrot', 5], ['spinach', 5], ['parm', 12]] },
  'colin-citron': { v: 'plate', base: '#FAF1DA', i: [['fish', 2], ['carrot', 7], ['lemon', 2], ['rice', 18]] },
  'saumon-epinards': { v: 'plate', base: '#FAF1DA', i: [['salmon', 2], ['spinach', 8], ['lemon', 1], ['rice', 18]] },
  'poisson-pane': { v: 'plate', base: '#F8EFD8', i: [['croquette', 3], ['potato', 5], ['greenbean', 5], ['lemon', 1]] },
  'gratin-thon-pdt': { v: 'dish', base: '#F1C871', i: [['potato', 8], ['tomato', 5], ['white', 5], ['herb', 6]] },
  'pates-lardons-champignons': { v: 'plate', base: '#F4E6C4', i: [['penne', 12], ['bacon', 5], ['mushroom', 6], ['herb', 6]] },
  'quiche-lardons': { v: 'pizza', base: '#F5DB92', crust: '#D99A4E', i: [['bacon', 8], ['onion', 5], ['herb', 6]] },
  'coquillettes-jambon': { v: 'bowl', base: '#F6DD9C', i: [['penne', 13], ['ham', 5], ['greenbean', 5]] },
  'wrap-chaud-poulet': { v: 'crepes', base: '#EFD08C', i: [], cheese: true },
  'gratin-pdt-jambon': { v: 'dish', base: '#F2D07C', i: [['potato', 8], ['ham', 5], ['spinach', 5]] },
  'poulet-moutarde': { v: 'plate', base: '#EFCB79', i: [['meat', 6], ['potato', 6], ['carrot', 6], ['herb', 8]] },
};

function scatter(id, items, R, only) {
  const rnd = seeded('plat-' + id); const placed = []; let out = '';
  for (const [name, n] of items) {
    const [r, fn] = M[name];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 60; k++) {
        const a = rnd() * Math.PI * 2; const d = Math.sqrt(rnd()) * (R - r);
        const x = Math.cos(a) * d; const y = Math.sin(a) * d;
        if (only && !only(x, y, r)) continue;
        if (placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < (p[2] + r) * 0.86)) continue;
        placed.push([x, y, r]);
        out += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(rnd() * 360)})">${fn()}</g>`;
        break;
      }
    }
  }
  return out;
}

const plateRim = `<circle r="56" fill="#FFFCF4"/><circle r="55" fill="none" stroke="#2F4A40" stroke-opacity=".16" stroke-width="1.5"/><circle r="45" fill="#2F4A40" fill-opacity=".05"/>`;
const V = {
  plate: (d, id) => `${plateRim}<circle r="38" fill="${d.base}"/>${scatter(id, d.i, 38)}`,
  bowl: (d, id) => `<circle r="55" fill="#36594D"/><circle r="49" fill="#2A483E"/><circle r="45" fill="${d.base}"/>${scatter(id, d.i, 44)}`,
  half: (d, id) => `<circle r="55" fill="#C76B4A"/><circle r="49" fill="#AD5739"/><circle r="45" fill="${d.base}"/>
    <path d="M-28-35.2A45 45 0 0 0-14 42.8C-22 24 2 6-6-12S-20-28-28-35.2Z" fill="${C.rice}"/>${scatter(id + 'r', [['rice', 22]], 42, (x, y) => x < -16 && x > -40)}${scatter(id, d.i, 43, (x) => x > 2)}`,
  pan: (d, id) => `<path d="M38 30 62 52" stroke="#3B3A36" stroke-width="11" stroke-linecap="round"/><circle r="52" fill="#4A4943"/><circle r="46" fill="#35342F"/><circle r="43" fill="${d.base}"/>${scatter(id, d.i, 42)}`,
  dish: (d, id) => `<rect x="-60" y="-20" width="120" height="40" rx="12" fill="#D9886A"/><rect x="-53" y="-42" width="106" height="84" rx="16" fill="#E9A285"/><rect x="-47" y="-36" width="94" height="72" rx="11" fill="${d.base}"/>${scatter(id, d.i, 46, (x, y, r) => Math.abs(y) < 35 - r)}`,
  pizza: (d, id) => `<circle r="56" fill="#E3C08A"/><circle r="52" fill="${d.crust || '#EDC27E'}"/><circle r="45" fill="${d.base || '#D65F42'}"/>${scatter(id, d.i, 43)}`,
  pancakes: (d, id) => `${plateRim}<circle cx="5" cy="6" r="33" fill="#C98645"/><circle cx="1" cy="2" r="33" fill="#E2A860"/><circle cx="-2" cy="-2" r="33" fill="#D6954D"/><circle cx="-2" cy="-2" r="29" fill="#EBB974"/>
    <path d="M-20-8c6-12 30-12 34 0s-4 12-3 20-9 8-9 0-24-8-22-20Z" fill="#F0A93B" opacity=".75"/><g transform="translate(-3 -4)">${scatter(id, d.i, 22)}</g>`,
  waffle: () => `${plateRim}<g transform="translate(-15 10) rotate(-12)"><rect x="-23" y="-20" width="46" height="40" rx="9" fill="#C98F4F"/>${[-14, 0, 14].flatMap((x) => [-11, 0, 11].map((y) => `<rect x="${x - 4.6}" y="${y - 3.8}" width="9.2" height="7.6" rx="1.8" fill="#EBC47C"/>`)).join('')}</g><g transform="translate(20 -17)"><circle r="19" fill="#C1573C"/><circle r="15.5" fill="#C99B73"/><path d="M-8 0Q-4-6 0 0T8 0" stroke="#EBD3B4" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
  toast: () => `${plateRim}${[[-17, -4, -14], [17, 6, 10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-14 22V-8C-20-24 20-24 14-8V22Z" fill="#C98F4F"/><path d="M-11 19V-8C-15-19 15-19 11-8V19Z" fill="#F1D7A0"/>
    <g transform="translate(-3 -7) scale(.9)">${M.scramble[1]()}</g><g transform="translate(4 1)">${M.scramble[1]()}</g><g transform="translate(-4 6) scale(.8)">${M.scramble[1]()}</g><g transform="translate(2 12) scale(.85)">${M.tomato[1]()}</g></g>`).join('')}<g transform="translate(4 -34)">${M.leaf[1]()}</g>`,
  wrap: () => `<rect x="-56" y="-38" width="112" height="76" rx="14" fill="#C68E57"/><path d="M-46-20H40M-42 4H46M-46 24H30" stroke="#B47B45" stroke-width="1.6" fill="none"/>
    ${[[-18, -8, -24], [18, 8, -24]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-13" y="-30" width="26" height="60" rx="12" fill="#F4DDAE"/><path d="M-8-14v8M5-6v7M-4 12v7" stroke="#D9B36D" stroke-width="2.4" stroke-linecap="round"/><ellipse cy="-24" rx="13" ry="10" fill="#EBCB91"/><ellipse cy="-24" rx="9.5" ry="7" fill="${C.greenL}"/><g transform="translate(-3 -25) scale(.6)">${M.ham[1]()}</g><g transform="translate(4 -22) scale(.62)">${M.carrot[1]()}</g></g>`).join('')}`,
  cookies: () => `${plateRim}${[[-17, -14, 5], [18, -10, 40], [0, 18, 80]].map(([x, y, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle r="19" fill="#C98645"/><circle r="17" fill="#DFA862"/>${scatter(`ck${i}`, [['chip', 7]], 16)}</g>`).join('')}`,
  cake: (d, id) => `${plateRim}<path d="M0 0 41-14A43 43 0 1 1 14-41Z" fill="${d.edge}"/><path d="M-2 2 35-11A38 38 0 1 1 11-35Z" fill="${d.base}"/>${scatter(id, d.i, 34, (x, y) => !(x > -8 && y < 8))}<path d="M8-8 48-24A44 44 0 0 0 26-46Z" fill="${d.edge}"/><path d="M13-13 43-25A40 40 0 0 0 26-41Z" fill="${d.base}"/>`,
  ramekin: (d) => `${plateRim}<circle r="35" fill="#E9A285"/><circle r="30" fill="#D9886A"/><circle r="27" fill="${d.base}"/><path d="M-13-4C-10-15 9-16 14-5S6 14-3 12-16 4-13-4Z" fill="#3F2219"/><path d="M-6-4Q1-9 7-4" stroke="#8A5A45" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  loaf: (d) => `${plateRim}${[[-13, -9, -12], [12, 8, 8]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${d.ham ? '<rect x="-21" y="-17" width="44" height="42" rx="5" fill="#EDA796"/><path d="M-19 20h40l-6 8-6-6-7 7-6-7-8 6Z" fill="#F1AE3C"/>' : ''}<path d="M-20 20V-9C-25-25 25-25 20-9V20Z" fill="#A9683F"/><path d="M-16.5 16.5V-8C-20-20 20-20 16.5-8V16.5Z" fill="${d.base || '#E8C482'}"/>${st('M-8-6 -6-4M5-9 7-7M-3 5 -1 7M8 4 10 6', '#A9683F', 2.2)}</g>`).join('')}`,
  crepes: (d) => `${plateRim}${[[-10, -8, -25], [2, 2, 0], [12, 12, 25]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${d.cheese ? '<path d="M-25 13Q0 28 25 13L22 20 12 19 6 25-4 20-13 23Z" fill="#F1AE3C"/>' : ''}<path d="M0-24 26 12Q0 26-26 12Z" fill="#C98645"/><path d="M0-19 21 11Q0 21-21 11Z" fill="${d.base || '#EFC27A'}"/>${st('M-7 4 -4 6M4-4 6-2M7 9 10 9', '#C98645', 2)}</g>`).join('')}`,
  burger: () => `${plateRim}<path d="M-38 2C-42-10-34-18-32-26-22-30-14-40-2-38 10-42 20-34 28-30 34-20 42-14 38-2 42 10 34 18 30 28 20 32 12 42 0 38-12 42-20 34-28 30-34 20-42 14-38 2Z" fill="${C.green}"/><path d="M-32-14 14-35 34 12-12 34Z" fill="#F1AE3C"/><circle r="30" fill="#A9683F"/><circle cx="-1" cy="-1.5" r="28" fill="#D6954D"/>${scatter('burger', [['seed', 15]], 23)}`,
  mug: (d, id) => `<path d="M34-12h12a12 12 0 0 1 0 24H34" fill="none" stroke="#EFC5A0" stroke-width="8"/><circle cx="-4" r="44" fill="#F4D3B2"/><circle cx="-4" r="36" fill="${d.base}"/><g transform="translate(-4 0)">${scatter(id, d.i, 30)}</g>`,
};

// Image du plat (js/data/photos.js, installée par scripts/plats.py), chargée quand elle approche de l'écran. Tant qu'elle n'est pas là, sa couleur
// dominante tient la place ; si elle manque ou échoue, le dessin ci-dessous la remplace.
export function plate(id, cls = '', { big = false } = {}) {
  const p = PHOTOS[id]; if (!p) return drawn(id, cls);
  return `<span class="dish ${cls}" style="--ph:${p.c}" data-dish="${id}" aria-hidden="true"><img src="./icons/plats/${id}-${p.v}${big || cls === 'big-dish' ? '' : '-m'}.jpg" alt="" loading="${big ? 'eager' : 'lazy'}" decoding="async"></span>`;
}
const shown = (e) => { const i = e.target; if (i.tagName === 'IMG' && i.parentElement?.dataset.dish) i.classList.add('in'); };
const missing = (e) => { const i = e.target; const s = i.tagName === 'IMG' && i.parentElement; if (!s?.dataset?.dish) return; const h = document.createElement('div'); h.innerHTML = drawn(s.dataset.dish, ''); s.replaceChildren(h.firstElementChild.firstElementChild); };
if (typeof document !== 'undefined') { document.addEventListener('load', shown, true); document.addEventListener('error', missing, true); }

export const hasArt = (id) => !!D[id];
function drawn(id, cls = '') {
  const d = D[id] || { v: 'plate', base: '#EFE6C8', i: [['leaf', 5], ['cherry', 5]] };
  return `<span class="dish ${cls}"><svg viewBox="-62 -62 124 124" aria-hidden="true">${V[d.v](d, id)}</svg></span>`;
}
// Assiette vide : repas libre, restaurant…
export const emptyPlate = (cls = '') => `<span class="dish none ${cls}"><svg viewBox="-62 -62 124 124" aria-hidden="true">${plateRim}<path d="M-9-20v14a5 5 0 0 0 10 0v-14M-4-20v40M14 20V-20c-6 4-7 16-5 24h5" fill="none" stroke="#2F4A40" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
