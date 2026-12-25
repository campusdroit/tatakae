// Service worker TATAKAE : « réseau d'abord, cache en secours ».
// En ligne → toujours la dernière version. Hors ligne → la version en cache.
// Aucune donnée personnelle ne transite ici : elles restent dans IndexedDB.
const CACHE = 'elan-v14';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './icons/icon.svg', './icons/icon-app.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './js/app.js', './js/core/db.js', './js/core/dates.js', './js/core/ui.js', './js/core/icons.js',
  './js/core/state.js', './js/core/stats.js', './js/core/charts.js', './js/core/motivation.js',
  './js/core/layout.js', './js/core/brand.js', './js/data/injuries.js', './js/art/figure.js', './js/art/avatar.js', './js/screens/avatar.js', './js/art/plates.js', './js/art/scenes.js',
  './js/data/defaults.js', './js/data/exercises.js', './js/data/workouts.js', './js/data/recipes.js',
  './js/data/planner.js', './js/data/ingredients.js', './js/data/prices.js', './js/core/shopping.js', './js/screens/shopping.js', './js/core/meals.js', './js/core/update.js', './js/core/energy.js', './js/core/intake.js', './js/data/ciqual.js', './js/data/foods.js', './js/screens/energy.js', './js/screens/food.js', './js/screens/trends.js', './js/screens/planning.js', './js/data/library.js', './js/art/muscles.js', './js/core/training.js', './js/core/device.js',
  './js/screens/library.js', './js/screens/sessions.js', './js/screens/replace.js', './js/screens/live.js', './js/core/walk.js', './js/screens/walk.js',
  './js/screens/home.js', './js/screens/sport.js', './js/screens/player.js', './js/screens/nutrition.js',
  './js/screens/progress.js', './js/screens/weight.js', './js/screens/injuries.js', './js/screens/wellbeing.js', './js/screens/settings.js',
  './js/coach/coach.js', './js/coach/engine.js', './js/coach/providers.js',
  './js/integrations/health.js', './js/screens/health.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Seulement nos anciens caches : une autre app peut partager la même adresse (GitHub Pages)
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('elan-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.url.includes('version.txt')) return; // la version se lit toujours en direct
  e.respondWith(
    // no-cache : GitHub Pages autorise 10 min de copie, ce qui mélangerait deux versions après une mise à jour
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((r) => r || c.match('./index.html'))))
  );
});
