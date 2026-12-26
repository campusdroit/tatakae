// Distance mesurée par le GPS du téléphone, pendant une course et seulement si la personne l'active.
// Aucune position n'est enregistrée ni envoyée : la dernière sert à calculer les mètres, puis elle est oubliée.
// Limite : une app web ne reçoit plus de position quand l'écran est verrouillé.
const rad = (d) => (d * Math.PI) / 180;
export function between(a, b) { // mètres entre deux positions
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2; return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
}
// Ajoute une position { lat, lon, acc (m), t (s) } au compteur { m, last, gap }. Le tremblement du GPS à l'arrêt
// et les sauts impossibles ne comptent pas ; un trou de plus de 20 s est signalé (`gap`).
export function addFix(g, fix) {
  if (!(fix.acc <= 35)) return g; if (!g.last) return { ...g, last: fix };
  const dt = fix.t - g.last.t; if (dt <= 0) return g; const d = between(g.last, fix);
  if (d / dt > 8.5) return dt > 20 ? { ...g, last: fix, gap: true } : g; // plus de 30 km/h : erreur de mesure
  if (d < Math.max(5, Math.min(fix.acc, 20) * 0.6)) return g;
  return { ...g, m: g.m + d, last: fix, gap: g.gap || dt > 20 };
}
let id = null;
export const canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator;
export function watch(onFix, onError) {
  unwatch(); if (!canLocate) { onError(); return; }
  id = navigator.geolocation.watchPosition((p) => onFix({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, t: p.timestamp / 1000 }), (e) => { if (e.code === 1) onError(); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
export function unwatch() { if (id != null) navigator.geolocation.clearWatch(id); id = null; }
