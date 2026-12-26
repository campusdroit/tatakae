// Tutoriel : visite guidée (#/visite/<étape>) et mode d'emploi (#/aide). Textes dans js/data/guide.js.
// La visite reprend la scène de la mise en route. Elle ne change aucune donnée, sauf settings.guide (vue ou refusée).
import { VISIT, GUIDE } from '../data/guide.js';
import { state, saveSettings } from '../core/state.js';
import { tracks } from '../core/cycle.js';
import { landscape } from '../art/scenes.js';
import { figure, bust } from '../art/figure.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { app } from '../app.js';

const seen = async () => { if (!state.settings.guide) await saveSettings({ guide: 'vu' }); };
const dusk = new Date(2026, 0, 1, 19, 10);
// Où toucher : la vraie barre de l'app en petit, avec le bon onglet allumé
const BAR = [['accueil', 'home', 'Accueil'], ['sport', 'sport', 'Sport'], ['nutrition', 'food', 'Nutrition'], ['progres', 'progress', 'Progrès'], ['bien-etre', 'heart', 'Bien-être']];
const side = () => matchMedia('(min-width: 960px)').matches; // sur grand écran, le menu est à gauche et contient aussi le Coach
const where = (id) => (id === 'coach' && side()
  ? `<div class="gd-top" role="img" aria-label="Coach, en bas du menu de gauche"><span class="gd-pill on">${icon('chat')}Coach</span><span class="subtle">En bas du menu de gauche</span></div>`
  : id === 'coach' || id === 'moi'
  ? `<div class="gd-top" role="img" aria-label="${id === 'coach' ? 'Bouton Coach, en haut de l’écran' : 'Ton compagnon, en haut à droite'}"><span class="grow"></span><span class="gd-pill ${id === 'coach' ? 'on' : ''}">${icon('chat')}Coach</span><span class="gd-me ${id === 'moi' ? 'on' : ''}">${bust()}</span></div>`
  : `<div class="gd-bar" role="img" aria-label="Onglet ${BAR.find((b) => b[0] === id)[2]} du menu">${BAR.map(([k, ic, l]) => `<span class="${k === id ? 'on' : ''}">${icon(ic)}<small>${l}</small></span>`).join('')}</div>`);

let shown = null;
export const visit = {
  title: 'Visite guidée', fullscreen: true,
  render([id = ''] = []) {
    const i = Math.max(0, VISIT.findIndex((x) => x[0] === id)); const [, title, say, pose, at, points] = VISIT[i]; const last = i === VISIT.length - 1; const n = VISIT.length;
    const from = shown ?? 0; shown = i + 1;
    return `<div class="ob" data-step="visite">
      <div class="ob-sky">${landscape(dusk)}<div class="ob-fig" aria-hidden="true">${figure(pose, { live: true, box: '52 -12 96 158', bare: true })}</div><p class="ob-say">${say}</p></div>
      <div class="ob-side"><div class="ob-top"><div class="ob-prog"><span class="subtle num">Visite guidée · ${i + 1} sur ${n}</span><div class="ob-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${i + 1}" aria-label="Progression"><i style="--from:${from / n};--to:${(i + 1) / n}"></i></div></div>${last ? '' : '<button class="txt-btn" data-a="gdQuit">Passer</button>'}</div>
        <div class="ob-in"><h1 tabindex="-1">${title}</h1>${where(at)}<ul class="gd-pts">${points.map(([ic, t, d]) => `<li><span class="thumb coral">${icon(ic)}</span><span><b>${t}</b><span>${d}</span></span></li>`).join('')}</ul></div>
        <div class="ob-foot">${last ? '<button class="txt-btn ob-skip" data-a="gdAll">Voir le mode d’emploi complet</button>' : ''}<div class="ob-btns">${i ? `<button class="btn secondary ob-prev" data-a="gdGo" data-v="${VISIT[i - 1][0]}" aria-label="Précédent">${icon('left')}<span>Précédent</span></button>` : ''}<button class="btn" ${last ? 'data-a="gdQuit"' : `data-a="gdGo" data-v="${VISIT[i + 1][0]}"`}>${last ? 'C’est compris' : 'Continuer'}</button></div></div></div></div>`;
  },
  mount(view) { view.querySelector('.ob h1')?.focus({ preventScroll: true }); },
  actions: {
    gdGo: (el) => app.go(`visite/${el.dataset.v}`),
    async gdQuit() { await seen(); shown = null; app.go('accueil'); },
    async gdAll() { await seen(); shown = null; app.go('aide'); },
  },
};

// ---------- Mode d'emploi ----------
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'\u00a0]/g, ' ').replace(/œ/g, 'oe');
const mine = (it) => (it.when === 'weight' ? !!state.settings.trackWeight : it.when === 'cycle' ? tracks(state.profile) : true);
const topic = (it) => `<details class="fold" data-t="${plain([it.q, ...it.steps, it.tip || ''].join(' ')).replace(/"/g, '')}"><summary>${it.q}${icon('right', 'chev')}</summary><div class="gd-how"><ol>${it.steps.map((s) => `<li>${s}</li>`).join('')}</ol>${it.tip ? `<p class="hint">${it.tip}</p>` : ''}${it.to ? `<a class="btn secondary small" href="#/${it.to}">${it.go}</a>` : ''}</div></details>`;

export const guide = {
  title: 'Mode d’emploi',
  async render() {
    await seen();
    return page(banner({ tone: 'peach', backBtn: 'reglages', title: 'Mode d’emploi', sub: 'Tout ce que tu peux faire, et comment.' }), `
      <div class="v-search"><input class="input" type="search" data-c="gdQ" data-live placeholder="Chercher : courses, courir, pause…" aria-label="Chercher dans le mode d’emploi" autocomplete="off"></div>
      <p id="gd-none" class="muted" role="status" hidden>Rien à ce sujet. Essaie un autre mot, ou demande au coach.</p>
      <div class="gd-list"><a class="sec prog-in" id="gd-visit" href="#/visite/accueil"><span class="thumb coral">${icon('play')}</span><span class="grow"><b>Visite guidée</b><span class="subtle">Le tour de l’app avec ton compagnon, ${VISIT.length} écrans courts</span></span>${icon('right', 'chev')}</a>
      ${GUIDE.map((c) => sec(`<span class="gd-h"><span class="thumb ${c.tone}">${icon(c.icon)}</span>${c.title}</span>`, c.items.filter(mine).map(topic).join(''))).join('')}</div>`);
  },
  actions: {},
  changes: {
    gdQ(el) {
      const words = plain(el.value).split(/\s+/).filter(Boolean); let n = 0;
      for (const s of document.querySelectorAll('.gd-list > section')) { let k = 0; for (const d of s.querySelectorAll('details')) { const ok = words.every((w) => d.dataset.t.includes(w)); d.hidden = !ok; if (ok) k++; } s.hidden = !k; n += k; }
      document.getElementById('gd-visit').hidden = !!words.length; document.getElementById('gd-none').hidden = !!n;
    },
  },
};

// Accueil : proposé une seule fois, jusqu'à la visite ou au refus
export const guideCard = () => (state.settings.guide ? '' : sec('Découvrir TATAKAE', `<p class="muted">Un petit tour pour savoir où tout se trouve. Tu le retrouveras dans Réglages, « Mode d’emploi ».</p>
  <div class="row wrap" style="margin-top:var(--sp-3)"><a class="btn small" href="#/visite/accueil">Commencer la visite</a><button class="btn secondary small" data-a="gdNo">Non merci</button></div>`));
export const guideActions = { async gdNo() { await saveSettings({ guide: 'non' }); await app.refresh(); } };
