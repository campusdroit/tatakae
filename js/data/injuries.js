// Blessures et gênes : chacun note les siennes, les séances s'adaptent.
// Règles simples et prudentes, qui ne remplacent pas un avis médical.
//  - « ménager » : l'exercice qui charge la zone est remplacé, celui qui la
//    sollicite un peu est allégé (−40 % et version facile proposée) ;
//  - « éviter »  : tout exercice qui sollicite la zone est remplacé ou retiré.
import { EX } from './exercises.js';

export const BODY = [
  { id: 'genou', label: 'Genou', two: true }, { id: 'dos', label: 'Dos' }, { id: 'epaule', label: 'Épaule', two: true },
  { id: 'poignet', label: 'Poignet', two: true }, { id: 'coude', label: 'Coude', two: true }, { id: 'nuque', label: 'Nuque' },
  { id: 'hanche', label: 'Hanche', two: true }, { id: 'cheville', label: 'Cheville', two: true },
];
export const BODY_BY = Object.fromEntries(BODY.map((b) => [b.id, b]));
export const LEVELS = { menager: 'À ménager', eviter: 'À éviter' };

// Sollicitation par exercice : 1 = légère, 2 = forte. Zone absente = pas sollicitée.
export const LOAD = {
  'arm-circles': { epaule: 1 }, march: { genou: 1, hanche: 1, cheville: 1 }, 'hip-circles': { dos: 1, hanche: 1 },
  'cat-cow': { dos: 1 }, 'chest-opener': { epaule: 1 }, breathing: {},
  'biceps-curl': { coude: 2, poignet: 1 }, 'band-curl': { coude: 2, poignet: 1 },
  'triceps-overhead': { coude: 2, epaule: 2, poignet: 1, nuque: 1 }, 'triceps-kickback': { coude: 2, epaule: 1, dos: 1 },
  'wall-pushup': { poignet: 1, epaule: 1, coude: 1 }, 'incline-pushup': { poignet: 2, epaule: 2, coude: 2 },
  'shoulder-press': { epaule: 2, nuque: 1, coude: 1, dos: 1, poignet: 1 }, 'lateral-raise': { epaule: 2, nuque: 1 },
  'band-row': { dos: 1, epaule: 1, coude: 1 }, 'db-row': { dos: 2, epaule: 1, coude: 1, poignet: 1 }, 'band-pull-apart': { epaule: 1 },
  'dead-bug': { dos: 1, genou: 1, hanche: 1 }, 'forearm-plank': { epaule: 2, dos: 1, nuque: 1, coude: 1 },
  'incline-plank': { epaule: 1, dos: 1, coude: 1 }, 'side-plank': { epaule: 2, dos: 1, genou: 1, hanche: 1, coude: 1, nuque: 1 },
  'toe-taps': { dos: 1, genou: 1, hanche: 1 }, crunch: { dos: 2, nuque: 2 }, 'russian-twist': { dos: 2, hanche: 1 },
  'glute-bridge': { genou: 1, dos: 1, nuque: 1 }, clamshell: { hanche: 1 }, 'side-leg-raise': { hanche: 2 },
  'straight-leg-raise': { hanche: 1, dos: 1 }, 'standing-kickback': { genou: 1, hanche: 1, dos: 1, cheville: 1 },
  'calf-raise': { genou: 1, cheville: 2 }, 'shadow-box': { epaule: 1, coude: 1, poignet: 1, genou: 1, cheville: 1, dos: 1 },
  'step-jack': { genou: 1, cheville: 1, epaule: 1, hanche: 1 }, 'punch-up': { epaule: 1, coude: 1, poignet: 1 },
  'arm-swings-cardio': { epaule: 2 },
};

export const activeInjuries = (list) => (list || []).filter((i) => i.active !== false);
export const injuryName = (i) => `${BODY_BY[i.zone]?.label || i.zone}${i.side ? ` ${i.side}` : ''}`;

export const loadOf = (exId) => LOAD[exId] || EX[exId]?.load || {};

// 'ok' | 'light' | 'no'
export function verdict(exId, injuries) {
  let out = 'ok';
  for (const i of activeInjuries(injuries)) {
    const load = loadOf(exId)[i.zone] || 0;
    if (load && (i.level === 'eviter' || load === 2)) return 'no';
    if (load) out = 'light';
  }
  return out;
}

const NEAR = { bras: ['epaules', 'dos'], epaules: ['bras', 'dos'], dos: ['bras', 'epaules'], centre: ['fessiers'], fessiers: ['centre'], cardio: ['mobilite'], mobilite: ['cardio'] };

// Remplaçant qui ne sollicite pas la zone (à défaut, un peu : il sera allégé), dans le même esprit et avec le matériel disponible
export function substitute(ex, injuries, hasGear, taken, avoid = () => false) {
  const ok = (e, want = 'ok') => e && e.id !== ex.id && !e.lib && !e.custom && !taken.has(e.id) && !avoid(e) && hasGear(e) && verdict(e.id, injuries) === want;
  if (ok(EX[ex.alt])) return EX[ex.alt];
  for (const z of [ex.zone, ...(NEAR[ex.zone] || [])]) {
    const pool = Object.values(EX).filter((e) => e.zone === z && e.id !== 'breathing');
    const found = pool.find((e) => ok(e)) || pool.find((e) => ok(e, 'light'));
    if (found) return found;
  }
  return null;
}
