// Valeurs neutres (aucune donnée personnelle). Le profil personnel vient de
// profil.local.js (non publié) au premier lancement, puis des Réglages.

export const DEFAULT_PROFILE = {
  firstName: '',
  sex: '',
  age: null,
  heightCm: null,
  weightKg: null,          // poids de départ
  weightStartDate: '',
  weightGoalKg: null,
  goals: '',
  priorities: [],
  milestone: { label: '', date: '' },
  sportsLiked: [],
  equipment: ['tapis'],
  dumbbellKg: '',          // ancienne note libre, lue si dumbbells n'existe pas
  dumbbells: null,         // poids possédés (un haltère, en kg), dans l'ordre
  trainingDays: [1, 3, 6],
  sessionsPerWeek: 2,
  aims: [],                // objectifs choisis (js/core/onboarding.js), le premier est prioritaire
  aimOther: '',
  sportMinutes: null,      // durée habituelle d'une séance
  diet: '',                // alimentation (DIETS de js/data/diets.js)
  allergies: [],           // lettres d'ALLERGENS ; les recettes concernées ne sont jamais proposées
  injuries: [],            // { id, zone, side, level: menager|eviter, note, active }
  kneeNote: '',            // ancienne note libre, reprise à l'ajout d'un genou
  dislikes: [],
  likes: [],
  breakfast: true,
  usualBreakfast: null, // recette ou plat personnel noté d'un geste ; le petit-déjeuner reste facultatif
  snacks: true,
  desserts: false,  // desserts ajoutés d'office aux menus ; sinon la personne les place elle-même
  waterGoalGlasses: 6,
  sleepGoalHours: 7.5,
  people: 1,               // nombre de personnes pour les courses
  budget: { mode: 'month', week: null, month: null, custom: null }, // courses ; le mois est la période principale ; custom : { amount, from, to }
  stores: [],              // enseignes préférées, dans l'ordre
  customStores: [],        // { id, name }
  favRecipes: [],
  kitchen: { own: {}, custom: [] }, // matériel : own { four: true | false }, custom [{ id, name, as }] (js/data/gear.js)
  cravings: [],            // envies notées : { id, text }
  eatOut: { lunch: [], dinner: [] }, // jours (numéro JS) des repas au CROUS chaque semaine
  crousPrice: null,        // prix habituel d'un repas au CROUS
  shopDays: [],            // jours de courses habituels (numéro JS), facultatif : simple indication
  freezer: 'petit',        // 'petit' : trois sachets surgelés à la fois au plus | 'grand'
  foodBudget: null,        // budget alimentaire global du mois, facultatif
  physio: null,            // coach : { mode: cycle|irregular|hormonal|none|off, typical (jours), at } ; le cycle se lit dans les jours notés
  gym: false,              // inscription en salle ; sinon tout reste faisable à la maison
  cycleApp: '',
  healthApp: '',
};

export const DEFAULT_SETTINGS = {
  theme: 'auto',          // auto | clair | sombre
  trackWeight: true,      // onglet Poids dans Progrès (désactivable)
  avatar: null,           // apparence choisie dans « Mon avatar » (null : celle de départ, voir js/art/avatar.js)
  trackDays: [],          // jours de suivi (numéro JS) : l'accueil propose alors un point
  reminders: {},          // rappels voulus { sport, point, repas : 'HH:MM' } ; aucun par défaut (js/core/reminders.js)
  glassMl: 250,
  shopEco: null,          // regrouper les produits proches (null : pas encore choisi)
  priceTier: null,        // 'eco' : premiers prix ; sinon prix médian
  menuBatchDays: [1, 4],  // lundi soir et jeudi soir : batch cooking
};

export const DEFAULT_HABITS = [
  { id: 'move10', label: '10 min de mouvement', emoji: '🚶‍♀️', active: true },
  { id: 'dinner21', label: 'Dîner avant 21 h', emoji: '🍽️', active: true },
  { id: 'outside', label: 'Prendre l’air', emoji: '🌿', active: true },
  { id: 'bed', label: 'Me coucher avant minuit', emoji: '🌙', active: true },
  { id: 'stretch', label: '5 min d’étirements', emoji: '🧘‍♀️', active: false },
];

export const DEFAULT_WEEKLY_GOALS = {
  sessions: 2,     // séances ou activités
  checkins: 4,     // check-ins bien-être
  waterDays: 4,    // jours où l'objectif d'eau est atteint
};
