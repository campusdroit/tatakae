// Dans l'app iPhone (dossier ios/), la page demande à l'iPhone ce que le web ne sait pas faire :
// GPS écran verrouillé, partage d'un fichier, vibration. Sur le web, `native` est faux et rien d'ici n'est utilisé.
const port = globalThis.webkit?.messageHandlers?.tatakae;
export const native = !!port;
export const ask = (cmd, d = {}) => port.postMessage({ cmd, ...d });
const ears = new Set();
export const hear = (f) => { ears.add(f); return () => ears.delete(f); };
if (native) globalThis.tkNatif = (what, d) => ears.forEach((f) => f(what, d));

// Partage par la feuille de l'iPhone. Vrai si la personne est allée au bout.
export const shareFile = async (file) => ask('partage', { nom: file.name, texte: await file.text() });
export const here = async () => { const p = await ask('position'); return [p.lon, p.lat]; };
