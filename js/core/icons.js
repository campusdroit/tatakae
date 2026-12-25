// Icônes au trait (24×24), dessinées pour TATAKAE. Couleur = currentColor.
const P = {
  ball: '<circle cx="12" cy="12" r="8.500"/><path d="M12 12c-1-4 .5-7 3-8M12 12c4-.5 7 1 8.300 3M12 12c-2 3.500-5 5-8 4.500M7 5c-1 3 0 6 5 7"/>',
  swim: '<circle cx="17" cy="8.500" r="2"/><path d="M4 13 10 7l4.500 5.500M3 16.500c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M3 20.500c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0"/>',
  bike: '<circle cx="5.500" cy="16" r="3.500"/><circle cx="18.500" cy="16" r="3.500"/><path d="M5.500 16 9 9h6l3.500 7M9 9l3.500 7L15 9M14 6h2.500M7.500 7H10"/>',
  dance: '<circle cx="13" cy="4.500" r="1.900"/><path d="M5 5.500 9.500 9l4-.5 5-4M13.500 8.500 12 14l4 2.500V21M12 14l-4 2-1.500 4.500"/>',
  stretch: '<circle cx="12" cy="5" r="2"/><path d="M12 8.500v6M12 10l-6 4M12 10l6 4M4 19.500c3 .5 5.500-1.500 8-5 2.500 3.500 5 5.500 8 5"/>',
  leaf: '<path d="M5 19C4 10 10 4.500 20 4.500 20 14 14.500 20 6.500 17.500"/><path d="M4 21c2-5 5-8 10-10.500"/>',
  plate: '<circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2"/><path d="M3 5v4a1.500 1.500 0 0 0 1.500 1.500V20M20.500 20V4c-1.500 1.500-2 5-2 8h2"/>',
  dumbbell: '<path d="M6.500 7v10M17.500 7v10M3.500 9.500v5M20.500 9.500v5M6.500 12h11"/>',
  love: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20Z"/>',
  home: '<path class="t" d="M5.600 14.500a7 7 0 1 1 12.800 0c-4 1.500-8.500-1.500-12.800 0Z"/><path d="M5.600 14.300a7 7 0 1 1 12.800 0M3 15.800c4.500-3 9 1.700 18-1M8 20c2.500-.8 5.500-.4 8-.8"/>',
  sport: '<circle class="t" cx="14" cy="4.900" r="2.200"/><path d="M4.500 11.500 8.500 8l5 1.500 2 3.500 4 .5M13.500 9.500 11 14l3.500 2.500L13 21M11 14l-2 3.500-5 .5"/>',
  food: '<path class="t" d="M3.500 11.500h17a8.500 8.500 0 0 1-17 0Z"/><path d="M8.500 20h7M9 8.300c-1.300-2 1-2.800 0-5M13.500 8.300c-1.300-2 1-2.800 0-5"/>',
  progress: '<path class="t" d="M6.500 16a5.500 5.500 0 0 1 11 0Z"/><path d="M6.500 16a5.500 5.500 0 0 1 11 0M3 16h18M8 20h8M12 7V3M9.500 5.300 12 2.900l2.500 2.400"/>',
  heart: '<circle class="t" cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="8.6"/><path d="M8.300 13.800c1.800 3 5.600 3 7.400 0M9 9.600h.01M15 9.600h.01"/>',
  scale: '<rect x="3.500" y="4" width="17" height="16.500" rx="4"/><path d="M7.500 10a6 6 0 0 1 9 0l-2.300 2.200h-4.400ZM12 11.800l1-2.600"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.3 7.5-5.3s6.2 1.7 7.5 5.3"/>',
  right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  filter: '<path d="M4 7.500h9M18 7.500h2M4 16.500h2M11 16.500h9"/><circle cx="15.500" cy="7.500" r="2.500"/><circle cx="8.500" cy="16.500" r="2.500"/>',
  up: '<path d="m5.5 14.5 6.5-6.5 6.5 6.5"/>',
  down: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  skip: '<path d="M6 5.5v13l9-6.5z"/><path d="M18 5v14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  flame: '<path d="M12 21c3.6 0 6-2.4 6-5.8 0-3.6-2.6-5.3-3.6-8.7-1.6 1.6-2 3.2-2 4.4-1-1-1.6-2.3-1.6-4.4C8 8.5 6 11.4 6 15.2 6 18.6 8.4 21 12 21Z"/>',
  drop: '<path d="M12 3.5s6 6.3 6 10.6a6 6 0 0 1-12 0C6 9.8 12 3.5 12 3.5Z"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
  spark: '<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9z"/><path d="M19 3.5v3M17.5 5h3"/>',
  chat: '<path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8z"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.5" r="3.5"/>',
  ruler: '<path d="M4 16 16 4l4 4L8 20z"/><path d="M8 12l1.5 1.5M11 9l1.5 1.5M14 6l1.5 1.5"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  alert: '<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  cart: '<path d="M3.5 5h2.2l2 10.5h10l2-7.5H7"/><circle cx="9" cy="19" r="1.2"/><circle cx="17" cy="19" r="1.2"/>',
  refresh: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V8h-3.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.3"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  bolt: '<path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  edit: '<path d="M5 19h3.5L19 8.5 15.5 5 5 15.5z"/><path d="m13.5 7 3.5 3.5"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r=".9"/><circle cx="4.8" cy="12" r=".9"/><circle cx="4.8" cy="17.5" r=".9"/>',
  star: '<path d="m12 4 2.4 5 5.4.7-4 3.7 1 5.4L12 16.2l-4.8 2.6 1-5.4-4-3.7 5.4-.7z"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  walk: '<circle cx="13" cy="4.8" r="1.6"/><path d="M9 21l2.5-6.5L14 17v4M11.5 14.5 12.5 9l-3 1.5L8 13.5M12.5 9l2 3.5 3 1"/>',
  bandage: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M10.5 11.5h.01M13.5 12.5h.01"/>',
  book: '<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  cycle: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16" fill="currentColor" fill-opacity=".18"/>',
  bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z"/><path d="M14 11l4-6.5"/>',
  arm: '<path d="M5 19c0-4 1-7 4-9l2-5h3l-1 5c2.5 0 5 1.5 6 4l-3 4c-1.5-1.3-3.5-1.5-5-.5"/>',
};

export function icon(name, cls = '') {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ic ${cls}">${P[name] || P.info}</svg>`;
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
export const ACT_ICONS = { walk: 'walk', dance: 'dance', bike: 'bike', swim: 'swim', team: 'ball', yoga: 'stretch', other: 'spark' };
