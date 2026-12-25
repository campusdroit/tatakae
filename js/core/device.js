// Petits services de l'appareil partagés par les écrans de séance : son et écran allumé.
let wakeLock = null; let audio = null;
export function beep(freq = 880, ms = 160) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(); const g = audio.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000);
    o.start(); o.stop(audio.currentTime + ms / 1000);
  } catch (_) { /* son indisponible */ }
}
export const canBuzz = typeof navigator !== 'undefined' && 'vibrate' in navigator; // absent sur iPhone
export function buzz(pattern) { try { if (canBuzz) navigator.vibrate(pattern); } catch (_) { /* */ } }
export async function keepAwake() {
  try { if ('wakeLock' in navigator && (!wakeLock || wakeLock.released)) wakeLock = await navigator.wakeLock.request('screen'); } catch (_) { /* */ }
}
export function releaseAwake() { try { wakeLock && wakeLock.release(); } catch (_) { /* */ } wakeLock = null; }
