// Petits services de l'appareil partagés par les écrans de séance : son et écran allumé.
import { native, ask } from './native.js';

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
export const canBuzz = native || (typeof navigator !== 'undefined' && 'vibrate' in navigator); // absent sur iPhone, sauf dans l'app
export function buzz(pattern) { if (native) { ask('vibre'); return; } try { if (canBuzz) navigator.vibrate(pattern); } catch (_) { /* */ } }
export async function keepAwake() {
  if (native) { ask('eveil', { on: true }); return; }
  try { if ('wakeLock' in navigator && (!wakeLock || wakeLock.released)) wakeLock = await navigator.wakeLock.request('screen'); } catch (_) { /* */ }
}
export function releaseAwake() { if (native) { ask('eveil', { on: false }); return; } try { wakeLock && wakeLock.release(); } catch (_) { /* */ } wakeLock = null; }
