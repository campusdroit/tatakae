// Mon avatar : quelques choix, aperçu immédiat, enregistré à chaque toucher.
// Rangé dans les réglages (settings.avatar), sans lien avec le profil physique ni la santé.
import { SKINS, HAIRS, CUTS, OUTFITS, COLORS, DEFAULT_AVATAR, getAvatar } from '../art/avatar.js';
import { figure } from '../art/figure.js';
import { topbar, edge } from '../core/layout.js';
import { state, saveSettings } from '../core/state.js';
import { toast } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { app } from '../app.js';

const HEAD = '77 -3 46 46'; const BODY = '58 -4 84 152';
const group = (title, cls, inner) => `<section class="sec" role="group" aria-label="${title}"><h2 class="av-h">${title}</h2><div class="${cls}">${inner}</div></section>`;
const tile = (k, v, label, box, more = {}) => { const a = getAvatar(); return `<button class="av-tile" data-a="avSet" data-k="${k}" data-v="${v}" aria-pressed="${a[k] === v}">${figure('step-jack', { avatar: { ...a, ...more, [k]: v }, pose: 0, box, bare: true })}<span>${label}</span></button>`; };
const dot = (k, v, label, c1, c2 = c1) => `<button class="av-dot" data-a="avSet" data-k="${k}" data-v="${v}" aria-pressed="${getAvatar()[k] === v}" aria-label="${label}" title="${label}"><svg viewBox="0 0 40 40" aria-hidden="true">${c1 === c2 ? `<circle cx="20" cy="20" r="16" fill="${c1}"/>` : `<path d="M20 4a16 16 0 0 0 0 32Z" fill="${c1}"/><path d="M20 4a16 16 0 0 1 0 32Z" fill="${c2}"/>`}</svg></button>`;

// Les six choix, réutilisés par la mise en route (js/screens/onboarding.js)
export function avatarParts() {
  const name = (list) => (k) => list[k][0]; const a = getAvatar();
  const legend = (t, v) => `${t}<small>${v}</small>`;
  const dots = (title, key, list, two) => `<section class="sec" role="group" aria-label="${title}"><h2 class="av-h">${legend(title, name(list)(a[key]))}</h2><div class="av-dots">${Object.entries(list).map(([v, x]) => dot(key, v, x[0], x[1], two ? x[2] : x[1])).join('')}</div></section>`;
  return { perso: group('Personnage', 'av-tiles two', tile('body', 'f', 'Féminin', BODY) + tile('body', 'm', 'Masculin', BODY)), coupe: group('Coiffure', 'av-tiles', Object.entries(CUTS).map(([v, l]) => tile('cut', v, l, HEAD)).join('')), cheveux: dots('Couleur des cheveux', 'hair', HAIRS), teint: dots('Teint', 'skin', SKINS), tenue: group('Tenue', 'av-tiles', Object.entries(OUTFITS).map(([v, l]) => tile('outfit', v, l, BODY)).join('')), couleurs: dots('Couleurs de la tenue', 'color', COLORS, true) };
}
export function avatarView() {
  return `<div class="av"><header class="stage av-stage">${topbar({ back: 'reglages' })}
      <div class="av-pair" aria-hidden="true">${figure('@salut', { live: true, box: '58 -4 92 150' })}${figure('goblet-squat', { live: true, box: '58 -4 92 150' })}</div>${edge}</header>
    <div class="wrap"><h1 style="margin-top:var(--sp-4)">Mon avatar</h1><p class="muted" style="margin-top:var(--sp-3)">Il t’accompagne dans toute l’app. Les démonstrations 3D des exercices reprennent sa coiffure, ses couleurs et sa tenue. Chaque choix est enregistré tout de suite.</p>
      ${Object.values(avatarParts()).join('\n      ')}
      <section class="sec"><a class="list-item" href="#/coach/reglage"><span class="thumb sage">${icon('settings')}</span><span class="grow"><span class="nm">Adapter le coach à mon corps</span><br><span class="subtle">Sexe, cycle, niveau. L’apparence, elle, ne change aucun conseil.</span></span>${icon('right', 'chev')}</a></section>
      <button class="txt-btn" data-a="avReset" style="margin-top:var(--sp-4)">Revenir à l’apparence de départ</button></div></div>`;
}

export const avatarActions = {
  async avSet(el) {
    const { k, v } = el.dataset;
    await saveSettings({ avatar: { ...getAvatar(), [k]: v } });
    if (k === 'body' && !state.profile.physio?.at) toast('Et pour des conseils adaptés ?', 'settings', { label: 'Régler le coach', run: () => app.go('coach/reglage') });
    await app.refresh(); document.querySelector(`[data-k="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  },
  async avReset() { const before = state.settings.avatar; await saveSettings({ avatar: { ...DEFAULT_AVATAR } }); if (before) toast('Apparence de départ remise'); app.refresh(); },
};
