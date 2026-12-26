// Crédits : personnage 3D des démonstrations d'exercices, cartes.
import { banner, page, sec } from '../core/layout.js';

export function creditsView() {
  return page(banner({ tone: 'plain', back: 'reglages', title: 'Crédits', sub: 'Merci aux personnes qui partagent leur travail librement.' }), `
    ${sec('Démonstrations 3D des exercices', `<p class="muted" style="margin:0">Corps, vêtements et cheveux construits à partir des données de <a href="https://github.com/makehumancommunity/makehuman" target="_blank" rel="noopener noreferrer">MakeHuman</a>, placées dans le domaine public (CC0). Les mouvements ont été créés pour TATAKAE.</p>`)}
    ${sec('Cartes et parcours', `<p class="muted" style="margin:0">${[['https://openfreemap.org', 'OpenFreeMap'], ['https://www.openmaptiles.org/', 'OpenMapTiles'], ['https://www.openstreetmap.org/copyright', 'OpenStreetMap']].map(([u, n]) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${n}</a>`).join(', ')} pour les cartes (données © les contributeurs d’OpenStreetMap, licence ODbL). <a href="https://geoservices.ign.fr" target="_blank" rel="noopener noreferrer">IGN, Géoplateforme</a> pour les chemins, l’altitude et la recherche de lieux en France. Affichage par <a href="https://maplibre.org" target="_blank" rel="noopener noreferrer">MapLibre</a> (licence BSD-3).</p>`)}`, 'narrow');
}
