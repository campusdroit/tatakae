// Icônes au trait (24×24), dessinées pour TATAKAE. Couleur = currentColor.
const P = {
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12c-1-4 .5-7 3-8M12 12c4-.5 7 1 8.3 3M12 12c-2 3.5-5 5-8 4.5M7 5c-1 3 0 6 5 7"/>',
  swim: '<circle class="t" cx="17" cy="8.5" r="2"/><path d="M4 13 10 7l4.5 5.5M3 16.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 20.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  bike: '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16 9 9h6l3.5 7M9 9l3.5 7L15 9M14 6h2.5M7.5 7H10"/>',
  dance: '<circle class="t" cx="13" cy="4.5" r="1.9"/><path d="M5 5.5 9.5 9l4-.5 5-4M13.5 8.5 12 14l4 2.5V21M12 14l-4 2-1.5 4.5"/>',
  stretch: '<circle class="t" cx="12" cy="5" r="2"/><path d="M12 8.5v6M12 10l-6 4M12 10l6 4M4 19.5c3 .5 5.5-1.5 8-5 2.5 3.5 5 5.5 8 5"/>',
  leaf: '<path class="t" d="M5 19C4 10 10 4.5 20 4.5 20 14 14.5 20 6.5 17.5"/><path d="M4 21c2-5 5-8 10-10.5"/>',
  plate: '<circle class="t" cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2"/><path d="M3 5v4a1.5 1.5 0 0 0 1.5 1.5V20M20.5 20V4c-1.5 1.5-2 5-2 8h2"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  love: '<path class="t" d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z"/>',
  home: '<path class="t" d="M5.6 14.5a7 7 0 1 1 12.8 0c-4 1.5-8.5-1.5-12.8 0Z"/><path d="M5.6 14.3a7 7 0 1 1 12.8 0M3 15.8c4.5-3 9 1.7 18-1M8 20c2.5-.8 5.5-.4 8-.8"/>',
  sport: '<circle class="t" cx="14" cy="4.9" r="2.2"/><path d="M4.5 11.5 8.5 8l5 1.5 2 3.5 4 .5M13.5 9.5 11 14l3.5 2.5L13 21M11 14l-2 3.5-5 .5"/>',
  food: '<path class="t" d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M8.5 20h7M9 8.3c-1.3-2 1-2.8 0-5M13.5 8.3c-1.3-2 1-2.8 0-5"/>',
  progress: '<path class="t" d="M6.5 16a5.5 5.5 0 0 1 11 0Z"/><path d="M6.5 16a5.5 5.5 0 0 1 11 0M3 16h18M8 20h8M12 7V3M9.5 5.3 12 2.9l2.5 2.4"/>',
  heart: '<circle class="t" cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="8.6"/><path d="M8.3 13.8c1.8 3 5.6 3 7.4 0M9 9.6h.01M15 9.6h.01"/>',
  scale: '<rect class="t" x="3.5" y="4" width="17" height="16.5" rx="4"/><path d="M7.5 10a6 6 0 0 1 9 0l-2.3 2.2h-4.4ZM12 11.8l1-2.6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
  user: '<circle class="t" cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.3 7.5-5.3s6.2 1.7 7.5 5.3"/>',
  right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  search: '<circle class="t" cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.7 4.7"/>',
  filter: '<path d="M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9"/><circle cx="15.5" cy="7.5" r="2.5"/><circle cx="8.5" cy="16.5" r="2.5"/>',
  up: '<path d="m5.5 14.5 6.5-6.5 6.5 6.5"/>',
  down: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  skip: '<path d="M6 5.5v13l9-6.5z"/><path d="M18 5v14"/>',
  clock: '<circle class="t" cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  flame: '<path class="t" d="M12 21c3.6 0 6-2.4 6-5.8 0-3.6-2.6-5.3-3.6-8.7-1.6 1.6-2 3.2-2 4.4-1-1-1.6-2.3-1.6-4.4C8 8.5 6 11.4 6 15.2 6 18.6 8.4 21 12 21Z"/>',
  drop: '<path class="t" d="M12 3.5s6 6.3 6 10.6a6 6 0 0 1-12 0C6 9.8 12 3.5 12 3.5Z"/>',
  moon: '<path class="t" d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
  spark: '<path class="t" d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9z"/><path d="M19 3.5v3M17.5 5h3"/>',
  chat: '<path class="t" d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8z"/>',
  camera: '<path class="t" d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.5"/>',
  ruler: '<path d="M4 16 16 4l4 4L8 20z"/><path d="M8 12l1.5 1.5M11 9l1.5 1.5M14 6l1.5 1.5"/>',
  trophy: '<path class="t" d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  alert: '<path class="t" d="M12 4 3 19.5h18z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  calendar: '<rect class="t" x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  cart: '<path class="t" d="M6.3 8h13.4l-2 7.5h-10Z"/><path d="M3.5 5h2.2l2 10.5h10l2-7.5H6.3"/><circle cx="9" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>',
  refresh: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V8h-3.5"/>',
  info: '<circle class="t" cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.3"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  bolt: '<path class="t" d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  edit: '<path class="t" d="M5 19h3.5L19 8.5 15.5 5 5 15.5z"/><path d="m13.5 7 3.5 3.5"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  star: '<path class="t" d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2l-4.8 2.6 1-5.4-4-3.7 5.4-.7z"/>',
  target: '<circle class="t" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  walk: '<circle class="t" cx="13" cy="4.8" r="1.6"/><path d="M9 21l2.5-6.5L14 17v4M11.5 14.5 12.5 9l-3 1.5L8 13.5M12.5 9l2 3.5 3 1"/>',
  bandage: '<rect class="t" x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M10.5 11.5h.01M13.5 12.5h.01"/>',
  peak: '<path class="t" d="M3 19 9.5 7l3.5 6 2-3 6 9z"/><path d="M3 19 9.5 7l3.5 6 2-3 6 9zM8 10l1.5 1.5L11 10"/>',
  book: '<path class="t" d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9"/>',
  lock: '<rect class="t" x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  cycle: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16" fill="currentColor" fill-opacity=".18"/>',
  bowl: '<path class="t" d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M14 11l4-6.5"/>',
  history: '<path class="t" d="M4.6 9.2a8 8 0 1 1-.6 3.6"/><path d="M4.6 4.5v4.7h4.7M12 8v4.3l3 1.9"/>',
  wallet: '<path class="t" d="M4 8.5h14.5A1.5 1.5 0 0 1 20 10v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18Z"/><path d="M4 8.5V7a2 2 0 0 1 1.5-1.9L15.5 3v5.5M20 12.2h-3.7a1.8 1.8 0 0 0 0 3.6H20"/>',
  calc: '<rect class="t" x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 7.5h7M8.7 12h.01M12 12h.01M15.3 12h.01M8.7 16.2h.01M12 16.2h.01M15.3 16.2h.01"/>',
  route: '<circle class="t" cx="6.5" cy="18" r="2.3"/><path d="M8.8 18h6.7a3.2 3.2 0 0 0 0-6.4h-7a3.2 3.2 0 0 1 0-6.4H14"/><path class="t" d="M14 3v4.6l4.6-2.3Z"/>',
  arm: '<path d="M5 19c0-4 1-7 4-9l2-5h3l-1 5c2.5 0 5 1.5 6 4l-3 4c-1.5-1.3-3.5-1.5-5-.5"/>',
};

export function icon(name, cls = '') {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ic ${cls}">${P[name] || P.info}</svg>`;
}

// Habitudes : une icône dessinée. L'emoji enregistré (données existantes) sert de repli
// pour une habitude personnelle créée avant l'arrivée des icônes.
const HABIT = { move10: 'walk', dinner21: 'plate', outside: 'leaf', bed: 'moon', stretch: 'stretch' };
export const HABIT_ICONS = ['star', 'walk', 'leaf', 'moon', 'drop', 'book', 'love', 'sun', 'plate', 'stretch'];
export function habitIcon(h) {
  const name = h.icon || HABIT[h.id];
  if (name) return icon(name);
  return h.emoji && h.emoji !== '⭐' ? `<span class="own">${h.emoji.replace(/[<>&"]/g, '')}</span>` : icon('star');
}
export const ACT_ICONS = { run: 'sport', walk: 'walk', hike: 'peak', dance: 'dance', bike: 'bike', swim: 'swim', team: 'ball', racket: 'spark', yoga: 'stretch', pilates: 'stretch', other: 'spark' };
