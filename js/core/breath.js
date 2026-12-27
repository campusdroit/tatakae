// Rythmes de la respiration guidée (js/screens/breath.js) : aucun souffle retenu, expiration toujours plus longue.
// [nom, à quoi ça ressemble, inspire (s), expire (s)]
export const PACES = { douce: ['Toute douce', 'Pour commencer', 3, 5], calme: ['Calme', 'L’expiration plus longue', 4, 6], lente: ['Lente', 'Quand tu as l’habitude', 5, 7] };
export const TIMES = [2, 3, 5];
// Où en est le souffle après `s` secondes : { up, left } ; la séance finit toujours sur une expiration complète
export function phaseAt(s, pace) { const [, , a, b] = PACES[pace]; const x = s % (a + b); return x < a ? { up: true, left: Math.ceil(a - x), p: x / a } : { up: false, left: Math.ceil(a + b - x), p: 1 - (x - a) / b }; }
export const lengthOf = (min, pace) => { const c = PACES[pace][2] + PACES[pace][3]; return Math.round((min * 60) / c) * c; };
