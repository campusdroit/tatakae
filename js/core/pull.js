// Tirer vers le bas depuis le haut de la page pour rafraîchir.
// Seulement dans l'app installée sur iPhone et iPad : ailleurs, le navigateur le fait déjà lui-même.
// Le geste reste celui d'iOS : on lit l'élan (défilement négatif), sans jamais bloquer ni imiter le doigt.
import { topSheet } from './ui.js';

const PULL = 72; // points à tirer avant que relâcher rafraîchisse

// Une saisie pas encore enregistrée serait perdue : dans ce cas, la page est souple mais ne se recharge pas
const typing = (view) => !!document.activeElement?.matches?.('input, textarea, select')
  || [...view.querySelectorAll('input, textarea')].some((e) => (/^(checkbox|radio)$/.test(e.type) ? e.checked !== e.defaultChecked : e.type !== 'file' && e.value !== e.defaultValue));

export function watchPull({ view, refresh, busy }) {
  if (navigator.standalone !== true) return;
  const el = document.createElement('div'); el.className = 'pull'; el.setAttribute('role', 'status'); el.innerHTML = '<i aria-hidden="true"></i><span class="sr-only"></span>';
  document.body.append(el);
  let down = false; let armed = false; let running = false;
  const allowed = () => !running && !busy() && !topSheet() && !view.querySelector('iframe') && !typing(view);
  const show = (p) => { el.style.setProperty('--p', p); el.classList.toggle('on', p > 0); };

  addEventListener('touchstart', (e) => { down = e.touches.length === 1 && window.scrollY <= 0 && allowed(); armed = false; }, { passive: true });
  addEventListener('scroll', () => {
    if (!down || running) return;
    const p = Math.min(1, Math.max(0, -window.scrollY / PULL)); armed = p === 1; show(p);
  }, { passive: true });
  const end = async (ok) => {
    if (!down) return; down = false;
    if (!ok || !armed || !allowed()) { armed = false; show(0); return; }
    armed = false; running = true; show(1); el.classList.add('run'); el.lastChild.textContent = 'Actualisation';
    navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}); // une nouvelle version se propose, sans s'installer seule
    const t0 = Date.now(); // la page revient d'abord à sa place, pour ne pas couper l'élan
    while (Date.now() - t0 < 600 || (window.scrollY < 0 && Date.now() - t0 < 1500)) await new Promise((f) => setTimeout(f, 50));
    try { if (!busy() && !topSheet() && !typing(view)) await refresh(); } finally { running = false; show(0); el.classList.remove('run'); el.lastChild.textContent = ''; }
  };
  addEventListener('touchend', () => end(true), { passive: true });
  addEventListener('touchcancel', () => end(false), { passive: true });
}
