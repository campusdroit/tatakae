// Crédits : origine du personnage 3D des démonstrations d'exercices.
import { banner, page, sec } from '../core/layout.js';

export function creditsView() {
  return page(banner({ tone: 'plain', back: 'reglages', title: 'Crédits', sub: 'Merci aux personnes qui partagent leur travail librement.' }), `
    ${sec('Démonstrations 3D des exercices', `<p class="muted" style="margin:0">Corps, vêtements et cheveux construits à partir des données de <a href="https://github.com/makehumancommunity/makehuman" target="_blank" rel="noopener noreferrer">MakeHuman</a>, placées dans le domaine public (CC0). Les mouvements ont été créés pour TATAKAE.</p>`)}`, 'narrow');
}
