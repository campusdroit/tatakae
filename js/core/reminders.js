// Rappels : une app web sans serveur ne peut pas envoyer de notification quand elle est fermée. TATAKAE ne le
// prétend pas : elle prépare un fichier d'agenda, et c'est le Calendrier du téléphone qui sonne. Rien n'est activé
// sans que la personne le demande, et le texte des rappels ne contient aucune donnée de santé.
import { addDays, weekday, today } from './dates.js';
import { native, shareFile } from './native.js';

export const KINDS = {
  sport: ['Mes séances', 'Les jours de sport prévus', 'dumbbell', '18:00', 15, 'Séance TATAKAE', 'À ton rythme. La version courte compte aussi.'],
  point: ['Mon point', 'Tes jours de suivi', 'heart', '09:00', 20, 'Mon point TATAKAE', 'Deux minutes pour noter comment tu te sens.'],
  repas: ['Préparer le dîner', 'Chaque jour', 'bowl', '18:30', 25, 'Préparer le dîner', 'Le menu du jour t’attend dans TATAKAE.'],
};
const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const flat = (d) => d.replace(/-/g, '');
const text = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`);
// Une ligne d'agenda fait 75 octets au plus : les suivantes commencent par une espace
function fold(line) { let out = ''; let n = 0; for (const ch of line) { const b = ch.codePointAt(0) < 128 ? 1 : ch.codePointAt(0) < 2048 ? 2 : ch.codePointAt(0) < 65536 ? 3 : 4; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; }

// days : { sport: [numéros JS], point: [...] } ; `repas` est quotidien
export function calendar(reminders, days, from = today(), stamp = Date.now()) {
  const at = new Date(stamp).toISOString().replace(/[-:]|\.\d+/g, ''); const ev = [];
  for (const [k, [, , , , min, title, note]] of Object.entries(KINDS)) {
    const time = reminders?.[k]; const on = k === 'repas' ? [0, 1, 2, 3, 4, 5, 6] : [...new Set(days[k] || [])]; if (!/^\d\d:\d\d$/.test(time || '') || !on.length) continue;
    let first = from; while (!on.includes((weekday(first) + 1) % 7)) first = addDays(first, 1); const h = `${time.replace(':', '')}00`;
    ev.push('BEGIN:VEVENT', `UID:tatakae-${k}@tatakae.app`, `DTSTAMP:${at}`, `SEQUENCE:${Math.floor(stamp / 1000) % 2147483647}`, `DTSTART:${flat(first)}T${h}`, `DURATION:PT${min}M`, `RRULE:FREQ=WEEKLY;BYDAY=${on.sort().map((d) => BY[d]).join(',')}`, `SUMMARY:${text(title)}`, `DESCRIPTION:${text(note)}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  return ev.length ? ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TATAKAE//Rappels//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR', ''].map(fold).join('\r\n') : null;
}
// Doit être appelé pendant un geste de la personne. Vrai si le fichier est parti.
export async function toCalendar(reminders, days) {
  const body = calendar(reminders, days); if (!body) return false; const file = new File([body], 'rappels-tatakae.ics', { type: 'text/calendar' });
  if (native) return shareFile(file);
  const touch = navigator.maxTouchPoints > 0;
  if (touch && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const url = URL.createObjectURL(file); const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000); return true;
}
