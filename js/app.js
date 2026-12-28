// TATAKAE — point d'entrée : routeur, barre d'onglets, délégation d'événements, thème.
import { loadState, state } from './core/state.js';
import { requestPersistence } from './core/db.js';
import { APP_NAME, APP_JA, mark, wordmark } from './core/brand.js';
import { icon } from './core/icons.js';
import { subNav } from './core/nav.js';
import { topSheet, esc, toast, closeAllSheets } from './core/ui.js';
import { today } from './core/dates.js';
import { allWorkouts } from './core/state.js';
import { keepLevels } from './core/coaching.js';
import { bindCharts } from './core/charts.js';
import { animateFigures, refreshAvatar } from './art/figure.js';

import home from './screens/home.js';
import sport from './screens/sport.js';
import player from './screens/player.js';
import live from './screens/live.js';
import walk from './screens/walk.js';
import runlive from './screens/runlive.js';
import nutrition from './screens/nutrition.js';
import progress from './screens/progress.js';
import wellbeing from './screens/wellbeing.js';
import settings from './screens/settings.js';
import onboarding from './screens/onboarding.js';
import { guide, visit } from './screens/guide.js';
import { firstTime } from './core/onboarding.js';
import { gate } from './screens/account.js';
import { gated } from './core/account.js';
import parcours from './screens/parcours.js';
import sortie from './screens/sortie.js';
import { loadOuting } from './core/outing.js';
import coachday from './screens/coachday.js';
import program from './screens/program.js';
import { syncProgram } from './core/programday.js';
import { showUpdate, watchUpdates } from './core/update.js';
import { watchPull } from './core/pull.js';
import { openCoach } from './coach/coach.js';
import search from './screens/search.js';

const ROUTES = { accueil: home, sport, seance: player, live, marche: walk, course: runlive, nutrition, progres: progress, 'bien-etre': wellbeing, reglages: settings, coach: coachday, programme: program, parcours, sortie, bienvenue: onboarding, visite: visit, aide: guide, recherche: search };

const TABS = [
  { id: 'accueil', label: 'Accueil', icon: 'home' },
  { id: 'sport', label: 'Sport', icon: 'sport' },
  { id: 'nutrition', label: 'Nutrition', icon: 'food' },
  { id: 'progres', label: 'Progrès', icon: 'progress' },
  { id: 'bien-etre', label: 'Bien-être', icon: 'heart' },
];

const view = document.getElementById('view');
const tabbar = document.getElementById('tabbar');
let current = { screen: null, name: '', params: [], path: '' };
let innerNavs = 0; // navigations faites à l'intérieur de l'app depuis l'ouverture

export const app = {
  go(path) { location.hash = '#/' + path.replace(/^#?\//, ''); },
  // Retour : on ne remonte l'historique que s'il contient une page de l'app,
  // sinon on irait vers le site précédent (ou on quitterait la PWA).
  back(fallback = 'accueil') { if (innerNavs > 0) history.back(); else app.go(fallback); },
  refresh: () => render(true),
  get current() { return current; },
};
window.elan = app; // pratique pour déboguer depuis la console

// ---------- Thème ----------
const mq = window.matchMedia('(prefers-color-scheme: dark)');
let themeTimer;
export function applyTheme() {
  const t = state.settings.theme;
  const dark = t === 'sombre' || (t === 'auto' && mq.matches);
  const root = document.documentElement; const next = dark ? 'dark' : 'light';
  if (root.dataset.theme && root.dataset.theme !== next) { // bascule en fondu, puis les personnages reprennent la lumière du thème
    root.classList.add('themed'); clearTimeout(themeTimer); themeTimer = setTimeout(() => { root.classList.remove('themed'); tintChrome(); }, 480);
    root.dataset.theme = next; refreshAvatar();
  }
  root.dataset.theme = next;
  tintChrome();
}
mq.addEventListener?.('change', () => { if (!locked) applyTheme(); });

// La barre du navigateur prend la couleur du bandeau affiché
function tintChrome() {
  const top = view.querySelector('.gate, .land, .stage, .ban');
  const c = top ? getComputedStyle(top).backgroundColor : getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', c));
}

// ---------- Rendu ----------
function parseHash() {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, '')) || 'accueil';
  const [path, query = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const q = Object.fromEntries(new URLSearchParams(query));
  return { name: parts[0], params: parts.slice(1), query: q, path: raw };
}

let lastTab = -1;
function renderTabbar(active, hidden, path = '') {
  const at = TABS.findIndex((t) => t.id === active); const from = lastTab < 0 ? at : lastTab; if (at >= 0) lastTab = at;
  const subs = subNav(active).map(([to, l]) => `<a href="#/${to}" ${path.split('?')[0].startsWith(to) ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  tabbar.classList.toggle('hidden', !!hidden);
  tabbar.innerHTML = (at >= 0 ? `<i class="tab-ind" style="--from:${from};--to:${at}"></i>` : '') + '<a class="wordmark side-brand" href="#/accueil">' + mark() + wordmark() + '<span class="kana" lang="ja">' + APP_JA + '</span></a>' + TABS.map((t) =>
    `<a class="tab" href="#/${t.id}" ${t.id === active ? 'aria-current="page"' : ''}>${icon(t.icon)}<span>${t.label}</span></a>${t.id === active && subs ? `<div class="subnav">${subs}</div>` : ''}`).join('') +
    `<a class="tab side-foot" href="#/recherche" ${active === 'recherche' ? 'aria-current="page"' : ''}>${icon('search')}<span>Rechercher</span></a><a class="tab side-foot last" href="#/programme" ${active === 'programme' ? 'aria-current="page"' : ''}>${icon('target')}<span>Mon programme</span></a>${active === 'programme' && state.prog.status === 'on' && subs ? `<div class="subnav">${subs}</div>` : ''}<button class="tab side-foot last" data-a="__coach">${icon('chat')}<span>Coach</span></button><a class="tab side-foot last" href="#/reglages" ${active === 'reglages' ? 'aria-current="page"' : ''}>${icon('settings')}<span>Réglages</span></a>`;
}

// Après un geste (un verre d'eau, une habitude), barres et anneaux partent de leur ancienne valeur au lieu de sauter
const GLIDE = [['.bar i', (e) => e.style.width, (e, v) => { e.style.width = v; }], ['.rings .v', (e) => getComputedStyle(e).strokeDasharray, (e, v) => { e.style.strokeDasharray = v; }]];
const readGlide = () => GLIDE.map(([q, get]) => [...view.querySelectorAll(q)].map(get));
function glide(old) {
  GLIDE.forEach(([q, get, set], i) => {
    const els = [...view.querySelectorAll(q)]; if (els.length !== old[i].length) return;
    els.forEach((e, k) => { const to = get(e); if (to === old[i][k]) return; set(e, old[i][k]); void e.getBoundingClientRect(); set(e, i ? '' : to); });
  });
}
let enterTimer;
let locked = false; // page d'arrivée affichée : aucun autre écran ne s'ouvre
// Transitions (27/12/2026) : fondu continu entre deux écrans, l'image d'un plat qui grandit jusqu'à sa fiche, et une liste retrouvée
// à la même hauteur au retour. Sans prise en charge par le navigateur, ou si la personne réduit les animations, l'ancien passage reste.
const heights = new Map(); let step = history.state?.n ?? 0; history.scrollRestoration = 'manual'; if (history.state?.n == null) history.replaceState({ ...history.state, n: 0 }, ''); let pressed = null; // pressed : image du plat touchée
const DISH = /^nutrition\/recette\/([^/?]+)/; const seenOn = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="nutrition/recette/"]'); pressed = a && [...a.querySelectorAll('.dish'), ...(a.parentElement?.querySelectorAll('.dish') || [])][0]; }, true);
const smooth = (screen, before) => !!document.startViewTransition && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches && !!before && !before.fullscreen && !screen.fullscreen;
const share = (e) => { if (seenOn(e)) e.style.viewTransitionName = 'plat'; };
let renderToken = 0; let goingBack = false; addEventListener('click', (e) => { goingBack = !!e.target.closest?.('[data-a="__back"], .ob-prev, .topbar > a.tb:first-child'); }, true);
async function render(keepScroll = false) {
  if (locked) { current = { screen: gate, name: '', params: [], path: '' }; view.classList.add('fullscreen'); tabbar.classList.add('hidden'); view.innerHTML = await gate.render(); tintChrome(); document.title = APP_NAME; return; }
  const { name, params, query, path } = parseHash();
  const screen = ROUTES[name];
  if (!state.onboarded && screen !== onboarding) { history.replaceState(null, '', `#/bienvenue/${state.onb.step || 'accueil'}`); return render(); } // première ouverture : reprise là où on s'était arrêté
  if (!screen) { app.go('accueil'); return; }
  const token = ++renderToken;
  const sameRoute = current.path === path;
  const y = window.scrollY; const before = current; const wasFull = !!before.screen?.fullscreen; const back = goingBack;
  if (!sameRoute && before.path) heights.set(before.path, y);
  if (current.screen && current.screen !== screen && current.screen.unmount) current.screen.unmount();
  current = { screen, name, params, query, path };
  let html;
  try {
    await syncProgram().catch((e) => console.error(e)); html = await screen.render(params, query);
  } catch (err) {
    console.error(err);
    html = `<div class="wrap"><section class="sec" style="padding-top:var(--sp-6)"><h2>Cet écran n’a pas pu s’afficher</h2><p class="muted">Tes données ne sont pas touchées.</p><pre class="small" style="white-space:pre-wrap">${esc(err.message)}</pre></section></div>`;
  }
  if (token !== renderToken) return; // un autre rendu a pris le relais
  const move = !sameRoute && !wasFull && smooth(screen, before.screen); const swap = () => {
  if (token !== renderToken) return;
  view.classList.toggle('fullscreen', !!screen.fullscreen); view.classList.toggle('vt', move);
  if (!(keepScroll && sameRoute)) {
    view.classList.toggle('back', goingBack); goingBack = false; view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
    view.classList.add('enter'); clearTimeout(enterTimer); enterTimer = setTimeout(() => view.classList.remove('enter'), 1700);
  }
  const old = keepScroll && sameRoute ? readGlide() : null;
  view.innerHTML = html;
  if (old) glide(old);
  showUpdate();
  renderTabbar(name, screen.fullscreen, path);
  bindCharts(view);
  tintChrome();
  animateFigures();
  if (screen.mount) screen.mount(view, params, query);
  const on = view.querySelector('.tabs [aria-selected=true]'); if (on) { const box = on.parentElement; box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.clientWidth) / 2; } // onglet choisi toujours visible
  window.scrollTo(0, keepScroll && sameRoute ? y : back ? heights.get(path) || 0 : 0);
  document.title = screen.title ? `${screen.title} · ${APP_NAME}` : APP_NAME;
  if (move) { const to = DISH.exec(path); const from = back && DISH.exec(before.path); if (to) share(view.querySelector('.rec-hero .dish')); else if (from) share([...view.querySelectorAll(`a[href="#/nutrition/recette/${CSS.escape(from[1])}"]`)].flatMap((a) => [...a.querySelectorAll('.dish')]).find(seenOn)); }
  };
  if (!move) { swap(); return; }
  const plain = () => view.querySelectorAll('.dish').forEach((e) => { if (e.style.viewTransitionName) e.style.viewTransitionName = ''; }); plain(); // un seul plat partagé à la fois
  if (DISH.test(path) && pressed?.isConnected) share(pressed); else if (back && DISH.test(before.path)) share(view.querySelector('.rec-hero .dish')); pressed = null;
  document.documentElement.classList.toggle('vt-back', back); const vt = document.startViewTransition(swap); vt.ready.catch(() => {}); const mine = token; vt.finished.catch(() => {}).then(() => { if (mine === renderToken) plain(); });
  await vt.updateCallbackDone;
}

// ---------- Délégation d'événements ----------
const GLOBAL = {
  __coach: () => openCoach(),
  __nav: (el) => app.go(el.dataset.href),
  __back: (el) => app.back(el.dataset.fallback),
};

function handlerFor(el, kind) {
  const name = el.dataset[kind];
  const inSheet = el.closest('.sheet');
  const sheet = inSheet ? topSheet() : null;
  const scope = sheet ? (kind === 'a' ? sheet.actions : sheet.changes) : (kind === 'a' ? current.screen?.actions : current.screen?.changes);
  return (scope && scope[name]) || GLOBAL[name];
}

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-a]');
  if (!el || el.closest('[aria-disabled="true"]')) return;
  const fn = handlerFor(el, 'a');
  if (!fn) return;
  ev.preventDefault();
  try { await fn(el, ev); } catch (err) { console.error(err); toast('Oups, une erreur : ' + err.message, 'alert'); }
});

const onChange = async (ev) => {
  const el = ev.target.closest('[data-c]');
  if (!el) return;
  if (ev.type === 'input' && !el.hasAttribute('data-live')) return;
  const fn = handlerFor(el, 'c');
  if (!fn) return;
  try { await fn(el, ev); } catch (err) { console.error(err); toast('Oups : ' + err.message, 'alert'); }
};
document.addEventListener('change', onChange);
document.addEventListener('input', onChange);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && topSheet()) topSheet().close();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !locked && !topSheet() && !current.screen?.fullscreen) { e.preventDefault(); app.go('recherche'); } // Mac et iPad avec clavier
});

window.addEventListener('hashchange', () => { innerNavs++;
  const n = history.state?.n; if (n == null) { step += 1; history.replaceState({ ...history.state, n: step }, ''); } else { goingBack = n < step; step = n; } // bouton ou geste « retour » du téléphone
  closeAllSheets(); render(); });

// ---------- Changement de jour ----------
// L'app peut rester ouverte toute la nuit : au réveil, on affiche le bon jour.
const BUSY = ['seance', 'live', 'marche', 'course', 'sortie', 'bienvenue', 'visite']; const busy = () => BUSY.includes(current.name) || current.path.endsWith('/go'); // routine pas à pas comprise
let shownDay = today();
function watchDay() {
  const check = () => {
    if (document.visibilityState !== 'visible' || today() === shownDay || topSheet() || busy() || document.querySelector('#v-frame iframe')) return; // jamais pendant une séance ou une vidéo
    if (document.activeElement?.matches?.('input, textarea, select')) return; // jamais pendant une saisie
    shownDay = today(); render();
  };
  document.addEventListener('visibilitychange', check); window.addEventListener('focus', check);
  setInterval(check, 20000);
}

// ---------- Démarrage ----------
async function boot() {
  if (gated()) {
    locked = true; document.documentElement.dataset.theme = mq.matches ? 'dark' : 'light';
    try { await render(); } catch (err) { console.error(err); window.splashHelp?.('Tes données n’ont pas pu être ouvertes. Elles ne sont pas effacées : ferme les autres fenêtres de l’app, puis réessaie.'); return; }
    unveil(); offline(); return;
  }
  try { await loadState(); } catch (err) { // base locale illisible : on l'explique au lieu de rester sur l'écran de lancement
    console.error(err); window.splashHelp?.('Tes données n’ont pas pu être ouvertes. Elles ne sont pas effacées : ferme les autres fenêtres de l’app, puis réessaie.'); return;
  }
  await keepLevels(await allWorkouts());
  await loadOuting().catch((e) => console.error(e)); // sortie GPS interrompue : retrouvée, jamais perdue
  await firstTime(); // quelqu'un qui a déjà des données ne revoit jamais la mise en route
  applyTheme();
  await render();
  unveil();
  requestPersistence();
  watchDay();
  watchPull({ view, refresh: app.refresh, busy });
  offline();
}
function unveil() {
  const splash = document.getElementById('splash');
  if (splash) { splash.classList.add('off'); setTimeout(() => splash.remove(), 800); }
}
function offline() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && (window.isSecureContext || local)) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => { watchUpdates(r); navigator.serviceWorker.ready.then((k) => setTimeout(() => k.active?.postMessage('medias'), 4000)); }).catch(() => console.info('Mode hors ligne indisponible dans ce navigateur (normal hors HTTPS ou en aperçu).'));
  }
}
boot();
