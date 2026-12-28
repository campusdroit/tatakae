// Service worker TATAKAE : « copie locale d'abord ». L'app s'ouvre tout de suite, même sans réseau
// ou avec un réseau très faible. Une nouvelle version est téléchargée entière dans un nouveau cache,
// puis attend que la personne touche « Mettre à jour » (js/core/update.js) ou ferme l'app :
// deux versions ne se mélangent jamais.
// Le nom du cache est remplacé par le numéro de version à chaque mise en ligne : c'est lui qui
// déclenche la mise à jour. Aucune donnée personnelle ne transite ici : elles restent dans IndexedDB.
const CACHE = 'elan-20261228015914';
const SHELL = [
  './', './index.html', './manifest.webmanifest', './css/app.css', './css/parcours.css', './css/onboarding.css',
  './icons/icon.svg', './icons/icon-app.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './js/app.js', './js/core/db.js', './js/core/merge.js', './js/core/account.js', './js/screens/account.js', './js/screens/restore.js', './js/core/dates.js', './js/core/ui.js', './js/core/icons.js',
  './js/core/state.js', './js/core/stats.js', './js/core/charts.js', './js/core/motivation.js',
  './js/core/layout.js', './js/core/nav.js', './js/core/search.js', './js/core/found.js', './js/core/satiety.js', './js/screens/discover.js', './js/screens/search.js', './js/core/week.js', './js/screens/week.js', './js/core/pdf.js', './js/core/recipe-pdf.js', './js/core/again.js', './js/core/chain.js', './js/core/breath.js', './js/screens/breath.js', './js/core/brand.js', './js/core/brand-paths.js', './js/art/blank.js', './js/data/injuries.js', './js/art/figure.js', './js/art/avatar.js', './js/screens/avatar.js', './js/art/plates.js', './js/art/scenes.js',
  './js/data/defaults.js', './js/data/diets.js', './js/core/onboarding.js', './js/core/reminders.js', './js/screens/onboarding.js', './js/data/guide.js', './js/screens/guide.js', './js/data/exercises.js', './js/data/workouts.js', './js/data/recipes.js',
  './js/data/planner.js', './js/data/ingredients.js', './js/data/prices.js', './js/core/shopping.js', './js/screens/shopping.js', './js/core/meals.js', './js/core/month.js', './js/screens/month.js', './js/core/update.js', './js/core/pull.js', './js/core/backup.js', './js/core/wins.js', './js/core/report.js', './js/screens/report.js', './js/core/pause.js', './js/screens/pause.js', './js/data/gear.js', './js/data/treats.js', './js/data/meals.js', './js/data/meals-asie.js', './js/data/sauces.js', './js/data/meals-salades.js', './js/data/meals-asie-2.js', './js/data/meals-quotidien.js', './js/data/matin-douceurs.js', './js/data/categories.js', './js/data/descriptions.js', './js/core/pantry.js', './js/core/adapt.js', './js/screens/recipe.js', './js/data/meals-patate.js', './js/data/cuisines.js', './js/data/desserts.js', './js/data/portions-avant.js', './js/data/asia.js', './js/data/labels.js', './js/data/prices-asie.js', './js/core/library.js', './js/core/mix.js', './js/core/cravings.js', './js/screens/kitchen.js', './js/core/energy.js', './js/core/intake.js', './js/data/ciqual.js', './js/data/foods.js', './js/data/ciqual-table.js', './js/core/foodbase.js', './js/core/dishes.js', './js/core/describe.js', './js/screens/foods.js', './js/screens/dishes.js', './js/screens/intakes.js', './js/screens/energy.js', './js/screens/food.js', './js/screens/trends.js', './js/screens/planning.js', './js/data/library.js', './js/data/moves.js', './js/art/moves.js', './js/data/calis.js', './js/data/calis-figures.js', './js/core/calis.js', './js/screens/calis.js', './js/data/paths.js', './js/core/coaching.js', './js/screens/paths.js', './js/art/muscles.js', './js/core/training.js', './js/core/device.js',
  './js/screens/library.js', './js/screens/sessions.js', './js/screens/replace.js', './js/screens/live.js', './js/core/walk.js', './js/screens/walk.js', './js/core/distance.js', './js/core/run.js', './js/core/cycle.js', './js/core/load.js', './js/core/learn.js', './js/core/brain.js', './js/core/coachday.js', './js/core/program.js', './js/core/programday.js', './js/screens/program.js', './js/screens/progwizard.js', './js/data/supplements.js', './js/core/proteins.js', './js/screens/supplements.js', './js/data/videos.js', './js/core/videos.js', './js/screens/videos.js', './js/screens/coachday.js', './js/core/gps.js', './js/screens/distance.js', './js/screens/run.js', './js/screens/runlive.js', './js/screens/guided-gps.js',
  './js/screens/home.js', './js/screens/sport.js', './js/screens/player.js', './js/screens/nutrition.js',
  './js/screens/progress.js', './js/screens/weight.js', './js/screens/injuries.js', './js/screens/wellbeing.js', './js/screens/settings.js',
  './js/core/body.js', './js/core/care.js', './js/data/care.js', './js/art/schemas.js', './js/screens/body.js', './js/screens/care.js', './js/data/body/sources.js', './js/data/body/corps.js', './js/data/body/nutrition.js', './js/data/body/poids.js', './js/data/body/sport.js', './js/data/body/digestion.js', './js/data/body/feminin.js', './js/data/body/complements.js', './js/data/body/peau.js', './js/data/body/sommeil.js', './js/data/body/sante.js', './js/data/body/extra.js',
  './js/coach/coach.js', './js/coach/engine.js', './js/coach/understand.js', './js/coach/providers.js',
  './js/core/track.js', './js/core/route.js', './js/core/trackdb.js', './js/core/geo.js', './js/core/map.js', './js/core/outing.js', './js/core/native.js', './js/screens/parcours.js', './js/screens/sortie.js', './js/screens/tracer.js',
  './js/integrations/health.js', './js/screens/health.js',
  './js/data/photos.js', './js/screens/credits.js', './js/art3d/engine.js', './js/art3d/rig.js', './js/art3d/moves3d.js', './js/art3d/props.js', './js/art3d/stage.js', './js/art3d/medias.json',
];
// Images des plats, données 3D des exercices et bibliothèque de cartes : une réserve à part, gardée d'une version à l'autre.
// Elle se remplit en arrière-plan, sans jamais retarder ni bloquer l'installation. Si un de ces fichiers change
// de contenu, lui donner un nouveau nom ou changer le numéro de cette réserve.
const MEDIA = 'tatakae-media-1';
const VENDOR = ['./js/vendor/maplibre-6.23.1/maplibre-gl.mjs', './js/vendor/maplibre-6.23.1/maplibre-gl-worker.mjs', './js/vendor/maplibre-6.23.1/maplibre-gl.css']; // le numéro de version est dans le dossier
const isMedia = (url) => /\/(icons\/plats|js\/art3d\/data|js\/vendor)\//.test(url);
async function fillMedia() {
  const c = await caches.open(MEDIA); const list = [...VENDOR, ...await (await caches.match('./js/art3d/medias.json') || await fetch('./js/art3d/medias.json')).json()];
  for (const u of list) { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } }
  const keep = new Set(list.map((u) => new URL(u, self.location).href)); // image remplacée : l'ancienne copie s'en va
  for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
}
let filling = null;
const fill = () => (filling ||= fillMedia().catch(() => { /* réseau absent : reprise à la prochaine ouverture */ }).finally(() => { filling = null; }));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('message', (e) => { if (e.data === 'maj') self.skipWaiting(); if (e.data === 'medias') e.waitUntil(fill()); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    // Seulement nos anciens caches : une autre app peut partager la même adresse (GitHub Pages)
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('elan-') && k !== CACHE) || (k.startsWith('tatakae-media-') && k !== MEDIA)).map((k) => caches.delete(k))))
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
  if (isMedia(req.url)) {
    e.respondWith(caches.open(MEDIA).then(async (c) => { const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()).catch(() => {}); return r; }));
    return;
  }
  // Fichier absent de la copie (cache effacé par l'appareil) : on revient au réseau
  e.respondWith(saved(req).catch(() => null).then((r) => r || fetch(req)));
});
