// Comptes locaux, sur le modèle de Campus Droit : un compte vit dans le navigateur où il est créé, rien
// n'est envoyé. Pour changer d'appareil : sauvegarde, puis restauration. Le mot de passe empêche d'ouvrir
// l'app par simple curiosité ; il ne chiffre pas les données (à dire, jamais à cacher).
// Le premier compte garde la base `elan` telle quelle : aucune donnée n'est déplacée. Chaque compte
// suivant a sa propre base. Rien ici ne supprime une base sans le mot de passe et une confirmation.
import { MAIN, useBase, readAll, makeCopy, dropCopy, wipeAll, uid } from './db.js';
import { summary } from './merge.js';
import { wipeGps } from './trackdb.js';

const LIST = 'tatakae:comptes'; const SESSION = 'tatakae:session'; const FREE = 'tatakae:sans-compte';
const ROUNDS = 600000; const WAIT = 24 * 3600000; // sans code de secours : un jour d'attente, jamais de données perdues

const read = () => { try { const v = JSON.parse(localStorage.getItem(LIST)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(LIST, JSON.stringify(v)); } catch { throw new Error('Ce navigateur refuse d’enregistrer le compte. Quitte la navigation privée, puis réessaie.'); } };
const patch = (id, p) => { const l = read(); if (l[id]) { l[id] = { ...l[id], ...p }; write(l); } };
export const accounts = () => Object.values(read());
const sid = () => { try { return sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION); } catch { return null; } };
export const me = () => read()[sid()] || null;
export const isMain = () => (me()?.db || MAIN) === MAIN;

// ---------- Mots de passe ----------
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
async function digest(text, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Les comptes demandent l’adresse sécurisée de l’app (https).');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(text.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: ROUNDS }, key, 256));
}
const seal = async (text) => { const salt = b64(crypto.getRandomValues(new Uint8Array(16))); return { salt, hash: await digest(text, salt) }; };
const fits = async (s, text) => !!s && (await digest(text, s.salt)) === s.hash;
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans lettres ni chiffres qui se confondent
const newCode = () => [...crypto.getRandomValues(new Uint8Array(12))].map((n) => ABC[n % ABC.length]).join('').replace(/(.{4})(?=.)/g, '$1-');
const cleanCode = (t) => t.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const cleanMail = (t) => String(t || '').trim().toLowerCase();
function checkPass(p) {
  if (p.length < 8) throw new Error('Choisis un mot de passe d’au moins 8 caractères.');
  if (p !== p.trim()) throw new Error('Ton mot de passe commence ou finit par une espace : retire-la, elle serait difficile à retaper.');
}
export function check({ email, pass }) {
  const m = cleanMail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) throw new Error('Cette adresse e-mail n’est pas complète.');
  if (accounts().some((a) => a.email === m)) throw new Error('Un compte existe déjà avec cette adresse sur cet appareil. Connecte-toi.');
  checkPass(pass);
}

// ---------- Session ----------
// `stay` : rester connecté. Sinon, l'app redemande le mot de passe à la prochaine ouverture.
function enter(id, stay = true) {
  try { sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION); (stay ? localStorage : sessionStorage).setItem(SESSION, id); } catch { throw new Error('Ce navigateur refuse de garder la connexion. Quitte la navigation privée, puis réessaie.'); }
  useBase(read()[id].db);
}
export function leave() { sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION); }
export const goFree = () => { try { localStorage.setItem(FREE, '1'); } catch { /* demandé de nouveau à la prochaine ouverture */ } };

export const openGate = () => localStorage.removeItem(FREE);

// À l'ouverture : false = l'app peut s'ouvrir, sinon la page d'arrivée s'affiche
export function gated() {
  const a = me(); if (a) { useBase(a.db); return false; }
  if (accounts().length) return true;
  try { return !localStorage.getItem(FREE); } catch { return false; } // stockage bloqué : l'app s'ouvre comme avant
}
// Données présentes sur l'appareil et rattachées à aucun compte
export async function orphan() {
  if (accounts().some((a) => a.db === MAIN)) return null;
  const s = summary(await readAll(MAIN)); return s.real ? s : null;
}

// `take` : le compte reprend les données déjà présentes. Sinon elles restent en place, à part.
export async function create({ email, pass, stay = true, take = true }) {
  check({ email, pass });
  const free = !accounts().some((a) => a.db === MAIN); const id = uid(); const code = newCode();
  const rec = { id, email: cleanMail(email), db: free && take ? MAIN : `${MAIN}-${id}`, createdAt: Date.now(), pass: await seal(pass), code: await seal(cleanCode(code)) };
  let copied = true;
  if (rec.db === MAIN) { useBase(MAIN); try { await makeCopy('compte'); } catch (e) { console.error(e); copied = false; } } // rien n'est déplacé : l'absence de copie ne met rien en danger
  write({ ...read(), [id]: rec }); enter(id, stay);
  return { code, copied };
}
export async function login({ email, pass, stay = true }) {
  const m = cleanMail(email); const a = accounts().find((x) => x.email === m);
  if (!a) throw new Error('Aucun compte avec cette adresse sur cet appareil. Un compte n’existe que là où il a été créé : ici, restaure ta sauvegarde.');
  if (!(await fits(a.pass, pass))) throw new Error('Mot de passe incorrect. Touche « Afficher » pour relire ce que tu as tapé.');
  if (a.resetAt) patch(a.id, { resetAt: null });
  enter(a.id, stay);
}
// Mot de passe oublié : code de secours, ou un jour d'attente. Les données ne sont jamais effacées.
export async function reset({ email, code, pass, now = Date.now() }) {
  const a = accounts().find((x) => x.email === cleanMail(email)); if (!a) throw new Error('Aucun compte avec cette adresse sur cet appareil.');
  checkPass(pass);
  if (cleanCode(code || '')) { if (!(await fits(a.code, cleanCode(code)))) throw new Error('Ce code n’est pas le bon. Vérifie chaque lettre.'); }
  else if (!a.resetAt) { patch(a.id, { resetAt: now }); return { ready: now + WAIT }; }
  else if (now < a.resetAt + WAIT) return { ready: a.resetAt + WAIT };
  const next = newCode(); patch(a.id, { pass: await seal(pass), code: await seal(cleanCode(next)), resetAt: null }); enter(a.id); return { code: next };
}
export async function changePass(old, pass) {
  const a = me(); if (!(await fits(a.pass, old))) throw new Error('Le mot de passe actuel n’est pas le bon.');
  checkPass(pass); patch(a.id, { pass: await seal(pass) });
}
export async function renewCode() { const code = newCode(); patch(me().id, { code: await seal(cleanCode(code)) }); return code; }

// Supprime le compte et ses données sur cet appareil. La base `elan` est vidée, jamais supprimée.
export async function remove(pass) {
  const a = me(); if (!(await fits(a.pass, pass))) throw new Error('Mot de passe incorrect.');
  await wipeGps(); await wipeAll(); for (const w of ['compte', 'restauration']) await dropCopy(w, a.db).catch(() => {});
  const l = read(); delete l[a.id]; write(l); leave();
}
// Données laissées de côté à la création du compte
export async function leftBehind() { const a = me(); return a && a.db !== MAIN ? orphan() : null; }
