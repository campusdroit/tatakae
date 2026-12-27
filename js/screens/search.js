// Recherche dans toute l'app : une page, un champ, des résultats rangés par sujet. Règles dans js/core/search.js.
import { state } from '../core/state.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc } from '../core/ui.js';
import { plate } from '../art/plates.js';
import { figure } from '../art/figure.js';
import { empty } from '../art/blank.js';
import { load, search as lessons, plain } from '../core/body.js';
import { searchAll, norm } from '../core/search.js';

const IDEAS = ['Gainage', 'Curry', 'Budget', 'Sommeil', 'Haltères', 'Sauvegarder'];
let q = ''; let book = null; // fiches « Comprendre mon corps », chargées à la première recherche
const row = (x) => `<a class="list-item" href="#/${x.to}">${x.plate ? plate(x.plate) : x.fig ? `<span class="thumb fg coral">${figure(x.fig)}</span>` : `<span class="thumb ${x.tone}">${icon(x.icon)}</span>`}<span class="grow"><span class="nm">${esc(x.name)}</span>${x.sub ? `<br><span class="subtle">${esc(x.sub)}</span>` : ''}</span>${icon('right', 'chev')}</a>`;
const ALL = { recipes: ['nutrition/recettes', 'Toutes les recettes'], ex: ['sport/exercices', 'Tous les exercices'], body: ['bien-etre/comprendre', 'Toutes les fiches'], help: ['aide', 'Mode d’emploi'] };

function results() {
  if (norm(q).length < 2) return `<section class="sec"><h2>Par exemple</h2><div class="chips wrap" style="margin-top:var(--sp-3)">${IDEAS.map((x) => `<button class="chip" data-a="srIdea" data-v="${x}">${x}</button>`).join('')}</div><p class="hint" style="margin:var(--sp-3) 0 0">Recettes, exercices, fiches, réglages : tout se cherche ici, même sans Internet.</p></section>`;
  const found = book ? lessons(book, q, state.profile).lessons.map((l) => ({ to: `bien-etre/comprendre/f/${l.id}`, icon: 'book', tone: 'plum', name: plain(l.t), sub: plain(l.s) })) : null; const g = searchAll(q, found);
  if (!g.length) return `<section class="sec">${empty(`Rien trouvé pour « ${esc(q.trim())} ». Essaie un seul mot, ou un mot plus courant.`, { art: 'loupe' })}</section>`;
  return `<p class="sr-only" role="status">${g.reduce((n, x) => n + x.items.length, 0)} résultats</p>${g.map((x) => sec(x.title, `<div class="list">${x.items.map(row).join('')}</div>`, ALL[x.id] ? { link: `<a class="link" href="#/${ALL[x.id][0]}">${ALL[x.id][1]}</a>` } : {})).join('')}`;
}
const draw = () => { const box = document.getElementById('sr-res'); if (box) box.innerHTML = results(); };

export default {
  title: 'Rechercher',
  render(params, query = {}) {
    if (query.q != null) q = query.q;
    return page(banner({ tone: 'plain', backBtn: 'accueil', title: 'Rechercher' }), `<div class="v-search sr-in">${icon('search')}<input class="input" id="sr-q" type="search" enterkeyhint="search" data-c="srQ" data-live value="${esc(q)}" placeholder="Recette, exercice, réglage…" aria-label="Rechercher dans toute l’app" autocomplete="off" autocorrect="off" spellcheck="false"></div><div id="sr-res" class="sr-res">${results()}</div>`);
  },
  mount() {
    const el = document.getElementById('sr-q'); el?.focus({ preventScroll: true }); if (el && q) el.setSelectionRange(q.length, q.length);
    if (!book) load().then((b) => { book = b; if (norm(q).length >= 2) draw(); }).catch((e) => console.error(e));
  },
  actions: { srIdea(el) { q = el.dataset.v; document.getElementById('sr-q').value = q; draw(); } },
  changes: { srQ(el) { q = el.value; draw(); } },
};
