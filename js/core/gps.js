// Mètres entre deux positions, et présence du GPS. L'écoute de la position est dans js/core/outing.js, nulle part ailleurs.
import { native } from './native.js';

const rad = (d) => (d * Math.PI) / 180;
export function between(a, b) { // mètres entre deux positions
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const canLocate = native || (typeof navigator !== 'undefined' && 'geolocation' in navigator);
