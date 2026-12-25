// Carte des muscles : face et dos, en aplats. Principaux en corail, secondaires en pêche.
const e = (cx, cy, rx, ry, r = 0) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${cx} ${cy})"` : ''}/>`;
const pair = (c, dx, ...a) => { const [cy, rx, ry, r = 0] = a; return e(c - dx, cy, rx, ry, r) + e(c + dx, cy, rx, ry, -r); };
const F = 32; const B = 98;
const AREAS = {
  pecs: pair(F, 6, 33, 6, 4.6), deltoides: pair(F, 14.5, 29, 4.2, 5), biceps: pair(F, 17.5, 41, 3, 6.5, 8), avantbras: pair(F, 20.5, 56, 2.6, 6.5, 8),
  abdos: `<rect x="27.500" y="40" width="9" height="20" rx="4"/>`, obliques: pair(F, 8, 51, 2.4, 7.5, -5), quadris: pair(F, 6.5, 82, 4.6, 13),
  flechisseurs: pair(F, 5.5, 66, 2.6, 4.6, -12), adducteurs: pair(F, 2.6, 80, 1.9, 9), tibial: pair(F, 7, 109, 2.6, 9),
  coeur: '<path d="M35 38c-4-2.600-6-5-6-7.300a3 3 0 0 1 6-1.200 3 3 0 0 1 6 1.200c0 2.300-2 4.700-6 7.300Z"/>',
  trapezes: `<path d="M${B} 22l8 8-5 6-3 11-3-11-5-6Z"/>`, deltArr: pair(B, 14.5, 29, 4.2, 5), dorsaux: pair(B, 7, 43, 4.4, 8.5, -10), lombaires: pair(B, 3, 56, 2.4, 5.5),
  triceps: pair(B, 17.500, 41, 3, 6.5, 8), fessiers: pair(B, 5.6, 68, 5.4, 6), moyen: pair(B, 9.500, 61, 3.4, 3.4), ischios: pair(B, 6.5, 86, 4.4, 11), mollets: pair(B, 7, 109, 3.6, 8),
};
const body = (c) => `<circle cx="${c}" cy="11" r="7"/><path d="M${c} 17v6"/><path class="tr" d="M${c - 12} 27h24l-4 24 3 14h-22l3-14Z"/><path class="lm" d="M${c - 15} 29l-4 20-3 19M${c + 15} 29l4 20 3 19"/><path class="lg" d="M${c - 6} 68l-1 26-.500 27M${c + 6} 68l1 26 .500 27"/>`;

export function muscleMap(prim, sec = []) {
  const draw = (list, cls) => list.filter((m) => AREAS[m]).map((m) => `<g class="${cls}">${AREAS[m]}</g>`).join('');
  return `<svg class="mus" viewBox="0 0 130 128" aria-hidden="true"><g class="mb">${body(F)}${body(B)}</g>${draw(sec, 'm2')}${draw(prim, 'm1')}</svg>`;
}
