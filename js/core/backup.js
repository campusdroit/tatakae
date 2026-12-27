// Sauvegarde : partage vers Fichiers ou iCloud Drive, sinon téléchargement, et rappel discret.
// Le fichier ne part que là où la personne l'envoie elle-même.
import { state, saveBackup } from './state.js';
import { exportAll } from './db.js';
import { me } from './account.js';
import { today, diffDays, longDate } from './dates.js';
import { icon } from './icons.js';
import { MODS, paused } from './pause.js';
import { openSheet, confirmSheet, toast } from './ui.js';
import { exportGps } from './trackdb.js';
import { native, shareFile } from './native.js';

const EVERY = 30; const SNOOZE = 14; // jours

export const lastBackup = () => (state.backup.at ? `Dernière sauvegarde : ${longDate(state.backup.at).toLowerCase()}.` : 'Aucune sauvegarde faite depuis cet appareil pour l’instant.');

// Rappel : après deux semaines d'usage, puis un mois après la dernière sauvegarde
export function backupDue(days, workouts) {
  if (MODS.every((m) => paused(m))) return false; // toute l'app en pause : le rappel attend la reprise
  const t = today(); const { at, later } = state.backup;
  if (later && diffDays(later, t) < SNOOZE) return false;
  if (at) return diffDays(at, t) >= EVERY;
  const first = [...days.map((d) => d.id), ...workouts.map((w) => w.date)].sort()[0];
  return !!first && diffDays(first, t) >= SNOOZE;
}
export const snoozeBackup = () => saveBackup({ later: today() });
const done = async () => { await saveBackup({ at: today(), later: null }); };

export function download(file) {
  const url = URL.createObjectURL(file); const a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
}

export async function backup({ withPhotos = false, after = () => {} } = {}) {
  const g = await exportGps().catch(() => null); // trajets GPS : seulement si la personne le veut, le domicile peut s'y lire
  const gps = g && (g.tracks.length || g.routes.length) && (await confirmSheet({ title: 'Ajouter tes trajets GPS ?', message: 'Le fichier contiendrait tes parcours et le tracé exact de tes sorties : ton domicile peut s’y lire. Sans eux, les distances et les durées sont sauvegardées, pas les cartes.', confirm: 'Avec mes trajets', cancel: 'Sans les trajets' })) ? g : null;
  const a = me(); // l'adresse aide à retrouver le compte ailleurs ; jamais le mot de passe, même protégé
  const json = JSON.stringify({ ...(await exportAll({ withPhotos })), ...(a ? { account: { email: a.email } } : {}), ...(gps ? { gps } : {}) });
  const file = new File([json], `tatakae-sauvegarde-${today()}${withPhotos ? '-complete' : ''}.json`, { type: 'application/json' });
  if (native) { if (await shareFile(file)) { await done(); toast('Sauvegarde créée'); after(); } return; }
  const save = async () => { download(file); await done(); toast('Sauvegarde créée'); after(); };
  if (!navigator.canShare?.({ files: [file] })) return save();
  // Le partage exige un geste juste avant : d'où ce second bouton, une fois le fichier prêt
  const sheet = openSheet({
    title: 'Ta sauvegarde est prête',
    body: `<p class="muted">Choisis « Enregistrer dans Fichiers », puis iCloud Drive : tu la retrouveras même si tu changes d’appareil. Ce fichier contient tes données personnelles, garde-le pour toi.</p>
      <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="share">${icon('upload')} Enregistrer ou partager</button><button class="btn secondary block" data-a="dl">${icon('download')} Télécharger le fichier</button></div>`,
    actions: {
      async share() {
        try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast('Partage impossible ici : utilise Télécharger', 'alert'); return; }
        await done(); sheet.close(); toast('Sauvegarde créée'); after();
      },
      async dl() { sheet.close(); await save(); },
    },
  });
}
