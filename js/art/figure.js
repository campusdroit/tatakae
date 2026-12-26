// Mouvements de TATAKAE. Le corps est dessiné par avatar.js à partir des articulations. Chaque exercice = 2 poses (départ, arrivée) ;
// on interpole les articulations pour montrer le mouvement.
// h tête · n cou · p bassin · e coude · a main · k genou · f cheville
// suffixe 1 = côté proche, 2 = côté éloigné · b courbure du dos · t direction des orteils
// Repère : 200 × 150, sol à y = 140.

import { body, cleanAvatar } from './avatar.js';
import { movePoses, MOVE_SETS } from './moves.js';

const SIDE = { h: [103, 25], n: [100, 42], p: [98, 84], e1: [98, 66], a1: [104, 86], e2: [101, 66], a2: [108, 85], k1: [101, 111], f1: [98, 137], k2: [99, 111], f2: [93, 137], b: 0, t: [10, 1], face: 0 };
const mir = ([x, y]) => [200 - x, y];
const front = (e, a, k = [107, 111], f = [109, 137]) => ({
  h: [100, 25], n: [100, 42], p: [100, 84], e1: e, a1: a, e2: mir(e), a2: mir(a), k1: k, f1: f, k2: mir(k), f2: mir(f), b: 0, t: [5, 3], face: null,
});
const LIE = { h: [44, 125], n: [61, 127], p: [103, 128], e1: [80, 133], a1: [99, 134], e2: [80, 132], a2: [99, 133], k1: [128, 102], f1: [138, 135], k2: [125, 103], f2: [132, 135], b: 0, t: [10, 1], face: -90 };
const BENT = { h: [138, 55], n: [123, 62], p: [90, 82], e1: [104, 62], a1: [104, 82], e2: [130, 82], a2: [138, 99], k1: [101, 110], f1: [94, 137], k2: [93, 111], f2: [84, 137], b: 0, t: [10, 1], face: 20 };
const PLANK = { h: [46, 97], n: [62, 104], p: [106, 112], e1: [66, 131], a1: [46, 135], e2: [70, 131], a2: [50, 135], k1: [135, 122], f1: [162, 133], k2: [133, 123], f2: [158, 134], b: 0, t: [-2, 7], face: 170 };
const SIT = { h: [97, 39], n: [94, 56], p: [92, 98], e1: [104, 74], a1: [112, 55], e2: [106, 74], a2: [115, 56], k1: [120, 100], f1: [120, 137], k2: [117, 101], f2: [113, 137], b: 0, t: [10, 1], face: 0 };
const L90 = { ...LIE, e1: [66, 106], a1: [66, 86], e2: [69, 106], a2: [70, 86], k1: [106, 100], f1: [131, 101], k2: [104, 101], f2: [128, 103], t: [2, -9] };
const GUARD = { ...SIDE, k1: [92, 112], f1: [82, 137], k2: [112, 111], f2: [116, 137], e1: [106, 66], a1: [116, 49], e2: [110, 65], a2: [122, 47] };
const LSIDE = { ...LIE, h: [45, 113], n: [61, 120], p: [104, 125], e2: [44, 134], a2: [47, 121], e1: [80, 127], a1: [87, 136], k2: [130, 131], f2: [156, 135], t: [3, 6], face: 0 };

const P = {
  'arm-circles': [front([123, 50], [145, 48]), front([120, 32], [136, 16])],
  'march': [{ ...SIDE, k1: [121, 98], f1: [116, 124], e1: [84, 62], a1: [84, 83], e2: [115, 62], a2: [127, 46] }, { ...SIDE, k2: [121, 98], f2: [116, 124], e2: [84, 62], a2: [84, 83], e1: [115, 62], a1: [127, 46] }],
  'hip-circles': [{ ...front([125, 64], [109, 81]), p: [93, 84] }, { ...front([125, 64], [109, 81]), p: [107, 84] }],
  'cat-cow': [{ ...BENT, h: [140, 52], e1: [120, 84], a1: [104, 97], e2: [122, 84], a2: [107, 97], b: -7 }, { ...BENT, h: [138, 76], n: [124, 66], e1: [122, 86], a1: [104, 97], e2: [124, 86], a2: [107, 97], b: 15 }],
  'chest-opener': [{ ...SIDE, e1: [88, 62], a1: [84, 83], e2: [90, 62], a2: [86, 84] }, { ...SIDE, h: [102, 23], e1: [81, 60], a1: [64, 74], e2: [83, 60], a2: [66, 75], b: -4 }],
  'breathing': [{ ...LIE, e1: [76, 117], a1: [90, 117] }, { ...LIE, e1: [76, 113], a1: [90, 111], b: 8 }],
  'biceps-curl': [{ ...SIDE, prop: 'db' }, { ...SIDE, a1: [116, 52], a2: [119, 53], prop: 'db' }],
  'band-curl': [{ ...SIDE, prop: 'bandFoot' }, { ...SIDE, a1: [116, 52], a2: [119, 53], prop: 'bandFoot' }],
  'triceps-overhead': [{ ...SIDE, e1: [107, 22], a1: [86, 28], e2: [109, 23], a2: [88, 29], prop: 'db' }, { ...SIDE, e1: [104, 22], a1: [102, 2], e2: [106, 23], a2: [105, 3], prop: 'db' }],
  'triceps-kickback': [{ ...BENT, prop: 'db1', set: 'chair' }, { ...BENT, a1: [82, 60], prop: 'db1', set: 'chair' }],
  'wall-pushup': [{ ...SIDE, f1: [82, 137], f2: [77, 137], k1: [94, 111], k2: [90, 111], p: [105, 84], n: [116, 44], h: [122, 28], e1: [136, 52], a1: [155, 50], e2: [137, 50], a2: [155, 47], set: 'wall' }, { ...SIDE, f1: [82, 137], f2: [77, 137], k1: [97, 112], k2: [93, 112], p: [112, 87], n: [131, 50], h: [139, 35], e1: [139, 71], a1: [155, 50], e2: [142, 69], a2: [155, 47], set: 'wall' }],
  'incline-pushup': [{ ...SIDE, f1: [52, 137], f2: [47, 137], k1: [73, 114], k2: [70, 114], p: [94, 90], n: [127, 59], h: [138, 47], e1: [135, 74], a1: [141, 90], e2: [138, 73], a2: [146, 90], t: [6, 3], set: 'table' }, { ...SIDE, f1: [52, 137], f2: [47, 137], k1: [73, 118], k2: [70, 118], p: [94, 98], n: [130, 75], h: [143, 66], e1: [119, 92], a1: [141, 90], e2: [123, 91], a2: [146, 90], t: [6, 3], set: 'table' }],
  'shoulder-press': [{ ...SIT, prop: 'db', set: 'seat' }, { ...SIT, e1: [105, 38], a1: [102, 16], e2: [108, 38], a2: [106, 16], prop: 'db', set: 'seat' }],
  'lateral-raise': [{ ...front([116, 66], [119, 86]), prop: 'db' }, { ...front([124, 51], [146, 50]), prop: 'db' }],
  'band-row': [{ ...SIT, p: [70, 127], n: [73, 86], h: [77, 69], k1: [102, 119], f1: [132, 130], k2: [101, 120], f2: [130, 131], t: [2, -9], e1: [92, 100], a1: [112, 106], e2: [94, 100], a2: [114, 107], prop: 'bandFoot' }, { ...SIT, p: [70, 127], n: [70, 85], h: [73, 68], k1: [102, 119], f1: [132, 130], k2: [101, 120], f2: [130, 131], t: [2, -9], e1: [54, 104], a1: [77, 109], e2: [57, 104], a2: [80, 110], prop: 'bandFoot' }],
  'db-row': [{ ...BENT, e1: [120, 84], a1: [120, 104], prop: 'db1', set: 'chair' }, { ...BENT, e1: [100, 57], a1: [108, 78], prop: 'db1', set: 'chair' }],
  'band-pull-apart': [{ ...front([117, 63], [111, 47]), prop: 'bandHands' }, { ...front([124, 51], [146, 49]), prop: 'bandHands' }],
  'dead-bug': [L90, { ...L90, e2: [50, 111], a2: [32, 101], k1: [128, 114], f1: [155, 122] }],
  'forearm-plank': [PLANK, { ...PLANK, p: [106, 109], h: [46, 96] }],
  'incline-plank': [{ ...PLANK, set: 'bench', h: [142, 60], n: [128, 72], p: [96, 100], k1: [72, 118], f1: [48, 137], k2: [70, 119], f2: [44, 137], e1: [133, 96], a1: [155, 98], e2: [136, 96], a2: [158, 98], t: [6, 3], face: 20 }, { ...PLANK, set: 'bench', h: [142, 59], n: [128, 71], p: [96, 97], k1: [72, 117], f1: [48, 137], k2: [70, 118], f2: [44, 137], e1: [133, 96], a1: [155, 98], e2: [136, 96], a2: [158, 98], t: [6, 3], face: 20 }],
  'side-plank': [{ ...PLANK, p: [106, 126], n: [62, 106], a1: [84, 135], e1: [64, 131], e2: [74, 88], a2: [86, 104], k1: [134, 130], f1: [161, 134], k2: [134, 130], f2: [161, 134], face: null }, { ...PLANK, p: [106, 112], n: [62, 100], h: [48, 90], a1: [84, 135], e1: [64, 129], e2: [64, 78], a2: [67, 57], f1: [161, 134], f2: [161, 134], face: null }],
  'toe-taps': [{ ...L90, e1: LIE.e1, a1: LIE.a1, e2: LIE.e2, a2: LIE.a2 }, { ...L90, e1: LIE.e1, a1: LIE.a1, e2: LIE.e2, a2: LIE.a2, k1: [125, 106], f1: [139, 133] }],
  'crunch': [{ ...LIE, e1: [62, 107], a1: [47, 113], e2: [58, 107], a2: [44, 113] }, { ...LIE, h: [55, 103], n: [66, 115], e1: [77, 95], a1: [60, 96], e2: [73, 93], a2: [57, 94], b: 6 }],
  'russian-twist': [{ ...LIE, p: [84, 127], n: [70, 88], h: [71, 70], k1: [112, 104], f1: [127, 135], k2: [109, 105], f2: [122, 135], e1: [84, 107], a1: [101, 96], e2: [88, 104], a2: [104, 95], face: 0 }, { ...LIE, p: [84, 127], n: [70, 88], h: [70, 70], k1: [112, 104], f1: [127, 135], k2: [109, 105], f2: [122, 135], e1: [60, 107], a1: [72, 122], e2: [82, 108], a2: [74, 121], face: 0 }],
  'glute-bridge': [LIE, { ...LIE, n: [62, 128], p: [104, 104], k1: [132, 100], k2: [129, 101] }],
  'clamshell': [{ ...LSIDE, k1: [132, 121], f1: [112, 134], k2: [132, 127], f2: [112, 136] }, { ...LSIDE, k1: [125, 97], f1: [114, 129], k2: [132, 127], f2: [112, 136] }],
  'side-leg-raise': [{ ...LSIDE, k1: [131, 125], f1: [159, 128] }, { ...LSIDE, k1: [130, 108], f1: [156, 93] }],
  'straight-leg-raise': [{ ...LIE, k1: [131, 131], f1: [160, 133], t: [2, -9] }, { ...LIE, k1: [129, 113], f1: [155, 98], t: [2, -9] }],
  'standing-kickback': [{ ...SIDE, e1: [117, 62], a1: [135, 73], e2: [119, 61], a2: [139, 72], set: 'counter' }, { ...SIDE, n: [103, 43], h: [108, 27], e1: [118, 62], a1: [135, 73], e2: [120, 61], a2: [139, 72], k1: [84, 109], f1: [64, 125], t: [4, 8], set: 'counter' }],
  'calf-raise': [{ ...SIDE, e1: [122, 56], a1: [155, 58], e2: [124, 54], a2: [155, 54], set: 'wall', n: [112, 42], h: [116, 25], p: [106, 84], k1: [105, 111], k2: [101, 111] }, { ...SIDE, e1: [122, 50], a1: [155, 54], e2: [124, 48], a2: [155, 50], set: 'wall', h: [116, 17], n: [112, 34], p: [106, 76], k1: [105, 103], k2: [101, 103], f1: [98, 129], f2: [93, 129], t: [7, 8] }],
  'shadow-box': [GUARD, { ...GUARD, e1: [122, 50], a1: [145, 47] }],
  'step-jack': [front([114, 66], [117, 86]), front([118, 29], [111, 9], [119, 110], [129, 137])],
  'punch-up': [{ ...GUARD, e1: [98, 67], a1: [116, 74] }, { ...GUARD, e1: [119, 58], a1: [124, 35] }],
  'arm-swings-cardio': [front([117, 63], [130, 80]), front([121, 33], [132, 14])],
};

// ---------- Salle, poulie, barre, élastiques ----------
const up = (o, dy, dx = 0) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) && k !== 't' ? [v[0] + dx, v[1] + dy] : v]));
const arms = (e, a, d = 3) => ({ e1: e, a1: a, e2: [e[0] + d, e[1]], a2: [a[0] + d, a[1]] });
const legs = (k, f, d = -3) => ({ k1: k, f1: f, k2: [k[0] + d, k[1]], f2: [f[0] + d, f[1]] });
const BENCH = { ...up(LIE, -34), ...legs([129, 105], [131, 137]) };
const DOWN = { ...SIDE, h: [113, 55], n: [105, 70], p: [84, 106], ...legs([110, 114], [98, 137]) };
const HANG = { ...BENT, ...arms([125, 85], [120, 106]) };
const THRUST = { h: [47, 85], n: [61, 97], p: [90, 127], ...arms([76, 118], [92, 118]), ...legs([116, 112], [127, 137]), b: 0, t: [10, 1], face: -60 };
const THRUST2 = { ...THRUST, h: [44, 90], n: [60, 97], p: [102, 101], ...arms([80, 108], [100, 96]), ...legs([129, 108], [127, 137]) };
const PRESS = { h: [40, 67], n: [51, 80], p: [83, 111], ...arms([60, 104], [78, 113]), ...legs([97, 86], [119, 93]), b: 0, t: [-5, -9], face: -40 };
const FSIT = { ...front([117, 78], [115, 98], [111, 106], [111, 134]), h: [100, 36], n: [100, 53], p: [100, 95] };
const LONG = { ...SIT, p: [70, 127], n: [73, 86], h: [77, 69], ...legs([102, 119], [132, 130], -1), t: [2, -9] };
const WALK = [{ ...SIDE, ...arms([88, 62], [90, 82]), e2: [114, 62], a2: [124, 78], k1: [113, 109], f1: [122, 134], k2: [94, 111], f2: [78, 132] }, { ...SIDE, ...arms([114, 62], [124, 78]), e2: [88, 62], a2: [90, 82], k2: [113, 109], f2: [122, 134], k1: [94, 111], f1: [78, 132] }];
const RUN = [{ ...SIDE, ...arms([84, 60], [96, 76]), e2: [113, 64], a2: [127, 50], k1: [117, 101], f1: [109, 126], k2: [92, 112], f2: [68, 116], t: [10, 1] }, { ...SIDE, ...arms([113, 64], [127, 50]), e2: [84, 60], a2: [96, 76], k2: [117, 101], f2: [109, 126], k1: [92, 112], f1: [68, 116], t: [10, 1] }];
const two = (base, a, b, more = {}) => [{ ...base, ...a, ...more }, { ...base, ...b, ...more }];

Object.assign(P, {
  'db-bench': two(BENCH, arms([75, 108], [73, 86]), arms([68, 70], [67, 48]), { prop: 'db', set: 'flat' }),
  'bar-bench': two(BENCH, arms([75, 108], [73, 84]), arms([68, 70], [67, 48]), { prop: 'bar', set: 'flat' }),
  'chest-press': two(SIT, arms([84, 74], [104, 68]), arms([115, 64], [137, 62]), { prop: 'lever:150,-2', set: 'seat' }),
  'db-floor-press': two(LIE, arms([75, 134], [73, 112]), arms([68, 104], [67, 82]), { prop: 'db' }),
  'band-press': two({ ...GUARD, h: [105, 25] }, arms([84, 64], [104, 58]), arms([121, 56], [143, 53]), { prop: 'band:22,56' }),
  'pushup': two({ ...PLANK, t: [-1, 6] }, { n: [62, 95], h: [46, 87], p: [108, 111], ...arms([65, 116], [62, 137]), ...legs([137, 121], [165, 133]) }, { n: [63, 121], h: [46, 117], p: [109, 124], ...arms([86, 112], [62, 137]), ...legs([137, 128], [165, 133]) }),
  'cable-fly': two({}, front([124, 54], [146, 48]), front([119, 66], [104, 58]), { prop: 'cables:4,14' }),
  'lat-pulldown': two(SIT, arms([106, 36], [112, 14]), arms([99, 83], [113, 65]), { prop: 'cable:113,-8', set: 'tower' }),
  'band-pulldown': two(SIT, arms([106, 36], [112, 14]), arms([99, 83], [113, 65]), { prop: 'band:113,-8', set: 'seat' }),
  'assisted-pullup': two(SIDE, { ...up(SIDE, -3), ...arms([106, 24], [108, 1]) }, { ...up(SIDE, -23), ...arms([117, 41], [108, 1]) }, { prop: 'step', set: 'pullbar' }),
  'cable-row': two(LONG, arms([92, 100], [112, 106]), { n: [70, 85], h: [73, 68], ...arms([54, 104], [77, 109]) }, { prop: 'cable:166,104', set: 'col' }),
  'bar-row': two(BENT, arms([123, 84], [120, 105]), arms([101, 57], [106, 80]), { prop: 'bar' }),
  'db-pullover': two(LIE, arms([46, 112], [25, 117]), arms([66, 104], [66, 82]), { prop: 'db1' }),
  'machine-shoulder': two(SIT, arms([104, 74], [112, 54]), arms([105, 36], [104, 14]), { prop: 'lever:152,-4', set: 'seat' }),
  'band-shoulder-press': two(SIDE, arms([108, 66], [113, 46]), arms([106, 24], [104, 2]), { prop: 'bandFoot' }),
  'cable-lateral': two({ ...front([116, 66], [119, 86]) }, { e2: [76, 64], a2: [92, 80] }, { e1: [124, 51], a1: [146, 50], e2: [76, 64], a2: [92, 80] }, { prop: 'cable:26,136' }),
  'band-lateral': two({}, front([116, 66], [119, 86]), front([124, 51], [146, 50]), { prop: 'bandFeet' }),
  'face-pull': two(SIDE, arms([119, 44], [141, 36]), arms([84, 38], [105, 32]), { prop: 'cable:166,26', set: 'col' }),
  'cable-curl': two(SIDE, arms([99, 67], [112, 86]), arms([99, 67], [118, 54]), { prop: 'cable:164,130', set: 'col' }),
  'bar-curl': two(SIDE, arms([98, 67], [106, 88]), arms([98, 67], [118, 54]), { prop: 'bar' }),
  'triceps-pushdown': two(SIDE, arms([99, 67], [119, 58]), arms([99, 67], [111, 88]), { prop: 'cable:122,-6', set: 'gantry' }),
  'band-pushdown': two(SIDE, arms([99, 67], [119, 58]), arms([99, 67], [111, 88]), { prop: 'band:122,-6' }),
  'leg-press': two(PRESS, {}, legs([108, 100], [135, 85]), { prop: 'plate', set: 'sled' }),
  'goblet-squat': [{ ...SIDE, ...arms([108, 64], [113, 49]), prop: 'db1' }, { ...DOWN, ...arms([113, 92], [119, 76]), prop: 'db1' }],
  'chair-squat': [{ ...SIDE, ...arms([118, 56], [139, 54]), set: 'stool' }, { ...DOWN, h: [106, 54], n: [98, 69], p: [82, 107], ...legs([109, 112], [98, 137]), ...arms([119, 76], [140, 73]), set: 'stool' }],
  'bar-squat': [{ ...SIDE, ...arms([88, 62], [98, 45]), prop: 'backBar' }, { ...DOWN, h: [116, 57], n: [107, 71], ...arms([95, 91], [104, 74]), prop: 'backBar' }],
  'leg-extension': two({ ...SIT, ...arms([84, 80], [94, 100]) }, { ...legs([120, 100], [116, 128]), t: [9, 2] }, { ...legs([121, 98], [150, 94]), t: [2, -9] }, { prop: 'shin', set: 'seat' }),
  'leg-curl': two({ ...SIT, ...arms([84, 80], [94, 100]) }, { ...legs([121, 98], [149, 104]), t: [2, -9] }, { ...legs([120, 100], [104, 126]), t: [9, 4] }, { prop: 'calfPad', set: 'seat' }),
  'band-leg-curl': two({ ...SIDE, ...arms([117, 62], [135, 73]), set: 'counter' }, {}, { k1: [100, 111], f1: [75, 108], t: [-3, 9] }, { prop: 'ankleBand:150,136' }),
  'rdl-db': [{ ...SIDE, ...arms([99, 66], [106, 87]), prop: 'db' }, { ...HANG, prop: 'db' }],
  'rdl-bar': [{ ...SIDE, ...arms([99, 66], [106, 87]), prop: 'bar' }, { ...HANG, prop: 'bar' }],
  'calf-machine': [{ ...SIDE, ...arms([112, 58], [118, 42]), prop: 'shoulderPad:158,34', set: 'col' }, { ...up(SIDE, -8), ...arms([112, 50], [118, 34]), t: [7, 8], prop: 'shoulderPad:158,26', set: 'col' }],
  'hip-thrust-bar': [{ ...THRUST, prop: 'hipBar', set: 'thrust' }, { ...THRUST2, prop: 'hipBar', set: 'thrust' }],
  'hip-thrust-db': [{ ...THRUST, prop: 'hipDb', set: 'thrust' }, { ...THRUST2, prop: 'hipDb', set: 'thrust' }],
  'hip-thrust-machine': [{ ...THRUST, prop: 'hipLever:168,62', set: 'thrustM' }, { ...THRUST2, prop: 'hipLever:168,62', set: 'thrustM' }],
  'abductor-machine': two(FSIT, {}, { ...front([117, 78], [115, 98], [129, 103], [136, 131]), h: FSIT.h, n: FSIT.n, p: FSIT.p }, { prop: 'kneePads', set: 'abd' }),
  'band-abduction': two(front([125, 64], [109, 81], [106, 111], [106, 137]), {}, { k1: [118, 108], f1: [136, 128] }, { prop: 'ankles' }),
  'cable-abduction': two(front([125, 64], [109, 81], [106, 111], [106, 137]), {}, { k1: [118, 108], f1: [136, 128] }, { prop: 'ankleCable:22,136' }),
  'cable-kickback': two({ ...SIDE, ...arms([118, 60], [139, 66]) }, {}, { n: [103, 43], h: [108, 27], k1: [84, 109], f1: [64, 125], t: [4, 8] }, { prop: 'ankleCable:160,134', set: 'rail' }),
  'ab-machine': two(SIT, { ...arms([106, 66], [112, 48]) }, { n: [112, 63], h: [122, 49], b: 9, ...arms([126, 78], [132, 60]) }, { prop: 'lever:158,16', set: 'seat' }),
  'treadmill': WALK.map((w) => ({ ...up(w, -7), set: 'mill' })), 'treadmill-run': RUN.map((w) => ({ ...up(w, -7), set: 'mill' })),
  'elliptical': two({}, { ...WALK[0], ...arms([116, 58], [134, 52]), e2: [108, 62], a2: [122, 66], f1: [122, 130], f2: [80, 130] }, { ...WALK[1], ...arms([108, 62], [122, 66]), e2: [116, 58], a2: [134, 52], f2: [122, 130], f1: [80, 130] }, { set: 'ellip' }),
  'bike': two({ ...SIDE, p: [84, 82], n: [101, 45], h: [108, 29], ...arms([118, 60], [138, 64]) }, { k1: [110, 84], f1: [104, 106], k2: [106, 100], f2: [102, 126] }, { k1: [106, 100], f1: [102, 126], k2: [110, 84], f2: [104, 106] }, { set: 'bike' }),
  'brisk-walk': WALK, '@run': RUN,
  'ham-stretch': two(LONG, arms([84, 106], [98, 116]), { n: [92, 92], h: [106, 82], b: 5, ...arms([108, 108], [126, 118]) }),
  'glute-stretch': two({ ...L90, k1: [108, 99], f1: [118, 112], k2: [106, 100], f2: [131, 101] }, arms([80, 118], [100, 108]), { p: [100, 126], k1: [94, 99], f1: [106, 108], k2: [92, 99], f2: [116, 92], ...arms([74, 116], [92, 106]) }),
});

// ---------- Apprentissage, souplesse, équilibre (js/art/moves.js) ----------
Object.assign(P, movePoses({ SIDE, LIE, BENT, PLANK, LSIDE, LONG, DOWN, front, up, arms, legs, two, P }));

// ---------- Compagnon : postures hors exercice (préfixe @) ----------
const SEAT = { ...SIDE, p: [84, 126], n: [87, 84], h: [91, 67], ...legs([113, 107], [127, 136], -4) };
const LOTUS = { ...front([117, 100], [124, 117], [129, 124], [86, 132]), n: [100, 76], h: [100, 58], p: [100, 117], t: [-9, 2] };
Object.assign(P, {
  '@salut': two({ ...front([114, 66], [117, 86]), mood: 'joie' }, { e1: [122, 41], a1: [129, 21] }, { e1: [122, 41], a1: [137, 26], h: [101.5, 25] }),
  '@bravo': two({ mood: 'joie' }, front([121, 34], [119, 12]), { ...up(front([120, 30], [115, 8]), -5), k1: [108, 108], k2: [92, 108], f1: [110, 135], f2: [90, 135] }),
  '@allez': two({ ...front([114, 66], [117, 86]), mood: 'joie' }, { e1: [117, 63], a1: [116, 43] }, { e1: [119, 56], a1: [119, 35], h: [100, 24] }),
  '@zen': two({ mood: 'zen' }, LOTUS, { ...LOTUS, n: [100, 74.5], h: [100, 56], b: 0 }),
  '@the': two({ ...SEAT, prop: 'cup', mood: 'calme' }, arms([98, 104], [115, 95]), { ...arms([101, 99], [106, 81]) }),
  '@bol': two({ ...SEAT, prop: 'bowl', mood: 'joie' }, { e1: [98, 104], a1: [113, 92], e2: [106, 98], a2: [116, 82] }, { e1: [98, 104], a1: [112, 90], e2: [106, 94], a2: [106, 76] }),
});

const lerp = (a, b, t) => (Array.isArray(a) ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] : typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : a);
const r1 = (v) => Math.round(v * 10) / 10;
const pl = (cls, ...pts) => `<polyline class="${cls}" points="${pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join(' ')}"/>`;

const SETS = {
  ...MOVE_SETS,
  wall: '<path class="f-prop" d="M161 -4h8v144h-8z"/>',
  table: '<path class="f-prop" d="M130 93h52v6h-6v41h-6V99h-28v41h-6V99h-6z"/>',
  counter: '<path class="f-prop" d="M130 76h48v6h-5v58h-6V82h-26v58h-6V82h-5z"/>',
  chair: '<path class="f-prop" d="M126 102h34V66h6v74h-6v-32h-28v32h-6z"/>',
  bench: '<path class="f-prop" d="M124 101h52v7h-5v32h-6v-32h-30v32h-6v-32h-5z"/>',
  flat: '<path class="f-prop" d="M32 103h84v8h-9v29h-6v-29H47v29h-6v-29h-9z"/>',
  tower: '<path class="f-prop" d="M72 60h6v48h28v32h-6v-26H78v26h-6zM106-8h62v148h-7V-2h-55z"/>',
  col: '<path class="f-prop" d="M166-4h8v144h-8z"/>',
  rail: '<path class="f-prop" d="M160 20h8v120h-8zM138 62h24v5h-24z"/>',
  gantry: '<path class="f-prop" d="M114-8h54v148h-7V-3h-47z"/>',
  pullbar: '<path class="f-prop" d="M92-3h76v143h-7V2H92z"/>',
  sled: '<path class="f-prop" d="M30 70l7-6 46 50 24 4-2 8-26-3zM58 106l-8 34h6l9-28zM98 125v15h6v-15zM112 140l62-64 5 4-58 60z"/>',
  stool: '<path class="f-prop" d="M58 115h36v6h-4v19h-5v-19H67v19h-5v-19h-4z"/>',
  thrust: '<path class="f-prop" d="M22 104h42v8h-6v28h-6v-28H34v28h-6v-28h-6z"/>',
  thrustM: '<path class="f-prop" d="M22 104h42v8h-6v28h-6v-28H34v28h-6v-28h-6zM164 58h8v82h-8z"/>',
  abd: '<path class="f-prop" d="M80 42h40v58h12v9h-28v31h-8v-31H68v-9h12z"/>',
  mill: '<path class="f-prop" d="M52 134h100v7H52zM146 134L156 62h6l-10 72zM136 60h28v5h-28z"/>',
  ellip: '<path class="f-prop" d="M136 40h5l8 100h-6zM60 136h100v5H60zM68 132h26v4H68zM112 132h26v4h-26z"/>',
  bike: '<path class="f-prop" d="M70 86h30v5H88l6 44h36l6-66h-8v-5h16l-6 71h12v5H72v-5h16l-6-44H70z"/><circle class="f-wheel" cx="103" cy="116" r="10"/>',
  seat: '<path class="f-prop" d="M72 60h6v48h28v32h-6v-26H78v26h-6z"/>',
};

function draw(id, t, o = {}) {
  const [A, B] = P[id];
  const q = {};
  for (const k in A) q[k] = lerp(A[k], B[k], t);
  const db = (a) => `<g transform="translate(${r1(a[0])} ${r1(a[1])})"><path class="f-db" d="M-6 0H6M-7-4v8M7-4v8"/></g>`;
  let band = '';
  if (q.prop === 'bandFoot') band = pl('f-band', q.a1, [q.f1[0] + 3, q.f1[1] + 2]);
  if (q.prop === 'bandHands') band = pl('f-band', q.a2, q.a1);
  const [kind, at0] = (q.prop || '').split(':'); const src = at0 && at0.split(',').map(Number);
  const plateAt = (c) => `<circle class="f-disc" cx="${r1(c[0])}" cy="${r1(c[1])}" r="10"/><circle class="f-hub" cx="${r1(c[0])}" cy="${r1(c[1])}" r="2.6"/>`;
  const hook = src ? `<circle class="f-hub2" cx="${src[0]}" cy="${src[1]}" r="3"/>` : '';
  const mid = [(q.k1[0] + q.f1[0]) / 2, (q.k1[1] + q.f1[1]) / 2];
  let gear = '';
  if (kind === 'cable') gear = pl('f-cable', src, q.a1);
  else if (kind === 'cables') gear = pl('f-cable', src, q.a2) + pl('f-cable', [200 - src[0], src[1]], q.a1);
  else if (kind === 'band') gear = pl('f-band', src, q.a1) + hook;
  else if (kind === 'lever') gear = pl('f-lever', src, q.a1);
  else if (kind === 'bandFeet') gear = pl('f-band', q.f1, q.a1) + pl('f-band', q.f2, q.a2);
  else if (kind === 'ankles') gear = pl('f-band', [q.f2[0], q.f2[1] - 7], [q.f1[0], q.f1[1] - 7]);
  else if (kind === 'ankleBand') gear = pl('f-band', src, q.f1) + hook;
  else if (kind === 'ankleCable') gear = pl('f-cable', src, [q.f1[0], q.f1[1] - 5]);
  else if (kind === 'cup') gear = `<path class="f-cup" d="M${r1(q.a1[0] - 1)} ${r1(q.a1[1] - 7)}h9l-1.300 8.500h-6.400Z"/>`;
  else if (kind === 'bowl') gear = `<path class="f-cup" d="M${r1(q.a1[0] - 6)} ${r1(q.a1[1] - 5)}h17a8.500 8 0 0 1-17 0Z"/><path class="f-stick" d="M${r1(q.a2[0])} ${r1(q.a2[1])}l-9 -2M${r1(q.a2[0])} ${r1(q.a2[1])}l-9 -.4"/>`;
  else if (kind === 'bar') gear = plateAt(q.a1);
  else if (kind === 'backBar') gear = plateAt([q.n[0] - 4, q.n[1] + 1]);
  else if (kind === 'hipBar') gear = plateAt([q.p[0] + 3, q.p[1] - 14]);
  else if (kind === 'hipDb') gear = db([q.p[0] + 3, q.p[1] - 13]);
  else if (kind === 'hipLever') gear = pl('f-lever', src, [q.p[0] + 2, q.p[1] - 13]) + pl('f-pad', [q.p[0] - 7, q.p[1] - 12], [q.p[0] + 9, q.p[1] - 12]);
  else if (kind === 'shoulderPad') gear = pl('f-lever', src, [q.n[0] + 2, q.n[1] - 3]) + pl('f-pad', [q.n[0] - 9, q.n[1] - 1], [q.n[0] - 2, q.n[1] - 2]);
  else if (kind === 'step') gear = pl('f-pad', [q.f1[0] - 14, q.f1[1] + 7], [q.f1[0] + 18, q.f1[1] + 7]);
  else if (kind === 'plate') gear = pl('f-pad', [q.f1[0] - 6, q.f1[1] - 16], [q.f1[0] + 14, q.f1[1] + 12]);
  else if (kind === 'shin') gear = `<circle class="f-roll" cx="${r1(mid[0] + (q.f1[0] - mid[0]) * 0.55 + 4)}" cy="${r1(mid[1] + (q.f1[1] - mid[1]) * 0.55 - 6)}" r="5.5"/>`;
  else if (kind === 'calfPad') gear = `<circle class="f-roll" cx="${r1(q.f1[0] - 8)}" cy="${r1(q.f1[1] + 4)}" r="5.5"/>`;
  else if (kind === 'kneePads') gear = pl('f-pad', [q.k1[0] + 9, q.k1[1] - 7], [q.k1[0] + 9, q.k1[1] + 9]) + pl('f-pad', [q.k2[0] - 9, q.k2[1] - 7], [q.k2[0] - 9, q.k2[1] + 9]);
  const under = kind === 'cable' || kind === 'cables' || kind === 'plate' ? gear : ''; const over = under ? '' : gear;
  const c = body(q, { avatar: o.avatar, mood: o.mood || q.mood, muscles: o.muscles });
  const figureParts = c.far + c.farLeg + c.trunk + c.head + c.arm;
  // Liseré clair, comme un papier découpé : le personnage se détache sur tous les fonds
  return `${o.bare ? '' : `${q.set ? SETS[q.set] : ''}<path class="f-floor" d="M14 141H186"/>`}${under}<g class="rim">${figureParts}</g>
    ${c.far}${q.prop === 'db' ? db(q.a2) : ''}${c.farLeg}${c.trunk}${c.head}${band}${c.arm}${q.prop === 'db' || q.prop === 'db1' ? db(q.a1) : ''}${over}`;
}

export const hasFigure = (id) => !!P[id];

// Un exercice sans dessin n'affiche pas un mouvement qui n'est pas le sien.
// pose : 0 = départ, 1 = arrivée · mood : calme | joie | zen | doux · muscles : liste à marquer
// avatar : seulement pour les vignettes de « Mon avatar » ; partout ailleurs, l'apparence choisie.
const live = new Map(); let serial = 0;
export function figure2d(id, { live: moving = false, cls = '', pose = 1, mood, muscles, avatar, box = '8 -8 184 154', bare = false } = {}) {
  if (!P[id]) return `<svg class="fig nofig ${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="M13 16v16M35 16v16M7 20v8M41 20v8M13 24h22"/></svg>`;
  const o = { mood, muscles, bare, avatar: avatar ? cleanAvatar(avatar) : undefined };
  let ref = ''; if (moving) { ref = `f${++serial}`; live.set(ref, { id, o }); }
  return `<svg class="fig ${cls}" viewBox="${box}" aria-hidden="true" data-fig="${id}" ${moving ? `data-live="${ref}"` : ''}>${draw(id, pose, o)}</svg>`;
}

// Le personnage de l'app : accueil, bandeaux, messages, « Mon avatar ». Toujours le dessin 2D.
export const figure = figure2d;

// ---------- Démonstration 3D, réservée aux exercices ----------
// exo() (vignette) et viewer() (lecteur) réservent la place ; js/art3d/stage.js y dessine le personnage 3D, avec
// l'apparence choisie dans « Mon avatar ». Sans WebGL 2 ou sans mouvement 3D : le dessin 2D prend la place.
let on3d = null; // null : pas encore testé
const can3d = () => { if (on3d === null) { try { on3d = !!document.createElement('canvas').getContext('webgl2'); } catch { on3d = false; } } return on3d; };
const wait = new Map(); let engine = null;
export function exo(id, o = {}) {
  if (!P[id] || !can3d()) return figure2d(id, o);
  const { live: moving = false, cls = '', muscles, pose, sec } = o; const key = `g${++serial}`;
  wait.set(key, { id, live: moving, frame: '', muscles, sec, pose, tight: !moving, two: { id, o } });
  return `<span class="fig f3 ${cls}" data-f3="${key}" aria-hidden="true"></span>`;
}
// Visionneuse d'exercice : on tourne autour, on ralentit, on arrête. full = tous les réglages (fiche), sinon version compacte (séance)
export function viewer(id, { prim = [], sec = [], full = false } = {}) {
  if (!P[id] || !can3d()) return figure2d(id, { live: true, muscles: full ? prim : undefined });
  const key = `g${++serial}`; wait.set(key, { id, live: true, viewer: true, muscles: prim, sec, two: { id, o: { live: true } } });
  const b = (k, label, ic, extra = '') => `<button type="button" class="v3-b" data-v3="${k}" ${extra}>${ic}<span>${label}</span></button>`;
  const play = `<button type="button" class="v3-play" data-v3="play" aria-label="Lire ou mettre en pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p1" d="M8.500 5.800v12.400a.8.8 0 0 0 1.200.7l10-6.200a.8.8 0 0 0 0-1.400l-10-6.200a.8.8 0 0 0-1.200.7Z"/><path class="p2" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg></button>`;
  return `<div class="v3 ${full ? 'full' : 'mini'}" data-f3="${key}"><div class="v3-stage" tabindex="0" role="img" aria-label="Démonstration en 3D. Glisse pour tourner autour, flèches gauche et droite au clavier.">
    ${full ? '' : `<div class="v3-mini"><button type="button" class="v3-b" data-v3="spin" aria-label="Voir sous un autre angle">${ROT}</button><button type="button" class="v3-b" data-v3="slow" aria-label="Ralenti">0,3×</button></div>`}</div>
    ${full ? `<div class="v3-time">${play}<input type="range" min="0" max="1000" value="0" aria-label="Avancement du mouvement"></div>
    <div class="v3-row"><div class="segmented" role="group" aria-label="Vue">${[['Face', 0], ['Profil', -90], ['Dos', 180]].map(([l, y]) => `<button type="button" data-v3="view" data-yaw="${y}">${l}</button>`).join('')}</div>
    <div class="v3-opts" role="group" aria-label="Options">${b('slow', 'Ralenti', '')}${b('loop', 'En boucle', '')}${b('muscles', 'Muscles', '')}${b('cues', 'Articulations', '')}</div></div>` : ''}</div>`;
}
const ROT = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="3.600"/><path d="M15.500 18.500 12.500 15.600l3-2.600M12 3.500v2M12 9v0"/></svg>';
const swap = (el, o) => { const h = document.createElement('div'); h.innerHTML = figure2d(o.two.id, o.two.o); el.replaceWith(h.firstElementChild); animate2d(); };
async function hydrateAll() {
  const els = [...document.querySelectorAll('[data-f3]')].filter((e) => wait.has(e.dataset.f3)); if (!els.length) return;
  if (!engine) engine = import('../art3d/stage.js').then((m) => { m.setFallback(swap); return m; });
  const go = (m) => { for (const el of els) { const o = wait.get(el.dataset.f3); if (!o) continue; wait.delete(el.dataset.f3); m.hydrate(el, o); } if (wait.size > 400) for (const k of [...wait.keys()].slice(0, 200)) wait.delete(k); };
  if (engine.mod) { go(engine.mod); return; } try { const m = await engine; engine.mod = m; go(m); } catch (e) { console.info('3D non chargée', e); on3d = false; for (const el of els) { const o = wait.get(el.dataset.f3); if (o) { wait.delete(el.dataset.f3); swap(el, o); } } }
}
export const refreshAvatar = () => { engine?.mod?.repaint(); };
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') new MutationObserver((l) => { if (l.some((m) => m.addedNodes.length)) hydrateAll(); }).observe(document.documentElement, { childList: true, subtree: true });

// Le mouvement en une image : départ en transparence, trajet des articulations qui bougent le plus
export function movement(id) {
  const [A, B] = P[id]; const far = (k) => Math.hypot(A[k][0] - B[k][0], A[k][1] - B[k][1]);
  const ks = ['a1', 'f1', 'p', ...(A.face == null ? ['a2', 'f2'] : [])].filter((k) => far(k) > 12).sort((x, y) => far(y) - far(x)).slice(0, 2);
  // Le corps entier se déplace (squat, pompe) : une flèche suffit, les mains ne font que suivre
  if (ks.includes('p')) { const d = (k) => [B[k][0] - A[k][0], B[k][1] - A[k][1]]; const m = d('p'); for (const k of ['a1', 'a2']) { const i = ks.indexOf(k); if (i >= 0 && Math.hypot(d(k)[0] - m[0], d(k)[1] - m[1]) < 30) ks.splice(i, 1); } }
  const standing = Math.abs(A.p[1] - A.n[1]) > Math.abs(A.p[0] - A.n[0]);
  const at = (k, t) => { const v = lerp(A[k], B[k], t); return k === 'p' && standing && A.face != null ? [v[0] - 24, v[1] - 6] : v; }; // flèche du bassin : derrière le dos, pas sur le corps
  // le trajet réel suit l'arc du membre : on tourne autour de l'articulation parente
  const root = { a1: 'e1', a2: 'e2', f1: 'k1', f2: 'k2' };
  const arrows = ks.map((k) => {
    const p0 = at(k, 0); const p1 = at(k, 1); const r = root[k] ? at(root[k], 0.5) : null; const m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    const d = r ? [m[0] - r[0], m[1] - r[1]] : [0, 0]; const l = Math.hypot(d[0], d[1]) || 1; const bow = r ? far(k) * 0.32 : 0; const c = [m[0] + (d[0] / l) * bow, m[1] + (d[1] / l) * bow];
    const e = Math.atan2(p1[1] - c[1], p1[0] - c[0]); const w = (s) => `${r1(p1[0] - Math.cos(e + s) * 7)} ${r1(p1[1] - Math.sin(e + s) * 7)}`;
    const dd = `M${r1(p0[0])} ${r1(p0[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(p1[0])} ${r1(p1[1])}M${w(0.55)}L${r1(p1[0])} ${r1(p1[1])}L${w(-0.55)}`;
    return `<path class="f-arrow b" d="${dd}"/><path class="f-arrow" d="${dd}"/>`;
  }).join('');
  return `<svg class="fig" viewBox="8 -8 184 154" aria-hidden="true"><g class="ghost">${draw(id, 0)}</g>${draw(id, 1, { bare: true })}${arrows}</svg>`;
}

// Tête et épaules, pour la barre du haut et les messages
export const bust = (o = {}) => figure('step-jack', { box: '80 6 40 40', pose: 0, mood: 'joie', bare: true, cls: 'bust', ...o });

// Anime les personnages « live » tant qu'ils sont à l'écran (respecte « réduire les animations »)
let raf = 0;
export function animateFigures() { hydrateAll(); animate2d(); }
function animate2d() {
  cancelAnimationFrame(raf);
  for (const k of live.keys()) if (!document.querySelector(`svg[data-live="${k}"]`)) live.delete(k);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.querySelector('svg[data-live]')) return;
  let last = 0;
  const loop = (now) => {
    const els = document.querySelectorAll('svg[data-live]');
    if (!els.length) return;
    if (now - last > 32 && !document.hidden) {
      last = now;
      const wave = (ms) => (Math.max(-1, Math.min(1, Math.sin((now / ms) * Math.PI * 2 + Math.PI / 2) * 1.35)) + 1) / 2; // léger temps d'arrêt à chaque pose
      els.forEach((el) => { const f = live.get(el.dataset.live); if (!f) return; const slow = f.id === '@zen' || f.id === '@the' || f.id === '@bol'; el.innerHTML = draw(f.id, wave(f.id === '@salut' ? 1500 : slow ? 5200 : 3000), f.o); });
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
