// Assiettes illustrées, vues de dessus, composées à partir de la recette.
// Même langage pour toutes : un contenant, un fond, des ingrédients posés.
import { seeded } from '../core/dates.js';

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
  apple: [6, () => `<path d="M-7-3C-3-7 3-7 7-3 6 5-6 5-7-3Z" fill="#FBEFC6"/>${st('M-7-3C-3-7 3-7 7-3', C.red, 2)}`],
  potato: [6, () => el(0, 0, 7, 6, '#F3D88F') + el(0, 0, 5, 4, '#F9E7B3')],
  herb: [2.2, () => el(0, 0, 2.4, 1.3, C.greenD)],
  parm: [2, () => st('M-1.6 0H1.6', '#FFF6D8', 1.6)],
  ball: [11, () => el(0, 0, 11, 11, C.brownD) + el(-3, -4, 2, 1.2, C.oat) + el(4, 1, 2, 1.2, C.oat) + el(-2, 5, 2, 1.2, C.oat)],
};

// v : contenant · base : couleur du fond · i : [motif, nombre]
const D = {
  'bol-fb-banane': { v: 'bowl', base: C.white, i: [['banana', 7], ['oat', 16], ['almond', 3]] },
  'overnight-oats': { v: 'bowl', base: '#C79C74', i: [['banana', 6], ['oat', 14], ['choc', 2]] },
  'pancakes-banane': { v: 'pancakes', i: [['banana', 5], ['blue', 4]], r: 22 },
  'tartines-oeufs': { v: 'toast', i: [] },
  'pates-dinde-courgette': { v: 'plate', base: C.redL, i: [['penne', 15], ['zucchini', 6], ['meat', 4], ['parm', 10]] },
  'gnocchis-poeles': { v: 'pan', base: '#E9C98F', i: [['gnocchi', 13], ['spinach', 7], ['cherry', 5], ['mozza', 4]] },
  'riz-saute-oeufs': { v: 'bowl', base: C.rice, i: [['scramble', 6], ['corn', 8], ['carrot', 4], ['herb', 9], ['rice', 26]] },
  'pizza-tortilla': { v: 'pizza', i: [['mozza', 6], ['mushroom', 4], ['ham', 4], ['herb', 8]] },
  'wrap-dinde': { v: 'wrap', i: [] },
  'pates-thon-tomate': { v: 'bowl', base: C.red, i: [['penne', 14], ['olive', 6], ['spinach', 4], ['white', 4]] },
  'shakshuka': { v: 'pan', base: C.red, i: [['egg', 2], ['pepper', 5], ['herb', 10]] },
  'tortilla-espagnole': { v: 'pizza', base: '#F2C75E', crust: '#D99A3E', i: [['potato', 8], ['pepper', 5], ['herb', 7]] },
  'curry-pois-chiches': { v: 'half', base: '#E4A548', i: [['chickpea', 11], ['spinach', 5]] },
  'chili-dinde': { v: 'half', base: '#B5482F', i: [['bean', 10], ['corn', 10], ['pepper', 3]] },
  'minestrone': { v: 'bowl', base: '#E07E4A', i: [['white', 6], ['carrot', 5], ['zucchini', 4], ['penne', 4], ['parm', 9]] },
  'bowl-dinde-paprika': { v: 'half', base: '#F7EBCB', i: [['meat', 6], ['greenbean', 6]] },
  'salade-pates': { v: 'bowl', base: '#EAE6BE', i: [['penne', 11], ['cherry', 5], ['cucumber', 5], ['corn', 9], ['mozza', 2]] },
  'dhal-lentilles': { v: 'half', base: '#E68A3C', i: [['herb', 12], ['corn', 10], ['spinach', 2]] },
  'pizza-maison': { v: 'pizza', i: [['mozza', 6], ['ham', 5], ['pepper', 5], ['herb', 8]] },
  'gratin-pates': { v: 'dish', base: '#F1C871', i: [['penne', 12], ['broccoli', 6], ['meat', 4]] },
  'risotto-champignons': { v: 'plate', base: '#F1E2BD', i: [['mushroom', 7], ['meat', 3], ['herb', 8], ['rice', 24]] },
  'lentilles-carottes': { v: 'bowl', base: '#A98B52', i: [['egg', 1], ['carrot', 8], ['bean', 6], ['herb', 10]] },
  'riz-haricots-rouges': { v: 'bowl', base: C.redL, i: [['bean', 9], ['corn', 10], ['rice', 20], ['herb', 6]] },
  'pates-pois-chiches': { v: 'plate', base: '#F1DDAE', i: [['penne', 12], ['chickpea', 8], ['spinach', 6]] },
  'patates-fromage-blanc': { v: 'plate', base: '#FBF3DF', i: [['egg', 1], ['potato', 8], ['carrot', 5], ['herb', 10]] },
  'fb-fruits-rouges': { v: 'bowl', base: C.white, i: [['berry', 10], ['blue', 7], ['herb', 3]] },
  'banane-choco': { v: 'plate', base: '#F6E5C4', i: [['banana', 9], ['choc', 3], ['almond', 7]] },
  'energy-balls': { v: 'plate', base: '#EFD9B4', i: [['ball', 6], ['oat', 8]] },
  'mug-cake': { v: 'mug', base: '#6B402E', i: [['choc', 3], ['banana', 3]], r: 27 },
  'crumble-poele': { v: 'pan', base: '#E0A65C', i: [['apple', 7], ['oat', 20]] },
  'mousse-cacao': { v: 'bowl', base: '#8A5A41', i: [['choc', 4], ['berry', 3], ['parm', 6]] },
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
  toast: () => `${plateRim}${[[-17, -4, -14], [17, 6, 10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-14 22V-8C-20-24 20-24 14-8V22Z" fill="#C98F4F"/><path d="M-11 19V-8C-15-19 15-19 11-8V19Z" fill="#F1D7A0"/>
    <g transform="translate(-3 -7) scale(.9)">${M.scramble[1]()}</g><g transform="translate(4 1)">${M.scramble[1]()}</g><g transform="translate(-4 6) scale(.8)">${M.scramble[1]()}</g><g transform="translate(2 12) scale(.85)">${M.tomato[1]()}</g></g>`).join('')}<g transform="translate(4 -34)">${M.leaf[1]()}</g>`,
  wrap: () => `<rect x="-56" y="-38" width="112" height="76" rx="14" fill="#C68E57"/><path d="M-46-20H40M-42 4H46M-46 24H30" stroke="#B47B45" stroke-width="1.6" fill="none"/>
    ${[[-18, -8, -24], [18, 8, -24]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-13" y="-30" width="26" height="60" rx="12" fill="#F4DDAE"/><path d="M-8-14v8M5-6v7M-4 12v7" stroke="#D9B36D" stroke-width="2.4" stroke-linecap="round"/><ellipse cy="-24" rx="13" ry="10" fill="#EBCB91"/><ellipse cy="-24" rx="9.5" ry="7" fill="${C.greenL}"/><g transform="translate(-3 -25) scale(.6)">${M.ham[1]()}</g><g transform="translate(4 -22) scale(.62)">${M.carrot[1]()}</g></g>`).join('')}`,
  mug: (d, id) => `<path d="M34-12h12a12 12 0 0 1 0 24H34" fill="none" stroke="#EFC5A0" stroke-width="8"/><circle cx="-4" r="44" fill="#F4D3B2"/><circle cx="-4" r="36" fill="${d.base}"/><g transform="translate(-4 0)">${scatter(id, d.i, 30)}</g>`,
};

export function plate(id, cls = '') {
  const d = D[id] || { v: 'plate', base: '#EFE6C8', i: [['leaf', 5], ['cherry', 5]] };
  return `<svg class="dish ${cls}" viewBox="-62 -62 124 124" aria-hidden="true">${V[d.v](d, id)}</svg>`;
}
// Assiette vide : repas libre, restaurant…
export const emptyPlate = (cls = '') => `<svg class="dish ${cls}" viewBox="-62 -62 124 124" aria-hidden="true">${plateRim}<path d="M-9-20v14a5 5 0 0 0 10 0v-14M-4-20v40M14 20V-20c-6 4-7 16-5 24h5" fill="none" stroke="#2F4A40" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
