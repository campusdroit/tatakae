// Service worker TATAKAE : « copie locale d'abord ». L'app s'ouvre tout de suite, même sans réseau
// ou avec un réseau très faible. Une nouvelle version est téléchargée entière dans un nouveau cache,
// puis attend que la personne touche « Mettre à jour » (js/core/update.js) ou ferme l'app :
// deux versions ne se mélangent jamais.
// Le nom du cache est remplacé par le numéro de version à chaque mise en ligne : c'est lui qui
// déclenche la mise à jour. Aucune donnée personnelle ne transite ici : elles restent dans IndexedDB.
const CACHE = 'elan-20261225202227';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './icons/icon.svg', './icons/icon-app.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './js/app.js', './js/core/db.js', './js/core/dates.js', './js/core/ui.js', './js/core/icons.js',
  './js/core/state.js', './js/core/stats.js', './js/core/charts.js', './js/core/motivation.js',
  './js/core/layout.js', './js/core/brand.js', './js/data/injuries.js', './js/art/figure.js', './js/art/avatar.js', './js/screens/avatar.js', './js/art/plates.js', './js/art/scenes.js',
  './js/data/defaults.js', './js/data/exercises.js', './js/data/workouts.js', './js/data/recipes.js',
  './js/data/planner.js', './js/data/ingredients.js', './js/data/prices.js', './js/core/shopping.js', './js/screens/shopping.js', './js/core/meals.js', './js/core/update.js', './js/core/backup.js', './js/core/wins.js', './js/core/report.js', './js/screens/report.js', './js/core/pause.js', './js/screens/pause.js', './js/data/gear.js', './js/data/treats.js', './js/core/cravings.js', './js/screens/kitchen.js', './js/core/energy.js', './js/core/intake.js', './js/data/ciqual.js', './js/data/foods.js', './js/screens/energy.js', './js/screens/food.js', './js/screens/trends.js', './js/screens/planning.js', './js/data/library.js', './js/data/moves.js', './js/art/moves.js', './js/data/paths.js', './js/core/coaching.js', './js/screens/paths.js', './js/art/muscles.js', './js/core/training.js', './js/core/device.js',
  './js/screens/library.js', './js/screens/sessions.js', './js/screens/replace.js', './js/screens/live.js', './js/core/walk.js', './js/screens/walk.js',
  './js/screens/home.js', './js/screens/sport.js', './js/screens/player.js', './js/screens/nutrition.js',
  './js/screens/progress.js', './js/screens/weight.js', './js/screens/injuries.js', './js/screens/wellbeing.js', './js/screens/settings.js',
  './js/coach/coach.js', './js/coach/engine.js', './js/coach/understand.js', './js/coach/providers.js',
  './js/integrations/health.js', './js/screens/health.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', (e) => { if (e.data === 'maj') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Seulement nos anciens caches : une autre app peut partager la même adresse (GitHub Pages)
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('elan-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sur le Mac de développement, chaque modification doit apparaître tout de suite : réseau d'abord
const LOCAL = ['localhost', '127.0.0.1'].includes(self.location.hostname);
const saved = (req) => caches.open(CACHE).then((c) => c.match(req.mode === 'navigate' ? './index.html' : req, { ignoreSearch: true }));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.url.includes('version.txt')) return;
  if (LOCAL) { e.respondWith(fetch(req, { cache: 'no-cache' }).catch(() => saved(req).then((r) => r || Response.error()))); return; }
  // Fichier absent de la copie (cache effacé par l'appareil) : on revient au réseau
  e.respondWith(saved(req).catch(() => null).then((r) => r || fetch(req)));
});
