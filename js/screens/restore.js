// Restaurer une sauvegarde : le fichier est vérifié, l'effet est annoncé, une copie de sécurité est faite,
// puis tout s'enregistre d'un seul bloc sur cet appareil. La dernière restauration s'annule.
import { STORES, parseBackup, readAll, writeRows, makeCopy, getCopy, dropCopy, putBack } from '../core/db.js';
import { DEVICE_KEYS, mergeAll, summary } from '../core/merge.js';
import { me } from '../core/account.js';
import { validGps, importGps } from '../core/trackdb.js';
import { esc, plural, openSheet, confirmSheet, toast } from '../core/ui.js';
import { longDate } from '../core/dates.js';

const day = (iso) => longDate(new Date(iso).toLocaleDateString('fr-CA')).toLowerCase();
export function inside(s) {
  const l = [[s.days, 'jour noté', 'jours notés'], [s.workouts, 'activité', 'activités'], [s.measurements, 'mesure', 'mesures'], [s.plans, 'semaine de menus', 'semaines de menus'], [s.photos, 'photo', 'photos']].filter(([n]) => n).map(([n, a, b]) => plural(n, a, b));
  return l.length ? l.join(', ') : 'profil et réglages';
}
const failed = (err) => { console.error(err); openSheet({ title: 'Sauvegarde non restaurée', body: `<p>${esc(err.message)}</p><p class="muted">Rien n’a été modifié : tes données actuelles sont intactes. Essaie avec une autre sauvegarde.</p>` }); };

export async function readFile(file) {
  let json; try { json = JSON.parse(await file.text()); } catch { throw new Error('Ce fichier est abîmé ou incomplet.'); }
  return { ...(await parseBackup(json)), gps: validGps(json.gps) ? json.gps : null };
}
// Trajets GPS du fichier, s'il en a : ajoutés à part, sans jamais remplacer ceux d'ici
const addGps = async (b) => { if (b.gps) await importGps(b.gps).catch((e) => { console.error(e); toast('Les trajets GPS n’ont pas pu être ajoutés', 'alert'); }); };
// Compléter : ajoute et réunit, sans rien retirer
async function complete(m, b) { await makeCopy('restauration'); await writeRows(m.rows); await addGps(b); }
// Remplacer : revient à la sauvegarde. Ce que le fichier ne contient pas du tout (les photos, souvent) reste en place
async function replace(b, here) {
  await makeCopy('restauration');
  const clear = Object.values(STORES).filter((s) => b.data[s]);
  const keep = (here.kv || []).filter((r) => DEVICE_KEYS.includes(r.key) || r.key === 'onboarded').map((r) => ['kv', r]);
  await writeRows([...(b.data.kv ? keep : []), ...Object.entries(b.data).flatMap(([s, l]) => l.map((r) => [s, r]))], clear); await addGps(b);
}
// Appareil ou compte encore vide : la sauvegarde s'installe directement
export async function install(b) { await writeRows(mergeAll(await readAll(), b.data).rows); await addGps(b); }

export async function restore(file, after) {
  let b; let here; let m;
  try { b = await readFile(file); here = await readAll(); m = mergeAll(here, b.data); } catch (err) { failed(err); return; }
  const mine = summary(here); const s = summary(b.data); const who = me();
  const other = b.account?.email && who && b.account.email !== who.email;
  const run = async (fn, sheet) => {
    sheet.close();
    try { await fn(); } catch (err) { failed(err); return; }
    await after(); toast('Sauvegarde restaurée', 'check', { label: 'Annuler', run: () => undo(after, false) });
  };
  const sheet = openSheet({
    title: 'Restaurer cette sauvegarde ?',
    body: `<p>${b.at ? `Sauvegarde du ${day(b.at)}` : 'Sauvegarde sans date'} : ${inside(s)}.</p>
      ${other ? `<p class="note"><span>Elle vient du compte <b>${esc(b.account.email)}</b>, pas du tien. Vérifie que c’est la bonne.</span></p>` : ''}
      ${mine.real ? `<p class="muted">Ici, tu as déjà : ${inside(mine)}.</p>
        <ul class="dots"><li>${m.add ? plural(m.add, 'élément sera ajouté', 'éléments seront ajoutés') : 'Rien de nouveau à ajouter'}</li><li>${plural(m.same, 'élément est déjà là', 'éléments sont déjà là')}</li>${m.mixed ? `<li>${plural(m.mixed, 'élément différent sera réuni', 'éléments différents seront réunis')} : si les deux disent autre chose, le plus récent reste</li>` : ''}${m.twins.length ? `<li>${plural(m.twins.length, 'activité ressemble', 'activités ressemblent')} à une autre du même jour. Tu pourras les vérifier dans l’historique</li>` : ''}</ul>
        <p class="muted">Un élément supprimé depuis cette sauvegarde peut revenir.</p>` : ''}
      <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="mix" autofocus>${mine.real ? 'Compléter mes données' : 'Restaurer'}</button>
      ${mine.real ? '<button class="btn secondary block" data-a="swap">Revenir à cette sauvegarde</button>' : ''}</div>`,
    actions: {
      mix: () => run(() => complete(m, b), sheet),
      swap: async () => {
        if (!(await confirmSheet({ title: 'Revenir à cette sauvegarde ?', message: 'Ce que tu as noté depuis ne sera plus affiché. Une copie de tes données actuelles est gardée ici : tu pourras annuler.', confirm: 'Revenir à cette sauvegarde' }))) return;
        await run(() => replace(b, here), sheet);
      },
    },
  });
}

export const undoable = () => getCopy('restauration').catch(() => null);
export async function undo(after, ask = true) {
  const c = await undoable(); if (!c) { toast('Aucune restauration à annuler', 'info'); return; }
  if (ask && !(await confirmSheet({ title: 'Annuler la dernière restauration ?', message: `Tu retrouveras tes données telles qu’elles étaient le ${day(c.at)}, juste avant. Ce que tu as noté depuis ne sera plus là.`, confirm: 'Annuler la restauration' }))) return;
  try { await putBack(c); } catch (err) { failed(err); return; }
  await dropCopy('restauration'); await after(); toast('Restauration annulée');
}
