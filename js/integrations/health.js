// Apple Santé — état et architecture prévue.
//
// Une application web (PWA) N'A PAS accès à HealthKit : Apple ne le permet
// qu'aux applications natives. TATAKAE ne prétend donc pas lire ces données.
//
// Évolutions possibles, sans réécrire l'app :
//  1. Raccourci iOS (app Raccourcis) qui lit pas / sommeil dans Santé et
//     produit un petit fichier JSON au format HealthSample[] ci-dessous,
//     importé ensuite dans TATAKAE. Gratuit, aucune donnée ne quitte l'iPhone.
//  2. Emballer TATAKAE dans une coque native (Capacitor + plugin HealthKit) :
//     même code web, plus une autorisation HealthKit explicite. Nécessite
//     Xcode et un compte développeur Apple pour l'installer durablement.
//
// Format d'échange prévu (une ligne par jour) :
//   { date: 'AAAA-MM-JJ', steps?: number, sleepHours?: number, activeMinutes?: number, source: 'apple-health' }

export const HEALTH_INTEGRATION_NOTES = `
  <p><b>Pourquoi ce n’est pas encore connecté ?</b> Apple réserve l’accès à Santé (HealthKit) aux applications natives. Une application web comme TATAKAE ne peut pas le lire directement — et TATAKAE ne fera jamais semblant.</p>
  <p><b>Ce qui est prévu :</b></p>
  <ul class="dots">
    <li><b>Option simple :</b> un raccourci iOS qui exporte tes pas et ton sommeil vers TATAKAE, sans que rien ne quitte ton iPhone.</li>
    <li><b>Option complète :</b> une version « app native » de TATAKAE (même interface) qui demande ton autorisation à Santé.</li>
  </ul>
  <p>En attendant, tu peux noter ton sommeil dans <b>Bien-être</b> en quelques secondes.</p>`;

// Point d'entrée futur : normalise des échantillons importés vers les fiches jour.
export function normalizeHealthSamples(samples) {
  return (Array.isArray(samples) ? samples : [])
    .filter((s) => s && /^\d{4}-\d{2}-\d{2}$/.test(s.date))
    .map((s) => ({
      date: s.date,
      steps: Number.isFinite(s.steps) ? s.steps : undefined,
      sleepHours: Number.isFinite(s.sleepHours) ? s.sleepHours : undefined,
      activeMinutes: Number.isFinite(s.activeMinutes) ? s.activeMinutes : undefined,
    }));
}
