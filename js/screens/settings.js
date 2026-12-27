// Réglages : profil, sport, nutrition, objectifs, apparence, données, intégrations.
import { JA } from '../core/motivation.js';
import { state, saveProfile, saveSettings, saveWeeklyGoals, loadState, keepWaterGoals, allWorkouts } from '../core/state.js';
import { wipeAll, dropCopy } from '../core/db.js';
import { wipeGps } from '../core/trackdb.js';
import { restore } from './restore.js';
import { preferencesView, preferencesActions } from './onboarding.js';
import { accountView, accountLink, accountActions } from './account.js';
import { APP_NAME, APP_JA, mark, wordmark } from '../core/brand.js';
import { icon } from '../core/icons.js';
import { esc, toast, confirmSheet, switchInput, openSheet } from '../core/ui.js';
import { DAY_LABELS, today } from '../core/dates.js';
import { banner, page } from '../core/layout.js';
import { figure } from '../art/figure.js';
import { avatarView, avatarActions } from './avatar.js';
import { activeInjuries, injuryName } from '../data/injuries.js';
import { tracks } from '../core/cycle.js';
import { app, applyTheme } from '../app.js';
import { healthView, healthActions } from './health.js';
import { storesView, storesActions } from './shopping.js';
import { storeName } from '../core/shopping.js';
import { creditsView } from './credits.js';
import { backup, lastBackup } from '../core/backup.js';
import { gearSummary } from './kitchen.js';
import { askRegen } from './planning.js';
import { pauseView, pauseActions, pauseChanges, pauseSummary } from './pause.js';
import { ownedKg, kgText } from '../core/training.js';
import { keepLevels } from '../core/coaching.js';
import { providerStatus } from '../coach/providers.js';

const EQUIPMENT = [
  { v: 'tapis', l: 'Tapis' }, { v: 'élastiques', l: 'Élastiques' }, { v: 'haltères', l: 'Haltères' },
  { v: 'traction', l: 'Barre de traction' }, { v: 'parallèles', l: 'Barres parallèles' }, { v: 'banc', l: 'Banc' }, { v: 'barre', l: 'Barre et disques' },
];

const field = (label, k, value, { type = 'text', hint = '', ph = '', kind = 'p', step } = {}) => `
  <div class="field"><label for="f-${k}">${label}</label>
    <input id="f-${k}" class="input" type="${type === 'number' ? 'text' : type}" inputmode="${type === 'number' ? 'decimal' : 'text'}"
      data-c="${kind}" data-k="${k}" data-type="${type}" value="${esc(value ?? '')}" placeholder="${esc(ph)}">
    ${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;

const rowSwitch = (label, sub, name, checked) => `
  <div class="row between" style="padding:var(--sp-2) 0">
    <div class="grow"><div style="font-weight:600">${label}</div>${sub ? `<div class="subtle">${sub}</div>` : ''}</div>
    ${switchInput(name, checked, label)}
  </div>`;

const stepperRow = (label, k, value, suffix = '') => `
  <div class="row between" style="padding:var(--sp-2) 0">
    <div style="font-weight:600">${label}</div>
    <div class="stepper">
      <button data-a="goal" data-k="${k}" data-d="-1" aria-label="Moins">${icon('minus')}</button>
      <span class="val">${value}${suffix}</span>
      <button data-a="goal" data-k="${k}" data-d="1" aria-label="Plus">${icon('plus')}</button>
    </div>
  </div>`;

// Les parties des réglages : une page courte chacune. [teinte, icône, nom, résumé, contenu]
const days = (l) => DAY_LABELS.filter((d) => (l || []).includes(d.js)).map((d) => d.label.toLowerCase()).join(', ');
const PARTS = {
  profil: ['coral', 'user', 'Mon profil', (p) => [p.firstName && esc(p.firstName), p.age && `${esc(p.age)} ans`, p.heightCm && `${esc(p.heightCm)} cm`].filter(Boolean).join(', ') || 'Prénom, âge, taille', () => { const p = state.profile; const s = state.settings; return `<section class="sec">
          ${field('Prénom', 'firstName', p.firstName, { ph: 'Facultatif' })}
          <div class="input-row">
            ${field('Âge', 'age', p.age, { type: 'number' })}
            ${field('Taille (cm)', 'heightCm', p.heightCm, { type: 'number' })}
          </div>
          ${rowSwitch('Suivre mon poids', 'Départ, objectif et courbe dans Progrès.', 'trackWeight', s.trackWeight)}
          <div class="field"><label for="f-goals">Mes objectifs</label>
            <textarea id="f-goals" class="input" data-c="p" data-k="goals">${esc(p.goals)}</textarea></div>
          ${field('Mes priorités', 'priorities', (p.priorities || []).join(', '), { kind: 'plist', hint: 'Séparées par des virgules.' })}
          <div class="input-row">
            ${field('Échéance', 'milestoneLabel', p.milestone?.label, { kind: 'milestone', ph: 'Ex. remise de diplôme' })}
            ${field('Date', 'milestoneDate', p.milestone?.date, { kind: 'milestone', type: 'date' })}
          </div>
        </section>`; }],
  objectifs: ['sun', 'target', 'Mes objectifs', (p, s, g) => `${g.sessions} ${g.sessions > 1 ? 'séances' : 'séance'} par semaine, ${p.waterGoalGlasses} verres d’eau par jour`, () => { const p = state.profile; const g = state.weeklyGoals; return `<section class="sec">
          <p class="subtle" style="margin-bottom:var(--sp-2)">Ajuste-les quand tu veux. Mieux vaut un objectif facile à tenir.</p>
          ${stepperRow('Séances / semaine', 'sessions', g.sessions)}
          ${stepperRow('Check-ins / semaine', 'checkins', g.checkins)}
          ${stepperRow('Jours bien hydratés / semaine', 'waterDays', g.waterDays)}
          ${stepperRow('Verres d’eau / jour', 'water', p.waterGoalGlasses)}
          ${stepperRow('Sommeil visé', 'sleep', String(p.sleepGoalHours).replace('.', ','), ' h')}
        </section>`; }],
  sport: ['coral', 'dumbbell', 'Sport', (p) => days(p.trainingDays).replace(/^./, (c) => c.toUpperCase()) || 'Jours, matériel, blessures', () => { const p = state.profile; return `<section class="sec">
          <div class="label" style="margin-bottom:var(--sp-2)">Jours de séance prévus</div>
          <div class="chips wrap" style="margin-bottom:var(--sp-3)">${DAY_LABELS.map((d) =>
            `<button class="chip" data-a="day" data-v="${d.js}" aria-pressed="${(p.trainingDays || []).includes(d.js)}">${d.label}</button>`).join('')}</div>
          <div class="label" style="margin-bottom:var(--sp-2)">Mon matériel</div>
          <div class="chips wrap" style="margin-bottom:var(--sp-3)">${EQUIPMENT.map((e) =>
            `<button class="chip" data-a="equip" data-v="${e.v}" aria-pressed="${(p.equipment || []).includes(e.v)}">${e.l}</button>`).join('')}</div>
          ${(p.equipment || []).includes('haltères') || ownedKg(p).length ? `<div class="field"><label for="f-db">Poids de mes haltères</label>
            ${ownedKg(p).length ? `<div class="chips wrap">${ownedKg(p).map((k) => `<button class="chip" data-a="dbDel" data-v="${k}" aria-label="Retirer ${kgText(k)}">${kgText(k)} ${icon('x')}</button>`).join('')}</div>` : ''}
            <div class="row" style="gap:var(--sp-2)"><input id="f-db" class="input" inputmode="decimal" placeholder="Ex. 2,5" style="width:120px"><button class="btn secondary small" data-a="dbAdd">Ajouter</button></div>
            <span class="hint">Le poids d’un seul haltère, en kg. À la maison, l’app ne te suggère que ceux-là.</span></div>` : ''}
          <a class="list-item" href="#/sport/blessures"><span class="thumb coral">${icon('bandage')}</span><span class="grow"><span class="nm">Blessures</span><br><span class="subtle">${activeInjuries(p.injuries).map(injuryName).map(esc).join(', ') || 'Aucune notée'}</span></span>${icon('right', 'chev')}</a>
        </section>`; }],
  repas: ['sage', 'bowl', 'Repas et courses', () => 'Goûts, matériel de cuisine, enseignes', () => { const p = state.profile; const s = state.settings; return `<section class="sec"><h2 style="margin-bottom:var(--sp-4)">Nutrition</h2>
          ${rowSwitch('Petit-déjeuner dans les menus', 'Prévu chaque jour et ajouté aux courses. Sinon, tu en notes un quand tu en prends.', 'breakfast', p.breakfast)}
          ${rowSwitch('Collations', 'Ajoutées aux menus de la semaine, en dehors des repas.', 'snacks', p.snacks)}
          ${rowSwitch('Desserts', 'Un petit dessert avec chaque déjeuner et dîner. Sinon, tu en ajoutes un quand tu veux.', 'desserts', p.desserts)}
          ${field('Je n’aime pas', 'dislikes', (p.dislikes || []).join(', '), { kind: 'plist', hint: 'Les recettes qui en contiennent sont écartées. Séparés par des virgules.' })}
          ${field('J’adore', 'likes', (p.likes || []).join(', '), { kind: 'plist' })}
          <div class="label" style="margin-bottom:var(--sp-2)">Soirs de batch cooking</div>
          <div class="chips wrap" style="margin-bottom:var(--sp-3)">${DAY_LABELS.map((d) =>
            `<button class="chip" data-a="batch" data-v="${d.js}" aria-pressed="${(s.menuBatchDays || []).includes(d.js)}">${d.label}</button>`).join('')}</div>
          <button class="btn secondary small" data-a="regen">${icon('refresh')} Régénérer les menus de la semaine</button>
        </section>
        <section class="sec"><h2 style="margin-bottom:var(--sp-2)">Courses</h2><div class="list">
          <a class="list-item" href="#/reglages/enseignes"><span class="thumb sage">${icon('cart')}</span><span class="grow"><span class="nm">Mes enseignes préférées</span><br><span class="subtle">${(p.stores || []).map((id) => esc(storeName(id, p))).join(', ') || 'Aucune choisie'}</span></span>${icon('right', 'chev')}</a>
          <a class="list-item" href="#/nutrition/materiel"><span class="thumb sky">${icon('plate')}</span><span class="grow"><span class="nm">Mon matériel de cuisine</span><br><span class="subtle">${gearSummary()}</span></span>${icon('right', 'chev')}</a>
          <a class="list-item" href="#/nutrition/placards"><span class="thumb sun">${icon('bowl')}</span><span class="grow"><span class="nm">Ce que j’ai déjà</span><br><span class="subtle">Ce que tu as déjà à la maison</span></span>${icon('right', 'chev')}</a></div>
          ${stepperRow('Personnes à table', 'people', p.people || 1)}</section>`; }],
  donnees: ['sky', 'lock', 'Mes données', () => esc(lastBackup()), async () => {
    let usage = '';
    try {
      const est = await navigator.storage?.estimate?.();
      if (est) usage = `${(est.usage / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo utilisés sur cet appareil`;
    } catch (_) { /* */ }
    return `<section class="sec">
          <p class="subtle">${icon('lock', '')} Tout est stocké <b>uniquement sur cet appareil</b>, dans le navigateur. ${usage ? esc(usage) + '.' : ''}</p>
          <div class="note" style="margin:var(--sp-4) 0 var(--sp-4)">Pas de synchronisation automatique entre iPhone, iPad et Mac : enregistre une sauvegarde ici, puis ouvre-la sur l’autre appareil.<br><b>${lastBackup()}</b></div>
          <div class="stack-sm">
            <button class="btn secondary block" data-a="export" data-photos="0">${icon('download')} Sauvegarder (sans photos)</button>
            <button class="btn secondary block" data-a="export" data-photos="1">${icon('download')} Sauvegarde complète (avec photos)</button>
            <label class="btn secondary block" style="cursor:pointer">${icon('upload')} Restaurer une sauvegarde
              <input type="file" accept="application/json,.json" data-c="import" class="sr-only"></label>
            <button class="btn danger block" data-a="wipe">${icon('trash')} Effacer toutes mes données</button>
          </div>
        </section>`;
  }],
  connexions: ['plum', 'love', 'Pas, sommeil et cycle', () => 'Ce qui vient de ton téléphone ou de toi', () => { const p = state.profile; const coach = providerStatus(); return `<section class="sec">
          <div class="list">
            <a class="list-item" href="#/reglages/sante">
              <div class="thumb coral">${icon('love')}</div>
              <div class="grow"><div style="font-weight:600">Pas et sommeil</div><div class="subtle">Depuis Santé, avec un raccourci iPhone</div></div>${icon('right', 'chev')}
            </a>
${tracks(p) ? `<a class="list-item" href="#/coach/cycle"><div class="thumb plum">${icon('cycle')}</div><div class="grow"><div style="font-weight:600">Mon cycle</div><div class="subtle">Saisie manuelle et facultative. ${esc(p.cycleApp || 'Clue')} ne peut pas être lue par une app web.</div></div>${icon('right', 'chev')}</a>` : ''}
            <button class="list-item" data-a="info" data-k="coach">
              <div class="thumb sun">${icon('chat')}</div>
              <div class="grow"><div style="font-weight:600">Coach</div><div class="subtle">${esc(coach.label)}</div></div>${icon('right', 'chev')}
            </button>
          </div>
        </section>`; }],
  apropos: ['sun', 'info', 'À propos', () => 'Le sens de TATAKAE, les crédits', () => `<section class="sec about"><div class="about-h">${mark()}<div>${wordmark()}<span class="kana" lang="ja">${APP_JA}</span></div></div>
          <p>« Bats-toi ! », « Continue de te battre ! ». Contre ce qui te freine : la flemme, le doute, l’envie d’arrêter. Jamais contre ton corps. Une journée ratée ou un nouveau départ ne sont pas des échecs.</p>
          <div class="lex">${Object.values(JA).map((p) => `<div><p class="ja-t" lang="ja">${p.ja}</p><p class="ja-f">« ${p.fr} »</p><p class="ja-r" lang="ja-Latn">${p.ro}</p></div>`).join('')}</div></section>
        <p class="hint" style="padding:var(--sp-5) 0 0">${APP_NAME}. Les conseils de l’app sont généraux et ne remplacent ni un médecin, ni un kiné, ni un coach diplômé. <a href="#/reglages/credits">Crédits</a></p>`],
};

// Après une restauration : relire toutes les données, puis réafficher
async function reloadState() { await loadState(); await keepLevels(await allWorkouts()); applyTheme(); app.refresh(); }

export default {
  title: 'Réglages',
  async render([sub] = []) {
    if (sub === 'compte') return accountView();
    if (sub === 'preferences') return preferencesView();
    if (sub === 'avatar') return avatarView();
    if (sub === 'pause') return pauseView();
    if (sub === 'sante') return healthView();
    if (sub === 'enseignes') return storesView();
    if (sub === 'credits') return creditsView();
    if (PARTS[sub]) return page(banner({ tone: 'plain', back: 'reglages', title: PARTS[sub][2] }), `<div class="settings">${await PARTS[sub][4]()}</div>`);
    const s = state.settings; const p = state.profile; const g = state.weeklyGoals;
    const link = (to, tone, ic, name, info) => `<a class="list-item" href="#/${to}"><span class="thumb ${tone}">${icon(ic)}</span><span class="grow"><span class="nm">${name}</span>${info ? `<br><span class="subtle">${info}</span>` : ''}</span>${icon('right', 'chev')}</a>`;
    const part = (id) => { const [tone, ic, name, info] = PARTS[id]; return link(`reglages/${id}`, tone, ic, name, info(p, s, g)); };
    const group = (title, rows) => `<section class="sec"><h2>${title}</h2><div class="list">${rows.join('')}</div></section>`;
    return page(banner({ tone: 'plain', back: 'accueil', title: 'Réglages' }), `<div class="settings set-home">
        <section class="sec"><a class="av-link" href="#/reglages/avatar"><span class="av-fig">${figure('@salut', { live: true, box: '58 -4 92 150', bare: true })}</span><span class="grow"><h2>Mon avatar</h2><span class="subtle">Personnage, coiffure, tenue et couleurs</span></span>${icon('right', 'chev')}</a></section>
        ${group('Moi', [accountLink(), part('profil'), link('reglages/preferences', 'sun', 'list', 'Mes préférences', 'Objectifs, rythme, alimentation, rappels'), part('objectifs')])}
        ${group('Mon quotidien', [part('sport'), part('repas'), link('coach/reglage', 'sage', 'target', 'Régler mon coach', 'Profil, cycle, salle ou maison'), link('reglages/pause', 'plum', 'pause', 'Mode pause', pauseSummary())])}
        ${group('L’application', [part('donnees'), part('connexions'), link('aide', 'coral', 'book', 'Mode d’emploi', 'Visite guidée et toutes les fonctions'), part('apropos')])}
        <section class="sec"><h2 style="margin-bottom:var(--sp-4)">Apparence</h2>
          <div class="segmented">${['auto', 'clair', 'sombre'].map((t) =>
            `<button data-a="theme" data-v="${t}" aria-pressed="${s.theme === t}">${t === 'auto' ? 'Automatique' : t === 'clair' ? 'Clair' : 'Sombre'}</button>`).join('')}</div>
        </section>
      </div>`);
  },

  changes: {
    ...pauseChanges,
    async p(el) {
      const k = el.dataset.k; let v = el.value;
      if (el.dataset.type === 'number') {
        v = v.trim() === '' ? null : Number(String(v).trim().replace(',', '.'));
        if (v != null && !Number.isFinite(v)) { toast('Nombre non reconnu', 'alert'); return; }
      }
      await saveProfile({ [k]: v });
      toast('Enregistré');
    },
    async plist(el) {
      const list = el.value.split(',').map((x) => x.trim()).filter(Boolean);
      await saveProfile({ [el.dataset.k]: list });
      toast(el.dataset.k === 'dislikes' ? 'Enregistré. Régénère les menus pour en tenir compte.' : 'Enregistré');
    },
    async milestone(el) {
      const m = { ...(state.profile.milestone || {}) };
      if (el.dataset.k === 'milestoneLabel') m.label = el.value; else m.date = el.value;
      await saveProfile({ milestone: m });
      toast('Enregistré');
    },
    async trackWeight(el) { await saveSettings({ trackWeight: el.checked }); toast('Enregistré'); },
    async breakfast(el) { await saveProfile({ breakfast: el.checked }); toast('Pris en compte dans les prochains menus'); },
    async desserts(el) { await saveProfile({ desserts: el.checked }); toast('Pris en compte dans les prochains menus'); },
    async snacks(el) { await saveProfile({ snacks: el.checked }); toast('Pris en compte dans les prochains menus'); },
    async import(el) { const file = el.files?.[0]; el.value = ''; if (file) await restore(file, reloadState); },
  },

  actions: {
    ...pauseActions, ...preferencesActions, ...avatarActions, ...healthActions, ...storesActions, ...accountActions(() => reloadState()),
    async day(el) {
      const v = Number(el.dataset.v); const cur = new Set(state.profile.trainingDays || []);
      cur.has(v) ? cur.delete(v) : cur.add(v);
      await saveProfile({ trainingDays: [...cur] }); app.refresh();
    },
    async equip(el) {
      const v = el.dataset.v; const cur = new Set(state.profile.equipment || []);
      cur.has(v) ? cur.delete(v) : cur.add(v);
      await saveProfile({ equipment: [...cur] }); app.refresh();
    },
    async dbAdd() {
      const n = Number(document.getElementById('f-db').value.trim().replace(',', '.'));
      if (!Number.isFinite(n) || n <= 0 || n > 100) { toast('Écris un poids en kg, par exemple 2,5', 'info'); return; }
      await saveProfile({ dumbbells: [...new Set([...ownedKg(), n])].sort((a, b) => a - b) }); app.refresh();
    },
    async dbDel(el) { await saveProfile({ dumbbells: ownedKg().filter((k) => k !== Number(el.dataset.v)) }); app.refresh(); },
    async batch(el) {
      const v = Number(el.dataset.v); const cur = new Set(state.settings.menuBatchDays || []);
      cur.has(v) ? cur.delete(v) : cur.add(v);
      await saveSettings({ menuBatchDays: [...cur] }); app.refresh();
    },
    regen: () => askRegen(today()),
    async goal(el) {
      const k = el.dataset.k; const d = Number(el.dataset.d);
      if (k === 'water') { await keepWaterGoals(); await saveProfile({ waterGoalGlasses: Math.max(2, Math.min(14, state.profile.waterGoalGlasses + d)) }); }
      else if (k === 'people') await saveProfile({ people: Math.max(1, Math.min(8, (state.profile.people || 1) + d)) });
      else if (k === 'sleep') await saveProfile({ sleepGoalHours: Math.max(5, Math.min(10, state.profile.sleepGoalHours + d * 0.5)) });
      else await saveWeeklyGoals({ [k]: Math.max(1, Math.min(7, state.weeklyGoals[k] + d)) });
      app.refresh();
    },
    async theme(el) { await saveSettings({ theme: el.dataset.v }); applyTheme(); app.refresh(); },
    export: (el) => backup({ withPhotos: el.dataset.photos === '1', after: () => app.refresh() }),
    async wipe() {
      const ok = await confirmSheet({
        title: 'Effacer toutes les données ?',
        message: 'Séances, trajets GPS, repas, check-ins, mesures et photos seront supprimés <b>définitivement</b> de cet appareil. Cette action est irréversible. Fais une sauvegarde avant si tu as un doute.',
        confirm: 'Oui, tout effacer', danger: true,
      });
      if (!ok) return;
      await wipeGps(); await wipeAll(); for (const w of ['compte', 'restauration']) await dropCopy(w).catch(() => {}); location.reload();
    },
    info(el) {
      const k = el.dataset.k;
      const content = {
        coach: { title: 'Coach', body: providerStatus().details },
      }[k];
      openSheet({ title: content.title, body: `<div class="muted">${content.body}</div>` });
    },
  },
};
