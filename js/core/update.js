// « Nouvelle version disponible » : propose la mise à jour sans fermer l'app.
// version.txt est écrit par « Mettre en ligne.command » à chaque publication ; aucune donnée n'est envoyée.
// Rien ne se recharge tout seul : c'est la personne qui touche « Mettre à jour ».
import { icon } from './icons.js';

const KEY = 'elan-version';                 // dernière version ouverte en ligne sur cet appareil
const BUSY = ['seance', 'live', 'marche'];  // jamais pendant une séance ou une marche
let mine = null; let found = null; let later = null; let last = 0;

const read = () => fetch('version.txt', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''))
  .then((t) => (/^\d{14}$/.test(t.trim()) ? t.trim() : null)).catch(() => null);
const store = (v) => { try { if (v) localStorage.setItem(KEY, v); return localStorage.getItem(KEY); } catch { return v || null; } };

export function showUpdate() {
  const bar = document.querySelector('.update');
  const on = found && found !== later && !BUSY.includes(location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]);
  if (!on) { bar?.remove(); return; }
  if (bar) return;
  const d = document.createElement('div'); d.className = 'update'; d.setAttribute('role', 'status');
  d.innerHTML = `<span class="grow">Nouvelle version disponible</span><button class="btn small" type="button">Mettre à jour</button><button class="icon-btn ghost" type="button" aria-label="Plus tard">${icon('x')}</button>`;
  const [go, no] = d.querySelectorAll('button');
  go.onclick = () => { go.disabled = true; go.textContent = 'Un instant…'; location.reload(); };
  no.onclick = () => { later = found; showUpdate(); };
  document.body.append(d);
}

async function check() {
  if (document.visibilityState !== 'visible' || Date.now() - last < 20000) return;
  last = Date.now();
  const v = await read();
  if (!v) return;
  mine ||= store() || store(v); // ouverte hors ligne : on compare à la dernière version connue
  found = v !== mine ? v : null;
  showUpdate();
}

export async function watchUpdates() {
  if (!window.isSecureContext) return;
  // Ouverte en ligne, l'app vient d'être chargée depuis le site : c'est la version du moment
  const v = await read(); if (v) { mine = v; store(v); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { later = null; check(); } });
  window.addEventListener('focus', check); window.addEventListener('online', check);
  setInterval(check, 5 * 60000);
}
