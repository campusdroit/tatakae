// « Nouvelle version disponible » : propose la mise à jour sans fermer l'app.
// L'app s'ouvre depuis sa copie locale (sw.js) ; une nouvelle version se prépare en arrière-plan et
// attend. Rien ne se recharge tout seul : c'est la personne qui touche « Mettre à jour », sinon la
// version s'installe à la prochaine vraie fermeture de l'app.
import { icon } from './icons.js';

const BUSY = ['seance', 'live', 'marche', 'course', 'sortie'];  // jamais pendant une séance ou une marche
let reg = null; let later = false; let last = 0;

export function showUpdate() {
  const bar = document.querySelector('.update');
  const on = reg?.waiting && !later && !BUSY.includes(location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]);
  if (!on) { bar?.remove(); return; }
  if (bar) return;
  const d = document.createElement('div'); d.className = 'update'; d.setAttribute('role', 'status');
  d.innerHTML = `<span class="grow">Nouvelle version disponible</span><button class="btn small" type="button">Mettre à jour</button><button class="icon-btn ghost" type="button" aria-label="Plus tard">${icon('x')}</button>`;
  const [go, no] = d.querySelectorAll('button');
  go.onclick = () => {
    go.disabled = true; go.textContent = 'Un instant…';
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    if (reg.waiting) reg.waiting.postMessage('maj'); else location.reload();
    setTimeout(() => location.reload(), 4000); // si l'appareil ne prévient pas
  };
  no.onclick = () => { later = true; showUpdate(); };
  document.body.append(d);
}

function check() {
  if (document.visibilityState !== 'visible' || Date.now() - last < 20000) return;
  last = Date.now(); reg.update().catch(() => { /* hors ligne : on réessaiera */ });
}

export function watchUpdates(r) {
  reg = r; showUpdate();
  reg.addEventListener('updatefound', () => {
    const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate(); });
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { later = false; check(); showUpdate(); } });
  window.addEventListener('focus', check); window.addEventListener('online', check);
  setInterval(check, 5 * 60000);
}
