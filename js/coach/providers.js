// Fournisseurs du coach.
//
// Aujourd'hui : un coach LOCAL (règles + tes données), gratuit, hors ligne,
// qui n'envoie rien sur Internet.
//
// Demain (après validation) : un fournisseur IA. Règles de conception :
//  - appelé UNIQUEMENT quand tu poses une question (jamais en arrière-plan) ;
//  - la clé API ne doit JAMAIS être dans le code du navigateur : elle vit sur
//    un petit serveur relais (ex. fonction serverless) protégé, qui reçoit la
//    question + un résumé anonymisé de tes données (voir buildContext) ;
//  - tu vois et valides ce qui est envoyé.

import { localAnswer } from './engine.js';

export const LocalProvider = {
  id: 'local',
  label: 'Coach local, sans IA ni réseau',
  // `data` reste sur l'appareil : seul le coach local y a accès
  async ask(question, context, data, memory) { return localAnswer(question, { ...context, ...data }, memory); },
};

// Gabarit pour plus tard : NON ACTIVÉ.
export const RemoteAIProvider = {
  id: 'remote-ai',
  label: 'Coach IA (non activé)',
  enabled: false,
  endpoint: null, // URL de TON relais sécurisé, jamais une clé API ici
  async ask(question, context) {
    if (!this.enabled || !this.endpoint) throw new Error('Le coach IA n’est pas activé.');
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context }),
    });
    if (!res.ok) throw new Error('Le coach IA ne répond pas pour le moment.');
    return (await res.json()).answer;
  },
};

export function activeProvider() {
  return RemoteAIProvider.enabled ? RemoteAIProvider : LocalProvider;
}

export function providerStatus() {
  return {
    label: activeProvider().label,
    details: `
      <p>Le coach actuel fonctionne <b>sans intelligence artificielle</b> : il lit tes données sur l’appareil (séances, records, menus, placards, blessures, check-ins) et te répond avec des phrases préparées. S’il ne comprend pas, il te le dit. Il est gratuit et ne contacte aucun serveur.</p>
      <p>L’architecture est prête pour brancher une vraie IA plus tard, <b>à ta demande uniquement</b> : jamais de requête automatique en arrière-plan, et aucune clé API dans l’application. Cela demandera un petit serveur relais et un abonnement à une API d’IA (payant à l’usage). Rien ne sera activé sans ton accord.</p>`,
  };
}
