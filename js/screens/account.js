// Page d'arrivée (créer un compte, se connecter, restaurer) et rubrique « Mon compte ».
import * as A from '../core/account.js';
import { readAll, writeRows } from '../core/db.js';
import { mergeAll, summary } from '../core/merge.js';
import { state } from '../core/state.js';
import { wordmark, APP_JA } from '../core/brand.js';
import { duskSky, duskSea } from '../art/scenes.js';
import { icon } from '../core/icons.js';
import { esc, toast, openSheet, confirmSheet } from '../core/ui.js';
import { banner, page, sec } from '../core/layout.js';
import { longDate } from '../core/dates.js';
import { lastBackup } from '../core/backup.js';
import { readFile, install, inside, undoable, undo } from './restore.js';
import { app } from '../app.js';

const val = (id) => document.getElementById(id)?.value ?? '';
const day = (ms) => longDate(new Date(ms).toLocaleDateString('fr-CA')).toLowerCase();
const clock = (ms) => `${day(ms)} à ${new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
const mail = (v = '') => `<div class="field"><label for="ac-mail">Adresse e-mail</label><input id="ac-mail" class="input" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(v)}"></div>`;
const pass = (id, label, auto, hint = '') => `<div class="field"><label for="${id}">${label}</label><div class="pw"><input id="${id}" class="input" type="password" autocomplete="${auto}" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="button" class="txt-btn" data-a="acShow" data-for="${id}" aria-pressed="false">Afficher</button></div>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const stay = '<label class="ac-stay"><input id="ac-stay" type="checkbox" checked><span>Rester connecté sur cet appareil</span></label>';
const picker = (label, cls = 'secondary') => `<label class="btn ${cls} block">${icon('upload')} ${label}<input type="file" accept="application/json,.json" data-c="acFile" class="sr-only"></label>`;
const restore = `<label class="txt-btn">${icon('upload')} Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-c="acFile" class="sr-only"></label>`;
const free = '<button class="txt-btn ac-free" data-a="acFree">Continuer sans compte</button>';
const acShow = (el) => { const i = document.getElementById(el.dataset.for); const on = i.type === 'password'; i.type = on ? 'text' : 'password'; el.textContent = on ? 'Masquer' : 'Afficher'; el.setAttribute('aria-pressed', on); };
const fail = (err) => { const e = document.getElementById('ac-err'); if (!e) { toast(err.message, 'alert'); return; } e.textContent = err.message; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); };
// Un seul envoi à la fois : le calcul du mot de passe prend un instant
async function once(el, fn) { if (el.disabled) return; el.disabled = true; try { await fn(); } catch (err) { console.error(err); fail(err); } finally { el.disabled = false; } }
const codeBox = (c) => `<p class="ac-code" aria-label="Code de secours">${esc(c)}</p><p class="muted">Il te servira si tu oublies ton mot de passe. Note-le ou fais une capture d’écran : il ne sera plus affiché.</p>`;
const HONEST = 'Ton compte et tes données sont enregistrés dans ce navigateur, sur cet appareil. Rien n’est envoyé, aucun e-mail non plus. Le mot de passe évite qu’on ouvre ton app par curiosité, mais il ne chiffre pas les données.';

// ---------- Page d'arrivée ----------
let step = 'home'; let file = null; let found = null; let draft = null; let code = ''; let copied = true; let mailWas = ''; let seen = false;
const go = (s) => { step = s; app.refresh(); window.scrollTo(0, 0); };
const back = `<button class="txt-btn" data-a="acHome">${icon('left')} Retour</button>`;
const form = (body, action, label) => `<form class="ac-form" onsubmit="return false">${body}<p id="ac-err" class="ac-err" role="alert" hidden></p><button class="btn block" data-a="${action}">${label}</button></form>`;
const VIEWS = {
  home: () => [found ? 'Tes données sont toujours là' : 'Bienvenue', `${found ? `<p>On a trouvé des données sur cet appareil : ${inside(found)}. Crée ton compte pour les garder avec toi. Rien n’est effacé.</p>` : ''}
    <button class="btn block" data-a="acNew">${found ? 'Créer mon compte' : 'Créer un compte'}</button><button class="btn block on-sea" data-a="acLogin">Se connecter</button>
    <div class="gt-more">${restore}${found || !A.accounts().length ? free : ''}</div>`],
  create: () => [file ? 'Crée ton compte ici' : 'Créer un compte', `${file ? `<p class="note sage">${icon('check')}<span>Sauvegarde vérifiée : ${inside(file.sum)}. Elle sera enregistrée dans ce compte.</span></p>` : ''}
    ${form(`${mail(draft?.email || file?.account?.email)}${pass('ac-pass', 'Mot de passe', 'new-password', '8 caractères au moins.')}${stay}`, 'acCreate', 'Créer mon compte')}<p class="hint">${HONEST}</p>${back}`],
  move: () => ['Reprendre tes données ?', `<p>On a trouvé des données sur cet appareil : ${inside(found)}. Veux-tu les transférer vers ton nouveau compte ?</p><p class="muted">Tu retrouves l’app exactement comme avant. Si tu refuses, elles restent ici, à part, et tu pourras les récupérer dans « Mon compte ».</p><p id="ac-err" class="ac-err" role="alert" hidden></p>
    <div class="stack-sm"><button class="btn block" data-a="acTake" data-v="1">Oui, transférer mes données</button><button class="btn secondary block" data-a="acTake" data-v="0">Non, commencer à vide</button></div>`],
  login: () => ['Se connecter', A.accounts().length
    ? `${form(`${mail(mailWas || (A.accounts().length === 1 ? A.accounts()[0].email : ''))}${pass('ac-pass', 'Mot de passe', 'current-password')}${stay}`, 'acEnter', 'Se connecter')}<button class="txt-btn" data-a="acForgot">Mot de passe oublié</button>${back}`
    : `<p>Il n’y a pas encore de compte sur cet appareil.</p><p class="muted">Un compte n’existe que là où il a été créé. Sur ton autre appareil, va dans Réglages, « Mes données », puis ouvre le fichier ici : tu retrouves tout. Sur iPhone et iPad, Safari et l’app de l’écran d’accueil comptent comme deux appareils.</p><div class="stack-sm">${picker('Ouvrir ma sauvegarde', '')}</div>${back}`],
  forgot: () => ['Mot de passe oublié', `<p class="muted">Tape ton code de secours. Sans le code, laisse la case vide : tu pourras changer de mot de passe ici dans 24 heures. Tes données ne bougent pas.</p>
    ${form(`${mail(mailWas)}<div class="field"><label for="ac-code">Code de secours</label><input id="ac-code" class="input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></div>${pass('ac-pass', 'Nouveau mot de passe', 'new-password', '8 caractères au moins.')}`, 'acReset', 'Changer mon mot de passe')}${back}`],
  code: () => ['Ton code de secours', `${codeBox(code)}${copied ? '' : '<p class="hint">Il manquait de la place pour garder une copie de sécurité. Tes données sont intactes : fais une sauvegarde depuis « Mon compte ».</p>'}<button class="btn block" data-a="acDone">Je l’ai noté</button>`],
};

async function finish({ take }) {
  const r = await A.create({ ...draft, take }); code = r.code; copied = r.copied;
  if (file) {
    try { await install(file); } catch (err) { console.error(err); openSheet({ title: 'Sauvegarde non restaurée', body: `<p>${esc(err.message)}</p><p class="muted">Ton compte est créé. Garde ton fichier et réessaie dans Réglages.</p>` }); }
  }
  draft = null; file = null; go('code');
}

export const gate = {
  title: 'Bienvenue',
  async render() {
    if (step === 'home') { found = await A.orphan().catch(() => null); if (!found && A.accounts().length === 1 && !file) step = 'login'; }
    const [title, body] = VIEWS[step]();
    const open = step === 'home' || step === 'choice'; const first = !seen; seen = true; // le soleil ne se lève qu'à l'ouverture
    return `<div class="gate ${open ? 'open' : 'form'} ${first ? 'first' : ''}"><header class="gt-sky">${duskSky()}<div class="gt-name">${wordmark()}<span class="kana" lang="ja">${APP_JA}</span></div>${open ? `<h1>${title}</h1>${step === 'home' && found ? '' : '<p>Sport, repas et bien-être, un pas après l’autre.</p>'}` : ''}</header>
      <section class="gt-sea">${duskSea()}<div class="${open ? 'gt-acts' : 'gt-panel'}">${open ? '' : `<h1>${title}</h1>`}${body}</div></section></div>`;
  },
  changes: {
    async acFile(el) {
      const f = el.files?.[0]; if (!f) return;
      try { const b = await readFile(f); file = { ...b, sum: summary(b.data) }; } catch (err) { el.value = ''; openSheet({ title: 'Sauvegarde non lue', body: `<p>${esc(err.message)}</p><p class="muted">Rien n’a été modifié. Essaie avec un autre fichier.</p>` }); return; }
      go('create');
    },
  },
  actions: {
    acShow, acHome: () => { file = null; draft = null; step = 'home'; const one = !found && A.accounts().length === 1; go(one ? 'choice' : 'home'); },
    acNew: () => go('create'), acLogin: () => go('login'), acForgot: () => { mailWas = val('ac-mail'); go('forgot'); },
    acFree: () => { A.goFree(); location.reload(); },
    acCreate: (el) => once(el, async () => {
      const d = { email: val('ac-mail'), pass: val('ac-pass'), stay: document.getElementById('ac-stay').checked }; A.check(d); draft = d;
      found = await A.orphan(); if (found) go('move'); else await finish({ take: true });
    }),
    acTake: (el) => once(el, () => finish({ take: el.dataset.v === '1' })),
    acEnter: (el) => once(el, async () => { await A.login({ email: val('ac-mail'), pass: val('ac-pass'), stay: document.getElementById('ac-stay').checked }); location.reload(); }),
    acReset: (el) => once(el, async () => {
      const r = await A.reset({ email: val('ac-mail'), code: val('ac-code'), pass: val('ac-pass') });
      if (r.ready) throw new Error(`Demande notée. Reviens ici à partir du ${clock(r.ready)} pour choisir ton nouveau mot de passe, sans code.`);
      code = r.code; copied = true; go('code');
    }),
    acDone: () => { history.replaceState(null, '', '#/accueil'); location.reload(); },
  },
};
VIEWS.choice = () => ['Bienvenue', `<button class="btn block" data-a="acLogin">Se connecter</button><button class="btn block on-sea" data-a="acNew">Créer un autre compte</button><div class="gt-more">${restore}</div>`];

// ---------- Mon compte ----------
export const accountLink = () => { const a = A.me(); return `<a class="list-item" href="#/reglages/compte"><span class="thumb coral">${icon('user')}</span><span class="grow"><span class="nm">Mon compte</span><br><span class="subtle">${a ? esc(a.email) : 'Pas encore de compte'}</span></span>${icon('right', 'chev')}</a>`; };
export async function accountView() {
  const a = A.me(); const u = await undoable(); const left = a ? await A.leftBehind().catch(() => null) : null;
  const head = banner({ tone: 'plain', back: 'reglages', title: 'Mon compte' });
  const data = sec('Changer d’appareil', `<p>Enregistre une sauvegarde ici, puis ouvre-la sur l’autre appareil avec « Restaurer une sauvegarde ». Tout s’enregistre là-bas.</p><p class="subtle">Pas de synchronisation automatique : chaque appareil garde ses données. ${lastBackup()}</p>
    <div class="stack-sm" style="margin-top:var(--sp-4)"><button class="btn block" data-a="export" data-photos="0">${icon('download')} Sauvegarder (sans photos)</button><button class="btn secondary block" data-a="export" data-photos="1">${icon('download')} Sauvegarde complète (avec photos)</button>
    <label class="btn secondary block">${icon('upload')} Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-c="import" class="sr-only"></label>
    ${u ? `<button class="txt-btn" data-a="acUndo">Annuler la restauration du ${day(u.at)}</button>` : ''}</div>`);
  if (!a) return page(head, `<div class="settings">${sec('', `<h2>Tu utilises l’app sans compte</h2><p class="muted">Un compte ajoute un mot de passe et accompagne ta sauvegarde. Tes données actuelles restent en place.</p><button class="btn block" style="margin-top:var(--sp-4)" data-a="acOpen">Créer mon compte</button>`)}${data}</div>`);
  return page(head, `<div class="settings">
    ${sec('', `<h2>${esc(state.profile.firstName || 'Ton compte')}</h2><p style="overflow-wrap:anywhere">${esc(a.email)}</p><p class="subtle">Créé le ${day(a.createdAt)}, sur cet appareil.</p>`)}
    ${left ? sec('Données laissées de côté', `<p>Cet appareil contient aussi : ${inside(left)}. Elles ne sont dans aucun compte.</p><button class="btn secondary block" style="margin-top:var(--sp-3)" data-a="acLeft">Les ajouter à mon compte</button>`) : ''}
    ${data}
    ${sec('Sécurité', `<div class="stack-sm"><button class="btn secondary block" data-a="acPass">Changer mon mot de passe</button><button class="btn secondary block" data-a="acCode">Nouveau code de secours</button><button class="btn secondary block" data-a="acOut">Se déconnecter</button></div><p class="hint" style="margin-top:var(--sp-4)">${HONEST}</p>`)}
    ${sec('', '<button class="btn danger block" data-a="acDel">Supprimer mon compte</button>', { cls: 'quiet' })}</div>`);
}

const reask = (title, body, label, fn, danger) => { // demande le mot de passe dans une feuille
  const s = openSheet({ title, body: `<form onsubmit="return false">${body}<p id="ac-err" class="ac-err" role="alert" hidden></p><button class="btn block ${danger ? 'solid-danger' : ''}" data-a="ok">${label}</button></form>`, actions: { acShow, ok: (el) => once(el, () => fn(s)) } });
};
export const accountActions = (reloadState) => ({
  acOpen: () => { A.openGate(); location.reload(); },
  acUndo: () => undo(reloadState),
  acPass: () => reask('Changer mon mot de passe', `${pass('ac-old', 'Mot de passe actuel', 'current-password')}${pass('ac-pass', 'Nouveau mot de passe', 'new-password', '8 caractères au moins.')}`, 'Changer', async (s) => { await A.changePass(val('ac-old'), val('ac-pass')); s.close(); toast('Mot de passe changé'); }),
  acCode: async () => { if (!(await confirmSheet({ title: 'Créer un nouveau code ?', message: 'L’ancien code de secours ne marchera plus.', confirm: 'Créer un code' }))) return; const c = await A.renewCode(); openSheet({ title: 'Ton code de secours', body: codeBox(c) }); },
  acOut: async () => {
    if (!(await confirmSheet({ title: 'Se déconnecter ?', message: 'Tes données restent sur cet appareil. Il faudra ton mot de passe, ou ton code de secours, pour revenir.', confirm: 'Se déconnecter' }))) return;
    A.leave(); location.reload();
  },
  acLeft: async () => { const m = mergeAll(await readAll(), await readAll('elan')); await writeRows(m.rows); await reloadState(); toast('Données ajoutées à ton compte'); },
  acDel: () => reask('Supprimer mon compte ?', `<p>Le compte et toutes ses données sur cet appareil seront supprimés <b>définitivement</b> : séances, trajets, repas, mesures et photos.</p><p class="muted">Fais d’abord une sauvegarde si tu veux les garder. Les fichiers déjà enregistrés ailleurs ne sont pas touchés.</p>${pass('ac-pass', 'Mot de passe', 'current-password')}`, 'Supprimer définitivement', async () => { await A.remove(val('ac-pass')); history.replaceState(null, '', '#/accueil'); location.reload(); }, true),
});
